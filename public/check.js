/** Checks a result someone wants to add. The page runs it for quick answers, and the server runs the same file again, because a page can be tampered with. */
import { advancedRank, mainRank, neetRank, shiftPercentile } from './engine.js';

export const EXAMS = {
  main: { name: 'JEE Main', most: 300, ranks: 2000000 },
  advanced: { name: 'JEE Advanced', most: 360, ranks: 250000 },
  neet: { name: 'NEET', most: 720, ranks: 2500000 },
};
const whole = (n, from, to) => Number.isInteger(n) && n >= from && n <= to;
const no = (field, message) => ({ ok: false, field, message });
/** How many times bigger one is than the other, whichever way round. */
const apart = (a, b) => Math.max(a, b) / Math.max(1e-9, Math.min(a, b));

/**
 * entry: { exam, year, shift (JEE Main only), marks, percentile (JEE Main only), rank (needed for the others) }
 * Gives { ok: false, field, message } when it can't be right, or { ok: true, entry, hold } where `hold` lists reasons a person should look first.
 */
export function check(entry, data) {
  const e = entry && typeof entry === 'object' ? entry : {}, exam = Object.hasOwn(EXAMS, e.exam) ? EXAMS[e.exam] : null, hold = [];
  if (!exam) return no('exam', 'Pick an exam.');
  const years = e.exam === 'main' ? data.main : data[e.exam];
  if (!whole(e.year, 2000, 2100) || !Object.hasOwn(years, e.year)) return no('year', 'Pick a year from the list.');
  if (!whole(e.marks, 0, exam.most)) return no('marks', `Marks are a whole number from 0 to ${exam.most}.`);
  const rank = e.rank === null || e.rank === undefined ? null : e.rank;
  if (rank !== null && !whole(rank, 1, exam.ranks)) return no('rank', 'That rank isn\'t possible. Check it against your scorecard.');
  if (e.exam !== 'main') {
    if (rank === null) return no('rank', 'Add your rank.');
    const range = e.exam === 'neet' ? [neetRank(data.neet[e.year], e.marks)] : advancedRank(data.advanced[e.year].CRL, e.marks);
    if (!range?.[0]) hold.push('marks below the published table');
    else if (Math.min(...range.map((r) => apart(r, rank))) > 1.25 && Math.abs(range[0] - rank) > 150) return no('rank', `That rank doesn't fit ${e.marks} marks in ${e.year}. Check both, and use your ${e.exam === 'neet' ? 'All India rank' : 'common rank, not a category one'}.`);
    return { ok: true, hold, entry: { exam: e.exam, year: e.year, session: '', shift: '', marks: e.marks, percentile: null, rank } };
  }
  if (typeof e.shift !== 'string' || !e.shift.startsWith(`${e.year}-`) || !Object.hasOwn(data.shifts, e.shift)) return no('shift', 'Pick your shift.');
  if (typeof e.percentile !== 'number' || !(e.percentile >= 0 && e.percentile <= 100)) return no('percentile', 'A percentile is between 0 and 100, like 98.5123456.');
  const percentile = Math.round(e.percentile * 1e7) / 1e7;
  if (rank !== null) {
    const about = mainRank(percentile, data.main[e.year]);
    if (Math.abs(about - rank) > Math.max(150, about * 0.05)) return no('rank', `That rank doesn't fit that percentile, which is about rank ${about.toLocaleString('en-IN')}. If your other session went better, leave the rank empty.`);
  }
  const { low, high, floor } = shiftPercentile(data.shifts[e.shift], e.marks), above = 100 - percentile;
  // Our own estimates could be the ones that are wrong, so a surprise is looked at rather than refused.
  if (high !== null && high > floor && above < (100 - high) / 1.6) hold.push('percentile higher than expected for these marks');
  else if (high !== null && high <= floor && percentile > floor + 1) hold.push('percentile higher than expected for these marks');
  if (low !== null && above > Math.max(0.05, (100 - low) * 1.6)) hold.push('percentile lower than expected for these marks');
  return { ok: true, hold, entry: { exam: 'main', year: e.year, session: e.shift.slice(5, 7), shift: e.shift, marks: e.marks, percentile, rank } };
}
