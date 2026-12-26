/** Works out which seats a rank could reach. No page code here, so it can be tested on its own. */

const FEMALE = 4, THIS = 5, LAST = 6, BEFORE = 7, FIRST = 8;
export const CHANCES = [
  { id: 'reach', from: 0.08, name: 'Reach' },
  { id: 'close', from: 0.3, name: 'Could go either way' },
  { id: 'good', from: 0.6, name: 'Good chance' },
  { id: 'safe', from: 0.9, name: 'Safe' },
];
const size = (closing) => (closing < 100 ? 0 : closing < 1000 ? 1 : closing < 10000 ? 2 : 3);

/** The share of past seats like this one that would have closed at or after your rank, judging by how far closing ranks moved in a year. */
export const chance = (rank, closing, open, moves) => stayed(moves[`${open ? 'open' : 'reserved'}${size(closing)}`], rank / closing);
function stayed(spread, need) {
  if (need <= spread[0]) return 1;
  if (need > spread.at(-1)) return 0;
  const i = spread.findIndex((v) => v >= need);
  const part = spread[i] === spread[i - 1] ? 0 : (need - spread[i - 1]) / (spread[i] - spread[i - 1]);
  return 1 - (i - 1 + part) / (spread.length - 1);
}
export const band = (p) => CHANCES.findLast((c) => p >= c.from)?.id;

// These two split their home-state seats, so people from these places have a quota of their own there.
const SPLIT = { 'NIT Goa': ['Goa'], 'NIT Srinagar': ['Jammu and Kashmir', 'Ladakh'] };

/** Whether someone from this state can use a quota at an institute. `split` lists states with a quota of their own there. */
export function eligible(quota, home, state, fixed, split = []) {
  if (quota === 'AI') return true;
  if (fixed[quota]) return fixed[quota].includes(state);
  if (quota === 'HS') return home.includes(state);
  return !home.includes(state) && !split.includes(state);
}

/**
 * you: { main: {crl, category, pwd, openpwd}, advanced: the same, category: 'GEN'|'EWS'|'OBC-NCL'|'SC'|'ST', pwd, female, state }
 * `pwd` is the PwD rank in your own category, and `openpwd` the common PwD rank. General candidates only have the one, in `pwd`.
 * Everyone with a PwD certificate can take OPEN (PwD) seats, whatever their category (JoSAA business rules, table of virtual programmes).
 * Returns one entry per course, with the pool that gives the best chance first.
 */
export function options(data, you) {
  const found = new Map();
  for (const [at, row] of data.rows.entries()) {
    const [i, c, q, s] = row;
    const place = data.institutes[i], seat = data.seats[s], quota = data.quotas[q];
    if (row[FEMALE] && !you.female) continue;
    const pwd = seat.endsWith('(PwD)'), group = seat.replace(' (PwD)', '');
    if ((pwd && !you.pwd) || (group !== 'OPEN' && group !== you.category)) continue;
    const ranks = place[1] === 'iit' ? you.advanced : you.main;
    const rank = pwd ? (group === 'OPEN' && you.category !== 'GEN' ? ranks.openpwd : ranks.pwd) : group === 'OPEN' ? ranks.crl : ranks.category;
    if (!rank) continue;
    if (!eligible(quota, place[2], you.state, data.fixed, SPLIT[place[0]])) continue;
    const pool = { seat, quota, female: !!row[FEMALE], rank, closing: [row[BEFORE], row[LAST], row[THIS]], first: row[FIRST], at, p: chance(rank, row[THIS], group === 'OPEN', data.moves), ratio: row[THIS] / rank };
    const key = `${place[0]}|${data.courses[c][0]}|${data.courses[c][1]}`;
    if (!found.has(key)) found.set(key, { key, institute: place[0], kind: place[1], course: data.courses[c][0], degree: data.courses[c][1], field: data.courses[c][2], pools: [] });
    found.get(key).pools.push(pool);
  }
  return rate([...found.values()]);
}
function rate(list) {
  for (const o of list) { o.pools.sort((a, b) => b.ratio - a.ratio); o.p = Math.max(...o.pools.map((x) => x.p)); o.best = o.pools.find((x) => x.p === o.p); o.ratio = o.best.ratio; o.band = band(o.p); }
  return list.sort((a, b) => a.ratio - b.ratio);
}

const NEET_KINDS = ['nit', 'iit', 'other'], NEET_QUOTAS = ['AIQ', 'Open', 'Deemed'];
const neetSize = (closing) => (closing < 1000 ? 0 : closing < 30000 ? 1 : closing < 200000 ? 2 : 3);
/** NEET all India counselling. Everyone has one rank here, whatever their category. you: { rank, category, pwd } */
export function neetOptions(data, you) {
  const found = new Map();
  if (!you.rank) return [];
  for (const [i, c, q, s, now, last, before, first] of data.rows) {
    const seat = data.categories[s], group = seat.replace(' PwD', '');
    if (seat.endsWith('PwD') && !you.pwd) continue;
    if (group !== 'Open' && group !== you.category.replace('-NCL', '')) continue;
    const type = `${q === 2 ? 'deemed' : s === 0 ? 'open' : s < 5 ? 'reserved' : 'pwd'}${neetSize(now)}`;
    const pool = { seat: seat === 'Open' ? 'OPEN' : seat.replace(' PwD', ' (PwD)'), quota: NEET_QUOTAS[q], female: false, rank: you.rank, closing: [before, last, now], first, p: Math.min(...data.moves.map((m) => stayed(m[type], you.rank / now))), ratio: now / you.rank };
    const institute = data.colleges[i], course = data.courses[c], key = `${institute}|${course}|${q === 2 ? 'Private' : ''}`;
    if (!found.has(key)) found.set(key, { key, institute, kind: NEET_KINDS[q], course, degree: q === 2 ? 'private seat' : 'government seat', field: course, pools: [] });
    found.get(key).pools.push(pool);
  }
  return rate([...found.values()]);
}

