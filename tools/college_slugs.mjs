/** The address of each college's own page. */
export const EXAM_PAGES = {
  main: { slug: 'jee-main', name: 'JEE Main', rank: 'rank', seats: 'These are open, gender-neutral seats.', source: 'JoSAA\'s official closing ranks, last round of each year' },
  advanced: { slug: 'jee-advanced', name: 'JEE Advanced', rank: 'rank', seats: 'These are open, gender-neutral seats.', source: 'JoSAA\'s official closing ranks, last round of each year' },
  neet: { slug: 'neet', name: 'NEET', rank: 'rank', seats: 'These are open seats in MCC\'s all India counselling. State counselling is separate.', source: 'worked out from MCC\'s official allotment lists, rounds 1 to 3 of each year' },
  kcet: { slug: 'kcet', name: 'KCET', rank: 'rank', seats: 'These are general merit seats, outside Kalyana Karnataka.', source: 'KEA\'s cutoffs, rounds 1 to 3 of each year. 2024 is from the r/kcet community\'s database' },
  comedk: { slug: 'comedk', name: 'COMEDK', rank: 'rank', seats: 'These are general merit seats.', source: 'COMEDK\'s closing ranks: the last round of 2024 and 2025, and rounds 1 to 4 of 2026' },
  mht: { slug: 'mht-cet', name: 'MHT CET', rank: 'state merit number', seats: 'These are open seats for Maharashtra candidates.', source: 'the CET Cell\'s CAP cutoffs, every round of each year' },
  tnea: { slug: 'tnea', name: 'TNEA', rank: 'rank', seats: 'These are OC seats, which are open to every community.', source: 'Tamil Nadu\'s allotment lists: all rounds of 2026, and round 3 of 2025' },
  keam: { slug: 'keam', name: 'KEAM', rank: 'rank', seats: 'These are state merit seats.', source: 'the last ranks from Kerala\'s CEE, every phase of 2025 and 2026' },
  wbjee: { slug: 'wbjee', name: 'WBJEE', rank: 'general rank (GMR)', seats: 'These are all India and West Bengal seats, open to every category.', source: 'the WBJEE Board\'s closing ranks, every round of each year' },
};
/** A short, readable address for every name. Two that come out the same get a number, in the order given. */
export function collegeSlugs(names) {
  const used = new Map(), out = new Map();
  for (const n of names) { const s = n.toLowerCase().replace(/&/g, ' and ').replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80).replace(/-$/, ''), k = (used.get(s) || 0) + 1; used.set(s, k); out.set(n, k > 1 ? `${s}-${k}` : s); }
  return out;
}
