import { addPast, AIMS, band as bandAt, checkList, unpack, CHANCES, FULL, MHT_GROUPS, MOST, NO_FILTERS, SORTS, advancedRank, catalog as everyCourse, comedkOptions, estimated, kcetOptions, kcetScore, keamOptions, mainRank, marksFor, mhtOptions, mhtRank, narrow, neetOptions, pickList, respell, neetRank, options, order, readRank, readScore, roughly, seatsAt as everySeat, shift, shortCode, tneaOptions, shiftPercentile, vitOptions, vitPick, wbjeeOptions, VIT_CHANCES, VIT_FEES, vitFee, VIT_SORTS, PHASES, phaseOf, wouldGet } from './engine.js';

import * as community from './results.js';
import * as usage from './usage.js';
import { UPI_ID, UPI_NAME } from './config.js';
import { upiLink } from './upi.js';
import { draw as drawCard } from './card.js';
import { STANDING, SOURCES } from './sources.js';
import { CITIES, km } from './home.js';
import { BRANCHES } from './branches.js';
import { FEES, CHECKED, GUIDES, coming, daysTo, today, YEARLY, HOSTELS } from './exams.js';
import { also, away as notHere } from './names.js';
import { proper } from './proper.js';
import * as language from './lang.js';
import { SEATS, PAPERS, INCOMES, advise, grantsFor, nextSeat } from './seat.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids.filter((k) => k !== null && k !== undefined)); return n; };
/* Every exam has a page of its own, at an address people can share. All of them run this file. */
const SLUGS = { main: 'jee-main', advanced: 'jee-advanced', neet: 'neet', vit: 'viteee', kcet: 'kcet', comedk: 'comedk', mht: 'mht-cet', tnea: 'tnea', keam: 'keam', wbjee: 'wbjee' };
/** The two halves of the site. */
const SIDES = { eng: ['main', 'advanced', 'vit', 'kcet', 'comedk', 'mht', 'tnea', 'keam', 'wbjee'], med: ['neet'] };
const ROOT = new URL('.', import.meta.url), SITE = document.documentElement.dataset.exam || ''; // SITE is this page's exam, or '' on the front page
const at = (path) => new URL(path, ROOT).href, BUILD = new URL(import.meta.url).search; // tools/build_site.mjs adds ?v=... so files from two releases never mix
/** A link to an exam's page, or to something on it. */
const examHref = (id, hash = '') => (SITE === id ? `#${hash}` : at(`${SLUGS[id]}/`) + (hash ? `#${hash}` : ''));
const later2 = { get: () => { try { const v = sessionStorage.getItem('collego-go'); sessionStorage.removeItem('collego-go'); return v; } catch { return ''; } }, set: (v) => { try { sessionStorage.setItem('collego-go', v); } catch { /* the page just won't scroll to the results */ } } };
/** Goes to an exam's page and opens its results. */
function goTo(id) {
  save(); if (SITE !== id) { later2.set(id); location.href = examHref(id); return; }
  wanted = id; if (location.hash.length > 1) location.hash = ''; else show(false);
}
const EXAM_ICONS = { main: 'target', advanced: 'peak', neet: 'pulse', kcet: 'pin', vit: 'cap', comedk: 'gear', mht: 'bridge', tnea: 'book', keam: 'wave', wbjee: 'bolt' };
const num = (n) => n.toLocaleString('en-IN');
const pressed = (node, on) => { node.setAttribute('aria-pressed', on); return node; };
const STATES = 'Andaman and Nicobar Islands,Andhra Pradesh,Arunachal Pradesh,Assam,Bihar,Chandigarh,Chhattisgarh,Dadra and Nagar Haveli,Daman and Diu,Delhi,Goa,Gujarat,Haryana,Himachal Pradesh,Jammu and Kashmir,Jharkhand,Karnataka,Kerala,Ladakh,Lakshadweep,Madhya Pradesh,Maharashtra,Manipur,Meghalaya,Mizoram,Nagaland,Odisha,Puducherry,Punjab,Rajasthan,Sikkim,Tamil Nadu,Telangana,Tripura,Uttar Pradesh,Uttarakhand,West Bengal'.split(',');
const FIELDS = { '': 'All subjects', computing: 'Computing and AI', electronics: 'Electronics', electrical: 'Electrical', mechanical: 'Mechanical and aerospace', civil: 'Civil, mining and earth', chemical: 'Chemical, materials and bio', science: 'Science and economics', other: 'Design and other' };
const BANDS = [...CHANCES].reverse(); // safest first
// In NEET and COMEDK, only about half of the seats in the "good" group stayed open when we tested them, so it gets a plainer name there.
const bandName = (exam, id) => (id === 'good' && (exam === 'neet' || exam === 'comedk') ? 'Fair chance' : SHORT[id]);
const SHORT = { safe: 'Safe', good: 'Good chance', close: 'Either way', reach: 'Reach', likely: 'Likely', possible: 'Possible', unlikely: 'Unlikely' };

/* ---------- what you've told us, kept on this device ---------- */
const KEY = 'collego';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private browsing: nothing is kept */ }
const you = { ranks: {}, category: 'GEN', state: '', female: false, pwd: false, vit: 0, neet: 0, neetcategory: 'GEN', neetpwd: false, kcet: 0, kcetcategory: 'GM', kcetrural: false, kcetkannada: false, comedk: 0, comedkcategory: 'GM', mht: 0, mhtcategory: 'OPEN', mhtarea: '', mhtfemale: false, mhttfws: false, tnea: 0, tneacategory: 'OC', tnealist: [], keam: 0, keamcategory: 'SM', keamfrom: 'K', keamtfw: false, keamlist: [], wbjee: 0, wbjeecategory: 'AI', wbjeefrom: 'W', wbjeetfw: false, wbjeelist: [], list: [], neetlist: [], kcetlist: [], comedklist: [], mhtlist: [], vitlist: [], notes: {}, vitfee: '5', vitsort: 'popular', home: '', scores: {}, shift: '2026', ...saved };
you.list = you.list.filter((k) => k.includes('|')); // lists saved by the first version used numbers
/* Someone else's results, opened from a link. Their ranks are only shown: nothing but your own lists is saved while you look. */
const SHARED = { main: ['category', 'state', 'female', 'pwd'], advanced: ['category', 'female', 'pwd'], neet: ['neetcategory', 'neetpwd'], kcet: ['kcetcategory', 'kcetrural', 'kcetkannada'], comedk: ['comedkcategory'], mht: ['mhtcategory', 'mhtarea', 'mhtfemale', 'mhttfws'], vit: ['vitfee'], tnea: ['tneacategory'], keam: ['keamcategory', 'keamfrom', 'keamtfw'], wbjee: ['wbjeecategory', 'wbjeefrom', 'wbjeetfw'] };
const JEE_RANKS = ['crl', 'category', 'pwd', 'openpwd'], KEPT_LISTS = ['list', 'neetlist', 'kcetlist', 'comedklist', 'mhtlist', 'tnealist', 'keamlist', 'wbjeelist', 'vitlist', 'notes'];
const viewing = !!SITE && /^#(see|family)\?/.test(location.hash); let family = null; // the choices in a link sent to someone's family
if (viewing) {
  const q = new URLSearchParams(location.hash.slice(location.hash.indexOf('?') + 1)), rank = (k) => { const n = readRank(q.get(k) || '', MOST[SITE]); return Number.isNaN(n) ? 0 : n; };
  for (const k of SHARED[SITE]) you[k] = typeof you[k] === 'boolean' ? q.get(k) === '1' : (q.get(k) ?? { category: 'GEN', neetcategory: 'GEN', kcetcategory: 'GM', comedkcategory: 'GM', mhtcategory: 'OPEN', tneacategory: 'OC', keamcategory: 'SM', keamfrom: 'K', wbjeecategory: 'AI', wbjeefrom: 'W', vitfee: '5' }[k] ?? '').slice(0, 80);
  if (SITE === 'main' || SITE === 'advanced') you.ranks = Object.fromEntries(JEE_RANKS.map((k) => [`${SITE}-${k}`, rank(k)])); else you[SITE] = rank('rank');
  you.filters = {}; if (location.hash.startsWith('#family?')) family = (q.get('list') || '').split('.').filter((c) => /^[0-9a-z]{9}$/.test(c)).slice(0, 80);
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(viewing ? { ...saved, ...Object.fromEntries(KEPT_LISTS.map((k) => [k, you[k]])) } : you)); } catch { /* nothing to do */ } onSave(); };
let onSave = () => {}; // sends your ranks to your account, once that has started