/** Puts a data file saved by tools/packed.py back together: rows ending in lists of [seat, 2026, 2025, 2024, round 1]. 2024 and round 1 are 0 until addPast(). */
export function unpack({ now, last, ...data }) {
  let i = 0;
  data.rows = data.rows.map((row) => { let n = 0; return [...row.slice(0, -1), row.at(-1).map((s) => { n += now[i]; const l = last[i++]; return [s, n, l === '' ? 0 : n + l, 0, 0]; })]; });
  return data;
}
/** Fills in 2024 and round 1, in place. Files from two different builds don't fit together, so those are refused. */
export function addPast(data, { key, before, first }) {
  if (key !== data.key) throw new Error('These files are from different builds');
  let i = 0; for (const row of data.rows) for (const c of row.at(-1)) { const b = before[i], f = first[i++]; c[3] = b === '' ? 0 : (c[2] || c[1]) + b; c[4] = f === '' ? 0 : c[1] + f; }
  data.whole = true; return data;
}
const kcetSize = (closing) => (closing < 5000 ? 0 : closing < 25000 ? 1 : closing < 80000 ? 2 : 3);
const KCET_GROUPS = { GM: 'General merit', 1: 'Category 1', S1: 'SC (A)', S2: 'SC (B)', S3: 'SC (C, 80% part)', S4: 'SC (C, 20% part)' };
/** KCET engineering, outside Kalyana Karnataka. One rank for everyone. you: { rank, category: 'GM' | '1' | '2A' ... 'S1' ... 'ST', rural, kannada } */
export function kcetOptions(data, you) {
  if (!you.rank) return [];
  const list = [];
  for (const [i, c, cells] of data.rows) {
    const pools = [];
    for (const [s, now, last, before, first] of cells) {
      const code = data.categories[s], group = code.slice(0, -1), kind = code.at(-1);
      if (group !== 'GM' && group !== you.category) continue;
      if ((kind === 'R' && !you.rural) || (kind === 'K' && !you.kannada)) continue;
      const seat = code === 'GMG' ? 'OPEN' : (KCET_GROUPS[group] || group) + { G: '', R: ', rural', K: ', Kannada medium' }[kind];
      pools.push({ seat, quota: 'AI', female: false, rank: you.rank, closing: [before, last, now], first, p: stayed(data.moves[`${group === 'GM' ? 'gm' : 'res'}${kcetSize(now)}`], you.rank / now), ratio: now / you.rank });
    }
    if (!pools.length) continue;
    const [institute, type, code] = data.colleges[i], [course, field] = data.courses[c];
    list.push({ key: `${institute}|${course}|KEA code ${code}`, institute, kind: type, course, degree: `KEA code ${code}`, field, pools });
  }
  return rate(list);
}

const threeSizes = (closing) => (closing < 10000 ? 0 : closing < 40000 ? 1 : 2);
/** COMEDK engineering. One rank for everyone. you: { rank, kkr } where kkr is the Kalyana Karnataka quota */
export function comedkOptions(data, you) {
  if (!you.rank) return [];
  const list = [];
  for (const [i, c, cells, fee] of data.rows) {
    const pools = cells.filter(([s]) => !s || you.kkr).map(([s, now, last, before, first]) => ({ seat: s ? 'Kalyana Karnataka' : 'OPEN', quota: 'AI', female: false, rank: you.rank, closing: [before, last, now], first, p: Math.min(...data.moves.map((m) => stayed(m[`all${threeSizes(now)}`], you.rank / now))), ratio: now / you.rank }));
    if (!pools.length) continue;
    const [institute, type, code] = data.colleges[i], [course, field] = data.courses[c];
    list.push({ key: `${institute}|${course}|COMEDK code ${code}`, institute, kind: type, course, degree: `COMEDK code ${code}`, field, fee, pools });
  }
  return rate(list);
}

const mhtSize = (closing) => (closing < 10000 ? 0 : closing < 40000 ? 1 : closing < 100000 ? 2 : 3);
export const MHT_GROUPS = { OPEN: 'Open', OBC: 'OBC', SEBC: 'SEBC', EWS: 'EWS', SC: 'SC', ST: 'ST', VJ: 'VJ/DT', NT1: 'NT (B)', NT2: 'NT (C)', NT3: 'NT (D)' };
/** Which seats at a college someone from this university's area can use: 0 is for its own area, 1 for everyone else's, 2 for the whole state. */
const mhtScope = (scope, home, university) => scope === 2 || (home >= 0 && university === home ? scope === 0 : scope === 1);
/** MHT CET engineering, for Maharashtra candidates. One state merit number for everyone. you: { rank, category, female, tfws, home: a university's index or -1 } */
export function mhtOptions(data, you) {
  if (!you.rank) return [];
  const list = [];
  for (const [i, c, extra, cells] of data.rows) {
    const [institute, type, code, university] = data.colleges[i], pools = [];
    for (const [s, now, last, before, first] of cells) {
      const scope = s >> 5, name = data.types[s & 31], whole = name === 'EWS' || name === 'TFWS', group = whole ? name : name.slice(1), female = !whole && name[0] === 'L';
      if (group === 'TFWS' ? !you.tfws : group !== 'OPEN' && group !== you.category) continue;
      if ((female && !you.female) || !mhtScope(scope, you.home, university)) continue;
      const seat = (group === 'OPEN' ? 'OPEN' : group === 'TFWS' ? 'Tuition fee waiver' : MHT_GROUPS[group]);
      pools.push({ seat, quota: ['HU', 'OHU', 'SL'][scope], female, rank: you.rank, closing: [before, last, now], first, p: stayed(data.moves[`${group === 'OPEN' ? 'open' : 'res'}${mhtSize(now)}`], you.rank / now), ratio: now / you.rank });
    }
    if (!pools.length) continue;
    const [course, field] = data.courses[c], degree = `CET code ${code}${extra ? `, choice ${extra}` : ''}`;
    list.push({ key: `${institute}|${course}|${degree}`, institute, kind: type, course, degree, field, pools });
  }
  return rate(list);
}
/** Turns an MHT CET percentile into a state merit number, from the pairs printed in the 2026 cutoff lists. Null below where they start. */
export function mhtRank(ladder, percentile) {
  if (percentile >= ladder[0][0]) return ladder[0][1];
  const i = ladder.findIndex(([p]) => p <= percentile); if (i < 1) return null;
  const [[p1, r1], [p2, r2]] = [ladder[i - 1], ladder[i]]; return Math.round(r1 + (r2 - r1) * (p1 - percentile) / (p1 - p2));
}

