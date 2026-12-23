import { CHANCES, NO_FILTERS, SORTS, advancedRank, catalog, kcetOptions, mainRank, marksFor, narrow, neetOptions, neetRank, options, order, roughly, seatsAt, shift, shiftPercentile, vitOptions, wouldGet } from './engine.js';

import * as community from './results.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter((k) => k !== null && k !== undefined)); return n; };
const num = (n) => n.toLocaleString('en-IN');
const pressed = (node, on) => { node.setAttribute('aria-pressed', on); return node; };
const digits = (s) => +s.replace(/\D/g, '').slice(0, 7) || 0;
const STATES = 'Andaman and Nicobar Islands,Andhra Pradesh,Arunachal Pradesh,Assam,Bihar,Chandigarh,Chhattisgarh,Dadra and Nagar Haveli,Daman and Diu,Delhi,Goa,Gujarat,Haryana,Himachal Pradesh,Jammu and Kashmir,Jharkhand,Karnataka,Kerala,Ladakh,Lakshadweep,Madhya Pradesh,Maharashtra,Manipur,Meghalaya,Mizoram,Nagaland,Odisha,Puducherry,Punjab,Rajasthan,Sikkim,Tamil Nadu,Telangana,Tripura,Uttar Pradesh,Uttarakhand,West Bengal'.split(',');
const FIELDS = { '': 'All subjects', computing: 'Computing and AI', electronics: 'Electronics', electrical: 'Electrical', mechanical: 'Mechanical and aerospace', civil: 'Civil, mining and earth', chemical: 'Chemical, materials and bio', science: 'Science and economics', other: 'Design and other' };
const BANDS = [...CHANCES].reverse(); // safest first
const SHORT = { safe: 'Safe', good: 'Good chance', close: 'Either way', reach: 'Reach' };

/* ---------- what you've told us, kept on this device ---------- */
const KEY = 'collego';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private browsing: nothing is kept */ }
const you = { ranks: {}, category: 'GEN', state: '', female: false, pwd: false, vit: 0, neet: 0, neetcategory: 'GEN', neetpwd: false, kcet: 0, kcetcategory: 'GM', kcetrural: false, kcetkannada: false, list: [], neetlist: [], kcetlist: [], scores: {}, shift: '2026', ...saved };
you.list = you.list.filter((k) => k.includes('|')); // lists saved by the first version used numbers
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(you)); } catch { /* nothing to do */ } };

