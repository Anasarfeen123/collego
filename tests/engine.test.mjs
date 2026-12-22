import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { band, chance, eligible, kcetOptions, neetOptions, options, vitOptions, wouldGet } from '../public/engine.js';

const read = (f) => JSON.parse(readFileSync(new URL(`../public/data/${f}.json`, import.meta.url)));
const data = read('josaa'), vit = read('vit'), neet = read('neet'), kcet = read('kcet');
const none = { crl: 0, category: 0, pwd: 0 };
const you = (o) => ({ main: none, advanced: none, category: 'GEN', pwd: false, female: false, state: '', ...o });
const pick = (list, institute, course) => list.find((o) => o.institute === institute && o.course === course);
const CSE = 'Computer Science and Engineering';

test('the official figures came through unchanged', () => {
  const o = pick(options(data, you({ advanced: { ...none, crl: 10000 } })), 'IIT Bhubaneswar', 'Civil Engineering');
  assert.deepEqual(o.pools[0].closing, [14782, 16156, 16868]);
  assert.equal(o.pools[0].first, 14763);
});
test('chance falls as rank gets later, and stays between 0 and 1', () => {
  for (const open of [true, false]) for (const closing of [40, 400, 4000, 40000]) {
    let before = 1;
    for (let r = 1; r < closing * 4; r += Math.ceil(closing / 50)) { const p = chance(r, closing, open, data.moves); assert.ok(p >= 0 && p <= before + 1e-9, `${closing} ${r}`); before = p; }
    assert.ok(chance(closing * 20, closing, open, data.moves) < 0.03);
  }
});
test('bands', () => assert.deepEqual([0.02, 0.1, 0.4, 0.7, 0.95].map(band), [undefined, 'reach', 'close', 'good', 'safe']));
test('IITs only use the Advanced rank, and everything else only the Main rank', () => {
  assert.ok(options(data, you({ main: { ...none, crl: 5000 } })).every((o) => o.kind !== 'iit'));
  assert.ok(options(data, you({ advanced: { ...none, crl: 5000 } })).every((o) => o.kind === 'iit'));
});
test('general candidates never see reserved seats', () => {
  assert.ok(options(data, you({ main: { crl: 5000, category: 10, pwd: 10 } })).every((o) => o.pools.every((p) => p.seat === 'OPEN')));
});
test('reserved candidates see their own category and open seats, each with the right rank', () => {
  const pools = options(data, you({ main: { crl: 50000, category: 9000, pwd: 0 }, category: 'SC' })).flatMap((o) => o.pools);
  assert.deepEqual(new Set(pools.map((p) => p.seat)), new Set(['OPEN', 'SC']));
  assert.ok(pools.every((p) => p.rank === (p.seat === 'OPEN' ? 50000 : 9000)));
});
test('women-only seats need the box ticked', () => {
  assert.ok(options(data, you({ main: { ...none, crl: 5000 } })).every((o) => o.pools.every((p) => !p.female)));
  assert.ok(options(data, you({ main: { ...none, crl: 5000 }, female: true })).some((o) => o.pools.some((p) => p.female)));
});
test('PwD seats need the box ticked', () => {
  const r = { main: { crl: 90000, category: 0, pwd: 300 } };
  assert.ok(options(data, you(r)).every((o) => o.pools.every((p) => !p.seat.includes('PwD'))));
  assert.ok(options(data, you({ ...r, pwd: true })).some((o) => o.pools.some((p) => p.seat === 'OPEN (PwD)' && p.rank === 300)));
});
test('home state: one side or the other, never both', () => {
  const quota = (state, place) => new Set(options(data, you({ main: { ...none, crl: 5000 }, state })).filter((o) => o.institute === place).flatMap((o) => o.pools.map((p) => p.quota)));
  assert.deepEqual(quota('Tamil Nadu', 'NIT Tiruchirappalli (Trichy)'), new Set(['HS']));
  assert.deepEqual(quota('Kerala', 'NIT Tiruchirappalli (Trichy)'), new Set(['OS']));
  assert.deepEqual(quota('Chandigarh', 'NIT Delhi'), new Set(['HS']));
  assert.deepEqual(quota('Goa', 'NIT Goa'), new Set(['GO']));
  assert.deepEqual(quota('Lakshadweep', 'NIT Goa'), new Set(['HS']));
  assert.deepEqual(quota('Ladakh', 'NIT Srinagar'), new Set(['LA']));
  assert.deepEqual(quota('Jammu and Kashmir', 'NIT Srinagar'), new Set(['JK']));
  assert.deepEqual(quota('Kerala', 'NIT Srinagar'), new Set(['OS']));
  assert.ok(eligible('AI', [], '', {}));
});
test('a choice list gives the first seat that was still open, not the best chance', () => {
  const all = options(data, you({ advanced: { ...none, crl: 10000 } }));
  const list = [pick(all, 'IIT Bombay', CSE), pick(all, 'IIT Bhubaneswar', 'Civil Engineering'), pick(all, 'IIT Bhilai', 'Mechanical Engineering')];
  assert.equal(wouldGet(list), 1);
  assert.equal(wouldGet([list[0]]), -1);
});
test('VIT: every claim is backed by a report', () => {
  const list = vitOptions(vit, 8000), core = list.find((v) => v.campus === 'Vellore' && v.branch.includes('core'));
  assert.equal(core.category, 4); assert.equal(core.proof, 8500);
  for (const v of list) if (v.proof) assert.ok(v.categories[v.category - 1].includes(v.proof) && v.proof >= 8000);
  assert.equal(vit.flatMap((v) => v[2].flat()).length, 202);
  assert.ok(vitOptions(vit, 200000).every((v) => v.category === 0));
});
test('VIT: Cyber Security is not counted as core Computer Science', () => assert.ok(vit.some(([c, b]) => c === 'Vellore' && b === 'CSE (Cyber Security)')));
test('no two institutes share a short name', () => assert.equal(new Set(data.institutes.map((i) => i[0])).size, data.institutes.length));