const TNEA_SEATS = { OC: ['OC'], BC: ['OC', 'BC'], BCM: ['OC', 'BCM'], MBC: ['OC', 'MBC'], SC: ['OC', 'SC'], SCA: ['OC', 'SC', 'SCA'], ST: ['OC', 'ST'] };
const tneaSize = (closing) => (closing < 8000 ? 0 : closing < 40000 ? 1 : 2);
/** Tamil Nadu engineering (TNEA). One rank for everyone, and open (OC) seats are for every community. you: { rank, category } */
export function tneaOptions(data, you) {
  if (!you.rank) return [];
  const list = [], mine = TNEA_SEATS[you.category] || TNEA_SEATS.OC;
  for (const [i, c, cells] of data.rows) {
    const pools = cells.filter(([s]) => mine.includes(data.categories[s])).map(([s, now, last]) => ({ seat: s ? data.categories[s] : 'OPEN', quota: 'AI', female: false, rank: you.rank, closing: [0, last, now], first: 0, p: stayed(data.moves[`${s ? 'res' : 'open'}${tneaSize(now)}`], you.rank / now), ratio: now / you.rank }));
    if (!pools.length) continue;
    const [institute, type, code] = data.colleges[i], [course, field] = data.courses[c];
    list.push({ key: `${institute}|${course}|TNEA code ${code}`, institute, kind: type, course, degree: `TNEA code ${code}`, field, pools });
  }
  return rate(list);
}

const mostly = (closing, a, b) => (closing < a ? 0 : closing < b ? 1 : 2);
export const KEAM_SEATS = { SM: 'OPEN', EW: 'EWS', EZ: 'Ezhava', MU: 'Muslim', BH: 'Other backward Hindu', LA: 'Latin Catholic and Anglo Indian', DV: 'Dheevara', VK: 'Viswakarma', KN: 'Kusavan', BX: 'Other backward Christian', KU: 'Kudumbi', SC: 'SC', ST: 'ST', FW: 'Tuition fee waiver' };
export const WBJEE_SEATS = { AI: 'OPEN', HS: 'OPEN', OBC: 'OBC', SC: 'SC', ST: 'ST', EWS: 'EWS', TFW: 'Tuition fee waiver' };
/** Kerala engineering (KEAM). `from` is 'K' for Kerala origin, 'N1' for others who studied or lived there, 'N2' for everyone else. Only the first can use reserved seats, and the last only private colleges. you: { rank, category, from, tfw } */
export function keamOptions(data, you) {
  const home = you.from === 'K', out = you.from === 'N2'; if (!you.rank) return [];
  return stateSeats(data, you, (code) => code === 'SM' || (home && (code === 'FW' ? you.tfw : code === you.category)), (kind) => !out || kind === 'iiit', 'KEAM code ', KEAM_SEATS, (s, now) => `${s === 'SM' ? 'open' : 'res'}${mostly(now, 6000, 20000)}`);
}
/** West Bengal engineering (WBJEE). Everyone can take all India seats, and the rest are for people from West Bengal. you: { rank, category, home, tfw } */
export function wbjeeOptions(data, you) {
  if (!you.rank) return [];
  return stateSeats(data, you, (code) => code === 'AI' || (you.home && (code === 'HS' || (code === 'TFW' ? you.tfw : code === you.category))), () => true, 'WBJEE seat', WBJEE_SEATS, (s, now) => `${s === 'AI' || s === 'HS' ? 'open' : 'res'}${mostly(now, 8000, 30000)}`);
}
/** Kerala and West Bengal share a file layout: a row for each course, with [seat, 2026, 2025, 2024, round 1] for each seat, then the most it costs a year and the lower fee some pay. */
function stateSeats(data, you, mine, allowed, label, names, size) {
  const list = [];
  for (const [i, c, cells, fee, low] of data.rows) {
    const [institute, type, code] = data.colleges[i], [course, field] = data.courses[c]; if (!allowed(type)) continue;
    const pools = cells.filter(([s]) => mine(data.categories[s])).map(([s, now, last, before, first]) => ({ seat: names[data.categories[s]], quota: { HS: 'HS', AI: 'IN' }[data.categories[s]] || 'AI', female: false, rank: you.rank, closing: [before, last, now], first, p: stayed(data.moves[size(data.categories[s], now)], you.rank / now), ratio: now / you.rank }));
    if (pools.length) list.push({ key: `${institute}|${course}|${label}${code}`, institute, kind: type, course, degree: `${label}${code}`, field, fee, low, pools });
  }
  return rate(list);
}