/* ---------- data, loaded when a page needs it ---------- */
const files = {};
function load(name) {
  return files[name] ??= fetch(`data/${name}.json`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch((e) => { delete files[name]; throw e; });
}
const offline = () => el('p', { className: 'nothing', textContent: 'The data didn\'t load. Check your connection and refresh the page.' });

/* ---------- motion ---------- */
// Everything that moves goes through here, so one setting turns it all off.
const still = matchMedia('(prefers-reduced-motion: reduce)');
const EASE = 'cubic-bezier(.2, .9, .25, 1)';
const move = (node, frames, options = {}) => (still.matches || !node ? null : node.animate(frames, { duration: 420, easing: EASE, fill: 'backwards', ...options }));
/** Rows arrive one after another, but only the first screenful waits its turn. */
const arrive = (nodes) => [...nodes].slice(0, 14).forEach((n, i) => move(n, { opacity: [0, 1], transform: ['translateY(18px)', 'none'] }, { delay: i * 28 }));
/** Counts from the number shown now to a new one. */
function count(node, to) {
  const from = +node.dataset.n || 0; node.dataset.n = to;
  if (still.matches || from === to || document.hidden) { node.textContent = num(to); return; }
  const start = performance.now(), step = (now) => { if (+node.dataset.n !== to) return; const t = Math.max(0, Math.min(1, (now - start) / 550)); node.textContent = num(Math.round(from + (to - from) * (1 - (1 - t) ** 3))); if (t < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
/** Runs a change, then slides anything with a data-key from where it was to where it is now. */
function slide(box, change) {
  if (still.matches) { change(); return; }
  const was = new Map([...box.querySelectorAll('[data-key]')].map((n) => [n.dataset.key, n.getBoundingClientRect()]));
  change(); let fresh = 0;
  for (const n of [...box.querySelectorAll('[data-key]')].slice(0, 40)) {
    const old = was.get(n.dataset.key), now = n.getBoundingClientRect();
    if (!old) { if (now.top < innerHeight) move(n, { opacity: [0, 1], transform: ['translateY(18px)', 'none'] }, { delay: Math.min(fresh++, 12) * 28 }); } else if (Math.abs(old.top - now.top) > 1 || Math.abs(old.left - now.left) > 1) move(n, { transform: [`translate(${old.left - now.left}px, ${old.top - now.top}px)`, 'none'] }, { duration: 480 });
  }
}
/** Opens or closes something under a row, with its height following. */
function unfold(node) { const h = node.scrollHeight; move(node, { height: ['0px', `${h}px`], opacity: [0, 1] }, { duration: 340 }); }
function fold(node) { const a = move(node, { height: [`${node.offsetHeight}px`, '0px'], opacity: [1, 0] }, { duration: 220 }); if (a) a.onfinish = () => node.remove(); else node.remove(); }
let toastTimer;
function toast(text) { const t = $('toast'); t.textContent = text; t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 2200); }

/* ---------- colleges ---------- */
let places = { jee: {}, neet: {}, kcet: {}, vit: {} };
const loadPlaces = () => load('colleges').then((d) => { places = d; }, () => {}); // photos and facts are extras, so the page works without them
const group = (exam) => (exam === 'main' || exam === 'advanced' ? 'jee' : exam);
const about = (exam) => (name) => places[group(exam)][name] || {};
const collegeLink = (exam, name) => `#college/${exam}/${encodeURIComponent(name)}`;
/** What to show when there's no photo: "NIT" over "Patna", or up to three initials. */
function initials(name) {
  const [, short, place] = name.match(/^([A-Z]{2,7})\b[\s,(-]*(?:New )?([A-Z][a-z]+)?/) || [];
  return short ? [short, ...(place ? [el('small', { textContent: place })] : [])] : [name.replace(/\(.*?\)|\b(of|and|the|for|Dr|Shri|Sri)\b\.?/g, '').split(',')[0].split(/[\s.&-]+/).filter((w) => /^[A-Z]/.test(w)).slice(0, 3).map((w) => w[0]).join('')];
}
/** A college's photo, or its initials when there isn't a free one. */
function picture(exam, name, big = false) {
  const info = about(exam)(name), box = el('span', { className: `pic${info.photo ? '' : ' blank'}` });
  if (!info.photo) { box.append(el('span', {}, ...initials(name))); box.style.setProperty('--tint', [...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 4, 7)); return box; }
  const img = el('img', { src: `photos/${info.photo}.webp`, alt: big ? `${name} campus` : '', loading: big ? 'eager' : 'lazy', decoding: 'async', width: 800, height: 500 });
  img.onload = () => box.classList.add('ready'); if (img.complete) box.classList.add('ready');
  img.onerror = () => { box.classList.add('blank'); box.replaceChildren(el('span', {}, ...initials(name))); };
  box.append(img); return box;
}
const nirf = (info) => (info.nirf ? `NIRF ${info.nirf} (${info.year})` : '');

/* ---------- the exams ---------- */
const ranksFor = (exam) => ({ crl: you.ranks[`${exam}-crl`] || 0, category: you.category === 'GEN' ? 0 : you.ranks[`${exam}-category`] || 0, pwd: you.pwd ? you.ranks[`${exam}-pwd`] || 0 : 0 });
const hasRank = (exam) => Object.values(ranksFor(exam)).some(Boolean);
const jee = (exam) => (d) => options(d, { main: exam === 'main' ? ranksFor('main') : {}, advanced: exam === 'advanced' ? ranksFor('advanced') : {}, category: you.category, pwd: you.pwd, female: you.female, state: you.state });
const jeeRank = (exam) => { const r = ranksFor(exam); return r.category ? `${you.category} rank ${num(r.category)}` : r.crl ? `rank ${num(r.crl)}` : `PwD rank ${num(r.pwd)}`; };
const PERCENT = { safe: 'At least 90 in 100 seats like these stayed open a year later. The hardest to get come first.', good: '60 to 90 in 100 seats like these stayed open a year later.', close: '30 to 60 in 100 seats like these stayed open a year later.', reach: '8 to 30 in 100 seats like these stayed open a year later.' };
const JEE_TABLE = 'The last rank to get a seat in the final round of each year. You want it to be higher than yours.';
const boards = {
  main: { name: 'JEE Main', file: 'josaa', list: 'list', kinds: { nit: 'NITs', iiit: 'IIITs', other: 'Others' }, has: () => hasRank('main'), rank: () => jeeRank('main'), find: jee('main'), notes: PERCENT, percent: true, table: JEE_TABLE,
    nudge: () => [you.state ? '' : 'Choose your state above for the right NIT cutoffs.', you.category !== 'GEN' && !ranksFor('main').category ? `Add your ${you.category} rank to see ${you.category} seats.` : ''] },
  advanced: { name: 'JEE Advanced', file: 'josaa', list: 'list', kinds: {}, has: () => hasRank('advanced'), rank: () => jeeRank('advanced'), find: jee('advanced'), notes: PERCENT, percent: true, table: JEE_TABLE,
    nudge: () => [you.category !== 'GEN' && !ranksFor('advanced').category ? `Add your ${you.category} rank to see ${you.category} seats.` : ''] },
  neet: { name: 'NEET', file: 'neet', list: 'neetlist', kinds: { iit: 'AIIMS and central', nit: 'Government', other: 'Private (deemed)' }, has: () => you.neet, rank: () => `rank ${num(you.neet)}`, find: (d) => neetOptions(d, { rank: you.neet, category: you.neetcategory, pwd: you.neetpwd }),
    nudge: () => ['These are all India seats. Your state fills most of its government seats separately, often at later ranks, so check that too.'],
    notes: { safe: 'Nearly all of these should stay open to you, even in a harder year. The hardest to get come first.', good: 'Most of these should stay open to you, even in a harder year.', close: 'In a harder year, about half of these would shut you out.', reach: 'In a harder year, most of these would shut you out.' },
    table: 'The latest rank to get a seat in rounds 1 to 3 of each year. You want it to be higher than yours. "None" can also mean we couldn\'t match a renamed college.',
    advice: 'Private (deemed) seats usually cost far more than government ones. Check the fees, and MCC\'s rules on leaving a seat, before you choose.' },
  kcet: { name: 'KCET', file: 'kcet', list: 'kcetlist', kinds: { nit: 'Government', iiit: 'Private colleges', other: 'Private universities' }, has: () => you.kcet, rank: () => `rank ${num(you.kcet)}`, find: (d) => kcetOptions(d, { rank: you.kcet, category: you.kcetcategory, rural: you.kcetrural, kannada: you.kcetkannada }),
    nudge: () => ['Kalyana Karnataka (371(J)) seats have their own cutoffs, which aren\'t here.'],
    notes: { safe: 'In our tests, 95 to 99 in 100 of these stayed open. The hardest to get come first.', good: 'In our tests, 60 to 94 in 100 of these stayed open, depending on the year.', close: 'In our tests, 25 to 79 in 100 of these stayed open, depending on the year.', reach: 'In our tests, 8 to 52 in 100 of these stayed open, depending on the year.' },
    table: 'The highest cutoff in rounds 1 to 3 of each year. You want it to be higher than yours. "None" can also mean the course or category was new, or had another name.',
    advice: 'Fees differ a lot between government colleges, private colleges and private universities. Check them, and KEA\'s rules on leaving a seat, before you choose.' },
};
you.filters ??= {}; you.sort ??= {};
for (const [id, b] of Object.entries(boards)) Object.assign(b, { id, all: [], open: new Set(), band: '', limit: 20, shown: false, view: 'courses', filters: { ...NO_FILTERS, ...you.filters[id], words: '' }, sort: SORTS[you.sort[id]] ? you.sort[id] : 'hard' });

/* ---------- results ---------- */
// Left to right is closing rank divided by your rank, on a log scale, so every exam shares one picture.
const LOW = 0.6, HIGH = 4, across = (ratio) => Math.max(0, Math.min(100, Math.log(ratio / LOW) / Math.log(HIGH / LOW) * 100));
document.documentElement.style.setProperty('--line', `${across(1)}%`);
const pool = (p) => [p.seat === 'OPEN' ? 'open to all categories' : p.seat, { HS: 'home state', OS: 'other states', GO: 'Goa', JK: 'Jammu and Kashmir', LA: 'Ladakh' }[p.quota], p.female ? 'women only' : ''].filter(Boolean).join(', ');
const percent = (p) => (p >= 0.97 ? 'over 97 in 100' : p < 0.03 ? 'under 3 in 100' : `about ${Math.round(p * 100)} in 100`);
function plot({ best: b }) {
  const xs = b.closing.map((c) => c && across(c / b.rank)), seen = xs.filter((x, i) => b.closing[i]), dot = (className, x) => { const n = el('span', { className }); n.style.left = `${x}%`; return n; };
  const trail = dot('trail', Math.min(...seen)); trail.style.width = `${Math.max(...seen) - Math.min(...seen)}%`;
  return el('div', { className: 'plot' }, trail, ...[0, 1].filter((i) => b.closing[i]).map((i) => dot('past', xs[i])), dot(`now${xs[2] >= 99 ? ' beyond' : ''}`, xs[2]));
}
/** Closing ranks over time, with your rank as a line across. Higher is easier to get. */
function trend(points, rank) {
  const seen = points.filter((p) => p[1]); if (seen.length < 2) return null;
  const W = Math.min(560, innerWidth - 40), H = 190, L = 8, R = 8, T = 30, B = 26, all = [...seen.map((p) => p[1]), ...(rank ? [rank] : [])], low = Math.min(...all), high = Math.max(...all), gap = (high - low) * .15 || 1;
  const x = (i) => L + 26 + i * (W - L - R - 52) / (points.length - 1), y = (v) => T + (H - T - B) * (1 - (v - low + gap) / (high - low + 2 * gap));
  const NS = 'http://www.w3.org/2000/svg', put = (tag, attrs, text) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (text) n.textContent = text; svg.append(n); return n; };
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('role', 'img'); svg.classList.add('trend');
  svg.setAttribute('aria-label', `Closing ranks: ${seen.map((p) => `${p[0]} ${num(p[1])}`).join(', ')}${rank ? `. Your rank: ${num(rank)}` : ''}`);
  if (rank) { put('rect', { x: 0, y: 0, width: W, height: y(rank), class: 'yours' }); put('line', { x1: 0, x2: W, y1: y(rank), y2: y(rank), class: 'you' }); }
  const at = points.map((p, i) => [x(i), p[1] && y(p[1])]), path = put('path', { d: at.filter((p) => p[1]).map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(''), class: 'run' });
  points.forEach(([name, v], i) => { put('text', { x: x(i), y: H - 6, class: 'when' }, name); if (!v) return; const c = put('circle', { cx: x(i), cy: y(v), r: i === points.length - 1 ? 8 : 5, class: i === points.length - 1 ? 'last' : '' }); put('text', { x: x(i), y: y(v) - 13, class: 'value' }, num(v)); move(c, { r: [0, c.getAttribute('r')] }, { delay: 150 + i * 90 }); });
  const n = path.getTotalLength?.() || 900; move(path, { strokeDasharray: [`${n} ${n}`, `${n} ${n}`], strokeDashoffset: [n, 0] }, { duration: 800 });
  return svg;
}
const key3 = (list) => ['2024', '2025', '2026'].map((y, i) => [y, list[i]]);
const label = (o) => BANDS.find((c) => c.id === o.band);
function details(o, board) {
  const head = ['Seats', 'Your rank', '2024', '2025', '2026', '2026, round 1', ...(board.percent ? ['Chance'] : [])].map((t) => el('th', { textContent: t, scope: 'col' }));
  const rows = o.pools.map((p) => el('tr', {}, ...[pool(p), num(p.rank), ...[...p.closing, p.first].map((c) => (c ? num(c) : 'none')), ...(board.percent ? [percent(p.p)] : [])].map((t) => el('td', { textContent: t.charAt(0).toUpperCase() + t.slice(1) }))));
  const info = about(board.id)(o.institute), move1 = shift(o), said = move1 > 1.02 ? `It closed ${Math.round((move1 - 1) * 100)}% later in 2026 than in 2025, so it got easier.` : move1 && move1 < .98 ? `It closed ${Math.round((1 - move1) * 100)}% earlier in 2026 than in 2025, so it got harder.` : move1 ? 'It closed at about the same rank in 2026 as in 2025.' : '';
  const chart = trend(key3(o.best.closing), o.best.rank);
  return el('div', { className: 'more' }, el('div', { className: 'split' }, chart && el('figure', {}, chart, el('figcaption', { textContent: 'Closing rank each year. Points in the green are open at your rank.' })),
    el('div', { className: 'brief' }, el('p', { textContent: [said, info.nirf ? `The college was ranked ${info.nirf} by NIRF in ${info.year}.` : '', info.founded ? `Founded in ${info.founded}.` : ''].filter(Boolean).join(' ') }), el('a', { className: 'second', href: collegeLink(board.id, o.institute), textContent: 'See this college' }))),
  el('div', { className: 'scroll', tabIndex: 0 }, el('table', {}, el('thead', {}, el('tr', {}, ...head)), el('tbody', {}, ...rows))), el('p', { textContent: board.table }));
}
function saveButton(key, board, what) {
  const keep = el('button', { type: 'button', className: 'save' }), mark = () => { const on = you[board.list].includes(key); pressed(keep, on).textContent = on ? 'Saved' : 'Save'; keep.setAttribute('aria-label', `${on ? 'Saved' : 'Save'}: ${what}`); };
  keep.onclick = () => { const on = !you[board.list].includes(key); you[board.list] = on ? [...you[board.list], key] : you[board.list].filter((k) => k !== key); save(); mark(); drawCount(); move(keep, { scale: [1, .86, 1.08, 1] }, { duration: 320 }); if (on) { move($('count'), { scale: [1, 1.7, 1] }, { duration: 420 }); toast('Saved to My list'); } };
  mark(); return keep;
}
function row(o, board) {
  const item = el('div', { className: 'item' }), info = about(board.id)(o.institute), name = el('button', { type: 'button', className: 'name' }, el('strong', { textContent: o.institute }), el('small', { textContent: `${o.course}, ${o.degree}` }), el('small', { className: 'where', textContent: [info.place, nirf(info)].filter(Boolean).join(', ') }));
  item.dataset.key = o.key;
  const photo = el('a', { className: 'face', href: collegeLink(board.id, o.institute) }, picture(board.id, o.institute)); photo.setAttribute('aria-label', `About ${o.institute}`);
  const toggle = (first) => { const on = board.open.has(o.key), was = item.querySelector('.more'); name.setAttribute('aria-expanded', on); if (on) { const d = details(o, board); item.append(d); if (!first) unfold(d); } else if (was) fold(was); };
  name.onclick = () => { if (!board.open.delete(o.key)) board.open.add(o.key); toggle(); };
  item.append(el('div', { className: 'row' }, photo, name, plot(o), el('span', { className: 'rank', title: 'Closing rank in 2026' }, num(o.best.closing[2]), board.band === 'all' ? el('small', { className: `tag ${o.band}`, textContent: SHORT[o.band] }) : null), saveButton(o.key, board, `${o.institute}, ${o.course}`))); toggle(true);
  return item;
}
/** A photo card for a college. */
function collegeCard(exam, name, lines, className = '') {
  const info = about(exam)(name), a = el('a', { className: `college ${className}`, href: collegeLink(exam, name) }, picture(exam, name), el('b', { textContent: name }), ...lines.filter(Boolean).map((textContent) => el('span', { textContent })));
  a.dataset.key = name; if (info.nirf) a.append(el('em', { textContent: `NIRF ${info.nirf}`, title: `NIRF rank in ${info.year}` })); return a;
}
const chosen = (f) => f.kinds.length + f.fields.length + f.courses.length + f.places.length + f.degrees.length + (f.nirf ? 1 : 0);
const fieldName = (id) => FIELDS[id] || id;
/** Search, filters, sorting and a chip for everything that's on. Built once, so typing never loses its place. */
function toolbar(board, box, redraw, sorts, views) {
  if (!box.childElementCount) {
    const find = el('input', { type: 'search', placeholder: board.placeholder }); find.setAttribute('aria-label', board.placeholder); find.oninput = () => { board.filters.words = find.value; board.limit = 20; redraw(); };
    const by = el('select', {}, ...sorts.map((k) => el('option', { value: k, textContent: SORTS[k][0] }))); by.setAttribute('aria-label', 'Sort by'); by.value = board.sort; by.onchange = () => { board.sort = by.value; board.limit = 20; if (board.list) { you.sort[board.id] = by.value; save(); } redraw(); };
    const open = el('button', { type: 'button', className: 'second filter', onclick: () => openDrawer(board, redraw) }, el('span', { className: 'wide', textContent: 'Courses and filters' }), el('span', { className: 'slim', textContent: 'Filters' }), el('b', {}));
    box.append(find, open, by, ...(views ? [el('div', { className: 'pills small', role: 'group', ariaLabel: 'Show' }, ...[['courses', 'By course'], ['colleges', 'By college']].map(([v, t]) => el('button', { type: 'button', textContent: t, onclick: () => { board.view = v; board.limit = 20; redraw(); } })))] : []), el('div', { className: 'chips' }));
    box.querySelectorAll('.pills button').forEach((b, i) => { b.dataset.v = ['courses', 'colleges'][i]; });
  }
  box.querySelectorAll('.pills button').forEach((b) => pressed(b, b.dataset.v === board.view));
  const f = board.filters, n = chosen(f); box.querySelector('.filter b').textContent = n || '';
  const chip = (k, v, text) => el('button', { type: 'button', textContent: text, onclick: () => { f[k] = k === 'nirf' ? 0 : f[k].filter((x) => x !== v); keepFilters(board); redraw(); } });
  const list = [...f.fields.map((v) => chip('fields', v, `All ${fieldName(v)}`)), ...f.courses.map((v) => chip('courses', v, v)), ...f.kinds.map((v) => chip('kinds', v, board.kinds[v] || v)), ...f.places.map((v) => chip('places', v, v)), ...f.degrees.map((v) => chip('degrees', v, v)), ...(f.nirf ? [chip('nirf', 0, `NIRF top ${f.nirf}`)] : [])];
  list.forEach((c) => c.setAttribute('aria-label', `Remove filter: ${c.textContent}`));
  if (list.length > 1) list.push(el('button', { type: 'button', className: 'clear', textContent: 'Clear all', onclick: () => { clearFilters(board); redraw(); } }));
  box.querySelector('.chips').replaceChildren(...list);
}
const keepFilters = (board) => { board.limit = 20; if (board.list) { you.filters[board.id] = { ...board.filters, words: '' }; save(); } };
const clearFilters = (board) => { Object.assign(board.filters, { ...NO_FILTERS, words: board.filters.words, kinds: [], fields: [], courses: [], places: [], degrees: [] }); keepFilters(board); };
function draw(board, fresh = false) {
  const { id } = board, list = narrow(board.all.filter((o) => o.band), board.filters, about(id));
  const tally = Object.fromEntries(BANDS.map((c) => [c.id, list.filter((o) => o.band === c.id).length]));
  if (board.band !== 'all' && !tally[board.band]) board.band = list.length ? BANDS.find((c) => tally[c.id]).id : board.band || 'safe';
  $(`${id}for`).textContent = `${num(list.length)} ${list.length === 1 ? 'course' : 'courses'} for ${board.name} ${board.rank()}`;
  $(`${id}nudge`).textContent = board.nudge().filter(Boolean).join(' ');
  const bands = $(`${id}bands`);
  if (!bands.childElementCount) bands.append(...[...BANDS, { id: 'all' }].map((c) => { const b = el('button', { type: 'button', onclick: () => { board.band = c.id; board.limit = 20; draw(board); } }, el('b', { textContent: '0' }), SHORT[c.id] || 'All of them'); b.dataset.band = c.id; return b; }));
  for (const b of bands.children) { const n = b.dataset.band === 'all' ? list.length : tally[b.dataset.band]; b.disabled = !n; pressed(b, b.dataset.band === board.band); count(b.firstChild, n); }
  $(`${id}note`).textContent = !list.length ? '' : board.band === 'all' ? 'Every course you have some chance at, from reaches to safe ones.' : board.notes[board.band];
  $('status').textContent = $(`${id}for`).textContent;
  toolbar(board, $(`${id}tools`), () => draw(board), Object.keys(SORTS), true);
  const items = order(list.filter((o) => board.band === 'all' || o.band === board.band), board.sort, about(id)), axis = el('div', { className: 'axis' }, el('span'), el('span'), el('div', {}, el('span', { textContent: 'Closed' }), el('span', { textContent: 'Still open at your rank' })), el('span', { textContent: '2026 closing rank' }));
  const box = $(`${id}rows`), more = (left, next) => el('button', { type: 'button', className: 'all', textContent: `Show more (${num(left)} left)`, onclick: next });
  const change = () => {
    if (!items.length) { box.replaceChildren(el('div', { className: 'nothing' }, board.filters.words || chosen(board.filters) ? 'Nothing matches those filters.' : 'No seats here closed near this rank. Other counselling may still have places.', chosen(board.filters) || board.filters.words ? el('button', { type: 'button', className: 'second', textContent: 'Clear filters', onclick: () => { board.filters.words = ''; $(`${id}tools`).querySelector('input').value = ''; clearFilters(board); draw(board); } }) : null)); return; }
    if (board.view === 'colleges') {
      const by = Map.groupBy ? Map.groupBy(items, (o) => o.institute) : items.reduce((m, o) => m.set(o.institute, [...(m.get(o.institute) || []), o]), new Map()), names = [...by.keys()];
      box.replaceChildren(el('div', { className: 'cards' }, ...names.slice(0, board.limit).map((n) => { const got = by.get(n); return collegeCard(id, n, [about(id)(n).place, `${got.length} ${got.length === 1 ? 'course' : 'courses'} here`]); })), ...(names.length > board.limit ? [more(names.length - board.limit, () => { board.limit += 40; draw(board); })] : []));
      return;
    }
    box.replaceChildren(axis, ...items.slice(0, board.limit).map((o) => row(o, board)), ...(items.length > board.limit ? [more(items.length - board.limit, () => { const at = board.limit; board.limit += 40; draw(board); box.querySelectorAll('.name')[at]?.focus({ preventScroll: true }); })] : []));
  };
  if (fresh) { change(); arrive(box.querySelectorAll('[data-key]')); box.querySelectorAll('.item').forEach((n, i) => { if (i < 14) move(n.querySelector('.now'), { left: [`${across(1)}%`, n.querySelector('.now').style.left] }, { duration: 700, delay: 120 + i * 28 }); }); } else slide(box, change);
}

/* ---------- courses and filters ---------- */
const DEGREES = (list) => [...new Set(list.map((o) => o.degree))].filter((d) => /year/.test(d)).sort();
/** The drawer. It works on a board, or on the college browser, and shows how many results you'd get as you tick. */
async function openDrawer(board, redraw) {
  const box = $('drawer'), f = structuredClone(board.filters), exam = board.exam || board.id;
  let offered; try { offered = catalog(exam, await load(boards[exam].file)); } catch { toast('The course list didn\'t load. Check your connection.'); return; }
  const live = board.shown && board.list, pool = live ? board.all.filter((o) => o.band) : offered, info = about(exam);
  const total = el('button', { type: 'button', className: 'main' }), result = () => { const got = narrow(pool, f, info), n = board.list ? got.length : new Set(got.map((o) => o.institute)).size; total.textContent = `Show ${num(n)} ${board.list ? (n === 1 ? 'course' : 'courses') : n === 1 ? 'college' : 'colleges'}`; reset.hidden = !chosen(f); };
  const reset = el('button', { type: 'button', className: 'link', textContent: 'Clear all', onclick: () => { Object.assign(f, { ...NO_FILTERS, words: f.words, kinds: [], fields: [], courses: [], places: [], degrees: [] }); paint(); } });
  const flip = (k, v, on) => { f[k] = on ? [...new Set([...f[k], v])] : f[k].filter((x) => x !== v); };
  const tick = (text, on, set, n) => { const input = el('input', { type: 'checkbox', checked: on, onchange: () => { set(input.checked); result(); } }); return el('label', { className: 'tick' }, input, el('span', { textContent: text }), n === undefined ? null : el('small', { textContent: num(n) })); };
  const set = (title, ...kids) => el('section', {}, el('h3', { textContent: title }), ...kids);
  const pills = (k, all) => el('div', { className: 'picks' }, ...all.map(([v, t]) => { const input = el('input', { type: 'checkbox', checked: f[k].includes(v), onchange: () => { flip(k, v, input.checked); result(); } }); return el('label', {}, input, el('span', { textContent: t })); }));
  const tree = el('div', { className: 'tree' }), find = el('input', { type: 'search', placeholder: 'Find a course, like data science' }); find.setAttribute('aria-label', 'Find a course');
  const opened = new Set(f.fields.length + f.courses.length ? [] : []);
  // One line per subject, with every course inside it. Ticking a subject takes all of it, including names that only some colleges use.
  function paintTree() {
    const words = find.value.toLowerCase().split(/\s+/).filter(Boolean), by = new Map();
    for (const o of offered) { if (!by.has(o.field)) by.set(o.field, new Map()); const m = by.get(o.field); m.set(o.course, (m.get(o.course) || 0) + 1); }
    const rank = Object.keys(FIELDS), fields = [...by.keys()].sort((a, b) => (rank.indexOf(a) - rank.indexOf(b)) || a.localeCompare(b));
    const groups = fields.map((field) => {
      const every = [...by.get(field)].sort((a, b) => b[1] - a[1]), hits = every.filter(([c]) => words.every((w) => c.toLowerCase().includes(w)));
      if (!hits.length) return null;
      const whole = f.fields.includes(field), some = every.filter(([c]) => f.courses.includes(c)).length;
      const top = tick(fieldName(field), whole, (on) => { flip('fields', field, on); f.courses = f.courses.filter((c) => !by.get(field).has(c)); paintTree(); }, every.reduce((n, [, k]) => n + k, 0)); top.querySelector('input').indeterminate = !whole && some > 0;
      if (every.length === 1) return el('div', { className: 'branch' }, top);
      const show = words.length > 0 || opened.has(field), toggle = el('button', { type: 'button', textContent: show ? 'Hide courses' : some ? `${some} chosen` : `${every.length} courses`, onclick: () => { if (!opened.delete(field)) opened.add(field); paintTree(); const n = tree.querySelector(`[data-field="${CSS.escape(field)}"]`); n?.querySelector('button').focus(); const l = n?.querySelector('.leaves'); if (l) unfold(l); } }); toggle.setAttribute('aria-expanded', show); toggle.setAttribute('aria-label', `${fieldName(field)}: ${toggle.textContent}`);
      const branch = el('div', { className: 'branch' }, el('div', { className: 'stem' }, top, words.length ? null : toggle), show ? el('div', { className: 'leaves' }, ...hits.map(([c, n]) => tick(c, whole || f.courses.includes(c), (on) => {
        if (whole) { f.fields = f.fields.filter((x) => x !== field); f.courses = [...f.courses, ...every.map(([k]) => k).filter((k) => k !== c)]; } else flip('courses', c, on);
        const top1 = tree.scrollTop, name = c; paintTree(); tree.scrollTop = top1; [...tree.querySelectorAll('.leaves label')].find((l) => l.children[1].textContent === name)?.querySelector('input').focus({ preventScroll: true });
      }, n))) : null); branch.dataset.field = field; return branch;
    }).filter(Boolean);
    tree.replaceChildren(...(groups.length ? groups : [el('p', { textContent: 'No course has that in its name.' })]));
  }
  find.oninput = paintTree;
  function paint() {
    const kinds = Object.entries(boards[exam].kinds), where = [...new Set(offered.map((o) => info(o.institute).place).filter(Boolean))].sort(), degrees = DEGREES(offered), ranked = offered.some((o) => info(o.institute).nirf);
    const state = el('select', {}, el('option', { value: '', textContent: exam === 'kcet' ? 'Add a city' : 'Add a state' }), ...where.map((w) => el('option', { textContent: w }))); state.setAttribute('aria-label', exam === 'kcet' ? 'Add a city' : 'Add a state');
    const picked = el('div', { className: 'chips' }), drawPicked = () => picked.replaceChildren(...f.places.map((w) => { const b = el('button', { type: 'button', textContent: w, onclick: () => { flip('places', w, false); drawPicked(); result(); } }); b.setAttribute('aria-label', `Remove ${w}`); return b; }));
    state.onchange = () => { if (state.value) flip('places', state.value, true); state.value = ''; drawPicked(); result(); }; drawPicked();
    const top = el('div', { className: 'picks' }, ...[[0, 'Any'], [25, 'Top 25'], [50, 'Top 50'], [100, 'Top 100']].map(([v, t]) => { const input = el('input', { type: 'radio', name: 'nirf', checked: f.nirf === v, onchange: () => { f.nirf = v; result(); } }); return el('label', {}, input, el('span', { textContent: t })); }));
    body.replaceChildren(set('Courses', find, tree), ...(kinds.length > 1 ? [set('Type of college', pills('kinds', kinds))] : []), ...(where.length > 1 ? [set(exam === 'kcet' ? 'City' : 'State', state, picked)] : []), ...(ranked ? [set('NIRF rank', top)] : []), ...(degrees.length > 1 ? [set('Degree', pills('degrees', degrees.map((d) => [d, d])))] : []));
    paintTree(); result();
  }
  const body = el('div', { className: 'body' }), close = el('button', { type: 'button', className: 'shut', textContent: 'Close', onclick: () => shut() });
  const shut = (apply) => { const a = move(box, { transform: ['none', innerWidth > 760 ? 'translateX(100%)' : 'translateY(100%)'] }, { duration: 220, easing: 'ease-in', fill: 'forwards' }), end = () => { box.close(); a?.cancel(); if (apply) { board.filters = { ...f, words: board.filters.words }; keepFilters(board); drawWants(); redraw(); } }; if (a) a.onfinish = end; else end(); };
  total.onclick = () => shut(true); box.oncancel = (e) => { e.preventDefault(); shut(); }; box.onclick = (e) => { if (e.target === box) shut(); };
  box.replaceChildren(el('header', {}, el('h2', { id: 'drawertitle', textContent: 'Courses and filters' }), close), body, el('footer', {}, total, reset));
  paint(); box.showModal(); move(box, { transform: [innerWidth > 760 ? 'translateX(100%)' : 'translateY(100%)', 'none'] }, { duration: 380 });
}
/** The button in each form that says which courses you're after. */
function drawWants() {
  for (const b of Object.values(boards)) { const f = b.filters, all = [...f.fields.map(fieldName), ...f.courses], n = $(`${b.id}want`); if (n) n.textContent = !all.length ? 'Any course' : all.length < 3 ? all.join(', ') : `${all[0]} and ${all.length - 1} more`; }
}

/** Works a board out and shows it. `go` moves down to the results, for when someone asked for them. */
async function results(board, go = false) {
  if (!board.has()) { $(`${board.id}out`).hidden = true; return; }
  try { board.all = board.find(await load(board.file)); } catch { $(`${board.id}out`).hidden = false; $(`${board.id}rows`).replaceChildren(offline()); return; }
  await loadPlaces(); const fresh = go || !board.shown; board.shown = true; $(`${board.id}out`).hidden = false; draw(board, fresh);
  if (go) { const h = $(`${board.id}for`); h.focus({ preventScroll: true }); h.scrollIntoView(); }
}
/** Something in a form changed. Results already on screen keep up with it. */
let timer;
function changed(board) { save(); clearTimeout(timer); timer = setTimeout(() => { if (board.shown) results(board); }, 150); }

/* ---------- forms ---------- */
const mode = (exam) => $(`${exam}modes`)?.querySelector(':checked').value || 'rank';
function setMode(exam, value) {
  const radio = $(`${exam}modes`)?.querySelector(`[value="${value}"]`); if (!radio) return;
  radio.checked = true; $(`${exam}form`).querySelectorAll('[data-mode]').forEach((n) => { n.hidden = n.dataset.mode !== value; });
  if (value !== 'rank') guess(exam); else $(`${exam}guess`).replaceChildren();
}
function drawRanks(exam) {
  const c = you.category, boxes = [['crl', c === 'GEN' && !you.pwd ? 'All India rank' : 'Common rank', exam === 'main' ? 25000 : 9000]];
  if (c !== 'GEN') boxes.push(['category', `${c} rank`, exam === 'main' ? 7000 : 2500]);
  if (you.pwd) boxes.push(['pwd', `${c === 'GEN' ? '' : `${c} `}PwD rank`, exam === 'main' ? 400 : 150]);
  $(`${exam}ranks`).replaceChildren(...boxes.map(([key, text, sample]) => {
    const id = `${exam}-${key}`, box = el('input', { inputMode: 'numeric', placeholder: num(sample), maxLength: 9, value: you.ranks[id] ? num(you.ranks[id]) : '' });
    box.oninput = () => { you.ranks[id] = digits(box.value); $(`${exam}oops`).textContent = ''; changed(boards[exam]); };
    box.onblur = () => { box.value = you.ranks[id] ? num(you.ranks[id]) : ''; };
    return el('label', {}, `${text} `, box);
  }));
}
/** Ties a box to something in `you`. */
function tie(id, key, then) {
  const box = $(id), prop = box.type === 'checkbox' ? 'checked' : 'value';
  box[prop] = you[key]; box.onchange = () => { you[key] = box[prop]; then(); };
}
const jeeChanged = () => {
  for (const exam of ['main', 'advanced']) { for (const k of ['category', 'female', 'pwd']) { const box = $(exam + k); box[box.type === 'checkbox' ? 'checked' : 'value'] = you[k]; } drawRanks(exam); if (mode(exam) !== 'rank') guess(exam); changed(boards[exam]); }
};
$('mainstate').append(...STATES.map((s) => el('option', { textContent: s })));
tie('mainstate', 'state', jeeChanged);
for (const exam of ['main', 'advanced']) { for (const k of ['category', 'female', 'pwd']) tie(exam + k, k, jeeChanged); drawRanks(exam); }
tie('neetcategory', 'neetcategory', () => changed(boards.neet)); tie('neetpwd', 'neetpwd', () => changed(boards.neet));
for (const k of ['kcetcategory', 'kcetrural', 'kcetkannada']) tie(k, k, () => changed(boards.kcet));
for (const id of ['neet', 'kcet', 'vit']) {
  const box = $(`${id}rank`), show = () => { box.value = you[id] ? num(you[id]) : ''; }; show();
  box.oninput = () => { you[id] = digits(box.value); $(`${id}oops`).textContent = ''; if (id === 'vit') { save(); if (!$('vitout').hidden) drawVit(); } else changed(boards[id]); }; box.onblur = show;
}
for (const [id, b] of Object.entries(boards)) {
  b.placeholder = 'Search college, course or place';
  const want = el('button', { type: 'button', className: 'want', id: `${id}want`, onclick: async () => { await loadPlaces(); openDrawer(b, () => { if (b.shown) draw(b); }); } });
  $(`${id}category`).closest('.fields').append(el('div', { className: 'field' }, el('span', { id: `${id}wantlabel`, textContent: 'Courses you want' }), want)); want.setAttribute('aria-describedby', `${id}wantlabel`);
  $(`${id}modes`)?.addEventListener('change', () => { $(`${id}oops`).textContent = ''; setMode(id, mode(id)); });
  $(`${id}form`).onsubmit = async (e) => {
    e.preventDefault(); const oops = $(`${id}oops`); oops.textContent = '';
    if (mode(id) !== 'rank') {
      const use = await guess(id); if (!use) { oops.textContent = `Type your ${mode(id)} first, or check the message above.`; return; }
      if (id === 'neet') { you.neet = use; $('neetrank').value = num(use); } else { Object.assign(you.ranks, use); drawRanks(id); }
      save();
    } else if (!b.has()) { oops.textContent = 'Type your rank first.'; $(`${id}form`).querySelector('input[inputmode]').focus(); return; }
    b.limit = 20; b.band = ''; results(b, true);
  };
}

drawWants();

/* ---------- marks or percentile to rank ---------- */
const LIMITS = { mainscore: 100, advancedscore: 360, neetscore: 720, mainmarks: 300 };
/** What's in a score box: a number, null if it's empty, NaN if it can't be right. */
function score(id) {
  const text = (you.scores[id] || '').trim(), n = Number(text);
  if (!text) return null;
  return Number.isFinite(n) && n >= 0 && n <= LIMITS[id] && (id === 'mainscore' || Number.isInteger(n)) ? n : NaN;
}
const span = ([a, b]) => (a === b ? num(a) : `${num(a)} to ${num(b)}`), middle = ([a, b]) => roughly((a + b) / 2);
const card = (label, big, small) => el('div', { className: 'guess' }, label, el('b', { textContent: big }), el('small', { textContent: small }));
/** What other students said about a score like this, and a way to add yours. */
async function extras(exam, prefill, kind, value) {
  if (!community.on) return [];
  const list = await community.bands(exam, prefill.year, prefill.shift || ''), b = community.bandAt(list, kind, value), out = [];
  const shown = (v) => (exam === 'main' && kind === 'marks' ? fine(+v) : num(roughly(+v)));
  if (b) out.push(el('div', { className: 'guess said' }, 'Students reported', el('b', { textContent: +b.low === +b.high ? shown(b.middle) : `${shown(b.low)} to ${shown(b.high)}` }), el('small', { textContent: `${exam === 'main' && kind === 'marks' ? 'Percentile' : 'Rank'} for the middle half of ${num(+b.people)} people near this score. Nobody has checked these.` })));
  out.push(el('div', { className: 'guess give' }, el('span', { textContent: 'Know your real result? Add it and make this better for the next person.' }), el('button', { type: 'button', className: 'second', textContent: 'Add my result', onclick: () => openAdder({ exam, ...prefill }) })));
  return out;
}
/** JEE Main marks, straight to a rank, for one shift or a whole year. */
async function guessMarks() {
  const box = $('mainguess'), n = score('mainmarks');
  let marks; try { marks = await load('marks'); } catch { box.replaceChildren(offline()); return null; }
  fillShifts($('shift2'), marks, null);
  if (n === null) { box.replaceChildren(); return null; }
  if (Number.isNaN(n)) { box.replaceChildren(el('p', { textContent: 'JEE Main marks are a whole number from 0 to 300.' })); return null; }
  const { r, rank, use, year, one } = fromMarks(marks, n);
  box.replaceChildren(card(one ? `Percentile, ${shiftName(you.shift)}` : `Percentile, any shift in ${year}`, says(r), one ? 'An estimate, because NTA doesn\'t publish marks.' : 'Pick your shift for a closer answer.'),
    ...(rank ? [card('Rank', r.high === null ? `${num(rank[1])} or better` : span(rank), `We'll use ${num(use)}, the middle.${you.category !== 'GEN' || you.pwd ? ' This is your common rank.' : ''}`)] : [el('p', { textContent: 'The estimates stop there, so there\'s no rank for these marks.' })]),
    ...await extras('main', { year: +year, shift: one ? you.shift : '', marks: n }, 'marks', n));
  return use ? { 'main-crl': use, 'main-category': 0, 'main-pwd': 0 } : null;
}
/** Shows the rank a score would have got, and returns the rank to use, or nothing if there isn't one. */
async function guess(exam) {
  if (exam === 'main' && mode('main') === 'marks') return guessMarks();
  const box = $(`${exam}guess`), n = score(`${exam}score`), say = (text) => { box.replaceChildren(el('p', { textContent: text })); };
  if (n === null) { box.replaceChildren(); return null; }
  if (Number.isNaN(n)) { say(exam === 'main' ? 'A percentile is between 0 and 100, like 98.5.' : `Marks are a whole number from 0 to ${LIMITS[`${exam}score`]}.`); return null; }
  let marks; try { marks = await load('marks'); } catch { box.replaceChildren(offline()); return null; }
  if (exam === 'main') {
    const r = roughly(mainRank(n, marks.main[2026]));
    box.replaceChildren(card('Your rank would be about', num(r), you.category !== 'GEN' || you.pwd ? 'This is your common rank. NTA doesn\'t publish enough to work out a category rank, so add that from your scorecard.' : 'Based on how many people sat JEE Main in 2026. If you sat both sessions, use your better percentile.'), ...await extras('main', { year: 2026, percentile: n, rank: null }, 'percentile', n));
    return { 'main-crl': r, 'main-category': 0, 'main-pwd': 0 };
  }
  if (exam === 'neet') {
    const [now, last] = [2026, 2025].map((y) => neetRank(marks.neet[y], n)), about = (r, y) => (r ? num(roughly(r)) : `below ${marks.neet[y].at(-1)[1]} marks`);
    if (!now) { say(`NTA's figures for 2026 stop at ${marks.neet[2026].at(-1)[1]} marks, so we can't work out a rank.`); return null; }
    box.replaceChildren(card('In 2026, these marks got about rank', about(now, 2026), `In 2025 they got ${last ? 'about ' : ''}${about(last, 2025)}. The paper changes every year, so yours could be either side.`), ...await extras('neet', { year: 2026, marks: n }, 'marks', n));
    return roughly(now);
  }
  const at = (y, list) => advancedRank(marks.advanced[y][list], n), group = you.category === 'GEN' ? null : you.category, common = at(2026, 'CRL'), own = group && at(2026, group);
  const cards = [], lists = group ? [[group, `${group} rank`], ['CRL', 'common rank']] : [['CRL', 'rank']];
  for (const [list, name] of lists) { const [now, last] = [at(2026, list), at(2025, list)]; if (now) cards.push(card(`In 2026, these marks got ${name}`, span(now), last ? `In 2025 they got ${span(last)}.` : 'In 2025 they were too low for a rank.')); }
  if (!cards.length) { say(`Too low for a rank in 2026. The list stopped at ${marks.advanced[2026][group || 'CRL'].at(-1)[1]} marks.`); return null; }
  box.replaceChildren(...cards, ...await extras('advanced', { year: 2026, marks: n }, 'marks', n));
  return { 'advanced-crl': common ? middle(common) : 0, 'advanced-category': own ? middle(own) : 0, 'advanced-pwd': 0 };
}
for (const exam of ['main', 'advanced', 'neet']) { const box = $(`${exam}score`); box.value = you.scores[box.id] || ''; box.oninput = () => { you.scores[box.id] = box.value; $(`${exam}oops`).textContent = ''; save(); guess(exam); }; }

/* ---------- marks to percentile ---------- */
const MONTHS = { '01': 'January', '04': 'April' };
const shiftName = (key) => { const [, m, d, s] = key.split('-'); return `${+d} ${MONTHS[m]}, shift ${s}`; };
/** Percentiles get finer near the top, where a tenth is over a thousand ranks. */
const fine = (p) => p.toFixed(p >= 99 ? 2 : 1).replace(/\.0+$/, '');
const says = ({ low, high, floor }) => (low === null ? (high === null || high > floor ? `Under ${fine(high ?? 100)}` : `Under ${fine(floor)}`) : high === null ? `${fine(low)} or higher` : fine(low) === fine(high) ? fine(low) : `${fine(low)} to ${fine(high)}`);
let lastSaid = '';
/** Fills a shift menu, for one year or for both. */
function fillShifts(box, marks, year) {
  const months = (y) => [...new Set(Object.keys(marks.shifts).filter((k) => k.startsWith(y)).map((k) => k.slice(0, 7)))].map((s) => el('optgroup', { label: `${MONTHS[s.slice(5)]} ${y}` }, ...Object.keys(marks.shifts).filter((k) => k.startsWith(s)).map((k) => el('option', { value: k, textContent: shiftName(k) }))));
  const years = year ? [year] : ['2026', '2025'];
  box.replaceChildren(...years.map((y) => el('option', { value: y, textContent: year ? 'Not sure' : `Not sure, ${y}` })), ...years.flatMap(months));
  if (you.shift.length > 4 ? !marks.shifts[you.shift] : !years.includes(you.shift)) you.shift = years[0];
  box.value = you.shift;
}
function fromMarks(marks, n) {
  const year = you.shift.slice(0, 4), r = shiftPercentile(Object.keys(marks.shifts).filter((k) => k.startsWith(you.shift)).flatMap((k) => marks.shifts[k]), n), total = marks.main[year];
  const rank = r.low === null ? null : [roughly(mainRank(r.high ?? 100, total)), roughly(mainRank(r.low, total))];
  return { r, rank, year, one: you.shift.length > 4, use: rank && (r.high === null ? rank[1] : middle(rank)) };
}
let asking = 0;
async function drawPercentile() {
  const before = [...document.querySelectorAll('.turn i')].map((n) => [n.style.left, n.style.width]);
  let marks; try { marks = await load('marks'); } catch { $('percentileout').replaceChildren(offline()); return; }
  const year = $('years').querySelector(':checked').value, keys = Object.keys(marks.shifts).filter((k) => k.startsWith(year));
  if (!keys.includes(you.shift)) you.shift = year;
  fillShifts($('shift'), marks, year);
  const n = score('mainmarks'), tables = (k) => keys.filter((x) => x.startsWith(k)).flatMap((x) => marks.shifts[x]), one = you.shift.length > 4;
  const out = $('percentileout'), pick = (k) => { you.shift = you.shift === k ? year : k; save(); drawPercentile(); };
  if (n === null || Number.isNaN(n)) out.replaceChildren(...(n === null ? [] : [el('p', { className: 'nothing', textContent: 'JEE Main marks are a whole number from 0 to 300.' })]));
  else {
    const { r, rank, use } = fromMarks(marks, n);
    const box = el('div', { className: 'answer' }, el('div', {}, `${n} marks, ${one ? `${shiftName(you.shift)}, ${year}` : `any shift in ${year}`}`, el('b', { textContent: says(r) }), rank ? `percentile, or rank ${r.high === null ? `${num(rank[1])} or better` : span(rank)}` : 'percentile. The estimates stop there, so there\'s no rank.'));
    if (use) box.append(el('button', { type: 'button', className: 'main', textContent: 'See my colleges', onclick: () => { Object.assign(you.ranks, { 'main-crl': use, 'main-category': 0, 'main-pwd': 0 }); save(); drawRanks('main'); setMode('main', 'rank'); wanted = 'main'; location.hash = 'main'; } }));
    box.append(el('small', {}, `${one ? '' : 'Pick your shift for a closer answer. '}NTA doesn't publish marks, so this is an estimate. `, el('a', { href: '#about', textContent: 'How it works' })));
    const turn = ++asking, was = out.querySelector('.guesses'); out.replaceChildren(box, ...(was ? [was] : []));
    extras('main', { year: +year, shift: one ? you.shift : '', marks: n }, 'marks', n).then((more) => { if (turn !== asking) return; out.querySelector('.guesses')?.remove(); if (more.length) out.append(el('div', { className: 'guesses' }, ...more)); });
    if (says(r) !== lastSaid) { lastSaid = says(r); move(box.querySelector('b'), { opacity: [0, 1], transform: ['translateY(.35em)', 'none'] }, { duration: 360 }); }
  }
  const typed = n !== null && !Number.isNaN(n), rows = keys.map((k) => {
    const r = typed ? shiftPercentile(marks.shifts[k], n) : null, bar = el('span', { className: 'bar' });
    if (r) { const at = (p) => Math.max(0, (p - 90) * 10), a = at(r.low ?? 90), b = at(r.high ?? 100); const i = el('i'); i.style.left = `${Math.min(a, 96)}%`; i.style.width = `${Math.max(0, b - a)}%`; if (r.high > r.floor || r.high === null) bar.append(i); }
    return pressed(el('button', { type: 'button', className: 'turn', onclick: () => pick(k) }, el('span', { textContent: shiftName(k).replace('January', 'Jan').replace('April', 'Apr') }), bar, el('span', { textContent: r ? says(r) : '' })), k === you.shift);
  });
  const need = [99, 98, 97, 95, 93].map((p) => [p, marksFor(tables(you.shift), p)]).filter(([, m]) => m);
  $('shifts').replaceChildren(...(typed ? [el('div', {}, el('h2', { textContent: `${n} marks in every shift` }), ...rows)] : []),
    el('div', {}, el('h2', { textContent: `Marks you needed${one ? '' : ` in ${year}`}` }), el('table', { className: 'need' }, el('thead', {}, el('tr', {}, el('th', { scope: 'col', textContent: 'Percentile' }), el('th', { scope: 'col', textContent: one ? shiftName(you.shift) : 'Across all shifts' }))), el('tbody', {}, ...need.map(([p, m]) => el('tr', {}, el('th', { scope: 'row', textContent: p }), el('td', { textContent: `${m[0]} to ${m[1]}` })))))));
  document.querySelectorAll('.turn i').forEach((n, i) => { const [left, width] = before[i] || ['0%', '0%']; if (left !== n.style.left) move(n, { left: [left, n.style.left], width: [width, n.style.width] }, { duration: 500, delay: Math.min(i, 12) * 14 }); });
}
$('mainmarks').value = you.scores.mainmarks || '';
$('mainmarks').oninput = () => { you.scores.mainmarks = $('mainmarks').value; save(); drawPercentile(); };
$('mainmarks2').oninput = () => { you.scores.mainmarks = $('mainmarks2').value; $('mainoops').textContent = ''; save(); guess('main'); };
$('shift2').onchange = () => { you.shift = $('shift2').value; save(); guess('main'); };
$('shift').onchange = () => { you.shift = $('shift').value; save(); drawPercentile(); };
$('years').querySelector(`[value="${you.shift.slice(0, 4)}"]`).checked = true;
$('years').onchange = () => { you.shift = $('years').querySelector(':checked').value; save(); drawPercentile(); };
$('percentileform').onsubmit = (e) => e.preventDefault();

/* ---------- VIT ---------- */
async function drawVit(go = false) {
  if (!you.vit) { $('vitout').hidden = true; return; }
  $('vitout').hidden = false;
  await loadPlaces(); let data; try { data = await load('vit'); } catch { $('vitrows').replaceChildren(offline()); return; }
  const campus = $('campus').value, list = vitOptions(data, you.vit).filter((v) => !campus || v.campus === campus);
  $('vitfor').textContent = `Fees for VITEEE rank ${num(you.vit)}`;
  $('vitrows').replaceChildren(...list.map((v) => {
    const item = el('div', { className: 'item' }), name = el('button', { type: 'button', className: 'name' }, el('strong', { textContent: v.branch }), el('small', { textContent: `${v.campus}, ${v.reports} ${v.reports === 1 ? 'student' : 'students'}` })); name.setAttribute('aria-expanded', false);
    name.onclick = () => { const on = !item.querySelector('.more'); name.setAttribute('aria-expanded', on); if (!on) { item.querySelector('.more').remove(); return; }
      item.append(el('div', { className: 'more' }, el('div', { className: 'scroll' }, el('table', {}, el('tbody', {}, ...v.categories.flatMap((r, i) => (r.length ? [el('tr', {}, el('th', { scope: 'row', textContent: `Category ${i + 1}` }), el('td', { textContent: r.length > 1 ? `ranks ${num(Math.min(...r))} to ${num(Math.max(...r))}` : `rank ${num(r[0])}` }))] : []))))))); };
    item.dataset.key = `${v.campus}|${v.branch}`; item.append(el('div', { className: 'row' }, el('span', { className: 'face' }, picture('vit', v.campus)), name, el('span', { className: 'rank' }, v.proof ? `Category ${v.category}` : 'No sign yet', el('small', { textContent: v.proof ? `seen at rank ${num(v.proof)}` : `last seen at ${num(v.last)}` })))); return item;
  }));
  if (go) { arrive($('vitrows').children); $('vitfor').focus({ preventScroll: true }); $('vitfor').scrollIntoView(); }
}
$('campus').onchange = () => { if (!$('vitout').hidden) drawVit(); };
$('vitform').onsubmit = (e) => { e.preventDefault(); if (!you.vit) { $('vitoops').textContent = 'Type your rank first.'; $('vitrank').focus(); return; } $('vitoops').textContent = ''; drawVit(true); };

/* ---------- my list ---------- */
// JoSAA takes one list for both JEE exams, so they share one here too.
const LISTS = [{ name: 'JEE', list: 'list', from: ['main', 'advanced'] }, { name: 'NEET', list: 'neetlist', from: ['neet'] }, { name: 'KCET', list: 'kcetlist', from: ['kcet'] }];
function drawCount() { $('count').textContent = LISTS.reduce((n, l) => n + you[l.list].length, 0) || ''; }
async function drawList() {
  const mine = LISTS.filter((l) => you[l.list].length);
  if (!mine.length) { $('lists').replaceChildren(el('p', { className: 'nothing' }, 'Nothing saved yet. ', el('a', { href: '#main', textContent: 'Find colleges' }), ' and press Save on the ones you like. Then put them in order here and see which one you\'d have got.')); return; }
  try { await loadPlaces(); for (const l of mine) for (const id of l.from) { const b = boards[id], d = await load(b.file); b.all = b.has() ? b.find(d) : []; } } catch { $('lists').replaceChildren(offline()); return; }
  slide($('lists'), () => $('lists').replaceChildren(...mine.map(oneList)));
}
const keyed = (key, props, ...kids) => { const n = el('li', props, ...kids); n.dataset.key = key; return n; };
function oneList({ name, list: key, from }) {
  const keys = you[key], ready = from.filter((id) => boards[id].has()), all = from.flatMap((id) => boards[id].all), list = keys.map((k) => all.find((o) => o.key === k) || null), won = ready.length ? wouldGet(list) : -1, got = list[won], parts = [el('h2', { textContent: `${name} choices` })];
  if (!ready.length) parts.push(el('p', { className: 'advice' }, el('a', { href: `#${from[0]}`, textContent: `Add your ${name} rank` }), ' to see which of these you\'d have got.'));
  else {
    parts.push(el('div', { className: 'verdict' }, 'In 2026, this list would have got you', el('strong', { textContent: got ? `${got.institute}, ${got.course}` : 'No seat' }), got ? `Your choice ${won + 1} of ${list.length}` : 'Every choice closed before your rank. Add some from the Safe group.'));
    if (got && !list.some((o) => o?.band === 'safe')) parts.push(el('p', { className: 'advice', textContent: 'None of these is safe. Add a few from the Safe group to the bottom of your list.' }));
  }
  parts.push(el('p', { className: 'advice', textContent: 'Put the one you want most at the top, even if it\'s a long shot. It doesn\'t hurt the ones below.' }));
  const id = `choices-${name}`, move = async (i, by) => { [keys[i], keys[i + by]] = [keys[i + by], keys[i]]; save(); await drawList(); $(id).children[i + by].querySelector(`[data-by="${by}"]:not(:disabled), [data-by]:not(:disabled)`)?.focus(); };
  const button = (textContent, label, onclick, disabled = false) => { const b = el('button', { type: 'button', textContent, onclick, disabled }); b.setAttribute('aria-label', label); return b; };
  parts.push(el('ol', { className: 'choices', id }, ...list.map((o, i) => {
    const [title, course, extra] = keys[i].split('|'), up = button('↑', `Move ${title} up`, () => move(i, -1), i === 0), down = button('↓', `Move ${title} down`, () => move(i, 1), i === list.length - 1); up.dataset.by = -1; down.dataset.by = 1;
    return keyed(keys[i], { className: i === won ? 'won' : '' }, el('span', { className: 'n', textContent: i + 1 }), el('span', {}, el('a', { href: collegeLink(from[0] === 'main' && title.startsWith('II') && places.jee[title] && all.find((x) => x.institute === title)?.kind === 'iit' ? 'advanced' : from[0], title), textContent: title }), el('small', { textContent: name === 'KCET' ? `${course}, ${extra}` : course })), el('span', { textContent: !ready.length ? '' : o ? SHORT[o.band] || 'Very unlikely' : 'Not open to you' }),
      el('span', { className: 'moves' }, up, down, button('Remove', `Remove ${title}`, () => { keys.splice(i, 1); save(); drawCount(); drawList(); })));
  })));
  const advice = boards[from[0]].advice; if (advice) parts.push(el('p', { className: 'advice', textContent: advice }));
  const copy = el('button', { type: 'button', textContent: 'Copy list' });
  copy.onclick = async () => { try { await navigator.clipboard.writeText(keys.map((k, i) => `${i + 1}. ${k.split('|').slice(0, name === 'KCET' ? 3 : 2).join(', ')}`).join('\n')); copy.textContent = 'Copied'; } catch { copy.textContent = 'Couldn\'t copy. Try Print.'; } };
  if (keys.length > 1) parts.push(compare(name, keys, list, from));
  parts.push(el('div', { className: 'foot' }, copy, el('button', { type: 'button', textContent: 'Print', onclick: () => print() })));
  if (name === 'JEE') parts.push(after());
  return el('section', { className: 'board' }, ...parts);
}
/** Up to four choices side by side. */
const comparing = {};
function compare(name, keys, list, from) {
  const on = (comparing[name] ??= keys.slice(0, Math.min(keys.length, 3))).filter((k) => keys.includes(k)); comparing[name] = on;
  const info = (k) => places[group(from[0])][k.split('|')[0]] || {}, box = el('div', { className: 'compare' });
  const lines = [['Chance', (k, o) => (o ? SHORT[o.band] || 'Very unlikely' : 'Unknown')], ['2026 closing rank', (k, o) => (o ? num(o.best.closing[2]) : '')], ['2025', (k, o) => (o?.best.closing[1] ? num(o.best.closing[1]) : '')], ['2024', (k, o) => (o?.best.closing[0] ? num(o.best.closing[0]) : '')], [name === 'KCET' ? 'City' : 'State', (k) => info(k).place], ['NIRF rank', (k) => (info(k).nirf ? `${info(k).nirf} in ${info(k).year}` : '')], ['Founded', (k) => info(k).founded]];
  const cells = lines.map(([t, f]) => [t, on.map((k) => f(k, list[keys.indexOf(k)]) || 'Not known')]).filter(([, v]) => v.some((x) => x !== 'Not known'));
  box.append(el('h3', { textContent: 'Side by side' }), el('div', { className: 'picks' }, ...keys.map((k) => { const [a, c] = k.split('|'), input = el('input', { type: 'checkbox', checked: on.includes(k), disabled: !on.includes(k) && on.length > 3, onchange: () => { comparing[name] = input.checked ? [...on, k] : on.filter((x) => x !== k); const fresh = compare(name, keys, list, from); box.replaceWith(fresh); fresh.querySelectorAll('.picks input')[keys.indexOf(k)].focus(); } }); return el('label', {}, input, el('span', { textContent: `${a}, ${c}` })); })), el('small', { textContent: 'Pick up to four.' }));
  if (on.length) box.append(el('div', { className: 'scroll', tabIndex: 0 }, el('table', {}, el('thead', {}, el('tr', {}, el('td'), ...on.map((k) => { const [a, c] = k.split('|'); return el('th', { scope: 'col' }, picture(from[0], a), el('b', { textContent: a }), el('span', { textContent: c })); }))), el('tbody', {}, ...cells.map(([t, v]) => el('tr', {}, el('th', { scope: 'row', textContent: t }), ...v.map((x) => el('td', { textContent: x }))))))));
  return box;
}
function after() {
  const term = (t, d) => el('div', {}, el('dt', { textContent: t }), el('dd', { textContent: d }));
  return el('details', { className: 'after' }, el('summary', { textContent: 'What to do when JoSAA offers you a seat' }), el('dl', {},
    term('Freeze', 'You\'re happy with it. You keep this seat and leave the later rounds.'),
    term('Float', 'You accept it, but you\'ll move to anything higher on your list, at any institute, if it opens up.'),
    term('Slide', 'You accept it, but you\'ll only move to a higher choice at the same institute.')),
  el('p', {}, 'If you float or slide and a better choice comes through, it replaces your old seat for good. This is from the ', el('a', { href: 'https://josaa.nic.in/document/business-rule-3/', textContent: '2026 rules' }), ', so check the new ones for your year.'));
}

/* ---------- front page ---------- */
const EXAMS = {
  main: { name: 'JEE Main', from: 1000, to: 80000, start: 15000, get: () => you.ranks['main-crl'], set: (r) => { you.ranks['main-crl'] = r; drawRanks('main'); }, marks: 'main' },
  advanced: { name: 'JEE Advanced', from: 50, to: 25000, start: 4000, get: () => you.ranks['advanced-crl'], set: (r) => { you.ranks['advanced-crl'] = r; drawRanks('advanced'); }, marks: 'advanced' },
  neet: { name: 'NEET', from: 40, to: 40000, start: 5000, get: () => you.neet, set: (r) => { you.neet = r; $('neetrank').value = num(r); }, marks: 'neet' },
  kcet: { name: 'KCET', from: 1500, to: 140000, start: 15000, get: () => you.kcet, set: (r) => { you.kcet = r; $('kcetrank').value = num(r); } },
  vit: { name: 'VITEEE', from: 4000, to: 110000, start: 30000, get: () => you.vit, set: (r) => { you.vit = r; $('vitrank').value = num(r); } },
};
let exam = EXAMS[you.exam] ? you.exam : 'main', spots = [], rankNow = 0, typing = false;
const toSlide = (r, { from, to } = EXAMS[exam]) => Math.max(0, Math.min(1000, Math.log(r / from) / Math.log(to / from) * 1000));
const toRank = (v, { from, to } = EXAMS[exam]) => { const r = from * (to / from) ** (v / 1000), step = 10 ** Math.max(0, Math.floor(Math.log10(r)) - 1); return Math.round(r / step) * step; };
$('pick').append(...Object.entries(EXAMS).map(([id, e]) => el('label', {}, el('input', { type: 'radio', name: 'exam', value: id, checked: id === exam, onchange: () => { exam = id; you.exam = id; save(); stage(); } }), el('span', { textContent: e.name }))));
/** Moves the line. The thumb is 48px wide, so its middle stops 24px short of each end. */
let room = 0;
/** Puts a name on the side of its dot that's away from the line, unless it would run off the edge. */
function placeName(node, on, slide) {
  const text = node.lastChild, x = room * node.at / 100, at = room * slide / 1000, wide = node.wide + 16, fitsRight = x + wide < room + 18, fitsLeft = x - wide > -18;
  const left = !fitsLeft && !fitsRight ? x > room / 2 : on ? !fitsRight : fitsLeft;
  text.style.maxWidth = `${(left ? x : room - x) + 2}px`;
  text.style.left = left ? 'auto' : `${x + 16}px`; text.style.right = left ? `${room - x + 16}px` : 'auto';
  text.classList.toggle('over', left ? at < x && at > x - wide : at > x && at < x + wide);
}
function measure() { room = $('climb').clientWidth; for (const [node, , shot] of spots) if (!shot) { node.lastChild.style.maxWidth = ''; node.lastChild.className = ''; node.wide = node.lastChild.offsetWidth; node.firstChild.style.left = `${node.at}%`; } }
const refit = () => { if (!$('home').hidden && spots.length) { measure(); line(+$('drag').value, rankNow); } };
addEventListener('resize', refit); document.fonts?.ready.then(refit);
function line(slide, rank = toRank(slide)) {
  rankNow = rank; $('drag').value = slide; $('stage').style.setProperty('--at', `calc(24px + (100% - 48px) * ${slide / 1000} - 2px)`);
  if (!typing) $('startrank').value = num(rank);
  let open = 0, all = 0; for (const [node, closing, shot] of spots) { const on = closing >= rank; if (node.classList.contains('open') !== on) { node.classList.toggle('open', on); if (on && !shot) move(node.firstChild, { scale: [1, 2.1, 1.35] }, { duration: 380 }); } if (!shot) { open += on; all++; if (room) placeName(node, on, slide); } }
  $('drag').setAttribute('aria-valuetext', `Rank ${num(rank)}, ${open} of ${all} shown are open`); $('openfor').textContent = `${open} of these ${all} were open at rank ${num(rank)}`;
}
const slim = matchMedia('(max-width: 760px)'), BRIEF = { 'Computer Science': 'CSE', Mechanical: 'Mech', Electronics: 'ECE', 'AI and ML': 'AI' };
slim.onchange = () => stage();
async function stage(sweep = false) {
  const e = EXAMS[exam]; $('startgo').textContent = exam === 'vit' ? 'See all VIT branches' : `See all ${e.name} colleges`; $('startmarks').hidden = !e.marks; $('startpick').hidden = exam === 'vit';
  let data; try { data = await load('start'); } catch { data = {}; }
  spots = (data[exam] || []).map(([name, course, closing]) => { const x = toSlide(closing, e) / 10, node = el('div', { className: 'spot' }, el('i'), el('span', {}, el('b', { textContent: name }), ` ${slim.matches ? BRIEF[course] || course : course}`)); node.at = x; return [node, closing]; });
  $('climb').replaceChildren(...spots.map(([node]) => node)); measure();
  await loadPlaces();
  const shots = (data[exam] || []).map(([name, course, closing, full]) => { const a = exam === 'vit' ? el('a', { className: 'college', href: '#vit' }) : el('a', { className: 'college', href: collegeLink(exam, full) }); a.append(picture(exam, full), el('b', { textContent: name }), el('span', { textContent: course }), el('span', { textContent: `Closed at ${num(closing)}` })); return [a, closing]; });
  $('shots').replaceChildren(...shots.map(([a]) => a)); arrive($('shots').children); spots.push(...shots.map(([a, c]) => [a, c, true]));
  const rank = e.get() || e.start, end = toSlide(rank, e);
  if (sweep !== true || matchMedia('(prefers-reduced-motion: reduce)').matches) { line(end, rank); return; }
  let first, stopped = false; const stop = () => { stopped = true; }; for (const t of ['pointerdown', 'keydown']) $('home').addEventListener(t, stop, { once: true, capture: true });
  const step = (now) => { first ??= now; if (stopped) { return; } const t = Math.min(1, (now - first) / 1100), ease = 1 - (1 - t) ** 3; if (t < 1) { line(1000 + (end - 1000) * ease); requestAnimationFrame(step); } else line(end, rank); };
  requestAnimationFrame(step);
}
$('drag').oninput = () => line(+$('drag').value);
$('startrank').oninput = () => { const r = digits($('startrank').value); typing = true; if (r) line(toSlide(r), r); };
$('startrank').onfocus = () => $('startrank').select();
$('startrank').onblur = () => { typing = false; $('startrank').value = num(rankNow); };
let wanted = ''; // an exam whose results should open as soon as its page does
$('start').onsubmit = (e) => { e.preventDefault(); EXAMS[exam].set(rankNow); save(); setMode(exam, 'rank'); wanted = exam; location.hash = exam; };
$('startpick').onclick = async () => { const board = boards[exam]; EXAMS[exam].set(rankNow); save(); setMode(exam, 'rank'); await results(board); openDrawer(board, () => { wanted = board.id; location.hash = board.id; }); };
$('startmarks').onclick = () => { const to = EXAMS[exam].marks; setMode(to, 'marks'); location.hash = to; };

/* ---------- browsing colleges ---------- */
const browse = { exam: 'main', filters: { ...NO_FILTERS }, sort: 'nirf', limit: 24, placeholder: 'Search college or place' };
$('browseexam').append(...['main', 'advanced', 'neet', 'kcet'].map((id) => { const b = el('button', { type: 'button', textContent: { main: 'NITs, IIITs and others', advanced: 'IITs' }[id] || boards[id].name, onclick: () => { browse.exam = id; browse.limit = 24; browse.filters = { ...NO_FILTERS, words: browse.filters.words }; drawBrowse(); } }); b.dataset.v = id; return b; }));
async function drawBrowse(fresh = false) {
  const { exam } = browse; browse.id = 'browse'; browse.kinds = boards[exam].kinds;
  let data; try { [data] = await Promise.all([load(boards[exam].file), loadPlaces()]); } catch { $('browserows').replaceChildren(offline()); return; }
  if (exam !== browse.exam) return;
  for (const b of $('browseexam').children) pressed(b, b.dataset.v === exam);
  toolbar(browse, $('browsetools'), () => { browse.limit = Math.max(24, browse.limit); drawBrowse(); }, ['nirf', 'hard', 'safe', 'name']);
  const found = narrow(catalog(exam, data), browse.filters, about(exam)), by = new Map(); for (const o of found) { if (!by.has(o.institute)) by.set(o.institute, []); by.get(o.institute).push(o); }
  // A college is as hard as its hardest course.
  const list = order([...by].map(([institute, all]) => ({ institute, all, closing: all.map((o) => o.closing).filter(Boolean).sort((a, b) => a[2] - b[2])[0] || [0, 0, 1e9] })), browse.sort, about(exam));
  $('browsecount').textContent = `${num(list.length)} ${list.length === 1 ? 'college' : 'colleges'}, ${num(found.length)} ${found.length === 1 ? 'course' : 'courses'}`;
  const change = () => $('browserows').replaceChildren(...(list.length ? list.slice(0, browse.limit).map((c) => collegeCard(exam, c.institute, [about(exam)(c.institute).place, `${c.all.length} ${c.all.length === 1 ? 'course' : 'courses'}`])) : [el('p', { className: 'nothing', textContent: 'No college matches. Try fewer filters.' })]), ...(list.length > browse.limit ? [el('button', { type: 'button', className: 'all', textContent: `Show more (${num(list.length - browse.limit)} left)`, onclick: () => { browse.limit += 48; drawBrowse(); } })] : []));
  if (fresh) { change(); arrive($('browserows').children); } else slide($('browserows'), change);
}

/* ---------- one college ---------- */
async function drawCollege(exam, name) {
  const box = $('college'), board = boards[exam];
  if (!board) { location.hash = 'colleges'; return; }
  let data, rounds; try { [data] = await Promise.all([load(board.file), loadPlaces()]); } catch { box.replaceChildren(el('h1', { textContent: name }), offline()); return; }
  if (board.has() && !board.all.length) board.all = board.find(data);
  const info = about(exam)(name), kind = catalog(exam, data).find((o) => o.institute === name)?.kind;
  if (!kind) { box.replaceChildren(el('h1', { textContent: 'We don\'t have that college' }), el('p', {}, el('a', { href: '#colleges', textContent: 'Browse every college' }))); return; }
  const h1 = el('h1', { tabIndex: -1, textContent: name }), out = (href, textContent) => el('a', { className: 'second', href, textContent, target: '_blank', rel: 'noopener' });
  const fact = (k, v) => (v ? el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: v })) : null);
  const mine = group(exam) === 'jee' ? you.category : exam === 'neet' ? you.neetcategory : you.kcetcategory, choice = $(`${exam}category`).cloneNode(true); choice.id = 'collegecategory'; choice.value = mine; choice.setAttribute('aria-label', 'Category');
  const find = el('input', { type: 'search', placeholder: 'Find a course' }); find.setAttribute('aria-label', 'Find a course here');
  const rows = el('div', { className: 'seats' }), opened = new Set();
  const paint = () => {
    const code = choice.value, g = exam === 'neet' ? (code === 'GEN' ? 'Open' : code.replace('-NCL', '')) : exam === 'kcet' ? `${code}G` : code === 'GEN' ? 'OPEN' : code;
    const list = seatsAt(exam, data, name, g, you.female).filter((x) => x.course.toLowerCase().includes(find.value.trim().toLowerCase()));
    rows.replaceChildren(...(list.length ? list.map((x) => seat(x, code === mine)) : [el('p', { className: 'nothing', textContent: 'No seats here for that category or course.' })]));
  };
  function seat(x, own) {
    const o = own && board.all.find((k) => k.key === x.key), band = o && label(o), id = `${x.key}|${x.quota}|${x.female}`, item = el('div', { className: 'item' }), open = el('button', { type: 'button', className: 'name' }, el('strong', { textContent: x.course }), el('small', { textContent: [x.degree, { HS: 'home state seats', OS: 'other state seats', GO: 'Goa seats', JK: 'Jammu and Kashmir seats', LA: 'Ladakh seats' }[x.quota], x.female ? 'women only' : ''].filter(Boolean).join(', ') }));
    const toggle = async (first) => {
      const on = opened.has(id), was = item.querySelector('.more'); open.setAttribute('aria-expanded', on); if (!on) { if (was) fold(was); return; }
      const more = el('div', { className: 'more' }); item.append(more);
      if (x.at !== undefined) { rounds ??= await load('rounds').catch(() => null); const r = rounds?.[x.at]; if (r) more.append(el('figure', {}, trend([['R1', x.first], ['R2', r[1]], ['R3', r[2]], ['R4', r[3]], ['Final', x.closing[2]]], 0) || '', el('figcaption', { textContent: `How the closing rank moved through 2026's rounds.${r[0] ? ` The best rank to take one of these seats was ${num(r[0])}.` : ''}` }))); }
      const chart = trend(key3(x.closing), 0); if (chart) more.append(el('figure', {}, chart, el('figcaption', { textContent: 'The final closing rank each year.' })));
      if (!more.childElementCount) more.append(el('p', { textContent: 'This is new, so there are no earlier years to show.' }));
      if (!first) unfold(more);
    };
    open.onclick = () => { if (!opened.delete(id)) opened.add(id); toggle(); };
    const cell = (y, v) => el('span', { className: 'year' }, el('small', { textContent: y }), v ? num(v) : 'none');
    item.append(el('div', { className: 'row' }, open, cell('2024', x.closing[0]), cell('2025', x.closing[1]), cell('2026', x.closing[2]), el('span', { className: `tag ${band ? o.band : ''}`, textContent: band ? SHORT[o.band] : o ? 'Very unlikely' : '' }), saveButton(x.key, board, x.course))); toggle(true); return item;
  }
  choice.onchange = paint; find.oninput = paint; paint();
  const map = info.at ? `https://www.openstreetmap.org/?mlat=${info.at[0]}&mlon=${info.at[1]}#map=14/${info.at[0]}/${info.at[1]}` : '', offered = catalog(exam, data).filter((o) => o.institute === name);
  box.replaceChildren(el('div', { className: `banner${info.photo ? '' : ' plain'}` }, picture(exam, name, true), el('div', {}, h1, el('p', { textContent: [board.kinds[kind] ? { nit: 'NIT', iiit: 'IIIT' }[exam === 'main' && kind] || '' : exam === 'advanced' ? 'IIT' : '', info.place].filter(Boolean).join(', ') }))),
    info.photo ? el('p', { className: 'credit' }, 'Photo by ', info.by, ', ', el('a', { href: info.page, textContent: info.license, target: '_blank', rel: 'noopener' })) : '',
    el('dl', { className: 'facts' }, fact('NIRF rank', info.nirf ? `${info.nirf} in ${info.year}` : ''), fact('Founded', info.founded), fact(exam === 'kcet' ? 'City' : 'State', info.place), fact('Courses here', num(offered.length)), fact('Type', exam === 'neet' || exam === 'kcet' ? board.kinds[kind] : '')),
    el('div', { className: 'links' }, info.site ? out(info.site, 'Official website') : '', map ? out(map, 'Map') : '', info.article ? out(`https://en.wikipedia.org/wiki/${encodeURIComponent(info.article.replace(/ /g, '_'))}`, 'Wikipedia') : ''),
    el('h2', { textContent: 'Courses and closing ranks' }), board.has() ? el('p', { className: 'note', textContent: `Chances are for your ${board.name} ${board.rank()}.` }) : el('p', { className: 'note' }, el('a', { href: `#${exam}`, textContent: `Add your ${board.name} rank` }), ' to see your chance at each one.'),
    el('div', { className: 'tools' }, find, choice), rows);
  document.title = `${name} | Collego`; arrive(rows.children);
}