/* ---------- data, loaded when a page needs it ---------- */
const files = {};
const SPLIT = ['mht', 'kcet']; // the big ones: this year and last come first, and older years follow
let waits = 0;
/** Shows a bar along the top, but only when loading takes long enough to notice. */
function waiting(promise) { let shown = false; const t = setTimeout(() => { shown = true; waits++; document.body.dataset.busy = ''; }, 200), end = () => { clearTimeout(t); if (shown && !--waits) delete document.body.dataset.busy; }; promise.then(end, end); return promise; }
function load(name) {
  return files[name] ??= waiting(fetch(at(`data/${SPLIT.includes(name) ? `${name}-now` : name}.json`) + BUILD).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => (SPLIT.includes(name) ? unpack(d) : d))).catch((e) => { delete files[name]; throw e; });
}
/** A file with every year in it. */
async function loadWhole(name) {
  const data = await load(name); if (!SPLIT.includes(name) || data.whole) return data;
  return files[`${name}+`] ??= load(`${name}-past`).then((past) => addPast(data, past)).catch((e) => { for (const f of [name, `${name}-past`, `${name}+`]) delete files[f]; throw e; });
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
/** In a row of choices, the dark pill slides from the old choice to the new one. */
const CHOICES = '.modes, .tabs, .pills', PICKED = ':checked + span, [aria-pressed=true]'; let slidFrom = null;
const spotIn = (row) => { const n = row.querySelector(PICKED); if (!n) return null; const a = n.getBoundingClientRect(), b = row.getBoundingClientRect(); return a.width ? { node: n, x: a.left - b.left + row.scrollLeft, y: a.top - b.top, w: a.width, h: a.height } : null; };
for (const type of ['pointerdown', 'keydown']) addEventListener(type, (e) => { const row = e.target.closest?.(CHOICES); slidFrom = row && { row, at: spotIn(row) }; }, true);
for (const type of ['click', 'change']) addEventListener(type, () => {
  if (!slidFrom?.at || !slidFrom.row.isConnected) return; const from = slidFrom.at, to = spotIn(slidFrom.row); if (!to || (Math.abs(to.x - from.x) < 1 && Math.abs(to.y - from.y) < 1)) return;
  slidFrom = null; move(to.node, { transform: [`translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${from.w / to.w}, ${from.h / to.h})`, 'none'] }, { duration: 300, pseudoElement: '::before' });
});
let toastTimer;
/** A short message. `undo` adds a button to take it back, and gives people longer to press it. */
function toast(text, undo) { const t = $('toast'), hide = () => t.classList.remove('on'); t.replaceChildren(text, ...(undo ? [el('button', { type: 'button', textContent: 'Undo', onclick: () => { hide(); undo(); } })] : [])); t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(hide, undo ? 7000 : 2200); }

/* ---------- colleges ---------- */
let places = { jee: {}, neet: {}, kcet: {}, comedk: {}, mht: {}, tnea: {}, keam: {}, wbjee: {}, vit: {} };
const loadPlaces = () => load('colleges').then((d) => { places = d; }, () => {}); // photos and facts are extras, so the page works without them
const group = (exam) => (exam === 'main' || exam === 'advanced' ? 'jee' : exam);
const about = (exam) => (name) => { const info = places[group(exam)][name]; if (!info) return {}; info.also ??= also(name, info.place); info.km = info.at && CITIES[you.home] ? km(CITIES[you.home], info.at) : undefined; return info; };
const far = (info) => (info.km === undefined ? '' : info.km < 20 ? `In or near ${you.home}` : `${num(info.km)} km from ${you.home}`);
const collegeLink = (exam, name) => examHref(exam, `college/${exam}/${encodeURIComponent(name)}`);
/** What to show when there's no photo: "NIT" over "Patna", or up to three initials. */
function initials(name) {
  name = proper(name);
  const [, short, place] = name.match(/^([A-Z]{2,7})\b[\s,(-]*(?:New )?([A-Z][a-z]+)?/) || [];
  return short ? [short, ...(place ? [el('small', { textContent: place })] : [])] : [name.replace(/\(.*?\)|\b(of|and|the|for|Dr|Shri|Sri)\b\.?/g, '').split(',')[0].split(/[\s.&-]+/).filter((w) => /^[A-Z]/.test(w)).slice(0, 3).map((w) => w[0]).join('')];
}
/** Stands in for a photo we don't have, or one that didn't load: an icon for the kind of college, and its short name. */
function tile(box, exam, name) {
  const kind = /dent/i.test(proper(name)) ? 'tooth' : exam === 'neet' ? 'steth' : /^IIIT|information tech/i.test(name) ? 'chip' : /food|chemical|carpet|handloom/i.test(name) ? 'flask' : /univ/i.test(name) ? 'cap' : 'college';
  box.classList.add('blank'); box.style.setProperty('--tint', [...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 4, 7)); box.replaceChildren(icon(kind), el('span', {}, ...initials(name)));
}
/** A college's own logo, where we have no photo of it. */
function logo(box, exam, name, file) { const img = el('img', { src: at(`logos/${file}.webp`), alt: '', loading: 'lazy', decoding: 'async' }); box.classList.add('logo'); img.onload = () => box.classList.add('ready'); img.onerror = () => { box.classList.remove('logo'); tile(box, exam, name); }; box.append(img); }
/** A college's photo, or its logo, or its tile. */
function picture(exam, name, big = false) {
  const info = about(exam)(name), box = el('span', { className: 'pic' });
  if (!info.photo) { if (info.logo && !big) logo(box, exam, name, info.logo); else tile(box, exam, name); return box; }
  const img = el('img', { ...(big ? {} : { srcset: `${at(`photos/small/${info.photo}.webp`)} 480w, ${at(`photos/${info.photo}.webp`)} 800w`, sizes: '(max-width: 760px) 46vw, 15.5rem' }), src: at(`photos/${info.photo}.webp`), alt: big ? `${proper(name)} campus` : '', loading: big ? 'eager' : 'lazy', decoding: 'async', width: 800, height: 500 });
  img.onload = () => box.classList.add('ready'); if (img.complete) box.classList.add('ready');
  img.onerror = () => tile(box, exam, name);
  box.append(img); return box;
}
const nirfList = (info) => (info.dental ? 'NIRF dental' : 'NIRF'), nirf = (info) => (info.nirf ? `${nirfList(info)} ${info.nirf} (${info.year})` : '');

/* ---------- the exams ---------- */
const times = (rank, k) => (rank ? Math.max(1, Math.round(rank * k)) : 0);
const ranksFor = (exam, k = 1) => ({ crl: times(you.ranks[`${exam}-crl`], k), category: you.category === 'GEN' ? 0 : times(you.ranks[`${exam}-category`], k), pwd: you.pwd ? times(you.ranks[`${exam}-pwd`], k) : 0, openpwd: you.pwd && you.category !== 'GEN' ? times(you.ranks[`${exam}-openpwd`], k) : 0 });
const hasRank = (exam) => Object.values(ranksFor(exam)).some(Boolean);
const jee = (exam) => (d, k) => options(d, { main: exam === 'main' ? ranksFor('main', k) : {}, advanced: exam === 'advanced' ? ranksFor('advanced', k) : {}, category: you.category, pwd: you.pwd, female: you.female, state: you.state });
const jeeRank = (exam) => { const r = ranksFor(exam); return r.category ? `${you.category} rank ${num(r.category)}` : r.crl ? `rank ${num(r.crl)}` : `PwD rank ${num(r.pwd || r.openpwd)}`; };
const PERCENT = { safe: 'At least 90 in 100 seats like these stayed open a year later. The hardest to get come first.', good: '60 to 90 in 100 seats like these stayed open a year later.', close: '30 to 60 in 100 seats like these stayed open a year later.', reach: '8 to 30 in 100 seats like these stayed open a year later.' };
const JEE_TABLE = 'The last rank to get a seat in the final round of each year. You want it to be higher than yours.';
const boards = {
  main: { name: 'JEE Main', file: 'josaa', list: 'list', kinds: { nit: 'NITs', iiit: 'IIITs', other: 'Others' }, has: () => hasRank('main'), rank: () => jeeRank('main'), find: jee('main'), notes: PERCENT, percent: true, table: JEE_TABLE,
    nudge: () => [you.category !== 'GEN' && !ranksFor('main').category ? `Add your ${you.category} rank to see ${you.category} seats.` : ''] },
  advanced: { name: 'JEE Advanced', file: 'josaa', list: 'list', kinds: {}, has: () => hasRank('advanced'), rank: () => jeeRank('advanced'), find: jee('advanced'), notes: PERCENT, percent: true, table: JEE_TABLE,
    nudge: () => [you.category !== 'GEN' && !ranksFor('advanced').category ? `Add your ${you.category} rank to see ${you.category} seats.` : ''] },
  neet: { name: 'NEET', file: 'neet', one: true, list: 'neetlist', kinds: { iit: 'AIIMS and central', nit: 'Government', other: 'Private (deemed)' }, has: () => you.neet, rank: () => `rank ${num(you.neet)}`, find: (d, k = 1) => neetOptions(d, { rank: times(you.neet, k), category: you.neetcategory, pwd: you.neetpwd }),
    nudge: () => ['These are all India seats. Your state fills most of its government seats separately, often at later ranks.'],
    notes: { safe: 'Nearly all of these should stay open to you, even in a harder year. The hardest to get come first.', good: 'Most of these should stay open to you, even in a harder year.', close: 'In a harder year, about half of these would shut you out.', reach: 'In a harder year, most of these would shut you out.' },
    table: 'The latest rank to get a seat in rounds 1 to 3 of each year. You want it to be higher than yours. "None" can also mean we couldn\'t match a renamed college.',
    advice: 'Private (deemed) seats usually cost far more than government ones. Check the fees, and MCC\'s rules on leaving a seat, before you choose.' },
  kcet: { name: 'KCET', file: 'kcet', one: true, where: 'City', said: { nit: 'government colleges', iiit: 'private colleges', other: 'private universities' }, list: 'kcetlist', kinds: { nit: 'Government', iiit: 'Private colleges', other: 'Private universities' }, has: () => you.kcet, rank: () => `rank ${num(you.kcet)}`, find: (d, k = 1) => kcetOptions(d, { rank: times(you.kcet, k), category: you.kcetcategory, rural: you.kcetrural, kannada: you.kcetkannada }),
    nudge: () => ['Kalyana Karnataka (371(J)) seats have their own cutoffs, which aren\'t here.'],
    notes: { safe: 'In our tests, 95 to 99 in 100 of these stayed open. The hardest to get come first.', good: 'In our tests, 60 to 94 in 100 of these stayed open, depending on the year.', close: 'In our tests, 25 to 79 in 100 of these stayed open, depending on the year.', reach: 'In our tests, 8 to 52 in 100 of these stayed open, depending on the year.' },
    table: 'The highest cutoff in rounds 1 to 3 of each year. You want it to be higher than yours. "None" can also mean the course or category was new, or had another name.',
    advice: 'Fees differ a lot between government colleges, private colleges and private universities. Check them, and KEA\'s rules on leaving a seat, before you choose.' },
  comedk: { name: 'COMEDK', file: 'comedk', one: true, where: 'City', said: { iiit: 'private colleges', other: 'private universities' }, list: 'comedklist', kinds: { iiit: 'Private colleges', other: 'Private universities' }, has: () => you.comedk, rank: () => `rank ${num(you.comedk)}`, find: (d, k = 1) => comedkOptions(d, { rank: times(you.comedk, k), kkr: you.comedkcategory === 'KKR' }),
    nudge: () => ['COMEDK has no category seats. Everyone uses the same rank.'],
    notes: { safe: 'When we tested this on 2026, 94 in 100 of these stayed open. The hardest to get come first.', good: 'When we tested this on 2026, only about half of these stayed open. COMEDK moves a lot from year to year.', close: 'When we tested this on 2026, 20 in 100 of these stayed open.', reach: 'When we tested this on 2026, 6 in 100 of these stayed open.' },
    table: 'The latest rank to get a seat in any round we have: the last round of 2024 and 2025, and rounds 1 to 4 of 2026. You want it to be higher than yours. "None" can also mean the course was new, or had another name.',
    advice: 'COMEDK seats cost much more than government seats through KCET. Check each college\'s fee before you choose.' },
  mht: { name: 'MHT CET', file: 'mht', one: true, where: 'Region', said: { nit: 'government colleges', iiit: 'private colleges', other: 'university departments' }, list: 'mhtlist', kinds: { nit: 'Government', iiit: 'Private colleges', other: 'University departments' }, has: () => you.mht, rank: () => `merit number ${num(you.mht)}`, find: (d, k = 1) => mhtOptions(d, { rank: times(you.mht, k), category: you.mhtcategory, female: you.mhtfemale, tfws: you.mhttfws, home: d.universities.indexOf(you.mhtarea) }),
    nudge: () => [you.mhtarea ? '' : 'Choose your home university above to see the seats kept for your area.', 'These are for Maharashtra candidates. Seats for other states and for minorities are separate.'],
    notes: { safe: 'When we tested this on 2026, 98 in 100 of these stayed open. The hardest to get come first.', good: 'When we tested this on 2026, 71 in 100 of these stayed open.', close: 'When we tested this on 2026, 34 in 100 of these stayed open.', reach: 'When we tested this on 2026, 11 in 100 of these stayed open.' },
    table: 'The latest state merit number to get a seat in any round of each year. You want it to be higher than yours. "None" can also mean the course or seat was new.',
    advice: 'The CET Cell freezes some choices automatically if you get them, so read its rules before you lock your list.' },
  tnea: { name: 'TNEA', file: 'tnea', one: true, where: 'District', said: { nit: 'government and university colleges', other: 'aided colleges', iiit: 'private colleges' }, list: 'tnealist', kinds: { nit: 'Government and university', other: 'Government aided', iiit: 'Private colleges' }, has: () => you.tnea, rank: () => `rank ${num(you.tnea)}`, find: (d, k = 1) => tneaOptions(d, { rank: times(you.tnea, k), category: you.tneacategory }),
    nudge: () => ['These are the general seats. The 7.5% for government school students, and seats for sports, disability and ex-servicemen\'s children, are filled separately. Only seats still open in round 3 have a 2025 rank, so treat every chance here as a rough guide.'],
    notes: { safe: 'Nearly all of these should stay open to you, even in a harder year. The hardest to get come first.', good: 'Most of these should stay open to you, but we only have one year\'s change to go by.', close: 'In a harder year, about half of these would shut you out.', reach: 'In a harder year, most of these would shut you out.' },
    table: 'The last rank to get a seat in any round. You want it to be higher than yours. 2025 is only shown for seats still being filled in round 3, because its round 2 list isn\'t online.',
    advice: 'Self-supporting courses usually cost more than the government-funded ones at the same college. Check the fees before you choose.' },
  keam: { name: 'KEAM', file: 'keam', one: true, where: 'District', said: { nit: 'government and aided colleges', other: 'cost-sharing colleges', iiit: 'private colleges' }, list: 'keamlist', kinds: { nit: 'Government and aided', other: 'Government cost-sharing', iiit: 'Private colleges' }, has: () => you.keam, rank: () => `rank ${num(you.keam)}`, find: (d, k = 1) => keamOptions(d, { rank: times(you.keam, k), category: you.keamcategory, from: you.keamfrom, tfw: you.keamtfw }),
    nudge: () => [you.keamfrom === 'N2' ? 'Without Kerala origin, or schooling or a parent\'s job there, you can only take state merit seats at private colleges. Cost-sharing colleges may open up late, if seats are left.' : '', 'Architecture, and seats for sports, disability and management quotas, are filled separately. We could only find last ranks for 2025 and 2026.'],
    notes: { safe: 'When we tested this on 2026, 98 in 100 of these stayed open. The hardest to get come first.', good: 'When we tested this on 2026, 67 in 100 of these stayed open.', close: 'When we tested this on 2026, 29 in 100 of these stayed open.', reach: 'When we tested this on 2026, 12 in 100 of these stayed open.' },
    table: 'The latest rank to get a seat in any phase of each year. You want it to be higher than yours. "None" can also mean the course or seat was new.',
    advice: 'Once a seat is given to you, the choices below it are removed, and higher ones only stay if you confirm them. So put them in the order you\'d really take them.' },
  wbjee: { name: 'WBJEE', file: 'wbjee', one: true, where: 'Area', said: { nit: 'government colleges and universities', other: 'private universities', iiit: 'private colleges' }, list: 'wbjeelist', kinds: { nit: 'Government', other: 'Private universities', iiit: 'Private colleges' }, has: () => you.wbjee, rank: () => `rank ${num(you.wbjee)}`, find: (d, k = 1) => wbjeeOptions(d, { rank: times(you.wbjee, k), category: you.wbjeecategory, home: you.wbjeefrom === 'W', tfw: you.wbjeetfw }),
    nudge: () => [you.wbjeefrom === 'W' ? '' : 'Without West Bengal domicile, you can only take the all India seats. Some colleges fill those by JEE Main instead.', 'Ranks here swing a lot. In 2026 a typical seat closed about 30% earlier than in 2025, so keep plenty of safe choices.'],
    notes: { safe: 'Judged on all three changes since 2023, 96 in 100 seats like these stayed open. The hardest to get come first.', good: 'Judged on all three changes since 2023, 59 in 100 seats like these stayed open. In a year like 2026, only about a third did.', close: 'Judged on all three changes since 2023, 14 in 100 seats like these stayed open.', reach: 'Judged on all three changes since 2023, 5 in 100 seats like these stayed open.' },
    table: 'The latest rank to get a seat in any round of each year. You want it to be higher than yours. "None" can also mean the course or seat was new. OBC groups changed in 2026, so OBC has no earlier years.',
    advice: 'If you\'re given your first choice you have to join, or you\'re barred from the later rounds. So only put a seat first if you\'d take it.' },
};
/** Adds what a year costs, where an official paper says. The state files that print a fee for each course already have it. */
const GOVERNMENT_LESS = ['Mechanical and robotics', 'Civil'];
function priced(id, list) {
  for (const o of list) if (!o.fee) {
    if (id === 'main' || id === 'advanced') { const f = about(id)(o.institute).fee; if (o.kind === 'iit') Object.assign(o, { fee: 200000, upto: true, tuition: true }); else if (o.kind === 'nit') Object.assign(o, { fee: 125000, upto: true, tuition: true }); else if (f) Object.assign(o, { fee: f[0], low: f[1], since: f[2] < 2026 ? `${f[2]}-${f[2] - 1999}` : '', tuition: !!f[3] }); }
    else if (id === 'kcet') { const n = o.institute; if (/^University of Visvesvaraya/.test(n)) o.fee = 56500; else if (/^(Constituent College of VTU|VTU Constituent|University B\.D\.T|Visvesvaraya Technological)/.test(n)) o.fee = 110910; else if (/^Government/.test(n)) o.fee = GOVERNMENT_LESS.includes(o.field) || /textile|silk|automobile/i.test(o.course) ? 29985 : 47100; else if (o.kind !== 'nit') o.fee = 130320; if (o.fee) o.upto = true; }
  }
  return list;
}
const feeText = (o) => (o.fee ? `${o.low && o.low < o.fee ? `${rupees(o.low)} to ` : o.upto ? 'up to ' : ''}${rupees(o.fee)}${o.tuition ? ' tuition' : ''} a year${o.since ? ` (${o.since})` : ''}` : '');
const catalog = (id, data) => priced(id, everyCourse(id, data)), seatsAt = (id, data, name, ...rest) => { const kinds = new Map(catalog(id, data).filter((o) => o.institute === name).map((o) => [o.key, o])); return everySeat(id, data, name, ...rest).map((x) => { const o = kinds.get(x.key); return o ? { ...x, fee: o.fee, low: o.low, upto: o.upto, tuition: o.tuition, since: o.since } : x; }); };
for (const [id, b] of Object.entries(boards)) { const find = b.find; b.find = (d, k) => priced(id, find(d, k)); }
const single = (exam) => !!boards[exam]?.one, whereWord = (exam) => boards[exam]?.where || 'State';
you.filters ??= {}; you.sort ??= {};
for (const [id, b] of Object.entries(boards)) Object.assign(b, { id, all: [], open: new Set(), band: '', limit: 20, shown: false, view: 'courses', filters: { ...NO_FILTERS, ...you.filters[id], words: '' }, sort: SORTS[you.sort[id]] && !(you.sort[id] === 'near' && (b.one || !you.home)) ? you.sort[id] : 'hard' });

/* ---------- results ---------- */
// Left to right is closing rank divided by your rank, on a log scale, so every exam shares one picture.
const LOW = 0.6, HIGH = 4, across = (ratio) => Math.max(0, Math.min(100, Math.log(ratio / LOW) / Math.log(HIGH / LOW) * 100));
document.documentElement.style.setProperty('--line', `${across(1)}%`);
const pool = (p) => [p.seat === 'OPEN' ? 'open to all categories' : p.seat, { HS: 'home state', OS: 'other states', GO: 'Goa', JK: 'Jammu and Kashmir', LA: 'Ladakh', HU: 'home area', OHU: 'other areas', SL: 'whole state', IN: 'all India seats' }[p.quota], p.female ? 'women only' : ''].filter(Boolean).join(', ');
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
/** Tamil Nadu only has 2025 and 2026, and a 2025 gap means we don't know, not that nobody got in. */
const short = (id) => id === 'tnea' || id === 'keam'; // only two years of ranks
const key3 = (list) => ['2024', '2025', '2026'].map((y, i) => [y, list[i]]);
const label = (o) => BANDS.find((c) => c.id === o.band);
let special = null; // CSAB's special rounds, by the row of josaa.json: [2026, 2025, 2024]
const loadSpecial = () => load('csab').then((d) => { special ??= new Map(d.map(([i, ...r]) => [i, r])); }, () => {}); // an extra, so the page works without it
function details(o, board) {
  const csab = board.id === 'main' && special, head = ['Seats', 'Your rank', ...(short(board.id) ? ['2025', '2026'] : ['2024', '2025', '2026', '2026, round 1']), ...(csab ? ['2026, special rounds'] : []), ...(board.percent ? ['Chance'] : [])].map((t) => el('th', { textContent: t, scope: 'col' }));
  const rows = o.pools.map((p) => el('tr', {}, ...[pool(p), num(p.rank), ...[...(short(board.id) ? p.closing.slice(1) : [...p.closing, p.first]), ...(csab ? [special.get(p.at)?.[0]] : [])].map((c) => (c ? num(c) : board.id === 'tnea' ? 'not known' : 'none')), ...(board.percent ? [percent(p.p)] : [])].map((t) => el('td', { textContent: t.charAt(0).toUpperCase() + t.slice(1) }))));
  const info = about(board.id)(o.institute), move1 = shift(o), said = move1 > 1.02 ? `It closed ${Math.round((move1 - 1) * 100)}% later in 2026 than in 2025, so it got easier.` : move1 && move1 < .98 ? `It closed ${Math.round((1 - move1) * 100)}% earlier in 2026 than in 2025, so it got harder.` : move1 ? 'It closed at about the same rank in 2026 as in 2025.' : '';
  const chart = trend(key3(o.best.closing), o.best.rank), facts = [o.degree, info.place, far(info), nirf(info), feeText(o), lessSure(o, board)].filter(Boolean);
  return el('div', { className: 'more' }, el('ul', { className: 'glance' }, ...facts.map((textContent) => el('li', { textContent }))), el('div', { className: 'split' }, chart && el('figure', {}, chart, el('figcaption', { textContent: 'Closing rank each year. Points in the green are open at your rank.' })),
    el('div', { className: 'brief' }, el('p', { textContent: [said, info.nirf ? `The college was ranked ${info.nirf} ${info.dental ? 'for dental ' : ''}by NIRF in ${info.year}.` : '', info.founded ? `Founded in ${info.founded}.` : ''].filter(Boolean).join(' ') }), el('a', { className: 'second', href: collegeLink(board.id, o.institute), textContent: 'See this college' }), ' ', pickButton(board.id, o.institute))),
  el('div', { className: 'scroll', tabIndex: 0 }, el('table', {}, el('thead', {}, el('tr', {}, ...head)), el('tbody', {}, ...rows))), el('p', { textContent: `${board.table}${csab ? ' CSAB\'s special rounds fill NIT, IIIT and other seats left over after JoSAA. They\'re few and unpredictable, so they don\'t count towards your chance.' : ''}` }), mistake(`${o.institute}, ${o.course}`));
}
/** Opens a ready-made report on GitHub. It says which college, and never your rank. */
const mistake = (what, text = 'Something wrong here? Tell us') => el('a', { className: 'mistake', href: `https://github.com/Anasarfeen123/collego/issues/new?${new URLSearchParams({ title: `Mistake: ${what}`, body: `Exam page: ${SITE ? SLUGS[SITE] : 'front page'}\nWhat's wrong:\n\nWhere you saw the right figure (a link helps):\n` })}`, target: '_blank', rel: 'noopener', textContent: text });
/** Tells us what's wrong with a college's page in two taps, with no account. Only the college and the kind of mistake are sent. */
function wrongs(exam, name) {
  if (!usage.counted || usage.refused()) return mistake(name, 'Something wrong on this page? Tell us');
  const says = el('div', {}, ...['Closing ranks', 'Fees', 'NIRF rank', 'Photo or logo', 'Name or place', 'Website or map', 'Something else'].map((what) => el('button', { type: 'button', className: 'second', textContent: what, onclick: () => { usage.saw('mistake reported', { exam, college: name, wrong: what }); says.replaceWith(el('p', { role: 'status' }, 'Thanks, we\'ll check it. If you know the right answer, ', mistake(`${name}, ${what}`, 'add it on GitHub'), '.')); } })));
  return el('details', { className: 'wrongs' }, el('summary', { textContent: 'Something wrong on this page?' }), el('p', { textContent: 'What looks wrong?' }), says);
}
/** A table of official fees and where it came from. */
function feeTable(k) {
  const f = FEES[k], [says, ...links] = f.small;
  return [el('div', { className: 'scroll', tabIndex: 0 }, table(f.heads, f.rows)), el('p', { className: 'note', textContent: f.note }), el('p', { className: 'fineprint' }, says, ...links.flatMap((href, i) => (i % 2 ? [] : [i ? ' and ' : '', el('a', { href, target: '_blank', rel: 'noopener', textContent: links[i + 1] })])), '.')];
}
/** Adds up a four-year degree. Fees come from official papers. The hostel is the visitor's own figure, because most colleges don't publish one. */
function wholeCost(exam, courses) {
  const list = YEARLY[exam] || [...new Map(courses.filter((o) => o.fee).map((o) => [o.course, o.fee]))]; if (!list?.length) return null;
  const pick = el('select', {}, ...list.map(([name, fee]) => el('option', { value: fee, textContent: `${name}, ${fee ? rupees(fee) : 'nothing'} a year` }))), bed = el('input', { inputMode: 'numeric', maxLength: 8, placeholder: 'like 90,000', value: you.bed ? num(you.bed) : '' }), out = el('p', { className: 'sumup', role: 'status' });
  const add = () => { const fee = +pick.value * 4, a = +bed.value.replace(/[^\d]/g, '') || 0; you.bed = a; save(); out.replaceChildren(el('strong', { textContent: rupees(fee + a * 4) }), a ? ` for four years: ${rupees(fee)} in fees and ${rupees(a * 4)} for the hostel and food.` : ' in fees for four years. Add the hostel to see the full cost.'); };
  pick.onchange = bed.oninput = add; add();
  return el('section', { className: 'whole' }, el('h2', { textContent: 'What the whole degree costs' }), el('div', { className: 'mine' }, el('label', {}, YEARLY[exam] ? 'Which fee would you pay?' : 'Course', pick), el('label', {}, 'Hostel and food for a year', bed)), out,
    el('p', { className: 'fineprint' }, 'This uses 2026-27 fees for all four years, and most colleges raise them, so expect to pay more. It leaves out deposits, travel and books. For the hostel, ', ...HOSTELS.flatMap(([name, n, href], i) => [i ? ' and ' : '', el('a', { href, target: '_blank', rel: 'noopener', textContent: name }), ` charges about ${rupees(n)} a year`]), '.'));
}
function lessSure(o, board) {
  if (board.id === 'keam') return o.best.closing[1] ? '' : 'Only 2026 figures, so less certain';
  if (board.id === 'tnea' || (SPLIT.includes(board.file) && !board.data?.whole)) return ''; // Tamil Nadu's page says it once, above the list
  const [a, b] = o.best.closing; return a && b ? '' : a || b ? `No ${a ? 2025 : 2024} figure, so less certain` : 'Only 2026 figures, so less certain';
}
function saveButton(key, board, what) {
  const keep = el('button', { type: 'button', className: 'save' }), mark = () => { const on = you[board.list].includes(key); pressed(keep, on).textContent = on ? 'Saved' : 'Save'; keep.setAttribute('aria-label', `${on ? 'Saved' : 'Save'}: ${what}`); };
  keep.onclick = () => { const on = !you[board.list].includes(key); you[board.list] = on ? [...you[board.list], key] : you[board.list].filter((k) => k !== key); save(); mark(); drawCount(); usage.saw(on ? 'saved' : 'unsaved', { exam: board.id, what: what.slice(0, 120), saved: usage.few(you[board.list].length) }); move(keep, { scale: [1, .86, 1.08, 1] }, { duration: 320 }); if (on) { move($('count'), { scale: [1, 1.7, 1] }, { duration: 420 }); toast('Saved to My list'); } };
  mark(); return keep;
}
function row(o, board) {
  const item = el('div', { className: 'item' }), id2 = board.id, info = about(id2)(o.institute), name = el('button', { type: 'button', className: 'name' }, el('strong', { textContent: proper(o.institute) }), el('small', { className: 'what' }, o.course, el('span', { textContent: `, ${o.degree}` })), el('small', { className: 'where', textContent: [info.place, far(info), nirf(info), id2 === 'advanced' ? '' : feeText(o)].filter(Boolean).join(', ') }), ...(lessSure(o, board) ? [el('small', { className: 'thin', textContent: lessSure(o, board) })] : []));
  item.dataset.key = o.key;
  const photo = el('a', { className: 'face', href: collegeLink(board.id, o.institute) }, picture(board.id, o.institute)); photo.setAttribute('aria-label', `About ${proper(o.institute)}`);
  const toggle = (first) => { const on = board.open.has(o.key), was = item.querySelector('.more'); name.setAttribute('aria-expanded', on); if (on) { const d = details(o, board); item.append(d); if (!first) unfold(d); } else if (was) fold(was); };
  name.onclick = () => { if (!board.open.delete(o.key)) board.open.add(o.key); toggle(); };
  item.append(el('div', { className: 'row' }, photo, name, plot(o), el('span', { className: 'rank', title: 'Closing rank in 2026' }, num(o.best.closing[2]), board.band === 'all' ? el('small', { className: `tag ${o.band}`, textContent: bandName(board.id, o.band) }) : null), saveButton(o.key, board, `${o.institute}, ${o.course}`))); toggle(true);
  return item;
}
/** A photo card for a college. */
function collegeCard(exam, name, lines, className = '') {
  const info = about(exam)(name), a = el('a', { className: `college ${className}`, href: collegeLink(exam, name) }, picture(exam, name), el('b', { textContent: proper(name) }), ...lines.filter(Boolean).map((textContent) => el('span', { textContent })));
  a.dataset.key = name; if (info.nirf) a.append(el('em', { textContent: `${nirfList(info)} ${info.nirf}`, title: `NIRF rank in ${info.year}` })); return a;
}
const chosen = (f) => f.kinds.length + f.fields.length + f.courses.length + f.places.length + f.degrees.length + (f.nirf ? 1 : 0) + (f.fee ? 1 : 0);
const fieldName = (id) => FIELDS[id] || id;
/** Search, filters, sorting and a chip for everything that's on. Built once, so typing never loses its place. */
function toolbar(board, box, redraw, sorts, views) {
  if (!box.childElementCount) {
    const find = el('input', { type: 'search', maxLength: 80, placeholder: board.placeholder }); find.setAttribute('aria-label', board.placeholder); find.oninput = () => { board.filters.words = find.value; board.limit = 20; redraw(); };
    const by = el('select', {}, ...sorts.map((k) => el('option', { value: k, textContent: SORTS[k][0] }))); by.setAttribute('aria-label', 'Sort by'); by.value = board.sort; by.onchange = () => { if (by.value === 'near' && !you.home) { by.value = board.sort; askHome(() => { by.value = 'near'; by.onchange(); }); return; } board.sort = by.value; board.limit = 20; if (board.list) { you.sort[board.id] = by.value; save(); } redraw(); };
    const open = el('button', { type: 'button', className: 'second filter', onclick: () => openDrawer(board, redraw) }, el('span', { className: 'wide', textContent: 'Courses and filters' }), el('span', { className: 'slim', textContent: 'Filters' }), el('b', {}));
    box.append(find, open, by, ...(views ? [el('div', { className: 'pills small', role: 'group', ariaLabel: 'Show' }, ...[['courses', 'By course'], ['colleges', 'By college']].map(([v, t]) => el('button', { type: 'button', textContent: t, onclick: () => { board.view = v; board.limit = 20; redraw(); } })))] : []), el('div', { className: 'chips' }));
    box.querySelectorAll('.pills:not(.sideswitch) button').forEach((b, i) => { b.dataset.v = ['courses', 'colleges'][i]; });
  }
  box.querySelectorAll('.pills:not(.sideswitch) button').forEach((b) => pressed(b, b.dataset.v === board.view));
  const f = board.filters, neet = board.id === 'neet' || (board === browse && browse.exam === 'neet'), n = chosen(f) - (neet ? f.courses.length : 0);
  if (neet) { // medical and dental lead to different degrees, so they get a switch of their own
    if (!box.querySelector('.sideswitch')) box.prepend(el('div', { className: 'pills small sideswitch', role: 'group', ariaLabel: 'Medical or dental' }, ...[['MBBS', 'Medical'], ['BDS', 'Dental'], ['', 'Both']].map(([v, t]) => { const b = el('button', { type: 'button', textContent: t, onclick: () => { f.courses = v ? [v] : []; keepFilters(board); redraw(); } }); b.dataset.course = v; return b; })));
    for (const b of box.querySelectorAll('.sideswitch button')) pressed(b, b.dataset.course === (f.courses.length === 1 ? f.courses[0] : ''));
  } box.querySelector('.filter b').textContent = n || '';
  const chip = (k, v, text) => el('button', { type: 'button', textContent: text, onclick: () => { f[k] = k === 'nirf' || k === 'fee' ? 0 : f[k].filter((x) => x !== v); keepFilters(board); redraw(); } });
  const list = [...f.fields.map((v) => chip('fields', v, `All ${fieldName(v)}`)), ...(neet ? [] : f.courses.map((v) => chip('courses', v, v))), ...f.kinds.map((v) => chip('kinds', v, board.kinds[v] || v)), ...f.places.map((v) => chip('places', v, v)), ...f.degrees.map((v) => chip('degrees', v, v)), ...(f.nirf ? [chip('nirf', 0, `NIRF top ${f.nirf}`)] : []), ...(f.fee ? [chip('fee', 0, `Up to ${rupees(f.fee)} a year`)] : [])];
  list.forEach((c) => c.setAttribute('aria-label', `Remove filter: ${c.textContent}`));
  if (list.length > 1) list.push(el('button', { type: 'button', className: 'clear', textContent: 'Clear all', onclick: () => { clearFilters(board); redraw(); } }));
  box.querySelector('.chips').replaceChildren(...list);
}
const keepFilters = (board) => { board.limit = 20; if (board.list) { you.filters[board.id] = { ...board.filters, words: '' }; save(); } };
const clearFilters = (board) => { Object.assign(board.filters, { ...NO_FILTERS, words: board.filters.words, kinds: [], fields: [], courses: [], places: [], degrees: [] }); keepFilters(board); };
/** What would make these results better. The home state changes most, so it can be picked right here. */
function drawNudge(board) {
  const box = $(`${board.id}nudge`), text = board.nudge().filter(Boolean).join(' '), needs = board.id === 'main' && !you.state;
  if (needs && box.classList.contains('needs')) return;
  box.classList.toggle('needs', needs); if (!needs) { if (box.dataset.text === text) return; box.dataset.text = text; box.replaceChildren(...(text ? [el('details', { className: 'know', open: innerWidth > 760 }, el('summary', { textContent: 'What to know about these results' }), el('p', { textContent: text }))] : []), ...(board.id === 'neet' ? [el('button', { type: 'button', className: 'link', textContent: 'See Karnataka and Maharashtra', onclick: () => { [...$('neetout').querySelectorAll('.tabs button')].at(-1)?.click(); $('stateseats').scrollIntoView(); } })] : [])); return; }
  const pick = $('mainstate').cloneNode(true); pick.removeAttribute('id'); pick.value = ''; pick.onchange = () => { const from = $('mainstate'); from.value = pick.value; from.dispatchEvent(new Event('change')); $('mainfor').focus({ preventScroll: true }); };
  box.replaceChildren(el('label', {}, el('b', { textContent: 'Which state did you pass Class 12 in?' }), ' NITs keep half their seats for their own state, so these results are missing some of yours until you choose. ', pick), ...(text ? [` ${text}`] : []));
}
/** Results open on the full list. The best options are one tap away, and on a phone the dates get a part of their own. */
const PARTS = [['all', 'Every course'], ['best', 'Best options'], ['more', 'Dates and more']];
function drawTabs(id) {
  const out = $(`${id}out`); document.body.dataset.tab ??= 'all'; if (out.querySelector('.tabs')) return;
  const box = el('div', { className: 'tabs', role: 'group', ariaLabel: 'Parts of your results' }, ...PARTS.map(([k, t]) => { const b = pressed(el('button', { type: 'button', textContent: id === 'vit' && k === 'all' ? 'Every branch' : t, onclick: () => { document.body.dataset.tab = k; for (const x of box.children) pressed(x, x === b); if (box.getBoundingClientRect().top <= 0) box.scrollIntoView(); for (const n of k === 'more' ? $('extra').children : out.children) if (k === 'more' || box.compareDocumentPosition(n) & 4) move(n, { opacity: [0, 1], transform: ['translateY(10px)', 'none'] }, { duration: 260 }); } }), document.body.dataset.tab === k); return b; }));
  out.querySelector('.nudge').after(box); box.before(el('div', { className: 'acts' }, boards[id] ? el('button', { type: 'button', className: 'main build', onclick: () => openBuilder(boards[id]) }, icon('list'), el('span', {}, 'Build my list', el('span', { className: 'wide', textContent: ' for me' }))) : null, shareBox(id)));
}
/** Your ranks and category for one exam, ready to go in a link, and the same thing in words. */
function inLink(id) { const q = new URLSearchParams(); if (boards[id]?.one || id === 'vit') q.set('rank', you[id]); else for (const k of JEE_RANKS) if (ranksFor(id)[k]) q.set(k, ranksFor(id)[k]); for (const k of SHARED[id]) if (you[k]) q.set(k, you[k] === true ? 1 : you[k]); return q; }
const whatsIn = (id) => [boards[id] ? boards[id].rank() : `rank ${num(you.vit)}`, ...SHARED[id].filter((k) => you[k]).map((k) => { const b = $(k === 'category' || k === 'state' || k === 'female' || k === 'pwd' ? id + k : k); return b.type === 'checkbox' ? b.parentNode.textContent.trim().replace('Include ', '') : b.selectedOptions[0]?.textContent; })].filter(Boolean).join(', ');
/** A link that shows someone else these results. It says what's in it before you send it. */
function shareBox(id) {
  const box = el('details', { className: 'sharer' }, el('summary', {}, icon('share'), el('span', {}, 'Share', el('span', { className: 'wide', textContent: ' these results' })))), says = el('p');
  const link = () => `${at(`${SLUGS[id]}/`)}#see?${inLink(id)}`;
  box.ontoggle = () => { if (!box.open) return; says.textContent = `Anyone with the link can see: ${whatsIn(id)}. Your list and other exams aren't in it.`; };
  box.append(says, el('button', { type: 'button', className: 'second', textContent: 'Share the link', onclick: () => shareThis(HOME, link()) }), ...(boards[id] ? [' ', el('button', { type: 'button', className: 'second', textContent: 'Make a picture', onclick: () => openCard(boards[id]) }), ' ', el('a', { className: 'second', href: `#summary/${id}`, textContent: 'Send to your parents' })] : [])); return box;
}
/** Shows the picture first, so you see exactly what you'd be sending. Your rank is only on it if you tick the box. */
async function openCard(board) {
  const box = $('cardbox'), shown = el('img', { alt: `Your best ${board.name} options as a picture`, width: 1080, height: 1350 }), tick = el('input', { type: 'checkbox' }), go = el('button', { type: 'button', className: 'main', textContent: 'Send it' }), keep = el('a', { className: 'second', textContent: 'Save the picture', download: 'my-colleges.png' }); let file, url = '';
  const paint = async () => {
    const n = board.all.filter((o) => o.band === 'safe').length; file = await drawCard({ exam: board.name, rank: tick.checked ? board.rank().replace(/rank /, '') : '', more: n ? `${num(n)} safe ${n === 1 ? 'course' : 'courses'} in all` : 'See what yours could get', picks: board.picks.map((o) => ({ college: proper(o.institute), course: o.course, chance: bandName(board.id, o.band) })) });
    if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(file); shown.src = keep.href = url; go.hidden = !navigator.canShare?.({ files: [file] });
  };
  if (!board.picks?.length) { toast('There\'s nothing close to your rank to show yet'); return; }
  const shut = () => { box.close(); URL.revokeObjectURL(url); }; tick.onchange = paint; await paint();
  go.onclick = async () => { try { await navigator.share({ files: [file], text: `See what your rank could get you: ${at(`${SLUGS[board.id]}/`)}` }); usage.saw('shared', { what: 'picture' }); } catch (e) { if (e.name !== 'AbortError') toast('That didn\'t work. Save the picture and send it yourself.'); } }; keep.onclick = () => usage.saw('shared', { what: 'saved picture' });
  box.replaceChildren(el('header', {}, el('h2', { id: 'cardtitle', textContent: 'Your picture' }), el('button', { type: 'button', className: 'shut', textContent: 'Close', onclick: shut })), el('div', { className: 'body' }, shown, el('label', { className: 'tick' }, tick, 'Show my rank on it'), el('div', { className: 'links' }, go, keep)));
  box.onclick = (e) => { if (e.target === box) shut(); }; box.showModal(); move(box, { opacity: [0, 1], transform: ['translateY(24px)', 'none'] }, { duration: 300 });
}
/** Asks for a home city once. It stays in this browser. */
function askHome(then) {
  const box = $('cardbox'), pick = el('select', {}, el('option', { value: '', textContent: 'Choose a city' }), ...Object.keys(CITIES).map((c) => el('option', { textContent: c }))), shut = () => box.close(); pick.value = you.home || '';
  pick.onchange = () => { you.home = pick.value; save(); homeCity(); shut(); if (you.home) then?.(); };
  box.replaceChildren(el('header', {}, el('h2', { id: 'cardtitle', textContent: 'Where\'s home?' }), el('button', { type: 'button', className: 'shut', textContent: 'Close', onclick: shut })), el('div', { className: 'body' }, el('label', {}, el('b', { textContent: 'Your city, or the nearest one here' }), pick), el('p', { className: 'fineprint', textContent: 'We show how far each college is in a straight line, so the journey will be longer. Your city stays in this browser.' })));
  box.onclick = (e) => { if (e.target === box) shut(); }; box.showModal();
}
function homeCity() { $('homecity').replaceChildren(el('b', { textContent: 'Home city: ' }), you.home || 'not added', ' ', el('button', { type: 'button', className: 'link', textContent: you.home ? 'Change' : 'Add it', onclick: () => askHome() })); }
/** One page for the family: the list, the costs and the dates, in plain words. It opens from a link on their phone, or here before you send it. */
async function drawSummary(exam) {
  const box = $('summarybody'), board = boards[exam]; if (!board?.has()) { box.replaceChildren(el('p', {}, el('a', { href: examHref(SITE || 'main'), textContent: 'Add a rank first' }), ', then come back for the page you can send.')); return; }
  let every; try { const d = await loadWhole(board.file); await loadPlaces(); board.all = board.find(d); every = catalog(exam, d); } catch { box.replaceChildren(offline()); return; }
  const mineKeys = you[board.list].filter((k) => every.some((o) => o.key === k)), codes = family || mineKeys.map(shortCode), open = new Map(board.all.map((o) => [shortCode(o.key), o])), any = new Map(every.map((o) => [shortCode(o.key), o])), mine = codes.map((c) => open.get(c) || any.get(c)).filter(Boolean), listed = new Set(mine.map((o) => o.key));
  const of = (bands, n) => { const seen = new Set(); return order(board.all.filter((o) => bands.includes(o.band) && !listed.has(o.key)), 'hard').filter((o) => !seen.has(o.institute) && seen.add(o.institute)).slice(0, n); }, info = about(exam), dates3 = coming(today(), exam).slice(0, 5), paid = board.all.some((o) => o.fee), chance = (o) => (o.best ? bandName(exam, o.band) || 'Very unlikely' : 'Not open to this rank');
  const rows = (l, tag = 'ul') => el(tag, { className: `plain${tag === 'ol' ? ' counted' : ''}` }, ...l.map((o) => el('li', {}, el('div', {}, el('b', { textContent: proper(o.institute) }), el('small', { textContent: [o.course, info(o.institute).place, paid ? feeText(o) || 'Fee not listed' : ''].filter(Boolean).join(', ') })), el('span', { className: `tag ${o.band || ''}`, textContent: chance(o) }))));
  const part = (title, ...kids) => el('section', {}, el('h2', { textContent: title }), ...kids), safe = of(['safe'], mine.length ? 4 : 6), hope = of(['close', 'reach', 'good'], 4);
  const fees = mine.filter((o) => o.fee).map((o) => [(o.low || o.fee) * 4, o.fee * 4]), least = Math.min(...fees.map((f) => f[0])), dearest = Math.max(...fees.map((f) => f[1])), sure = mine.filter((o) => o.band === 'safe').length;
  const q = inLink(exam); if (mine.length) q.set('list', codes.join('.')); const link = `${at(`${SLUGS[exam]}/`)}#family?${q}`;
  const words = () => `${mine.length ? 'My college list' : 'My college options'} for ${board.name} ${board.rank()}\n\n${(mine.length ? mine : [...safe, ...hope]).slice(0, 16).map((o, i) => `${i + 1}. ${proper(o.institute)}, ${o.course} (${chance(o)})`).join('\n')}${mine.length > 16 ? `\nand ${mine.length - 16} more` : ''}\n\nFees, chances and dates:\n${link}`;
  const send = family ? [] : [el('div', { className: 'sendbox' }, el('h2', { textContent: 'Send it to your parents' }), el('p', { textContent: `They only need the link, not an account. Anyone with it can see: ${whatsIn(exam)}${mine.length ? `, and the ${mine.length} ${mine.length === 1 ? 'choice' : 'choices'} on your list, in order` : ''}. Your notes and other exams aren't in it.` }),
    el('div', { className: 'links' }, el('a', { className: 'main', href: `https://wa.me/?text=${encodeURIComponent(words())}`, target: '_blank', rel: 'noopener noreferrer', textContent: 'Send on WhatsApp', onclick: () => usage.saw('shared', { what: 'family on WhatsApp' }) }), el('button', { type: 'button', className: 'second', textContent: 'Share the link', onclick: () => shareThis('My college list', link) }), el('button', { type: 'button', className: 'second', textContent: 'Copy the message', onclick: async (e) => { try { await navigator.clipboard.writeText(words()); toast('Copied'); usage.saw('shared', { what: 'family message' }); } catch { toast('Couldn\'t copy. Try Share the link.'); } } })),
    mine.length ? '' : el('p', { className: 'fineprint' }, 'Your list is empty, so this only has suggestions. ', el('button', { type: 'button', className: 'link', textContent: 'Build my list for me', onclick: () => openBuilder(board) })), el('p', { className: 'fineprint', textContent: 'Below is what they\'ll see.' }))];
  box.replaceChildren(...send, el('p', { className: 'lead', textContent: `${family ? 'Someone shared this with you. It\'s for' : 'For'} ${board.name} ${board.rank()}, going by the closing ranks of ${short(board.id) ? '2025 and' : '2024 to'} 2026.` }),
    ...(mine.length ? [part('The list, in order', el('p', { textContent: `Counselling goes down this list and gives the first seat that's open. ${sure ? `${sure} of the ${mine.length} ${sure === 1 ? 'is' : 'are'} safe.` : 'None of these is safe yet, so it needs a few safer choices.'}` }), rows(mine, 'ol'))] : []),
    ...(fees.length ? [part('What it could cost', el('p', {}, el('strong', { textContent: least === dearest ? rupees(least) : `${rupees(least)} to ${rupees(dearest)}` }), ` in ${mine.some((o) => o.tuition) ? 'tuition' : 'fees'} for four years, going by 2026-27 fees${fees.length < mine.length ? ` for ${fees.length} of the ${mine.length} choices. We don't have the rest` : ''}. The hostel, food and travel are extra, and most colleges raise their fees each year.`))] : []),
    ...(safe.length ? [part(mine.length ? 'Safe choices that aren\'t on the list' : 'Safe choices', rows(safe))] : []), ...(hope.length ? [part(mine.length ? 'Others worth trying for' : 'Worth trying for', rows(hope))] : []),
    part('What the words mean', el('p', { textContent: `Safe means seats like it nearly always stayed open a year later. ${bandName(exam, 'good')} is less sure, Either way could go either way, and Reach is a long shot. None of them is a promise.` })),
    ...(FEES[exam] ? [part(FEES[exam].title, ...feeTable(exam))] : []),
    ...(dates3.length ? [part('Dates to remember', el('ul', {}, ...dates3.map((d) => el('li', {}, el('b', { textContent: dates(d) }), `: ${d.what}${d.note === 'Planned' ? ' (planned)' : ''}`))))] : []),
    part('Worth asking every college', el('ul', {}, ...['What will the whole course cost, with the hostel and food?', 'What do you get back if you leave after paying?', 'How many students in this course found work last year, and what was the middle salary?', 'Is the hostel guaranteed in the first year?'].map((textContent) => el('li', { textContent })))),
    el('div', { className: 'links' }, el('button', { type: 'button', className: 'second', textContent: 'Print or save as PDF', onclick: () => print() }), family ? el('a', { className: 'second', href: '#', textContent: 'See every college for this rank' }) : ''),
    el('p', { className: 'fineprint', textContent: `Made with Collego on ${dayMonth(today(), true)}. Collego isn't run by any exam or counselling body. Check the official site before you decide.` }));
}
function drawBranches() {
  if ($('branchlist').childElementCount) return;
  $('branchlist').append(...BRANCHES.map(([id, title, study, work, suits, watch]) => el('details', { className: 'branch2' }, el('summary', {}, icon({ mbbs: 'steth', bds: 'tooth' }[id] || FIELD_ICONS[id] || 'pen'), title), el('dl', {}, ...[['What you study', study], ['Where it can lead', work], ['You might like it if', suits], ['Before you choose', watch]].flatMap(([t, d]) => [el('dt', { textContent: t }), el('dd', { textContent: d })])))));
}
/** Something due soon for this exam, right where you'll see it. */
function drawDue() {
  const now = today(), soon = new Date(Date.parse(now) + 10 * 864e5).toISOString().slice(0, 10), next = coming(now, SITE).find((d) => d.end >= now && d.start <= soon); if (!next) return;
  $(SITE).querySelector('form').after(el('p', { className: 'due' }, icon('calendar'), el('span', {}, el('b', { textContent: next.what }), ` ${dates(next)}, ${away(next, now)}. `, el('a', { href: '#dates', textContent: 'All dates and reminders' }))));
}
/** One tap to say if the results helped, then what was missing. Only there when we can hear the answer. The words go on their own, so they can't be matched to a visit. */
const MISSING = ['My exam or state', 'A college or course', 'Fees', 'Some numbers look wrong', 'It was hard to follow', 'It was slow'];
function helped(id) {
  if (!usage.counted || usage.refused() || $(`${id}out`).querySelector('.helped')) return;
  const box = el('div', { className: 'helped', role: 'group', ariaLabel: 'Did this help?' }, el('span', { textContent: 'Did this help?' }), ...['Yes', 'Not really'].map((t) => el('button', { type: 'button', className: 'second', textContent: t, onclick: () => { usage.saw('helped', { exam: id, answer: t }); more(t); } }))); $(`${id}rows`).after(box);
  function more(answer) {
    const words = el('textarea', { rows: 3, maxLength: 300, placeholder: answer === 'Yes' ? 'Anything you\'d add or change?' : 'What were you looking for?' }), picks = el('div', { className: 'picks' }, ...MISSING.map((t) => el('label', {}, el('input', { type: 'checkbox', value: t }), el('span', { textContent: t })))); words.setAttribute('aria-label', 'In your own words');
    const form = el('form', { className: 'tellus' }, el('b', { textContent: answer === 'Yes' ? 'Good to hear. What would make it better?' : 'Sorry about that. What was missing?' }), picks, words, el('small', { textContent: 'We can\'t tell who you are, so please leave out your name and number.' }), el('p', { className: 'links' }, el('button', { className: 'second', textContent: 'Send' }), el('button', { type: 'button', className: 'link', textContent: 'No thanks', onclick: () => done('Thanks for telling us.') })));
    const done = (t) => { box.replaceChildren(el('span', { textContent: t, tabIndex: -1 }), ...(answer === 'Yes' ? [el('a', { href: '#support', textContent: 'Support us' })] : [])); box.firstChild.focus({ preventScroll: true }); };
    form.onsubmit = (e) => { e.preventDefault(); const ticked = [...picks.querySelectorAll(':checked')].map((i) => i.value), said = usage.plainWords(words.value); if (!ticked.length && !said) { words.focus(); return; } usage.alone('feedback', { exam: id, answer, missing: ticked, words: said }); done('Sent. Thank you.'); };
    box.replaceChildren(form); picks.querySelector('input').focus({ preventScroll: true });
  }
}
/* ---------- on the home screen ---------- */
/** Phones that can install the site say so with an event, which we keep. iPhones have no way to ask, so they get told how. */
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, apple = /iPhone|iPad/.test(navigator.userAgent), hushed = kept2('collego-noinstall'); let asker = null;
function kept2(name) { return { get: () => { try { return localStorage.getItem(name); } catch { return '1'; } }, set: (v) => { try { localStorage.setItem(name, v); } catch { /* private browsing */ } } }; }
async function install() { if (!asker) return; const e = asker; asker = null; usage.saw('install asked'); e.prompt(); const { outcome } = await e.userChoice; if (outcome === 'accepted') usage.saw('installed'); document.querySelectorAll('.athome').forEach((n) => n.remove()); $('install').hidden = true; }
/** Offered once there's something worth coming back to: a saved choice. Saying no is remembered. */
function athome() {
  if (installed || innerWidth > 760 || hushed.get() || !(asker || apple) || !LISTS.some((l) => you[l.list].length)) return null;
  const box = el('div', { className: 'athome' }, icon('save'), el('p', {}, el('b', { textContent: 'Keep Collego on your home screen' }), el('span', { textContent: apple ? 'Tap the Share button in your browser, then Add to Home Screen.' : 'It opens like an app, and your list works with no signal.' })), ...(apple ? [] : [el('button', { type: 'button', className: 'second', textContent: 'Add it', onclick: install })]), el('button', { type: 'button', className: 'link', textContent: 'No thanks', onclick: () => { hushed.set('1'); box.remove(); } })); return box;
}
/** Where the data comes from, one table for each kind. */
function drawSources() {
  if ($('sourcelist').childElementCount) return;
  $('sourcelist').append(...SOURCES.map(([title, rows]) => el('section', {}, el('h2', { textContent: title }), el('ul', { className: 'sources' }, ...rows.map(([what, who, href, covers, how]) => el('li', {}, el('b', { textContent: what }), el('span', { className: `how ${how}`, textContent: STANDING[how] }), el('p', {}, 'From ', href ? el('a', { href, target: '_blank', rel: 'noopener', textContent: who }) : who, `. ${covers}.`)))))));
}
/** Asks what matters, shows a list as you answer, and only saves what you leave ticked. */
async function openBuilder(board) {
  const box = $('drawer'), id = board.id; try { const d = await loadWhole(board.file); await loadPlaces(); board.all = board.find(d); } catch { toast('The course list didn\'t load. Check your connection.'); return; }
  const info = about(id), open = board.all.filter((o) => o.band), want = { fields: [...board.filters.fields], places: [...board.filters.places], fee: board.filters.fee || 0, aim: 'even', by: 'hard', size: 16, most: 2 }, dropped = new Set(), had = you[board.list];
  if (!open.length) { toast('There\'s nothing near your rank to build from'); return; }
  const tally = (f) => { const m = new Map(); for (const o of open) { const v = f(o); if (v) m.set(v, (m.get(v) || 0) + 1); } return [...m].sort((a, b) => b[1] - a[1]); }, fields = tally((o) => o.field), wheres = tally((o) => info(o.institute).place).map(([w]) => w).sort();
  const preview = el('div', { className: 'preview', ariaLive: 'polite' }), add = el('button', { type: 'button', className: 'main' }), shut = () => box.close();
  let picks = []; const kept = () => picks.filter((o) => !dropped.has(o.key));
  const tell = () => { const n = kept().length; add.textContent = n ? `Add ${n === 1 ? 'this one' : `these ${n}`} to My list` : 'Nothing to add'; add.disabled = !n; };
  const work = () => {
    const fit = narrow(open, { ...NO_FILTERS, fields: want.fields, places: want.places, fee: want.fee, courses: board.filters.courses.filter(() => !want.fields.length), kinds: board.filters.kinds, degrees: board.filters.degrees, nirf: board.filters.nirf }, info);
    picks = pickList(fit, { ...want, had, about: info }); const n = Object.fromEntries(BANDS.map((b) => [b.id, picks.filter((o) => o.band === b.id).length]));
    preview.replaceChildren(el('h3', { textContent: picks.length ? `Your list: ${picks.length} ${picks.length === 1 ? 'choice' : 'choices'}` : 'Nothing fits all of that' }), ...(picks.length ? [el('p', { textContent: `${BANDS.filter((b) => n[b.id]).map((b) => `${n[b.id]} ${bandName(id, b.id).toLowerCase()}`).join(', ')}. ${n.safe ? '' : 'None of them is safe, so widen your answers if you can. '}Untick any you don't like.` }), el('ul', {}, ...picks.map((o) => el('li', {}, el('label', {}, el('input', { type: 'checkbox', checked: !dropped.has(o.key), onchange: (e) => { if (e.target.checked) dropped.delete(o.key); else dropped.add(o.key); tell(); } }), el('span', {}, el('b', { textContent: proper(o.institute) }), el('small', { textContent: [o.course, info(o.institute).place, id === 'advanced' ? '' : feeText(o)].filter(Boolean).join(', ') })), el('span', { className: `tag ${o.band}`, textContent: bandName(id, o.band) })))))] : [el('p', { textContent: had.length && fit.length ? 'Everything that fits is already on your list.' : 'Try more subjects, more places or a bigger budget.' })])); tell();
  };
  const set = (title, ...kids) => el('section', {}, el('h3', { textContent: title }), ...kids);
  const one = (k, all) => el('div', { className: 'picks' }, ...all.map(([v, t]) => el('label', {}, el('input', { type: 'radio', name: `b-${k}`, checked: want[k] === v, onchange: () => { want[k] = v; work(); } }), el('span', { textContent: t }))));
  const many = (k, all) => el('div', { className: 'picks' }, ...all.map(([v, t]) => el('label', {}, el('input', { type: 'checkbox', checked: want[k].includes(v), onchange: (e) => { want[k] = e.target.checked ? [...want[k], v] : want[k].filter((x) => x !== v); work(); } }), el('span', { textContent: t }))));
  const where = el('select', { ariaLabel: `Add a ${whereWord(id).toLowerCase()}` }, el('option', { value: '', textContent: 'Anywhere' }), ...wheres.map((w) => el('option', { textContent: w }))), spots = el('div', { className: 'chips' }), drawSpots = () => { where.options[0].textContent = want.places.length ? 'Add another' : 'Anywhere'; spots.replaceChildren(...want.places.map((w) => { const b = el('button', { type: 'button', textContent: w, onclick: () => { want.places = want.places.filter((x) => x !== w); drawSpots(); work(); } }); b.setAttribute('aria-label', `Remove ${w}`); return b; })); };
  where.onchange = () => { if (where.value && !want.places.includes(where.value)) want.places.push(where.value); where.value = ''; drawSpots(); work(); }; drawSpots();
  const budgets = budgetsFor(open), ranked = open.some((o) => info(o.institute).nirf);
  const bys = [['hard', 'Hardest to get into'], ...(ranked ? [['nirf', 'NIRF rank']] : []), ...(budgets.length ? [['fee', 'Low fees']] : []), ...(you.home && open.some((o) => info(o.institute).km !== undefined) ? [['near', 'Close to home']] : [])];
  add.onclick = () => { const was = [...had], all = kept(); you[board.list] = was.length ? [...was, ...all.map((o) => o.key)] : all.map((o) => o.key); save(); drawCount(); shut(); usage.saw('list built', { exam: id, choices: usage.few(all.length), aim: want.aim, by: want.by }); if (document.body.dataset.page === 'summary') drawSummary(id); else if (document.body.dataset.page === 'list') drawList(); else location.hash = 'list'; toast(`Added ${all.length} to My list`, () => { you[board.list] = was; save(); drawCount(); if (document.body.dataset.page === 'list') drawList(); }); };
  box.oncancel = null; box.onclick = (e) => { if (e.target === box) shut(); };
  box.replaceChildren(el('header', {}, el('h2', { id: 'drawertitle', textContent: 'Build my list' }), el('button', { type: 'button', className: 'shut', textContent: 'Close', onclick: shut })),
    el('div', { className: 'body builder' }, ...(fields.length > 1 ? [set(id === 'neet' ? 'Medical or dental?' : 'What would you like to study?', many('fields', fields.map(([f]) => [f, fieldName(f)])), el('p', { className: 'fineprint', textContent: 'Pick as many as you like. Leave it empty for any subject.' }))] : []), ...(wheres.length > 1 ? [set('Where?', where, spots)] : []), ...(budgets.length ? [set('Most you\'d pay a year', one('fee', [[0, 'Any'], ...budgets]), el('p', { className: 'fineprint', textContent: 'Fees without the hostel. Choosing an amount leaves out courses whose fee we don\'t know.' }))] : []),
      set('How safe?', one('aim', Object.entries(AIMS).map(([k, [t]]) => [k, t]))), ...(bys.length > 1 ? [set('What matters most?', one('by', bys))] : []), set('How many choices?', one('size', [[8, '8'], [16, '16'], [30, '30']])), set('Most from one college', one('most', [[1, '1'], [2, '2'], [99, 'Any number']])), preview),
    el('footer', {}, add));
  work(); if (!box.open) box.showModal(); move(box, { transform: [innerWidth > 760 ? 'translateX(100%)' : 'translateY(100%)', 'none'] }, { duration: 380 });
}
function draw(board, fresh = false) {
  const { id } = board, list = narrow(board.all.filter((o) => o.band), board.filters, about(id));
  const tally = Object.fromEntries(BANDS.map((c) => [c.id, list.filter((o) => o.band === c.id).length]));
  if (board.band !== 'all' && !tally[board.band]) board.band = list.length ? BANDS.find((c) => tally[c.id]).id : board.band || 'safe';
  $(`${id}for`).textContent = `${num(list.length)} ${list.length === 1 ? 'course' : 'courses'} for ${board.name} ${board.rank()}`;
  drawNudge(board); drawTabs(id); drawReport(board);
  const bands = $(`${id}bands`);
  if (!bands.childElementCount) bands.append(...[...BANDS, { id: 'all' }].map((c) => { const b = el('button', { type: 'button', onclick: () => { board.band = c.id; board.limit = 20; draw(board); } }, el('b', { textContent: '0' }), bandName(id, c.id) || 'All of them'); b.dataset.band = c.id; return b; }));
  for (const b of bands.children) { const n = b.dataset.band === 'all' ? list.length : tally[b.dataset.band]; b.disabled = !n; pressed(b, b.dataset.band === board.band); count(b.firstChild, n); }
  $(`${id}note`).textContent = !list.length ? '' : list.meant ? `Showing results for “${list.meant}”.` : board.band === 'all' ? 'Every course you have some chance at, from reaches to safe ones.' : board.notes[board.band];
  $('status').textContent = $(`${id}for`).textContent; markExtra();
  toolbar(board, $(`${id}tools`), () => draw(board), Object.keys(SORTS).filter((k) => k !== 'near' || !single(id)), true); drawQuick(board); // too few of the other exams' colleges have a known spot on the map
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

/* ---------- the prediction in short ---------- */
const lastGuess = {}; // the range of ranks your marks gave, so the prediction can show both ends of it
/** Your rank, and one either side of it: the ends of the range your marks gave, or a fifth better and worse. */
function either(exam, rank) {
  const g = lastGuess[exam], own = g && g.use === rank && g.rank[0] < g.rank[1];
  return own ? [[g.rank[0], 'At best, from your score'], [rank, 'The middle, which we use'], [g.rank[1], 'At worst, from your score']] : [[roughly(rank * .8), 'If it were a fifth better'], [rank, 'Your rank'], [roughly(rank * 1.2), 'If it were a fifth worse']];
}
/** One bar for each rank, so you can see how much is riding on it. */
function swings(rows, unit) {
  const most = Math.max(1, ...rows.map((r) => r.n));
  return el('div', { className: 'panel swings' }, el('h3', { textContent: 'If your rank moves' }), ...rows.map((r, i) => { const bar = el('i'); bar.style.width = `${r.n / most * 100}%`; return el('div', { className: i === 1 ? 'swing yours' : 'swing' }, el('span', {}, el('b', { textContent: `Rank ${num(r.rank)}` }), el('small', { textContent: r.text })), el('span', { className: 'long' }, bar), el('span', { className: 'howmany' }, el('b', { textContent: num(r.n) }), ` ${unit}`)); }));
}
const isOpen = (o, round) => o.pools.some((p) => (round ? p.first : p.closing[2]) >= p.rank);
/** The parts of the results people ask about first: the best they can count on in each subject, and how much could change. */
function drawReport(board) {
  const { id, all } = board, box = $(`${id}report`), partial = id === 'tnea' || (SPLIT.includes(board.file) && !board.data.whole), key = JSON.stringify([kept(), lastGuess[id], partial, board.filters], (k, v) => (k.endsWith('list') || k === 'notes' ? 0 : v));
  if (box.dataset.key === key) return; box.dataset.key = key;
  const groupOf = (o) => (id === 'neet' ? `${o.course}|${{ iit: 1, nit: 0, other: 2 }[o.kind]}` : o.field), names = [...new Set(all.map(groupOf))].filter((k) => k !== 'other' && k !== 'Other');
  const best = (k, bands) => order(all.filter((o) => groupOf(o) === k && bands.includes(o.band)), 'hard')[0];
  const picks = names.map((k) => [k, best(k, ['safe']), best(k, ['close', 'reach'])]).filter(([, a, b]) => a || b).sort((a, b) => (a[1]?.best.closing[2] || 1e9) - (b[1]?.best.closing[2] || 1e9)).slice(0, 7);
  board.picks = picks.map(([, a, b]) => a || b).slice(0, 5);
  const seat = (o, none) => (o ? el('a', { href: collegeLink(id, o.institute) }, el('b', { textContent: proper(o.institute) }), el('small', { textContent: id === 'neet' ? `Closed at ${num(o.best.closing[2])}` : `${o.course}, closed at ${num(o.best.closing[2])}` })) : el('span', { className: 'none', textContent: none }));
  const main = ranksFor(board.one ? 'main' : id), rank = board.one ? you[id] : main.category || main.crl || main.pwd || main.openpwd;
  const rows = either(id, rank).map(([r, text]) => { const open = (r === rank ? all : board.find(board.data, r / rank)).filter((o) => isOpen(o)); return { rank: r, text, n: open.length }; });
  const open = all.filter((o) => isOpen(o)), first = all.filter((o) => isOpen(o, true)), kinds = Object.entries(board.said || board.kinds).map(([k, t]) => [t, new Set(open.filter((o) => o.kind === k).map((o) => o.institute)).size]).filter(([, n]) => n);
  box.replaceChildren(
    ...(picks.length ? [el('div', { className: 'panel bests' }, el('h3', { textContent: 'Your best options' }), el('p', { className: 'guide2' }, el('a', { href: '#branches', textContent: 'What each one is like' })), el('table', {}, el('thead', {}, el('tr', {}, ...[id === 'neet' ? 'Seat' : 'Subject', 'Best safe choice', 'Worth a try above it'].map((t) => el('th', { scope: 'col', textContent: t })))),
      el('tbody', {}, ...picks.map(([k, a, b]) => el('tr', {}, el('th', { scope: 'row' }, icon(id === 'neet' ? (k.startsWith('MBBS') ? 'steth' : 'tooth') : FIELD_ICONS[k] || 'pen'), el('span', { textContent: id === 'neet' ? NEET_ROWS[k]?.[0] || k.split('|')[0] : fieldName(k) })), el('td', {}, seat(a, 'Nothing safe')), el('td', {}, seat(b, 'Nothing close')))))))] : []),
    swings(rows, 'courses open'),
    el('div', { className: 'panel rounds' }, el('h3', { textContent: 'How 2026 went at this rank' }), ...(partial ? [] : [el('p', {}, el('b', { textContent: num(first.length) }), ` ${first.length === 1 ? 'course was' : 'courses were'} open in round 1.`)]), el('p', {}, el('b', { textContent: num(open.length) }), ` were open by the last round${!partial && open.length > first.length ? `, so waiting helped with ${num(open.filter((o) => !isOpen(o, true)).length)}` : ''}.`),
      ...(id === 'main' && special ? [el('p', {}, el('b', { textContent: num(all.filter((o) => !isOpen(o) && o.pools.some((p) => special.get(p.at)?.[0] >= p.rank)).length) }), ' more opened up in CSAB\'s special rounds after that.')] : []),
      ...(kinds.length > 1 ? [el('p', { textContent: `Those were at ${kinds.map(([t, n]) => `${num(n)} ${{ NITs: n === 1 ? 'NIT' : 'NITs', IIITs: n === 1 ? 'IIIT' : 'IIITs', Others: n === 1 ? 'other college' : 'other colleges' }[t] || (t.startsWith('AIIMS') ? t : t.toLowerCase())}`).join(', ').replace(/, ([^,]*)$/, ' and $1')}${id === 'neet' ? ' colleges' : ''}.` })] : [])),
    el('div', { className: 'panel starter' }, el('h3', { textContent: 'Not sure where to begin?' }), el('p', { textContent: 'Tell us what you want to study, what you can pay and how safe you\'d like to play it. We\'ll suggest a list, and you choose what to keep.' }), el('button', { type: 'button', className: 'second', textContent: 'Build my list for me', onclick: () => openBuilder(board) })));
}

/* ---------- courses and filters ---------- */
const DEGREES = (list) => [...new Set(list.map((o) => o.degree))].filter((d) => /year/.test(d)).sort();
/** Round amounts that split these courses' fees, to pick a budget from. */
function budgetsFor(list) { const paid = [...new Set(list.map((o) => o.fee).filter(Boolean))]; return [50000, 100000, 150000, 200000, 250000].filter((v) => paid.some((f) => f <= v) && paid.some((f) => f > v)).map((v) => [v, v < 100000 ? rupees(v) : `₹${v / 100000} lakh`]); }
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
  const tree = el('div', { className: 'tree' }), find = el('input', { type: 'search', maxLength: 80, placeholder: 'Find a course, like data science' }); find.setAttribute('aria-label', 'Find a course');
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
    const state = el('select', {}, el('option', { value: '', textContent: `Add a ${whereWord(exam).toLowerCase()}` }), ...where.map((w) => el('option', { textContent: w }))); state.setAttribute('aria-label', `Add a ${whereWord(exam).toLowerCase()}`);
    const picked = el('div', { className: 'chips' }), drawPicked = () => picked.replaceChildren(...f.places.map((w) => { const b = el('button', { type: 'button', textContent: w, onclick: () => { flip('places', w, false); drawPicked(); result(); } }); b.setAttribute('aria-label', `Remove ${w}`); return b; }));
    state.onchange = () => { if (state.value) flip('places', state.value, true); state.value = ''; drawPicked(); result(); }; drawPicked();
    const top = el('div', { className: 'picks' }, ...[[0, 'Any'], [25, 'Top 25'], [50, 'Top 50'], [100, 'Top 100']].map(([v, t]) => { const input = el('input', { type: 'radio', name: 'nirf', checked: f.nirf === v, onchange: () => { f.nirf = v; result(); } }); return el('label', {}, input, el('span', { textContent: t })); }));
    body.replaceChildren(set('Courses', find, tree), ...(kinds.length > 1 ? [set('Type of college', pills('kinds', kinds))] : []), ...(where.length > 1 ? [set(whereWord(exam), state, picked)] : []), ...(offered.some((o) => o.fee) ? [set('Most you\'d pay a year', el('div', { className: 'picks' }, ...[[0, 'Any'], ...budgetsFor(offered)].map(([v, t]) => el('label', {}, el('input', { type: 'radio', name: 'fee', checked: (f.fee || 0) === v, onchange: () => { f.fee = v; result(); } }), el('span', { textContent: t })))), el('p', { className: 'fineprint', textContent: `${offered.some((o) => o.tuition) ? 'Tuition' : 'Fees'} for a year, without the hostel. Choosing an amount leaves out courses whose fee we don't know.` }))] : []), ...(ranked ? [set('NIRF rank', top)] : []), ...(degrees.length > 1 ? [set('Degree', pills('degrees', degrees.map((d) => [d, d])))] : []));
    paintTree(); result();
  }
  const body = el('div', { className: 'body' }), close = el('button', { type: 'button', className: 'shut', textContent: 'Close', onclick: () => shut() });
  const shut = (apply) => { box.classList.add('going'); const a = move(box, { transform: ['none', innerWidth > 760 ? 'translateX(100%)' : 'translateY(100%)'] }, { duration: 220, easing: 'ease-in', fill: 'forwards' }), end = () => { box.close(); box.classList.remove('going'); a?.cancel(); if (apply) { board.filters = { ...f, words: board.filters.words }; keepFilters(board); drawWants(); usage.saw('filtered', { exam: board.id, kinds: board.filters.kinds.join(', '), subjects: board.filters.fields.join(', '), courses: usage.few(board.filters.courses.length), places: usage.few(board.filters.places.length), nirf: board.filters.nirf }); redraw(); } }; if (a) a.onfinish = end; else end(); };
  total.onclick = () => shut(true); box.oncancel = (e) => { e.preventDefault(); shut(); }; box.onclick = (e) => { if (e.target === box) shut(); };
  box.replaceChildren(el('header', {}, el('h2', { id: 'drawertitle', textContent: 'Courses and filters' }), close), body, el('footer', {}, total, reset));
  paint(); box.showModal(); move(box, { transform: [innerWidth > 760 ? 'translateX(100%)' : 'translateY(100%)', 'none'] }, { duration: 380 });
}
/** The button in each form that says which courses you're after. */
function drawWants() {
  for (const b of Object.values(boards)) { const f = b.filters, all = [...f.fields.map(fieldName), ...f.courses], n = $(`${b.id}want`); if (n) n.textContent = !all.length ? 'Any course' : all.length < 3 ? all.join(', ') : `${all[0]} and ${all.length - 1} more`; }
}

/** Works a board out and shows it. `go` moves down to the results, for when someone asked for them. */
/** Once there are results, the form folds into one line saying what they're for. "Change" brings it back, and it stays open until it's sent again. */
function foldForm(id, on) {
  const form = $(`${id}form`), home = $(id); let line = home.querySelector('.yourrank'); if (!line) form.before(line = el('div', { className: 'yourrank' }));
  if (on !== undefined) home.classList.toggle('folded', on); if (!home.classList.contains('folded')) return;
  const picked = [...form.querySelectorAll('select')].filter((s) => !s.closest('[data-mode], [hidden]') && s.value && s.selectedOptions[0]).map((s) => s.selectedOptions[0].textContent), ticks = [...form.querySelectorAll('.ticks input:checked')].map((i) => i.parentNode.textContent.trim().replace(/^Include /, 'with ').replace(/ \(.*\)$/, ''));
  const from = { marks: 'worked out from your marks', percentile: 'worked out from your percentile' }[mode(id)], text = boards[id] ? boards[id].rank() : `rank ${num(you.vit)}`;
  line.replaceChildren(el('p', {}, el('b', { textContent: text.charAt(0).toUpperCase() + text.slice(1) }), el('span', { textContent: [...picked, ...ticks, from].filter(Boolean).join(', ') })), el('button', { type: 'button', className: 'second', textContent: 'Change', onclick: () => { foldForm(id, false); (form.querySelector('.fields:not([hidden]) input') || form.querySelector('button')).focus(); } }));
}
async function results(board, go = false) {
  if (!board.has()) { $(`${board.id}out`).hidden = true; foldForm(board.id, false); return; }
  delete $(`${board.id}form`).dataset.step;
  try { [board.data] = await Promise.all([load(board.file), loadPlaces()]); board.all = board.find(board.data); } catch { $(`${board.id}out`).hidden = false; $(`${board.id}rows`).replaceChildren(offline()); return; }
  if (board.id === 'main' && !special) await loadSpecial(); const fresh = go || !board.shown; board.shown = true; $(`${board.id}out`).hidden = false; foldForm(board.id, fresh || undefined); draw(board, fresh);
  board.drawn = JSON.stringify(kept());
  if (go) countResults(board.id, board.rankNumber?.() || (board.one ? you[board.id] : you.ranks[`${board.id}-crl`] || you.ranks[`${board.id}-category`]), { safe: usage.few(board.all.filter((o) => o.band === 'safe').length), found: usage.few(board.all.filter((o) => o.band).length) });
  if (go) { const h = $(`${board.id}for`); h.focus({ preventScroll: true }); h.scrollIntoView(); }
  if (SPLIT.includes(board.file) && !board.data.whole) loadWhole(board.file).then((d) => { if (board.has()) { board.data = d; board.all = board.find(d); draw(board); } }, () => { /* the results still stand without the older years */ });
}
/** What people ask for: the exam, a wide band of ranks, and how they gave it. Category and state go separately, so they can't be put back together with the rest. */
function countResults(id, rank, more = {}) {
  helped(id);
  if (viewing) { usage.saw('opened shared results', { exam: id }); return; }
  usage.saw('results', { exam: id, ranks: usage.band(rank), gave: mode(id), ...more });
  usage.alone('category', { exam: id, category: { neet: you.neetcategory, kcet: you.kcetcategory, comedk: you.comedkcategory, mht: you.mhtcategory, tnea: you.tneacategory, keam: you.keamcategory, wbjee: you.wbjeecategory, vit: '' }[id] ?? you.category }); if (id === 'main') usage.alone('state', { state: you.state || 'not given' });
}
/** Something in a form changed. Results already on screen keep up with it. */
const timers = {}; // one each, because a JEE choice changes both the Main and Advanced boards
function changed(board) { save(); clearTimeout(timers[board.id]); timers[board.id] = setTimeout(() => { if (board.shown) results(board); }, 150); }

/* ---------- forms ---------- */
/** On a phone, a first visit asks for the rank, then for the category. Anyone whose rank we know gets the whole form. */
function stepTo(id, n, moved) {
  const form = $(`${id}form`); form.dataset.step = n; form.querySelector('.stepper span').textContent = `Step ${n} of 2`; form.querySelector('.stepper button').hidden = n === 1; form.querySelector('.main').textContent = n === 1 ? 'Next' : 'See my colleges';
  if (moved) { move(form, { opacity: [.3, 1], transform: [`translateX(${n === 2 ? 24 : -24}px)`, 'none'] }, { duration: 260 }); form.querySelector(n === 1 ? 'input[inputmode]:not([hidden] *)' : '.later select, select.later').focus({ preventScroll: true }); }
}
function stepped(id) {
  const form = $(`${id}form`), later = [...form.querySelectorAll('.ticks, .fields > label:not([data-mode]):has(select), .fields > .field')].filter((n) => !n.closest('[data-mode]')); if (innerWidth > 620 || boards[id].has() || !later.length) return;
  later.forEach((n) => n.classList.add('later')); form.querySelectorAll(':scope > .modes, [data-mode], .guesses').forEach((n) => { if (!n.closest('.modes') || n.matches('.modes')) n.classList.add('sooner'); });
  form.prepend(el('p', { className: 'stepper' }, el('span'), el('button', { type: 'button', className: 'link', textContent: 'Back', onclick: () => stepTo(id, 1, true) }))); stepTo(id, 1);
  new MutationObserver(() => { if (!form.dataset.step) form.querySelector('.main').textContent = 'See my colleges'; }).observe(form, { attributeFilter: ['data-step'] });
}
const mode = (exam) => $(`${exam}modes`)?.querySelector(':checked').value || 'rank';
const drawNudgeMode = (exam, value) => { $(`${exam}form`).dataset.how = value; };
function setMode(exam, value) {
  const radio = $(`${exam}modes`)?.querySelector(`[value="${value}"]`); if (!radio) return;
  radio.checked = true; $(`${exam}form`).querySelectorAll('[data-mode]').forEach((n) => { n.hidden = n.dataset.mode !== value; }); drawNudgeMode(exam, value);
  if (value !== 'rank') guess(exam); else $(`${exam}guess`).replaceChildren();
}
/** Reads a rank box, and says so right away if it can't be a rank. */
function rankIn(box, exam, oops) {
  const n = readRank(box.value, MOST[exam]), bad = Number.isNaN(n);
  box.toggleAttribute('aria-invalid', bad); if (bad) box.setAttribute('aria-invalid', 'true');
  if (oops) oops.textContent = bad ? `A rank is a whole number from 1 to ${num(MOST[exam])}.` : ''; return bad ? 0 : n;
}
function drawRanks(exam) {
  const c = you.category, boxes = [['crl', c === 'GEN' && !you.pwd ? 'All India rank' : 'Common rank', exam === 'main' ? 25000 : 9000]];
  if (c !== 'GEN') boxes.push(['category', `${c} rank`, exam === 'main' ? 7000 : 2500]);
  if (you.pwd) boxes.push(['pwd', `${c === 'GEN' ? '' : `${c} `}PwD rank`, exam === 'main' ? 400 : 150]);
  if (you.pwd && c !== 'GEN') boxes.push(['openpwd', 'Common PwD rank', exam === 'main' ? 1200 : 400]); // for OPEN (PwD) seats
  $(`${exam}ranks`).replaceChildren(...boxes.map(([key, text, sample]) => {
    const id = `${exam}-${key}`, box = el('input', { inputMode: 'numeric', placeholder: num(sample), maxLength: 9, value: you.ranks[id] ? num(you.ranks[id]) : '' });
    box.oninput = () => { you.ranks[id] = rankIn(box, exam, $(`${exam}oops`)); changed(boards[exam]); };
    box.onblur = () => { if (!box.hasAttribute('aria-invalid')) box.value = you.ranks[id] ? num(you.ranks[id]) : ''; };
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
tie('comedkcategory', 'comedkcategory', () => changed(boards.comedk)); tie('tneacategory', 'tneacategory', () => changed(boards.tnea));
for (const id of ['keam', 'wbjee']) for (const k of ['category', 'from', 'tfw']) tie(id + k, id + k, () => changed(boards[id]));
$('mhtcategory').append(...Object.entries(MHT_GROUPS).map(([value, textContent]) => el('option', { value, textContent })));
for (const k of ['mhtcategory', 'mhtarea', 'mhtfemale', 'mhttfws']) tie(k, k, () => changed(boards.mht));
for (const id of ['neet', 'kcet', 'comedk', 'mht', 'tnea', 'keam', 'wbjee', 'vit']) {
  const box = $(`${id}rank`), show = () => { box.value = you[id] ? num(you[id]) : ''; }; show();
  box.oninput = () => { you[id] = rankIn(box, id, $(`${id}oops`)); if (id === 'vit') { save(); if (!$('vitout').hidden) drawVit(); } else changed(boards[id]); }; box.onblur = () => { if (!box.hasAttribute('aria-invalid')) show(); };
}
for (const [id, b] of Object.entries(boards)) {
  b.placeholder = 'Search college, course or place';
  const want = el('button', { type: 'button', className: 'want', id: `${id}want`, onclick: async () => { await loadPlaces(); openDrawer(b, () => { if (b.shown) draw(b); }); } });
  $(`${id}category`).closest('.fields').append(el('div', { className: 'field' }, el('span', { id: `${id}wantlabel`, textContent: 'Courses you want' }), want)); want.setAttribute('aria-describedby', `${id}wantlabel`);
  $(`${id}modes`)?.addEventListener('change', () => { $(`${id}oops`).textContent = ''; setMode(id, mode(id)); });
  $(`${id}form`).onsubmit = async (e) => {
    e.preventDefault(); const oops = $(`${id}oops`); oops.textContent = '';
    if (mode(id) !== 'rank') {
      const use = await guess(id); if (!use) { oops.textContent = `Type your ${id === 'kcet' ? 'KCET and Class 12 marks' : mode(id)} first, or check the message above.`; return; }
      if (b.one) { you[id] = use; $(`${id}rank`).value = num(use); } else { Object.assign(you.ranks, use); drawRanks(id); }
      save();
    } else {
      const wrong = $(`${id}form`).querySelector('[aria-invalid]:not([hidden] *)');
      if (wrong) { rankIn(wrong, id, oops); wrong.focus(); return; }
      if (!b.has()) { oops.textContent = id === 'mht' ? 'Type your state merit number first.' : 'Type your rank first.'; $(`${id}form`).querySelector('input[inputmode]').focus(); return; }
    }
    if ($(`${id}form`).dataset.step === '1') { stepTo(id, 2, true); return; }
    b.limit = 20; b.band = ''; results(b, true);
  };
  stepped(id);
}

drawWants();

/* ---------- marks or percentile to rank ---------- */
const LIMITS = { mainscore: 100, advancedscore: 360, neetscore: 720, mainmarks: 300, kcetscore: FULL.kcet, boardscore: FULL.board, vitscore: FULL.vit, comedkscore: FULL.comedk, mhtmarks: FULL.mht, mhtscore: 100, tneascore: FULL.tnea };
/** What's in a score box: a number, null if it's empty, NaN if it can't be right. */
function score(id) {
  return readScore(you.scores[id], LIMITS[id], id === 'mainscore' || id === 'mhtscore' ? 7 : id === 'tneascore' ? 3 : 0);
}
const span = ([a, b]) => (a === b ? num(a) : `${num(a)} to ${num(b)}`), middle = ([a, b]) => roughly((a + b) / 2);
const card = (label, big, small) => el('div', { className: 'guess' }, label, el('b', { textContent: big }), el('small', { textContent: small }));
/** What other students said about a score like this, this year's first, and a way to add yours. */
async function extras(exam, prefill, kind, value) {
  if (!community.on) return [];
  const now = community.live(exam, today()) ? community.LIVE.year : 0, out = [], shift = (y) => (exam === 'main' && kind === 'marks' && (prefill.shift || '').startsWith(`${y}-`) ? prefill.shift : '');
  const shown = (v) => (exam === 'main' && kind === 'marks' ? fine(+v) : num(roughly(+v)));
  for (const y of [...new Set([now, prefill.year || community.LIVE.year - 1])].filter(Boolean)) {
    const b = community.bandAt(await community.bands(exam, y, shift(y)), kind, value); if (!b) continue;
    out.push(el('div', { className: 'guess said' }, y === now ? `${y} students so far` : `Students in ${y} reported`, el('b', { textContent: +b.low === +b.high ? shown(b.middle) : `${shown(b.low)} to ${shown(b.high)}` }), el('small', { textContent: `${exam === 'main' && kind === 'marks' ? 'Percentile' : 'Rank'} for the middle half of ${num(+b.people)} people near this score. Nobody has checked these.` }))); break;
  }
  out.push(el('div', { className: 'guess give' }, el('span', { textContent: now ? `Is your ${now} result out? Add it, and the next person gets a better answer.` : 'Know your real result? Add it and make this better for the next person.' }), el('button', { type: 'button', className: 'second', textContent: 'Add my result', onclick: () => openAdder({ exam, ...prefill, ...(now ? { year: now } : {}) }) })));
  return out;
}
/** From the day after an exam, its page asks for this year's results, because they're the only new figures until counselling starts. */
function drawAsk() {
  if (!community.on || !community.live(SITE, today())) return; const y = community.LIVE.year;
  if (SITE === 'vit') community.vitSeats(y).then((all) => { if (all.length) $('vitform').after(el('details', { className: 'path' }, el('summary', { textContent: `What ${y} students got` }), el('ul', { className: 'sources' }, ...all.map((v) => el('li', {}, el('b', { textContent: `${v.branch}, ${v.campus}` }), el('p', { textContent: `Category ${v.category}: around rank ${num(+v.middle)}, and up to ${num(+v.high)}. From ${num(+v.people)} or more people, not checked.` })))))); });
  $(SITE).querySelector('form').after(el('div', { className: 'askyear' }, el('p', {}, el('b', { textContent: `Got your ${EXAMS[SITE].name} ${y} result?` }), el('span', { textContent: ' Add it to help students see how this year compares. It takes a Google sign-in, and nobody sees your name.' })), el('button', { type: 'button', className: 'second', textContent: 'Add my result', onclick: () => openAdder({ exam: SITE, year: y }) })));
}
/** JEE Main marks, straight to a rank, for one shift or a whole year. */
async function guessMarks() {
  const box = $('mainguess'), n = score('mainmarks');
  let marks; try { marks = await load('marks'); } catch { box.replaceChildren(offline()); return null; }
  fillShifts($('shift2'), marks, null);
  if (n === null) { box.replaceChildren(); return null; }
  if (Number.isNaN(n)) { box.replaceChildren(el('p', { textContent: 'JEE Main marks are a whole number from 0 to 300.' })); return null; }
  const { r, rank, use, year, one } = fromMarks(marks, n); if (use) lastGuess.main = { use, rank };
  box.replaceChildren(card(one ? `Percentile, ${shiftName(you.shift)}` : `Percentile, any shift in ${year}`, says(r), one ? 'An estimate, because NTA doesn\'t publish marks.' : 'Pick your shift for a closer answer.'),
    ...(rank ? [card('Rank', r.high === null ? `${num(rank[1])} or better` : span(rank), `We'll use ${num(use)}, the middle.${you.category !== 'GEN' || you.pwd ? ' This is your common rank.' : ''}`)] : [el('p', { textContent: 'The estimates stop there, so there\'s no rank for these marks.' })]),
    ...await extras('main', { year: +year, shift: one ? you.shift : '', marks: n }, 'marks', n));
  return use ? { 'main-crl': use, 'main-category': 0, 'main-pwd': 0, 'main-openpwd': 0 } : null;
}
const ROUGH = { kcet: 'KEA', vit: 'VIT', comedk: 'COMEDK', mht: 'The CET Cell' };
/** KCET, VITEEE, COMEDK and MHT CET marks: no official figures exist, so this is the spread of what other sites say. */
async function guessRough(exam) {
  const from = exam === 'mht' ? 'mhtmarks' : `${exam}score`, box = $(`${exam}guess`), n = score(from), board = exam === 'kcet' ? score('boardscore') : 0, say = (t) => { box.replaceChildren(el('p', { textContent: t })); return null; };
  if (Number.isNaN(n)) return say(`Marks are a whole number from 0 to ${LIMITS[from]}.`); if (Number.isNaN(board)) return say('Class 12 marks here are a whole number from 0 to 300, for the three subjects together.');
  if (n === null || board === null) { box.replaceChildren(...(exam === 'kcet' && (n !== null || board !== null) ? [el('p', { textContent: 'Half your rank comes from KCET and half from Class 12, so we need both.' })] : [])); return null; }
  let marks; try { marks = await load('marks'); } catch { box.replaceChildren(offline()); return null; }
  const part = exam === 'kcet' ? kcetScore(n, board) : exam === 'vit' ? n / FULL.vit * 100 : n, range = estimated(marks[exam], part);
  if (!range) return say('These marks are below what anyone has estimates for, so there\'s no rank to show.');
  const rank = range.map(roughly), use = roughly(Math.sqrt(range[0] * range[1])); lastGuess[exam] = { use, rank };
  box.replaceChildren(card('Rank, roughly', span(rank), `We'll use ${num(use)}. ${ROUGH[exam]} doesn't publish marks, so this is the range other sites give.`),
    exam === 'kcet' ? card('Your combined score', `${part.toFixed(1)}%`, `${num(n)} of 180 in KCET counts for half, and ${num(board)} of 300 in Class 12 for the other half.`) : el('p', { textContent: { vit: 'These sites disagree a lot, and VIT adjusts marks between sessions. Use your real rank as soon as you have it.', comedk: 'These sites disagree, and some are guesses made before the exam. Use your real rank as soon as you have it.', mht: 'Marks are turned into percentiles shift by shift, so the same marks can end up far apart. Your percentile gives a much closer answer.' }[exam] }));
  extrasTo(box, exam, exam === 'kcet' ? { marks: n, board } : { marks: n }, 'marks', part); return use;
}
/** Adds what students said once it arrives, without holding up our own answer. */
function extrasTo(box, exam, prefill, kind, value) { const was = box.firstChild; extras(exam, prefill, kind, value).then((more) => { if (box.firstChild === was && !box.querySelector('.give')) box.append(...more); }); }
/** Shows the rank a score would have got, and returns the rank to use, or nothing if there isn't one. */
async function guess(exam) {
  if (exam === 'main' && mode('main') === 'marks') return guessMarks();
  if (exam === 'mht' && mode('mht') === 'percentile') {
    const n = score('mhtscore'), box = $('mhtguess'); if (n === null) { box.replaceChildren(); return null; }
    if (Number.isNaN(n)) { box.replaceChildren(el('p', { textContent: 'A percentile is between 0 and 100, like 92.5.' })); return null; }
    let marks; try { marks = await load('marks'); } catch { box.replaceChildren(offline()); return null; }
    const r = mhtRank(marks.mhtLadder, n); if (!r) { box.replaceChildren(el('p', { textContent: 'The cutoff lists don\'t go that low, so there\'s no merit number to show.' })); return null; }
    const use = roughly(r); lastGuess.mht = { use, rank: [roughly(r * .97), roughly(r * 1.03)] };
    box.replaceChildren(card('Your state merit number would be about', num(use), 'From the percentiles and merit numbers printed side by side in the 2026 cutoff lists.')); extrasTo(box, 'mht', { percentile: n }, 'percentile', n); return use;
  }
  if (exam === 'tnea') {
    const n = score('tneascore'), box = $('tneaguess'); if (n === null) { box.replaceChildren(); return null; }
    if (Number.isNaN(n)) { box.replaceChildren(el('p', { textContent: 'Your cutoff mark is between 0 and 200, like 185.5.' })); return null; }
    let marks; try { marks = await load('marks'); } catch { box.replaceChildren(offline()); return null; }
    const r = mhtRank(marks.tneaLadder, n); if (!r) { box.replaceChildren(el('p', { textContent: `Nobody below ${marks.tneaLadder.at(-1)[0]} got a seat in these rounds, so there's no rank to show.` })); return null; }
    const use = roughly(r); lastGuess.tnea = { use, rank: [roughly(r * .97), roughly(r * 1.03)] };
    box.replaceChildren(card('In 2026, this mark got about rank', num(use), 'From Tamil Nadu\'s own 2026 allotment lists, which print marks and ranks side by side.')); extrasTo(box, 'tnea', { marks: n }, 'marks', n); return use;
  }
  if (ROUGH[exam]) return guessRough(exam);
  const box = $(`${exam}guess`), n = score(`${exam}score`), say = (text) => { box.replaceChildren(el('p', { textContent: text })); };
  if (n === null) { box.replaceChildren(); return null; }
  if (Number.isNaN(n)) { say(exam === 'main' ? 'A percentile is between 0 and 100, like 98.5.' : `Marks are a whole number from 0 to ${LIMITS[`${exam}score`]}.`); return null; }
  let marks; try { marks = await load('marks'); } catch { box.replaceChildren(offline()); return null; }
  if (exam === 'main') {
    const r = roughly(mainRank(n, marks.main[2026]));
    box.replaceChildren(card('Your rank would be about', num(r), you.category !== 'GEN' || you.pwd ? 'This is your common rank. NTA doesn\'t publish enough to work out a category rank, so add that from your scorecard.' : 'Based on how many people sat JEE Main in 2026. If you sat both sessions, use your better percentile.'), ...await extras('main', { year: 2026, percentile: n, rank: null }, 'percentile', n));
    return { 'main-crl': r, 'main-category': 0, 'main-pwd': 0, 'main-openpwd': 0 };
  }
  if (exam === 'neet') {
    const [now, last] = [2026, 2025].map((y) => neetRank(marks.neet[y], n)), about = (r, y) => (r ? num(roughly(r)) : `below ${marks.neet[y].at(-1)[1]} marks`);
    if (!now) { say(`NTA's figures for 2026 stop at ${marks.neet[2026].at(-1)[1]} marks, so we can't work out a rank.`); return null; }
    box.replaceChildren(card('In 2026, these marks got about rank', about(now, 2026), `In 2025 they got ${last ? 'about ' : ''}${about(last, 2025)}. The paper changes every year, so yours could be either side.`), ...await extras('neet', { year: 2026, marks: n }, 'marks', n));
    return roughly(now);
  }
  const at = (y, list) => advancedRank(marks.advanced[y][list], n), group = you.category === 'GEN' ? null : you.category, common = at(2026, 'CRL'), own = group && at(2026, group);
  if (common && !group) lastGuess.advanced = { use: middle(common), rank: common };
  const cards = [], lists = group ? [[group, `${group} rank`], ['CRL', 'common rank']] : [['CRL', 'rank']];
  for (const [list, name] of lists) { const [now, last] = [at(2026, list), at(2025, list)]; if (now) cards.push(card(`In 2026, these marks got ${name}`, span(now), last ? `In 2025 they got ${span(last)}.` : 'In 2025 they were too low for a rank.')); }
  if (!cards.length) { say(`Too low for a rank in 2026. The list stopped at ${marks.advanced[2026][group || 'CRL'].at(-1)[1]} marks.`); return null; }
  box.replaceChildren(...cards, ...await extras('advanced', { year: 2026, marks: n }, 'marks', n));
  return { 'advanced-crl': common ? middle(common) : 0, 'advanced-category': own ? middle(own) : 0, 'advanced-pwd': 0, 'advanced-openpwd': 0 };
}
for (const [exam, id] of [['main', 'mainscore'], ['advanced', 'advancedscore'], ['neet', 'neetscore'], ['kcet', 'kcetscore'], ['kcet', 'boardscore'], ['vit', 'vitscore'], ['comedk', 'comedkscore'], ['mht', 'mhtscore'], ['mht', 'mhtmarks'], ['tnea', 'tneascore']]) { const box = $(id); box.value = you.scores[id] || ''; box.oninput = () => { you.scores[box.id] = box.value; $(`${exam}oops`).textContent = ''; save(); guess(exam); }; }

/* ---------- marks to percentile ---------- */
const MONTHS = { '01': 'January', '04': 'April' };
const shiftName = (key) => { const [, m, d, s] = key.split('-'); return `${+d} ${MONTHS[m]}, shift ${s}`; };
/** Percentiles get finer near the top, where a tenth is over a thousand ranks. */
const fine = (p) => p.toFixed(p >= 99 ? 2 : 1).replace(/\.0+$/, '');
const says = ({ low, high, floor }) => (low === null ? (high === null || high > floor ? `Under ${fine(high ?? 100)}` : `Under ${fine(floor)}`) : high === null ? `${fine(low)} or higher` : fine(low) === fine(high) ? fine(low) : `${fine(low)} to ${fine(high)}`);
let lastSaid = '';
/** Three small boxes that add up to a total, for people who only know their marks by subject. */
for (const box of document.querySelectorAll('.three')) {
  const total = $(box.dataset.for), says = el('p', { className: 'sum' }), least = (n) => String(n).replace('-', '−'); says.setAttribute('role', 'status');
  const parts = box.dataset.parts.split(',').map((t) => { const [name, low, high] = t.split(' '), i = el('input', { inputMode: 'text', maxLength: 4, placeholder: `out of ${high}` }); i.oninput = add; box.append(el('label', {}, `${name} `, i)); return { i, name, low: +low, high: +high }; }); box.after(says);
  function add() {
    let wrong = ''; const all = parts.map(({ i, name, low, high }) => { const t = i.value.trim().replace('−', '-'), n = /^-?\d{1,3}$/.test(t) ? +t : NaN, ok = !t || (n >= low && n <= high); if (ok) i.removeAttribute('aria-invalid'); else { i.setAttribute('aria-invalid', 'true'); wrong ||= `${name} is a whole number from ${least(low)} to ${high}.`; } return t && ok ? n : null; });
    if (wrong) { says.textContent = wrong; return; } if (all.includes(null)) { says.textContent = ''; return; }
    const sum = all.reduce((a, b) => a + b, 0); says.textContent = sum < 0 ? `That adds up to ${least(sum)}, which is below what the figures cover.` : `That adds up to ${sum}.`; if (sum >= 0) { total.value = sum; total.dispatchEvent(new Event('input')); }
  }
}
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
    if (use) box.append(el('button', { type: 'button', className: 'main', textContent: 'See my colleges', onclick: () => { Object.assign(you.ranks, { 'main-crl': use, 'main-category': 0, 'main-pwd': 0, 'main-openpwd': 0 }); drawRanks('main'); goTo('main'); } }));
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
  const need = [99.9, 99.5, 99, 98, 97, 95, 93, 90].map((p) => [p, marksFor(tables(you.shift), p)]).filter(([, m]) => m);
  $('shifts').replaceChildren(...(typed ? [el('div', {}, el('h2', { textContent: `${n} marks in every shift` }), ...rows)] : []),
    el('div', {}, el('h2', { textContent: `Marks, percentile and rank${one ? '' : ` in ${year}`}` }), el('table', { className: 'need' }, el('thead', {}, el('tr', {}, el('th', { scope: 'col', textContent: 'Percentile' }), el('th', { scope: 'col', textContent: one ? shiftName(you.shift) : 'Marks, across all shifts' }), el('th', { scope: 'col', textContent: 'Rank, about' }))), el('tbody', {}, ...need.map(([p, m]) => el('tr', {}, el('th', { scope: 'row', textContent: p }), el('td', { textContent: `${m[0]} to ${m[1]}` }), el('td', { textContent: num(roughly(mainRank(p, marks.main[year]))) })))))));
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
const vit = { band: '', open: new Set() };
const rupees = (n) => `₹${num(n)}`, vitKey = (o, c) => `VIT ${o.campus}|${o.branch}|Category ${c}`;
/** The ranks a category closed between, in words. */
const vitClosed = ([open, gone]) => (!open && !gone ? 'Not known' : !gone ? (open >= PHASES[3] ? 'Still open at 1,00,000' : `After ${num(open)}`) : !open ? `Before ${num(gone)}` : open === gone ? `Around ${num(gone)}` : `${num(open)} to ${num(gone)}`);
let vitNow = {};
const ownFees = (campus) => campus === 'Vellore' || campus === 'Chennai';
$('vitfee').append(...VIT_FEES.map((f, i) => el('option', { value: i + 1, textContent: i === 4 ? 'Any fee' : `Category ${i + 1}, ${rupees(f)} a year` })).reverse());
$('vitsort').append(...Object.entries(VIT_SORTS).map(([k, [t]]) => el('option', { value: k, textContent: t })));
if (!VIT_SORTS[you.vitsort]) you.vitsort = 'popular';
function vitRow(o, most) {
  const key = `${o.campus}|${o.branch}`, item = el('div', { className: 'item' }), pick = vitPick(o, most), small = `${o.reports} ${o.reports === 1 ? 'report' : 'reports'}`;
  const name = el('button', { type: 'button', className: 'name' }, el('strong', { textContent: o.branch }), el('small', { textContent: `VIT ${o.campus}, ${o.reports ? small : 'no reports'}` }));
  const ladder = el('span', { className: 'ladder' }, ...o.categories.map((c) => el('i', { className: `${c.band}${c.category > most ? ' over' : ''}`, textContent: c.category }))); ladder.setAttribute('role', 'img');
  ladder.setAttribute('aria-label', o.categories.map((c) => `Category ${c.category} ${c.band ? SHORT[c.band].toLowerCase() : 'not known'}`).join(', '));
  const more = () => el('div', { className: 'more' }, el('div', { className: 'scroll', tabIndex: 0 }, el('table', {}, el('thead', {}, el('tr', {}, ...['Fee category', ...(ownFees(o.campus) ? ['Fees a year'] : []), 'Chance', 'Closed in 2026', 'Closed in 2025', 'Reports', ''].map((t) => el('th', { scope: 'col', textContent: t })))),
    el('tbody', {}, ...o.categories.map((c, i) => el('tr', { className: c.category > most ? 'over' : '' }, el('th', { scope: 'row', textContent: `Category ${c.category}` }), ...(ownFees(o.campus) ? [el('td', { textContent: rupees(vitFee(o.branch, i + 1)) })] : []), el('td', {}, c.band ? el('span', { className: `tag ${c.band}`, textContent: SHORT[c.band] }) : 'Not known'), el('td', { textContent: vitClosed(c.closed) }), el('td', { textContent: vitClosed(c.before) }), el('td', { textContent: c.reports }), el('td', {}, saveButton(vitKey(o, c.category), { list: 'vitlist' }, `VIT ${o.campus}, ${o.branch}, category ${c.category}`))))))),
    el('p', { textContent: 'Someone still got in at the first rank. By the second, people had to pay more or the category was full.' }), vitNow[o.campus] && !vitNow[o.campus].includes(o.branch) && !o.branch.includes('not given') ? el('p', { className: 'odd', textContent: 'This isn\'t on VIT\'s 2027 list under this name. Check VIT\'s site before you count on it.' }) : '');
  const toggle = (first) => { const on = vit.open.has(key), was = item.querySelector('.more'); name.setAttribute('aria-expanded', on); if (on) { const d = more(); item.append(d); if (!first) unfold(d); } else if (was) fold(was); };
  name.onclick = () => { if (!vit.open.delete(key)) vit.open.add(key); toggle(); };
  item.dataset.key = key;
  item.append(el('div', { className: 'row' }, el('span', { className: 'face' }, picture('vit', o.campus)), name, ladder, el('span', { className: 'rank' }, pick ? `Category ${pick.category}` : 'No sign yet', el('small', { textContent: pick ? (ownFees(o.campus) ? `${rupees(vitFee(o.branch, pick.category))} a year` : SHORT[pick.band]) : 'at your rank' })), pick ? saveButton(vitKey(o, pick.category), { list: 'vitlist' }, `VIT ${o.campus}, ${o.branch}, category ${pick.category}`) : el('span'))); toggle(true);
  return item;
}
async function drawVit(go = false) {
  if (!you.vit) { $('vitout').hidden = true; foldForm('vit', false); return; }
  foldForm('vit', go || $('vitout').hidden || undefined); $('vitout').hidden = false;
  await loadPlaces(); let data; try { [data, vitNow] = await Promise.all([load('vit'), load('vit-now')]); } catch { $('vitrows').replaceChildren(offline()); return; }
  const campus = $('campus').value, words = $('vitfind').value.trim().toLowerCase(), most = +you.vitfee, bandOf = (o) => vitPick(o, most)?.band || 'unlikely';
  const list = vitOptions(data, you.vit).filter((o) => (!campus || o.campus === campus) && words.split(/\s+/).every((w) => `${o.branch} ${o.campus}`.toLowerCase().includes(w))).sort(VIT_SORTS[you.vitsort][1](most));
  const tally = Object.fromEntries(VIT_CHANCES.map((c) => [c.id, list.filter((o) => bandOf(o) === c.id).length])), k = phaseOf(you.vit), bands = $('vitbands');
  if (vit.band && !tally[vit.band]) vit.band = '';
  $('vitfor').textContent = `${num(tally.likely + tally.possible)} VIT ${tally.likely + tally.possible === 1 ? 'branch' : 'branches'} for rank ${num(you.vit)}`; $('status').textContent = $('vitfor').textContent;
  $('vitphase').textContent = you.vit > PHASES[3] ? 'Almost all our reports are for ranks up to 1,00,000, so this is only a rough guide for you.' : `In 2025 and 2026, your rank would have been in counselling phase ${k + 1}, for ranks ${num(k ? PHASES[k - 1] + 1 : 1)} to ${num(PHASES[k])}.`;
  if (!bands.childElementCount) bands.append(...['likely', 'possible', 'reach', ''].map((id) => { const b = el('button', { type: 'button', onclick: () => { vit.band = id; drawVit(); } }, el('b', { textContent: '0' }), SHORT[id] || 'All branches'); b.dataset.band = id; return b; }));
  for (const b of bands.children) { const n = b.dataset.band ? tally[b.dataset.band] : list.length; b.disabled = !n; pressed(b, b.dataset.band === vit.band); count(b.firstChild, n); }
  $('vitnote').textContent = `Based on ${num(data.flatMap((v) => v[2].flat()).length)} seats students reported in 2026 and ${num(data.flatMap((v) => v[3].flat()).length)} in 2025. VIT doesn\'t publish cutoffs, so nobody has checked these, and they can move a lot from year to year. Category 1 costs the least and 5 the most.`;
  $('vitmore').replaceChildren(...['Vellore', 'Chennai', 'Amaravati', 'Bhopal'].filter((c) => !campus || c === campus).map((c) => el('li', {}, el('b', { textContent: `VIT ${c}` }), el('p', { textContent: `${vitNow[c].filter((b) => !data.some((v) => v[0] === c && v[1] === b)).sort().join(', ')}.` }))));
  drawTabs('vit'); vitReport(data, most); markExtra();
  const items = list.filter((o) => !vit.band || bandOf(o) === vit.band), box = $('vitrows'), change = () => box.replaceChildren(...(items.length ? items.map((o) => vitRow(o, most)) : [el('p', { className: 'nothing', textContent: 'Nothing matches that.' })]));
  if (go) { countResults('vit', you.vit); change(); arrive(box.children); $('vitfor').focus({ preventScroll: true }); $('vitfor').scrollIntoView(); } else slide(box, change);
}
$('campus').onchange = $('vitfind').oninput = () => drawVit();
$('vitfee').value = you.vitfee; $('vitsort').value = you.vitsort;
$('vitfee').onchange = () => { you.vitfee = $('vitfee').value; save(); if (!$('vitout').hidden) drawVit(); };
$('vitsort').onchange = () => { you.vitsort = $('vitsort').value; save(); drawVit(); };
$('vitmodes').onchange = () => { $('vitoops').textContent = ''; setMode('vit', mode('vit')); };
$('vitform').onsubmit = async (e) => {
  e.preventDefault(); const box = $('vitrank'), oops = $('vitoops'); oops.textContent = '';
  if (mode('vit') === 'marks') { const use = await guess('vit'); if (!use) { oops.textContent = 'Type the marks you expect first, or check the message above.'; return; } you.vit = use; box.value = num(use); save(); }
  else if (box.hasAttribute('aria-invalid')) { rankIn(box, 'vit', oops); box.focus(); return; } else if (!you.vit) { oops.textContent = 'Type your rank first.'; box.focus(); return; }
  drawVit(true);
};
/** The best branch each campus is likely to give you, and at what fee. */
function vitReport(data, most) {
  const good = (rank) => vitOptions(data, rank).filter((o) => ['likely', 'possible'].includes(vitPick(o, most)?.band)), mine = good(you.vit), popular = VIT_SORTS.popular[1](most);
  const rows = either('vit', you.vit).map(([rank, text]) => ({ rank, text, n: good(rank).length }));
  $('vitreport').replaceChildren(el('div', { className: 'panel bests' }, el('h3', { textContent: 'Your best options' }), el('table', {}, el('thead', {}, el('tr', {}, ...['Campus', 'Most popular branch you could get', 'Lowest fee it looks open at'].map((t) => el('th', { scope: 'col', textContent: t })))),
    el('tbody', {}, ...['Vellore', 'Chennai', 'Amaravati', 'Bhopal'].map((campus) => { const o = mine.filter((x) => x.campus === campus).sort(popular)[0], p = o && vitPick(o, most); return el('tr', {}, el('th', { scope: 'row' }, icon('college'), el('span', { textContent: campus })), el('td', {}, o ? el('b', { textContent: o.branch }) : el('span', { className: 'none', textContent: 'Nothing likely' })), el('td', {}, ...(p ? [el('b', { textContent: `Category ${p.category}` }), el('small', { textContent: ownFees(campus) ? `${rupees(vitFee(o.branch, p.category))} a year, ${SHORT[p.band].toLowerCase()}` : SHORT[p.band] })] : ['']))); })))),
    swings(rows, 'branches'));
}

/* ---------- my list ---------- */
// JoSAA takes one list for both JEE exams, so they share one here too.
const LISTS = [{ name: 'JEE', list: 'list', from: ['main', 'advanced'] }, { name: 'NEET', list: 'neetlist', from: ['neet'] }, { name: 'KCET', list: 'kcetlist', from: ['kcet'], coded: true }, { name: 'COMEDK', list: 'comedklist', from: ['comedk'], coded: true }, { name: 'MHT CET', list: 'mhtlist', from: ['mht'], coded: true }, { name: 'TNEA', list: 'tnealist', from: ['tnea'], coded: true }, { name: 'KEAM', list: 'keamlist', from: ['keam'], coded: true }, { name: 'WBJEE', list: 'wbjeelist', from: ['wbjee'] }, { name: 'VIT', list: 'vitlist', from: ['vit'] }];
// VIT's choices are shaped like the others here, so one list works for all of them.
const lookup = { ...boards, vit: { file: 'vit', all: [], has: () => you.vit, find: (d) => vitOptions(d, you.vit).flatMap((o) => o.categories.map((c) => ({ key: vitKey(o, c.category), institute: `VIT ${o.campus}`, course: `${o.branch}, category ${c.category}`, band: c.band || 'unlikely' }))), advice: 'VIT doesn\'t let you move up later, so only list a branch, campus and fee category you\'d really take.' } };
function drawCount() { $('count').textContent = LISTS.reduce((n, l) => n + you[l.list].length, 0) || ''; }
let turns = null; // how closing ranks moved through JoSAA's rounds in 2026
async function drawList() {
  const mine = LISTS.filter((l) => you[l.list].length);
  if (!mine.length) { $('lists').replaceChildren(el('div', { className: 'begin' }, el('h2', { textContent: 'Build the list you\'ll fill in at counselling' }), el('p', { textContent: 'Save the courses you like, put the one you want most first, and see which seat that order would have got you in 2026.' }), el('p', { textContent: 'Or let us suggest one. Add your rank, then press “Build my list for me”.' }), el('p', { className: 'ask2', textContent: 'Start with your exam' }), el('div', { className: 'starts' }, ...Object.keys(EXAMS).map((k) => el('a', { className: 'second', href: examHref(k) }, icon(EXAM_ICONS[k]), EXAMS[k].name))))); return; }
  try { await loadPlaces(); for (const l of mine) for (const id of l.from) { const b = lookup[id], d = await loadWhole(b.file); b.whole = d; b.all = b.has() ? b.find(d) : []; } if (you.list.length) turns ??= await load('rounds').catch(() => null); } catch { $('lists').replaceChildren(offline()); return; }
  slide($('lists'), () => $('lists').replaceChildren(...mine.map(oneList), ...[athome()].filter(Boolean)));
}
const keyed = (key, props, ...kids) => { const n = el('li', props, ...kids); n.dataset.key = key; return n; };
function oneList({ name, list: key, from, coded }) {
  const keys = you[key], ready = from.filter((id) => lookup[id].has()), all = from.flatMap((id) => lookup[id].all), list = keys.map((k) => all.find((o) => o.key === k) || null), isVit = name === 'VIT', won = !ready.length ? -1 : isVit ? list.findIndex((o) => ['likely', 'possible'].includes(o?.band)) : wouldGet(list), got = list[won], parts = [el('h2', { textContent: `${name} choices` })], aside = [];
  if (!ready.length) parts.push(el('p', { className: 'advice' }, el('a', { href: examHref(from[0]), textContent: `Add your ${name} rank` }), ' to see which of these you\'d have got.'));
  else {
    const tell = (n, o, lead) => [lead, el('strong', { textContent: o ? `${proper(o.institute)}, ${o.course}` : 'No seat' }), o ? `Your choice ${n + 1} of ${list.length}` : isVit ? 'None of these looks likely at your rank. Add some from the Likely group.' : 'Every choice closed before that rank. Add some from the Safe group.'];
    const lead = isVit ? 'Going by 2025 reports, you\'d probably get' : 'In 2026, this list would have got you', told = el('div', { className: 'verdict' }, ...tell(won, got, lead)); parts.push(told);
    if (!isVit) aside.push(whatIf(ready, (all, moved) => { const now = keys.map((k) => all.find((o) => o.key === k) || null), n = wouldGet(now); told.replaceChildren(...tell(n, now[n], moved ? 'At that rank, it would have got you' : lead)); [...$(`choices-${name}`).children].forEach((li, i) => { li.classList.toggle('won', i === n); const t = li.querySelector('.tag'), o = now[i]; t.className = `tag ${o?.band || ''}`; t.textContent = o ? bandName(from[0], o.band) || 'Very unlikely' : 'Not open to you'; }); return now[n] ? `Choice ${n + 1}: ${proper(now[n].institute)}, ${now[n].course}` : 'No seat from this list'; }));
    if (!isVit) parts.push(listCheck(list)); if (name === 'JEE' && turns && won >= 0) aside.push(practice(list));
  }
  parts.push(el('p', { className: 'advice', textContent: 'Put the one you want most at the top, even if it\'s a long shot. It doesn\'t hurt the ones below.' }));
  const id = `choices-${name}`, move = async (i, by) => { [keys[i], keys[i + by]] = [keys[i + by], keys[i]]; save(); await drawList(); $(id).children[i + by].querySelector(`[data-by="${by}"]:not(:disabled), [data-by]:not(:disabled)`)?.focus(); };
  const button = (textContent, label, onclick, disabled = false) => { const b = el('button', { type: 'button', textContent, onclick, disabled }); b.setAttribute('aria-label', label); return b; };
  const noteOf = (k) => you.notes[`${key}|${k}`] || '', keepNote = (k, text) => { if (text) you.notes[`${key}|${k}`] = text; else delete you.notes[`${key}|${k}`]; save(); };
  const take = (i) => { const was = keys[i]; keys.splice(i, 1); save(); drawCount(); drawList(); toast('Removed', () => { you[key].splice(Math.min(i, you[key].length), 0, was); save(); drawCount(); drawList(); }); };
  /** Drags a row by its handle. The arrows do the same for anyone using a keyboard or a screen reader. */
  const grip = (i) => {
    const h = el('span', { className: 'grip', title: 'Drag to reorder' }, '⠿'); h.setAttribute('aria-hidden', 'true');
    h.onpointerdown = (e) => {
      if (e.button) return; e.preventDefault(); const row = h.closest('li'), box = row.parentNode; let to = i; row.classList.add('held');
      // On the window, because moving the row in the page makes the handle lose the pointer.
      const drag = (m) => { if (m.pointerId !== e.pointerId) return; const over = [...box.children].find((li) => li !== row && m.clientY > li.getBoundingClientRect().top && m.clientY < li.getBoundingClientRect().bottom); if (over) { const down = [...box.children].indexOf(over) > [...box.children].indexOf(row); if (down) over.after(row); else over.before(row); to = [...box.children].indexOf(row); } if (m.clientY < 90) scrollBy(0, -12); else if (m.clientY > innerHeight - 90) scrollBy(0, 12); };
      const done = (keep) => { removeEventListener('pointermove', drag); removeEventListener('pointerup', drop); removeEventListener('pointercancel', stop); row.classList.remove('held'); if (keep && to !== i) { keys.splice(to, 0, ...keys.splice(i, 1)); save(); } drawList(); };
      const drop = (m) => { if (m.pointerId === e.pointerId) done(true); }, stop = (m) => { if (m.pointerId === e.pointerId) done(false); };
      addEventListener('pointermove', drag); addEventListener('pointerup', drop); addEventListener('pointercancel', stop);
    };
    return h;
  };
  parts.push(el('ol', { className: 'choices', id }, ...list.map((o, i) => {
    const [title, course, extra] = keys[i].split('|'), up = button('↑', `Move ${title} up`, () => move(i, -1), i === 0), down = button('↓', `Move ${title} down`, () => move(i, 1), i === list.length - 1); up.dataset.by = -1; down.dataset.by = 1;
    return keyed(keys[i], { className: i === won ? 'won' : '' }, el('span', { className: 'n' }, grip(i), String(i + 1)), el('span', {}, el('a', { href: isVit ? examHref('vit') : collegeLink(from[0] === 'main' && title.startsWith('II') && places.jee[title] && all.find((x) => x.institute === title)?.kind === 'iit' ? 'advanced' : from[0], title), textContent: proper(title) }), ...(proper(title) === title ? [] : [el('small', { textContent: `Listed as ${title}` })]), el('small', { textContent: coded || isVit ? `${course}, ${extra}` : course }), noteBox(noteOf(keys[i]), title, (t) => keepNote(keys[i], t))), el('span', { className: `tag ${ready.length && o?.band ? o.band : ''}`, textContent: !ready.length ? '' : o ? bandName(from[0], o.band) || 'Very unlikely' : 'Not open to you' }),
      el('span', { className: 'moves' }, up, down, button('Remove', `Remove ${title}`, () => take(i))));
  })));
  const advice = lookup[from[0]].advice; if (advice) parts.push(el('p', { className: 'advice', textContent: advice }));
  const copy = el('button', { type: 'button', textContent: 'Copy list' });
  copy.onclick = async () => { try { await navigator.clipboard.writeText(keys.map((k, i) => `${i + 1}. ${k.split('|').slice(0, coded || isVit ? 3 : 2).join(', ')}`).join('\n')); copy.textContent = 'Copied'; } catch { copy.textContent = 'Couldn\'t copy. Try Print.'; } };
  const sheet = el('button', { type: 'button', textContent: 'Download as a spreadsheet', onclick: () => {
    const cell = (t) => `"${String(t ?? '').replace(/^([=+@-])/, "'$1").replace(/"/g, '""')}"`, lines = [['Choice', 'College', 'Course', 'Code or degree', 'Chance', 'Closed 2026', 'Closed 2025', 'Closed 2024', 'Note'], ...keys.map((k, i) => { const [a, c, d] = k.split('|'), o = list[i], r = o?.best?.closing; return [i + 1, a, c, d, o ? bandName(from[0], o.band) || 'Very unlikely' : '', r?.[2] || '', r?.[1] || '', r?.[0] || '', noteOf(k)]; })];
    const file = el('a', { href: URL.createObjectURL(new Blob([`\ufeff${lines.map((l) => l.map(cell).join(',')).join('\r\n')}`], { type: 'text/csv' })), download: `${name.toLowerCase().replace(/ /g, '-')}-choices.csv` }); file.click(); setTimeout(() => URL.revokeObjectURL(file.href), 5000);
  } });
  if (keys.length > 1 && !isVit) parts.push(compare(name, keys, list, from));
  parts.push(el('div', { className: 'foot' }, copy, sheet, el('button', { type: 'button', textContent: 'Print or save as PDF', onclick: () => print() })));
  if (ready.length && !isVit) parts.at(-1).append(el('a', { className: 'second', href: `#summary/${ready[0]}`, textContent: 'Send to your parents' }));
  if (!isVit) aside.push(after(ready.length ? list : [], from[0]));
  return el('section', { className: `board${aside.length ? ' two' : ''}` }, el('div', {}, ...parts), ...(aside.length ? [el('aside', { ariaLabel: `Tools for your ${name} choices` }, ...aside)] : []));
}
/** The list check, in words. */
function listCheck(list) {
  const which = (a) => `${a.length === 1 ? 'Choice' : 'Choices'} ${a.slice(0, 6).join(', ').replace(/, ([^,]*)$/, ' and $1')}${a.length > 6 ? ` and ${a.length - 6} more` : ''}`, found = checkList(list);
  const say = { nosafe: () => ['Nothing here is safe', 'Every choice could close before your rank. Add a few from the Safe group at the bottom.'], closed: (f) => [`${which(f.at)} ${f.at.length === 1 ? 'is' : 'are'} very unlikely`, 'They closed well before your rank or aren\'t open to your category. Keep them only if there\'s room.'], hidden: (f) => [`${which(f.at)} may never get a turn`, `Choice ${f.after} is safe, so you'd very likely get that first. If you want ${f.at.length === 1 ? 'this one' : 'these'} more, move ${f.at.length === 1 ? 'it' : 'them'} above it.`], short: (f) => [`Only ${f.n} ${f.n === 1 ? 'choice' : 'choices'} so far`, 'A longer list doesn\'t hurt the choices at the top, and it leaves you less to chance.'] };
  return el('div', { className: `check${found.length ? '' : ' fine'}` }, el('h3', { textContent: found.length ? 'Check your list' : 'Your list looks sensible' }), found.length ? el('ul', {}, ...found.map((f) => { const [a, b] = say[f.kind](f); return el('li', {}, el('b', { textContent: a }), ` ${b}`); })) : el('p', { textContent: 'It has safe choices, and nothing hard to get is stuck below them. Only you can say if the order is what you want.' }));
}
/** A short note to yourself on one choice. */
function noteBox(text, title, keep) {
  const box = el('span', { className: 'jot' }), open = () => { const input = el('input', { value: text, maxLength: 160, placeholder: 'Fees, distance, who to ask' }); input.setAttribute('aria-label', `Note on ${title}`); let over = false; const done = () => { if (over) return; over = true; text = input.value.trim(); keep(text); shut(); }; input.onblur = done; input.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); done(); box.querySelector('button').focus(); } }; box.replaceChildren(input); input.focus(); };
  const shut = () => { const b = el('button', { type: 'button', className: text ? 'link has' : 'link', textContent: text || 'Add a note', onclick: open }); b.setAttribute('aria-label', text ? `Change your note on ${title}: ${text}` : `Add a note on ${title}`); box.replaceChildren(b); };
  shut(); return box;
}
/** Up to four choices side by side. */
const comparing = {};
function compare(name, keys, list, from) {
  const on = (comparing[name] ??= keys.slice(0, Math.min(keys.length, 3))).filter((k) => keys.includes(k)); comparing[name] = on; // folded away, because the list itself matters more
  const info = (k) => places[group(from[0])][k.split('|')[0]] || {}, box = el('details', { className: 'compare', open: !!comparing.open, ontoggle: (e) => { comparing.open = e.target.open; } });
  const lines = [['Chance', (k, o) => (o ? bandName(from[0], o.band) || 'Very unlikely' : 'Unknown')], ['2026 closing rank', (k, o) => (o ? num(o.best.closing[2]) : '')], ['2025', (k, o) => (o?.best.closing[1] ? num(o.best.closing[1]) : '')], ['2024', (k, o) => (o?.best.closing[0] ? num(o.best.closing[0]) : '')], [whereWord(from[0]), (k) => info(k).place], ['NIRF rank', (k) => (info(k).nirf ? `${info(k).nirf} in ${info(k).year}` : '')], ['From home', (k) => far(about(from[0])(k.split('|')[0]))], ['Founded', (k) => info(k).founded]];
  const cells = lines.map(([t, f]) => [t, on.map((k) => f(k, list[keys.indexOf(k)]) || 'Not known')]).filter(([, v]) => v.some((x) => x !== 'Not known'));
  box.append(el('summary', { textContent: 'Compare side by side' }), el('div', { className: 'picks' }, ...keys.map((k) => { const [a, c] = k.split('|'), input = el('input', { type: 'checkbox', checked: on.includes(k), disabled: !on.includes(k) && on.length > 3, onchange: () => { comparing[name] = input.checked ? [...on, k] : on.filter((x) => x !== k); const fresh = compare(name, keys, list, from); box.replaceWith(fresh); fresh.querySelectorAll('.picks input')[keys.indexOf(k)].focus(); } }); return el('label', {}, input, el('span', { textContent: `${proper(a)}, ${c}` })); })), el('small', { textContent: 'Pick up to four.' }));
  if (on.length) box.append(el('div', { className: 'scroll', tabIndex: 0 }, el('table', {}, el('thead', {}, el('tr', {}, el('td'), ...on.map((k) => { const [a, c] = k.split('|'); return el('th', { scope: 'col' }, picture(from[0], a), el('b', { textContent: proper(a) }), el('span', { textContent: c })); }))), el('tbody', {}, ...cells.map(([t, v]) => el('tr', {}, el('th', { scope: 'row', textContent: t }), ...v.map((x) => el('td', { textContent: x }))))))));
  return box;
}
/** Whole colleges next to each other, from any exam. The colleges are in the address, so the page can be sent to someone. */
const versusLink = (list) => `#compare/${list.map(([exam, name]) => encodeURIComponent(`${exam}:${name}`)).join('/')}`;
/* ---------- colleges picked to compare, and ones looked at lately ---------- */
const PICKS2 = 'collego-picked', LATELY = 'collego-lately'; // the first is forgotten with the tab, and neither leaves the browser
const pairs = (box, k) => { try { const l = JSON.parse(box().getItem(k)); return Array.isArray(l) ? l.filter((x) => Array.isArray(x) && boards[x[0]] && typeof x[1] === 'string') : []; } catch { return []; } }, keepPairs = (box, k, l) => { try { box().setItem(k, JSON.stringify(l)); } catch { /* private browsing */ } };
let picked2 = pairs(() => sessionStorage, PICKS2);
const same2 = ([e, n]) => ([e2, n2]) => e === e2 && n === n2;
/** A button that adds a college to the bar at the bottom, or takes it off. */
function pickButton(exam, name) {
  const b = el('button', { type: 'button', className: 'second topick', onclick: () => {
    if (picked2.some(same2([exam, name]))) picked2 = picked2.filter((x) => !same2([exam, name])(x)); else if (picked2.length > 3) { toast('You can compare up to four'); return; } else picked2.push([exam, name]);
    keepPairs(() => sessionStorage, PICKS2, picked2); drawPicked(); } });
  b.pick = [exam, name]; const on = picked2.some(same2(b.pick)); pressed(b, on); b.textContent = on ? 'Added to compare' : 'Add to compare'; return b;
}
function drawPicked() {
  const bar = $('picked'), n = picked2.length, page = document.body.dataset.page; bar.hidden = !n || !['home', 'colleges', 'college'].includes(page); document.body.classList.toggle('haspicked', !bar.hidden);
  for (const b of document.querySelectorAll('.topick')) { const on = picked2.some(same2(b.pick)); pressed(b, on); b.textContent = on ? 'Added to compare' : 'Add to compare'; }
  const clear = () => { picked2 = []; keepPairs(() => sessionStorage, PICKS2, picked2); drawPicked(); };
  bar.replaceChildren(el('span', {}, el('b', { textContent: `${n} to compare` }), el('small', { textContent: n > 1 ? picked2.map(([, name]) => proper(name).split(',')[0]).join(', ') : 'Add at least one more' })), ...(n > 1 ? [el('button', { type: 'button', className: 'main', textContent: 'Compare', onclick: () => { const to = versusLink(picked2); usage.saw('compared', { colleges: n }); clear(); location.hash = to; } })] : []), el('button', { type: 'button', className: 'link', textContent: 'Clear', onclick: clear }));
}
/** Remembers the last eight colleges opened, for the top of the Colleges page. */
function lookedAt(exam, name) { if (viewing) return; keepPairs(() => localStorage, LATELY, [[exam, name], ...pairs(() => localStorage, LATELY).filter((x) => !same2([exam, name])(x))].slice(0, 8)); }
function drawLately() {
  const list = pairs(() => localStorage, LATELY), box = $('lately'); box.hidden = !list.length; if (!list.length) return;
  box.replaceChildren(el('h2', { textContent: 'You looked at' }), el('button', { type: 'button', className: 'link', textContent: 'Clear these', onclick: () => { keepPairs(() => localStorage, LATELY, []); drawLately(); } }), el('div', { className: 'strip', tabIndex: 0, role: 'group', ariaLabel: 'Colleges you looked at' }, ...list.map(([exam, name]) => el('a', { href: collegeLink(exam, name) }, el('b', { textContent: proper(name) }), el('small', { textContent: boards[exam].name })))));
}
/* ---------- supporting the site ---------- */
function drawSupport() {
  const say = 'Collego shows which colleges your rank can get you, from real closing ranks. It\'s free.', card = (title, text, ...more) => el('section', { className: 'panel' }, el('h2', { textContent: title }), el('p', { textContent: text }), el('p', { className: 'links' }, ...more)), out = (href, textContent) => el('a', { className: 'second', href, target: '_blank', rel: 'noopener', textContent });
  const copy = el('button', { type: 'button', className: 'second', textContent: 'Copy the UPI ID', onclick: async () => { try { await navigator.clipboard.writeText(UPI_ID); copy.textContent = 'Copied'; } catch { copy.textContent = 'Couldn\'t copy. Select it above.'; } } });
  const code = el('details', { className: 'scan', open: matchMedia('(hover: hover) and (pointer: fine)').matches }, el('summary', { textContent: 'QR code' }), el('img', { src: new URL('upi.svg', import.meta.url).href, width: 200, height: 200, alt: `QR code to pay ${UPI_ID}` }), el('small', { textContent: 'Scan it with any UPI app.' }));
  const pay = () => { const c = card('Send a little by UPI', `Any amount helps pay for a web address and running costs. Paying changes nothing you see here. ${UPI_NAME ? `Check the name before you pay: ${UPI_NAME}, ${UPI_ID}.` : `Check the UPI ID before you pay: ${UPI_ID}.`}`, el('a', { className: 'main', href: upiLink, textContent: 'Open my UPI app' }), copy); c.append(code); return c; };
  $('ways').replaceChildren(...(UPI_ID ? [pay()] : []),
    card('Tell a friend', 'Most students hear about a site like this from someone in their class.', el('a', { className: 'second', href: `https://wa.me/?text=${encodeURIComponent(`${say} ${at('')}`)}`, target: '_blank', rel: 'noopener', textContent: 'Send on WhatsApp' }), el('button', { type: 'button', className: 'second', textContent: 'Share the link', onclick: () => shareThis('Collego', at('')) })),
    card('Fix a mistake', 'If a rank, fee or photo is wrong, tell us. A link to the right figure helps most.', out('https://github.com/Anasarfeen123/collego/issues/new', 'Report a mistake')),
    card('Star it on GitHub', 'The code is open to everyone. A star helps other people find it.', out('https://github.com/Anasarfeen123/collego', 'Open GitHub')));
}
/* ---------- one tap filters ---------- */
/** The filters people reach for most, above the results. Only ones that would leave something, and change something, are shown. */
function drawQuick(board) {
  const { id } = board, f = board.filters, info = about(id), out = $(`${id}tools`); let box = out.querySelector('.taps'); if (!box) out.append(box = el('div', { className: 'taps', role: 'group', ariaLabel: 'Quick filters' }));
  const open = board.all.filter((o) => o.band), has = (t) => { const n = open.filter(t).length; return n > 0 && n < open.length; };
  const flip = (k, v) => () => { f[k] = Array.isArray(f[k]) ? (f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v]) : f[k] === v ? 0 : v; keepFilters(board); draw(board); };
  const cs = ['computing', 'Computer science and AI'].find((k) => has((o) => o.field === k)), gov = id !== 'main' && /^Gov/.test(board.kinds.nit || '') && 'nit';
  const all = [cs && ['fields', cs, 'Computer science'], ...(id === 'main' ? [['kinds', 'nit', 'NITs'], ['kinds', 'iiit', 'IIITs']] : []), gov && ['kinds', gov, board.kinds[gov]], ['fee', 100000, 'Under ₹1 lakh a year'], ['nirf', 100, 'NIRF top 100']].filter((q) => q && (q[0] === 'fields' || has(q[0] === 'kinds' ? (o) => o.kind === q[1] : q[0] === 'fee' ? (o) => o.fee && o.fee <= q[1] : (o) => info(o.institute).nirf <= q[1])));
  const at2 = [...box.children].indexOf(document.activeElement);  box.replaceChildren(...all.map(([k, v, t]) => pressed(el('button', { type: 'button', textContent: t, onclick: flip(k, v) }), Array.isArray(f[k]) ? f[k].includes(v) : f[k] === v)), pressed(el('button', { type: 'button', className: 'onphone', textContent: 'Group by college', onclick: () => { board.view = board.view === 'colleges' ? 'courses' : 'colleges'; board.limit = 20; draw(board); } }), board.view === 'colleges')); if (at2 >= 0) box.children[at2]?.focus({ preventScroll: true });
}
let versusField = '';
/** JEE and the state exams group subjects differently, so a comparison uses these wider groups. */
const wider = (f) => ({ computing: 'Computer science and IT', 'Computer science and AI': 'Computer science and IT', 'Information science': 'Computer science and IT', electronics: 'Electronics', electrical: 'Electrical', mechanical: 'Mechanical', 'Mechanical and robotics': 'Mechanical', civil: 'Civil', other: 'Other', chemical: 'Chemical, materials and bio', science: 'Science and economics' }[f] || f);
async function drawVersus(parts2) {
  const box = $('versus'), picked = parts2.map((p) => { try { const t = decodeURIComponent(p), i = t.indexOf(':'); return [t.slice(0, i), t.slice(i + 1)]; } catch { return []; } }).filter(([e, n]) => boards[e] && n).slice(0, 4), here = location.hash;
  let sets; try { await loadPlaces(); sets = await Promise.all(picked.map(async ([exam, name]) => { const b = boards[exam], d = await loadWhole(b.file); if (b.has()) { b.whole = d; b.all = b.find(d); } return { exam, name, b, info: about(exam)(name), all: catalog(exam, d).filter((o) => o.institute === name) }; })); } catch { box.replaceChildren(offline()); return; }
  if (location.hash !== here) return; sets = sets.filter((c) => c.all.length);
  const go = (list) => { location.hash = versusLink(list).slice(1); }, now = sets.map((c) => [c.exam, c.name]);
  const find = el('input', { type: 'search', maxLength: 80, placeholder: sets.length ? 'Add another college' : 'Type a college, like Jadavpur' }), hits2 = el('ul', { className: 'found' }); find.setAttribute('aria-label', 'Find a college to compare');
  find.oninput = () => { const words = find.value.trim().toLowerCase().split(/[\s,]+/).filter(Boolean); if (words.join('').length < 2) { hits2.replaceChildren(); return; } const { hits } = findColleges(words), ok = hits.flatMap((h) => h.exams.filter((e) => boards[e]).map((e) => [e, e === h.exam ? h.name : h.info.kcet && e === 'kcet' ? h.info.kcet : h.name, h])).filter(([e, n]) => places[group(e)][n] && !now.some(([a, c]) => a === e && c === n)).slice(0, 6); hits2.replaceChildren(...(ok.length ? ok.map(([e, n]) => el('li', {}, el('button', { type: 'button', onclick: () => go([...now, [e, n]]) }, el('span', { className: 'face' }, picture(e, n)), el('span', {}, el('b', { textContent: proper(n) }), el('small', { textContent: [EXAMS[e].name, about(e)(n).place].filter(Boolean).join(', ') }))))) : [el('li', { className: 'nothing', textContent: 'No college here has that name.' })])); };
  const adder = sets.length < 4 ? [el('div', { className: 'adder' }, find, hits2)] : [];
  if (!sets.length) { box.replaceChildren(el('p', { className: 'note', textContent: 'Put up to four colleges side by side: closing ranks, fees, NIRF rank, distance and your chance.' }), ...adder); return; }
  const fields = [...new Set(sets.flatMap((c) => c.all.map((o) => wider(o.field))))].sort((a, b) => sets.filter((c) => c.all.some((o) => wider(o.field) === b)).length - sets.filter((c) => c.all.some((o) => wider(o.field) === a)).length || a.localeCompare(b)); if (!fields.includes(versusField)) versusField = fields.find((f) => /^Computer|^MBBS/.test(f)) || fields[0];
  const exams = [...new Set(sets.map((c) => c.exam))], range = (l) => { const f = l.filter((o) => o.fee); if (!f.length) return ''; const lo = Math.min(...f.map((o) => o.low || o.fee)), hi = Math.max(...f.map((o) => o.fee)); return `${lo < hi ? `${rupees(lo)} to ` : f[0].upto ? 'Up to ' : ''}${rupees(hi)}${f[0].tuition ? ' tuition' : ''} a year`; };
  const pickField = el('select', { onchange: () => { versusField = pickField.value; paint(); } }, ...fields.map((f) => el('option', { value: f, textContent: f, selected: f === versusField }))), holder = el('div', { className: 'scroll', tabIndex: 0 });
  const paint = () => {
    const hard = sets.map((c) => c.all.filter((o) => wider(o.field) === versusField && o.closing).sort((a, b) => a.closing[2] - b.closing[2])[0]), best = sets.map((c) => { const l = c.b.has() ? c.b.all.filter((o) => o.institute === c.name && wider(o.field) === versusField) : []; return l.sort((a, b) => b.p - a.p)[0]; });
    const lines = [['Your best chance', (c, i) => (!hard[i] ? 'Not taught here' : !c.b.has() ? el('a', { href: examHref(c.exam), textContent: `Add your ${c.b.name} rank` }) : best[i] ? el('span', {}, el('b', { className: `tag ${best[i].band || ''}`, textContent: bandName(c.exam, best[i].band) || 'Very unlikely' }), el('small', { textContent: best[i].course })) : '')], ['Hardest course to get', (c, i) => hard[i]?.course], ['It closed at, 2026', (c, i) => (hard[i] ? num(hard[i].closing[2]) : '')], ['2025', (c, i) => (hard[i]?.closing[1] ? num(hard[i].closing[1]) : '')], ['2024', (c, i) => (hard[i]?.closing[0] ? num(hard[i].closing[0]) : '')], ['Fees', (c) => range(c.all.filter((o) => wider(o.field) === versusField))], ['NIRF rank', (c) => (c.info.nirf ? `${c.info.nirf} in ${c.info.year}` : c.exam === 'neet' ? 'Not in the top 50' : 'Not in the top 100')], ['Place', (c) => c.info.place], ['From home', (c) => far(c.info)], ['Founded', (c) => c.info.founded], ['Type', (c) => (c.exam === 'advanced' ? 'IIT' : (c.b.kinds[c.all[0].kind] || '').replace(/ies$/, 'y').replace(/s$/, ''))], ['Courses here', (c) => num(c.all.length)]];
    const cells = lines.map(([t, f]) => [t, sets.map((c, i) => f(c, i) || 'Not listed')]).filter(([, v]) => v.some((x) => x !== 'Not listed'));
    holder.replaceChildren(el('table', {}, el('thead', {}, el('tr', {}, el('td'), ...sets.map((c, i) => el('th', { scope: 'col' }, picture(c.exam, c.name), el('a', { href: collegeLink(c.exam, c.name), textContent: proper(c.name) }), el('span', { textContent: EXAMS[c.exam].name }), (() => { const b = el('button', { type: 'button', className: 'link', textContent: 'Remove', onclick: () => go(now.filter((_, k) => k !== i)) }); b.setAttribute('aria-label', `Remove ${proper(c.name)}`); return b; })())))), el('tbody', {}, ...cells.map(([t, v]) => el('tr', {}, el('th', { scope: 'row', textContent: t }), ...v.map((x) => el('td', {}, x)))))));
  };
  paint(); box.replaceChildren(...adder, el('label', { className: 'onwhat' }, 'Compare them on', pickField), ...(exams.length > 1 ? [el('p', { className: 'mind', textContent: `These go by different exams (${exams.map((e) => EXAMS[e].name).join(', ')}), so don't compare the closing ranks with each other.` })] : []), el('div', { className: 'compare vs' }, holder),
    el('p', { className: 'fineprint', textContent: 'Closing ranks are for general seats, the easiest general pool at each college. Fees are for 2026-27, without the hostel.' }), sets.length > 1 ? el('button', { type: 'button', className: 'second', onclick: () => shareThis('Compare colleges') }, icon('share'), 'Share this comparison') : '');
}
/** Drag your rank up or down and watch the list change. Only the closing ranks of 2026 are used, so it's what would have happened. */
function whatIf(ready, show) {
  const slider = el('input', { type: 'range', min: -50, max: 100, step: 5, value: 0 }), says = el('output'), gets = el('p', { className: 'gets', hidden: true }), back = el('button', { type: 'button', className: 'link', textContent: 'Back to mine', hidden: true, onclick: () => { slider.value = 0; turn(); slider.focus(); } });
  const mine = (id) => { const b = boards[id], r = ranksFor(b.one ? 'main' : id); return b.one ? you[id] : r.crl || r.category || r.pwd || r.openpwd; }; let due = 0;
  const words = (v) => `${ready.map((id) => `${boards[id].name} ${num(times(mine(id), 1 + v / 100))}`).join(', ')}${v ? ` (${Math.abs(v)}% ${v < 0 ? 'better' : 'worse'})` : ', your rank now'}`;
  const turn = () => { const v = +slider.value; says.textContent = words(v); slider.setAttribute('aria-valuetext', words(v)); back.hidden = !v; cancelAnimationFrame(due); due = requestAnimationFrame(() => { gets.textContent = show(ready.flatMap((id) => boards[id].find(boards[id].whole, 1 + v / 100)), v !== 0); gets.hidden = !v; }); };
  slider.oninput = turn; slider.setAttribute('aria-label', 'What if your rank changed?'); says.textContent = words(0); slider.setAttribute('aria-valuetext', words(0));
  return el('div', { className: 'whatif' }, el('h3', { textContent: 'What if your rank changed?' }), slider, el('div', {}, el('small', { textContent: 'Better' }), el('small', { textContent: 'Worse' })), el('p', {}, says, ' ', back), gets);
}
/** What to do with a seat, worked out from the round, the seat you've got and what's above it on your list. */
function offered(list, id) {
  const seats = list.map((o, i) => [o, i]).filter(([o]) => o), out = el('div', { ariaLive: 'polite' }), rounds = SEATS[id].rounds, WHEN = ['in round 1', 'in round 2', 'in round 3', 'in round 4', id === 'main' ? 'in the last round' : 'by the last round'];
  const pick = el('select', {}, el('option', { value: '', textContent: 'Choose the seat' }), ...seats.map(([o, i]) => el('option', { value: i, textContent: `${i + 1}. ${proper(o.institute)}, ${o.course}` }))), turn = el('select', { className: 'round' }, ...rounds.map(([name], i) => el('option', { value: i, textContent: name })));
  // JoSAA prints every round. For the others we only hold the first and the last.
  const when = (o) => Math.min(...o.pools.map((p) => { const r = id === 'main' ? turns?.[p.at] || [] : [], n = [p.first, r[1], r[2], r[3], p.closing[2]].findIndex((c) => c >= p.rank); return n < 0 ? 9 : n; }));
  const tell = () => {
    if (pick.value === '') { out.replaceChildren(); return; } const i = +pick.value, round = +turn.value, got = list[i], above = seats.filter(([, n]) => n < i).map(([o]) => [o, when(o)]), later = above.filter(([, w]) => w > round && w < 9), same = later.length && later.every(([o]) => o.institute === got.institute);
    const [title, why] = advise(id, round, i + 1, later.length, same), mind = rounds[round][2];
    out.replaceChildren(el('div', { className: 'offeransw' }, el('strong', { textContent: title }), el('p', { textContent: why })), el('p', { className: 'mind' }, el('b', { textContent: 'Watch out: ' }), mind), ...(above.length ? [el('h3', { textContent: 'The choices above it' }), ...[[above.filter(([, w]) => w < 9), id === 'tnea' ? 'In 2026, these closed later than your rank:' : 'These opened up to your rank in 2026:', id !== 'tnea'], [above.filter(([, w]) => w > 8), 'These never did:', false]].flatMap(([some, lead, tellWhen]) => (some.length ? [el('p', { textContent: lead }), el('ul', {}, ...some.map(([o, w]) => el('li', {}, el('b', { textContent: proper(o.institute) }), `, ${o.course}`, tellWhen ? el('span', { textContent: `, ${WHEN[w]}` }) : '')))] : []))] : []));
  };
  pick.onchange = turn.onchange = tell;
  return el('div', { className: 'offered' }, el('label', {}, el('b', { textContent: 'Which round is it?' }), turn), el('label', {}, el('b', { textContent: 'Which seat have you been offered?' }), pick), out);
}
/** Plays the five JoSAA rounds of 2026 with your own list, so freeze, float and slide aren't new to you when it counts. */
function practice(list) {
  const at = list.map((o) => o?.institute), open = list.map((o) => (o ? [0, 1, 2, 3, 4].map((r) => o.pools.some((p) => (r === 0 ? p.first : r === 4 ? p.closing[2] : turns[p.at]?.[r]) >= p.rank)) : [])), best = Math.min(...[0, 1, 2, 3, 4].map((r) => open.findIndex((o) => o[r])).filter((i) => i >= 0));
  const box = el('details', { className: 'practice' }), body = el('div', { ariaLive: 'polite' }), said = (i) => [el('b', { textContent: proper(list[i].institute) }), el('span', { textContent: `${list[i].course}. Your choice ${i + 1} of ${list.length}` })];
  const start = () => play(0, nextSeat(open, 0), []);
  const play = (r, held, log) => {
    const steps = [...log, [r, held]], line = el('ol', { className: 'steps5' }, ...[0, 1, 2, 3, 4].map((n) => { const s = steps.find(([k]) => k === n); return el('li', { className: n === r ? 'on' : s ? 'did' : '' }, el('b', { textContent: `Round ${n + 1}` }), el('small', { textContent: s ? (s[1] < 0 ? 'No seat' : `Choice ${s[1] + 1}`) : '' })); }));
    const go = (slide) => { play(r + 1, nextSeat(open, r + 1, held, slide, at), steps); body.querySelector('h4').focus({ preventScroll: true }); }, button = (title, why, onclick, main) => el('button', { type: 'button', className: main ? 'answer3 first' : 'answer3', onclick }, el('b', { textContent: title }), el('small', { textContent: why }));
    const moved = log.length && log.at(-1)[1] !== held, title = held < 0 ? 'No seat this round' : !log.length || log.at(-1)[1] < 0 ? 'You\'re offered' : moved ? 'You moved up to' : 'Nothing better opened, so you still hold';
    body.replaceChildren(line, el('h4', { tabIndex: -1, textContent: `Round ${r + 1}: ${title}` }), ...(held < 0 ? [] : [el('p', { className: 'seat5' }, ...said(held))]),
      ...(r === 4 ? [button('See how it went', 'This is the last round, so what you hold is yours.', () => end(held, steps), true)] : held < 0 ? [button('Go to the next round', 'You stay in without doing anything.', () => go(false), true)]
        : [el('div', { className: 'answers3' }, button('Freeze', 'Keep this seat and stop here.', () => end(held, steps)), button('Float', 'Keep it, but move to anything higher that opens.', () => go(false)), button('Slide', 'Keep it, but only move up at this institute.', () => go(true)))]));
  };
  const end = (held, steps) => { const last = steps.at(-1)[0]; usage.saw('practised rounds', { round: last + 1, moved: steps.some(([, h]) => h !== steps[0][1]) });
    body.replaceChildren(el('h4', { tabIndex: -1, textContent: held < 0 ? 'You finished without a seat' : `You finished in round ${last + 1} with` }), ...(held < 0 ? [] : [el('p', { className: 'seat5' }, ...said(held))]),
      el('p', { textContent: held < 0 ? 'Add some safe choices to the bottom of your list and try again.' : held <= best ? 'That\'s the best this list could have got you in 2026.' : `By floating to the end, this list could have reached your choice ${best + 1}: ${proper(list[best].institute)}, ${list[best].course}.` }), el('button', { type: 'button', className: 'second', textContent: 'Play again', onclick: () => { start(); body.querySelector('h4').focus({ preventScroll: true }); } })); body.querySelector('h4').focus({ preventScroll: true }); };
  box.append(el('summary', { textContent: 'Practise the five JoSAA rounds with this list' }), el('p', { className: 'note', textContent: 'It uses the real closing ranks of each round in 2026. In the real one you also pay a fee and upload papers, and 2027 will close differently.' }), body); box.ontoggle = () => { if (box.open && !body.childElementCount) start(); };
  return box;
}
const sourceLine = (s, lead = 'From ') => el('p', { className: 'fineprint' }, lead, ...s.flatMap((x, i) => (i % 2 ? [] : [i ? ' and ' : '', el('a', { href: x, target: '_blank', rel: 'noopener', textContent: s[i + 1] })])), '. Rules can change, so check the new ones for your year.');
const answers = (id, r) => el('dl', {}, ...SEATS[id].rounds[r][1].map(([t, d]) => el('div', {}, el('dt', { textContent: t }), el('dd', { textContent: d }))));
function after(list = [], id = 'main') {
  return el('details', { className: 'after' }, el('summary', { textContent: `What to do when ${SEATS[id].name} offers you a seat` }), ...(list.some(Boolean) ? [offered(list, id)] : []), el('h3', { textContent: 'What each answer means' }), answers(id, 0), el('p', {}, el('a', { href: `#after/seat/${id}`, textContent: 'Every round, and the papers you need' })));
}

/* ---------- after your result ---------- */
/** Kept apart from everything else, so family income and ticked papers can never go to an account. */
const own = (key) => ({ get: () => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } }, set: (v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* nothing to do */ } } });
const money = own('collego-money'), ticked = own('collego-papers'), AFTER = { seat: 'You\'ve got a seat', papers: 'Papers to carry', money: 'Help with fees' };
function drawAfter(tab, id) {
  tab = AFTER[tab] ? tab : 'seat'; const usual = SITE === 'advanced' || !SEATS[SITE] ? 'main' : SITE; id = SEATS[id] ? id : usual;
  const go = (t, x) => { history.replaceState(history.state, '', `#after/${t}/${x}`); shown = location.hash; drawAfter(t, x); arrive($('afterbody').children); };
  $('aftertabs').replaceChildren(...Object.entries(AFTER).map(([k, t]) => { const b = el('button', { type: 'button', textContent: t, onclick: () => { go(k, id); $('aftertabs').querySelector('[aria-pressed=true]').focus(); } }); pressed(b, k === tab); return b; }));
  const which = el('div', { className: 'pills sub', role: 'group', ariaLabel: 'Counselling' }, ...Object.keys(SEATS).map((k) => { const b = el('button', { type: 'button', onclick: () => { go(tab, k); $('afterbody').querySelector('.pills [aria-pressed=true]').focus(); } }, icon(EXAM_ICONS[k]), k === 'main' ? 'JEE (JoSAA)' : EXAMS[k].name); pressed(b, k === id); return b; }));
  if (tab === 'money') { drawMoney(); return; }
  if (tab === 'papers') { drawPapers(id, which); return; }
  const s = SEATS[id], mine = LISTS.find((l) => l.from.includes(id)), has = you[mine.list].length;
  const card = el('section', { className: 'round', ariaLive: 'polite' }), turns2 = el('div', { className: 'pills sub', role: 'group', ariaLabel: 'Round' }), put = (r) => { [...turns2.children].forEach((b, i) => pressed(b, i === r)); card.replaceChildren(el('h2', { textContent: s.rounds[r][0] }), answers(id, r), el('p', { className: 'mind' }, el('b', { textContent: 'Watch out: ' }), s.rounds[r][2])); };
  turns2.append(...s.rounds.map(([name], r) => el('button', { type: 'button', textContent: name.replace(', the last', ''), onclick: () => { put(r); arrive([card]); } }))); put(0);
  $('afterbody').replaceChildren(which, el('p', { className: 'lead2' }, id === 'tnea' ? (has ? 'You\'ve saved some choices, so we can help you answer the seat you\'re given. ' : 'Save your choices to My list and we\'ll help you answer the seat you\'re given. ') : has ? 'You\'ve saved some choices, so we can tell you which ones above your seat could still open up. ' : 'Save your choices to My list and we\'ll tell you which ones above your seat could still open up. ', el('a', { href: has ? '#list' : examHref(id), textContent: has ? 'Check my seat' : `See ${EXAMS[id].name} colleges` })),
    turns2, card, sourceLine(s.source)); showOn();
}
/** Brings the picked button into view when a row of them scrolls sideways. */
const showOn = (rows = '#after .pills') => { for (const row of document.querySelectorAll(rows)) { const on = row.querySelector('[aria-pressed=true]'); if (on) row.scrollLeft = on.offsetLeft - row.offsetLeft - 24; } };
function drawPapers(id, which) {
  const p = PAPERS[id], says = el('p', { className: 'readycount', role: 'status' }), mine = () => ticked.get()[id] || [];
  const count = () => { const n = p.all.filter((x) => mine().includes(x)).length; says.textContent = n === p.all.length ? 'You have everything on the main list.' : `${n} of ${p.all.length} ready.`; };
  const row = (what, who = '') => { const box = el('input', { type: 'checkbox', checked: mine().includes(what), onchange: () => { const all = ticked.get(); all[id] = box.checked ? [...mine(), what] : mine().filter((x) => x !== what); ticked.set(all); count(); } }); return el('li', {}, el('label', {}, box, el('span', {}, who ? el('b', { textContent: `${who}: ` }) : '', what))); };
  count(); $('afterbody').replaceChildren(which, says, el('ul', { className: 'tocarry' }, ...p.all.map((x) => row(x))), el('h2', { textContent: 'Only if it applies to you' }), el('ul', { className: 'tocarry' }, ...p.some.map(([who, what]) => row(what, who))), el('p', { className: 'mind', textContent: p.note }), el('button', { type: 'button', className: 'second', textContent: 'Print this list', onclick: () => print() }), sourceLine(p.source), el('p', { className: 'fineprint', textContent: 'Your ticks stay in this browser.' })); showOn();
}
function drawMoney() {
  const m = { to: SITE === 'neet' ? 'med' : 'eng', cat: '', income: '', state: '', girl: false, pwd: false, ...money.get() }, out = el('div', { className: 'grants', ariaLive: 'polite' }), now = today();
  const pick = (k, label, list) => { const s = el('select', {}, ...list.map(([value, textContent]) => el('option', { value, textContent }))); s.value = m[k]; s.onchange = () => { m[k] = k === 'income' && s.value ? +s.value : s.value; keep(); }; return el('label', {}, label, s); };
  const tick = (k, label) => { const i = el('input', { type: 'checkbox', checked: m[k], onchange: () => { m[k] = i.checked; keep(); } }); return el('label', { className: 'tick' }, i, label); };
  const card = (g) => el('article', { className: 'grant' }, el('h3', { textContent: g.name }), el('p', { className: 'gives', textContent: g.gives }), el('p', { textContent: g.who }), g.till ? el('p', { className: g.till >= now ? 'due2' : 'shut2', textContent: g.till >= now ? `Apply by ${dayMonth(g.till, true)}` : `Closed for this year on ${dayMonth(g.till, true)}` }) : null, g.how ? el('p', { textContent: `${g.how}.` }) : null, el('p', { className: 'fineprint' }, el('a', { href: g.apply, target: '_blank', rel: 'noopener', textContent: 'Official site' }), '. These details are from ', el('a', { href: g.source[0], target: '_blank', rel: 'noopener', textContent: g.source[1] }), '.'));
  const rank2 = (g) => (!g.till ? 1 : g.till >= now ? 2 : 0), paint = () => { const all = grantsFor(m), free = all.filter((g) => !g.loan).sort((a, b) => rank2(b) - rank2(a)); out.replaceChildren(el('h2', { textContent: `${free.length} that could fit you` }), el('div', { className: 'grid2' }, ...free.map(card)), el('h2', { textContent: 'If you need a loan' }), el('div', { className: 'grid2' }, ...all.filter((g) => g.loan).map(card))); }, keep = () => { money.set(m); paint(); };
  paint(); $('afterbody').replaceChildren(el('form', { className: 'mine', onsubmit: (e) => e.preventDefault() }, pick('to', 'You\'re going for', [['eng', 'Engineering'], ['med', 'Medical or dental']]), pick('income', 'Family income in a year', INCOMES), pick('cat', 'Category', [['', 'Any'], ['GEN', 'General'], ['EWS', 'EWS'], ['OBC', 'OBC'], ['SC', 'SC'], ['ST', 'ST']]), pick('state', 'Your state', [['', 'Any'], ...[...$('mainstate').options].filter((o) => o.value).map((o) => [o.value, o.textContent])]), tick('girl', 'I\'m a girl'), tick('pwd', 'I have a disability of 40% or more')), el('p', { className: 'fineprint', textContent: 'This never leaves your browser, not even if you sign in.' }), out, el('p', { className: 'fineprint' }, 'This isn\'t every scholarship. Many states and colleges have their own, so ask your college\'s office too. Never pay anyone to apply.')); showOn();
}

/* ---------- front page ---------- */
const EXAMS = {
  main: { name: 'JEE Main', from: 1000, to: 80000, start: 15000, get: () => you.ranks['main-crl'], set: (r) => { you.ranks['main-crl'] = r; drawRanks('main'); }, marks: 'main' },
  advanced: { name: 'JEE Advanced', from: 50, to: 25000, start: 4000, get: () => you.ranks['advanced-crl'], set: (r) => { you.ranks['advanced-crl'] = r; drawRanks('advanced'); }, marks: 'advanced' },
  neet: { name: 'NEET', from: 40, to: 40000, start: 5000, get: () => you.neet, set: (r) => { you.neet = r; $('neetrank').value = num(r); }, marks: 'neet' },
  kcet: { name: 'KCET', from: 1500, to: 140000, start: 15000, get: () => you.kcet, set: (r) => { you.kcet = r; $('kcetrank').value = num(r); } },
  comedk: { name: 'COMEDK', from: 300, to: 110000, start: 12000, get: () => you.comedk, set: (r) => { you.comedk = r; $('comedkrank').value = num(r); } },
  mht: { name: 'MHT CET', from: 50, to: 150000, start: 12000, get: () => you.mht, set: (r) => { you.mht = r; $('mhtrank').value = num(r); } },
  tnea: { name: 'TNEA', from: 100, to: 230000, start: 20000, get: () => you.tnea, set: (r) => { you.tnea = r; $('tnearank').value = num(r); } },
  keam: { name: 'KEAM', from: 100, to: 70000, start: 8000, get: () => you.keam, set: (r) => { you.keam = r; $('keamrank').value = num(r); } },
  wbjee: { name: 'WBJEE', from: 50, to: 100000, start: 10000, get: () => you.wbjee, set: (r) => { you.wbjee = r; $('wbjeerank').value = num(r); } },
  vit: { name: 'VITEEE', from: 4000, to: 110000, start: 30000, get: () => you.vit, set: (r) => { you.vit = r; $('vitrank').value = num(r); } },
};
let exam = SITE || (EXAMS[you.exam] ? you.exam : 'main'), spots = [], rankNow = 0, typing = false;
const toSlide = (r, { from, to } = EXAMS[exam]) => Math.max(0, Math.min(1000, Math.log(r / from) / Math.log(to / from) * 1000));
const toRank = (v, { from, to } = EXAMS[exam]) => { const r = from * (to / from) ** (v / 1000), step = 10 ** Math.max(0, Math.floor(Math.log10(r)) - 1); return Math.round(r / step) * step; };
$('pick').append(...Object.entries(EXAMS).map(([id, e]) => el('label', {}, el('input', { type: 'radio', name: 'exam', value: id, checked: id === exam, onchange: () => { exam = id; you.exam = id; save(); stage(); } }), el('span', {}, icon(EXAM_ICONS[id]), e.name))));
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
  if (!typing) { $('startrank').value = how() === 'rank' ? num(rank) : backFrom(rank); if (how() !== 'rank') $('asknote').textContent = `About rank ${num(rank)}`; }
  let open = 0, all = 0; for (const [node, closing, shot] of spots) { const on = closing >= rank; if (node.classList.contains('open') !== on) { node.classList.toggle('open', on); if (on && !shot) move(node.firstChild, { scale: [1, 2.1, 1.35] }, { duration: 380 }); } if (!shot) { open += on; all++; if (room) placeName(node, on, slide); } }
  $('drag').setAttribute('aria-valuetext', `Rank ${num(rank)}, ${open} of ${all} shown are open`); $('openfor').textContent = `${open} of these ${all} were open at rank ${num(rank)}`;
}
const slim = matchMedia('(max-width: 760px)'), BRIEF = { 'Computer Science': 'CSE', Mechanical: 'Mech', Electronics: 'ECE', 'AI and ML': 'AI' };
slim.onchange = () => stage();
async function stage(sweep = false) {
  const e = EXAMS[exam]; $('startgo').textContent = exam === 'vit' ? 'See all VIT branches' : `See all ${e.name} colleges`; drawHow(); $('startpick').hidden = exam === 'vit';
  let data; try { [data, papers] = await Promise.all([load('start'), how() === 'rank' ? papers : load('marks')]); } catch { data = {}; }
  if (!papers && how() !== 'rank') { you.how = 'rank'; } drawHow();
  spots = (data[exam] || []).map(([name, course, closing]) => { const x = toSlide(closing, e) / 10, node = el('div', { className: 'spot' }, el('i'), el('span', {}, el('b', { textContent: name }), ` ${slim.matches ? BRIEF[course] || course : course}`)); node.at = x; return [node, closing]; });
  $('climb').replaceChildren(...spots.map(([node]) => node)); measure(); drawSoon(); drawDoors();
  await loadPlaces();
  const shots = shotsFor(exam, data[exam] || []);
  $('shots').replaceChildren(...shots.map(([a]) => a)); arrive($('shots').children); spots.push(...shots.map(([a, c]) => [a, c, true]));
  const rank = e.get() || e.start, end = toSlide(rank, e);
  if (sweep !== true || matchMedia('(prefers-reduced-motion: reduce)').matches) { line(end, rank); return; }
  let first, stopped = false; const stop = () => { stopped = true; }; for (const t of ['pointerdown', 'keydown']) $('home').addEventListener(t, stop, { once: true, capture: true });
  const step = (now) => { first ??= now; if (stopped) { return; } const t = Math.min(1, (now - first) / 1100), ease = 1 - (1 - t) ** 3; if (t < 1) { line(1000 + (end - 1000) * ease); requestAnimationFrame(step); } else line(end, rank); };
  requestAnimationFrame(step);
}
$('drag').oninput = () => line(+$('drag').value);
/* Rank, percentile or marks: whichever someone has, the line only knows ranks. */
const HOW = { rank: 'Rank', percentile: 'Percentile', marks: 'Marks' }, hows = () => (exam === 'main' || exam === 'mht' ? ['rank', 'percentile', 'marks'] : exam === 'kcet' ? ['rank'] : ['rank', 'marks']); // KCET marks need Class 12 marks too, so they're only on its own page
const how = () => (!you.how && exam === 'mht' ? 'percentile' : hows().includes(you.how) ? you.how : 'rank'), scoreBox = () => (exam === 'main' ? (how() === 'marks' ? 'mainmarks' : 'mainscore') : exam === 'mht' && how() === 'marks' ? 'mhtmarks' : `${exam}score`);
let papers = null, ladder = {};
/** The rank for a percentile or marks: { rank: [best, worst], use }, or null if the figures don't reach that far. */
function rankFrom(n) {
  if (exam === 'main' && how() === 'percentile') { const r = roughly(mainRank(n, papers.main[2026])); return { rank: [r, r], use: r }; }
  if (exam === 'main') { const { rank, use } = fromMarks(papers, n); return use ? { rank, use } : null; }
  if (exam === 'tnea') { const r = mhtRank(papers.tneaLadder, n); return r ? { rank: [roughly(r), roughly(r)], use: roughly(r) } : null; }
  if (exam === 'mht' && how() === 'percentile') { const r = mhtRank(papers.mhtLadder, n); return r ? { rank: [roughly(r), roughly(r)], use: roughly(r) } : null; }
  if (ROUGH[exam]) { const r = estimated(papers[exam], exam === 'vit' ? n / FULL.vit * 100 : n); return r ? { rank: r.map(roughly), use: roughly(Math.sqrt(r[0] * r[1])) } : null; }
  if (exam === 'neet') { const r = neetRank(papers.neet[2026], n); return r ? { rank: [roughly(r), roughly(r)], use: roughly(r) } : null; }
  const r = advancedRank(papers.advanced[2026].CRL, n); return r ? { rank: r, use: middle(r) } : null;
}
/** The other way round, for when someone drags the line. */
function backFrom(rank) {
  if (exam === 'mht' && how() === 'percentile') { const l = papers.mhtLadder, i = l.findIndex(([, r]) => r >= rank); if (i < 1) return String(l.at(i)[0]); const [[p1, r1], [p2, r2]] = [l[i - 1], l[i]]; return String(+(p1 - (p1 - p2) * (rank - r1) / (r2 - r1 || 1)).toFixed(2)); }
  if (how() === 'percentile') return String(+(100 - rank / papers.main[2026] * 100).toFixed(2));
  const id = `${exam}${exam === 'main' ? you.shift : ''}`, steps = ladder[id] ??= Array.from({ length: LIMITS[scoreBox()] + 1 }, (_, n) => [n, rankFrom(n)?.use]).filter(([, r]) => r);
  return String(steps.reduce((best, s) => (Math.abs(Math.log(s[1] / rank)) < Math.abs(Math.log(best[1] / rank)) ? s : best))[0]);
}
function drawHow() {
  const all = hows(), h = how(), box = $('startrank'); $('how').hidden = all.length < 2;
  $('how').replaceChildren($('how').querySelector('legend'), ...all.map((k) => el('label', {}, el('input', { type: 'radio', name: 'how', value: k, checked: k === h, onchange: () => { you.how = k; save(); stage().then(() => { $('how').querySelector(':checked')?.focus(); }); } }), el('span', { textContent: exam === 'mht' && k === 'rank' ? 'Merit number' : HOW[k] }))));
  document.querySelector('.ask').classList.toggle('long', h !== 'rank'); $('askbefore').textContent = h === 'rank' ? 'rank ' : ''; $('askafter').textContent = h === 'rank' ? '' : ` ${h}`; box.setAttribute('aria-label', `Your ${EXAMS[exam].name} ${h}`); box.maxLength = { rank: 9, percentile: 11, marks: 3 }[h]; box.inputMode = h === 'percentile' ? 'decimal' : 'numeric'; box.removeAttribute('aria-invalid');
  $('shift3').hidden = !(exam === 'main' && h === 'marks'); if (!$('shift3').hidden && papers) fillShifts($('shift3'), papers, null); $('asknote').textContent = '';
}
function readStart() {
  const box = $('startrank'), h = how(), note = $('asknote'); if (h === 'rank') { const r = rankIn(box, exam, note); if (r) line(toSlide(r), r); return !!r; }
  const n = readScore(box.value, LIMITS[scoreBox()], h === 'percentile' ? 7 : 0), bad = Number.isNaN(n); if (bad) box.setAttribute('aria-invalid', 'true'); else box.removeAttribute('aria-invalid');
  if (bad || n === null) { note.textContent = bad ? (h === 'percentile' ? 'A percentile is between 0 and 100, like 98.5.' : `Marks are a whole number from 0 to ${LIMITS[scoreBox()]}.`) : ''; return false; }
  const r = rankFrom(n); if (!r) { note.textContent = 'These marks are below what the figures cover, so there\'s no rank to show.'; return false; }
  you.scores[scoreBox()] = box.value.trim(); save(); note.textContent = `${r.rank[0] === r.rank[1] ? 'About rank' : 'Rank'} ${span(r.rank)}${exam === 'main' && h === 'marks' && you.shift.length < 5 ? '. Pick your shift for a closer answer' : ''}`; line(toSlide(r.use), r.use); return true;
}
$('startrank').oninput = () => { typing = true; readStart(); };
$('shift3').onchange = () => { you.shift = $('shift3').value; save(); typing = true; readStart(); typing = false; };
$('startrank').onfocus = () => $('startrank').select();
$('startrank').onblur = () => { typing = false; const box = $('startrank'); if (box.hasAttribute('aria-invalid')) return; if (how() === 'rank') box.value = num(rankNow); else if (!box.value.trim()) box.value = backFrom(rankNow); };
/** The box at the top: an exam, a rank and one button. */
function quickly() {
  const pick = $('quickexam'), box = $('quickrank'), oops = $('quickoops'); if (!pick.options.length) pick.append(...[['Engineering', SIDES.eng], ['Medical', SIDES.med]].map(([label, ids]) => el('optgroup', { label }, ...ids.map((id) => el('option', { value: id, textContent: EXAMS[id].name })))));
  const turn = () => { const id = pick.value, had = EXAMS[id].get(); $('quickask').textContent = { mht: 'Your state merit number', neet: 'Your all India rank', main: 'Your common rank', advanced: 'Your common rank', kcet: 'Your engineering rank', tnea: 'Your TNEA rank', keam: 'Your engineering rank', wbjee: 'Your general rank (GMR)' }[id] || 'Your rank'; box.value = had ? num(had) : ''; box.placeholder = `like ${num(EXAMS[id].start)}`; box.removeAttribute('aria-invalid'); oops.textContent = ''; $('quickmarks').hidden = id === 'keam' || id === 'wbjee'; $('quickmarks').href = examHref(id); $('quickmarks').textContent = id === 'comedk' || id === 'vit' || id === 'neet' || id === 'kcet' || id === 'tnea' || id === 'advanced' ? 'I only have my marks' : 'I only have marks or a percentile'; };
  pick.onchange = turn; box.oninput = () => rankIn(box, pick.value, oops); turn();
  $('quick').onsubmit = (e) => { e.preventDefault(); const id = pick.value, n = rankIn(box, id, oops); if (!n) { if (!oops.textContent) oops.textContent = 'Type your rank first.'; box.focus(); return; } EXAMS[id].set(n); save(); setMode(id, 'rank'); goTo(id); };
}
let wanted = ''; // an exam whose results should open as soon as its page does
/** Hands what's on the front page to the exam's own page. */
function carry() {
  EXAMS[exam].set(rankNow); const h = how(); if (h !== 'rank') { const id = scoreBox(); you.scores[id] = $('startrank').value.trim(); for (const b of id === 'mainmarks' ? ['mainmarks', 'mainmarks2'] : [id]) $(b).value = you.scores[id]; }
  save(); setMode(exam, h);
}
$('start').onsubmit = (e) => { e.preventDefault(); if ($('startrank').hasAttribute('aria-invalid')) { $('startrank').focus(); return; } carry(); goTo(exam); };
$('startpick').onclick = async () => { const board = boards[exam]; if ($('startrank').hasAttribute('aria-invalid')) { $('startrank').focus(); return; } carry(); await results(board); openDrawer(board, () => goTo(board.id)); };

/* ---------- browsing colleges ---------- */
const medical = (id) => (id === 'neet' ? { courses: ['MBBS'] } : {}); // NEET's list opens on medical colleges
const browse = { exam: SITE && SITE !== 'vit' ? SITE : 'all', filters: { ...NO_FILTERS, ...medical(SITE) }, sort: 'nirf', limit: 24, placeholder: 'Search college or place' };
const PICKS = { main: 'JEE Main', advanced: 'IITs', vit: 'VIT' }, sideOf = (id) => (id === 'all' ? 'all' : SIDES[id] ? id : SIDES.med.includes(id) ? 'med' : 'eng');
function pickBrowse(id) { browse.exam = id; browse.limit = 24; browse.filters = { ...NO_FILTERS, ...medical(id), words: browse.filters.words }; $('browsetools').replaceChildren(); drawBrowse(); }
/** Every college once, with each exam that leads to it. This only needs the places file, so it's quick. */
function everyCollege(side) {
  const by = new Map(), from = { jee: (n) => (/^IIT /.test(n) ? 'advanced' : 'main'), kcet: () => 'kcet', comedk: () => 'comedk', mht: () => 'mht', tnea: () => 'tnea', keam: () => 'keam', wbjee: () => 'wbjee', neet: () => 'neet' };
  for (const [g, examOf] of Object.entries(from)) if (side === 'all' || (side === 'med') === (g === 'neet')) for (const [name, info] of Object.entries(places[g])) {
    const key = g === 'comedk' && info.kcet ? `kcet ${info.kcet}` : `${g} ${name}`, same = by.get(key), exam = examOf(name); if (same) { if (!same.exams.includes(exam)) same.exams.push(exam); } else by.set(key, { name, info, exam, exams: [exam] });
  }
  if (side !== 'med') for (const [campus, info] of Object.entries(places.vit)) by.set(`vit ${campus}`, { name: campus, title: `VIT ${campus}`, info, exam: 'vit', exams: ['vit'] });
  return [...by.values()];
}
const showMore = (left) => el('button', { type: 'button', className: 'all', textContent: `Show more (${num(left)} left)`, onclick: () => { browse.limit += 48; drawBrowse(); } });
let browsed = ''; const browsing = () => JSON.stringify([browse.exam, browse.limit, browse.filters, browse.sort, browse.place || '']);
async function drawBrowse(fresh = false) {
  const { exam } = browse, side = sideOf(exam), wide = exam === 'all' || !!SIDES[exam];
  $('browseside').replaceChildren(...[['all', 'All colleges', 'globe'], ['eng', 'Engineering', 'gear'], ['med', 'Medical', 'steth']].map(([id, t, i]) => pressed(el('button', { type: 'button', onclick: () => pickBrowse(id === 'med' ? 'neet' : id) }, icon(i), t), side === id)));
  $('browseexam').hidden = side !== 'eng'; $('browseexam').replaceChildren(...['eng', ...SIDES.eng.filter((id) => id !== 'vit')].map((id) => pressed(el('button', { type: 'button', textContent: id === 'eng' ? 'Every exam' : PICKS[id] || EXAMS[id].name, onclick: () => pickBrowse(id) }), exam === id)));
  showOn('#colleges .pills:not(.small)'); if (wide) return drawEvery(exam, fresh);
  browse.id = 'browse'; browse.kinds = boards[exam].kinds;
  let data; try { [data] = await Promise.all([load(boards[exam].file), loadPlaces()]); } catch { $('browserows').replaceChildren(offline()); return; }
  if (exam !== browse.exam) return;
  if ($('browsetools').dataset.wide) { $('browsetools').replaceChildren(); delete $('browsetools').dataset.wide; }
  toolbar(browse, $('browsetools'), () => { browse.limit = Math.max(24, browse.limit); drawBrowse(); }, ['nirf', 'hard', 'safe', 'name']);
  const every = catalog(exam, data); let found = narrow(every, browse.filters, about(exam));
  if (!found.length && exam === 'neet' && browse.filters.words && browse.filters.courses.length === 1) { const both = narrow(every, { ...browse.filters, courses: [] }, about(exam)); if (both.length) { browse.filters.courses = []; found = both; toolbar(browse, $('browsetools'), () => drawBrowse()); } } // it's on the other side of the switch
  const by = new Map(); for (const o of found) { if (!by.has(o.institute)) by.set(o.institute, []); by.get(o.institute).push(o); }
  // A college is as hard as its hardest course.
  const list = order([...by].map(([institute, all]) => ({ institute, all, closing: all.map((o) => o.closing).filter(Boolean).sort((a, b) => a[2] - b[2])[0] || [0, 0, 1e9] })), browse.sort, about(exam));
  $('browsecount').textContent = `${found.meant ? `Showing “${found.meant}”: ` : ''}${num(list.length)} ${list.length === 1 ? 'college' : 'colleges'}${exam === 'neet' && found.length === list.length ? '' : `, ${num(found.length)} ${found.length === 1 ? 'course' : 'courses'}`}`;
  paintCards(list.slice(0, browse.limit).map((c) => collegeCard(exam, c.institute, [about(exam)(c.institute).place, ...(exam === 'neet' && c.all.length === 1 ? [] : [`${c.all.length} ${c.all.length === 1 ? 'course' : 'courses'}`])])), list.length, fresh);
}
function paintCards(cards, total, fresh) {
  const box = $('browserows'), change = () => box.replaceChildren(...(cards.length ? cards : [el('p', { className: 'nothing', textContent: 'No college matches. Try fewer filters.' })]), ...(total > browse.limit ? [showMore(total - browse.limit)] : []));
  if (fresh) { change(); arrive(box.children); } else slide(box, change);
  browsed = browsing();
}
async function drawEvery(side, fresh) {
  await loadPlaces(); if (browse.exam !== side) return; const box = $('browsetools'), f = browse.filters;
  if (!box.dataset.wide || !box.childElementCount) {
    const find = el('input', { type: 'search', maxLength: 80, placeholder: browse.placeholder, value: f.words, oninput: () => { f.words = find.value; browse.filters.words = find.value; browse.limit = 24; drawBrowse(); } }), where = el('select', { onchange: () => { browse.place = where.value; browse.limit = 24; drawBrowse(); } }); find.setAttribute('aria-label', browse.placeholder); where.setAttribute('aria-label', 'State');
    box.dataset.wide = 1; box.replaceChildren(find, where);
  }
  const state = ({ exam, info }) => (exam === 'vit' ? { Vellore: 'Tamil Nadu', Chennai: 'Tamil Nadu', Bhopal: 'Madhya Pradesh', Amaravati: 'Andhra Pradesh' }[info.name] || info.place : exam === 'kcet' || exam === 'comedk' ? 'Karnataka' : exam === 'mht' ? 'Maharashtra' : exam === 'tnea' ? 'Tamil Nadu' : exam === 'keam' ? 'Kerala' : exam === 'wbjee' ? 'West Bengal' : info.place), all = everyCollege(side), where = box.querySelector('select'), states = [...new Set(all.map(state).filter(Boolean))].sort();
  where.replaceChildren(el('option', { value: '', textContent: 'All states' }), ...states.map((t) => el('option', { textContent: t }))); if (!states.includes(browse.place)) browse.place = ''; where.value = browse.place;
  const asked = browse.filters.words.trim().toLowerCase().split(/\s+/).filter(Boolean), texts = new Map(asked.length ? all.map((c) => [c, `${c.title || c.name} ${c.info.place || ''} ${state(c) || ''} ${also(c.name, c.info.place)}`.toLowerCase()]) : []), words = respell(asked, [...texts.values()]), list = all.filter((c) => (!browse.place || state(c) === browse.place) && words.every((w) => texts.get(c).includes(w)));
  list.sort((a, b) => (a.info.nirf || 999) - (b.info.nirf || 999) || !!b.info.photo - !!a.info.photo || !!b.info.logo - !!a.info.logo || a.name.localeCompare(b.name));
  $('browsecount').textContent = `${words.join() === asked.join() ? '' : `Showing “${words.join(' ')}”: `}${num(list.length)} ${list.length === 1 ? 'college' : 'colleges'}${side === 'all' ? ', from every exam here' : ''}`;
  paintCards(list.slice(0, browse.limit).map((c) => { const card = collegeCard(c.exam, c.name, [c.info.place, c.exams.map((id) => EXAMS[id].name).join(', ')]); if (c.exam === 'vit') { card.href = examHref('vit'); card.querySelector('b').textContent = c.title; } card.dataset.key = `${c.exam} ${c.name}`; return card; }), list.length, fresh);
}

/* ---------- one college ---------- */
/** Four colleges whose middle course closed nearest to this one's. */
function alike(all, name) {
  const by = new Map(); for (const o of all) if (o.closing?.[2]) { if (!by.has(o.institute)) by.set(o.institute, { kind: o.kind, ranks: [] }); by.get(o.institute).ranks.push(o.closing[2]); }
  const mid = (v) => v.ranks.sort((a, b) => a - b)[v.ranks.length >> 1], me = by.get(name); if (!me) return [];
  const at = Math.log(mid(me)); return [...by].filter(([n, v]) => n !== name && v.kind === me.kind).map(([n, v]) => [n, Math.abs(Math.log(mid(v)) - at)]).sort((a, b) => a[1] - b[1]).slice(0, 4).map(([n]) => n);
}
async function shareThis(title, url = location.href) {
  usage.saw('shared', { what: url.includes('#family?') ? 'family' : url.includes('#compare') ? 'comparison' : url.includes('#see?') ? 'results' : url.includes('#college/') ? 'college' : 'page' });
  try { if (navigator.share) await navigator.share({ title, url }); else { await navigator.clipboard.writeText(url); toast('Link copied'); } } catch (e) { if (e.name !== 'AbortError') toast('Copy the link from the address bar'); }
}
/** The answer first: what your rank could get you at this college. */
function chancesHere(board, here, total) {
  const safe = here.filter((o) => o.band === 'safe'), best = safe[0] || [...here].sort((a, b) => b.p - a.p)[0], up = here.find((o) => o !== best && o.band !== 'safe' && (!best || o.ratio < best.ratio));
  const one = (title, o) => el('div', {}, el('small', { textContent: title }), el('b', { textContent: o.course }), el('span', { className: `tag ${o.band}`, textContent: bandName(board.id, o.band) }));
  return el('div', { className: `myodds${here.length ? '' : ' no'}` }, el('h2', { textContent: here.length ? `${here.length === total ? (total === 1 ? 'The only course here is' : `All ${num(total)} courses are`) : `${num(here.length)} of ${num(total)} courses ${here.length === 1 ? 'is' : 'are'}`} within reach` : 'Nothing here is within reach yet' }),
    here.length ? el('div', {}, one(safe.length ? 'Best safe choice' : 'Your best chance', best), ...(up ? [one('Worth a try above it', up)] : [])) : el('p', {}, `Every course closed well before your ${board.name} ${board.rank()} in 2026. `, el('a', { href: examHref(board.id), textContent: 'See the colleges that fit it' })));
}
async function drawCollege(exam, name) {
  const box = $('college'), board = boards[exam];
  if (!board) { location.replace('#colleges'); return; }
  let data, rounds, notes; try { [data, , notes] = await Promise.all([loadWhole(board.file), loadPlaces(), load('notes').catch(() => ({}))]); } catch { return () => box.replaceChildren(el('h1', { tabIndex: -1, textContent: name }), offline()); }
  if (exam === 'main' && !special) await loadSpecial();
  if (board.has() && !board.all.length) board.all = board.find(data);
  const info = about(exam)(name), kind = catalog(exam, data).find((o) => o.institute === name)?.kind;
  if (!kind) return () => box.replaceChildren(el('h1', { tabIndex: -1, textContent: 'We don\'t have that college' }), el('p', {}, el('a', { href: '#colleges', textContent: 'Browse every college' })));
  const h1 = el('h1', { tabIndex: -1, textContent: proper(name) }), out = (href, text, name) => el('a', { className: 'second', href, target: '_blank', rel: 'noopener' }, icon(name), text), note = notes[info.article] || {};
  const fact = (k, v, name) => (v ? el('div', {}, el('dt', {}, icon(name), k), el('dd', { textContent: v })) : null);
  const mine = single(exam) ? you[`${exam}category`] : you.category, choice = $(`${exam}category`).cloneNode(true); choice.id = 'collegecategory'; choice.value = mine; choice.setAttribute('aria-label', 'Category');
  const find = el('input', { type: 'search', maxLength: 80, placeholder: 'Find a course' }); find.setAttribute('aria-label', 'Find a course here');
  const rows = el('div', { className: 'seats' }), opened = new Set(), here = board.has() ? order(board.all.filter((o) => o.institute === name && o.band), 'hard') : [], reach = new Set(here.map((o) => o.key));
  const paint = () => {
    const code = choice.value, g = exam === 'neet' ? (code === 'GEN' ? 'Open' : code.replace('-NCL', '')) : exam === 'kcet' ? `${code}G` : single(exam) ? code : code === 'GEN' ? 'OPEN' : code;
    const list = seatsAt(exam, data, name, g, exam === 'mht' ? you.mhtfemale : you.female).filter((x) => x.course.toLowerCase().includes(find.value.trim().toLowerCase()));
    const groups = [...list.reduce((m, x) => m.set(x.key, [...(m.get(x.key) || []), x]), new Map()).values()]; if (code === mine) groups.sort((a, b) => reach.has(b[0].key) - reach.has(a[0].key)); // what you could get comes first
    rows.replaceChildren(...(list.length ? groups.map((l) => course(l, code === mine)) : [el('p', { className: 'nothing', textContent: 'No seats here for that category or course.' })]));
  };
  function course(lines, own) {
    const x = lines[0], box = el('div', { className: 'item course' }, el('div', { className: 'which' }, el('strong', { textContent: x.course }), el('small', { textContent: [x.degree, feeText(x)].filter(Boolean).join(', ') })), el('div', {}, ...lines.map((l) => seat(l, own))), saveButton(x.key, board, x.course)); box.dataset.key = x.key; return box;
  }
  function seat(x, own) {
    const o = own && board.all.find((k) => k.key === x.key), pools = o ? o.pools.filter((p) => !x.quota || (p.quota === x.quota && !!p.female === !!x.female)) : [], band = pools.length ? bandAt(Math.max(...pools.map((p) => p.p))) : '', id = `${x.key}|${x.quota}|${x.female}`, item = el('div', { className: 'line' }), open = el('button', { type: 'button', className: 'name', textContent: [{ HS: 'Home state', OS: 'Other states', GO: 'Goa', JK: 'Jammu and Kashmir', LA: 'Ladakh', HU: 'Home area', OHU: 'Other areas', SL: 'Whole state', IN: 'All India seats' }[x.quota], x.female ? (x.quota ? 'women only' : 'Women only') : ''].filter(Boolean).join(', ') || 'Closing rank' });
    const toggle = async (first) => {
      const on = opened.has(id), was = item.querySelector('.more'); open.setAttribute('aria-expanded', on); if (!on) { if (was) fold(was); return; }
      const more = el('div', { className: 'more' }); item.append(more);
      if (x.at !== undefined) { rounds ??= await load('rounds').catch(() => null); const r = rounds?.[x.at]; if (r) more.append(el('figure', {}, trend([['R1', x.first], ['R2', r[1]], ['R3', r[2]], ['R4', r[3]], ['Final', x.closing[2]]], 0) || '', el('figcaption', { textContent: `How the closing rank moved through 2026's rounds.${r[0] ? ` The best rank to take one of these seats was ${num(r[0])}.` : ''}` }))); }
      const chart = trend(key3(x.closing), 0); if (chart) more.append(el('figure', {}, chart, el('figcaption', { textContent: 'The final closing rank each year.' })));
      const left = exam === 'main' && special?.get(x.at); if (left?.some(Boolean)) more.append(el('p', { textContent: `In CSAB's special rounds, after JoSAA, it closed at ${left.map((r, i) => (r ? `${num(r)} in ${2026 - i}` : '')).filter(Boolean).join(', ')}.` }));
      if (!more.childElementCount) more.append(el('p', { textContent: 'This is new, so there are no earlier years to show.' }));
      if (!first) unfold(more);
    };
    open.onclick = () => { if (!opened.delete(id)) opened.add(id); toggle(); };
    const cell = (y, v) => el('span', { className: 'year' }, el('small', { textContent: y }), v ? num(v) : exam === 'tnea' ? 'not known' : 'none');
    item.append(el('div', { className: 'row' }, open, short(exam) ? null : cell('2024', x.closing[0]), cell('2025', x.closing[1]), cell('2026', x.closing[2]), el('span', { className: `tag ${band || ''}`, textContent: band ? bandName(exam, band) : pools.length ? 'Very unlikely' : '' })  )); toggle(true); return item;
  }
  choice.onchange = find.oninput = () => slide(rows, paint); paint();
  const map = info.at ? `https://www.openstreetmap.org/?mlat=${info.at[0]}&mlon=${info.at[1]}#map=14/${info.at[0]}/${info.at[1]}` : '', everything = catalog(exam, data), offered = everything.filter((o) => o.institute === name), wiki = info.article ? `https://en.wikipedia.org/wiki/${encodeURIComponent(info.article.replace(/ /g, '_'))}` : '';
  const main = info.photo ? { photo: info.photo, by: info.by, license: info.license, page: info.page } : null, shots = main ? [main, ...(note.photos || [])] : [], credit = el('p', { className: 'credit' });
  const look = (s, press) => { credit.replaceChildren('Photo by ', s.by, ', ', el('a', { href: s.page, textContent: s.license, target: '_blank', rel: 'noopener' })); const img = box.querySelector('.banner img'); if (press && img) { img.src = at(`photos/${s.photo}.webp`); move(img, { opacity: [.2, 1], scale: [1.04, 1] }, { duration: 350 }); } for (const b of gallery.children) pressed(b, b.dataset.v === s.photo); };
  const gallery = el('div', { className: 'gallery' }, ...(shots.length > 1 ? shots.map((s, i) => { const b = el('button', { type: 'button', ariaLabel: `Show photo ${i + 1} of ${shots.length}`, onclick: () => look(s, true) }, el('img', { src: at(`photos/small/${s.photo}.webp`), alt: '', width: 160, height: 100, loading: 'lazy' })); b.dataset.v = s.photo; return b; }) : [])); if (main) look(main);
  const similar = alike(everything, name), twin = exam === 'comedk' && info.kcet ? ['kcet', info.kcet] : exam === 'kcet' ? Object.entries(places.comedk).filter(([, c]) => c.kcet === name).map(([n]) => ['comedk', n])[0] : null;
  if (info.logo) h1.prepend(el('img', { className: 'crest', src: at(`logos/${info.logo}.webp`), alt: '', onerror: (e) => e.target.remove() }));
  const face = picture(exam, name, true); if (info.photo) face.style.backgroundImage = `url("${at(`photos/small/${info.photo}.webp`)}")`;
  const page = [el('div', { className: `banner${info.photo ? '' : ' plain'}` }, face, el('div', {}, h1, el('p', { textContent: [board.kinds[kind] ? { nit: 'NIT', iiit: 'IIIT' }[exam === 'main' && kind] || '' : exam === 'advanced' ? 'IIT' : '', info.place].filter(Boolean).join(', ') }))),
    ...(proper(name) === name ? [] : [el('p', { className: 'listed' }, 'On the counselling site, look for ', el('b', { textContent: name }), '.')]),
    ...(main ? [...(shots.length > 1 ? [gallery] : []), credit] : []),
    ...(twin ? [el('p', { className: 'twin' }, 'This college also takes ', el('a', { href: collegeLink(...twin), textContent: EXAMS[twin[0]].name }), '.')] : []),
    el('dl', { className: 'facts' }, fact(info.dental ? 'NIRF dental rank' : 'NIRF rank', info.nirf ? `${info.nirf} in ${info.year}` : '', 'trophy'), fact('Founded', info.founded, 'clock'), fact(whereWord(exam), info.place, 'pin'), fact('Campus', note.acres ? `${num(note.acres)} acres` : '', 'globe'), fact('Courses', num(offered.length), 'book'), fact('From home', far(info), 'pin'), fact('Type', single(exam) ? (board.kinds[kind] || '').replace(/ies$/, 'y').replace(/s$/, '') : '', 'college')),
    ...(board.has() ? [chancesHere(board, here, offered.length)] : []),
    note.text ? el('div', { className: 'intro' }, el('p', { textContent: note.text }), el('small', {}, 'From ', el('a', { href: wiki, target: '_blank', rel: 'noopener', textContent: 'Wikipedia' }), ', ', el('a', { href: 'https://creativecommons.org/licenses/by-sa/4.0/', target: '_blank', rel: 'noopener', textContent: 'CC BY-SA 4.0' }))) : '',
    el('div', { className: 'links' }, info.site ? out(info.site, 'Official website', 'globe') : '', map ? out(map, 'Map', 'pin') : '', wiki ? out(wiki, 'Wikipedia', 'book') : '', info.paper ? out(`https://www.nirfindia.org/nirfpdfcdn/2025/pdf/${info.dental ? 'Dental' : exam === 'neet' ? 'Medical' : 'Engineering'}/${info.paper}.pdf`, 'Placements and salaries (PDF)', 'chart') : '', el('button', { type: 'button', className: 'second', onclick: () => shareThis(`${name} on Collego`) }, icon('share'), 'Share'), el('a', { className: 'second', href: versusLink([[exam, name]]) }, icon('chart'), 'Compare with another'), info.at ? el('button', { type: 'button', className: 'second', onclick: () => askHome(() => show()) }, icon('pin'), you.home ? 'Change home city' : 'How far from home?') : ''),
    info.paper ? el('p', { className: 'fineprint', textContent: 'The placements PDF is what the college itself told NIRF for 2025: how many students graduated, got jobs or went on to study, and the middle salary. Trust it over averages in adverts.' }) : '',
    el('h2', { textContent: 'Courses and closing ranks' }), board.has() ? el('p', { className: 'note', textContent: `Chances are for your ${board.name} ${board.rank()}.` }) : el('p', { className: 'note' }, el('a', { href: examHref(exam), textContent: `Add your ${board.name} rank` }), ' to see your chance at each one.'),
    el('div', { className: 'tools' }, find, choice), rows, wholeCost(exam === 'main' && kind !== 'nit' ? '' : exam, offered) || '', ...(exam === 'kcet' || exam === 'advanced' || (exam === 'main' && kind === 'nit') ? [el('details', { className: 'path costs' }, el('summary', { textContent: FEES[exam].title }), ...feeTable(exam))] : []), wrongs(exam, name),
    ...(similar.length ? [el('h2', { className: 'also', textContent: 'Colleges that are about as hard to get into' }), el('div', { className: 'cards' }, ...similar.map((n) => collegeCard(exam, n, [about(exam)(n).place])))] : [])];
  return () => { box.replaceChildren(...page); document.title = `${proper(name)} | Collego`; usage.saw('college', { exam, college: name }); };
}

/* ---------- icons, subjects and exam dates ---------- */
function icon(name) {
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), use = document.createElementNS(NS, 'use');
  svg.setAttribute('class', 'ico'); svg.setAttribute('aria-hidden', 'true'); use.setAttribute('href', `${at('icons.svg')}#${name}`); svg.append(use); return svg;
}
const FIELD_ICONS = { computing: 'chip', electronics: 'wave', electrical: 'bolt', mechanical: 'gear', civil: 'bridge', chemical: 'flask', science: 'atom', other: 'pen', 'Computer science and AI': 'chip', 'Information science': 'server', Electronics: 'wave', Electrical: 'bolt', 'Mechanical and robotics': 'gear', Civil: 'bridge', Other: 'pen' };
const NEET_ROWS = { 'MBBS|1': ['MBBS, AIIMS and central', 'iit'], 'MBBS|0': ['MBBS, government', 'nit'], 'MBBS|2': ['MBBS, private', 'other'], 'BDS|0': ['BDS, government', 'nit'], 'BDS|2': ['BDS, private', 'other'] };
let tracks = [];
/** One bar per subject, from its hardest course to its easiest, on the same scale as the picture above. */
function drawSubjects(all) {
  const mine = all.subjects?.[exam]; $('subjects').hidden = !mine; tracks = []; if (!mine) return;
  const keys = exam === 'neet' ? Object.keys(NEET_ROWS) : Object.keys(mine).sort((a, b) => mine[a][0] - mine[b][0]);
  $('tracks').replaceChildren(...keys.filter((k) => mine[k]).map((k) => {
    const list = mine[k], name = exam === 'neet' ? NEET_ROWS[k][0] : fieldName(k), says = el('small'), bar = el('i'), from = toSlide(list[0]) / 10, to = Math.max(from + 1, toSlide(list.at(-1)) / 10);
    bar.style.left = `${from}%`; bar.style.width = `${to - from}%`;
    const row = el('button', { type: 'button', className: 'track', onclick: () => { browse.exam = exam; browse.limit = 24; browse.filters = { ...NO_FILTERS, ...(exam === 'neet' ? { courses: [k.split('|')[0]], kinds: [NEET_ROWS[k][1]] } : { fields: [k] }) }; browse.sort = 'hard'; $('browsetools').replaceChildren(); location.hash = 'colleges'; } },
      icon(exam === 'neet' ? (k.startsWith('MBBS') ? 'steth' : 'tooth') : FIELD_ICONS[k] || 'pen'), el('span', { className: 'what' }, el('b', { textContent: name }), says), el('span', { className: 'bar2' }, bar));
    row.title = `Closing ranks from ${num(list[0])} to ${num(list.at(-1))}`; tracks.push([row, bar, says, list, from, to]); return row;
  }));
}
function markSubjects(rank, slide) {
  const at = slide / 10; $('tracks').style.setProperty('--line', `${at}%`);
  for (const [row, bar, says, list, from, to] of tracks) {
    const open = list.filter((c) => c >= rank).length; row.classList.toggle('none', !open);
    says.textContent = `${num(open)} of ${num(list.length)} open`; bar.style.setProperty('--cut', `${Math.max(0, Math.min(100, (at - from) / (to - from) * 100))}%`);
  }
  $('subjectsnote').textContent = tracks.length ? `Orange was open at rank ${num(rank)} in 2026, for a general seat${exam === 'main' ? ' outside your home state' : ''}.` : '';
}
const dayMonth = (d, year) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', timeZone: 'UTC', ...(year ? { year: 'numeric' } : {}) });
const dates = ({ start, end }) => (start === end ? dayMonth(start) : start.slice(0, 7) === end.slice(0, 7) ? `${+start.slice(8)} to ${dayMonth(end)}` : `${dayMonth(start)} to ${dayMonth(end)}`);
function away({ start, end }, now) { const n = daysTo(start, now), left = daysTo(end, now); return n > 1 ? `in ${n} days` : n === 1 ? 'tomorrow' : n === 0 && start === end ? 'today' : left > 0 ? `on now, ${left} ${left === 1 ? 'day' : 'days'} left` : 'last day today'; }
function day(d, now) {
  return el('li', { className: `day ${d.start <= now ? 'now' : ''}` }, el('time', { dateTime: d.start }, el('b', { textContent: +d.start.slice(8) }), new Date(`${d.start}T00:00:00Z`).toLocaleDateString('en-IN', { month: 'short', timeZone: 'UTC' })),
    el('div', {}, el('strong', { textContent: `${EXAMS[d.id].name}: ${d.what.startsWith('Kannada') ? d.what : d.what[0].toLowerCase() + d.what.slice(1)}` }), el('span', { textContent: `${dates(d)}, ${away(d, now)}` }), d.note ? el('small', { textContent: d.note === 'Planned' ? 'Planned, so it could move.' : `${d.note}.` }) : null));
}
/** All the dates, a month at a time, with the next one picked out. */
function timeline(list, now) {
  const [next] = list, what = (d) => (d.what.startsWith('Kannada') ? d.what : `${d.what[0]}${d.what.slice(1)}`), months = list.reduce((m, d) => m.set(d.start.slice(0, 7), [...(m.get(d.start.slice(0, 7)) || []), d]), new Map());
  return [el('div', { className: 'next' }, icon(EXAM_ICONS[next.id]), el('div', {}, el('strong', { textContent: `${EXAMS[next.id].name}: ${what(next)}` }), el('span', { textContent: dates(next) })), el('b', { textContent: away(next, now) })),
    ...[...months].map(([m, days]) => el('section', { className: 'month' }, el('h2', { textContent: new Date(`${m}-01T00:00:00Z`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }) }), el('ol', {}, ...days.map((d) => el('li', { className: d.start <= now ? 'on' : '' }, el('time', { dateTime: d.start, textContent: dates(d) }), el('div', {}, el('strong', { textContent: what(d) }), d.note ? el('small', { textContent: d.note === 'Planned' ? 'Planned, so it could move.' : `${d.note}.` }) : null), el('span', { className: 'who' }, icon(EXAM_ICONS[d.id]), EXAMS[d.id].name), el('span', { className: 'left', textContent: away(d, now) }))))))];
}
function drawSoon() { const now = today(), list = coming(now); $('soon').hidden = !list.length; $('soondays').replaceChildren(...list.slice(0, 4).map((d) => day(d, now))); }
/** Each door on the front page says your rank, or when the exam is. */
function drawDoors() {
  quickly();
  const now = today();
  for (const a of $('doors').querySelectorAll('.door')) {
    const id = a.dataset.exam, rank = EXAMS[id].get(), next = coming(now, id).find((d) => /exam/i.test(d.what) && !/city/i.test(d.what)), says = a.querySelector('small');
    says.textContent = rank ? `Your ${id === 'mht' ? 'merit number' : 'rank'}: ${num(rank)}` : next ? `Exam ${dates(next)}` : '2027 dates not out yet'; says.className = rank ? 'yours' : '';
  }
}

/* ---------- the rest of an exam's own page ---------- */
const table = (heads, rows, mark = -1) => el('table', { className: 'grid' }, el('thead', {}, el('tr', {}, ...heads.map((t) => el('th', { scope: 'col', textContent: t })))), el('tbody', {}, ...rows.map((r, i) => el('tr', { className: i === mark ? 'yours' : '' }, ...r.map((t, k) => (k ? el('td', { textContent: t }) : el('th', { scope: 'row', textContent: t })))))));
const rough = (sources, score) => { const r = estimated(sources, score); return r ? span(r.map(roughly)) : 'Too low to say'; };
/** Marks against ranks, for people who'd rather read down a table. */
async function drawMarks() {
  let marks; try { marks = await load('marks'); } catch { $('marks').hidden = true; return; }
  const put = (title, note, node, more = '') => { $('marksfor').textContent = title; $('marksnote').textContent = note; $('markstable').replaceChildren(node); $('marksmore').replaceChildren(...[more].flat()); };
  if (SITE === 'main') {
    const all = Object.keys(marks.shifts).filter((k) => k.startsWith('2026')).flatMap((k) => marks.shifts[k]);
    put('JEE Main marks, percentile and rank', 'Across every shift of 2026.', table(['Percentile', 'Marks you\'d need', 'Rank, about'], [99.9, 99.5, 99, 98, 97, 95, 93, 90].map((v) => [v, marksFor(all, v), num(roughly(mainRank(v, marks.main[2026])))]).filter((r) => r[1]).map(([v, m, r]) => [v, `${m[0]} to ${m[1]}`, r])), ['Hard shifts need fewer marks. ', el('a', { href: '#percentile', textContent: 'See your own shift' })]);
  } else if (SITE === 'advanced') put('JEE Advanced marks and rank', 'From the IITs\' own reports, for the common rank list.', table(['Marks out of 360', 'Rank in 2026', 'Rank in 2025'], [300, 270, 240, 220, 200, 180, 160, 140, 120, 100, 90].map((n) => [n, ...[2026, 2025].map((y) => { const r = advancedRank(marks.advanced[y].CRL, n); return r ? span(r) : 'No rank'; })])), 'Each year\'s paper is different, so the same marks can land far apart.');
  else if (SITE === 'neet') put('NEET marks and rank', 'From the figures NTA published after each exam.', table(['Marks out of 720', 'Rank in 2026', 'Rank in 2025'], [680, 650, 620, 600, 580, 560, 540, 520, 500, 480, 450].map((n) => [n, ...[2026, 2025].map((y) => { const r = neetRank(marks.neet[y], n); return r ? num(roughly(r)) : 'Not published'; })])), 'The 2025 paper was much harder than most, so look at both years.');
  else if (SITE === 'kcet') { const boards3 = [285, 270, 240, 210, 180]; put('KCET marks, Class 12 marks and rank', 'Half your rank comes from each, so find your KCET marks and read across.', table(['KCET marks', ...boards3.map((b) => `${b} of 300 in Class 12`)], [160, 140, 120, 100, 90, 80, 70, 60].map((n) => [n, ...boards3.map((b) => rough(marks.kcet, kcetScore(n, b)))])), 'KEA doesn\'t publish this. These are the ranges other sites\' estimates cover, widened by 15%.'); }
  else if (SITE === 'vit') put('VITEEE marks and rank', 'The range that other sites\' estimates cover.', table(['Marks out of 400', 'Rank, roughly'], [360, 330, 300, 280, 260, 240, 220, 200, 180].map((n) => [n, rough(marks.vit, n / FULL.vit * 100)])), 'VIT doesn\'t publish marks, and these estimates disagree a lot.');
  else if (SITE === 'comedk') put('COMEDK marks and rank', 'The range that other sites\' estimates cover.', table(['Marks out of 180', 'Rank, roughly'], [160, 150, 140, 130, 120, 110, 100, 90, 80, 70, 60].map((n) => [n, rough(marks.comedk, n)])), 'COMEDK doesn\'t publish marks, and these estimates disagree a lot.');
  else if (SITE === 'tnea') put('Cutoff mark and rank', 'From Tamil Nadu\'s own 2026 allotment lists.', table(['Cutoff mark out of 200', 'Rank in 2026, about'], [199, 197, 195, 190, 185, 180, 175, 170, 160, 150, 140, 120, 100].map((v) => [v, mhtRank(marks.tneaLadder, v)]).filter((r) => r[1]).map(([v, r]) => [v, num(roughly(r))])), 'Your cutoff mark is maths out of 100, plus physics and chemistry out of 50 each.');
  else if (SITE === 'mht') put('MHT CET percentile and merit number', 'From the pairs printed in the CET Cell\'s 2026 cutoff lists.', table(['Percentile', 'State merit number, about'], [99.9, 99.5, 99, 98, 97, 96, 95, 93, 90, 85, 80, 70, 60, 50].map((v) => [v, mhtRank(marks.mhtLadder, v)]).filter((r) => r[1]).map(([v, r]) => [v, num(roughly(r))])), 'The merit list is worked out afresh every year, so your own number can differ a little.');
  else $('marks').hidden = true;
}
/** One photo card for each well-known college, with what it closed at. */
const shotsFor = (id, list) => list.map(([name, course, closing, full]) => { const a = el('a', { className: 'college', href: id === 'vit' ? examHref('vit') : collegeLink(id, full) }); a.append(picture(id, full), el('b', { textContent: name }), el('span', { textContent: course }), el('span', { textContent: `Closed at ${num(closing)}` })); return [a, closing]; });
/** The page keeps this part's space, unseen, until it's drawn, so nothing jumps. */
async function drawExtra() { try { await fillExtra(); } finally { $('extra').classList.add('ready'); } }
async function fillExtra() {
  drawMarks(); $('fees').hidden = !FEES[SITE]; if (FEES[SITE]) { $('feesfor').textContent = FEES[SITE].title; $('feesbox').replaceChildren(...feeTable(SITE)); }
  const now = today(), list = coming(now, SITE); $('plan').replaceChildren(el('div', {}, ...(list.length ? [el('ol', { className: 'days one' }, ...list.map((d) => day(d, now))), el('button', { type: 'button', className: 'second', onclick: () => toCalendar(list) }, icon('calendar'), 'Remind me about these')] : [noDates(SITE)]), el('p', { className: 'fineprint' }, `Checked on ${dayMonth(CHECKED, true)}. `, reported(SITE))), guideCard(SITE, false));
  let data; try { [data] = await Promise.all([load('start'), loadPlaces()]); } catch { for (const id of ['subjects', 'topfor']) $(id).closest('section').hidden = true; return; }
  drawSubjects(data);
  $('topfor').textContent = SITE === 'vit' ? 'Where well-known branches closed' : 'Where well-known colleges closed'; $('topall').hidden = SITE === 'vit';
  topShots = shotsFor(SITE, data[SITE] || []); $('topshots').replaceChildren(...topShots.map(([a]) => a)); markExtra();
}
let topShots = [], homeAll = false;
/** Last ranks in two states' own counselling. One year only, so it says what was open and never a chance. */
const HOME_SAYS = { Karnataka: "The last All India rank in round 1 of KEA's 2026 counselling. Later rounds can go further.", Maharashtra: "The last All India rank in round 2 of the CET Cell's 2026 counselling, from its provisional list. Later rounds can go further." };
async function drawHome() {
  if (SITE !== 'neet') return; let all; try { all = await load('neet-state'); } catch { $('stateseats').hidden = true; return; }
  const state = $('homestate').value, d = all[state], pick = $('homeseat'), mine = you.neet, dental = +$('homecourse').value;
  if (pick.dataset.state !== state) { pick.dataset.state = state; pick.replaceChildren(...d.seats.flatMap(([, t], i) => (state === 'Maharashtra' ? [[`${i}|0`, t], [`${i}|1`, `${t}, women only`]] : [[`${i}|0`, t]])).map(([value, textContent]) => el('option', { value, textContent }))); }
  const [seat, women] = pick.value.split('|').map(Number), rows = d.rows.filter((r) => r[1] === dental && r[2] === seat && r[3] === women).sort((a, b) => a[5] - b[5]), open = rows.filter((r) => mine && r[5] >= mine), list = [...open, ...rows.filter((r) => !open.includes(r)).sort((a, b) => (mine ? b[5] - a[5] : 0))];
  $('stateseats').hidden = false; $('homesays').textContent = HOME_SAYS[state]; const paid = rows.some((r) => r[4]);
  $('homeline').textContent = !rows.length ? 'Nobody got this kind of seat in that round.' : mine ? `${num(open.length)} of ${num(rows.length)} colleges were still open at rank ${num(mine)}.` : `${num(rows.length)} colleges, hardest to get first. Add your rank above to see which were open to you.`;
  const grid = table(['College', 'Last rank', ...(mine ? ['At your rank'] : []), ...(paid ? ['Fees in 2026'] : [])], list.slice(0, homeAll ? undefined : 10).map((r) => [d.colleges[r[0]].join(', '), num(r[5]), ...(mine ? [r[5] >= mine ? 'Open' : 'Closed'] : []), ...(paid ? [r[4] ? rupees(r[4]) : 'Not given'] : [])]));
  $('homerows').replaceChildren(...(rows.length ? [el('div', { className: 'scroll', tabIndex: 0 }, grid)] : []), ...(list.length > 10 && !homeAll ? [el('button', { type: 'button', className: 'second', textContent: `Show all ${num(list.length)}`, onclick: () => { homeAll = true; drawHome(); } })] : []));
}
for (const id of ['homestate', 'homecourse', 'homeseat']) $(id).onchange = () => { homeAll = false; usage.saw('state seats', { state: $('homestate').value, course: +$('homecourse').value ? 'BDS' : 'MBBS' }); drawHome().then(() => arrive($('homerows').querySelectorAll('tbody tr'))); };
/** Keeps the subjects and well-known colleges in step with the rank above them. */
function markExtra() {
  drawHome(); if (!SITE) return; const mine = EXAMS[SITE].get(), rank = mine || EXAMS[SITE].start; if (tracks.length) markSubjects(rank, toSlide(rank));
  for (const [a, closing] of topShots) a.classList.toggle('open', !mine || closing >= mine);
}
let datesFor = SITE;
$('datesexam').append(...[['', 'All'], ...Object.keys(EXAMS).map((k) => [k, EXAMS[k].name])].map(([k, t]) => { const b = el('button', { type: 'button', textContent: t, onclick: () => { datesFor = k; drawDates(); arrive($('calendar').children); } }); b.dataset.v = k; return b; }));
/** A calendar file, so phones can remind people. */
function toCalendar(list) {
  usage.saw('dates to calendar');
  const flat = (d) => d.replace(/-/g, ''), after = (d) => new Date(Date.parse(d) + 864e5).toISOString().slice(0, 10), stamp = `${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`;
  const text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Collego//Exam dates//EN', ...list.flatMap((d) => ['BEGIN:VEVENT', `UID:${d.id}-${flat(d.start)}-${d.what.replace(/\W+/g, '')}@collego`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${flat(d.start)}`, `DTEND;VALUE=DATE:${flat(after(d.end))}`, `SUMMARY:${EXAMS[d.id].name}: ${d.what}${d.note === 'Planned' ? ' (planned)' : ''}`, `DESCRIPTION:Check ${GUIDES[d.id].site}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${EXAMS[d.id].name}: ${d.what}`, 'TRIGGER:-PT15H', 'END:VALARM', 'END:VEVENT']), 'END:VCALENDAR', ''].join('\r\n');
  const link = el('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/calendar' })), download: 'exam-dates.ics' }); link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 5000); toast('Open the file to add them. Most calendars will remind you at 9 the morning before.');
}
function drawDates() {
  const now = today(), list = coming(now, datesFor), ids = Object.keys(EXAMS).filter((k) => !datesFor || k === datesFor), waiting = ids.filter((k) => !coming(now, k).length);
  for (const b of $('datesexam').children) pressed(b, b.dataset.v === datesFor);
  $('calendar').replaceChildren(...(list.length ? timeline(list, now) : []),
    ...waiting.map(noDates),
    el('p', { className: 'fineprint' }, `We checked the official sites on ${dayMonth(CHECKED, true)}. Dates can move, so check again before you book travel. `, ...ids.map(reported)), ...(list.length ? [el('button', { type: 'button', className: 'second', onclick: () => toCalendar(list) }, icon('calendar'), 'Remind me about these')] : []));
  $('guides').replaceChildren(...ids.map((k) => guideCard(k)));
}
/** Dates an authority has announced but not yet put on its own site. */
const reported = (k) => (GUIDES[k].news ? el('span', {}, `${GUIDES[k].by} announced the ${EXAMS[k].name} dates on 24 December, but its own notice wasn't up yet. Source: `, el('a', { href: GUIDES[k].news[0], target: '_blank', rel: 'noopener', textContent: GUIDES[k].news[1] }), '. ') : '');
const noDates = (k) => el('p', { className: 'waiting' }, icon('clock'), el('span', {}, GUIDES[k].dates.length ? `Every ${EXAMS[k].name} date we had has passed. ` : `${GUIDES[k].by} hasn't announced ${EXAMS[k].name} 2027 dates yet. `, el('a', { href: GUIDES[k].site, target: '_blank', rel: 'noopener', textContent: 'Check the official site' })));
function guideCard(k, link = true) {
  const g = GUIDES[k], total = g.parts.reduce((n, [, v]) => n + v, 0), same = g.parts.every(([, v]) => v === g.parts[0][1]);
  return el('article', { className: 'guide' }, el('h2', {}, icon(EXAM_ICONS[k]), link ? EXAMS[k].name : 'The paper'), el('dl', {}, ...g.pattern.map(([a, b]) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b })))),
    el('p', { className: 'fineprint' }, k === 'advanced' ? 'Subjects in both papers' : ['kcet', 'comedk', 'mht', 'tnea', 'wbjee'].includes(k) ? 'Marks in each subject' : 'Questions in each subject'),
    el('div', { className: 'parts' }, ...g.parts.map(([a, v]) => { const p = el('span', {}, el('b', { textContent: a }), same && v === 1 ? '' : el('small', { textContent: v })); p.style.flexGrow = v / total * 100; return p; })),
    el('p', { textContent: g.about }), el('p', { textContent: g.then }), el('details', { className: 'path', open: !link }, el('summary', { textContent: 'What happens, step by step' }), el('ol', {}, ...g.steps.map((t) => el('li', { textContent: t })))),
    el('p', { className: 'fineprint' }, g.old ? 'From 2026, so 2027 could be different. Source: ' : 'Source: ', el('a', { href: g.source[0], target: '_blank', rel: 'noopener', textContent: g.source[1] }), '.'),
    link ? el('a', { className: 'second', href: examHref(k), textContent: `See ${EXAMS[k].name} colleges` }) : null);
}