/** The first choice on a list that a rank would have won, going by the last round's closing ranks. */
export const wouldGet = (list) => list.findIndex((o) => o && o.pools.some((p) => p.closing[2] >= p.rank));

/* ---------- VITEEE ---------- */
// VIT doesn't publish cutoffs, so this is a guide and not a tested chance. It comes from the VIT Counselling Predictor.
export const PHASES = [20000, 45000, 70000, 100000];
export const VIT_FEES = [195000, 304000, 402000, 445000, 490000]; // most branches (Group B), a year, from vit.ac.in/admission/ug/fee-structure
const CHEAPER = [173000, 232000, 340000, 365000, 395000], WITH_LT = [207000, 266000, 374000, 399000, 429000]; // Groups A and C
export const vitFee = (branch, category) => (/^(Biotechnology|Chemical|Civil|Bioengineering)$/.test(branch) ? CHEAPER : branch.startsWith('Civil (') ? WITH_LT : VIT_FEES)[category - 1];
export const VIT_CHANCES = [{ id: 'likely', from: 75, name: 'Likely' }, { id: 'possible', from: 40, name: 'Possible' }, { id: 'reach', from: 15, name: 'Reach' }, { id: 'unlikely', from: 0, name: 'Unlikely' }];
const vitBand = (p) => VIT_CHANCES.find((c) => p >= c.from).id;
/** Which counselling phase a rank is called in, counting from 0. */
export const phaseOf = (rank) => { const i = PHASES.findIndex((p) => rank <= p); return i < 0 ? 3 : i; };
/**
 * The ranks between which each fee category closed, [open at, gone by]. 0 at the end means nothing says it ever filled.
 * - Someone got in at a rank, so that category was still open there, and so was every dearer one.
 * - Someone paid for a dearer category, so the cheaper ones had most likely gone. Nearly every report fits this, and the few that don't are left out.
 * - A category that was full after a phase closed inside that phase, or before it.
 * - `floor` is where plain computer science was still open. It's the first branch to go at every campus, so anything else lasted at least as long.
 */
export function vitCloses(reports, phases, floor = []) {
  let open = 0;
  return reports.map((_, c) => {
    const got = Math.max(0, ...reports.slice(0, c + 1).flat()), paid = Math.min(...reports.slice(c + 1).flat()), full = phases ? phases.findIndex((p) => p[c] === 1) : -1, left = phases ? phases.findLastIndex((p) => p[c] > 1) : -1;
    const gone = Math.min(paid, full < 0 ? Infinity : PHASES[full]); open = Math.max(open, got, left < 0 ? 0 : PHASES[left], Math.min(floor[c] || 0, gone));
    return [Math.min(open, gone), gone === Infinity ? 0 : gone];
  });
}
/** Your chance out of 100, going by where a category closed. Years differ, so being just inside is only fairly good, and being just outside isn't hopeless. */
export function vitScore(rank, [open, gone], left = 0) {
  if (open && rank <= open) { const spare = 1 - rank / open; return Math.round(spare < .12 ? 58 + spare * 125 : spare < .4 ? 73 + (spare - .12) * 61 : 90 + (spare - .4) * 10); }
  if (gone && rank > gone) return Math.max(3, Math.round(32 - 45 * (rank / gone - 1)));
  if (!gone) return left >= 3 ? (left === 4 ? 80 : 70) : left === 2 ? 50 : Math.max(8, Math.round(55 - 60 * Math.log2(rank / open)));
  const from = Math.max(open, gone / 50); return rank <= from ? 58 : Math.round(56 - 24 * Math.log(rank / from) / Math.log(gone / from));
}
const plain = (vit, campus) => { const core = vit.find((v) => v[0] === campus && v[1].includes('(core)')); return core ? [vitCloses(core[2]), vitCloses(core[3], core[4])].map((y) => y.map(([open]) => open)) : [[], []]; };
/** How much a category's 2026 range counts against its 2025 one, when it has both. */
const NEWER = .8;
/** One entry per campus and branch, with all five fee categories. `closed` and `before` are where it closed in 2026 and 2025. `band` is missing where nothing is known. */
export function vitOptions(vit, rank, newer = NEWER) {
  const k = phaseOf(rank), floors = {};
  return vit.map(([campus, branch, now, last, phases]) => {
    let best = 0; const [floor, floor25] = floors[campus] ??= plain(vit, campus), told = now.some((r) => r.length), told25 = last.some((r) => r.length) || !!phases;
    const a = told ? vitCloses(now, null, floor) : [], b = told25 ? vitCloses(last, phases, floor25) : [];
    const categories = now.map((ranks, c) => {
      const closed = a[c] || [0, 0], before = b[c] || [0, 0], some = ([open, gone]) => open || gone;
      const p26 = some(closed) ? vitScore(rank, closed) : null, p25 = some(before) ? vitScore(rank, before, phases?.[3][c] || 0) : null;
      let p = p26 === null ? p25 : p25 === null ? p26 : Math.round(p26 * newer + p25 * (1 - newer));
      if (p !== null) best = p = Math.max(p, best); // if a cheaper category would take you, a dearer one would too
      return { category: c + 1, reports: ranks.length + last[c].length, closed, before, after: phases?.[k][c] || 0, p, band: p === null ? '' : vitBand(p) };
    });
    return { campus, branch, categories, reports: [now, last].flat(2).length };
  });
}
/** The cheapest category worth hoping for, up to the most you'd pay. */
export const vitPick = (o, most = 5) => { const c = o.categories.slice(0, most); return c.find((x) => x.p >= 40) || c.findLast((x) => x.p >= 15) || null; };
const CAMPUSES = ['Vellore', 'Chennai', 'Amaravati', 'Bhopal'], WANTED = ['Computer Science (core)', 'CSE (AI and Machine Learning)', 'CSE (Data Science)', 'CSE (Cyber Security)', 'CSE and Business Systems', 'CSE (AI and Robotics)', 'CSE (AI and Data Engineering)', 'CSE (Bioinformatics)', 'CSE (Cloud Computing)', 'CSE (Cyber Physical Systems)', 'CSE (specialisation not given)', 'Information Technology', 'Electronics and Communication', 'Electronics and Computer', 'Electronics and Computer Science', 'Electrical and Electronics', 'Electronics (VLSI)', 'Electronics and Instrumentation', 'Mechatronics', 'Mechanical'], place = (b) => { const i = WANTED.indexOf(b); return i < 0 ? WANTED.length : i; };
const popular = (a, b) => CAMPUSES.indexOf(a.campus) - CAMPUSES.indexOf(b.campus) || place(a.branch) - place(b.branch) || a.branch.localeCompare(b.branch);
export const VIT_SORTS = {
  popular: ['Popular first', () => popular],
  cheap: ['Lowest fee first', (most) => (a, b) => (vitPick(a, most)?.p >= 40 ? vitPick(a, most).category : 9) - (vitPick(b, most)?.p >= 40 ? vitPick(b, most).category : 9) || popular(a, b)],
  chance: ['Best chance first', (most) => (a, b) => (b.categories[most - 1].p ?? -1) - (a.categories[most - 1].p ?? -1) || popular(a, b)],
  reports: ['Most reports first', () => (a, b) => b.reports - a.reports || popular(a, b)],
};