/* ---------- adding your own result ---------- */
async function openAdder(fill = {}, back = false) {
  const box = $('adder'); let marks; try { marks = await load('marks'); } catch { toast('The form didn\'t load. Check your connection.'); return; }
  const e = { exam: 'main', year: 2026, shift: '', marks: '', percentile: '', rank: '', ...fill }; for (const k of ['marks', 'percentile', 'rank', 'shift']) e[k] ??= '';
  let token = '', again = () => {}, busy = false;
  const oops = el('p', { className: 'oops' }); oops.setAttribute('role', 'alert');
  const go = el('button', { type: 'submit', className: 'main' }), form = el('form', { className: 'body', autocomplete: 'off', noValidate: true }), foot = el('footer', {}, go), person = el('div', { className: 'human' }); go.setAttribute('form', 'addform'); form.id = 'addform';
  const shut = () => { const a = move(box, { transform: ['none', innerWidth > 760 ? 'translateX(100%)' : 'translateY(100%)'] }, { duration: 220, easing: 'ease-in', fill: 'forwards' }), end = () => { box.close(); a?.cancel(); }; if (a) a.onfinish = end; else end(); };
  const field = (key, text, hint, props) => { const input = el('input', { className: 'big', value: e[key], inputMode: 'numeric', ...props, oninput: () => { e[key] = input.value; oops.textContent = ''; input.removeAttribute('aria-invalid'); } }); input.dataset.k = key; return el('label', {}, `${text} `, input, hint ? el('small', { textContent: hint }) : null); };
  const options3 = (key, list) => el('fieldset', { className: 'modes' }, el('legend', { textContent: key === 'exam' ? 'Exam' : 'Year' }), ...list.map(([v, t]) => el('label', {}, el('input', { type: 'radio', name: `add${key}`, value: v, checked: String(e[key]) === String(v), onchange: () => { e[key] = key === 'year' ? +v : v; e.shift = ''; paint(); form.querySelector(`[name=add${key}]:checked`).focus(); } }), el('span', { textContent: t }))));
  const values = () => { const n = (v) => (String(v).replace(/[,\s]/g, '') === '' ? null : Number(String(v).replace(/[,\s]/g, ''))); return { exam: e.exam, year: e.year, shift: e.exam === 'main' ? e.shift : '', marks: n(e.marks), percentile: e.exam === 'main' ? n(e.percentile) : null, rank: n(e.rank) }; };
  const wrong = (r) => { oops.textContent = r.message; const at = r.field && form.querySelector(`[data-k=${r.field}]`); if (at) { at.setAttribute('aria-invalid', 'true'); at.focus(); move(at, { transform: ['none', 'translateX(-7px)', 'translateX(6px)', 'translateX(-3px)', 'none'] }, { duration: 300 }); } };
  function ready() { const inn = community.who(); go.textContent = busy ? 'Adding' : inn ? 'Add my result' : 'Continue with Google'; go.disabled = busy || (inn && !token); }
  async function drawMine() {
    const list = await community.mine(), old = form.querySelector('.mine'); if (!list.length) { old?.remove(); return; }
    const fresh = el('section', { className: 'mine' }, el('h3', { textContent: 'Already added' }), ...list.map((r) => el('div', { className: 'one' }, el('span', {}, el('b', { textContent: `${community.EXAMS[r.exam].name} ${r.year}` }), el('small', { textContent: [`${r.marks} marks`, r.percentile !== null ? `${+r.percentile} percentile` : '', r.rank ? `rank ${num(r.rank)}` : '', r.status === 'ok' ? '' : 'waiting for a check'].filter(Boolean).join(', ') })), el('button', { type: 'button', className: 'link', textContent: 'Remove', ariaLabel: `Remove ${community.EXAMS[r.exam].name} ${r.year}`, onclick: async (ev) => { ev.target.disabled = true; if (await community.remove(r.id)) { toast('Removed'); drawMine(); } else { ev.target.disabled = false; oops.textContent = 'That didn\'t work. Try again in a minute.'; } } }))));
    if (old) old.replaceWith(fresh); else form.append(fresh);
  }
  function paint() {
    const main = e.exam === 'main', x = community.EXAMS[e.exam], years = Object.keys(main ? marks.main : marks[e.exam]).sort().reverse(), who = community.who(); if (!years.includes(String(e.year))) e.year = +years[0];
    const shift = el('select', { onchange: () => { e.shift = shift.value; oops.textContent = ''; } }, el('option', { value: '', textContent: 'Choose your shift' }), ...Object.entries(MONTHS).map(([m, t]) => el('optgroup', { label: t }, ...Object.keys(marks.shifts).filter((k) => k.startsWith(`${e.year}-${m}`)).map((k) => el('option', { value: k, textContent: shiftName(k) }))))); shift.dataset.k = 'shift'; shift.value = e.shift;
    form.replaceChildren(...(community.preview ? [el('p', { className: 'banner2', textContent: 'Preview. Sign-in isn\'t connected yet, so this only saves in your browser.' })] : []),
      options3('exam', Object.entries(community.EXAMS).map(([k, v]) => [k, v.name])), options3('year', years.map((y) => [y, y])),
      el('div', { className: 'fields' }, ...(main ? [el('label', {}, 'Your shift ', shift)] : []), field('marks', 'Marks', '', { maxLength: 3, placeholder: `out of ${x.most}` }), ...(main ? [field('percentile', 'Percentile', 'From the scorecard for this session.', { inputMode: 'decimal', maxLength: 11, placeholder: 'like 98.5123456' })] : []),
        field('rank', main ? 'Rank, if you have it' : e.exam === 'neet' ? 'All India rank' : 'Common rank', main ? 'Your common rank. Leave it empty if your other session went better.' : '', { maxLength: 9 })),
      oops, person, el('p', { className: 'fineprint' }, 'We keep your result and Google email, which nobody else can see. Other students only see figures from at least 5 people. ', el('a', { href: '#about', textContent: 'How this works', onclick: () => box.close() })),
      ...(who ? [el('p', { className: 'account' }, `Signed in as ${who}. `, el('button', { type: 'button', className: 'link', textContent: 'Sign out', onclick: async () => { await community.signOut(); token = ''; paint(); } }), el('button', { type: 'button', className: 'link', textContent: 'Delete everything about me', onclick: async (ev) => { if (ev.target.dataset.sure) { if (await community.forget()) { toast('Deleted'); token = ''; paint(); } else oops.textContent = 'That didn\'t work. Try again in a minute.'; } else { ev.target.dataset.sure = 1; ev.target.textContent = 'Press again to delete'; } } }))] : []));
    oops.textContent = ''; token = ''; ready(); if (who) { drawMine(); community.human(person, (t) => { token = t; ready(); }).then((f) => { again = f; }, () => { oops.textContent = 'The person check didn\'t load. An ad blocker may be stopping it.'; }); }
  }
  form.onsubmit = async (ev) => {
    ev.preventDefault(); if (busy) return; oops.textContent = '';
    const entry = values(), first = community.check(entry, marks); if (!first.ok) { wrong(first); return; }
    if (!community.who()) { community.saveDraft({ ...e, back: location.hash }); if (await community.signIn()) paint(); return; }
    if (!token) return; busy = true; ready();
    const r = await community.add(entry, token, marks); busy = false; again(); ready();
    if (r.saved) { community.saveDraft(null); drawMine(); toast(first.hold.length || r.status === 'held' ? 'Added. It needs a quick check first.' : 'Added. Thank you.'); move(go, { scale: [1, .95, 1.04, 1] }, { duration: 320 }); for (const k of ['marks', 'percentile', 'rank']) e[k] = ''; paint(); } else { wrong(r); if (r.status === 401) { await community.signOut(); paint(); oops.textContent = r.message; } }
  };
  box.oncancel = (ev) => { ev.preventDefault(); shut(); }; box.onclick = (ev) => { if (ev.target === box) shut(); };
  box.replaceChildren(el('header', {}, el('h2', { id: 'addertitle', textContent: 'Add my result' }), el('button', { type: 'button', className: 'shut', textContent: 'Close', onclick: shut })), form, foot);
  paint(); if (!box.open) { box.showModal(); if (!back) move(box, { transform: [innerWidth > 760 ? 'translateX(100%)' : 'translateY(100%)', 'none'] }, { duration: 380 }); }
}