/* ---------- adding your own result ---------- */
async function openAdder(fill = {}, back = false) {
  const box = $('adder'), now = today(); let marks, offered = {}; try { [marks, offered] = await Promise.all([load('marks'), load('vit-now')]); } catch { toast('The form didn\'t load. Check your connection.'); return; }
  const NUMBERS = ['marks', 'board', 'percentile', 'rank'], e = { exam: 'main', year: 0, ...fill }; for (const k of [...NUMBERS, 'shift', 'campus', 'branch', 'category']) e[k] ??= '';
  let token = '', again = () => {}, busy = false, sure = '';
  const oops = el('p', { className: 'oops' }); oops.setAttribute('role', 'alert');
  const go = el('button', { type: 'submit', className: 'main' }), form = el('form', { className: 'body', autocomplete: 'off', noValidate: true }), foot = el('footer', {}, go), person = el('div', { className: 'human' }); go.setAttribute('form', 'addform'); form.id = 'addform';
  const shut = () => { box.classList.add('going'); const a = move(box, { transform: ['none', innerWidth > 760 ? 'translateX(100%)' : 'translateY(100%)'] }, { duration: 220, easing: 'ease-in', fill: 'forwards' }), end = () => { box.close(); box.classList.remove('going'); a?.cancel(); }; if (a) a.onfinish = end; else end(); };
  const field = (key, text, hint, props) => { const input = el('input', { className: 'big', value: e[key], inputMode: 'numeric', ...props, oninput: () => { e[key] = input.value; oops.textContent = ''; input.removeAttribute('aria-invalid'); } }); input.dataset.k = key; return el('label', {}, `${text} `, input, hint ? el('small', { textContent: hint }) : null); };
  const years3 = (list) => el('fieldset', { className: 'modes' }, el('legend', { textContent: 'Year' }), ...list.map((y) => el('label', {}, el('input', { type: 'radio', name: 'addyear', value: y, checked: e.year === y, onchange: () => { e.year = y; e.shift = ''; paint(); form.querySelector('[name=addyear]:checked').focus(); } }), el('span', { textContent: y }))));
  const choose = (key, text, first, list, then) => { const s = el('select', { onchange: () => { e[key] = s.value; oops.textContent = ''; s.removeAttribute('aria-invalid'); then?.(); } }, ...(first ? [el('option', { value: '', textContent: first })] : []), ...list.map((x) => (x instanceof Node ? x : el('option', { value: x[0], textContent: x[1] })))); s.dataset.k = key; s.value = e[key]; return el('label', {}, `${text} `, s); };
  /** Only what this exam's scorecard shows. */
  const values = () => { const n = (v) => { const t = String(v).replace(/[,\s]/g, ''); return t === '' ? null : /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN; }, x = community.EXAMS[e.exam], out = { exam: e.exam, year: e.year, rank: n(e.rank) }; if (x.most) out.marks = n(e.marks); if (x.board) out.board = n(e.board); if (['main', 'mht'].includes(e.exam)) out.percentile = n(e.percentile); if (e.exam === 'main') out.shift = e.shift; if (x.seat) Object.assign(out, { campus: e.campus, branch: e.branch, category: n(e.category) }); return out; };
  const wrong = (r) => { oops.textContent = r.message; const at = r.field && form.querySelector(`[data-k=${r.field}]`); if (at) { at.setAttribute('aria-invalid', 'true'); at.focus(); move(at, { transform: ['none', 'translateX(-7px)', 'translateX(6px)', 'translateX(-3px)', 'none'] }, { duration: 300 }); } };
  function ready() { const inn = community.who(); go.textContent = busy ? 'Adding' : inn ? 'Add my result' : 'Continue with Google'; go.disabled = busy || (inn && !token); }
  async function drawMine() {
    const list = await community.mine(), old = form.querySelector('.mine'); if (!list.length) { old?.remove(); return; }
    const fresh = el('section', { className: 'mine' }, el('h3', { textContent: 'Already added' }), ...list.map((r) => el('div', { className: 'one' }, el('span', {}, el('b', { textContent: `${community.EXAMS[r.exam].name} ${r.year}` }), el('small', { textContent: [r.marks !== null ? `${+r.marks} marks` : '', r.branch ? `${r.branch}, ${r.campus}, category ${r.category}` : '', r.percentile !== null ? `${+r.percentile} percentile` : '', r.rank ? `rank ${num(r.rank)}` : '', r.status === 'ok' ? '' : 'waiting for a check'].filter(Boolean).join(', ') })), el('button', { type: 'button', className: 'link', textContent: 'Remove', ariaLabel: `Remove ${community.EXAMS[r.exam].name} ${r.year}`, onclick: async (ev) => { ev.target.disabled = true; if (await community.remove(r.id)) { toast('Removed'); drawMine(); } else { ev.target.disabled = false; oops.textContent = 'That didn\'t work. Try again in a minute.'; } } }))));
    if (old) old.replaceWith(fresh); else form.append(fresh);
  }
  function paint() {
    const main = e.exam === 'main', x = community.EXAMS[e.exam], years = community.yearsFor(e.exam, marks, now), who = community.who(); if (!years.includes(e.year)) e.year = years[0];
    const shifts = main ? community.shiftsFor(e.year, marks, now) : [], groups = Object.entries(MONTHS).map(([m, t]) => [t, shifts.filter((k) => k.slice(5, 7) === m)]).filter(([, l]) => l.length).map(([t, l]) => el('optgroup', { label: t }, ...l.map((k) => el('option', { value: k, textContent: shiftName(k) }))));
    const branches = [...(offered[e.campus] || [])].sort();
    form.replaceChildren(...(community.preview ? [el('p', { className: 'banner2', textContent: 'Preview. Sign-in isn\'t connected yet, so this only saves in your browser.' })] : []),
      el('div', { className: 'fields' }, choose('exam', 'Exam', '', Object.entries(community.EXAMS).map(([k, v]) => [k, v.name]), () => { e.shift = ''; for (const k of NUMBERS) e[k] = ''; paint(); form.querySelector('[data-k=exam]').focus(); })), years3(years),
      ...(main && !shifts.length ? [el('p', { textContent: 'You can add this once a session is over.' })] : []),
      el('div', { className: 'fields' }, ...(main ? [choose('shift', 'Your shift', 'Choose your shift', groups)] : []),
        ...(x.most ? [field('marks', { keam: 'Index score', tnea: 'Cutoff mark', kcet: 'KCET marks' }[e.exam] || 'Marks', { kcet: 'Physics, chemistry and maths, 60 each.', keam: 'Your entrance score and Class 12 marks together, as the rank list shows it.', tnea: 'Maths out of 100, plus physics and chemistry out of 50 each.', main: 'Your scorecard only has a percentile. Add up your marks from your answer sheet and the final answer key.' }[e.exam] || '', { inputMode: x.parts ? 'decimal' : 'numeric', maxLength: x.parts ? 8 : 3, placeholder: `out of ${x.most}` })] : []),
        ...(x.board ? [field('board', 'Class 12 marks', 'Physics, chemistry and maths together.', { maxLength: 3, placeholder: `out of ${x.board}` })] : []),
        ...(main || e.exam === 'mht' ? [field('percentile', 'Percentile', main ? 'From the scorecard for this session.' : 'For physics, chemistry and maths.', { inputMode: 'decimal', maxLength: 11, placeholder: 'like 98.5123456' })] : []),
        field('rank', { main: 'Rank, if you have it', neet: 'All India rank', advanced: 'Common rank', mht: 'State merit number', wbjee: 'General merit rank (GMR)', keam: 'Engineering rank' }[e.exam] || `${x.name} rank`, main ? 'Your common rank, out after session 2. Leave it empty if your other session went better.' : '', { maxLength: 9 }),
        ...(x.seat ? [choose('campus', 'Campus you got', 'Choose a campus', community.CAMPUSES.map((c) => [c, c]), () => { e.branch = ''; paint(); form.querySelector('[data-k=branch]').focus(); }), choose('branch', 'Branch you got', e.campus ? 'Choose a branch' : 'Choose a campus first', [...branches.map((b) => [b, b]), ...(e.campus ? [['Another branch', 'Another branch']] : [])]), choose('category', 'Fee category', 'Choose a category', [1, 2, 3, 4, 5].map((c) => [String(c), `Category ${c}`]))] : [])),
      oops, person, el('p', { className: 'fineprint' }, `We keep your result and Google email, which nobody else can see. Other students only see rounded figures from at least 5 people.${e.exam === 'vit' ? ' VIT publishes no cutoffs, so we may also list your rounded rank beside the branch, with no name.' : ''} `, el('a', { href: '#about', textContent: 'How this works', onclick: () => box.close() })),
      ...(who ? [el('p', { className: 'account' }, `Signed in as ${who}. `, el('button', { type: 'button', className: 'link', textContent: 'Sign out', onclick: async () => { await community.signOut(); token = ''; paint(); } }), el('button', { type: 'button', className: 'link', textContent: 'Delete everything about me', onclick: async (ev) => { if (ev.target.dataset.sure) { if (await community.forget()) { toast('Deleted'); token = ''; paint(); } else oops.textContent = 'That didn\'t work. Try again in a minute.'; } else { ev.target.dataset.sure = 1; ev.target.textContent = 'Press again to delete'; } } }))] : []));
    oops.textContent = ''; token = ''; ready(); if (who) { drawMine(); community.human(person, (t) => { token = t; ready(); }).then((f) => { again = f; }, () => { oops.textContent = 'The person check didn\'t load. An ad blocker may be stopping it.'; }); }
  }
  form.onsubmit = async (ev) => {
    ev.preventDefault(); if (busy) return; oops.textContent = '';
    const entry = values(), first = community.check(entry, marks, now); if (!first.ok) { wrong(first); return; }
    if (!community.who()) { community.saveDraft({ ...e, back: location.hash }); if (await community.signIn()) paint(); return; }
    const odd = JSON.stringify(entry); if (first.hold.length && sure !== odd) { sure = odd; oops.textContent = `Is this right? It's unusual: ${first.hold[0]}. Check your scorecard, then press again to add it.`; return; }
    if (!token) return; busy = true; ready();
    const r = await community.add(entry, token, marks); busy = false; again(); ready();
    if (r.saved) { community.saveDraft(null); drawMine(); toast(first.hold.length || r.status === 'held' ? 'Added. It needs a quick check first.' : 'Added. Thank you.'); move(go, { scale: [1, .95, 1.04, 1] }, { duration: 320 }); for (const k of NUMBERS) e[k] = ''; paint(); } else { wrong(r); if (r.status === 401) { await community.signOut(); paint(); oops.textContent = r.message; } }
  };
  box.oncancel = (ev) => { ev.preventDefault(); shut(); }; box.onclick = (ev) => { if (ev.target === box) shut(); };
  box.replaceChildren(el('header', {}, el('h2', { id: 'addertitle', textContent: 'Add my result' }), el('button', { type: 'button', className: 'shut', textContent: 'Close', onclick: shut })), form, foot);
  paint(); if (!box.open) { box.showModal(); if (!back) move(box, { transform: [innerWidth > 760 ? 'translateX(100%)' : 'translateY(100%)', 'none'] }, { duration: 380 }); }
}

