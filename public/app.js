import { CHANCES, options, vitOptions, wouldGet } from './engine.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter((k) => k !== null && k !== undefined)); return n; };
const num = (n) => n.toLocaleString('en-IN');
const place = (node, left, width) => { node.style.left = `${left}%`; if (width !== undefined) node.style.width = `${width}%`; return node; };
const KINDS = { iit: 'IITs and IISc', nit: 'NITs', iiit: 'IIITs', other: 'Others' };
const FIELDS = { '': 'Any', computing: 'Computing and AI', electronics: 'Electronics', electrical: 'Electrical', mechanical: 'Mechanical and aerospace', civil: 'Civil, mining and earth', chemical: 'Chemical, materials and bio', science: 'Science and economics', other: 'Design and other' };
const STATES = 'Andaman and Nicobar Islands,Andhra Pradesh,Arunachal Pradesh,Assam,Bihar,Chandigarh,Chhattisgarh,Dadra and Nagar Haveli,Daman and Diu,Delhi,Goa,Gujarat,Haryana,Himachal Pradesh,Jammu and Kashmir,Jharkhand,Karnataka,Kerala,Ladakh,Lakshadweep,Madhya Pradesh,Maharashtra,Manipur,Meghalaya,Mizoram,Nagaland,Odisha,Puducherry,Punjab,Rajasthan,Sikkim,Tamil Nadu,Telangana,Tripura,Uttar Pradesh,Uttarakhand,West Bengal'.split(',');
const NOTES = { reach: 'Seats like these stayed open to a rank like yours 8 to 30 times in 100.', close: '30 to 60 times in 100.', good: '60 to 90 times in 100.', safe: 'At least 90 times in 100. The most competitive come first.' };
const EXAMPLE = { main: 25000, advanced: 9000, vit: 8000 };

/* ---------- what you've told us, kept on this device ---------- */
const KEY = 'collego';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private browsing: nothing is kept */ }
const you = { ranks: {}, category: 'GEN', state: '', female: false, pwd: false, vit: 0, list: [], ...saved };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(you)); } catch { /* nothing to do */ } };
const hidden = new Set(), open = new Set(), expanded = new Set();
let data, vit, all = [], campus = '';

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
$('field').onchange = $('find').oninput = () => drawResults();
$('vitrank').value = you.vit ? num(you.vit) : '';
$('vitrank').oninput = () => { you.vit = digits($('vitrank').value); save(); drawVit(); };
$('vitrank').onblur = () => { $('vitrank').value = you.vit ? num(you.vit) : ''; };

const typed = () => Object.values(you.ranks).some(Boolean);
function profile() {
  if (!typed()) return { main: { crl: EXAMPLE.main }, advanced: { crl: EXAMPLE.advanced }, category: 'GEN', pwd: false, female: you.female, state: you.state };
  const r = (exam) => ({ crl: you.ranks[`${exam}-crl`] || 0, category: you.category === 'GEN' ? 0 : you.ranks[`${exam}-category`] || 0, pwd: you.pwd ? you.ranks[`${exam}-pwd`] || 0 : 0 });
  return { main: r('main'), advanced: r('advanced'), category: you.category, pwd: you.pwd, female: you.female, state: you.state };
}
let timer;
function change() { save(); clearTimeout(timer); timer = setTimeout(() => { all = options(data, profile()); drawResults(); drawCount(); }, 120); }

/* ---------- the chart ---------- */
// Left to right is closing rank divided by your rank, on a log scale, so every exam shares one picture.
const LOW = 0.6, HIGH = 4, LINE = Math.log(1 / LOW) / Math.log(HIGH / LOW) * 100;
const across = (ratio) => Math.max(0, Math.min(100, Math.log(ratio / LOW) / Math.log(HIGH / LOW) * 100));
document.documentElement.style.setProperty('--line', `${LINE}%`);
const shape = (kind, extra = '') => el('span', { className: `shape ${kind} ${extra}` });
const pool = (p) => [p.seat === 'OPEN' ? 'open to all categories' : p.seat, { AI: '', HS: 'home state', OS: 'other states', GO: 'Goa', JK: 'Jammu and Kashmir', LA: 'Ladakh' }[p.quota], p.female ? 'women only' : ''].filter(Boolean).join(', ');
const percent = (p) => (p >= 0.97 ? 'over 97 in 100' : p < 0.03 ? 'under 3 in 100' : `about ${Math.round(p * 100)} in 100`);