/* ---------- marks to rank ---------- */
/** Three figures is as exact as a guess from marks deserves. */
export const roughly = (n) => { const step = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 2); return Math.round(n / step) * step; };

/** JEE Main: a percentile is the share of people at or below you, so the rest are ahead of you. */
export const mainRank = (percentile, candidates) => Math.max(1, Math.round((100 - percentile) / 100 * candidates));

/** JEE Advanced: the report gives the marks at every 100th rank, so marks fall between two of them. Null means too low for the list. */
export function advancedRank(points, marks) {
  if (marks < points.at(-1)[1]) return null;
  const above = points.findLast(([, m]) => m > marks), below = points.find(([, m]) => m < marks);
  const from = above ? above[0] + 1 : 1;
  return [from, Math.max(from, below ? below[0] - 1 : points.at(-1)[0])];
}

/** NEET: NTA gives the marks at some ranks. Ranks grow by a steady multiple between them. Null means NTA's figures stop before these marks. */
export function neetRank(points, marks) {
  if (marks >= points[0][1]) return 1;
  const i = points.findIndex(([, m]) => m <= marks);
  if (i < 0) return null;
  const [r1, m1] = points[i - 1], [r2, m2] = points[i];
  return Math.round(r1 * (r2 / r1) ** ((m1 - marks) / (m1 - m2)));
}

/** KCET ranks go half by the KCET paper (180) and half by Class 12 physics, chemistry and maths (300). Gives a percentage. */
export const kcetScore = (paper, board) => paper / 180 * 50 + board / 300 * 50;
/** The range of ranks other sites' estimates give a score, in percent, or null if it's below where they all stop. */
export function estimated(sources, score) {
  if (sources.every((p) => score >= p[0][0])) return [1, sources.reduce((a, b) => (b[0][0] > a[0][0] ? b : a))[0][1]];
  const inside = sources.filter((p) => score < p[0][0] && score >= p.at(-1)[0]).map((points) => {
    const i = points.findIndex(([s]) => s <= score), [[s1, r1], [s2, r2]] = [points[i - 1], points[i]]; return Math.round(r1 * (r2 / r1) ** ((s1 - score) / (s1 - s2)));
  });
  if (!inside.length) return null;
  // A table that has already stopped still says the rank is later than its last one.
  // The edges move out by 15%, because these tables are coarse and nobody can check them.
  return [Math.round(Math.min(...inside) * .85), Math.round(Math.max(...inside, ...sources.filter((p) => score < p.at(-1)[0]).map((p) => p.at(-1)[1])) * 1.15)];
}

/** The estimates of marks for a percentile are this many marks out, going by the two shifts NTA has given figures for. */
export const SLACK = 5;
/**
 * JEE Main marks to percentile. `tables` holds every estimate for the shifts in question, each a list of [percentile, marks] from the top down.
 * Returns the lowest and highest percentile they allow. Null means it's past the end of the tables: `floor` and `top` say where they end.
 */
export function shiftPercentile(tables, marks) {
  const at = (points, m) => {
    if (m >= points[0][1]) return m === points[0][1] ? points[0][0] : Infinity;
    const i = points.findIndex(([, x]) => x <= m);
    if (i < 0) return -Infinity;
    const [p1, m1] = points[i - 1], [p2, m2] = points[i];
    return p2 + (p1 - p2) * (m - m2) / (m1 - m2);
  };
  const low = Math.min(...tables.map((t) => at(t, marks - SLACK))), high = Math.max(...tables.map((t) => Math.max(t.at(-1)[0], at(t, marks + SLACK))));
  const floor = Math.max(...tables.map((t) => t.at(-1)[0])), top = Math.min(...tables.map((t) => t[0][0]));
  return { low: low === -Infinity ? null : Math.min(low, top), high: high === Infinity ? null : high, floor, top };
}

