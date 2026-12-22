import { CHANCES, kcetOptions, neetOptions, options, vitOptions, wouldGet } from './engine.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter((k) => k !== null && k !== undefined)); return n; };
const num = (n) => n.toLocaleString('en-IN');
const place = (node, left, width) => { node.style.left = `${left}%`; if (width !== undefined) node.style.width = `${width}%`; return node; };
const KINDS = { josaa: { iit: 'IITs and IISc', nit: 'NITs', iiit: 'IIITs', other: 'Others' }, neet: { iit: 'AIIMS and central', nit: 'Government', other: 'Private (deemed)' }, kcet: { nit: 'Government', iiit: 'Private colleges', other: 'Private universities' } };
const FIELDS = { '': 'Any', computing: 'Computing and AI', electronics: 'Electronics', electrical: 'Electrical', mechanical: 'Mechanical and aerospace', civil: 'Civil, mining and earth', chemical: 'Chemical, materials and bio', science: 'Science and economics', other: 'Design and other' };
const STATES = 'Andaman and Nicobar Islands,Andhra Pradesh,Arunachal Pradesh,Assam,Bihar,Chandigarh,Chhattisgarh,Dadra and Nagar Haveli,Daman and Diu,Delhi,Goa,Gujarat,Haryana,Himachal Pradesh,Jammu and Kashmir,Jharkhand,Karnataka,Kerala,Ladakh,Lakshadweep,Madhya Pradesh,Maharashtra,Manipur,Meghalaya,Mizoram,Nagaland,Odisha,Puducherry,Punjab,Rajasthan,Sikkim,Tamil Nadu,Telangana,Tripura,Uttar Pradesh,Uttarakhand,West Bengal'.split(',');
const NEET_NOTES = { reach: 'Close to your rank in 2026. If cutoffs drop again, most of these will shut you out.', close: 'If cutoffs drop again, about half of these will shut you out.', good: 'Most of these should stay open to you, even if cutoffs drop again.', safe: 'Nearly all of these should stay open to you, even if cutoffs drop again. The most competitive come first.' };
const KCET_NOTES = { reach: 'A long shot. In our tests, 8 to 52 in 100 of these stayed open, depending on the year.', close: 'In our tests, 25 to 79 in 100 of these stayed open, depending on the year.', good: 'In our tests, 60 to 94 in 100 of these stayed open, depending on the year.', safe: 'In our tests, 95 to 99 in 100 of these stayed open. The most competitive come first.' };
const NOTES = { reach: 'Seats like these stayed open to a rank like yours 8 to 30 times in 100.', close: '30 to 60 times in 100.', good: '60 to 90 times in 100.', safe: 'At least 90 times in 100. The most competitive come first.' };
const EXAMPLE = { main: 25000, advanced: 9000, vit: 8000, neet: 20000, kcet: 15000 };

/* ---------- what you've told us, kept on this device ---------- */
const KEY = 'collego';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private browsing: nothing is kept */ }
const you = { ranks: {}, category: 'GEN', state: '', female: false, pwd: false, vit: 0, neet: 0, neetcategory: 'GEN', neetpwd: false, kcet: 0, kcetcategory: 'GM', kcetrural: false, kcetkannada: false, list: [], neetlist: [], kcetlist: [], ...saved };
you.list = you.list.filter((k) => k.includes('|')); // lists saved by the first version used numbers
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(you)); } catch { /* nothing to do */ } };
const open = new Set();
const boards = {
  josaa: { all: [], hidden: new Set(), expanded: new Set(), prefix: '', list: 'list', notes: NOTES, exam: 'JEE', from: 'JoSAA', percent: true,
    table: 'Closing rank in the last round of each year. The last rank to get a seat is the closing rank, so you want it to be higher than yours.' },
  neet: { all: [], hidden: new Set(), expanded: new Set(), prefix: 'neet', list: 'neetlist', notes: NEET_NOTES, exam: 'NEET', from: 'MCC\'s all India rounds',
    table: 'The latest rank to get a seat in rounds 1 to 3 of each year. You want it to be higher than yours. "None" can also mean we couldn\'t match a renamed college.',
    advice: 'Private (deemed) seats usually cost far more than government ones. Check the fees, and MCC\'s rules on leaving a seat, before you choose.' },
  kcet: { all: [], hidden: new Set(), expanded: new Set(), prefix: 'kcet', list: 'kcetlist', notes: KCET_NOTES, exam: 'KCET', from: 'KEA\'s rounds',
    table: 'The highest cutoff in rounds 1 to 3 of each year. You want it to be higher than yours. "None" can also mean the course or category was new, or had another name.',
    advice: 'Fees differ a lot between government colleges, private colleges and private universities. Check them, and KEA\'s rules on leaving a seat, before you choose.' },
};
let data, vit, medical, karnataka, campus = '';