function plot(o) {
  const b = o.best, xs = b.closing.map((c) => c && across(c / b.rank)), seen = xs.filter((x, i) => b.closing[i]);
  const [lo, hi] = [Math.min(...seen), Math.max(...seen)];
  return el('div', { className: 'plot' }, place(el('span', { className: 'trail' }), lo, hi - lo), ...xs.slice(0, 2).flatMap((x, i) => (b.closing[i] ? [place(el('span', { className: 'past' }), x)] : [])), place(shape(o.kind, `now${xs[2] >= 99 ? ' beyond' : ''}`), xs[2]));
}
function details(o) {
  const head = el('tr', {}, ...['Seats', 'Your rank', '2024', '2025', '2026', '2026, round 1', 'Chance'].map((t) => el('th', { textContent: t, scope: 'col' })));
  const rows = o.pools.map((p) => el('tr', {}, ...[pool(p), num(p.rank), ...[...p.closing, p.first].map((c) => (c ? num(c) : 'none')), percent(p.p)].map((t) => el('td', { textContent: t.charAt(0).toUpperCase() + t.slice(1) }))));
  return el('div', { className: 'more' }, el('div', { className: 'scroll', tabIndex: 0 }, el('table', {}, el('thead', {}, head), el('tbody', {}, ...rows))), el('p', { textContent: 'Closing rank in the last round of each year. The last rank to get a seat is the closing rank, so you want it to be higher than yours.' }));
}
function row(o) {
  const b = o.best, name = el('button', { type: 'button', className: 'name' }, shape(o.kind), el('strong', { textContent: o.institute }), el('small', { textContent: `${o.course}, ${o.degree}` }));
  const item = el('div', { className: 'item' });
  const toggle = () => { const on = open.has(o.key); name.setAttribute('aria-expanded', on); item.querySelector('.more')?.remove(); if (on) item.append(details(o)); };
  name.onclick = () => { if (!open.delete(o.key)) open.add(o.key); toggle(); };
  const add = el('button', { type: 'button', className: 'add' });
  const mark = () => { const on = you.list.includes(o.key); add.textContent = on ? '✓' : '+'; add.setAttribute('aria-pressed', on); add.setAttribute('aria-label', `${on ? 'Remove from' : 'Add to'} my list: ${o.institute}, ${o.course}`); };
  add.onclick = () => { you.list = you.list.includes(o.key) ? you.list.filter((k) => k !== o.key) : [...you.list, o.key]; save(); mark(); drawCount(); };
  mark();
  item.append(el('div', { className: 'row' }, name, plot(o), el('div', { className: 'figures' }, el('span', {}, el('b', { textContent: num(b.closing[2]) }), el('small', { textContent: b.seat === 'OPEN' && b.quota === 'AI' && !b.female ? 'closed in 2026' : pool(b).replace('open to all categories, ', '') })), add)));
  toggle(); return item;
}
const axis = (left, right) => el('div', { className: 'axis' }, el('span'), el('div', { className: 'plot' }, el('span', { textContent: left }), el('span', { textContent: right })), el('span'));

