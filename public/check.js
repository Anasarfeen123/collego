/** Checks a result someone wants to add. The page runs it for quick answers, and the server runs the same file again, because a page can be tampered with. */
import { advancedRank, estimated, kcetScore, mainRank, mhtRank, neetRank, shiftPercentile } from './engine.js';

/** What each scorecard shows. `most`: full marks. `parts`: how many decimals marks can have. `least`: the lowest mark, because wrong answers can take you below 0. */
export const EXAMS = {
  main: { name: 'JEE Main', most: 300, least: -75, parts: 0, ranks: 2000000 },
  advanced: { name: 'JEE Advanced', most: 360, least: -120, parts: 0, ranks: 250000 },
  neet: { name: 'NEET', most: 720, least: -180, parts: 0, ranks: 2500000 },
  kcet: { name: 'KCET', most: 180, parts: 0, board: 300, ranks: 500000 },
  comedk: { name: 'COMEDK', most: 180, parts: 0, ranks: 200000 },
  vit: { name: 'VITEEE', seat: true, ranks: 500000 },
  mht: { name: 'MHT CET', ranks: 500000 },
  tnea: { name: 'TNEA', most: 200, parts: 3, ranks: 400000 },
  keam: { name: 'KEAM', most: 600, parts: 4, ranks: 150000 },
  wbjee: { name: 'WBJEE', most: 200, least: -40, parts: 4, ranks: 250000 },
};
export const CAMPUSES = ['Vellore', 'Chennai', 'Amaravati', 'Bhopal'];
/** The year now being sat. Nobody can have a result before the exam is over, so each exam opens the day after its last paper, or on a safe guess where there are no dates yet. A test compares these with exams.js. */
export const LIVE = {
  year: 2027,
  opens: { 'main-01': '2027-01-29', 'main-04': '2027-04-08', advanced: '2027-05-24', kcet: '2027-04-18', comedk: '2027-05-09', mht: '2027-04-27', neet: '2027-05-03', vit: '2027-05-03', keam: '2027-05-01', wbjee: '2027-05-01', tnea: '2027-06-01' },
  days: { '01': [20, 21, 22, 23, 24, 28], '04': [2, 3, 4, 5, 6, 7] },
};
const opened = (id, now) => LIVE.opens[id] <= now;
/** Whether results for the new year can be added yet. */
export const live = (exam, now) => (exam === 'main' ? opened('main-01', now) || opened('main-04', now) : opened(exam, now));
/** Years someone can pick, newest first. */
export function yearsFor(exam, data, now) {
  const past = exam === 'main' ? Object.keys(data.main) : data[exam] && !Array.isArray(data[exam]) ? Object.keys(data[exam]) : [LIVE.year - 1, LIVE.year - 2];
  return [...new Set([...(live(exam, now) ? [LIVE.year] : []), ...past.map(Number)])].sort((a, b) => b - a);
}
/** JEE Main shifts in a year, like "2027-01-20-1". A new year has no figures yet, so its shifts come from the dates. */
export function shiftsFor(year, data, now) {
  const known = Object.keys(data.shifts).filter((k) => k.startsWith(`${year}-`)); if (known.length || year !== LIVE.year) return known;
  return Object.entries(LIVE.days).filter(([m]) => opened(`main-${m}`, now)).flatMap(([m, days]) => days.flatMap((d) => [1, 2].map((n) => `${year}-${m}-${String(d).padStart(2, '0')}-${n}`)));
}

const whole = (n, from, to) => Number.isInteger(n) && n >= from && n <= to;
const no = (field, message) => ({ ok: false, field, message });
/** How many times bigger one is than the other, whichever way round. */
const apart = (a, b) => Math.max(a, b) / Math.max(1e-9, Math.min(a, b));
/** How far a rank is outside a range, as a multiple. 1 is inside. */
const outside = (rank, range) => { const a = Math.min(...range), b = Math.max(...range); return rank >= a && rank <= b ? 1 : Math.min(apart(rank, a), apart(rank, b)); };
const trim = (n, parts) => Math.round(n * 10 ** parts) / 10 ** parts;

/** The ranks these marks could mean, going by every table we have. Null when we have nothing to go by. */
function expected(e, data) {
  const from = { neet: () => Object.values(data.neet).map((t) => neetRank(t, e.marks)), advanced: () => Object.values(data.advanced).flatMap((t) => advancedRank(t.CRL, e.marks) || []),
    kcet: () => estimated(data.kcet, kcetScore(e.marks, e.board)), comedk: () => estimated(data.comedk, e.marks), tnea: () => [mhtRank(data.tneaLadder, e.marks)], mht: () => [mhtRank(data.mhtLadder, e.percentile)] }[e.exam];
  const range = (from?.() || []).filter(Boolean); return range.length ? range : null;
}

/**
 * entry: { exam, year, rank, and what that scorecard shows: marks, board (KCET's Class 12 marks), percentile, shift (JEE Main), or campus, branch and category (VITEEE) }
 * Gives { ok: false, field, message } when it can't be right, or { ok: true, entry, hold } where `hold` lists reasons a person should look first.
 * now: today's date in India, like "2027-02-12".
 */