/** The marks a percentile took in these shifts, as [fewest, most]. Null if no table reaches it. */
export function marksFor(tables, percentile) {
  const found = tables.flatMap((points) => {
    const i = points.findIndex(([p]) => p <= percentile);
    if (i < 0 || (i === 0 && points[0][0] < percentile)) return [];
    if (points[i][0] === percentile) return [points[i][1]];
    const [p1, m1] = points[i - 1], [p2, m2] = points[i];
    return [m2 + (m1 - m2) * (percentile - p2) / (p1 - p2)];
  });
  return found.length ? [Math.round(Math.min(...found)) - SLACK, Math.round(Math.max(...found)) + SLACK] : null;
}

/* ---------- browsing, filtering and sorting ---------- */
/** Every course in a data file, whoever you are, with its general closing ranks (the easiest general pool). `exam` is 'main', 'advanced', 'neet' or 'kcet'. */
export function catalog(exam, data) {
  const found = new Map();
  const add = (institute, kind, course, degree, field, key, closing, general) => {
    let c = found.get(key);
    if (!c) found.set(key, c = { key, institute, kind, course, degree, field, closing: null });
    if (general && (!c.closing || closing[2] > c.closing[2])) c.closing = closing;
  };
  if (exam === 'neet') for (const [i, c, q, s, now, last, before] of data.rows) { const n = data.colleges[i], k = data.courses[c]; add(n, NEET_KINDS[q], k, q === 2 ? 'private seat' : 'government seat', k, `${n}|${k}|${q === 2 ? 'Private' : ''}`, [before, last, now], s === 0); }
  else if (exam === 'comedk') for (const [i, c, cells, fee] of data.rows) { const [n, type, code] = data.colleges[i], [k, field] = data.courses[c]; for (const [s, now, last, before] of cells) add(n, type, k, `COMEDK code ${code}`, field, `${n}|${k}|COMEDK code ${code}`, [before, last, now], s === 0); if (fee) found.get(`${n}|${k}|COMEDK code ${code}`).fee = fee; }
  else if (exam === 'mht') for (const [i, c, extra, cells] of data.rows) { const [n, type, code] = data.colleges[i], [k, field] = data.courses[c], degree = `CET code ${code}${extra ? `, choice ${extra}` : ''}`; for (const [s, now, last, before] of cells) add(n, type, k, degree, field, `${n}|${k}|${degree}`, [before, last, now], data.types[s & 31] === 'GOPEN'); }
  else if (exam === 'tnea') for (const [i, c, cells] of data.rows) { const [n, type, code] = data.colleges[i], [k, field] = data.courses[c]; for (const [s, now, last] of cells) add(n, type, k, `TNEA code ${code}`, field, `${n}|${k}|TNEA code ${code}`, [0, last, now], s === 0); }
  else if (exam === 'keam' || exam === 'wbjee') { const label = exam === 'keam' ? 'KEAM code ' : 'WBJEE seat'; for (const [i, c, cells, fee, low] of data.rows) { const [n, type, code] = data.colleges[i], [k, field] = data.courses[c], key = `${n}|${k}|${label}${code}`; for (const [s, now, last, before] of cells) add(n, type, k, label + code, field, key, [before, last, now], ['SM', 'AI', 'HS'].includes(data.categories[s])); Object.assign(found.get(key), { fee, low }); } }
  else if (exam === 'kcet') for (const [i, c, cells] of data.rows) { const [n, type, code] = data.colleges[i], [k, field] = data.courses[c]; for (const [s, now, last, before] of cells) add(n, type, k, `KEA code ${code}`, field, `${n}|${k}|KEA code ${code}`, [before, last, now], data.categories[s] === 'GMG'); }
  else for (const row of data.rows) {
    const [n, kind] = data.institutes[row[0]], [k, degree, field] = data.courses[row[1]];
    if ((kind === 'iit') === (exam === 'advanced')) add(n, kind, k, degree, field, `${n}|${k}|${degree}`, [row[BEFORE], row[LAST], row[THIS]], data.seats[row[3]] === 'OPEN' && !row[FEMALE]);
  }
  return [...found.values()];
}