function drawResults() {
  const field = $('field').value, words = $('find').value.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = all.filter((o) => o.band && !hidden.has(o.kind) && (!field || o.field === field) && words.every((w) => `${o.institute} ${o.course} ${o.kind}`.toLowerCase().includes(w)));
  const p = profile();
  $('example').textContent = typed()
    ? [!p.advanced.crl && !p.advanced.category && !p.advanced.pwd ? 'Add your JEE Advanced rank to see IITs.' : '', !p.main.crl && !p.main.category && !p.main.pwd ? 'Add your JEE Main rank to see NITs, IIITs and others.' : '', you.state ? '' : 'Choose your home state for the right NIT cutoffs. Until then, these assume you\'re from another state.'].filter(Boolean).join(' ')
    : `This is an example: JEE Main rank ${num(EXAMPLE.main)} and JEE Advanced rank ${num(EXAMPLE.advanced)}. Type your own above.`;
  const parts = [axis('Closed before your rank', 'Closed after your rank, so you\'d have got in')];
  for (const c of CHANCES) {
    const items = shown.filter((o) => o.band === c.id); if (!items.length) continue;
    const limit = expanded.has(c.id) ? 300 : 10;
    parts.push(el('div', { className: 'bandhead' }, el('div', {}, el('h2', { textContent: `${c.name} (${num(items.length)})` }), el('p', { textContent: NOTES[c.id] })), el('div', { className: 'plot' }), el('span')), ...items.slice(0, limit).map(row));
    if (items.length > limit) parts.push(expanded.has(c.id) ? el('p', { className: 'nothing', textContent: `Showing the first ${limit}. Search or pick a subject to narrow it down.` }) : el('button', { type: 'button', className: 'all', textContent: items.length > 300 ? 'Show 300' : `Show all ${items.length}`, onclick: () => { expanded.add(c.id); drawResults(); } }));
  }
  $('results').replaceChildren(...(shown.length ? parts : [el('p', { className: 'nothing', textContent: words.length || field || hidden.size ? 'Nothing here matches. Try clearing the search, the subject or the college types.' : 'No seats in JoSAA closed near this rank. State counselling and private universities may still have places.' })]));
}
$('kinds').append(...Object.entries(KINDS).map(([id, text]) => {
  const b = el('button', { type: 'button' }, shape(id), text); b.setAttribute('aria-pressed', 'true');
  b.onclick = () => { if (!hidden.delete(id)) hidden.add(id); b.setAttribute('aria-pressed', !hidden.has(id)); drawResults(); }; return b;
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
function drawCount() { $('count').textContent = you.list.length || ''; if (!$('list').hidden) drawList(); }
function drawList() {
  const found = Object.fromEntries(all.map((o) => [o.key, o]));
  const list = you.list.map((k) => found[k] || null);
  if (!you.list.length) { $('list').replaceChildren(el('p', { className: 'nothing', textContent: 'Nothing here yet. Look through the JEE results and press + on the seats you\'d like.' }), after()); return; }
  const won = wouldGet(list), got = list[won], lost = list.some((o) => !o), parts = [];
  parts.push(el('div', { className: 'verdict' }, 'With 2026\'s closing ranks, this list would have got you', el('strong', { textContent: got ? `${got.institute}, ${got.course}` : 'No seat' }), got ? `Choice ${won + 1} of ${list.length}.${typed() ? '' : ' This uses the example rank, so add your own on the JEE page.'}` : 'Every choice closed before your rank. Add some from the "Safe" group.'));
  if (got && !list.some((o) => o?.band === 'safe')) parts.push(el('p', { className: 'advice', textContent: 'None of these is safe. Cutoffs move, so add a few seats from the "Safe" group at the bottom of your list.' }));
  if (lost) parts.push(el('p', { className: 'advice', textContent: 'Some of these aren\'t open to the rank, category or state you\'ve entered now.' }));
  const move = (i, by) => { const l = you.list; [l[i], l[i + by]] = [l[i + by], l[i]]; save(); drawList(); $('list').querySelectorAll('.choices li')[i + by].querySelector(`[data-by="${by}"]:not(:disabled), [data-by]:not(:disabled)`)?.focus(); };
  const button = (textContent, label, onclick, disabled = false) => { const b = el('button', { type: 'button', textContent, onclick, disabled }); b.setAttribute('aria-label', label); return b; };
  parts.push(el('ol', { className: 'choices' }, ...list.map((o, i) => {
    const [a, c] = you.list[i].split('-'), title = o ? o.institute : data.institutes[a]?.[0] || 'Unknown', course = o ? o.course : data.courses[c]?.[0] || '';
    const up = button('↑', `Move ${title} up`, () => move(i, -1), i === 0), down = button('↓', `Move ${title} down`, () => move(i, 1), i === list.length - 1); up.dataset.by = -1; down.dataset.by = 1;
    return el('li', { className: i === won ? 'won' : '' }, el('span', { className: 'n', textContent: i + 1 }), shape(o ? o.kind : data.institutes[a]?.[1] || 'other'), el('span', {}, el('b', { textContent: title }), el('small', { textContent: course })), el('span', { textContent: o ? CHANCES.find((x) => x.id === o.band)?.name || 'Very unlikely' : 'Not open to you' }),
      el('span', { className: 'moves' }, up, down, button('Remove', `Remove ${title}`, () => { you.list.splice(i, 1); save(); drawCount(); drawResults(); })));
  })));
  const copy = el('button', { type: 'button', textContent: 'Copy list' });
  copy.onclick = async () => { const text = list.map((o, i) => { const [a, c] = you.list[i].split('-'); return `${i + 1}. ${data.institutes[a]?.[0]}, ${data.courses[c]?.[0]}`; }).join('\n'); try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; } catch { copy.textContent = 'Couldn\'t copy. Try Print.'; } };
  parts.push(el('div', { className: 'foot' }, copy, el('button', { type: 'button', textContent: 'Print', onclick: () => print() })), after());
  $('list').replaceChildren(...parts);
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
  for (const v of ['josaa', 'vit', 'list']) { $(v).hidden = v !== view; $(`ask-${v}`).hidden = v !== view; }
  document.querySelectorAll('nav button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === view));
  if (view === 'list') drawList();
}
const fromAddress = () => show(['vit', 'list'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'josaa');
document.querySelectorAll('nav button').forEach((b) => { b.onclick = () => { history.pushState(null, '', b.dataset.view === 'josaa' ? location.pathname : `#${b.dataset.view}`); fromAddress(); scrollTo(0, 0); }; });
onpopstate = fromAddress;

drawForm();
try {
  [data, vit] = await Promise.all(['josaa', 'vit'].map(async (f) => { const r = await fetch(`data/${f}.json`); if (!r.ok) throw new Error(r.status); return r.json(); }));
  all = options(data, profile()); drawResults(); drawVit(); drawCount(); fromAddress();
} catch { $('results').replaceChildren(el('p', { className: 'nothing', textContent: 'The cutoffs didn\'t load. Check your connection and refresh the page.' })); }
