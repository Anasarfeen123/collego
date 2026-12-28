import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { MOST, readRank, readScore } from '../public/engine.js';
import { also, away } from '../public/names.js';
import { collegeSlugs } from '../tools/college_slugs.mjs';
import { CHECKED, GUIDES, coming, daysTo, today } from '../public/exams.js';

const file = (p) => readFileSync(new URL(`../public/${p}`, import.meta.url), 'utf8'), has = (p) => existsSync(new URL(`../public/${p}`, import.meta.url));

test('a rank box only takes whole ranks that could exist', () => {
  for (const [text, want] of [['15,000', 15000], ['1,60,000', 160000], [' 42 ', 42], ['', 0], ['1', 1], ['2000000', 2000000]]) assert.equal(readRank(text, MOST.main), want);
  for (const text of ['15.5', '-5', '0', '1e4', '0x10', 'abc', '12a', '2000001', '९', '<b>1</b>']) assert.ok(Number.isNaN(readRank(text, MOST.main)), text);
});
test('a marks or percentile box only takes what the exam can give', () => {
  assert.equal(readScore('150', 300), 150); assert.equal(readScore('', 300), null); assert.equal(readScore('0', 300), 0); assert.equal(readScore('98.1234567', 100, 7), 98.1234567); assert.equal(readScore('98.', 100, 7), 98); assert.equal(readScore('100', 100, 7), 100);
  for (const [t, m, d] of [['301', 300, 0], ['150.5', 300, 0], ['-1', 300, 0], ['1e2', 300, 0], ['100.1', 100, 7], ['98.12345678', 100, 7], ['.', 100, 7], ['abc', 300, 0]]) assert.ok(Number.isNaN(readScore(t, m, d)), t);
});
test('exam dates are real days in order, and each guide names an official site', () => {
  for (const [id, g] of Object.entries(GUIDES)) {
    assert.match(g.site, /^https:\/\/[\w.]+\.(nic\.in|ac\.in|gov\.in|comedk\.org|mahacet\.org|tneaonline\.org)\//, id); assert.match(g.source[0], /^https:/);
    for (const [start, end] of g.dates) { for (const d of [start, end || start]) assert.equal(new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10), d); assert.ok((end || start) >= start); }
  }
  assert.ok(CHECKED <= today());
});
test('dates drop off once they have passed, by the day in India', () => {
  assert.equal(today(new Date('2026-12-30T19:00:00Z')), '2026-12-31'); assert.equal(daysTo('2027-01-20', '2026-12-23'), 28);
  assert.ok(coming('2027-01-28').some((d) => d.what === 'Session 1 exam')); assert.ok(!coming('2027-01-29').some((d) => d.what === 'Session 1 exam')); assert.deepEqual(coming('2030-01-01'), []);
  const all = coming('2026-12-23'); assert.deepEqual(all, [...all].sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end)));
});
test('every icon and file the page asks for exists', () => {
  const ids = new Set([...file('icons.svg').matchAll(/id="([\w-]+)"/g)].map((m) => m[1]));
  for (const m of (file('index.html') + file('app.js')).matchAll(/icons\.svg#([\w-]+)|icon\('([\w-]+)'\)|, '([a-z]+)'\)[,)]/g)) { const name = m[1] || m[2]; if (name) assert.ok(ids.has(name), name); }
  for (const list of [/EXAM_ICONS = \{([^}]+)/, /FIELD_ICONS = \{([^}]+)/]) for (const m of file('app.js').match(list)[1].matchAll(/: '([a-z]+)'/g)) assert.ok(ids.has(m[1]), m[1]);
  for (const f of file('sw.js').match(/addAll\(\[([^\]]+)/)[1].matchAll(/'([^']+)'/g)) assert.ok(f[1] === './' || has(f[1].endsWith('/') ? `${f[1]}index.html` : f[1]), f[1]);
  for (const i of JSON.parse(file('site.webmanifest')).icons) assert.ok(has(i.src), i.src);
  for (const m of file('index.html').matchAll(/(?:href|src)="([\w./-]+\.\w+)"/g)) assert.ok(has(m[1]), m[1]);
});
test('every exam has a page of its own, made from the front page, with working links', () => {
  const slugs = Object.fromEntries([...file('app.js').match(/SLUGS = \{([^}]+)/)[1].matchAll(/(\w+): '([\w-]+)'/g)].map((m) => [m[1], m[2]])), titles = new Set(); assert.deepEqual(Object.keys(slugs).sort(), Object.keys(GUIDES).sort());
  for (const [id, slug] of Object.entries(slugs)) {
    const page = file(`${slug}/index.html`); assert.match(page, new RegExp(`<html lang="en" data-exam="${id}">`)); assert.match(page, new RegExp(`<section class="exam own" id="${id}">`)); assert.match(page, new RegExp(`rel="canonical" href="https://collego.anasarfeen.dev/${slug}/"`));
    titles.add(page.match(/<title>(.*?)</)[1]); assert.ok(file('sitemap.xml').includes(`/${slug}/<`)); assert.ok(has(page.match(/og:image" content="https:\/\/collego\.anasarfeen\.dev\/([^"]+)"/)[1]), slug);
    for (const m of page.matchAll(/(?:href|src)="\.\.\/([\w./-]+)[#"]/g)) assert.ok(has(m[1].endsWith('/') ? `${m[1]}index.html` : m[1]), m[1]);
    assert.ok(!/(?:href|src)="(?!https?:|#|\.\.\/|data:)/.test(page), `${slug} has a link that only works from the front page`);
  }
  assert.equal(titles.size, 10);
});
test('nicknames point at the right college, and only that one', () => {
  const c = JSON.parse(file('data/colleges.json')), all = Object.values(c).flatMap((g) => Object.keys(g)), who = (nick) => all.filter((n) => also(n).split(' ').includes(nick));
  for (const [nick, is] of [['rvce', /^R\.? V\.? College/], ['nitk', /^NIT Karnataka/], ['iitb', /^IIT Bombay/], ['pict', /^Pune Institute of Computer/], ['mamc', /^Maulana Azad Medical/], ['kmc', /^Kasturba Medical/], ['msrit', /Ramaiah Institute/]]) { const hits = who(nick); assert.ok(hits.length, nick); for (const n of hits) assert.match(n, is, nick); }
  assert.match(away('BITS Pilani'), /BITSAT/); assert.match(away('iiit hyderabad'), /own admissions/); assert.equal(away('NIT Trichy'), ''); assert.equal(away('IIIT Bhopal'), '');
});
test('every college address is plain, and none are shared', () => { const s = collegeSlugs(['A & B College', 'A and B College', "St. John's, Bengaluru"]); assert.deepEqual([...s.values()], ['a-and-b-college', 'a-and-b-college-2', 'st-johns-bengaluru']); });
test('every photo has a small copy for phones', () => { for (const m of file('data/colleges.json').matchAll(/"photo": ?"([^"]+)"/g)) assert.ok(has(`photos/small/${m[1]}.webp`), m[1]); });
test('no id is used twice on a page', () => {
  const ids = [...readFileSync(new URL('../public/index.html', import.meta.url), 'utf8').matchAll(/ id="([^"]+)"/g)].map((m) => m[1]); assert.deepEqual(ids.filter((x, i) => ids.indexOf(x) !== i), []);
});
test('the QR code pays the same UPI ID as the button', async () => {
  const { upiLink } = await import('../public/upi.js'); if (!upiLink) return;
  assert.equal(file('upi.svg').match(/<desc>(.*?)<\/desc>/)[1].replaceAll('&amp;', '&'), upiLink, 'run tools/build_upi.py');
});
test('every marks and ranks table runs the right way', () => {
  const m = JSON.parse(file('data/marks.json')), falls = (name, list, mark, rank, most) => { list.forEach((p, i) => { assert.ok(Number.isInteger(p[rank]) && p[rank] >= 1 && p[rank] <= most, `${name}: ${p}`); if (i) assert.ok(p[mark] <= list[i - 1][mark] && p[rank] >= list[i - 1][rank], `${name}: ${list[i - 1]} then ${p}`); }); };
  for (const [y, t] of Object.entries(m.neet)) falls(`NEET ${y}`, t, 1, 0, MOST.neet); for (const [y, d] of Object.entries(m.advanced)) for (const [c, t] of Object.entries(d)) falls(`Advanced ${y} ${c}`, t, 1, 0, MOST.advanced);
  for (const k of ['kcet', 'vit', 'comedk', 'mht']) m[k].forEach((t) => falls(k, t, 0, 1, MOST[k])); falls('TNEA', m.tneaLadder, 0, 1, MOST.tnea); falls('MHT CET', m.mhtLadder, 0, 1, MOST.mht);
  for (const [s, tables] of Object.entries(m.shifts)) for (const t of tables) t.forEach(([p, x], i) => { assert.ok(p > 0 && p <= 100 && x >= 0 && x <= 300, s); if (i) assert.ok(p < t[i - 1][0] && x <= t[i - 1][1], `${s}: ${t[i - 1]} then ${p},${x}`); });
});
test('the VIT reports hold nothing personal, only rounded ranks and real campuses', () => {
  const t = readFileSync(new URL('../data/vit-reports.csv', import.meta.url), 'utf8').trim().split('\n'); assert.equal(t[0], 'year,campus,branch,category,rank,left_out'); assert.ok(!/@|http|\d{6}/.test(t.join('').replace(/\d{4,6}(?=,)/g, ''))); assert.ok(t.length > 950);
  for (const l of t.slice(1)) { const m = l.match(/^(2025|2026),(\w+),.*,([1-5]),(\d+),([\w ]*)$/); assert.ok(m, l); assert.ok(+m[4] % (+m[4] >= 10000 ? 100 : 10) === 0, l); if (!m[5]) assert.ok(['Vellore', 'Chennai', 'Amaravati', 'Bhopal'].includes(m[2]), l); }
});