/* ---------- my ranks ---------- */
// One place for every exam's rank. It stays on this device, and follows you to others once you sign in.
const KEEP = ['ranks', 'category', 'state', 'female', 'pwd', 'vit', 'vitfee', 'neet', 'neetcategory', 'neetpwd', 'kcet', 'kcetcategory', 'kcetrural', 'kcetkannada', 'comedk', 'comedkcategory', 'mht', 'mhtcategory', 'mhtarea', 'mhtfemale', 'mhttfws', 'tnea', 'tneacategory', 'keam', 'keamcategory', 'keamfrom', 'keamtfw', 'keamlist', 'wbjee', 'wbjeecategory', 'wbjeefrom', 'wbjeetfw', 'wbjeelist', 'list', 'neetlist', 'kcetlist', 'comedklist', 'mhtlist', 'tnealist', 'vitlist', 'notes'];
const kept = () => Object.fromEntries(KEEP.map((k) => [k, you[k]]));
const hasAny = (d) => !!(d.vit || d.neet || d.kcet || d.comedk || d.mht || d.tnea || d.keam || d.wbjee || Object.values(d.ranks || {}).some(Boolean) || LISTS.some((l) => d[l.list]?.length));
const ordered = (v) => (Array.isArray(v) ? v.map(ordered) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().filter((k) => v[k]).map((k) => [k, ordered(v[k])])) : v);
const same = (a, b) => JSON.stringify(ordered(a)) === JSON.stringify(ordered(b));
let cloud = 'idle', other = null, met = false, sendTimer;
// What this device and the account last agreed on. It shows which of the two has changed since.
const agreed = { get: () => { try { return JSON.parse(localStorage.getItem('collego-agreed')); } catch { return null; } }, set: (d) => { try { if (d) localStorage.setItem('collego-agreed', JSON.stringify(d)); else localStorage.removeItem('collego-agreed'); } catch { /* private browsing */ } } };
/** Only takes values of the kind we already hold, so a damaged copy can't break the page. */
function takeIn(d) {
  for (const k of KEEP) if (d[k] !== undefined && d[k] !== null && typeof d[k] === typeof you[k] && Array.isArray(d[k]) === Array.isArray(you[k])) you[k] = d[k];
  met = false; save(); agreed.set(kept()); location.reload();
}
async function send() {
  clearTimeout(sendTimer); if (viewing || !community.who() || other || !met) return;
  const now = structuredClone(kept()); cloud = 'saving'; accountBox();
  if (await community.keepRanks(now)) { cloud = 'saved'; agreed.set(now); } else cloud = 'failed';
  accountBox();
}
function later() { if (viewing || !community.who() || other || !met || same(agreed.get(), kept())) return; clearTimeout(sendTimer); sendTimer = setTimeout(send, 900); }
/** After signing in: bring down what's saved, unless this device has something different, in which case you choose. */
async function meet() {
  if (viewing || !community.who()) return;
  const got = await community.savedRanks();
  const mine = kept(), last = agreed.get(); met = got !== null;
  if (got === null) cloud = 'failed';
  else if (same(got || {}, mine)) { cloud = 'saved'; agreed.set(mine); }
  else if (!got || !hasAny(got) || (last && same(got, last))) return send(); // only this device has changed
  else if (!hasAny(mine) || (last && same(mine, last))) return takeIn(got); // only the account has changed
  else other = got;
  accountBox();
}
const summary = (d) => [['JEE Main', d.ranks?.['main-crl'] || d.ranks?.['main-category']], ['JEE Advanced', d.ranks?.['advanced-crl'] || d.ranks?.['advanced-category']], ['NEET', d.neet], ['KCET', d.kcet], ['COMEDK', d.comedk], ['MHT CET', d.mht], ['TNEA', d.tnea], ['KEAM', d.keam], ['WBJEE', d.wbjee], ['VITEEE', d.vit]].filter(([, r]) => r).map(([t, r]) => `${t} ${num(r)}`).join(', ') || 'No ranks, only saved choices';
const link = (textContent, onclick) => el('button', { type: 'button', className: 'link', textContent, onclick });
/** Google's own mark, which its rules ask for on a button like this. */
function google(back, text = 'Continue with Google') {
  const b = el('button', { type: 'button', className: 'google', onclick: async () => { b.disabled = true; community.saveDraft({ ranks: true, back }); if (await community.signIn()) { accountBox(); await meet(); toast('Signed in'); } else setTimeout(() => { b.disabled = false; }, 4000); } });
  b.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.700 1.200 9.200 3.600l6.900-6.900C35.900 2.400 30.500 0 24 0 14.600 0 6.500 5.400 2.600 13.200l8 6.200C12.400 13.700 17.700 9.500 24 9.500z"/><path fill="#4285F4" d="M47 24.600c0-1.600-.2-3.100-.4-4.600H24v9h12.900c-.6 3-2.200 5.500-4.800 7.200l7.700 6C44.400 38 47 31.900 47 24.600z"/><path fill="#FBBC05" d="M10.500 28.600c-.5-1.500-.8-3-.8-4.600s.3-3.100.8-4.600l-8-6.200C.900 16.500 0 20.100 0 24s.900 7.500 2.600 10.800l7.900-6.200z"/><path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.500-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-8 6.200C6.500 42.600 14.600 48 24 48z"/></svg>';
  b.append(text); return b;
}
async function leave() { clearTimeout(sendTimer); await community.signOut(); cloud = 'idle'; met = false; other = null; agreed.set(null); accountBox(); toast('Signed out. Your ranks are still on this device.'); }
const clash = () => el('div', { className: 'signin clash' }, el('div', {}, el('h2', { textContent: 'Which ranks should we keep?' }), el('p', { textContent: `In your account: ${summary(other)}` }), el('p', { textContent: `On this device: ${summary(you)}` })), el('div', { className: 'foot' }, el('button', { type: 'button', className: 'main', textContent: 'Use my account\'s', onclick: () => takeIn(other) }), el('button', { type: 'button', className: 'second', textContent: 'Keep this device\'s', onclick: () => { other = null; met = true; send(); } })));
const syncing = () => ({ saving: 'Saving', saved: 'Saved to your account', failed: 'Couldn\'t save. Your ranks are still on this device.', idle: 'Checking your account' }[cloud]);
const previewNote = () => (community.preview ? [el('p', { className: 'fineprint', textContent: 'Preview. Sign-in isn\'t connected yet, so this only saves in your browser.' })] : []);
/** The header button, the sign-in window and the box on My ranks, all kept in step. */
function accountBox() {
  const who = community.who(), me = $('me'), box = $('account'); me.hidden = !community.accounts;
  me.classList.toggle('in', !!who); me.replaceChildren(who ? el('b', { textContent: who[0].toUpperCase() }) : 'Sign in'); me.setAttribute('aria-label', who ? `Your account, ${who}` : 'Sign in');
  if (!community.accounts) box.replaceChildren(el('p', { className: 'advice', textContent: 'Your ranks are kept on this device only.' }));
  else if (!who) box.replaceChildren(el('div', { className: 'signin' }, el('div', {}, el('h2', { textContent: 'Keep these on all your devices' }), el('p', { textContent: 'Sign in and your ranks and choices will be there on your phone and laptop. Without it, they stay on this device.' })), google('#ranks')), ...previewNote());
  else if (other) box.replaceChildren(clash());
  else box.replaceChildren(el('p', { className: 'signed' }, icon('person'), el('span', {}, `Signed in as ${who}. `, el('b', { textContent: syncing() })), ...(cloud === 'failed' ? [link('Try again', meet)] : []), link('Sign out', leave)));
  if ($('signin').open) drawSignin();
}
function drawSignin(failed = false) {
  const box = $('signin'), who = community.who(), shut = shutSignin, saves = LISTS.reduce((n, l) => n + you[l.list].length, 0), ranks = Object.values(EXAMS).filter((e) => e.get()).length;
  const top = (title) => el('header', {}, el('h2', { id: 'signintitle', textContent: title }), el('button', { type: 'button', className: 'shut', textContent: 'Close', onclick: shut }));
  const gain = (i, text) => el('li', {}, icon(i), el('span', { textContent: text }));
  if (!who) box.replaceChildren(top('Sign in to Collego'), el('div', { className: 'body' }, ...(failed ? [el('p', { className: 'oops', textContent: 'Google sign-in didn\'t finish. Try again.' })] : []),
    el('ul', { className: 'gains' }, gain('target', 'Keep your rank for every exam in one place'), gain('list', 'Open your saved colleges on any phone or laptop'), ...(community.on ? [gain('chart', 'Add your real result to help the next person')] : [])),
    google(location.hash), el('p', { className: 'fineprint' }, 'You don\'t need an account to use Collego. We only keep your email, ranks and lists, and nobody else can see them. ', el('a', { href: '#about', textContent: 'How this works', onclick: shut })), ...previewNote()));
  else {
    const gone = link('Delete my account', async () => { if (!gone.dataset.sure) { gone.dataset.sure = 1; gone.textContent = 'Press again to delete everything'; return; } gone.disabled = true; if (await community.forget()) { cloud = 'idle'; met = false; other = null; agreed.set(null); accountBox(); toast('Deleted from your account'); } else { gone.disabled = false; toast('That didn\'t work. Try again in a minute.'); } });
    box.replaceChildren(top('Your account'), el('div', { className: 'body' }, el('div', { className: 'whoami' }, el('span', { className: 'me in', ariaHidden: 'true' }, el('b', { textContent: who[0].toUpperCase() })), el('div', {}, el('b', { textContent: who }), el('small', { textContent: other ? 'Your account and this device have different ranks' : syncing() }))),
      ...(other ? [clash()] : [el('nav', { className: 'mylinks', ariaLabel: 'Your things' }, el('a', { href: '#ranks', onclick: shut }, icon('person'), 'My ranks', el('small', { textContent: ranks ? `${ranks} ${ranks === 1 ? 'exam' : 'exams'}` : 'None yet' })), el('a', { href: '#list', onclick: shut }, icon('list'), 'My list', el('small', { textContent: saves ? `${saves} saved` : 'Empty' })))]),
      ...(cloud === 'failed' ? [el('button', { type: 'button', className: 'second', textContent: 'Try saving again', onclick: meet })] : []), el('div', { className: 'foot' }, el('button', { type: 'button', className: 'second', textContent: 'Sign out', onclick: leave }), gone), ...previewNote()));
  }
}
function shutSignin() { const box = $('signin'); if (!box.open) return; box.classList.add('going'); const a = move(box, { opacity: [1, 0], transform: ['none', 'translateY(12px)'] }, { duration: 160, easing: 'ease-in', fill: 'forwards' }), end = () => { box.close(); box.classList.remove('going'); a?.cancel(); }; if (a) a.onfinish = end; else end(); }
function openSignin(failed) { const box = $('signin'); drawSignin(failed); if (!box.open) { box.showModal(); move(box, { opacity: [0, 1], transform: ['translateY(24px)', 'none'] }, { duration: 300 }); } }
$('me').onclick = () => openSignin(); $('signin').onclick = (e) => { if (e.target === $('signin')) shutSignin(); }; $('signin').oncancel = (e) => { e.preventDefault(); shutSignin(); };
function drawRanksPage() {
  accountBox();
  const all = [
    ['main', [['ranks.main-crl', 'Common rank'], ...(you.category !== 'GEN' ? [['ranks.main-category', `${you.category} rank`]] : []), ...(you.pwd ? [['ranks.main-pwd', you.category === 'GEN' ? 'PwD rank' : `${you.category} PwD rank`], ...(you.category === 'GEN' ? [] : [['ranks.main-openpwd', 'Common PwD rank']])] : [])]],
    ['advanced', [['ranks.advanced-crl', 'Common rank'], ...(you.category !== 'GEN' ? [['ranks.advanced-category', `${you.category} rank`]] : []), ...(you.pwd ? [['ranks.advanced-pwd', you.category === 'GEN' ? 'PwD rank' : `${you.category} PwD rank`], ...(you.category === 'GEN' ? [] : [['ranks.advanced-openpwd', 'Common PwD rank']])] : [])]],
    ['neet', [['neet', 'All India rank']]], ['kcet', [['kcet', 'KCET rank']]], ['comedk', [['comedk', 'COMEDK rank']]], ['mht', [['mht', 'State merit number']]], ['tnea', [['tnea', 'TNEA rank']]], ['keam', [['keam', 'KEAM rank']]], ['wbjee', [['wbjee', 'WBJEE rank (GMR)']]], ['vit', [['vit', 'VITEEE rank']]]];
  const get = (p) => (p.startsWith('ranks.') ? you.ranks[p.slice(6)] : you[p]) || 0, set = (p, v) => { if (p.startsWith('ranks.')) you.ranks[p.slice(6)] = v; else you[p] = v; };
  const pickFrom = (id, key, text) => { const from = $(id), box = el('select', {}, ...[...from.options].map((o) => el('option', { value: o.value, textContent: o.textContent }))); box.value = you[key]; box.onchange = () => { from.value = box.value; from.dispatchEvent(new Event('change')); drawRanksPage(); later(); $('ranksform').querySelector(`[data-pick=${id}]`).focus(); }; box.dataset.pick = id; return el('label', {}, `${text} `, box); };
  const extra = { main: () => [pickFrom('maincategory', 'category', 'Category'), pickFrom('mainstate', 'state', 'Home state')], neet: () => [pickFrom('neetcategory', 'neetcategory', 'Category')], kcet: () => [pickFrom('kcetcategory', 'kcetcategory', 'Category')], comedk: () => [pickFrom('comedkcategory', 'comedkcategory', 'Seats')], mht: () => [pickFrom('mhtcategory', 'mhtcategory', 'Category'), pickFrom('mhtarea', 'mhtarea', 'Home university')], tnea: () => [pickFrom('tneacategory', 'tneacategory', 'Community')], keam: () => [pickFrom('keamcategory', 'keamcategory', 'Category'), pickFrom('keamfrom', 'keamfrom', 'Where you\'re from')], wbjee: () => [pickFrom('wbjeecategory', 'wbjeecategory', 'Category'), pickFrom('wbjeefrom', 'wbjeefrom', 'Where you\'re from')], vit: () => [pickFrom('vitfee', 'vitfee', 'Most you\'d pay')] };
  const line = ([exam, boxes]) => {
    const oops = el('p', { className: 'oops' }), see = el('a', { className: 'second', href: examHref(exam), textContent: exam === 'vit' ? 'See my branches' : 'See my colleges', onclick: (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); goTo(exam); } }), ready = () => { see.hidden = !boxes.some(([p]) => get(p)); }; oops.setAttribute('role', 'alert'); ready();
    return el('section', { className: 'mark' }, el('h2', {}, icon(EXAM_ICONS[exam]), EXAMS[exam].name), el('div', { className: 'fields' }, ...boxes.map(([p, text]) => {
      const box = el('input', { className: 'big', inputMode: 'numeric', maxLength: 9, value: get(p) ? num(get(p)) : '', placeholder: 'Not added' });
      box.oninput = () => { set(p, rankIn(box, exam, oops)); save(); ready(); if (exam === 'main' || exam === 'advanced') drawRanks(exam); else $(`${exam}rank`).value = you[exam] ? num(you[exam]) : ''; if (!box.hasAttribute('aria-invalid')) later(); };
      box.onblur = () => { if (!box.hasAttribute('aria-invalid')) box.value = get(p) ? num(get(p)) : ''; }; return el('label', {}, `${text} `, box);
    }), ...(extra[exam]?.() || [])), oops, el('div', { className: 'foot' }, see, el('a', { href: exam === 'main' ? examHref('main', 'percentile') : examHref(exam, 'marks'), textContent: 'I only have marks' })));
  };
  // The exams you've added come first, and the other nine wait behind one line.
  const has = ([, boxes]) => boxes.some(([p]) => get(p)), mine = all.filter(has), rest = all.filter((x) => !has(x)), was = $('ranksform').querySelector('.others'), more = el('details', { className: 'others', open: !mine.length || !!was?.open }, el('summary', { textContent: 'Add another exam' }), ...rest.map(line));
  $('ranksform').replaceChildren(...mine.map(line), ...(!rest.length ? [] : mine.length ? [more] : rest.map(line)));
}
/** Every exam you've added, side by side: how much is safe, and the best of it. */
let acrossTurn = 0;
async function drawAcross() {
  const box = $('across'), ids = Object.keys(boards).filter((id) => boards[id].has()), turn = ++acrossTurn; if (ids.length < 1) { box.replaceChildren(); return; }
  let cards; try {
    await loadPlaces(); cards = await Promise.all(ids.map(async (id) => {
      const b = boards[id], d = await loadWhole(b.file), all = b.find(d), n = (k) => all.filter((o) => o.band === k).length, safe = order(all.filter((o) => o.band === 'safe'), 'hard')[0], up = order(all.filter((o) => ['good', 'close'].includes(o.band)), 'hard')[0], one = (title, o) => (o ? el('p', {}, el('small', { textContent: title }), el('b', { textContent: proper(o.institute) }), el('span', { textContent: o.course })) : el('p', {}, el('small', { textContent: title }), el('span', { textContent: 'None at this rank' })));
      return el('a', { className: 'panel', href: examHref(id), onclick: (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); goTo(id); } }, el('h3', {}, icon(EXAM_ICONS[id]), b.name), el('p', { className: 'tally' }, el('b', { textContent: num(n('safe')) }), ` safe, ${num(n('good') + n('close'))} more with a real chance`), one('Hardest safe course', safe), one('Worth a try', up));
    }));
  } catch { box.replaceChildren(offline()); return; }
  if (turn === acrossTurn) box.replaceChildren(el('h2', { textContent: ids.length > 1 ? 'What each exam could get you' : 'What it could get you' }), el('div', { className: 'cards4' }, ...cards));
}
/** Takes your ranks and lists to another phone or laptop as a small file, with no account. */
function drawCarry() {
  const says = el('div', { role: 'status' }), file = el('input', { type: 'file', accept: '.json,application/json', hidden: true });
  const save2 = el('button', { type: 'button', className: 'second', textContent: 'Save to a file', disabled: !hasAny(kept()), onclick: () => { const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify({ collego: 1, saved: kept() })], { type: 'application/json' })), download: 'collego-backup.json' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); says.replaceChildren(el('p', { textContent: 'Saved. Send the file to your other device, then open this page there and press “Open a saved file”.' })); } });
  file.onchange = async () => {
    const f = file.files[0]; file.value = ''; let d = null; if (!f) return; try { if (f.size < 2e6) d = JSON.parse(await f.text()); } catch { /* handled below */ }
    if (d?.collego !== 1 || !d.saved || typeof d.saved !== 'object' || !hasAny(d.saved)) { says.replaceChildren(el('p', { textContent: 'That isn\'t a file saved from Collego.' })); return; }
    const lists = LISTS.reduce((n, l) => n + (Array.isArray(d.saved[l.list]) ? d.saved[l.list].length : 0), 0); if (!hasAny(kept())) { takeIn(d.saved); return; }
    says.replaceChildren(el('p', { textContent: `The file has ${lists} saved ${lists === 1 ? 'choice' : 'choices'}. Opening it replaces the ranks and lists on this device.` }), el('p', { className: 'links' }, el('button', { type: 'button', className: 'second', textContent: 'Replace them', onclick: () => takeIn(d.saved) }), el('button', { type: 'button', className: 'second', textContent: 'Keep mine', onclick: () => says.replaceChildren() })));
  };
  $('carry').replaceChildren(el('h2', { textContent: 'Move to another device' }), el('p', { textContent: 'Save your ranks, lists and notes to a file and open it on another phone or laptop. The file has your ranks in it, so only send it to yourself.' }), el('p', { className: 'links' }, save2, el('button', { type: 'button', className: 'second', textContent: 'Open a saved file', onclick: () => file.click() }), file), says);
}
let acrossWait;
$('ranksform').addEventListener('input', () => { clearTimeout(acrossWait); acrossWait = setTimeout(() => { drawAcross(); drawCarry(); }, 700); });
$('ranksform').onsubmit = (e) => { e.preventDefault(); send(); };
onSave = later;

