/** Adds a student's result, or deletes their account. Kept apart from index.ts so it can be tested without Supabase. */
import { check } from './check.js';

const say = (status, body, headers) => new Response(JSON.stringify(body), { status, headers: { ...headers, 'content-type': 'application/json' } });

/** A keyed hash of the network. A home connection gets a whole /64 of IPv6 addresses, so those count as one. */
export async function network(address, secret) {
  let a = address.trim().toLowerCase();
  if (a.includes(':') && !a.startsWith('::ffff:')) { const [head, tail] = a.split('::'), left = head.split(':').filter(Boolean), right = tail === undefined ? [] : tail.split(':').filter(Boolean); a = [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right].slice(0, 4).map((p) => p.replace(/^0+(?=.)/, '')).join(':'); } else a = a.replace('::ffff:', '');
  const text = new TextEncoder(), key = await crypto.subtle.importKey('raw', text.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, text.encode(a)))].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 40);
}

/** env: { url, anon, service, turnstile, secret, origins: [] } */
export async function handle(req, env, marks, fetch = globalThis.fetch) {
  const origin = req.headers.get('origin') || '', allowed = env.origins.includes(origin);
  const cors = { 'access-control-allow-origin': allowed ? origin : env.origins[0], 'access-control-allow-headers': 'authorization, apikey, content-type', 'access-control-allow-methods': 'POST, OPTIONS', vary: 'origin' };
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST' || !allowed) return say(403, { message: 'Not allowed.' }, cors);
  for (const k of ['url', 'anon', 'service', 'turnstile', 'secret']) if (!env[k]) return say(500, { message: 'This isn\'t set up yet.' }, cors);

  const text = await req.text(); let body = null;
  if (text.length > 6000) return say(413, { message: 'That\'s too much data.' }, cors);
  try { body = JSON.parse(text); } catch { /* handled below */ }
  if (!body || typeof body !== 'object') return say(400, { message: 'That didn\'t come through properly. Try again.' }, cors);

  const token = (req.headers.get('authorization') || '').replace(/^Bearer /i, '');
  const who = token && await fetch(`${env.url}/auth/v1/user`, { headers: { apikey: env.anon, authorization: `Bearer ${token}` } });
  const user = who && who.ok ? await who.json() : null;
  if (!user?.id || user.is_anonymous || !(user.app_metadata?.providers || []).includes('google')) return say(401, { message: 'Sign in with Google again.' }, cors);
  const admin = { apikey: env.service, authorization: `Bearer ${env.service}`, 'content-type': 'application/json' };

  if (body.forget === true) {
    const gone = await fetch(`${env.url}/auth/v1/admin/users/${user.id}`, { method: 'DELETE', headers: admin });
    return gone.ok ? say(200, { status: 'gone' }, cors) : say(502, { message: 'That didn\'t work. Try again in a minute.' }, cors);
  }

  const address = req.headers.get('cf-connecting-ip') || (req.headers.get('x-forwarded-for') || '').split(',')[0];
  if (!address) return say(400, { message: 'That didn\'t come through properly. Try again.' }, cors);
  const bot = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ secret: env.turnstile, response: String(body.human || ''), remoteip: address }) });
  const passed = bot.ok ? await bot.json() : {};
  if (!passed.success || (passed.action && passed.action !== 'add-result') || (passed.hostname && !env.origins.some((o) => new URL(o).hostname === passed.hostname))) return say(403, { message: 'We couldn\'t tell that you\'re a person. Try the check again.' }, cors);

  const checked = check(body.entry, marks);
  if (!checked.ok) return say(422, { field: checked.field, message: checked.message }, cors);
  const saved = await fetch(`${env.url}/rest/v1/rpc/add_result`, { method: 'POST', headers: admin, body: JSON.stringify({ p_user: user.id, p_network: await network(address, env.secret), p_entry: checked.entry, p_hold: checked.hold }) });
  if (!saved.ok) return say(502, { message: 'That didn\'t save. Try again in a minute.' }, cors);
  const status = await saved.json();
  return status === 'slow' ? say(429, { message: 'Too many tries from you or your network. Try again tomorrow.' }, cors) : say(200, { status }, cors);
}
