import { say } from '../public/lang.js';
import { SEATS, PAPERS, advise, grantsFor } from '../public/seat.js';
import test from 'node:test';
import * as usage from '../public/usage.js';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { addPast, checkList, unpack, NO_FILTERS, SORTS, advancedRank, band, catalog, chance, eligible, kcetOptions, mainRank, marksFor, narrow, neetOptions, neetRank, options, order, roughly, seatsAt, shift, shiftPercentile, VIT_FEES, vitCloses, vitOptions, vitPick, wouldGet } from '../public/engine.js';

const read = (f) => JSON.parse(readFileSync(new URL(`../public/data/${f}.json`, import.meta.url)));
const whole = (f) => addPast(unpack(read(`${f}-now`)), read(`${f}-past`));
const data = read('josaa'), vit = read('vit'), neet = read('neet'), kcet = whole('kcet'), marks = read('marks');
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
test('PwD candidates in a reserved category also see OPEN (PwD) seats, by their common PwD rank', () => {
  const r = { main: { crl: 90000, category: 20000, pwd: 300, openpwd: 900 }, category: 'SC', pwd: true }, pools = options(data, you(r)).flatMap((o) => o.pools);
  assert.deepEqual([...new Set(pools.map((p) => p.seat))].sort(), ['OPEN', 'OPEN (PwD)', 'SC', 'SC (PwD)']);
  for (const p of pools) assert.equal(p.rank, { OPEN: 90000, 'OPEN (PwD)': 900, SC: 20000, 'SC (PwD)': 300 }[p.seat]);
  assert.ok(options(data, you({ ...r, main: { ...r.main, openpwd: 0 } })).every((o) => o.pools.every((p) => p.seat !== 'OPEN (PwD)')));
});
test('CSAB: each entry is a real JoSAA seat, and matches CSAB\'s own list', () => {
  const csab = JSON.parse(readFileSync(new URL('../public/data/csab.json', import.meta.url), 'utf8')); assert.ok(csab.length > 4000); for (const y of [1, 2]) assert.ok(csab.some((r) => r[y] > 1e6), 'ranks over 10 lakh, which CSAB writes like 1.2e+006, were dropped');
  for (const [i, ...r] of csab) { assert.ok(data.rows[i]); assert.ok(r.some(Boolean) && r.every((n) => Number.isInteger(n) && n >= 0)); }
  const find = (n, c, q, s, w) => csab.find(([i]) => { const x = data.rows[i]; return data.institutes[x[0]][0] === n && data.courses[x[1]][0] === c && data.quotas[x[2]] === q && data.seats[x[3]] === s && x[4] === w; });
  assert.equal(find('NIT Jalandhar', 'Artificial Intelligence', 'HS', 'OPEN', 0)[1], 22322); assert.equal(find('NIT Jalandhar', 'Artificial Intelligence', 'OS', 'OPEN', 1)[1], 29021);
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
test('VIT: fee categories get likelier as they cost more, and later ranks never do better', () => {
  assert.ok(vit.flatMap((v) => v[2].flat()).length >= 500); assert.ok(vit.flatMap((v) => v[3].flat()).length >= 440);
  for (const rank of [500, 8000, 20000, 20001, 33000, 60000, 90000, 200000]) for (const o of vitOptions(vit, rank)) {
    const known = o.categories.filter((c) => c.p !== null); assert.equal(o.categories.length, 5);
    known.forEach((c, i) => assert.ok(c.p >= 1 && c.p <= 98 && (!i || c.p >= known[i - 1].p), `${o.campus} ${o.branch} ${rank}`));
  }
  const core = (rank) => vitOptions(vit, rank).find((v) => v.campus === 'Vellore' && v.branch.includes('core')).categories;
  assert.equal(core(300)[4].band, 'likely'); assert.ok(core(60000).every((c) => c.band === 'unlikely'));
  assert.ok(core(15000)[0].p < 15 && core(15000)[4].p >= 40);
});
test('VIT: 2025 alone predicts what students got in 2026 fairly well, and Unlikely means it', () => {
  const only = vit.map(([c, b, , last, phases]) => [c, b, [[], [], [], [], []], last, phases]), n = { likely: 0, possible: 0, reach: 0, unlikely: 0, '': 0 }; let all = 0;
  vit.forEach(([, , now], i) => now.forEach((ranks, c) => ranks.forEach((rank) => { n[vitOptions(only, rank)[i].categories[c].band]++; all++; })));
  assert.ok((n.likely + n.possible) / all > .68, JSON.stringify(n)); assert.ok(n.unlikely / all < .04, JSON.stringify(n));
});
test('VIT: hiding any 2026 seat, the rest still say it could be had', () => {
  let right = 0, cheaper = 0, all = 0, below = 0;
  vit.forEach(([, , now], i) => now.forEach((ranks, c) => ranks.forEach((rank, n) => { const less = structuredClone(vit); less[i][2][c].splice(n, 1); const got = vitOptions(less, rank)[i].categories; all++; if (got[c].p >= 40) right++; if (c) { below++; if (got[c - 1].p >= 40) cheaper++; } })));
  assert.ok(right / all > .9, `${right} of ${all}`); assert.ok(cheaper / below < .1, `${cheaper} of ${below}`);
});
test('VIT: the seats we use fit each other, and VIT runs every branch', () => {
  for (const [campus, branch, ...years] of vit) for (const cats of years.slice(0, 2)) { vitCloses(cats).forEach(([open, gone]) => assert.ok(!gone || open <= gone)); cats.forEach((ranks, c) => { const paid = Math.min(...cats.slice(c + 1).flat()); assert.ok(!ranks.length || Math.max(...ranks) <= paid * 1.11, `${campus} ${branch} ${c + 1}`); }); }
  const now = read('vit-now'); assert.deepEqual(vit.filter(([c, b]) => !now[c].includes(b) && !b.includes('not given')).map(([c, b]) => `${c} ${b}`), ['Chennai CSE (Cyber Physical Systems)', 'Vellore Electronics and Computer Science']);
});
test('VIT: the pick stays inside what you\'d pay', () => {
  for (const o of vitOptions(vit, 15000)) for (let most = 1; most <= 5; most++) { const p = vitPick(o, most); assert.ok(!p || p.category <= most); }
  assert.deepEqual(VIT_FEES, [...VIT_FEES].sort((a, b) => a - b));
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

test('JEE Advanced marks give the ranks in the IITs\' reports', () => {
  assert.deepEqual(advancedRank(marks.advanced[2026].CRL, 100), [23602, 24300]);
  assert.deepEqual(advancedRank(marks.advanced[2025].CRL, 100), [16502, 17100]);
  assert.deepEqual(advancedRank(marks.advanced[2026].CRL, 330), [1, 100]);
  assert.deepEqual(advancedRank(marks.advanced[2026].CRL, 92), [29302, 30190]);
  assert.equal(advancedRank(marks.advanced[2026].CRL, 91), null);
  assert.deepEqual(advancedRank(marks.advanced[2026].ST, 46), [2402, 2552]);
});
test('NEET marks give the ranks NTA published', () => {
  for (const year of [2025, 2026]) for (const [rank, m] of marks.neet[year]) assert.equal(neetRank(marks.neet[year], m), rank);
  assert.equal(neetRank(marks.neet[2026], 720), 1);
  assert.equal(neetRank(marks.neet[2026], 100), null);
});
test('JEE Main: the General cutoff lands on the size of the General list', () => {
  assert.ok(Math.abs(mainRank(93.4123549, marks.main[2026]) / 101264 - 1) < 0.005);
  assert.ok(Math.abs(mainRank(93.1023262, marks.main[2025]) / 101271 - 1) < 0.005);
  assert.equal(mainRank(100, marks.main[2026]), 1);
});
test('more marks never give a worse rank', () => {
  for (const lists of Object.values(marks.advanced)) for (const points of Object.values(lists)) {
    let last = Infinity;
    for (let m = points.at(-1)[1]; m <= 360; m++) { const [from, to] = advancedRank(points, m); assert.ok(from <= to && to <= last); last = to; }
  }
  for (const points of Object.values(marks.neet)) { let last = Infinity; for (let m = points.at(-1)[1]; m <= 720; m++) { const r = neetRank(points, m); assert.ok(r >= 1 && r <= last, `${m}`); last = r; } }
});
test('estimates are rounded to three figures', () => assert.deepEqual([7, 123, 4567, 101349].map(roughly), [7, 123, 4570, 101000]));
test('JEE Main shifts: every estimate is inside the range we show', () => {
  for (const [key, tables] of Object.entries(marks.shifts)) for (const points of tables) for (const [p, m] of points) {
    const { low, high } = shiftPercentile(tables, m);
    assert.ok((low === null || low <= p + 1e-9) && (high === null || high >= p - 1e-9), `${key} ${m}`);
  }
});
test('JEE Main shifts: more marks never lower the percentile', () => {
  for (const tables of [...Object.values(marks.shifts), Object.values(marks.shifts).flat()]) {
    let low = -1, high = -1;
    for (let m = -75; m <= 300; m++) { const r = shiftPercentile(tables, m), l = r.low ?? 0, h = r.high ?? 100; assert.ok(l >= low && h >= high && l <= h, `${m}`); low = l; high = h; }
  }
});
test('JEE Main shifts: April 2026 is within our 5 marks of the range NTA gave (165 to 196)', () => {
  const at99 = Object.entries(marks.shifts).filter(([k]) => k.startsWith('2026-04')).flatMap(([, t]) => t.map((p) => p.find(([x]) => x === 99)[1]));
  assert.ok(Math.abs(Math.min(...at99) - 165) <= 5 && Math.abs(Math.max(...at99) - 196) <= 5);
});
test('marks needed for a percentile cover every estimate, give or take 5', () => {
  assert.deepEqual(marksFor(marks.shifts['2026-04-06-1'], 99), [155, 178]);
  assert.equal(marksFor(marks.shifts['2025-01-22-1'], 99.9), null);
});

const colleges = read('colleges'), rounds = read('rounds'), jeeInfo = (n) => colleges.jee[n];
const mains = options(data, you({ main: { ...none, crl: 22000 } }));
test('filters: several in one group widen, separate groups narrow', () => {
  assert.equal(narrow(mains, NO_FILTERS).length, mains.length);
  const cs = narrow(mains, { fields: ['computing'] }), ec = narrow(mains, { fields: ['electronics'] });
  assert.equal(narrow(mains, { fields: ['computing', 'electronics'] }).length, cs.length + ec.length);
  assert.ok(narrow(mains, { fields: ['computing'], courses: ['Civil Engineering'] }).some((o) => o.course === 'Civil Engineering'));
  assert.ok(narrow(mains, { fields: ['computing'], kinds: ['nit'] }).every((o) => o.field === 'computing' && o.kind === 'nit'));
  const kerala = narrow(mains, { places: ['Kerala'] }, jeeInfo);
  assert.ok(kerala.length && kerala.every((o) => colleges.jee[o.institute].place === 'Kerala'));
  assert.ok(narrow(mains, { words: 'calicut kerala' }, jeeInfo).every((o) => o.institute.includes('Calicut')));
});
test('sorting keeps everything and puts the right one first', () => {
  for (const by of Object.keys(SORTS)) assert.equal(order(mains, by, jeeInfo).length, mains.length);
  assert.equal(order(mains, 'safe')[0].ratio, Math.max(...mains.map((o) => o.ratio)));
  assert.equal(shift(order(mains, 'easier')[0]), Math.max(...mains.map(shift)));
});
test('a course in the results is always one the picker offers', () => {
  const lists = [['main', data, mains], ['advanced', data, options(data, you({ advanced: { ...none, crl: 5000 } }))], ['neet', neet, neetOptions(neet, { rank: 9000, category: 'GEN' })], ['kcet', kcet, kcetOptions(kcet, { rank: 9000, category: 'GM' })]];
  for (const [exam, file, list] of lists) { const keys = new Set(catalog(exam, file).map((o) => o.key)); assert.ok(list.length && list.every((o) => keys.has(o.key)), exam); }
});
test('a college page shows the same closing ranks as the results', () => {
  for (const o of mains.slice(0, 200)) assert.ok(seatsAt('main', data, o.institute, 'OPEN').some((s) => s.key === o.key && s.closing[2] === o.best.closing[2]), o.key);
  assert.ok(seatsAt('neet', neet, 'AIIMS, New Delhi', 'Open').length && seatsAt('kcet', kcet, kcet.colleges[0][0], 'GMG').length);
});
test('rounds line up with the seats', () => {
  assert.equal(rounds.length, data.rows.length);
  // The best rank admitted can't be later than where the last round closed.
  assert.ok(rounds.every(([open], i) => open <= data.rows[i][5]));
});
test('introductions and extra photos are whole and credited', () => {
  const notes = JSON.parse(readFileSync(new URL('../public/data/notes.json', import.meta.url))), articles = new Set(Object.values(colleges).flatMap((l) => Object.values(l).map((c) => c.article)));
  for (const [name, n] of Object.entries(notes)) {
    assert.ok(articles.has(name), name); if (n.text) assert.ok(n.text.length <= 420 && /[.!)]$/.test(n.text) && !/[<{|]/.test(n.text), `${name}: ${n.text}`); if (n.acres) assert.ok(n.acres >= 2 && n.acres <= 5000, name);
    for (const p of n.photos || []) { assert.ok(p.by && p.license && /^https:/.test(p.page), name); assert.ok(existsSync(new URL(`../public/photos/${p.photo}.webp`, import.meta.url)), p.photo); }
  }
});
test('every photo is on disk and says who took it', () => {
  for (const list of Object.values(colleges)) for (const [name, c] of Object.entries(list)) if (c.photo) { assert.ok(c.by && c.license && c.page, name); assert.ok(existsSync(new URL(`../public/photos/${c.photo}.webp`, import.meta.url)), name); }
});
test('every JEE college has a state', () => { for (const [n] of data.institutes) assert.ok(colleges.jee[n]?.place, n); });

test('COMEDK: one rank for everyone, and region seats only when asked for', async () => {
  const { comedkOptions, seatsAt } = await import('../public/engine.js'), data = read('comedk'), plain = comedkOptions(data, { rank: 9000 }), more = comedkOptions(data, { rank: 9000, kkr: true });
  assert.ok(plain.length > 500); assert.ok(plain.every((o) => o.pools.every((p) => p.seat === 'OPEN'))); assert.ok(more.some((o) => o.pools.some((p) => p.seat !== 'OPEN'))); assert.deepEqual(comedkOptions(data, { rank: 0 }), []);
  const rv = data.colleges.find(([n]) => n.startsWith('R V College'))[0], cse = seatsAt('comedk', data, rv, 'GM').find((s) => s.course === 'Computer Science and Engineering'); assert.equal(cse.closing[2], 510); assert.ok(plain.some((o) => o.key.startsWith(rv)));
});
test('MHT CET: seats follow category, home university, women-only and fee waiver choices', async () => {
  const { mhtOptions, mhtRank } = await import('../public/engine.js'), data = whole('mht'), you = { rank: 15000, category: 'OPEN', home: -1 }, seats = (more) => mhtOptions(data, { ...you, ...more }).flatMap((o) => o.pools.map((p) => ({ ...p, o })));
  const base = seats({}); assert.ok(base.length > 1000); assert.ok(base.every((p) => p.seat === 'OPEN' && !p.female && p.quota !== 'HU'));
  assert.ok(seats({ category: 'OBC' }).some((p) => p.seat === 'OBC')); assert.ok(!seats({ category: 'OBC' }).some((p) => p.seat === 'SC')); assert.ok(seats({ female: true }).some((p) => p.female)); assert.ok(seats({ tfws: true }).some((p) => p.seat === 'Tuition fee waiver'));
  const pune = data.universities.indexOf('Savitribai Phule Pune University'), area = new Map(data.colleges.map((c) => [c[0], c[3]])); assert.ok(pune >= 0);
  for (const p of seats({ home: pune })) if (p.quota !== 'SL') assert.equal(p.quota === 'HU', area.get(p.o.institute) === pune);
  assert.equal(mhtRank(marks.mhtLadder, 99), 4347); assert.equal(mhtRank(marks.mhtLadder, 100), marks.mhtLadder[0][1]); assert.equal(mhtRank(marks.mhtLadder, 0), null); assert.ok(marks.mhtLadder.every(([p, r], i, l) => !i || (p < l[i - 1][0] && r > l[i - 1][1])));
});
test('TNEA shows open seats to everyone, and reserved ones only to who can take them', async () => {
  const { tneaOptions, mhtRank, seatsAt } = await import('../public/engine.js'), data = read('tnea'), kinds = (category) => [...new Set(tneaOptions(data, { rank: 30000, category }).flatMap((o) => o.pools.map((p) => p.seat)))].sort();
  for (const [c, want] of [['OC', ['OPEN']], ['BC', ['BC', 'OPEN']], ['BCM', ['BCM', 'OPEN']], ['MBC', ['MBC', 'OPEN']], ['SC', ['OPEN', 'SC']], ['SCA', ['OPEN', 'SC', 'SCA']], ['ST', ['OPEN', 'ST']]]) assert.deepEqual(kinds(c), want, c);
  assert.deepEqual(tneaOptions(data, { rank: 0, category: 'OC' }), []);
  for (const o of tneaOptions(data, { rank: 30000, category: 'BC' })) for (const p of o.pools) assert.ok(p.closing[0] === 0 && p.closing[2] > 0 && p.p >= 0 && p.p <= 1);
  const ceg = data.colleges.find((c) => c[2] === '1')[0], cse = seatsAt('tnea', data, ceg, 'OC').find((s) => s.course === 'Computer Science and Engineering'); assert.ok(cse.closing[2] < 1500);
  const l = marks.tneaLadder; assert.ok(l.length > 200 && l.every(([m, r], i) => !i || (m < l[i - 1][0] && r >= l[i - 1][1]))); assert.ok(mhtRank(l, 190) < mhtRank(l, 189.5)); assert.equal(mhtRank(l, 10), null);
});
test('the split data files fit together, show gaps as 0, and refuse a part from another build', () => {
  for (const f of ['mht', 'kcet']) {
    const now = read(`${f}-now`), past = read(`${f}-past`), data = unpack(now), cells = data.rows.flatMap((r) => r.at(-1)); assert.equal(cells.length, past.first.length); assert.equal(past.first.length, past.before.length);
    assert.ok(cells.every((c) => c.length === 5 && c[1] > 0 && c[2] >= 0 && !c[3] && !c[4])); assert.throws(() => addPast(data, { ...past, key: 1 })); addPast(data, past);
    assert.ok(cells.every((c) => c.every((n) => Number.isInteger(n) && n >= 0))); assert.ok(cells.some((c) => c[3]) && cells.some((c) => !c[3]));
  }
});
test('COMEDK fees: nearly every course has one, and none are out of range', () => {
  const d = JSON.parse(readFileSync(new URL('../public/data/comedk.json', import.meta.url), 'utf8')), fees = d.rows.map((r) => r[3]);
  assert.ok(fees.filter(Boolean).length > fees.length * .99); assert.ok(fees.every((n) => !n || (n >= 30000 && n <= 322000)));
  const bms = d.colleges.findIndex(([n]) => n.startsWith('BMS College')), cs = d.courses.findIndex(([n]) => n === 'Computer Science and Engineering'); assert.equal(d.rows.find((r) => r[0] === bms && r[1] === cs)[3], 322000);
});
test('state NEET seats: no candidate details, and ranks that make sense', () => {
  const d = JSON.parse(readFileSync(new URL('../public/data/neet-state.json', import.meta.url), 'utf8'));
  for (const s of Object.values(d)) { assert.ok(s.colleges.length > 90); for (const r of s.rows) { assert.equal(r.length, 7); assert.ok(s.colleges[r[0]] && s.seats[r[2]] && r[5] > 100 && r[5] < 2500000); } }
  const at = (state, name) => { const s = d[state], i = s.colleges.findIndex(([n]) => n === name); return s.rows.find((r) => r[0] === i && !r[1] && !r[2] && !r[3])[5]; };
  assert.equal(at('Karnataka', 'Bangalore Medical College'), 2655); assert.equal(at('Maharashtra', 'G.S. Medical College'), 2859);
});
test('engineering NIRF ranks are all from 2025, and no two colleges share one unless NIRF tied them', () => {
  const d = JSON.parse(readFileSync(new URL('../public/data/colleges.json', import.meta.url), 'utf8')), ranked = Object.entries(d.jee).filter(([, c]) => c.nirf);
  assert.ok(ranked.length > 45); assert.ok(ranked.every(([, c]) => c.year === 2025 && c.nirf <= 100)); assert.equal(new Set(ranked.map(([, c]) => c.nirf)).size, ranked.length); assert.equal(d.jee['NIT Warangal'].nirf, 28); assert.equal(d.jee['IIT Madras'].nirf, 1);
});
test('medical and dental NIRF ranks are all from 2025 and never mixed up', () => {
  const d = JSON.parse(readFileSync(new URL('../public/data/colleges.json', import.meta.url), 'utf8')).neet, ranked = Object.entries(d).filter(([, c]) => c.nirf);
  for (const [dental, size, last] of [[false, 38, 50], [true, 29, 40]]) { const list = ranked.filter(([, c]) => !!c.dental === dental); assert.equal(list.length, size); assert.equal(new Set(list.map(([, c]) => c.nirf)).size, size); assert.ok(list.every(([n, c]) => c.year === 2025 && c.nirf <= last && /dent|D\.C\.|Den Sci/i.test(n) === dental)); }
  assert.equal(d['Maulana Azad Institute of Dental Sciences, New Delhi'].nirf, 3);
  assert.equal(d['AIIMS, New Delhi'].nirf, 1); assert.equal(d['JIPMER Puducherry'].nirf, 4); assert.equal(d['Chettinad Hospital & Research Institute, Kanchipuram'].nirf, 49);
});
test('usage: nothing that could name someone gets through', () => {
  assert.equal(usage.counted, false); assert.equal(usage.band(14302), '10000-20000'); assert.equal(usage.band(1), '0-100'); assert.equal(usage.band(0), 'none'); assert.equal(usage.band(2e6), 'over 1000000'); assert.equal(usage.few(7), '6-10');
  assert.equal(usage.collegeLike('Ramesh Kumar'), ''); assert.equal(usage.collegeLike('ramesh 9876543210 college'), ''); assert.equal(usage.collegeLike('a@b.com college'), ''); assert.equal(usage.collegeLike('Christ College Pune'), 'christ college pune');
  assert.equal(usage.plainError('No college "Ramesh" at https://x.in/collego/neet/#see?rank=14302 for 14302'), 'No college "…" at  for N');
});
test('the list check finds what matters and stays quiet otherwise', () => {
  const of = (...bands) => listOf(bands.map((band) => (band ? { band } : null))), kinds = (l) => l.map((f) => f.kind);
  assert.deepEqual(checkList([]), []); assert.deepEqual(kinds(of('reach', 'reach')), ['nosafe', 'short']); assert.deepEqual(of('reach', 'close', 'good', 'safe', 'safe', 'safe'), []);
  assert.deepEqual(of('safe', 'reach', 'safe', 'good', 'safe', 'safe'), [{ kind: 'hidden', after: 1, at: [2, 4] }]); assert.deepEqual(of('reach', null, 'good', 'safe', 'safe', 'safe'), [{ kind: 'closed', at: [2] }]);
});
function listOf(l) { return checkList(l); }
test('a budget keeps only courses with a known fee inside it, and distances are right', async () => {
  const l = [{ fee: 150000 }, { fee: 235000 }, {}].map((o, i) => ({ institute: `${i}`, course: '', kind: '', degree: '', ...o })); assert.deepEqual(narrow(l, { fee: 200000 }).map((o) => o.institute), ['0']); assert.equal(narrow(l, {}).length, 3);
  const { CITIES, km } = await import('../public/home.js'), places = JSON.parse(readFileSync(new URL('../public/data/colleges.json', import.meta.url))); assert.equal(km(CITIES.Delhi, CITIES.Mumbai), 1150); assert.equal(km(CITIES.Pune, CITIES.Pune), 0);
  for (const [c, [a, b]] of Object.entries(CITIES)) assert.ok(a > 8 && a < 35 && b > 68 && b < 95, c);
  for (const [c, name] of [['Raipur', 'NIT Raipur'], ['Rourkela', 'NIT Rourkela'], ['Warangal', 'NIT Warangal'], ['Patna', 'NIT Patna'], ['Agartala', 'NIT Agartala'], ['Srinagar', 'NIT Srinagar'], ['Surat', 'SVNIT Surat'], ['Nagpur', 'VNIT Nagpur'], ['Bhopal', 'MANIT Bhopal'], ['Jaipur', 'MNIT Jaipur']]) { const at = places.jee[name]?.at; if (at) assert.ok(km(CITIES[c], at) <= 40, `${name} ${km(CITIES[c], at)}`); }
});

test('what to do with a seat follows each counselling\'s own rules', () => {
  assert.equal(advise('main', 0, 1, 0)[0], 'Freeze'); assert.equal(advise('main', 0, 5, 2)[0], 'Float'); assert.equal(advise('main', 1, 5, 2, true)[0], 'Slide or float'); assert.equal(advise('main', 4, 5, 2)[0], 'Accept it');
  assert.match(advise('mht', 0, 1, 0)[0], /by itself/); assert.equal(advise('mht', 0, 2, 1)[0], 'Accept and stay in'); assert.match(advise('mht', 1, 3, 2)[0], /by itself/); assert.match(advise('mht', 2, 6, 2)[0], /by itself/); assert.equal(advise('mht', 2, 7, 2)[0], 'Accept and stay in');
  assert.equal(advise('kcet', 0, 4, 1)[0], 'Choice 2'); assert.match(advise('kcet', 1, 4, 1)[0], /^Choice 1/); assert.equal(advise('comedk', 2, 4, 1)[0], 'Accept & Freeze'); assert.equal(advise('neet', 2, 4, 1)[0], 'Join it'); assert.equal(advise('tnea', 0, 1, 0)[0], 'Accept and Join'); assert.match(advise('tnea', 0, 3, 2)[0], /^Accept and Upward/);
  for (const [id, s] of Object.entries(SEATS)) { assert.ok(PAPERS[id].all.length > 3, id); for (const [name, says, mind] of s.rounds) assert.ok(name && says.length && mind, id); }
});
test('scholarships are only hidden when something rules them out', () => {
  const names = (m) => grantsFor(m).map((g) => g.name).join(); assert.match(names({ to: 'eng' }), /SC students.*ST students/); assert.doesNotMatch(names({ to: 'eng', cat: 'GEN' }), /SC students|ST students/);
  assert.match(names({ to: 'eng', girl: true, income: 8 }), /Pragati/); assert.doesNotMatch(names({ to: 'eng', girl: true, income: 10 }), /Pragati/); assert.doesNotMatch(names({ to: 'med', girl: true }), /Pragati/); assert.doesNotMatch(names({ income: 6 }), /Central Sector/);
});

test('a translation keeps the spaces and leaves names alone', () => { const list = { 'My list': 'मेरी सूची' }; assert.equal(say(' My list ', list), ' मेरी सूची '); assert.equal(say('IIT Bombay', list), 'IIT Bombay'); assert.equal(say('  ', list), '  '); });

test('KEAM and WBJEE seats follow who can take them', async () => {
  const { keamOptions, wbjeeOptions } = await import('../public/engine.js'), read = (id) => JSON.parse(readFileSync(new URL(`../public/data/${id}.json`, import.meta.url))), k = read('keam'), w = read('wbjee'), seats = (l) => new Set(l.flatMap((o) => o.pools.map((p) => p.seat)));
  const sm = keamOptions(k, { rank: 12000, category: 'SM', from: 'K' }); assert.ok(sm.length > 500); assert.equal(seats(sm).size, 1); assert.ok(seats(keamOptions(k, { rank: 12000, category: 'EZ', from: 'K' })).size > 1);
  const home = wbjeeOptions(w, { rank: 8000, category: 'AI', home: true }), out = wbjeeOptions(w, { rank: 8000, category: 'AI', home: false }); assert.ok(home.length > out.length); assert.ok(out.every((o) => o.pools.every((p) => p.quota !== 'HS')));
});
test('spelling mistakes are put right, and real words left alone', async () => {
  const { respell } = await import('../public/engine.js'), texts = ['college of engineering trivandrum', 'psg tech coimbatore', 'nit karnataka surathkal', 'computer science'];
  assert.match(JSON.stringify(respell(['trivandram', 'surathkl'], texts)), /trivandrum.*surathkal/i); assert.doesNotMatch(JSON.stringify(respell(['zzzzqq'], texts)), /trivandrum|coimbatore/i);
});
test('a list built for you is short, spread out and in a sensible order', async () => {
  const { keamOptions, pickList, shortCode } = await import('../public/engine.js'), k = JSON.parse(readFileSync(new URL('../public/data/keam.json', import.meta.url))), all = keamOptions(k, { rank: 12000, category: 'SM', from: 'K' }), list = pickList(all, { aim: 'even', size: 16, most: 3 });
  assert.ok(list.length > 8 && list.length <= 16); assert.equal(new Set(list.map((o) => o.key)).size, list.length); const per = {}; for (const o of list) per[o.institute] = (per[o.institute] || 0) + 1; assert.ok(Math.max(...Object.values(per)) <= 3); assert.ok(list.some((o) => o.band === 'safe'));
  assert.equal(new Set(all.map((o) => shortCode(o.key))).size, all.length);
});

test('floating moves up when it can, sliding stays at the same institute, and nobody loses a seat', async () => {
  const { nextSeat } = await import('../public/seat.js'), at = ['A', 'B', 'A', 'C'], open = [[false, false, true], [false, true, true], [true, true, true], [true, true, true]];
  assert.equal(nextSeat(open, 0), 2); assert.equal(nextSeat(open, 1, 2), 1); assert.equal(nextSeat(open, 1, 2, true, at), 2); assert.equal(nextSeat(open, 2, 2, true, at), 0); assert.equal(nextSeat([[false]], 0), -1); assert.equal(nextSeat([[], [false, false]], 1, 1), 1);
});