/** Every pool one college offers, for its own page. `group` is a category as the data file spells it, like 'OPEN', 'OBC' or 'GMG'. */
export function seatsAt(exam, data, name, group, female = false) {
  const list = [];
  if (exam === 'neet') { for (const [i, c, q, s, now, last, before, first] of data.rows) if (data.colleges[i] === name && data.categories[s] === group) list.push({ key: `${name}|${data.courses[c]}|${q === 2 ? 'Private' : ''}`, course: data.courses[c], field: data.courses[c], degree: q === 2 ? 'private seat' : 'government seat', quota: '', closing: [before, last, now], first }); }
  else if (exam === 'kcet') { for (const [i, c, cells] of data.rows) if (data.colleges[i][0] === name) for (const [s, now, last, before, first] of cells) if (data.categories[s] === group) list.push({ key: `${name}|${data.courses[c][0]}|KEA code ${data.colleges[i][2]}`, course: data.courses[c][0], field: data.courses[c][1], degree: `KEA code ${data.colleges[i][2]}`, quota: '', closing: [before, last, now], first }); }
  else if (exam === 'tnea') { for (const [i, c, cells] of data.rows) if (data.colleges[i][0] === name) for (const [s, now, last] of cells) if (data.categories[s] === group) list.push({ key: `${name}|${data.courses[c][0]}|TNEA code ${data.colleges[i][2]}`, course: data.courses[c][0], field: data.courses[c][1], degree: `TNEA code ${data.colleges[i][2]}`, quota: '', closing: [0, last, now], first: 0 }); }
  else if (exam === 'keam' || exam === 'wbjee') { const label = exam === 'keam' ? 'KEAM code ' : 'WBJEE seat'; for (const [i, c, cells, fee, low] of data.rows) if (data.colleges[i][0] === name) for (const [s, now, last, before, first] of cells) { const code = data.categories[s]; if (code === group || (group === 'AI' && code === 'HS')) list.push({ key: `${name}|${data.courses[c][0]}|${label}${data.colleges[i][2]}`, course: data.courses[c][0], field: data.courses[c][1], degree: label + data.colleges[i][2], quota: exam === 'wbjee' && group === 'AI' ? (code === 'HS' ? 'HS' : 'IN') : '', fee, low, closing: [before, last, now], first }); } }
  else if (exam === 'comedk') { for (const [i, c, cells, fee] of data.rows) if (data.colleges[i][0] === name) for (const [s, now, last, before, first] of cells) if (data.categories[s] === group) list.push({ key: `${name}|${data.courses[c][0]}|COMEDK code ${data.colleges[i][2]}`, course: data.courses[c][0], field: data.courses[c][1], degree: `COMEDK code ${data.colleges[i][2]}`, fee, quota: '', closing: [before, last, now], first }); }
  else if (exam === 'mht') { for (const [i, c, extra, cells] of data.rows) if (data.colleges[i][0] === name) for (const [s, now, last, before, first] of cells) { const type = data.types[s & 31], women = type[0] === 'L', degree = `CET code ${data.colleges[i][2]}${extra ? `, choice ${extra}` : ''}`; if ((type === group || type.slice(1) === group) && (!women || female)) list.push({ key: `${name}|${data.courses[c][0]}|${degree}`, course: data.courses[c][0], field: data.courses[c][1], degree, quota: ['HU', 'OHU', 'SL'][s >> 5], female: women, closing: [before, last, now], first }); } }
  else data.rows.forEach((row, at) => {
    const [i, c, q, s] = row;
    if (data.institutes[i][0] !== name || data.seats[s] !== group || (row[FEMALE] && !female)) return;
    const [course, degree, field] = data.courses[c];
    list.push({ key: `${name}|${course}|${degree}`, course, field, degree, quota: data.quotas[q], female: !!row[FEMALE], closing: [row[BEFORE], row[LAST], row[THIS]], first: row[FIRST], at });
  });
  return list.sort((a, b) => a.closing[2] - b.closing[2]);
}

/** The highest rank anyone could have, a little above how many people sit each exam. */
/** The most marks each box can take. */
export const FULL = { main: 300, advanced: 360, neet: 720, kcet: 180, board: 300, vit: 400, comedk: 180, mht: 200, tnea: 200 };
export const MOST = { main: 2000000, advanced: 250000, neet: 3000000, kcet: 500000, vit: 500000, comedk: 200000, mht: 500000, tnea: 400000, keam: 150000, wbjee: 250000 };
/** What's in a rank box: a whole number, 0 if it's empty, NaN if it can't be right. */
export function readRank(text, most) { const t = String(text).replace(/[,\s]/g, ''); if (!t) return 0; const n = /^\d+$/.test(t) ? +t : NaN; return n >= 1 && n <= most ? n : NaN; }
/** What's in a marks or percentile box: a number, null if it's empty, NaN if it can't be right. */
export function readScore(text, most, decimals = 0) { const t = String(text ?? '').trim(); if (!t) return null; return (decimals ? new RegExp(`^\\d{1,3}(\\.\\d{0,${decimals}})?$`) : /^\d{1,3}$/).test(t) && +t <= most ? +t : NaN; }

export const NO_FILTERS = { words: '', kinds: [], fields: [], courses: [], places: [], degrees: [], nirf: 0, fee: 0 };
/** How many letters you'd have to add, drop, change or swap to turn one word into another. Stops counting past `most`. */
function apart(a, b, most) {
  if (Math.abs(a.length - b.length) > most) return most + 1;
  let two = [], one = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const now = [i];
    for (let j = 1; j <= b.length; j++) { now[j] = Math.min(one[j] + 1, now[j - 1] + 1, one[j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) now[j] = Math.min(now[j], two[j - 2] + 1); }
    if (Math.min(...now) > most) return most + 1; two = one; one = now;
  }
  return one[b.length];
}
/** Fixes words that aren't in any of these texts by finding the closest one that is. Short words are left alone, and the first letter has to be right, or two words could easily be mixed up. */
export function respell(words, texts) {
  const lost = words.filter((w) => w.length > 3 && !/\d/.test(w) && !texts.some((t) => t.includes(w))); if (!lost.length) return words;
  const seen = new Map(); for (const t of texts) for (const w of new Set(t.split(/[^a-z]+/))) if (w.length > 3) seen.set(w, (seen.get(w) || 0) + 1);
  return words.map((w) => {
    if (!lost.includes(w)) return w; const most = w.length > 7 ? 2 : 1; let best = '', by = most + .9;
    // Someone still typing has only part of the word, so the start of a longer word counts too.
    for (const [v, n] of seen) { if (v[0] !== w[0]) continue; const d = Math.min(apart(w, v, most), v.length > w.length && w.length > 4 ? apart(w, v.slice(0, w.length), most) + .5 : 9) - Math.min(n, 99) / 1000; if (d < by) { by = d; best = v; } }
    return best || w;
  });
}
/** Keeps what matches every filter. `about(name)` gives a college's { place, nirf }. Ticking several things in one group means any of them. If a word had to be corrected, the list says so in `meant`. */
export function narrow(list, filters, about = () => ({})) {
  const f = { ...NO_FILTERS, ...filters }, asked = f.words.toLowerCase().split(/\s+/).filter(Boolean), any = (v, x) => !v.length || v.includes(x);
  const said = (o) => { const info = about(o.institute) || {}; return `${o.institute} ${o.course} ${o.kind} ${o.degree} ${info.place || ''} ${info.also || ''}`.toLowerCase(); };
  const texts = asked.length ? list.map(said) : [], words = respell(asked, texts);
  const out = list.filter((o, i) => {
    const info = about(o.institute) || {};
    return any(f.kinds, o.kind) && any(f.places, info.place) && any(f.degrees, o.degree)
      && ((!f.fields.length && !f.courses.length) || f.fields.includes(o.field) || f.courses.includes(o.course))
      && (!f.nirf || (info.nirf && info.nirf <= f.nirf)) && (!f.fee || (o.fee && o.fee <= f.fee))
      && words.every((w) => texts[i].includes(w));
  });
  if (words.join() !== asked.join()) out.meant = words.join(' ');
  return out;
}