export function check(entry, data, now) {
  const e = entry && typeof entry === 'object' ? entry : {}, exam = Object.hasOwn(EXAMS, e.exam) ? EXAMS[e.exam] : null, hold = [];
  if (!exam) return no('exam', 'Pick an exam.');
  if (!Number.isInteger(e.year) || !yearsFor(e.exam, data, now).includes(e.year)) return no('year', 'Pick a year from the list.');
  const main = e.exam === 'main', fresh = e.year === LIVE.year, made = { exam: e.exam, year: e.year, session: '', shift: '', marks: null, board: null, percentile: null, rank: null, campus: '', branch: '', category: null };
  if (main) { if (typeof e.shift !== 'string' || !shiftsFor(e.year, data, now).includes(e.shift)) return no('shift', 'Pick your shift.'); made.shift = e.shift; made.session = e.shift.slice(5, 7); }
  if (exam.most) {
    if (typeof e.marks !== 'number' || !(e.marks >= (exam.least || 0) && e.marks <= exam.most) || (!exam.parts && !Number.isInteger(e.marks))) return no('marks', `Marks are a ${exam.parts ? '' : 'whole '}number from ${exam.least || 0} to ${exam.most}.`);
    made.marks = trim(e.marks, exam.parts);
  }
  if (exam.board) { if (!whole(e.board, 0, exam.board)) return no('board', `Class 12 marks are a whole number from 0 to ${exam.board}, for physics, chemistry and maths together.`); made.board = e.board; }
  if (main || e.exam === 'mht') { if (typeof e.percentile !== 'number' || !(e.percentile >= 0 && e.percentile <= 100)) return no('percentile', 'A percentile is between 0 and 100, like 98.5123456.'); made.percentile = trim(e.percentile, 7); }
  if (exam.seat) {
    if (!CAMPUSES.includes(e.campus)) return no('campus', 'Pick your campus.');
    if (typeof e.branch !== 'string' || !/^[A-Za-z][A-Za-z0-9 &(),./-]{1,79}$/.test(e.branch)) return no('branch', 'Pick your branch.');
    if (!whole(e.category, 1, 5)) return no('category', 'Pick your fee category, 1 to 5.');
    made.campus = e.campus; made.branch = e.branch; made.category = e.category;
  }
  const rank = e.rank === null || e.rank === undefined ? null : e.rank;
  if (rank !== null && !whole(rank, 1, exam.ranks)) return no('rank', 'That rank isn\'t possible. Check it against your scorecard.');
  if (rank === null && !main) return no('rank', 'Add your rank.');
  // Session 1's scorecard has a percentile and no rank. Ranks come after session 2, from the better of the two.
  if (main && fresh && rank !== null && !opened('main-04', now)) return no('rank', 'JEE Main ranks come out after session 2. Leave this empty for now.');
  made.rank = rank;

  if (!main) {
    if (['neet', 'advanced'].includes(e.exam) && !fresh) {
      const range = e.exam === 'neet' ? [neetRank(data.neet[e.year], e.marks)] : advancedRank(data.advanced[e.year].CRL, e.marks);
      if (!range?.[0]) hold.push('marks below the published table');
      else if (Math.min(...range.map((r) => apart(r, rank))) > 1.25 && Math.abs(range[0] - rank) > 150) return no('rank', `That rank doesn't fit ${e.marks} marks in ${e.year}. Check both, and use your ${e.exam === 'neet' ? 'All India rank' : 'common rank, not a category one'}.`);
    } else {
      // Another year's figures, or other people's estimates. The new paper could really be this different, so a surprise is looked at rather than refused.
      const range = expected(made, data); if (range && outside(rank, range) > 3 && Math.abs(range[0] - rank) > 300) hold.push(fresh ? 'far from what these marks got in past years' : 'far from what we expect for these marks');
    }
    return { ok: true, hold, entry: made };
  }
  const percentile = made.percentile, sat = data.main[e.year] || data.main[Math.max(...Object.keys(data.main))];
  if (rank !== null) {
    // How many people sat isn't known until NTA says, so a new year gets more room.
    const about = mainRank(percentile, sat);
    if (Math.abs(about - rank) > Math.max(150, about * (data.main[e.year] ? 0.05 : 0.35))) return no('rank', `That rank doesn't fit that percentile, which is about rank ${about.toLocaleString('en-IN')}. If your other session went better, leave the rank empty.`);
  }
  const tables = data.shifts[e.shift] || Object.values(data.shifts).flat(), room = data.shifts[e.shift] ? 1.6 : 2.5;
  const { low, high, floor } = shiftPercentile(tables, e.marks), above = 100 - percentile;
  // Our own estimates could be the ones that are wrong, so a surprise is looked at rather than refused.
  if (high !== null && high > floor && above < (100 - high) / room) hold.push('percentile higher than expected for these marks');
  else if (high !== null && high <= floor && percentile > floor + 1) hold.push('percentile higher than expected for these marks');
  if (low !== null && above > Math.max(0.05, (100 - low) * room)) hold.push('percentile lower than expected for these marks');
  return { ok: true, hold, entry: made };
}
