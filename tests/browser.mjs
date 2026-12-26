/** Uses the built site in a real browser, at the address it has on GitHub Pages.
 *
 *    npm i --no-save playwright axe-core && npx playwright install chromium
 *    node tools/build_site.mjs _site && node tests/browser.mjs _site
 *
 * CHROME=/path/to/chrome uses a browser you already have. SHOTS=folder saves a picture of every page. ONLY=words runs just the tests with those words in the name.
 */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { chromium } from 'playwright';
const OUT = resolve(process.argv[2] || '_site'), axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8'), { CHROME, SHOTS } = process.env;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const server = createServer((q, r) => { const path = decodeURIComponent(new URL(q.url, 'http://x').pathname); let f = join(OUT, normalize(path.replace(/^\/collego/, ''))); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html'); if (!path.startsWith('/collego/') || !existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); });
await new Promise((go) => { server.listen(0, '127.0.0.1', go); });
const B = `http://127.0.0.1:${server.address().port}/collego/`, browser = await chromium.launch({ executablePath: CHROME || undefined, args: ['--no-sandbox'] });
const PHONE = { width: 390, height: 844 }, DESK = { width: 1366, height: 850 }; let bad = 0; if (SHOTS) mkdirSync(SHOTS, { recursive: true });
/** One fresh visitor. Any script error, missing file, sideways scroll or accessibility failure fails the test. */
async function visit(name, path, size, act = async () => {}) {
  if (process.env.ONLY && !new RegExp(process.env.ONLY).test(name)) return;
  const context = await browser.newContext({ viewport: size, reducedMotion: 'reduce', acceptDownloads: true, bypassCSP: true }), page = await context.newPage(), wrong = []; page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => wrong.push(`script error: ${e.message}`)); page.on('response', (r) => { if (r.status() >= 400) wrong.push(`${r.status()} ${r.url()}`); });
  try {
    await page.goto(B + path, { waitUntil: 'networkidle' }); await act(page); await page.waitForTimeout(400);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (wide > 0) wrong.push(`${wide}px too wide`);
    await page.evaluate(axe); for (const v of await page.evaluate(() => window.axe.run(document, { resultTypes: ['violations'] }).then((r) => r.violations.map((x) => `${x.id}: ${x.nodes[0].target.join(' ')} (${x.nodes.length})`)))) wrong.push(v);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, `${name.replace(/\W+/g, '-')}.png`) });
  } catch (e) { wrong.push(e.message.split('\n').slice(0, 6).join(' ')); if (SHOTS) await page.screenshot({ path: join(SHOTS, `FAILED-${name.replace(/\W+/g, '-')}.png`) }).catch(() => {}); }
  console.log(wrong.length ? 'FAILED' : 'ok', name, ...wrong.map((w) => `\n   ${w}`)); bad += wrong.length ? 1 : 0; await context.close();
}
const seen = (p, s) => p.locator(s).filter({ visible: true }).count(), text = (p, s) => p.locator(s).first().innerText();
const ask = (exam, value, box = `#${exam}rank`) => async (p) => { await p.fill(box, value); await p.click(`#${exam}form button.main:not([type=button])`); if (await p.$(`#${exam}form[data-step="2"]`)) await p.click(`#${exam}form button.main:not([type=button])`); await p.waitForSelector(`#${exam}out:not([hidden]) .item`); };
const main = ask('main', '25000', '#mainranks input');

