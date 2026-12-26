/** Adding your own result: Google sign-in, the form, and what other students said. */
import { CAMPUSES, EXAMS, LIVE, check, live, shiftsFor, yearsFor } from './check.js';
import { today } from './exams.js';
import { SUPABASE_KEY, SUPABASE_URL, TURNSTILE_KEY } from './config.js';

const linked = !!(SUPABASE_URL && SUPABASE_KEY), ready = linked && !!TURNSTILE_KEY;
/** On your own computer, without keys, the form still works but only saves in this browser. */
export const preview = !linked && ['localhost', '127.0.0.1'].includes(location.hostname);
/** Signing in needs Supabase. Adding a result also needs Cloudflare's check that you're a person. */
export const accounts = linked || preview, on = ready || preview;

const store = (name) => ({ get: () => { try { return JSON.parse(localStorage.getItem(name)); } catch { return null; } }, set: (v) => { try { if (v) localStorage.setItem(name, JSON.stringify(v)); else localStorage.removeItem(name); } catch { /* private browsing */ } } });
const session = store('collego-google'), draft = store('collego-draft'), verifier = store('collego-verifier'), fake = store('collego-preview'), fakeRanks = store('collego-preview-ranks');
const ask = (path, options = {}) => fetch(SUPABASE_URL + path, { ...options, headers: { apikey: SUPABASE_KEY, 'content-type': 'application/json', ...options.headers } });

/* ---------- Google sign-in, through Supabase ---------- */
const url64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
export async function signIn() {
  if (preview) { session.set({ email: 'preview@example.com' }); return true; }
  const secret = url64(crypto.getRandomValues(new Uint8Array(48))); verifier.set(secret);
  const challenge = url64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret))));
  location.href = `${SUPABASE_URL}/auth/v1/authorize?${new URLSearchParams({ provider: 'google', redirect_to: location.origin + location.pathname, code_challenge: challenge, code_challenge_method: 's256' })}`;
  return false;
}
const keep = (d) => session.set({ access: d.access_token, refresh: d.refresh_token, until: Date.now() + d.expires_in * 1000 - 60000, email: d.user?.email });
/** Finishes a sign-in when Google sends someone back. Gives their half-filled form, 'failed', or null if this is an ordinary visit. */
export async function finishSignIn() {
  const q = new URLSearchParams(location.search), code = q.get('code'), secret = verifier.get();
  if (!linked || !secret || !(code || q.get('error'))) return null;
  verifier.set(null); history.replaceState(null, '', location.pathname + (draft.get()?.back || ''));
  if (!code) return 'failed';
  const r = await ask('/auth/v1/token?grant_type=pkce', { method: 'POST', body: JSON.stringify({ auth_code: code, code_verifier: secret }) }).catch(() => null);
  if (!r?.ok) return 'failed';
  keep(await r.json()); return draft.get() || {};
}
let renewing = null; // a sign-in code can only be used once, so requests at the same moment share one
async function access() {
  const s = session.get(); if (!s) return ''; if (s.until > Date.now()) return s.access;
  return renewing ??= renew(s).finally(() => { renewing = null; });
}
async function renew(s) {
  const r = await ask('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: s.refresh }) }).catch(() => null);
  if (!r?.ok) { if (r && r.status >= 400 && r.status < 404) session.set(null); return ''; } // only when it was turned down, not when the server is busy
  keep(await r.json()); return session.get().access;
}
export const who = () => session.get()?.email || '';
export async function signOut() { const t = preview ? '' : await access(); if (t) ask('/auth/v1/logout?scope=local', { method: 'POST', headers: { authorization: `Bearer ${t}` } }).catch(() => {}); session.set(null); }
export const saveDraft = (d) => draft.set(d);

/* ---------- sending and reading ---------- */
async function send(body) {
  const token = await access(); if (!token) return { status: 401, message: 'Sign in with Google again.' };
  const r = await ask('/functions/v1/results', { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: JSON.stringify(body) }).catch(() => null);
  if (!r) return { status: 0, message: 'You seem to be offline. Try again in a minute.' };
  return { ...await r.json().catch(() => ({ message: 'That didn\'t work. Try again in a minute.' })), status: r.status, saved: r.ok };
}
export async function add(entry, human, data) {
  const checked = check(entry, data, today()); if (!checked.ok) return checked;
  if (!preview) return send({ entry, human });
  const e = checked.entry, all = (fake.get() || []).filter((x) => x.exam !== e.exam || x.year !== e.year || x.session !== e.session);
  fake.set([...all, { ...e, id: Date.now(), status: checked.hold.length ? 'held' : 'ok' }]); return { saved: true };
}
export async function mine() {
  if (!who()) return [];
  if (preview) return fake.get() || [];
  const t = await access(); if (!t) return [];
  const r = await ask('/rest/v1/results?select=id,exam,year,shift,marks,board,percentile,rank,campus,branch,category,status&order=changed_at.desc', { headers: { authorization: `Bearer ${t}` } }).catch(() => null);
  return r?.ok ? r.json() : [];
}
export async function remove(id) {
  if (preview) { fake.set((fake.get() || []).filter((x) => x.id !== id)); return true; }
  const r = await ask(`/rest/v1/results?id=eq.${id}`, { method: 'DELETE', headers: { authorization: `Bearer ${await access()}` } }).catch(() => null); return !!r?.ok;
}
export async function forget() {
  if (preview) { fake.set(null); fakeRanks.set(null); session.set(null); return true; }
  const r = await send({ forget: true }); if (r.saved) session.set(null); return !!r.saved;
}
/* ---------- your own ranks and choices, on every device ---------- */
/** What's saved: an object, undefined when there's nothing yet, or null when it couldn't be read. */
export async function savedRanks() {
  if (preview) return fakeRanks.get() || undefined;
  const t = await access(); if (!t) return null;
  const r = await ask('/rest/v1/profiles?select=ranks', { headers: { authorization: `Bearer ${t}` } }).catch(() => null);
  return r?.ok ? (await r.json())[0]?.ranks : null;
}
export async function keepRanks(ranks) {
  if (preview) { fakeRanks.set(ranks); return true; }
  const t = await access(); if (!t) return false;
  const r = await ask('/rest/v1/profiles?on_conflict=user_id', { method: 'POST', headers: { authorization: `Bearer ${t}`, prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ ranks }) }).catch(() => null);
  return !!r?.ok;
}

