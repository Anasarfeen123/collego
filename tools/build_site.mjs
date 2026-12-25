/** Makes the folder that gets published: public/, plus a page for every college and a release number on every script and data file.
 *
 *    node tools/build_site.mjs _site
 *
 * The college pages are for search engines and for sharing. They hold the same closing ranks as the app and link into it.
 * GitHub Pages lets browsers keep files for ten minutes, so the ?v= numbers stop a new page from running last release's scripts.
 */
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { addPast, catalog, seatsAt, unpack } from '../public/engine.js';
import { proper } from '../public/proper.js';
import { EXAM_PAGES, collegeSlugs } from './college_slugs.mjs';

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url)), OUT = resolve(process.argv[2] || '_site'), SITE = 'https://anasarfeen123.github.io/collego/';
if (PUBLIC.startsWith(OUT)) throw new Error('Pick a folder of its own to build into');
if (existsSync(OUT)) { if (!existsSync(join(OUT, 'engine.js'))) throw new Error(`${OUT} isn't an earlier build, so it was left alone`); rmSync(OUT, { recursive: true }); }
cpSync(PUBLIC, OUT, { recursive: true });
const read = (p) => readFileSync(join(PUBLIC, p), 'utf8'), data = (n) => JSON.parse(read(`data/${n}.json`));
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), num = (n) => (n ? n.toLocaleString('en-IN') : 'none');

/* ---------- a page for every college ---------- */
const places = data('colleges'), notes = data('notes'), josaa = data('josaa'), whole = (n) => addPast(unpack(data(`${n}-now`)), data(`${n}-past`));
const files = { main: josaa, advanced: josaa, neet: data('neet'), kcet: whole('kcet'), comedk: data('comedk'), mht: whole('mht'), tnea: data('tnea'), keam: data('keam'), wbjee: data('wbjee') };
const OPEN = { main: 'OPEN', advanced: 'OPEN', neet: 'Open', kcet: 'GMG', comedk: 'GM', mht: 'OPEN', tnea: 'OC', keam: 'SM', wbjee: 'AI' };
const QUOTAS = { HS: 'home state', OS: 'other states', GO: 'Goa', JK: 'Jammu and Kashmir', LA: 'Ladakh', HU: 'home area', OHU: 'other areas', SL: 'whole state', IN: 'all India seats' };
const front = read('index.html'), csp = front.match(/<meta http-equiv="Content-Security-Policy"[^>]*>/)[0];
const menus = [/<nav aria-label="Pages">[\s\S]*?<\/nav>/, /<nav class="exams"[\s\S]*?<\/nav>/].map((r) => front.match(r)[0]);
const shell = ({ title, about, path, up, image, body, extra = '' }) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(about)}">
  <meta name="theme-color" content="#aeea00">
  <link rel="canonical" href="${SITE}${path}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Collego">
  <meta property="og:url" content="${SITE}${path}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(about)}">
  <meta property="og:image" content="${SITE}${image}">
  <meta name="twitter:card" content="summary_large_image">
  ${csp}
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <link rel="icon" href="${up}icon.svg" type="image/svg+xml">
  <script src="${up}theme.js"></script>
  <link rel="stylesheet" href="${up}style.css">${extra}