for (const [size, w] of [[PHONE, 'phone'], [DESK, 'desktop'], [{ width: 320, height: 640 }, 'small phone']]) {
  await visit(`front page, ${w}`, '', size);
  await visit(`JEE Main, ${w}`, 'jee-main/', size, main);
  await visit(`JEE Advanced, ${w}`, 'jee-advanced/', size, ask('advanced', '4000', '#advancedranks input'));
  for (const [exam, slug, rank] of [['neet', 'neet', '20000'], ['kcet', 'kcet', '15000'], ['comedk', 'comedk', '12000'], ['vit', 'viteee', '30000']]) await visit(`${exam}, ${w}`, `${slug}/`, size, ask(exam, rank));
  await visit(`TNEA, ${w}`, 'tnea/', size, ask('tnea', '185.5', '#tneascore'));
  await visit(`KEAM, ${w}`, 'keam/', size, ask('keam', '12000')); await visit(`WBJEE, ${w}`, 'wbjee/', size, ask('wbjee', '8000'));
  await visit(`MHT CET, ${w}`, 'mht-cet/', size, ask('mht', '95', '#mhtscore'));
  for (const page of ['colleges', 'dates', 'list', 'ranks', 'about', 'privacy']) await visit(`${page}, ${w}`, `#${page}`, size);
  await visit(`marks to percentile, ${w}`, 'jee-main/#percentile', size, (p) => p.fill('#mainmarks', '150'));
  await visit(`a college in the app, ${w}`, 'jee-main/#college/main/NIT%20Warangal', size, (p) => p.locator('.seats .name').first().click());
  await visit(`a college's own page, ${w}`, 'college/jee-main/nit-warangal/', size, async (p) => { assert.match(await text(p, 'table'), /Computer Science/); });
  await visit(`list of college pages, ${w}`, 'college/', size);
}
await visit('a college page leads into the app', 'college/kcet/pes-university-ring-road-campus-bengaluru/', PHONE, async (p) => { await p.click('a.main'); await p.waitForSelector('#college h1'); assert.match(await text(p, '#college h1'), /PES University, Ring Road/); });
await visit('search knows what students call colleges', '', PHONE, async (p) => {
  for (const [q, want] of [['rvce', /R\.? V\.? College/i], ['bmsce', /B ?M ?S College/i], ['msrit', /Ramaiah Institute/], ['nitk', /NIT Karnataka/], ['iitb', /IIT Bombay/], ['pict', /Pune Institute of Computer/], ['mamc', /Maulana Azad Medical/], ['kmc manipal', /Kasturba.*Manipal/], ['nit trichy', /Tiruchirappalli/], ['vjti', /Jijabai/], ['aiims delhi', /AIIMS, New Delhi/], ['bits pilani', /BITSAT/], ['iiit hyderabad', /isn't on Collego yet/]]) { await p.fill('#seek', ''); await p.fill('#seek', q); await p.waitForTimeout(120); assert.match(await text(p, '#found li'), want, q); }
});
await visit('one clear start on the front page', '', PHONE, async (p) => {
  await p.click('#quick .main'); assert.match(await text(p, '#quickoops'), /Type your rank/); assert.ok(await p.evaluate(() => document.querySelector('#quick .main').getBoundingClientRect().bottom < innerHeight - 60)); // on the first screen
  await p.selectOption('#quickexam', 'neet'); await p.fill('#quickrank', '20000'); await p.click('#quick .main'); await p.waitForURL(/neet/); await p.waitForSelector('#neetout:not([hidden]) .item');
});
await visit('a first visit on a phone asks one thing at a time', 'neet/', PHONE, async (p) => {
  assert.equal(await p.isVisible('#neetcategory'), false); await p.click('#neetform .main'); assert.match(await text(p, '#neetoops'), /Type your rank/); await p.fill('#neetrank', '20000'); await p.click('#neetform .main'); assert.equal(await p.isVisible('#neetcategory'), true); assert.equal(await p.isVisible('#neetrank'), false);
  await p.click('#neetform .stepper button'); assert.equal(await p.isVisible('#neetrank'), true); await p.click('#neetform .main'); await p.click('#neetform .main'); await p.waitForSelector('#neetout .item'); await p.click('.yourrank button'); assert.equal(await p.isVisible('#neetrank'), true); assert.equal(await p.isVisible('#neetcategory'), true);
});
await visit('medical and dental are kept apart', 'neet/#colleges', DESK, async (p) => {
  await p.waitForSelector('.sideswitch'); assert.doesNotMatch(await text(p, '#browserows'), /Dental/); await p.click('.sideswitch button:nth-child(2)'); await p.waitForTimeout(400); assert.match(await text(p, '#browserows'), /Maulana Azad Institute of Dental/); assert.doesNotMatch(await text(p, '#browserows'), /Sce\.|Hospt/);
  await p.click('.sideswitch button:nth-child(1)'); await p.fill('#browsetools input', 'saveetha dental'); await p.waitForTimeout(500); assert.match(await text(p, '#browserows'), /Saveetha Dental College/); // found on the other side
});
// What a degree costs, the placement paper, and what KCET's answers mean.
for (const [on, size] of [['desktop', DESK], ['phone', PHONE]]) {
  await visit(`what a degree costs, ${on}`, `comedk/#college/comedk/${encodeURIComponent('R V College of Engineering, Bengaluru')}`, size, async (p) => {
    await p.waitForSelector('.whole'); const before = await text(p, '.whole .sumup'); assert.match(before, /₹[\d,]+\s+in fees for four years/); await p.fill('.whole input', '90,000'); const after = await text(p, '.whole .sumup'); assert.match(after, /₹3,60,000 for the hostel/);
    const rupees = (s) => +s.match(/₹([\d,]+)/)[1].replace(/,/g, ''); assert.equal(rupees(after) - rupees(before), 360000); assert.equal(await p.locator('.links a:has-text("Placements")').count(), 0); // NIRF doesn't rank it
    await p.goto(`${B}comedk/#college/comedk/${encodeURIComponent('M.S. Ramaiah Institute of Technology, Bengaluru')}`); await p.reload(); assert.match(await p.getAttribute('.links a:has-text("Placements")', 'href'), /nirfindia\.org\/.*\.pdf$/);
  });
  await visit(`a KCET seat, round by round, ${on}`, 'kcet/', size, async (p) => { await ask('kcet', '15000')(p); await p.click('.build'); await p.click('#drawer footer .main'); await p.goto(`${B}kcet/#list`); await p.click('.after summary'); await p.selectOption('.offered label:nth-of-type(2) select', { index: 8 }); assert.match(await text(p, '.offeransw'), /^Choice/); });
  await visit(`a direct link opens at the top, ${on}`, '#dates', size, async (p) => { await p.waitForTimeout(500); assert.equal(await p.evaluate(() => scrollY), 0); });
}
for (const [on, size] of [['desktop', DESK], ['phone', PHONE]]) await visit(`after your result, ${on}`, 'neet/#after', size, async (p) => {
  await p.waitForSelector('#afterbody .round'); assert.match(await text(p, '#afterbody'), /free exit/); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await p.click('#aftertabs button:nth-child(2)'); await p.waitForTimeout(300); await p.click('.tocarry label'); assert.match(await text(p, '.readycount'), /^1 of/); await p.reload(); await p.waitForSelector('.tocarry'); assert.match(await text(p, '.readycount'), /^1 of/);
  await p.click('#aftertabs button:nth-child(3)'); await p.waitForSelector('.grant'); const n = await p.locator('.grant').count(); await p.selectOption('.mine label:nth-child(2) select', { label: 'Above ₹10 lakh' }); await p.waitForTimeout(200); assert.ok(await p.locator('.grant').count() < n);
  assert.equal(await p.evaluate(() => Object.entries(localStorage).some(([k, v]) => k !== 'collego-money' && /"income"/.test(v))), false); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
});
await visit('the dark look can be read', 'neet/', DESK, async (p) => {
  await p.selectOption('#look', 'dark'); await ask('neet', '20000')(p); assert.equal(await p.evaluate(() => document.documentElement.dataset.theme), 'dark'); await p.waitForTimeout(600);
  const dim = await p.evaluate(() => { // every piece of text against the nearest solid colour behind it
    const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; }, rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number), bad = [];
    for (const n of document.querySelectorAll('body *')) { if (![...n.childNodes].some((c) => c.nodeType === 3 && c.data.trim()) || !n.getClientRects().length || n.closest('.pic, .door, [disabled], .unseen, [aria-pressed=true], .modes, .tabs')) continue; let b = n, back = null; while (b && !back) { const s = getComputedStyle(b), c = rgb(s.backgroundColor); if (s.backgroundImage !== 'none' && !/^linear-gradient\(rgb\((\d+), (\d+), (\d+)\), rgb\(\1/.test(s.backgroundImage)) break; if (c.length === 3 || c[3] === 1) back = c; b = b.parentElement; } if (!back) continue; const a = lum(rgb(getComputedStyle(n).color).slice(0, 3)), z = lum(back.slice(0, 3)), r = (Math.max(a, z) + .05) / (Math.min(a, z) + .05); if (r < 4.4) bad.push(`${n.textContent.trim().slice(0, 30)} ${r.toFixed(1)}`); }
    return [...new Set(bad)].slice(0, 8);
  }); assert.deepEqual(dim, []);
});
await visit('front page takes percentile and marks', '', DESK, async (p) => {
  const pick = async (exam, how, value) => { await p.check(`#pick input[value=${exam}]`, { force: true }); await p.waitForTimeout(250); await p.check(`#how input[value=${how}]`, { force: true }); await p.waitForTimeout(250); await p.fill('#startrank', value); assert.match(await text(p, '#asknote'), /rank [\d,]+/i, `${exam} ${how}`); };
  await pick('mht', 'percentile', '95'); await pick('mht', 'marks', '120'); await pick('tnea', 'marks', '185.5'); await pick('comedk', 'marks', '100'); await pick('vit', 'marks', '250'); await pick('neet', 'marks', '560'); await pick('main', 'percentile', '98');
  await p.click('#startgo'); await p.waitForURL(/jee-main/); await p.waitForSelector('#mainout:not([hidden]) .item');
});
await visit('home state can be picked from the results', 'jee-main/', PHONE, async (p) => { await main(p); assert.equal(await seen(p, '#mainnudge.needs'), 1); await p.selectOption('#mainnudge select', 'Karnataka'); await p.waitForTimeout(500); assert.equal(await seen(p, '#mainnudge.needs'), 0); assert.equal(await p.inputValue('#mainstate'), 'Karnataka'); });
for (const [w, size] of [['phone', PHONE], ['desktop', DESK]]) {
  await visit(`parents open the list from a link, ${w}`, 'keam/', size, async (p) => {
    await ask('keam', '12000')(p); await p.click('.build'); await p.locator('#drawer').getByRole('checkbox', { name: 'Electronics', exact: true }).click(); const n = Number((await text(p, '#drawer footer .main')).match(/\d+/)[0]); await p.click('#drawer footer .main'); await p.waitForSelector('.choices li'); assert.equal(await p.locator('.choices li').count(), n);
    await p.click('#lists a[href="#summary/keam"]'); await p.waitForSelector('.sendbox a'); const link = await p.evaluate(() => new URL(document.querySelector('.sendbox a').href).searchParams.get('text').match(/https?:\S+$/)[0]); assert.match(link, /#family\?/);
    await p.evaluate(() => localStorage.clear()); await p.goto('about:blank'); await p.goto(B + link.split('/collego/')[1]); await p.waitForSelector('#summarybody .counted li'); assert.equal(await p.locator('#summarybody .counted li').count(), n); assert.equal(await p.locator('.sendbox').count(), 0); assert.match(await text(p, '#summarybody'), /12,000/);
    assert.ok(!(await p.evaluate(() => localStorage.collego || '')).includes('12000')); });
  await visit(`two colleges side by side, ${w}`, 'jee-main/#compare/main:NIT%20Tiruchirappalli%20(Trichy)', size, async (p) => {
    await p.waitForSelector('#versus input'); await p.fill('#versus input', 'surathkl'); await p.locator('.adder li button').first().click(); await p.waitForFunction(() => document.querySelectorAll('.vs thead .pic, .vs thead .link').length > 2); assert.match(await text(p, '.vs'), /Surathkal/); assert.match(await text(p, '.vs'), /1,25,000/); assert.match(p.url(), /Trichy\)\/main/); });
}
await visit('a misspelt search still finds the college', 'tnea/', DESK, async (p) => { await ask('tnea', '185.5', '#tneascore')(p); await p.fill('#tneatools input[type=search]', 'coimbtore'); await p.waitForFunction(() => /coimbatore/.test(document.querySelector('#tneanote').textContent)); assert.ok(await seen(p, '#tnearows .item') > 3); });
await visit('rows are short on a phone and open on a tap', 'jee-main/', PHONE, async (p) => { await main(p); const h = await p.locator('#mainrows .row').evaluateAll((l) => l.slice(0, 8).map((x) => x.offsetHeight)); assert.ok(Math.max(...h) < 90, String(h)); await p.locator('#mainrows .name').first().click(); assert.equal(await seen(p, '.glance'), 1); });
for (const [w, size] of [['phone', PHONE], ['desktop', DESK]]) {
  await visit(`quick filters and the bar for comparing, ${w}`, 'jee-main/', size, async (p) => {
    await main(p); const was = await text(p, '#mainfor'); await p.locator('.taps button', { hasText: 'NITs' }).click(); await p.waitForFunction((t) => document.querySelector('#mainfor').innerText !== t, was); assert.equal(await p.getAttribute('.taps button:has-text("NITs")', 'aria-pressed'), 'true'); await p.locator('.taps button', { hasText: 'NITs' }).click(); assert.equal(await text(p, '#mainfor'), was);
    await p.locator('#mainrows .name').first().click(); await p.locator('.topick').first().click(); assert.match(await text(p, '#picked'), /1 to compare/); await p.evaluate(() => { location.hash = 'college/main/IIIT%20Allahabad'; }); await p.waitForSelector('#college h1'); await p.evaluate(() => { location.hash = 'colleges'; }); await p.waitForSelector('#lately a'); assert.match(await text(p, '#lately'), /IIIT Allahabad/); });
  await visit(`ways to support the site, ${w}`, '#support', size, async (p) => { await p.waitForSelector('#ways section'); assert.ok(await p.locator('#ways section').count() >= 3); assert.equal(await p.locator('a[href^="upi:"]').count(), /UPI_ID = ''/.test(readFileSync(join(OUT, 'config.js'), 'utf8')) ? 0 : 1); });
}
for (const [w, size] of [['phone', PHONE], ['desktop', DESK]]) await visit(`practising the JoSAA rounds, ${w}`, 'jee-main/', size, async (p) => {
  await ask('main', '24681', '#mainranks input')(p); await p.click('.build'); await p.click('#drawer footer .main'); await p.waitForSelector('.practice'); await p.click('.practice summary');
  for (let i = 0; i < 9 && !/You finished/.test(await text(p, '.practice')); i++) { const float = p.locator('.answer3', { hasText: 'Float' }); if (await float.count()) await float.click(); else await p.locator('.answer3').first().click(); }
  assert.match(await text(p, '.practice'), /the best this list could have got you|could have reached/); const won = (await text(p, '.verdict strong')).split(',')[0]; assert.ok((await text(p, '.practice .seat5')).includes(won)); await p.locator('.practice .second').click(); assert.match(await text(p, '.practice h4'), /Round 1/); });
for (const [slug, id, v, box] of [['jee-main', 'main', '24681', '#mainranks input'], ['kcet', 'kcet', '15000'], ['neet', 'neet', '20000']]) await visit(`the first college shows without scrolling, ${slug}`, `${slug}/`, PHONE, async (p) => { await ask(id, v, box)(p); const d = await p.evaluate((x) => document.querySelector(`#${x}rows .row`).getBoundingClientRect().bottom - document.getElementById(`${x}for`).getBoundingClientRect().top, id); assert.ok(d < 780, `${d}px down`); });
for (const [w, size] of [['phone', PHONE], ['desktop', DESK]]) {
  await visit(`the form folds away once there are results, ${w}`, 'kcet/', size, async (p) => { await ask('kcet', '15000')(p); assert.equal(await p.isVisible('#kcetform'), false); assert.match(await text(p, '.yourrank'), /15,000/); await p.click('.yourrank button'); assert.equal(await p.isVisible('#kcetrank'), true); await p.fill('#kcetrank', '30000'); await p.click('#kcetform button.main:not([type=button])'); await p.waitForFunction(() => /30,000/.test(document.querySelector('.yourrank').innerText)); assert.equal(await p.isVisible('#kcetform'), false); });
  await visit(`ranks and lists move to another device in a file, ${w}`, 'kcet/', size, async (p) => {
    await ask('kcet', '15000')(p); await p.locator('#kcetrows .save').first().click(); await p.evaluate(() => { location.hash = 'ranks'; }); await p.waitForSelector('#across .panel'); assert.match(await text(p, '#across'), /KCET/); assert.ok(await p.locator('.others').count());
    const [file] = await Promise.all([p.waitForEvent('download'), p.locator('#carry button', { hasText: 'Save to a file' }).click()]), path = await file.path();
    await p.setInputFiles('#carry input[type=file]', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"collego":1}') }); await p.waitForFunction(() => /isn't a file/.test(document.querySelector('#carry').innerText));
    await p.evaluate(() => localStorage.clear()); await p.reload({ waitUntil: 'networkidle' }); await p.waitForSelector('#carry input', { state: 'attached' }); await Promise.all([p.waitForEvent('load'), p.setInputFiles('#carry input[type=file]', { name: 'x.json', mimeType: 'application/json', buffer: readFileSync(path) })]);
    await p.waitForSelector('#across .panel'); const now = await p.evaluate(() => JSON.parse(localStorage.collego)); assert.equal(now.kcet, 15000); assert.equal(now.kcetlist.length, 1); });
}
// The dark look keeps our green: the header, the front page and name plates.
await visit('the dark look stays lime', 'jee-main/', DESK, async (p) => {
  await p.emulateMedia({ colorScheme: 'dark' }); await p.waitForFunction(() => document.documentElement.dataset.theme === 'dark'); const lime = 'rgb(174, 234, 0)', back = (s) => p.evaluate((q) => getComputedStyle(document.querySelector(q)).backgroundColor, s);
  assert.equal(await back('.top'), lime); assert.equal(await back('.home'), lime); assert.notEqual(await back('body'), lime); await p.evaluate(() => { location.hash = 'college/main/NIT%20Warangal'; }); await p.waitForSelector('#college .course'); assert.equal(await back('.banner > div, .banner.plain'), lime);
});
// Adding a result: every exam's own boxes, and a new year that opens by itself.
for (const [w, size] of [['phone', PHONE], ['desktop', DESK]]) await visit(`every exam has a form for its own result, ${w}`, 'jee-main/#about', size, async (p) => {
  await p.click('#addnow'); await p.waitForSelector('#adder [data-k=exam]'); const wants = { main: 'shift marks percentile rank', advanced: 'marks rank', neet: 'marks rank', kcet: 'marks board rank', comedk: 'marks rank', vit: 'rank campus branch category', mht: 'percentile rank', tnea: 'marks rank', keam: 'marks rank', wbjee: 'marks rank' };
  for (const [k, want] of Object.entries(wants)) { await p.selectOption('#adder [data-k=exam]', k); await p.waitForFunction((n) => document.querySelectorAll('#adder [data-k]').length === n, want.split(' ').length + 1); assert.equal((await p.$$eval('#adder [data-k]', (l) => l.map((n) => n.dataset.k))).slice(1).join(' '), want, k); }
  await p.selectOption('#adder [data-k=exam]', 'vit'); await p.selectOption('#adder [data-k=campus]', 'Vellore'); assert.ok(await p.locator('#adder [data-k=branch] option').count() > 10);
});
await visit('a new year opens the day after the exam', 'kcet/', PHONE, async (p) => {
  assert.equal(await p.locator('.askyear').count(), 0); await p.clock.setFixedTime(new Date('2027-04-18T06:00:00Z')); await p.reload({ waitUntil: 'networkidle' }); await p.click('.askyear button'); await p.waitForSelector('#adder [name=addyear]'); assert.equal(await p.$eval('#adder [name=addyear]:checked', (n) => n.value), '2027');
  await p.fill('#adder [data-k=marks]', '100'); await p.fill('#adder [data-k=board]', '260'); await p.fill('#adder [data-k=rank]', '8000'); await p.click('#adder footer .main'); await p.waitForFunction(() => /Add my result/.test(document.querySelector('#adder footer .main').textContent) && !document.querySelector('#adder footer .main').disabled); await p.click('#adder footer .main'); await p.waitForSelector('#adder .mine .one'); assert.match(await text(p, '#adder .mine'), /KCET 2027/);
});
await visit('what was missing is sent on its own, with no numbers in it', 'jee-main/', PHONE, async (p) => {
  const sent = []; await p.route('https://eu.i.posthog.com/**', (r) => { sent.push(JSON.parse(r.request().postData())); return r.fulfill({ status: 200, body: '{}' }); }); await p.route(/config\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: "export const SUPABASE_URL='',SUPABASE_KEY='',TURNSTILE_KEY='',USAGE_HOST='https://eu.i.posthog.com',USAGE_KEY='phc_test',UPI_ID='',UPI_NAME='';" })); await p.reload({ waitUntil: 'networkidle' });
  await ask('main', '24681', '#mainranks input')(p); await p.click('.helped button:nth-of-type(2)'); await p.check('.tellus input[value="Fees"]', { force: true }); await p.fill('.tellus textarea', 'BITS please, call 98765 43210 or me@x.in'); await p.click('.tellus .second'); assert.match(await text(p, '.helped'), /Thank you/);
  await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); }); await p.waitForTimeout(400);
  const one = sent.find((b) => b.batch.some((e) => e.event === 'feedback')); assert.equal(one.batch.length, 1); const e = one.batch[0]; assert.equal(e.properties.words, 'BITS please, call # or …'); assert.deepEqual(e.properties.missing, ['Fees']); assert.match(e.timestamp, /T00:00:00/); assert.ok(!sent.flatMap((b) => b.batch).some((x) => x.event !== 'feedback' && x.properties.distinct_id === e.properties.distinct_id));
});
await visit('the home screen card waits for a saved choice, and takes no for an answer', 'kcet/', PHONE, async (p) => {
  const offer = () => p.evaluate(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => { window.asked = true; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); dispatchEvent(e); });
  await ask('kcet', '15000')(p); await offer(); assert.equal(await p.locator('.athome').count(), 0); await p.locator('#kcetrows .save').first().click(); await p.evaluate(() => { location.hash = 'list'; }); await p.waitForSelector('.athome'); await p.click('.athome .second'); assert.equal(await p.evaluate(() => window.asked), true);
  await p.reload({ waitUntil: 'networkidle' }); await offer(); await p.waitForSelector('.athome'); await p.click('.athome .link'); await p.reload({ waitUntil: 'networkidle' }); await offer(); await p.waitForTimeout(300); assert.equal(await p.locator('.athome').count(), 0);
});
await visit('results come in parts on a phone', 'jee-main/', PHONE, async (p) => { await main(p); assert.ok(await seen(p, '#mainrows .item') > 5); assert.equal(await seen(p, '#mainreport'), 0); assert.equal(await seen(p, '#extra'), 0); await p.click('.tabs button:nth-child(2)'); assert.equal(await seen(p, '#mainrows .item'), 0); assert.equal(await seen(p, '#mainreport'), 1); await p.click('.tabs button:nth-child(3)'); assert.equal(await seen(p, '#extra'), 1); await p.click('.tabs button:nth-child(1)'); assert.ok(await p.evaluate(() => document.documentElement.scrollHeight) < 6000); });
await visit('reserved candidates with a PwD certificate see OPEN (PwD) seats', 'jee-main/', DESK, async (p) => { await p.selectOption('#maincategory', 'SC'); await p.check('#mainpwd'); assert.equal(await p.locator('#mainranks input').count(), 4); await p.locator('#mainranks input').nth(3).fill('900'); await p.click('#mainform button.main'); await p.waitForSelector('#mainrows .item'); await p.locator('#mainrows .name').first().click(); assert.match(await text(p, '#mainrows .more table'), /OPEN \(PwD\)/i); assert.match(await text(p, '#mainrows .more table'), /special rounds/); });
await visit('a starter list, then notes, order, undo and a spreadsheet', 'jee-main/', DESK, async (p) => {
  await main(p); await p.click('.build'); await p.click('#drawer footer .main'); await p.waitForSelector('.choices li'); const n = await p.locator('.choices li').count(), first = () => text(p, '.choices li a'); assert.ok(n > 8 && n <= 16, String(n)); assert.match(await text(p, '.verdict'), /would have got you/);
  await p.locator('.jot button').first().click(); await p.locator('.jot input').fill('Ask about the hostel'); await p.keyboard.press('Enter'); assert.equal(await text(p, '.jot button'), 'Ask about the hostel');
  const names = await p.locator('.choices li').evaluateAll((l) => l.map((x) => x.dataset.key)); await p.locator('.choices [data-by="1"]').first().click(); await p.waitForTimeout(200); assert.equal(await p.locator('.choices li').nth(1).getAttribute('data-key'), names[0]);
  const grip = await p.locator('.grip').nth(0).boundingBox(), third = await p.locator('.choices li').nth(2).boundingBox(); await p.mouse.move(grip.x + 8, grip.y + 20); await p.mouse.down(); await p.mouse.move(grip.x + 8, third.y - 20, { steps: 8 }); await p.mouse.move(grip.x + 8, third.y + third.height / 2, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(200); assert.notEqual(await p.locator('.choices li').nth(0).getAttribute('data-key'), names[1], 'dragging moved it'); assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.collego).list), await p.locator('.choices li').evaluateAll((l) => l.map((x) => x.dataset.key)), 'and saved it');
  const top = await first(); await p.locator('.choices button', { hasText: 'Remove' }).first().click(); await p.waitForTimeout(200); assert.equal(await p.locator('.choices li').count(), n - 1); await p.click('.toast button'); await p.waitForTimeout(200); assert.equal(await p.locator('.choices li').count(), n); assert.equal(await first(), top);
  const [file] = await Promise.all([p.waitForEvent('download'), p.click('text=Download as a spreadsheet')]); assert.match(readFileSync(await file.path(), 'utf8'), /Ask about the hostel/);
  await p.reload({ waitUntil: 'networkidle' }); assert.equal(await p.locator('.choices li').count(), n);
});
await visit('dragging works by touch', 'jee-main/', PHONE, async (p) => {
  await main(p); await p.click('.build'); await p.click('#drawer footer .main'); await p.waitForSelector('.choices li'); await p.waitForTimeout(300); await p.locator('.choices li').nth(1).scrollIntoViewIfNeeded(); const keys = () => p.evaluate(() => JSON.parse(localStorage.collego).list), was = await keys(), cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  await p.evaluate(() => document.querySelector('.choices').scrollIntoView({ block: 'center' })); await p.locator('.choices li').first().evaluate((n) => scrollTo(0, n.getBoundingClientRect().top + scrollY - 200)); const g = await p.locator('.grip').first().boundingBox(), t = await p.locator('.choices li').nth(1).boundingBox(), x = g.x + g.width / 2, at = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await at('touchStart', g.y + g.height / 2); for (let i = 1; i <= 10; i++) await at('touchMove', g.y + g.height / 2 + (t.y + t.height / 2 - g.y - g.height / 2) * i / 10); await at('touchEnd'); await p.waitForTimeout(300); const now = await keys(); assert.equal(now[1], was[0]); assert.equal(now[0], was[1]);
});
await visit('fees are shown with their source', 'comedk/', DESK, async (p) => {
  await ask('comedk', '12000')(p); assert.match(await text(p, '#comedkrows .where'), /₹[\d,]+ a year/); assert.equal(await seen(p, '#fees a[href*="comedk.org"]'), 1);
  await p.goto(`${B}kcet/`, { waitUntil: 'networkidle' }); assert.match(await text(p, '#feesbox'), /47,100/); await p.goto(`${B}neet/`, { waitUntil: 'networkidle' }); assert.equal(await seen(p, '#fees'), 0);
});
await visit('a college lists each course once, with every kind of seat', 'jee-main/#college/main/NIT%20Warangal', PHONE, async (p) => { const names = await p.locator('.which').allInnerTexts(); assert.equal(new Set(names).size, names.length); assert.equal(await p.locator('.course').first().locator('.line').count(), 2); await p.locator('.course .save').first().click(); assert.equal(await text(p, '#count'), '1'); });
await visit('state NEET seats follow the rank and the state', 'neet/', PHONE, async (p) => {
  await p.waitForSelector('#homerows tbody tr'); assert.match(await text(p, '#homerows'), /Bangalore Medical College, Bengaluru/); await ask('neet', '30000')(p); await p.waitForFunction(() => /still open at rank 30,000/.test(document.getElementById('homeline').textContent));
  await p.click('#neetnudge button'); await p.waitForTimeout(500); await p.selectOption('#homestate', 'Maharashtra'); await p.waitForFunction(() => /provisional/.test(document.getElementById('homesays').textContent)); assert.match(await text(p, '#homeline'), /^\d+ of \d+ colleges/); assert.equal(await p.locator('#homeseat option').count(), 20);
});
for (const calm of [false, true]) await visit(`back returns to the same place${calm ? ', with less motion' : ''}`, '#colleges', PHONE, async (p) => {
  if (calm) await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.waitForSelector('#browserows .college'); const card = p.locator('#browserows .college').nth(11); await card.scrollIntoViewIfNeeded(); await p.waitForTimeout(500); const was = await p.evaluate(() => scrollY); assert.ok(was > 300); const name = await card.locator('b').innerText();
  await p.evaluate(() => { location.hash = 'about'; }); await p.waitForTimeout(700); assert.equal(await p.evaluate(() => scrollY), 0); await p.goBack(); await p.waitForTimeout(900);
  assert.ok(Math.abs(await p.evaluate(() => scrollY) - was) < 5); assert.equal(await card.locator('b').innerText(), name); assert.equal(await p.evaluate(() => [...document.querySelectorAll('[style*="view-transition-name"]')].length), 0);
});
await visit('the tab bar stays above everything', '#colleges', PHONE, async (p) => {
  await p.waitForSelector('#browserows .college'); for (const y of [300, 700, 1100, 1500]) { await p.evaluate((n) => scrollTo({ top: n, behavior: 'instant' }), y); assert.ok(await p.evaluate(() => [40, 130, 230, 340].every((x) => document.elementFromPoint(x, innerHeight - 25)?.closest('.top nav'))), `covered at ${y}`); }
});
for (const [exam, slug] of [['main', 'jee-main'], ['advanced', 'jee-advanced'], ['neet', 'neet'], ['kcet', 'kcet'], ['comedk', 'comedk'], ['mht', 'mht-cet'], ['tnea', 'tnea'], ['keam', 'keam'], ['wbjee', 'wbjee']]) await visit(`every type of ${slug} college opens`, `${slug}/`, DESK, async (p) => {
  const names = await p.evaluate(async (id) => { const { catalog, unpack } = await import(new URL('../engine.js', location.href)), { proper } = await import(new URL('../proper.js', location.href)), split = ['mht', 'kcet'].includes(id), d = await (await fetch(`../data/${split ? `${id}-now` : { main: 'josaa', advanced: 'josaa' }[id] || id}.json`)).json(), by = {}; for (const o of catalog(id, split ? unpack(d) : d)) { by[o.kind] ??= new Set(); if (by[o.kind].size < 3) by[o.kind].add(o.institute); } return Object.values(by).flatMap((s) => [...s].map((n) => [n, proper(n)])); }, exam);
  assert.ok(names.length > 0); for (const [n, shown] of names) { await p.evaluate(([e, x]) => { location.hash = `college/${e}/${encodeURIComponent(x)}`; }, [exam, n]); await p.waitForFunction((x) => document.querySelector('#college:not([hidden]) h1')?.textContent === x && document.querySelector('#college .course'), shown); }
});
for (const size of [PHONE, DESK]) {
  const on = size === PHONE ? 'phone' : 'desktop';
  await visit(`a picture of your results, ${on}`, 'jee-main/', size, async (p) => {
    await ask('main', '24681', '#mainranks input')(p); await p.click('#mainout .sharer summary'); await p.click('#mainout .sharer button:has-text("Make a picture")'); await p.waitForSelector('#cardbox[open] img[src^="blob:"]');
    const [file] = await Promise.all([p.waitForEvent('download'), p.click('#cardbox a[download]')]); assert.equal(file.suggestedFilename(), 'my-colleges.png'); if (SHOTS) await file.saveAs(join(SHOTS, `card-${on}.png`));
    const before = await p.getAttribute('#cardbox img', 'src'); await p.check('#cardbox input'); await p.waitForFunction((b) => document.querySelector('#cardbox img').src !== b, before); if (SHOTS) { const [f2] = await Promise.all([p.waitForEvent('download'), p.click('#cardbox a[download]')]); await f2.saveAs(join(SHOTS, `card-rank-${on}.png`)); }
  });
  await visit(`the list check speaks up, ${on}`, 'jee-main/', size, async (p) => { await ask('main', '24681', '#mainranks input')(p); await p.locator('.item .save').filter({ visible: true }).first().click(); await p.evaluate(() => { location.hash = 'list'; }); await p.waitForSelector('.check h3'); assert.match(await text(p, '.check'), /Only 1 choice so far/); });
  await visit(`where the data comes from, ${on}`, '#sources', size, async (p) => { assert.ok(await seen(p, '.sources li') >= 20); });
}
await visit('a college answers for your rank, and never judges a seat that is not yours', 'jee-main/', PHONE, async (p) => {
  await ask('main', '24681', '#mainranks input')(p); await p.evaluate(() => { location.hash = 'college/main/NIT%20Raipur'; }); await p.waitForSelector('.myodds'); assert.match(await text(p, '.myodds h2'), /of 11 courses/);
  const rows = await p.locator('.seats .line').evaluateAll((l) => l.map((x) => [x.querySelector('.name').textContent, x.querySelector('.tag').textContent])); assert.ok(rows.some(([n, t]) => n === 'Other states' && t)); assert.ok(rows.filter(([n]) => n === 'Home state').every(([, t]) => !t));
});
for (const width of [360, 1366]) await visit(`nothing overlaps in a long list, ${width} wide`, 'jee-main/', { width, height: 800 }, async (p) => {
  await ask('main', '24681', '#mainranks input')(p); await p.click('.build'); await p.click('#drawer footer .main'); await p.evaluate(() => { location.hash = 'list'; }); await p.waitForSelector('.choices li:nth-child(12)');
  assert.deepEqual(await p.locator('.choices li').evaluateAll((l) => l.flatMap((li, i) => { const r = [...li.children].map((c) => c.getBoundingClientRect()); return r.flatMap((a, x) => r.slice(x + 1).filter((b) => a.width && b.width && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1).map(() => i + 1)); })), []);
});
for (const size of [PHONE, DESK]) {
  const on = size === PHONE ? 'phone' : 'desktop', list = async (p) => { await ask('main', '24681', '#mainranks input')(p); await p.click('.build'); await p.click('#drawer footer .main'); await p.evaluate(() => { location.hash = 'list'; }); await p.waitForSelector('.whatif input'); };
  await visit(`idea: what if your rank changed, ${on}`, 'jee-main/', size, async (p) => { await list(p); const was = await text(p, '.verdict'), set = (v) => p.locator('.whatif input').evaluate((i, x) => { i.value = x; i.dispatchEvent(new Event('input')); }, v); await set(-50); await p.waitForFunction((w) => document.querySelector('.verdict').innerText !== w, was); assert.match(await text(p, '.verdict'), /At that rank/); assert.match(await text(p, '.whatif output'), /50% better/); await p.click('.whatif button'); await p.waitForFunction((w) => document.querySelector('.verdict').innerText === w, was); });
  await visit(`idea: freeze, float or slide, ${on}`, 'jee-main/', size, async (p) => { await list(p); await p.click('.after summary'); await p.selectOption('.offered label:nth-of-type(2) select', '0'); assert.match(await text(p, '.offeransw'), /^Freeze/); await p.selectOption('.offered label:nth-of-type(2) select', { index: 14 }); assert.ok(await seen(p, '.offered li') > 5); });
  await visit(`idea: a summary for the family, ${on}`, 'jee-main/', size, async (p) => { await list(p); await p.click('#lists a[href="#summary/main"]'); await p.waitForSelector('#summarybody .plain'); assert.match(await text(p, '#summarybody'), /rank 24,681/); assert.ok(await seen(p, '#summarybody .plain') === 3); });
  await visit(`idea: branch guide, ${on}`, '#branches', size, async (p) => { assert.equal(await seen(p, '.branch2'), 10); await p.click('.branch2 summary'); assert.ok(await seen(p, '.branch2 dd') === 4); });
  await visit(`idea: nearest home first, ${on}`, 'jee-main/', size, async (p) => {
    await ask('main', '24681', '#mainranks input')(p); await p.selectOption('#maintools select', 'near'); await p.selectOption('#cardbox select', 'Pune'); await p.waitForFunction(() => /km from Pune/.test(document.querySelector('#mainrows .where')?.textContent));
    const far = await p.locator('#mainrows .where').evaluateAll((l) => l.map((x) => +(x.textContent.match(/([\d,]+) km/)?.[1] || '99999').replace(',', ''))); assert.deepEqual(far, [...far].sort((a, b) => a - b));
    await p.evaluate(() => { location.hash = 'college/main/NIT%20Warangal'; }); await p.waitForSelector('#college .facts'); assert.match(await text(p, '#college .facts'), /km from Pune/);
  });
  await visit(`idea: a budget for COMEDK, ${on}`, 'comedk/', size, async (p) => { await ask('comedk', '20000')(p); const n = await text(p, '#comedkfor'); await p.click('#comedktools .filter'); await p.locator('#drawer label', { hasText: '₹2 lakh' }).click(); await p.locator('#drawer .main').click(); await p.waitForFunction((x) => document.querySelector('#comedkfor').innerText !== x, n); assert.match(await text(p, '#comedktools .chips'), /2,00,000/); });
}
await visit('our own machines are never counted', 'jee-main/#privacy', DESK, async (p) => { const sent = []; p.on('request', (r) => { if (r.url().includes('posthog')) sent.push(r.url()); }); assert.ok(await p.isVisible('#notcounted')); await p.evaluate(() => { location.hash = ''; }); await ask('main', '24681', '#mainranks input')(p); await p.waitForTimeout(4500); assert.equal(sent.length, 0); });
for (const no of [false, true]) await visit(no ? 'someone who says no is not counted' : 'counting never sends a rank, a list or an address', 'jee-main/#privacy', DESK, async (p) => {
  const sent = []; await p.route('https://eu.i.posthog.com/**', (r) => { sent.push(r.request().postData()); return r.fulfill({ status: 200, body: '{}' }); });
  await p.route(/config\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: "export const SUPABASE_URL='',SUPABASE_KEY='',TURNSTILE_KEY='',USAGE_HOST='https://eu.i.posthog.com',USAGE_KEY='phc_test',UPI_ID='',UPI_NAME='';" }));
  await p.reload({ waitUntil: 'networkidle' }); assert.ok(await p.isVisible('#ifcounted')); assert.ok(!(await p.isVisible('#notcounted'))); if (no) { await p.check('#uncount'); await p.reload({ waitUntil: 'networkidle' }); assert.ok(await p.isChecked('#uncount')); sent.length = 0; }
  await p.evaluate(() => { location.hash = ''; }); await p.waitForSelector('#mainranks input'); await ask('main', '24681', '#mainranks input')(p); await p.waitForTimeout(500); await p.locator('.item .save').first().click({ force: true }); if (!no) { await p.setViewportSize(PHONE); await p.click('.tabs button:nth-child(1)'); await p.locator('.helped button').first().click(); await p.click('.tellus .link'); assert.match(await text(p, '.helped'), /Thanks/); await p.setViewportSize(DESK); } await p.evaluate(() => { location.hash = 'college/main/NIT%20Warangal'; }); await p.waitForSelector('#college .course');
  await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); dispatchEvent(new Event('visibilitychange')); document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); }); await p.waitForTimeout(400);
  if (no) { assert.equal(sent.length, 0); return; }
  const all = sent.join(' '), events = sent.flatMap((s) => JSON.parse(s).batch), of = (n) => events.find((e) => e.event === n); assert.ok(!/24[,]?681/.test(all) && !/https?:|#see/.test(all));
  assert.equal(of('results').properties.ranks, '20000-50000'); assert.equal(of('college').properties.college, 'NIT Warangal'); assert.equal(of('helped').properties.answer, 'Yes'); assert.ok(of('saved') && of('left') && events.every((e) => e.properties.$process_person_profile === false));
  const cat = of('category'); assert.notEqual(cat.properties.distinct_id, of('results').properties.distinct_id); assert.match(cat.timestamp, /T00:00:00/); assert.ok(sent.filter((s) => s.includes('"category"')).every((s) => JSON.parse(s).batch.length === 1));
});
await visit('an empty list says how to start', '#list', PHONE, async (p) => { assert.equal(await p.locator('.starts a').count(), 10); await p.click('.starts a:has-text("KCET")'); await p.waitForURL(/kcet\/$/); });
await visit('works offline after one visit', 'kcet/', PHONE, async (p) => { await ask('kcet', '15000')(p); await p.evaluate(async () => { await navigator.serviceWorker.register('../sw.js'); await navigator.serviceWorker.ready; }); /* the site itself only does this over https */ await p.reload({ waitUntil: 'networkidle' }); await p.context().setOffline(true); await p.reload(); await p.click('.yourrank button'); await ask('kcet', '16000')(p); await p.waitForFunction(() => /16,000/.test(document.querySelector('#kcetfor').innerText)); assert.match(await text(p, '#kcetfor'), /16,000/); await p.context().setOffline(false); });
await visit('a shared link shows results without changing your own', 'jee-main/', PHONE, async (p) => {
  await ask('main', '9000', '#mainranks input')(p); await p.goto('about:blank'); await p.goto(`${B}jee-main/#see?crl=40000&state=Kerala&category=GEN`, { waitUntil: 'networkidle' }); assert.match(await text(p, '#mainfor'), /40,000/); assert.equal(await seen(p, '.viewing'), 1);
  await p.click('.yourrank button'); await p.fill('#mainranks input', '50000'); await p.waitForTimeout(400); await p.click('.viewing button'); await p.waitForLoadState('networkidle'); await p.waitForTimeout(400); assert.match(await text(p, '#mainfor'), /9,000/); assert.equal(await p.inputValue('#mainstate'), '');
});
await visit('a broken shared link does no harm', 'jee-main/#see?crl=<b>&state=Nowhere&category=XX', PHONE);
await visit('scripts and data all come from one release', 'kcet/', PHONE, async (p) => { await ask('kcet', '15000')(p); const v = await p.evaluate(() => [...new Set(performance.getEntriesByType('resource').map((r) => new URL(r.name)).filter((u) => /\.(js|css|json)$/.test(u.pathname)).map((u) => u.search))]); assert.equal(v.length, 1, v.join()); assert.match(v[0], /^\?v=\w{10}$/); });
await browser.close(); server.close(); console.log(bad ? `${bad} failed` : 'Everything works'); process.exit(bad ? 1 : 0);
