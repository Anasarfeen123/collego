/** Counts how the site gets used, without knowing who anyone is. It does nothing until there's a key in config.js.
 *
 * What never leaves the browser: an exact rank, marks, a list, a note, an email, or a page address (shared links hold ranks).
 * One person has each NEET rank, and states print names beside them, so ranks are only sent as a wide band.
 * A visit gets a random number that's forgotten when the tab closes. Category and state go in a request of their own, a little later, with a new number and only the date, so they can't be matched to a visit. */
import { USAGE_HOST, USAGE_KEY } from './config.js';

const OFF = 'collego-uncounted', LAST = 'collego-last-week';
const read = (box, k) => { try { return box.getItem(k); } catch { return null; } }, write = (box, k, v) => { try { if (v === null) box.removeItem(k); else box.setItem(k, v); } catch { /* private windows can refuse */ } };
/** Only the real site counts. Our own machines and tests don't, unless a test says so with its own key. */
const ours = typeof location === 'undefined' || ['localhost', '127.0.0.1'].includes(location.hostname);
export const counted = !!(USAGE_HOST && USAGE_KEY) && (!ours || USAGE_KEY === 'phc_test');
/** People can say no, here or in their browser's own settings. */
export const refused = () => !!read(localStorage, OFF) || navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
export const refuse = (no) => { write(localStorage, OFF, no ? '1' : null); if (no) waiting.length = apart.length = 0; };

const EDGES = [100, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000, 1000000];
/** 14,302 becomes "10000-20000". */
export const band = (n) => { if (!(n > 0)) return 'none'; const i = EDGES.findIndex((e) => n <= e); return i < 0 ? 'over 1000000' : `${i ? EDGES[i - 1] : 0}-${EDGES[i]}`; };
/** 7 becomes "6-10". */
export const few = (n) => (n <= 0 ? '0' : n <= 2 ? '1-2' : n <= 5 ? '3-5' : n <= 10 ? '6-10' : n <= 30 ? '11-30' : 'over 30');
/** A search that found nothing, but only when it reads like a college. People type their own names and numbers into boxes. */
export const collegeLike = (t) => (t.length <= 60 && /^[a-z .,&'()-]+$/i.test(t) && /\b(college|institute|university|iit|nit|iiit|academy|engineering|medical|dental|polytechnic)\b/i.test(t) ? t.toLowerCase().trim() : '');
/** Our own error, with anything typed or in the address taken out. */
export const plainError = (t) => String(t).replace(/https?:\/\/\S+/g, (u) => u.replace(/[?#].*$/, '').replace(/^.*\//, '')).replace(/"[^"]*"|'[^']*'/g, '"…"').replace(/\d{3,}/g, 'N').slice(0, 200);

/** What someone wrote to us, with anything that could point to them taken out: emails, links, handles, and any number long enough to be a rank or a phone. */
export const plainWords = (t) => String(t).replace(/\S+@\S*/g, '…').replace(/(https?:\/\/|www\.)\S+/gi, '…').replace(/(^|\s)@\w+/g, '$1…').replace(/[+]?\d[\d\s,.-]{2,}\d/g, '#').replace(/\s+/g, ' ').trim().slice(0, 300);

const random = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));
let visit = null, timer = 0; const waiting = [], apart = [];
function visitId() { visit ??= read(sessionStorage, 'collego-visit') || random(); write(sessionStorage, 'collego-visit', visit); return visit; }
const made = (event, props, who, when) => ({ event, timestamp: when, properties: { ...props, distinct_id: who, $process_person_profile: false, $geoip_disable: true } });
/** Something that happened in this visit. */
export function saw(event, props = {}) {
  if (!counted || refused()) return; waiting.push(made(event, props, visitId(), new Date().toISOString()));
  if (waiting.length >= 15) send(); else { clearTimeout(timer); timer = setTimeout(send, 4000); }
}
function send() {
  clearTimeout(timer); if (waiting.length) post(waiting.splice(0));
}
function post(batch) {
  fetch(`${USAGE_HOST}/batch/`, { method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ api_key: USAGE_KEY, batch }) }).catch(() => { /* counting is never worth bothering anyone about */ });
}
/** Something sensitive, sent apart from everything else. */
export function alone(event, props = {}) {
  if (!counted || refused()) return; const one = made(event, props, random(), `${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`); apart.push(one);
  setTimeout(() => { const i = apart.indexOf(one); if (i >= 0) post(apart.splice(i, 1)); }, 10000 + Math.random() * 50000);
}

/** Whether someone has been here before, worked out from the week of their last visit and nothing else. */
function been() { const week = Math.floor(Date.now() / 6048e5), last = +read(localStorage, LAST); if (counted && !refused()) write(localStorage, LAST, week); return !last ? 'first visit' : week === last ? 'same week' : week - last <= 4 ? 'within a month' : 'longer ago'; }
const cameFrom = () => { if (!document.referrer) return 'direct'; const h = new URL(document.referrer).hostname; return h === location.hostname ? 'inside' : /google|bing|duckduckgo|yahoo|ecosia|brave/.test(h) ? 'search' : /whatsapp|wa\.me/.test(h) ? 'whatsapp' : /instagram|facebook|t\.co|twitter|x\.com|reddit|youtube|linkedin|telegram|t\.me|quora/.test(h) ? h.replace(/^(www|m|l|lm|out)\./, '') : 'another site'; };

/** Starts counting. `where()` names the page without its address. */
export function start(where) {
  if (!counted) return; const began = Date.now(), errors = new Set(); let deepest = 0, left = false;
  const inside = cameFrom(); if (inside !== 'inside') saw('visit', { from: inside, been: been(), screen: innerWidth < 621 ? 'phone' : innerWidth < 981 ? 'tablet' : 'computer', language: (navigator.language || '').slice(0, 2), network: navigator.connection?.effectiveType || 'unknown', installed: matchMedia('(display-mode: standalone)').matches, less_motion: matchMedia('(prefers-reduced-motion: reduce)').matches });
  addEventListener('load', () => setTimeout(() => { const t = performance.getEntriesByType('navigation')[0]; if (t) saw('loaded', { page: where(), seconds: Math.round(t.loadEventEnd / 500) / 2 }); }));
  const oops = (text, at) => { const key = plainError(text); if (errors.has(key) || errors.size >= 5) return; errors.add(key); saw('error', { page: where(), message: key, at: plainError(at || '') }); send(); };
  addEventListener('error', (e) => { if (e.message) oops(e.message, `${(e.filename || '').split('/').pop().split('?')[0]}:${e.lineno}`); });
  addEventListener('unhandledrejection', (e) => oops(e.reason?.message || 'unknown', ((e.reason?.stack || '').match(/([\w-]+\.js)[^:\s]*:\d+/) || [''])[0].replace(/\?[^:]*/, '')));
  addEventListener('scroll', () => { deepest = Math.max(deepest, Math.min(100, Math.round((scrollY + innerHeight) / document.documentElement.scrollHeight * 4) * 25)); }, { passive: true });
  addEventListener('visibilitychange', () => { if (document.visibilityState !== 'hidden') return; if (!left) { left = true; const s = (Date.now() - began) / 1000; saw('left', { page: where(), stayed: s < 10 ? 'under 10s' : s < 60 ? '10-60s' : s < 300 ? '1-5min' : s < 1200 ? '5-20min' : 'over 20min', scrolled: deepest }); } send(); for (const one of apart.splice(0)) post([one]); });
}