/* ---------- the form ---------- */
const digits = (s) => +s.replace(/\D/g, '').slice(0, 7) || 0;
function rankInput(id, text, sample) {
  const box = el('input', { inputMode: 'numeric', placeholder: num(sample), value: you.ranks[id] ? num(you.ranks[id]) : '', maxLength: 9 });
  box.oninput = () => { you.ranks[id] = digits(box.value); change(); };
  box.onblur = () => { box.value = you.ranks[id] ? num(you.ranks[id]) : ''; };
  return el('label', {}, text, box);
}
function drawForm() {
  const c = you.category, boxes = [];
  for (const [exam, name, a, b, d] of [['main', 'JEE Main', EXAMPLE.main, 7000, 400], ['advanced', 'JEE Advanced', EXAMPLE.advanced, 2500, 150]]) {
    boxes.push(rankInput(`${exam}-crl`, c === 'GEN' && !you.pwd ? `${name} rank` : `${name} common rank`, a));
    if (c !== 'GEN') boxes.push(rankInput(`${exam}-category`, `${name} ${c} rank`, b));
    if (you.pwd) boxes.push(rankInput(`${exam}-pwd`, `${name} ${c === 'GEN' ? '' : `${c} `}PwD rank`, d));
  }
  $('ranks').replaceChildren(...boxes);
}
for (const id of ['category', 'state', 'female', 'pwd']) {
  if (id === 'state') $('state').append(...STATES.map((s) => el('option', { textContent: s })));
  const box = $(id), kind = box.type === 'checkbox' ? 'checked' : 'value';
  box[kind] = you[id];
  box.onchange = () => { you[id] = box[kind]; if (id === 'category' || id === 'pwd') drawForm(); change(); };
}
$('form').onsubmit = (e) => e.preventDefault();
$('field').append(...Object.entries(FIELDS).map(([value, textContent]) => el('option', { value, textContent })));
for (const b of Object.values(boards)) $(`${b.prefix}field`).onchange = $(`${b.prefix}find`).oninput = () => drawResults(b);
$('neetform').onsubmit = (e) => e.preventDefault();
$('neetrank').value = you.neet ? num(you.neet) : '';
$('neetrank').oninput = () => { you.neet = digits($('neetrank').value); changeNeet(); };
$('neetrank').onblur = () => { $('neetrank').value = you.neet ? num(you.neet) : ''; };
$('neetcategory').value = you.neetcategory; $('neetcategory').onchange = () => { you.neetcategory = $('neetcategory').value; changeNeet(); };
$('neetpwd').checked = you.neetpwd; $('neetpwd').onchange = () => { you.neetpwd = $('neetpwd').checked; changeNeet(); };
$('vitrank').value = you.vit ? num(you.vit) : '';
$('vitrank').oninput = () => { you.vit = digits($('vitrank').value); save(); drawVit(); };
$('vitrank').onblur = () => { $('vitrank').value = you.vit ? num(you.vit) : ''; };

$('kcetform').onsubmit = (e) => e.preventDefault();
$('kcetrank').value = you.kcet ? num(you.kcet) : '';
$('kcetrank').oninput = () => { you.kcet = digits($('kcetrank').value); changeKcet(); };
$('kcetrank').onblur = () => { $('kcetrank').value = you.kcet ? num(you.kcet) : ''; };
for (const id of ['category', 'rural', 'kannada']) {
  const box = $(`kcet${id}`), prop = box.type === 'checkbox' ? 'checked' : 'value';
  box[prop] = you[`kcet${id}`]; box.onchange = () => { you[`kcet${id}`] = box[prop]; changeKcet(); };
}