</head>
<body>
  <a class="skip" href="#page">Skip to the page</a>
  <header>
    <div class="top"><a class="brand" href="${up}"><img src="${up}icon.svg" alt="" width="36" height="36">Collego</a>${menus[0].replace(/href="/g, `href="${up}`)}</div>
    ${menus[1].replace(/href="/g, `href="${up}`)}
  </header>
  <main id="page" tabindex="-1"><article class="exam still">
${body}
  </article></main>
  <footer><p>Real closing ranks from 2024 to 2026. <a href="${up}#about">About the numbers</a> <a href="${up}#sources">Our data</a> <a href="${up}#privacy">Privacy</a> <a href="${up}college/">All colleges</a></p><p>Collego isn't run by any exam or counselling body. Check the official site before you decide.</p></footer>
</body>
</html>
`;
const put = (path, text) => { mkdirSync(join(OUT, path), { recursive: true }); writeFileSync(join(OUT, path, 'index.html'), text); };
const urls = [], lists = {};
for (const [exam, page] of Object.entries(EXAM_PAGES)) {
  const all = catalog(exam, files[exam]), names = [...new Set(all.map((o) => o.institute))], slugs = collegeSlugs(names), group = exam === 'main' || exam === 'advanced' ? 'jee' : exam; lists[exam] = [];
  const byName = Map.groupBy ? Map.groupBy(all, (o) => o.institute) : all.reduce((m, o) => m.set(o.institute, [...(m.get(o.institute) || []), o]), new Map());
  for (const name of names) {
    const info = places[group][name] || {}, note = notes[info.article] || {}, up = '../../../', path = `college/${page.slug}/${slugs.get(name)}/`, app = `${up}${page.slug}/#college/${exam}/${encodeURIComponent(name)}`;
    const seats = seatsAt(exam, files[exam], name, OPEN[exam]), courses = byName.get(name).length, wiki = info.article ? `https://en.wikipedia.org/wiki/${encodeURIComponent(info.article.replace(/ /g, '_'))}` : '';
    const two = exam === 'tnea' || exam === 'keam', years = two ? [2, 1] : [2, 1, 0], span = two ? '2025 and 2026' : '2024 to 2026', gap = exam === 'tnea' ? 'Not known' : 'none';
    const shown = proper(name), title = `${shown}: ${page.name} cutoffs ${span} | Collego`, hardest = seats.find((s) => s.closing[2]);
    const about = `${shown}${info.place && !shown.includes(info.place) ? `, ${info.place}` : ''}: ${page.name} closing ranks for ${courses} ${courses === 1 ? 'course' : 'courses'} in ${two ? '2025 and 2026' : '2024, 2025 and 2026'}${hardest ? `. ${hardest.course} closed at ${num(hardest.closing[2])} in 2026` : ''}.`;
    const facts = [['NIRF rank', info.nirf ? `${info.nirf} in ${info.year}` : ''], ['Founded', info.founded], [exam === 'kcet' || exam === 'comedk' ? 'City' : exam === 'mht' ? 'Region' : two ? 'District' : exam === 'wbjee' ? 'Area' : 'State', info.place], ['Courses here', courses]].filter(([, v]) => v);
    const crumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Collego', ''], [page.name, `${page.slug}/`], [shown, path]].map(([n, p], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + p })) };
    const body = `    <nav class="crumbs" aria-label="You are here"><a href="${up}">Collego</a>,<a href="${up}${page.slug}/">${page.name}</a>,<a href="${up}college/#${page.slug}">colleges</a></nav>
    <h1>${esc(shown)}</h1>
    <a class="main" href="${esc(app)}">See your chance here</a>
${info.photo ? `    <img class="cover" src="${up}photos/${info.photo}.webp" alt="${esc(shown)} campus" width="800" height="500">\n    <p class="credit">Photo by ${esc(info.by)}, <a href="${esc(info.page)}">${esc(info.license)}</a></p>\n` : ''}    <dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
${note.text ? `    <div class="intro"><p>${esc(note.text)}</p><small>From <a href="${esc(wiki)}">Wikipedia</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></small></div>\n` : ''}    <h2>${page.name} closing ranks</h2>
    <p class="note">${page.seats} The number is the last ${page.rank} to get a seat, so you want it to be higher than yours. For other categories and your own chance, <a href="${esc(app)}">open this college in Collego</a>.</p>
${seats.length ? `    <div class="scroll" tabindex="0"><table class="grid"><thead><tr><th scope="col">Course</th>${years.map((i) => `<th scope="col">${2024 + i}</th>`).join('')}</tr></thead><tbody>
${seats.map((s) => `      <tr><th scope="row">${esc(s.course)}<small>${esc([s.degree, QUOTAS[s.quota], s.fee ? `₹${num(s.fee)} a year` : ''].filter(Boolean).join(', '))}</small></th>${years.map((i) => `<td>${s.closing[i] ? num(s.closing[i]) : gap}</td>`).join('')}</tr>`).join('\n')}
    </tbody></table></div>` : '    <p class="nothing">No open seats are listed here. Other categories may have some.</p>'}
    <p class="fineprint">Source: ${page.source}.${exam === 'tnea' ? ' "Not known" means the round 2 list for 2025 isn\'t online.' : ' "None" can also mean the course was new, or had another name.'}</p>`;
    put(path, shell({ title, about, path, up, image: info.photo ? `photos/${info.photo}.webp` : `share/${page.slug}.png`, body, extra: `\n  <script type="application/ld+json">${JSON.stringify(crumbs).replace(/</g, '\\u003c')}</script>` }));
    urls.push(path); lists[exam].push([shown, `${page.slug}/${slugs.get(name)}/`]);
  }
}
put('college', shell({ title: 'Every college on Collego, by exam', about: 'Closing ranks from 2024 to 2026 for every engineering and medical college on Collego, listed by exam.', path: 'college/', up: '../', image: 'share.png',
  body: `    <h1>Every college, by exam</h1>\n    <p class="note">Pick one to see how its courses closed in 2024, 2025 and 2026.</p>\n${Object.entries(EXAM_PAGES).map(([exam, p]) => `    <h2 id="${p.slug}">${p.name}</h2>\n    <ul class="index">${lists[exam].sort((a, b) => a[0].localeCompare(b[0])).map(([n, l]) => `<li><a href="${l}">${esc(n)}</a></li>`).join('')}</ul>`).join('\n')}` }));
urls.unshift('college/');
writeFileSync(join(OUT, 'sitemap.xml'), read('sitemap.xml').replace('</urlset>', `${urls.map((u) => `<url><loc>${SITE}${u}</loc></url>`).join('')}</urlset>`));

/* ---------- the release number ---------- */
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(join(dir, f.name)) : [join(dir, f.name)]));
const code = [...readdirSync(OUT).filter((f) => /\.(js|css)$/.test(f)).map((f) => join(OUT, f)), ...walk(join(OUT, 'data'))].sort(), hash = createHash('sha256'); for (const f of code) hash.update(readFileSync(f));
const V = `?v=${hash.digest('hex').slice(0, 10)}`;
for (const f of code.filter((p) => p.endsWith('.js') && !p.endsWith('sw.js'))) writeFileSync(f, readFileSync(f, 'utf8').replace(/(from '\.\/[\w-]+\.js)'/g, `$1${V}'`));
const top = new Set(['index.html', '404.html', ...Object.values(EXAM_PAGES).map((e) => `${e.slug}/index.html`), 'viteee/index.html']);
for (const f of walk(OUT).filter((p) => p.endsWith('.html'))) {
  let page = readFileSync(f, 'utf8').replace(/((?:href|src)="(?:\.\.\/)*(?:\/collego\/)?(?:style\.css|theme\.js|app\.js|data\/start\.json))"/g, `$1${V}"`);
  if (top.has(f.slice(OUT.length + 1).replace(/\\/g, '/'))) page = page.replace('<!-- all colleges -->', ` <a href="${f.endsWith(join(OUT, 'index.html')) ? '' : '../'}college/">All colleges</a>`);
  writeFileSync(f, page);
}
console.log(urls.length - 1, 'college pages, release', V.slice(3));