/* ---------- finding one college from the front page ---------- */
/** Colleges whose name, place or short name has all these words, best match first. If nothing does, it tries the closest spelling and says so. */
function findColleges(words, exact = false) {
  const all = everyCollege('all').map((c) => ({ ...c, text: `${c.title || ''} ${c.name} ${c.info.place || ''} ${also(c.name, c.info.place)}`.toLowerCase() }));
  const look = (ws) => all.filter(({ text }) => { const tight = text.replace(/[^a-z0-9]/g, ''); return ws.every((w) => text.includes(w) || (w.length < 4 && tight.startsWith(w.replace(/\W/g, '')))); }).map((c) => ({ ...c, first: also(c.name, c.info.place).split(' ').includes(ws[0]) ? 2 : +(c.title || c.name).toLowerCase().startsWith(ws[0]) }));
  let hits = look(words), meant = ''; if (!hits.length && !exact) { const fixed = respell(words, all.map((c) => c.text)); if (fixed.join() !== words.join()) { hits = look(fixed); meant = fixed.join(' '); } }
  hits.sort((a, b) => b.first - a.first || (a.info.nirf || 999) - (b.info.nirf || 999) || !!b.info.photo - !!a.info.photo || a.name.localeCompare(b.name)); return { hits, meant };
}
let missing = 0; $('seek').oninput = async () => {
  const box = $('seek'), words = box.value.trim().toLowerCase().split(/[\s,]+/).filter(Boolean); if (words.join('').length < 2) { $('found').replaceChildren(); return; }
  await loadPlaces(); if (box.value.trim().toLowerCase().split(/[\s,]+/).filter(Boolean).join() !== words.join()) return;
  const { hits, meant } = findColleges(words, !!notHere(box.value));
  clearTimeout(missing); if (!hits.length) missing = setTimeout(() => usage.saw('search found nothing', { looked_for: usage.collegeLike(box.value) || 'not sent' }), 2500);
  $('found').replaceChildren(...(meant && hits.length ? [el('li', { className: 'meant', textContent: `Showing results for “${meant}”` })] : []), ...(hits.length ? hits.slice(0, 6).map((h) => el('li', {}, el('a', { href: h.exam === 'vit' ? examHref('vit') : collegeLink(h.exam, h.name) }, el('span', { className: 'face' }, picture(h.exam, h.name)), el('span', {}, el('b', { textContent: h.title || proper(h.name) }), el('small', { textContent: [h.exams.map((id) => EXAMS[id].name).join(', '), h.info.place].filter(Boolean).join(', ') }))))) : [el('li', { className: 'nothing', textContent: notHere(box.value) ? `${notHere(box.value)}${/Try Pune$/.test(notHere(box.value)) ? '' : ', which isn\'t on Collego yet'}.` : 'No college here has that name. Try fewer letters.' })]));
};