const typed = () => Object.values(you.ranks).some(Boolean);
function profile() {
  if (!typed()) return { main: { crl: EXAMPLE.main }, advanced: { crl: EXAMPLE.advanced }, category: 'GEN', pwd: false, female: you.female, state: you.state };
  const r = (exam) => ({ crl: you.ranks[`${exam}-crl`] || 0, category: you.category === 'GEN' ? 0 : you.ranks[`${exam}-category`] || 0, pwd: you.pwd ? you.ranks[`${exam}-pwd`] || 0 : 0 });
  return { main: r('main'), advanced: r('advanced'), category: you.category, pwd: you.pwd, female: you.female, state: you.state };
}
let timer;
function change() { save(); clearTimeout(timer); timer = setTimeout(work, 120); }
function work() { boards.josaa.all = options(data, profile()); drawResults(boards.josaa); drawCount(); }
let neetTimer;
function changeNeet() { save(); clearTimeout(neetTimer); neetTimer = setTimeout(workNeet, 120); }
function workNeet() { boards.neet.all = neetOptions(medical, you.neet ? { rank: you.neet, category: you.neetcategory, pwd: you.neetpwd } : { rank: EXAMPLE.neet, category: 'GEN', pwd: false }); drawResults(boards.neet); drawCount(); }
let kcetTimer;
function changeKcet() { save(); clearTimeout(kcetTimer); kcetTimer = setTimeout(workKcet, 120); }
function workKcet() { if (!karnataka) return; boards.kcet.all = kcetOptions(karnataka, you.kcet ? { rank: you.kcet, category: you.kcetcategory, rural: you.kcetrural, kannada: you.kcetkannada } : { rank: EXAMPLE.kcet, category: 'GM' }); drawResults(boards.kcet); drawCount(); }
const load = async (f) => { const r = await fetch(`data/${f}.json`); if (!r.ok) throw new Error(r.status); return r.json(); };
const failed = (id) => $(id).replaceChildren(el('p', { className: 'nothing', textContent: 'The cutoffs didn\'t load. Check your connection and refresh the page.' }));
let asked;
/** KCET is the biggest file, so it only loads for people who open it or have it on their list. */
function needKcet() { asked ??= load('kcet').then((d) => { karnataka = d; workKcet(); }, () => { asked = undefined; failed('kcetresults'); }); }

/* ---------- the chart ---------- */
// Left to right is closing rank divided by your rank, on a log scale, so every exam shares one picture.
const LOW = 0.6, HIGH = 4, LINE = Math.log(1 / LOW) / Math.log(HIGH / LOW) * 100;
const across = (ratio) => Math.max(0, Math.min(100, Math.log(ratio / LOW) / Math.log(HIGH / LOW) * 100));
document.documentElement.style.setProperty('--line', `${LINE}%`);
const shape = (kind, extra = '') => el('span', { className: `shape ${kind} ${extra}` });
const pool = (p) => [p.seat === 'OPEN' ? 'open to all categories' : p.seat, { AI: '', HS: 'home state', OS: 'other states', GO: 'Goa', JK: 'Jammu and Kashmir', LA: 'Ladakh', AIQ: '', Open: '', Deemed: '' }[p.quota], p.female ? 'women only' : ''].filter(Boolean).join(', ');
const percent = (p) => (p >= 0.97 ? 'over 97 in 100' : p < 0.03 ? 'under 3 in 100' : `about ${Math.round(p * 100)} in 100`);