/* ---------- moving between pages ---------- */
const HOME = document.title, TITLES = { main: 'JEE Main', advanced: 'JEE Advanced', neet: 'NEET', kcet: 'KCET', vit: 'VITEEE', percentile: 'Marks to percentile', colleges: 'Colleges', college: 'College', list: 'My list', about: 'About the numbers' };
let going = '';
async function show(moved = true) {
  const [asked, exam1, ...rest] = location.hash.slice(1).split('/'), page = TITLES[asked] ? asked : 'home', changedPage = moved && (document.body.dataset.page !== page || page === 'college'), go = wanted === page; wanted = ''; going = location.hash;
  let name = ''; try { name = decodeURIComponent(rest.join('/')); } catch { /* a broken link shows the "don't have that college" page */ }
  if (page === 'college') await drawCollege(exam1, name);
  if (going !== location.hash) return;
  const swap = () => {
    document.body.dataset.page = page; if (page !== 'college') document.title = TITLES[page] ? `${TITLES[page]} | Collego` : HOME;
    for (const v of ['home', ...Object.keys(TITLES)]) $(v).hidden = v !== page;
    $('switch').hidden = !EXAMS[page];
    document.querySelectorAll('.top nav a, .switch a').forEach((a) => { if (a.hash === `#${page}` || (page === 'college' && a.hash === '#colleges')) { a.setAttribute('aria-current', 'page'); if (a.closest('.switch')) a.parentNode.scrollLeft = a.offsetLeft - 60; } else a.removeAttribute('aria-current'); });
    if (changedPage) { scrollTo({ top: 0, behavior: 'instant' }); $(page).querySelector('h1').focus({ preventScroll: true }); }
    $('mainmarks').value = $('mainmarks2').value = you.scores.mainmarks || ''; if (page === 'main' && mode('main') === 'marks') guess('main');
    if (page === 'percentile') { $('years').querySelector(`[value="${you.shift.slice(0, 4)}"]`).checked = true; drawPercentile(); } else if (page === 'list') drawList();
  };
  if (changedPage && document.startViewTransition && !still.matches && !go) await document.startViewTransition(swap).updateCallbackDone; else swap();
  if (page === 'home') stage(!moved); else if (page === 'colleges') drawBrowse(true); else if (page === 'vit') { if (go) drawVit(true); } else if (boards[page] && (go || boards[page].shown)) results(boards[page], go);
}
document.querySelector('.skip').onclick = (e) => { e.preventDefault(); $('page').tabIndex = -1; $('page').focus(); };
$('added').hidden = !community.on;
onhashchange = () => show(); drawCount();
community.finishSignIn().then((d) => { show(false); if (d === 'failed') toast('Google sign-in didn\'t finish. Try again.'); else if (d) openAdder(d, true); });