const asked = {};
/** What at least five students said, in bands. Empty when nobody has yet. */
export function bands(exam, year, shift = '') {
  if (!linked) return Promise.resolve([]);
  return asked[`${exam} ${year} ${shift}`] ??= ask('/rest/v1/rpc/student_bands', { method: 'POST', body: JSON.stringify({ p_exam: exam, p_year: +year, p_shift: shift }) }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(() => { delete asked[`${exam} ${year} ${shift}`]; return []; }); // a failure isn't remembered, so it's asked again next time
}
/** The ranks students say got each VIT branch, once five agree. */
export function vitSeats(year) {
  if (!linked) return Promise.resolve([]);
  return asked[`vit ${year}`] ??= ask('/rest/v1/rpc/vit_seats', { method: 'POST', body: JSON.stringify({ p_year: +year }) }).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(() => { delete asked[`vit ${year}`]; return []; });
}
export const bandAt = (list, kind, value) => list.find((b) => b.kind === kind && value >= +b.starts && value < +b.starts + +b.width + 1e-9);

/** Cloudflare's check that you're a person. Only loaded once somebody opens the form. */
let script;
export async function human(box, done) {
  if (preview) { done('preview'); return () => {}; }
  script ??= new Promise((yes, no) => { const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.onload = yes; s.onerror = () => { script = null; s.remove(); no(new Error('blocked')); }; document.head.append(s); });
  await script; if (!box.isConnected) return () => {};
  const id = window.turnstile.render(box, { sitekey: TURNSTILE_KEY, action: 'add-result', callback: done, 'expired-callback': () => done(''), 'error-callback': () => done('') });
  return () => { done(''); window.turnstile.reset(id); };
}
export { CAMPUSES, EXAMS, LIVE, check, live, shiftsFor, yearsFor };