function plot(o) {
  const b = o.best, xs = b.closing.map((c) => c && across(c / b.rank)), seen = xs.filter((x, i) => b.closing[i]);
  const [lo, hi] = [Math.min(...seen), Math.max(...seen)];
  return el('div', { className: 'plot' }, place(el('span', { className: 'trail' }), lo, hi - lo), ...xs.slice(0, 2).flatMap((x, i) => (b.closing[i] ? [place(el('span', { className: 'past' }), x)] : [])), place(shape(o.kind, `now${xs[2] >= 99 ? ' beyond' : ''}`), xs[2]));
}
function details(o, board) {
  const head = el('tr', {}, ...['Seats', 'Your rank', '2024', '2025', '2026', '2026, round 1', ...(board.percent ? ['Chance'] : [])].map((t) => el('th', { textContent: t, scope: 'col' })));
  const rows = o.pools.map((p) => el('tr', {}, ...[pool(p), num(p.rank), ...[...p.closing, p.first].map((c) => (c ? num(c) : 'none')), ...(board.percent ? [percent(p.p)] : [])].map((t) => el('td', { textContent: t.charAt(0).toUpperCase() + t.slice(1) }))));
  return el('div', { className: 'more' }, el('div', { className: 'scroll', tabIndex: 0 }, el('table', {}, el('thead', {}, head), el('tbody', {}, ...rows))), el('p', { textContent: board.table }));
}
function row(o, board) {
  const b = o.best, name = el('button', { type: 'button', className: 'name' }, shape(o.kind), el('strong', { textContent: o.institute }), el('small', { textContent: `${o.course}, ${o.degree}` }));
  const item = el('div', { className: 'item' });
  const toggle = () => { const on = open.has(o.key); name.setAttribute('aria-expanded', on); item.querySelector('.more')?.remove(); if (on) item.append(details(o, board)); };
  name.onclick = () => { if (!open.delete(o.key)) open.add(o.key); toggle(); };
  const add = el('button', { type: 'button', className: 'add' });
  const mark = () => { const on = you[board.list].includes(o.key); add.textContent = on ? '✓' : '+'; add.setAttribute('aria-pressed', on); add.setAttribute('aria-label', `${on ? 'Remove from' : 'Add to'} my list: ${o.institute}, ${o.course}`); };
  add.onclick = () => { you[board.list] = you[board.list].includes(o.key) ? you[board.list].filter((k) => k !== o.key) : [...you[board.list], o.key]; save(); mark(); drawCount(); };
  mark();
  item.append(el('div', { className: 'row' }, name, plot(o), el('div', { className: 'figures' }, el('span', {}, el('b', { textContent: num(b.closing[2]) }), el('small', { textContent: b.seat === 'OPEN' && ['AI', 'AIQ', 'Open', 'Deemed'].includes(b.quota) && !b.female ? 'closed in 2026' : pool(b).replace('open to all categories, ', '') })), add)));
  toggle(); return item;
}
const axis = (left, right) => el('div', { className: 'axis' }, el('span'), el('div', { className: 'plot' }, el('span', { textContent: left }), el('span', { textContent: right })), el('span'));

function drawResults(board) {
  const { all, hidden, expanded, prefix } = board;
  const field = $(`${prefix}field`).value, words = $(`${prefix}find`).value.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = all.filter((o) => o.band && !hidden.has(o.kind) && (!field || o.field === field) && words.every((w) => `${o.institute} ${o.course} ${o.kind} ${prefix === 'kcet' ? o.degree : ''}`.toLowerCase().includes(w)));
  const p = profile();
  if (prefix) $(`${prefix}example`).textContent = you[prefix] ? '' : `This is an example: ${board.exam} rank ${num(EXAMPLE[prefix])}. Type your own above.`;
  else $('example').textContent = typed()
    ? [!p.advanced.crl && !p.advanced.category && !p.advanced.pwd ? 'Add your JEE Advanced rank to see IITs.' : '', !p.main.crl && !p.main.category && !p.main.pwd ? 'Add your JEE Main rank to see NITs, IIITs and others.' : '', you.state ? '' : 'Choose your home state for the right NIT cutoffs. Until then, these assume you\'re from another state.'].filter(Boolean).join(' ')
    : `This is an example: JEE Main rank ${num(EXAMPLE.main)} and JEE Advanced rank ${num(EXAMPLE.advanced)}. Type your own above.`;
  const parts = [axis('Closed before your rank', 'Closed after your rank, so you\'d have got in')];
  for (const c of CHANCES) {
    const items = shown.filter((o) => o.band === c.id); if (!items.length) continue;
    const limit = expanded.has(c.id) ? 300 : 10;
    parts.push(el('div', { className: 'bandhead' }, el('div', {}, el('h2', { textContent: `${c.name} (${num(items.length)})` }), el('p', { textContent: board.notes[c.id] })), el('div', { className: 'plot' }), el('span')), ...items.slice(0, limit).map((o) => row(o, board)));
    if (items.length > limit) parts.push(expanded.has(c.id) ? el('p', { className: 'nothing', textContent: `Showing the first ${limit}. Search or pick a subject to narrow it down.` }) : el('button', { type: 'button', className: 'all', textContent: items.length > 300 ? 'Show 300' : `Show all ${items.length}`, onclick: () => { expanded.add(c.id); drawResults(board); } }));
  }
  $(`${prefix}results`).replaceChildren(...(shown.length ? parts : [el('p', { className: 'nothing', textContent: words.length || field || hidden.size ? 'Nothing here matches. Try clearing the search, the menu or the college types.' : `No seats in ${board.from} closed near this rank. Other counselling may still have places.` })]));
}
for (const [name, board] of Object.entries(boards)) $(`${board.prefix}kinds`).append(...Object.entries(KINDS[name]).map(([id, text]) => {
  const b = el('button', { type: 'button' }, shape(id), text); b.setAttribute('aria-pressed', 'true');
  b.onclick = () => { if (!board.hidden.delete(id)) board.hidden.add(id); b.setAttribute('aria-pressed', !board.hidden.has(id)); drawResults(board); }; return b;
}));