const seat = (list, institute, course = 'MBBS') => list.find((o) => o.institute.startsWith(institute) && o.course === course);
test('NEET: closing ranks match MCC\'s own lists', () => {
  // Traced by hand in the 2026 PDFs: the last open seat at each went to these ranks, and rank 870 at Rishikesh was an OBC seat.
  const list = neetOptions(neet, { rank: 100, category: 'GEN', pwd: false });
  for (const [name, rank] of [['AIIMS, Rishikesh', 565], ['AIIMS, Bhubaneswar', 726], ['B J Medical College, Ahmedabad', 2601]]) assert.equal(seat(list, name).pools[0].closing[2], rank, name);
});
test('NEET: each category sees open seats and its own, and PwD needs the box ticked', () => {
  const kinds = (category, pwd) => new Set(neetOptions(neet, { rank: 50000, category, pwd }).flatMap((o) => o.pools.map((p) => p.seat)));
  assert.deepEqual(kinds('GEN', false), new Set(['OPEN']));
  assert.deepEqual(kinds('OBC-NCL', false), new Set(['OPEN', 'OBC']));
  assert.deepEqual(kinds('SC', true), new Set(['OPEN', 'SC', 'Open (PwD)', 'SC (PwD)']));
});
test('NEET: the chance is the lower of the last two years', () => {
  for (const o of neetOptions(neet, { rank: 20000, category: 'GEN', pwd: false })) {
    const same = neet.moves.map((m) => neetOptions({ ...neet, moves: [m] }, { rank: 20000, category: 'GEN', pwd: false }).find((x) => x.key === o.key).pools[0].p);
    assert.ok(o.pools[0].p <= Math.min(...same) + 1e-9); break;
  }
  assert.deepEqual(neetOptions(neet, { rank: 0, category: 'GEN', pwd: false }), []);
});
test('NEET: no two colleges share a name', () => assert.deepEqual(neet.colleges.filter((c, i) => neet.colleges.indexOf(c) !== i), []));

const at = (list, code, course) => list.find((o) => o.degree === `KEA code ${code}` && o.course === course);
test('KCET: cutoffs match KEA\'s own files', () => {
  // Read by eye from the 2025 and 2026 PDFs. The database many people use has the E003 row in the wrong columns.
  const cse = at(kcetOptions(kcet, { rank: 100, category: '2A', rural: true, kannada: true }), 'E001', 'Computer Science and Engineering');
  const closing = Object.fromEntries(cse.pools.map((p) => [p.seat, p.closing.slice(1)]));
  assert.deepEqual(closing.OPEN, [5020, 6659]); assert.equal(closing['2A, rural'][1], 9605);
  const industrial = at(kcetOptions(kcet, { rank: 100, category: '3B' }), 'E003', 'Industrial Engineering and Management');
  assert.equal(industrial.pools.find((p) => p.seat === '3B').closing[1] >= 41587, true);
});
test('KCET: you see general merit, your own category, and only the quotas you ticked', () => {
  const kinds = (you) => [...new Set(kcetOptions(kcet, { rank: 50000, ...you }).flatMap((o) => o.pools.map((p) => p.seat)))].sort();
  assert.deepEqual(kinds({ category: 'GM' }), ['OPEN']);
  assert.deepEqual(kinds({ category: '2A' }), ['2A', 'OPEN']);
  assert.deepEqual(kinds({ category: 'S3', rural: true }), ['General merit, rural', 'OPEN', 'SC (C, 80% part)', 'SC (C, 80% part), rural']);
});
test('KCET: no impossible ranks, and no course listed twice at one college', () => {
  for (const [, , cells] of kcet.rows) for (const cell of cells) for (const rank of cell.slice(1)) assert.ok(rank < 330000);
  const keys = kcetOptions(kcet, { rank: 50000, category: 'GM', rural: true, kannada: true }).map((o) => o.key);
  assert.equal(new Set(keys).size, keys.length);
});
