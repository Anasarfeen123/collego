import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { check } from '../public/check.js';
import { handle, network } from '../supabase/functions/results/handler.js';

const at = (p) => new URL(`../${p}`, import.meta.url), marks = JSON.parse(readFileSync(at('public/data/marks.json')));
const good = { exam: 'main', year: 2026, shift: '2026-04-06-1', marks: 150, percentile: 98.2, rank: 27700 };
const fails = (change, field) => { const r = check({ ...good, ...change }, marks); assert.equal(r.ok, false, JSON.stringify(change)); assert.equal(r.field, field); };

test('a real-looking result passes, and nothing extra gets through', () => {
  const r = check({ ...good, status: 'ok', user_id: 'x' }, marks);
  assert.deepEqual(r, { ok: true, hold: [], entry: { exam: 'main', year: 2026, session: '04', shift: '2026-04-06-1', marks: 150, percentile: 98.2, rank: 27700 } });
  assert.equal(check({ ...good, rank: null }, marks).ok, true);
});
test('impossible results are refused', () => {
  fails({ exam: 'constructor' }, 'exam'); fails({ exam: 'kcet' }, 'exam'); fails({ year: 2027 }, 'year'); fails({ year: '2026' }, 'year'); fails({ marks: 301 }, 'marks'); fails({ marks: 150.5 }, 'marks'); fails({ marks: null }, 'marks');
  fails({ shift: '2025-01-22-1' }, 'shift'); fails({ shift: '2026-04-06-9' }, 'shift'); fails({ percentile: 101 }, 'percentile'); fails({ percentile: '98' }, 'percentile'); fails({ percentile: NaN }, 'percentile'); fails({ rank: 5 }, 'rank'); fails({ rank: 0 }, 'rank');
  for (const x of [null, undefined, 'x', 5, []]) assert.equal(check(x, marks).ok, false);
});
test('surprising results wait for a person', () => {
  assert.ok(check({ ...good, percentile: 99.95, rank: null }, marks).hold.length);
  assert.ok(check({ ...good, percentile: 80, rank: null }, marks).hold.length);
  assert.ok(check({ ...good, marks: 20, percentile: 99, rank: null }, marks).hold.length);
});
test('NEET and JEE Advanced ranks have to fit the marks', () => {
  const [rank, m] = marks.neet[2026][5], [r2, m2] = marks.advanced[2026].CRL[20];
  assert.equal(check({ exam: 'neet', year: 2026, marks: m, rank }, marks).ok, true);
  assert.equal(check({ exam: 'neet', year: 2026, marks: m, rank: rank * 3 + 1000 }, marks).field, 'rank');
  assert.equal(check({ exam: 'advanced', year: 2026, marks: m2, rank: r2 }, marks).ok, true);
  assert.equal(check({ exam: 'advanced', year: 2026, marks: m2 }, marks).field, 'rank');
});
test('the server runs exactly the files the page does', () => {
  for (const [a, b] of [['public/check.js', 'check.js'], ['public/engine.js', 'engine.js'], ['public/data/marks.json', 'marks.json']]) assert.equal(readFileSync(at(a), 'utf8'), readFileSync(at(`supabase/functions/results/${b}`), 'utf8'), 'run: npm run sync');
});

const env = { url: 'https://db.test', anon: 'a', service: 's', turnstile: 't', secret: 'k', origins: ['https://site.test'] };
function server({ user = { id: 'u1', app_metadata: { providers: ['google'] } }, bot = { success: true, hostname: 'site.test', action: 'add-result' }, saved = 'ok' } = {}) {
  const calls = [];
  return { calls, fetch: async (url, o) => { calls.push([url, o]); const j = (b, status = 200) => new Response(JSON.stringify(b), { status }); return url.includes('/auth/v1/user') ? (user ? j(user) : j({}, 401)) : url.includes('siteverify') ? j(bot) : url.includes('/rpc/') ? j(saved) : j({}); } };
}
const post = (body, headers = {}) => new Request('https://fn.test', { method: 'POST', headers: { origin: 'https://site.test', authorization: 'Bearer x', 'cf-connecting-ip': '1.2.3.4', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
const run = async (req, s = server()) => { const r = await handle(req, env, marks, s.fetch); return [r.status, await r.json(), s.calls]; };

test('a good request is saved, without the address in it', async () => {
  const [status, body, calls] = await run(post({ entry: good, human: 'h' }));
  assert.deepEqual([status, body], [200, { status: 'ok' }]);
  const sent = calls.at(-1)[1].body; assert.ok(!sent.includes('1.2.3.4')); assert.match(JSON.parse(sent).p_network, /^[0-9a-f]{40}$/);
});
test('everything else is turned away before it reaches the database', async () => {
  const cases = [[post({ entry: good }, { origin: 'https://evil.test' }), {}, 403], [post({ entry: good }), { user: null }, 401], [post({ entry: good }), { user: { id: 'u', app_metadata: { providers: ['email'] } } }, 401], [post({ entry: good }), { user: { id: 'u', is_anonymous: true, app_metadata: { providers: ['google'] } } }, 401],
    [post({ entry: good }), { bot: { success: false } }, 403], [post({ entry: good }), { bot: { success: true, hostname: 'evil.test' } }, 403], [post({ entry: { ...good, marks: 999 } }), {}, 422], [post('not json'), {}, 400], [post('null'), {}, 400], [post('x'.repeat(7000)), {}, 413]];
  for (const [req, s, want] of cases) { const [status, , calls] = await run(req, server(s)); assert.equal(status, want); assert.ok(!calls.some(([u]) => u.includes('/rpc/'))); }
  assert.equal((await run(post({ entry: good }), server({ saved: 'slow' })))[0], 429);
});
test('deleting only ever deletes the person asking', async () => {
  const [status, , calls] = await run(post({ forget: true, id: 'someone-else' }));
  assert.equal(status, 200); assert.ok(calls.at(-1)[0].endsWith('/admin/users/u1'));
});
test('one home connection is one network', async () => {
  const n = (a) => network(a, 'k');
  assert.equal(await n('2001:db8:1:2::5'), await n('2001:0db8:1:2:aaaa:bbbb:cccc:dddd')); assert.notEqual(await n('2001:db8:1:3::5'), await n('2001:db8:1:2::5'));
  assert.equal(await n('::ffff:1.2.3.4'), await n('1.2.3.4')); assert.notEqual(await n('1.2.3.4'), await n('1.2.3.5'));
});

test('when Supabase or Cloudflare fails, the page still gets an answer it can read', async () => {
  for (const at of ['/auth/v1/user', 'siteverify', '/rpc/add_result']) { const s = server(), was = s.fetch; s.fetch = async (url, o) => { if (url.includes(at)) throw new TypeError('down'); return was(url, o); }; const r = await handle(post({ entry: good, human: 'h' }), env, marks, s.fetch); assert.equal(r.status, 502, at); assert.equal(r.headers.get('access-control-allow-origin'), 'https://site.test'); assert.ok((await r.json()).message); }
  const busy = await handle(post({ entry: good }), env, marks, async () => new Response('{}', { status: 503 })); assert.equal(busy.status, 502); // not 401, which would tell them to sign in again
});
test('a request that is too long is dropped before it is read', async () => {
  const [status, , calls] = await run(post('x'.repeat(7000))); assert.equal(status, 413); assert.equal(calls.length, 0);
  const r = await handle(post({ entry: good, human: 'h' }), env, marks, server().fetch); assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.equal((await run(post([])))[0], 400);
});
