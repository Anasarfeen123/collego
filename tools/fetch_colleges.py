"""Looks up every college in data/college-pages.csv and saves its facts and photo.

    python3 tools/fetch_colleges.py        (needs Pillow)

data/college-pages.csv says which Wikipedia article is about which college. Only add a pair you have checked.
Facts go to data/colleges.csv and photos to public/photos. Only photos with a free licence are used, and the
licence and photographer are saved with them. Photos that are already here aren't fetched again.
"""
import csv, html, io, json, pathlib, re, sys, time, urllib.error, urllib.parse, urllib.request
from PIL import Image, ImageOps
ROOT = pathlib.Path(__file__).parent.parent
PHOTOS = ROOT / 'public/photos'; PHOTOS.mkdir(exist_ok=True)
FREE = re.compile(r'^(CC BY|CC0|Public domain|PDM|GFDL|FAL|Attribution|GODL|No restrictions)', re.I)

def get(url):
    for wait in (10, 30, 60, 0):
        time.sleep(1.5)
        try: return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (college facts import)'}), timeout=60).read()
        except urllib.error.HTTPError as e:
            pause = max(wait, int(e.headers.get('Retry-After') or 0)); print('waiting', pause, 'after', e.code, url[8:70], file=sys.stderr, flush=True); time.sleep(pause)
        except Exception as e: print('retry', e, url[8:70], file=sys.stderr, flush=True); time.sleep(wait)
def api(host, **q):
    d = get(f'https://{host}/w/api.php?' + urllib.parse.urlencode({'format': 'json', 'formatversion': 2, **q}))
    return json.loads(d) if d else sys.exit('Wikipedia kept refusing. Try again later.')
def chunks(v, n): return [v[i:i + n] for i in range(0, len(v), n)]
plain = lambda s: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s or ''))).strip()
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')[:70]

titles = sorted({r['article'] for r in csv.DictReader(open(ROOT / 'data/college-pages.csv')) if r['article']})
out, missing = {}, []
for group in chunks(titles, 25):
    q = api('en.wikipedia.org', action='query', prop='pageprops|revisions|coordinates', rvprop='content', rvslots='main', redirects=1, titles='|'.join(group), colimit=50)['query']
    alias = {x['from']: x['to'] for k in ('normalized', 'redirects') for x in q.get(k, [])}; by = {p['title']: p for p in q['pages']}
    for t in group:
        a = alias.get(t, t); a = alias.get(a, a); p = by.get(a)
        # A college without its own article sometimes redirects to a list or to another subject.
        if not p or 'revisions' not in p or a.startswith('List of'): missing.append(t); continue
        text = p['revisions'][0]['slots']['main']['content']; props = p.get('pageprops', {}); r = {'title': a, 'photo': (props.get('page_image_free') or '').replace('_', ' ')}
        box = lambda name: (re.search(rf'^\s*\|\s*(?:{name})\s*=[ \t]*(.*)', text, re.M | re.I) or [0, ''])[1]
        year = re.search(r'\b(1[6-9]\d\d|20[0-2]\d)\b', re.sub(r'<ref.*', '', box('established|founded|foundation'))); r['founded'] = year[1] if year else ''
        site = re.search(r'(?:https?://)?((?:[\w-]+\.)+[a-z]{2,}(?:/[^\s|}\]<]*)?)', box('website|url|homepage'), re.I); r['website'] = 'https://' + site[1] if site else ''
        for key, letter in (('engineering', 'E(?:NGINEERING)?'), ('medical', 'M(?:EDICAL)?'), ('dental', 'D(?:ENTAL)?')):
            m = sorted(re.findall(rf'NIRF_{letter}_(20\d\d)\s*=\s*(\d+)\s*(?=[|\n<}}{{])', text), reverse=True); r[key] = '/'.join(m[0]) if m else ''
        c = p.get('coordinates'); r['lat'], r['lon'] = (round(c[0]['lat'], 4), round(c[0]['lon'], 4)) if c else ('', ''); out[t] = r
print(len(out), 'articles; missing:', missing, flush=True)
credit = {}
for group in chunks(sorted({r['photo'] for r in out.values() if r['photo']}), 40):
    for p in api('en.wikipedia.org', action='query', prop='imageinfo', iiprop='url|extmetadata|mime|size', iiurlwidth=960, titles='|'.join('File:' + g for g in group))['query']['pages']:
        if 'imageinfo' not in p: continue
        i = p['imageinfo'][0]; m = i.get('extmetadata', {}); word = lambda k: plain(m.get(k, {}).get('value'))
        # Drawings and logos aren't photos, and a very wide or tall picture doesn't fit a card.
        if i['mime'] not in ('image/jpeg', 'image/png') or i['width'] < 500 or not .6 < i['width'] / i['height'] < 3.2 or not FREE.match(word('LicenseShortName')) or re.search(r'logo|seal|emblem|crest|map\b', p['title'], re.I): continue
        credit[p['title'][5:]] = [i.get('thumburl') or i['url'], word('Artist')[:60] or 'Unknown', word('LicenseShortName'), i['descriptionurl'].split('?')[0]]
print(len(credit), 'photos', flush=True)
rows = []
for t, r in sorted(out.items()):
    file, c = slug(r['title']), credit.get(r['photo'])
    if c and not (PHOTOS / f'{file}.webp').exists():
        raw = get(c[0])
        try: ImageOps.fit(ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert('RGB'), (800, 500), Image.LANCZOS, centering=(.5, .45)).save(PHOTOS / f'{file}.webp', quality=66, method=6)
        except Exception as e: print('no photo for', t, e, flush=True); c = None
    rows.append([t, r['title'], r['founded'], r['website'], r['lat'], r['lon'], r['engineering'], r['medical'], r['dental'], *([file, *c[1:]] if c else [''] * 4)])
with open(ROOT / 'data/colleges.csv', 'w', newline='') as g:
    w = csv.writer(g); w.writerow('article title founded website lat lon nirf_engineering nirf_medical nirf_dental photo photo_by photo_license photo_page'.split()); w.writerows(rows)
print('done', len(rows))