const closingOf = (o) => (o.best || o).closing || [0, 0, 0];
/** How far a seat's closing rank moved in the last year. Over 1 means it got easier. */
export const shift = (o) => { const [, last, now] = closingOf(o); return last && now ? now / last : 0; };
export const SORTS = {
  hard: ['Hardest first', (a, b) => (a.ratio ?? closingOf(a)[2]) - (b.ratio ?? closingOf(b)[2])],
  safe: ['Safest first', (a, b) => (b.ratio ?? closingOf(b)[2]) - (a.ratio ?? closingOf(a)[2])],
  nirf: ['Best NIRF rank first', (a, b, about) => (about(a.institute)?.nirf || 1e9) - (about(b.institute)?.nirf || 1e9)],
  near: ['Nearest home first', (a, b, about) => (about(a.institute)?.km ?? 1e9) - (about(b.institute)?.km ?? 1e9)],
  easier: ['Got easier since 2025', (a, b) => shift(b) - shift(a)],
  fee: ['Lowest fee first', (a, b) => (a.fee || 1e9) - (b.fee || 1e9)],
  name: ['College name, A to Z', (a, b) => a.institute.localeCompare(b.institute)],
};
/** A sorted copy. Ties fall back to the hardest first. */
export const order = (list, by, about = () => ({})) => [...list].sort((a, b) => (SORTS[by] || SORTS.hard)[1](a, b, about) || SORTS.hard[1](a, b));

/* ---------- building a list ---------- */
/** How much of a list each kind of chance gets, for someone who'd rather play safe, keep a balance or aim high. */
export const AIMS = { safe: ['Play it safe', { reach: .1, close: .2, good: .25, safe: .45 }], even: ['Keep a balance', { reach: .2, close: .25, good: .25, safe: .3 }], high: ['Aim high', { reach: .3, close: .3, good: .2, safe: .2 }] };
/** Picks a first list from what's open to someone. `by` is one of SORTS, `most` is how many from one college, and `had` is what's on their list already. The hardest come first, ready to be put in the order they'd like. */
export function pickList(list, { aim = 'even', size = 16, most = 2, by = 'hard', had = [], about } = {}) {
  const left = new Map(), picks = new Set(), pool = order(list.filter((o) => o.band && !had.includes(o.key)), by, about);
  const take = (band, n) => { const all = pool.filter((o) => o.band === band); for (const o of band === 'reach' && by === 'hard' ? all.reverse() : all) { if (n <= 0) break; if (picks.has(o) || (left.get(o.institute) || 0) >= most) continue; picks.add(o); left.set(o.institute, (left.get(o.institute) || 0) + 1); n--; } };
  const share = AIMS[aim][1]; for (const band of ['safe', 'good', 'close', 'reach']) take(band, Math.round(share[band] * size));
  for (const band of ['safe', 'good', 'close', 'reach']) take(band, size - picks.size); // if one kind ran out, the safer ones fill in first
  return [...picks].slice(0, size).sort((a, b) => a.ratio - b.ratio);
}
/** A short code for a choice, so a whole list fits in a link. */
export function shortCode(key) {
  let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < key.length; i++) { const c = key.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return ((b >>> 0) % 2048 * 4294967296 + (a >>> 0)).toString(36).padStart(9, '0');
}

/* ---------- checking a list ---------- */
/** What's worth changing in a list of choices, in the order you'd fill them in. Each choice is an option from the finders above, or null if that seat isn't open to you. */
export function checkList(list) {
  const found = [], odds = list.filter((o) => o?.band), closed = list.map((o, i) => (o?.band ? 0 : i + 1)).filter(Boolean);
  if (!list.length) return found;
  if (!odds.some((o) => o.band === 'safe')) found.push({ kind: 'nosafe' });
  if (closed.length) found.push({ kind: 'closed', at: closed });
  // Once a safe choice is on the list, a harder one below it almost never gets its turn.
  const stop = list.findIndex((o) => o?.band === 'safe'), hidden = stop < 0 ? [] : list.map((o, i) => (i > stop && o?.band && o.band !== 'safe' ? i + 1 : 0)).filter(Boolean);
  if (hidden.length) found.push({ kind: 'hidden', after: stop + 1, at: hidden });
  if (list.length < 6) found.push({ kind: 'short', n: list.length });
  return found;
}
