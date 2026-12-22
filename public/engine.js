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
 * you: { main: {crl, category, pwd}, advanced: {crl, category, pwd}, category: 'GEN'|'EWS'|'OBC-NCL'|'SC'|'ST', pwd, female, state }
 * Returns one entry per course, with the pool that gives the best chance first.
 */
export function options(data, you) {
  const found = new Map();
  for (const row of data.rows) {
    const [i, c, q, s] = row;
    const place = data.institutes[i], seat = data.seats[s], quota = data.quotas[q];
    if (row[FEMALE] && !you.female) continue;
    const pwd = seat.endsWith('(PwD)'), group = seat.replace(' (PwD)', '');
    if (pwd ? !you.pwd || group !== (you.category === 'GEN' ? 'OPEN' : you.category) : group !== 'OPEN' && group !== you.category) continue;
    const ranks = place[1] === 'iit' ? you.advanced : you.main;
    const rank = pwd ? ranks.pwd : group === 'OPEN' ? ranks.crl : ranks.category;
    if (!rank) continue;
    if (!eligible(quota, place[2], you.state, data.fixed, SPLIT[place[0]])) continue;
    const pool = { seat, quota, female: !!row[FEMALE], rank, closing: [row[BEFORE], row[LAST], row[THIS]], first: row[FIRST], p: chance(rank, row[THIS], group === 'OPEN', data.moves), ratio: row[THIS] / rank };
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

/** The first choice on a list that a rank would have won, going by the last round's closing ranks. */
export const wouldGet = (list) => list.findIndex((o) => o && o.pools.some((p) => p.closing[2] >= p.rank));

/** VIT: the cheapest fee category in which somebody with this rank or a later one reported a seat. */
export function vitOptions(vit, rank) {
  return vit.map(([campus, branch, categories]) => {
    const got = categories.findIndex((ranks) => ranks.some((r) => r >= rank));
    const all = categories.flat();
    return { campus, branch, categories, category: got + 1, proof: got < 0 ? null : Math.min(...categories[got].filter((r) => r >= rank)), last: Math.max(...all), reports: all.length };
  }).sort((a, b) => (a.category === 0) - (b.category === 0) || b.reports - a.reports || a.last - b.last);
}