/* ---------- VIT ---------- */
function drawVit() {
  const rank = you.vit || EXAMPLE.vit, list = vitOptions(vit, rank).filter((v) => !campus || v.campus === campus);
  const span = Math.log(100), at = (r) => Math.max(1.5, Math.min(98.5, 45 + Math.log(r / rank) / span * 100));
  $('campuses').replaceChildren(...['', 'Vellore', 'Chennai', 'Amaravati', 'Bhopal'].map((c) => { const b = el('button', { type: 'button', textContent: c || 'All campuses', onclick: () => { campus = c; drawVit(); } }); b.setAttribute('aria-pressed', campus === c); return b; }));
  $('vitexample').textContent = `${you.vit ? '' : `This is an example: VITEEE rank ${num(EXAMPLE.vit)}. Type your own above. `}Each number is one student in 2025, showing the fee category they said they got. Branches with the most reports come first.`;
  $('vitresults').replaceChildren(axis('Better rank than yours', 'Later rank than yours'), ...list.map((v) => el('div', { className: 'item' }, el('div', { className: 'row' },
    el('div', { className: 'name' }, el('span'), el('strong', { textContent: v.branch }), el('small', { textContent: `${v.campus}, ${v.reports} ${v.reports === 1 ? 'report' : 'reports'}` })),
    el('div', { className: 'plot' }, ...v.categories.flatMap((ranks, i) => ranks.map((r) => place(el('span', { className: `report c${i + 1}`, textContent: i + 1, title: `Rank ${num(r)}: Category ${i + 1}` }), at(r))))),
    el('div', { className: 'figures' }, el('span', {}, el('b', { textContent: v.proof ? `Category ${v.category}` : 'No sign yet' }), el('small', { textContent: v.proof ? `went to rank ${num(v.proof)}` : `last report was rank ${num(v.last)}` })))))));
}

