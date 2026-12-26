import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EXAMS, LIVE, check as checkOn, live, shiftsFor, yearsFor } from '../public/check.js';
import { GUIDES } from '../public/exams.js';
import { plainWords } from '../public/usage.js';
import { handle, network } from '../supabase/functions/results/handler.js';

const at = (p) => new URL(`../${p}`, import.meta.url), marks = JSON.parse(readFileSync(at('public/data/marks.json')));
const check = (e, m, now = '2026-12-26') => checkOn(e, m, now);
const good = { exam: 'main', year: 2026, shift: '2026-04-06-1', marks: 150, percentile: 98.2, rank: 27700 };
const fails = (change, field) => { const r = check({ ...good, ...change }, marks); assert.equal(r.ok, false, JSON.stringify(change)); assert.equal(r.field, field); };

test('a real-looking result passes, and nothing extra gets through', () => {
  const r = check({ ...good, status: 'ok', user_id: 'x' }, marks);
  assert.deepEqual(r, { ok: true, hold: [], entry: { exam: 'main', year: 2026, session: '04', shift: '2026-04-06-1', marks: 150, percentile: 98.2, rank: 27700, board: null, campus: '', branch: '', category: null } });
  assert.equal(check({ ...good, rank: null }, marks).ok, true);
});
test('impossible results are refused', () => {
  fails({ exam: 'constructor' }, 'exam'); fails({ exam: 'kcet', board: null }, 'board'); fails({ year: 2027 }, 'year'); fails({ year: '2026' }, 'year'); fails({ marks: 301 }, 'marks'); fails({ marks: 150.5 }, 'marks'); fails({ marks: null }, 'marks');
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
test('every exam takes what its scorecard shows, and nothing it does not', () => {
  const ok = { kcet: { marks: 100, board: 260, rank: 8000 }, comedk: { marks: 90, rank: 7500 }, tnea: { marks: 190.5, rank: 6000 }, mht: { percentile: 95, rank: 21000 }, keam: { marks: 412.3456, rank: 5000 }, wbjee: { marks: 80.25, rank: 4000 }, vit: { rank: 12000, campus: 'Vellore', branch: 'CSE (AI and Machine Learning)', category: 3 } };
  for (const [exam, e] of Object.entries(ok)) { const r = check({ exam, year: 2026, ...e, marks: e.marks ?? 5, percentile: e.percentile ?? 50 }, marks); assert.equal(r.ok, true, exam + r.message); assert.deepEqual(r.hold, [], exam); assert.equal(r.entry.marks === null, !EXAMS[exam].most); assert.equal(r.entry.percentile === null, exam !== 'mht'); assert.equal(check({ exam, year: 2026, ...e, rank: null }, marks).field, 'rank'); }
  assert.equal(check({ exam: 'vit', year: 2026, rank: 5, campus: 'Mars', branch: 'CSE', category: 1 }, marks).field, 'campus'); assert.equal(check({ exam: 'vit', year: 2026, rank: 5, campus: 'Vellore', branch: '<b>x', category: 1 }, marks).field, 'branch'); assert.equal(check({ exam: 'vit', year: 2026, rank: 5, campus: 'Vellore', branch: 'CSE', category: 6 }, marks).field, 'category');
  assert.ok(check({ exam: 'kcet', year: 2026, marks: 20, board: 120, rank: 50 }, marks).hold.length || check({ exam: 'comedk', year: 2026, marks: 45, rank: 400 }, marks).hold.length);
});
test('a new year opens the day after its exam, and not before', () => {
  const s1 = { exam: 'main', year: 2027, shift: '2027-01-20-1', marks: 150, percentile: 98, rank: null };
  assert.equal(check(s1, marks, '2027-01-28').field, 'year'); assert.equal(check(s1, marks, '2027-01-29').ok, true); assert.equal(check({ ...s1, shift: '2027-04-02-1' }, marks, '2027-01-29').field, 'shift'); assert.equal(check({ ...s1, shift: '2027-04-02-1' }, marks, '2027-04-08').ok, true); assert.equal(check({ ...s1, shift: '2027-01-25-1' }, marks, '2027-02-20').field, 'shift');
  assert.equal(shiftsFor(2027, marks, '2027-02-20').length, LIVE.days['01'].length * 2); assert.deepEqual(yearsFor('neet', marks, '2027-06-20'), [2027, 2026, 2025]); assert.equal(live('kcet', '2027-04-17'), false);
  // An unusual new paper is looked at, never refused.
  const odd = check({ exam: 'neet', year: 2027, marks: 650, rank: 60000 }, marks, '2027-06-20'); assert.equal(odd.ok, true); assert.ok(odd.hold.length); assert.deepEqual(check({ exam: 'neet', year: 2027, marks: 600, rank: 5000 }, marks, '2027-06-20').hold, []);
  assert.equal(check({ ...s1, rank: 300 }, marks, '2027-04-20').field, 'rank');
});
test('marks can go below 0 where wrong answers cost marks, and session 1 has no rank', () => {
  const [neet, main] = [{ exam: 'neet', year: 2026, marks: -20, rank: 2200000 }, { exam: 'main', year: 2027, shift: '2027-01-20-1', marks: -5, percentile: 1.2, rank: null }];
  assert.equal(check(neet, marks).ok, true); assert.equal(check({ ...neet, marks: -181 }, marks).field, 'marks'); assert.equal(check(main, marks, '2027-02-20').ok, true); assert.equal(check({ exam: 'kcet', year: 2026, marks: -1, board: 200, rank: 9 }, marks).field, 'marks');
  assert.equal(check({ ...main, marks: 150, percentile: 98, rank: 30000 }, marks, '2027-02-20').field, 'rank'); assert.equal(check({ ...main, marks: 150, percentile: 98, rank: 30000 }, marks, '2027-04-20').ok, true);
});
test('the days results open still match the exam dates', () => {
  for (const [key, opens] of Object.entries(LIVE.opens)) {
    const [exam, month] = key.split('-'), papers = GUIDES[exam].dates.filter(([from, , what]) => /exam( day)?$/i.test(what) && !/city/.test(what) && from.startsWith(LIVE.year) && (!month || from.slice(5, 7) === month)); if (!papers.length) continue;
    const last = exam === 'mht' ? papers[0] : papers.at(-1); assert.ok(opens > (last[1] || last[0]), `${key} opens ${opens}, but the exam ends ${last[1] || last[0]}`);
    if (month) for (const d of LIVE.days[month]) { const day = `${LIVE.year}-${month}-${String(d).padStart(2, '0')}`; assert.ok(day >= last[0] && day <= last[1], day); }
  }
});
test('what people write to us keeps no way to find them', () => {
  assert.equal(plainWords('call me on +91 98765 43210 or a.b@gmail.com'), 'call me on # or …'); assert.equal(plainWords('rank 24,681 at https://x.in/me?q=1 @someone'), 'rank # at … …'); assert.equal(plainWords('No fees for 3 colleges in 2027'), 'No fees for 3 colleges in #'); assert.equal(plainWords('x'.repeat(900)).length, 300);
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