/* ---------- moving between pages ---------- */
const HOME = document.title, TITLES = { percentile: 'Marks to percentile', dates: 'Exam dates', colleges: 'Colleges', college: 'College', list: 'My list', ranks: 'My ranks', about: 'About the numbers', privacy: 'Privacy', sources: 'Where our data comes from', branches: 'Branch guide', after: 'After your result', summary: 'For your family', compare: 'Compare colleges', support: 'Support us' };
/** Addresses from before each exam had its own page, and links to something that lives on another exam's page. */
function elsewhere([asked, exam1, ...rest]) {
  if (SLUGS[asked] && asked !== SITE) return examHref(asked);
  if (asked === 'percentile' && SITE !== 'main') return examHref('main', 'percentile');
  if (asked === 'college' && SLUGS[exam1] && exam1 !== SITE) return examHref(exam1, ['college', exam1, ...rest].join('/'));
  return '';
}
const parts = { home: SITE ? [SITE, 'extra'] : ['home'] }, sections = ['home', 'extra', ...Object.keys(EXAMS), ...Object.keys(TITLES)];
let going = '', shown = '', opened = null;
/* Going back returns you to where you were. Each stop in the history has a number, and we remember how far down it was. */
const places2 = new Map(); let stop = 0;
history.scrollRestoration = 'manual';
addEventListener('scroll', () => { if (shown === location.hash) places2.set(stop, scrollY); }, { passive: true });
addEventListener('pagehide', () => history.replaceState({ stop, y: scrollY }, ''));
/** The photo you press grows into the college's banner, and shrinks back into the card when you return. */
const PHOTO = 'photo', seen = (n) => { if (!n?.isConnected) return false; const r = n.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; };
addEventListener('click', (e) => { const a = e.target.closest?.('a[href*="#college/"]'); if (a) opened = { link: a, pic: a.querySelector('.pic'), hash: a.hash }; }, true);
async function show(moved = true) {
  const asked = location.hash.slice(1).split('/'), away = elsewhere(asked); if (away) { location.replace(away); return; }
  const [raw, exam1 = SITE, ...rest] = asked, first = raw.replace(/\?.*/, '').replace('family', 'summary'), page = TITLES[first] ? first : 'home', changedPage = moved && (document.body.dataset.page !== page || page === 'college'), go = wanted && wanted === SITE && page === 'home'; wanted = ''; going = location.hash;
  const back = moved && history.state?.stop ? history.state : null; const from = document.body.dataset.page;
  let name = ''; try { name = decodeURIComponent(rest.join('/')); } catch { /* a broken link shows the "don't have that college" page */ }
  const fill = page === 'college' ? await drawCollege(exam1, name) : null;
  if (going !== location.hash) return;
  if (!back) history.replaceState({ ...(moved ? {} : history.state), stop: (!moved && history.state?.stop) || Math.random() }, '');
  let grow = null; const name2 = (n) => { if (grow) grow.style.viewTransitionName = ''; grow = n; if (n) n.style.viewTransitionName = PHOTO; };
  const on = parts[page] || [page], swap = () => {
    fill?.(); stop = history.state?.stop || 0; shown = location.hash; delete document.documentElement.dataset.wait;
    document.body.dataset.page = page; if (page !== 'college') document.title = TITLES[page] ? `${TITLES[page]} | Collego` : HOME;
    for (const v of sections) $(v).hidden = !on.includes(v);
    document.querySelectorAll('.top nav a').forEach((a) => { if (a.hash === `#${page}` || (page === 'college' && a.hash === '#colleges')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (changedPage || back) scrollTo({ top: back ? places2.get(stop) ?? back.y ?? 0 : 0, behavior: 'instant' });
    if (changedPage) { const link = back && from === 'college' && opened?.link; if (link && seen(link)) link.focus({ preventScroll: true }); else $(on[0]).querySelector('h1').focus({ preventScroll: true }); }
    if (page === 'college') name2(back ? null : $('college').querySelector('.banner:not(.plain) .pic')); else name2(back && from === 'college' && seen(opened?.pic) ? opened.pic : null);
    $('mainmarks').value = $('mainmarks2').value = you.scores.mainmarks || ''; if (SITE && page === 'home' && mode(SITE) !== 'rank') guess(SITE);
    if (page === 'percentile') { $('years').querySelector(`[value="${you.shift.slice(0, 4)}"]`).checked = true; drawPercentile(); } else if (page === 'list') drawList(); else if (page === 'ranks') { drawRanksPage(); drawAcross(); drawCarry(); }
  };
  if (changedPage && document.startViewTransition && !still.matches && !go) {
    if (page === 'college' && !back && opened?.hash === location.hash && seen(opened.pic)) name2(opened.pic); else if (from === 'college' && back) { const b = $('college').querySelector('.banner:not(.plain) .pic'); if (seen(b)) name2(b); }
    const t = document.startViewTransition(swap); t.ready.catch(() => {}); t.finished.catch(() => {}).then(() => name2(null)); await t.updateCallbackDone;
  } else { swap(); name2(null); }
  drawPicked(); if (page === 'college' && boards[exam1]) lookedAt(exam1, name); if (page === 'colleges') drawLately();
  if ((changedPage || !moved) && page !== 'college') usage.saw('page', { page, exam: SITE || 'front page' });
  if (page === 'branches') drawBranches(); else if (page === 'summary') drawSummary(family ? SITE : exam1); else if (page === 'compare') drawVersus(asked.slice(1)); else if (page === 'support') drawSupport(); else if (page === 'sources') drawSources(); else if (page === 'dates') drawDates(); else if (page === 'after') drawAfter(exam1, rest[0]); else if (page === 'colleges') { if (browsed !== browsing()) drawBrowse(true); } else if (page === 'home' && !SITE) stage(!moved);
  else if (page === 'home') {
    drawExtra(); if (first === 'marks') { foldForm(SITE, false); setMode(SITE, SITE === 'mht' ? 'percentile' : 'marks'); $(`${SITE}form`).scrollIntoView(); }
    if (SITE === 'vit') { if (you.vit) drawVit(go); } else if (go || !boards[SITE].shown || boards[SITE].drawn !== JSON.stringify(kept())) await results(boards[SITE], go);
  }
  // Opened from a link like #dates: the browser jumps to that section and cuts the header off, so start at the top instead.
  if (!moved && page !== 'home' && !history.state?.y) { const top = () => requestAnimationFrame(() => scrollTo({ top: 0, behavior: 'instant' })); if (document.readyState === 'complete') top(); else addEventListener('load', top, { once: true }); }
  if (!moved && history.state?.y && scrollY < 5) requestAnimationFrame(() => scrollTo({ top: history.state.y, behavior: 'instant' }));
}
/* Long lists get a way back up, once you've gone a few screens down and turned round. */
let lastY = 0; addEventListener('scroll', () => { const y = scrollY, b = $('totop'); if (Math.abs(y - lastY) < 8) return; b.hidden = !(y < lastY && y > innerHeight * 2.5); lastY = y; }, { passive: true });
$('totop').onclick = () => { scrollTo({ top: 0, behavior: still.matches ? 'instant' : 'smooth' }); $('totop').hidden = true; };
document.querySelector('.skip').onclick = (e) => { e.preventDefault(); $('page').tabIndex = -1; $('page').focus(); };
for (const a of document.querySelectorAll('.exams a')) if (a.dataset.exam === SITE) { a.setAttribute('aria-current', 'page'); a.href = '#'; $('switch').scrollLeft = a.offsetLeft - 80; }
$('contents').append(...[...document.querySelectorAll('#about section:not([hidden]) h2')].map((h) => el('li', {}, el('button', { type: 'button', className: 'link', textContent: h.textContent, onclick: () => { h.tabIndex = -1; h.focus({ preventScroll: true }); h.scrollIntoView({ block: 'start' }); } }))));
for (const b of document.querySelectorAll('.share')) b.onclick = () => shareThis(HOME, at(`${SLUGS[SITE]}/`));
$('added').hidden = !community.on; $('addnow').onclick = () => openAdder(SITE ? { exam: SITE } : {}); $('ifaccounts').hidden = !community.accounts;
if (viewing) $(SITE).prepend(el('div', { className: 'viewing', role: 'note' }, el('p', {}, el('b', { textContent: 'You\'re looking at results someone shared.' }), ' Your own ranks haven\'t changed.'), el('button', { type: 'button', className: 'second', textContent: 'Use my own', onclick: () => { history.replaceState(null, '', location.pathname); location.reload(); } })));
if (community.accounts) $('keepfaq').textContent = 'Only if you sign in and save them to your account, where nobody else can see them. Otherwise your ranks and your list stay in this browser.';
if (SITE === 'mht' && !you.mht) setMode('mht', 'percentile'); if (SITE === 'tnea' && !you.tnea) setMode('tnea', 'marks');
if (family || TITLES[location.hash.slice(1).split('/')[0]]) for (const v of parts.home) $(v).hidden = true; // a link to one college shouldn't flash the exam page first
language.start(at);
usage.start(() => `${SITE || 'front page'} ${document.body.dataset.page || 'home'}`);
$('ifcounted').hidden = !usage.counted; $('notcounted').hidden = usage.counted; $('uncount').checked = usage.refused(); $('uncount').onchange = (e) => { usage.refuse(e.target.checked); e.target.checked = usage.refused(); toast(usage.refused() ? 'Your visits won\'t be counted' : 'Your visits will be counted'); };
wanted = later2.get() || ''; onhashchange = () => show(); drawCount(); accountBox(); homeCity(); if (SITE) { drawDue(); drawAsk(); }
community.finishSignIn().then((d) => { show(false); if (d === 'failed') openSignin(true); else if (d?.ranks) toast('Signed in'); else if (d) openAdder(d, true); meet(); });
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); asker = e; $('install').hidden = false; $('install').onclick = install; if (document.body.dataset.page === 'list' && !document.querySelector('.athome')) $('lists').append(...[athome()].filter(Boolean)); });
if (apple && !installed) { $('install').hidden = false; $('install').onclick = () => toast('Tap Share, then Add to Home Screen'); }
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register(at('sw.js')).catch(() => { /* the site works without it */ });