/* ---------- my list ---------- */
function drawCount() { $('count').textContent = Object.values(boards).reduce((n, b) => n + you[b.list].length, 0) || ''; if (!$('list').hidden) drawList(); }
function drawList() {
  const parts = Object.values(boards).filter((b) => you[b.list].length).flatMap(oneList);
  if (!parts.length) parts.push(el('p', { className: 'nothing', textContent: 'Nothing here yet. Look through the JEE, NEET or KCET results and press + on the seats you\'d like.' }));
  $('list').replaceChildren(...parts, ...(you.list.length || parts.length === 1 && parts[0].className === 'nothing' ? [after()] : []));
}
function oneList(board) {
  const { exam, prefix } = board, keys = you[board.list];
  if (board === boards.kcet && !karnataka) { needKcet(); return [el('p', { className: 'nothing', textContent: 'Loading your KCET choices.' })]; }
  const found = Object.fromEntries(board.all.map((o) => [o.key, o])), list = keys.map((k) => found[k] || null);
  const won = wouldGet(list), got = list[won], real = prefix ? you[prefix] : typed(), parts = [];
  if (Object.values(boards).filter((b) => you[b.list].length).length > 1) parts.push(el('h2', { className: 'exam', textContent: exam }));
  parts.push(el('div', { className: 'verdict' }, `With 2026's closing ranks, this list would have got you`, el('strong', { textContent: got ? `${got.institute}, ${got.course}` : 'No seat' }), got ? `Choice ${won + 1} of ${list.length}${prefix ? ', by round 3' : ''}.${real ? '' : ` This uses the example rank, so add your own on the ${exam} page.`}` : 'Every choice closed before your rank. Add some from the "Safe" group.'));
  if (got && !list.some((o) => o?.band === 'safe')) parts.push(el('p', { className: 'advice', textContent: 'None of these is safe. Cutoffs move, so add a few seats from the "Safe" group at the bottom of your list.' }));
  if (list.some((o) => !o)) parts.push(el('p', { className: 'advice', textContent: 'Some of these aren\'t open to the rank or details you\'ve entered now.' }));
  if (board.advice) parts.push(el('p', { className: 'advice', textContent: board.advice }));
  const id = `choices-${exam}`;
  const move = (i, by) => { [keys[i], keys[i + by]] = [keys[i + by], keys[i]]; save(); drawList(); $(id).children[i + by].querySelector(`[data-by="${by}"]:not(:disabled), [data-by]:not(:disabled)`)?.focus(); };
  const button = (textContent, label, onclick, disabled = false) => { const b = el('button', { type: 'button', textContent, onclick, disabled }); b.setAttribute('aria-label', label); return b; };
  parts.push(el('ol', { className: 'choices', id }, ...list.map((o, i) => {
    const [title, course, code] = keys[i].split('|');
    const up = button('↑', `Move ${title} up`, () => move(i, -1), i === 0), down = button('↓', `Move ${title} down`, () => move(i, 1), i === list.length - 1); up.dataset.by = -1; down.dataset.by = 1;
    return el('li', { className: i === won ? 'won' : '' }, el('span', { className: 'n', textContent: i + 1 }), shape(o ? o.kind : 'other'), el('span', {}, el('b', { textContent: title }), el('small', { textContent: prefix === 'kcet' ? `${course}, ${code}` : course })), el('span', { textContent: o ? CHANCES.find((x) => x.id === o.band)?.name || 'Very unlikely' : 'Not open to you' }),
      el('span', { className: 'moves' }, up, down, button('Remove', `Remove ${title}`, () => { keys.splice(i, 1); save(); drawCount(); drawResults(board); })));
  })));
  const copy = el('button', { type: 'button', textContent: 'Copy list' });
  copy.onclick = async () => { try { await navigator.clipboard.writeText(keys.map((k, i) => `${i + 1}. ${k.split('|').slice(0, prefix === 'kcet' ? 3 : 2).join(', ')}`).join('\n')); copy.textContent = 'Copied'; } catch { copy.textContent = 'Couldn\'t copy. Try Print.'; } };
  parts.push(el('div', { className: 'foot' }, copy, el('button', { type: 'button', textContent: 'Print', onclick: () => print() })));
  return parts;
}
function after() {
  const term = (t, d) => el('div', {}, el('dt', { textContent: t }), el('dd', { textContent: d }));
  return el('div', { className: 'after' }, el('h2', { textContent: 'When JoSAA offers you a seat' }), el('dl', {},
    term('Freeze', 'You\'re happy with it. You keep this seat and leave the later rounds.'),
    term('Float', 'You accept it, but you\'ll move to anything higher on your list, at any institute, if it opens up.'),
    term('Slide', 'You accept it, but you\'ll only move to a higher choice at the same institute.')),
  el('p', {}, 'If you float or slide and a better choice comes through, it replaces your old seat for good. This is from the ', el('a', { href: 'https://josaa.nic.in/document/business-rule-3/', textContent: '2026 rules' }), ', so check the new ones for your year.'));
}

/* ---------- moving between pages ---------- */
function show(view) {
  for (const v of ['josaa', 'neet', 'kcet', 'vit', 'list']) { $(v).hidden = v !== view; $(`ask-${v}`).hidden = v !== view; }
  document.querySelectorAll('nav button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === view));
  if (view === 'list') drawList();
  if (view === 'kcet') needKcet();
}
const fromAddress = () => show(['neet', 'kcet', 'vit', 'list'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'josaa');
document.querySelectorAll('nav button').forEach((b) => { b.onclick = () => { history.pushState(null, '', b.dataset.view === 'josaa' ? location.pathname : `#${b.dataset.view}`); fromAddress(); scrollTo(0, 0); }; });
onpopstate = fromAddress;

drawForm();
try {
  [data, vit, medical] = await Promise.all(['josaa', 'vit', 'neet'].map(load));
  work(); workNeet(); drawVit(); fromAddress();
} catch { failed('results'); }
