"""Fetches each college's introduction, campus size and extra photos.

    python3 tools/fetch_extras.py                (needs Pillow; run tools/fetch_colleges.py first)
    python3 tools/fetch_extras.py --no-photos    (only the introductions and credits)

data/photo-picks.csv lists the photos, chosen by looking at each one: which article, and which Wikimedia Commons file.
The first pick becomes the main photo if the college has none. Introductions go to data/college-intros.csv and photo
credits to data/college-photos.csv. Photos that are already here aren't fetched again.
"""
import csv, html, io, json, pathlib, re, sys, time, urllib.error, urllib.parse, urllib.request
from PIL import Image, ImageOps
ROOT = pathlib.Path(__file__).parent.parent
FREE = re.compile(r'^(CC BY|CC0|Public domain|PDM|GFDL|FAL|Attribution|GODL|No restrictions)', re.I)

def get(url):
    for _ in range(8):
        time.sleep(3)
        try: return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (college facts import)'}), timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503): print(e.code, url[:120], file=sys.stderr); return None
            pause = int(e.headers.get('Retry-After') or 30) + 5; print('waiting', pause, file=sys.stderr, flush=True); time.sleep(pause)
        except OSError as e: print('retry', e, file=sys.stderr, flush=True); time.sleep(20)
def pages(**q):
    d = get('https://en.wikipedia.org/w/api.php?' + urllib.parse.urlencode({'action': 'query', 'format': 'json', 'formatversion': 2, **q}))
    return json.loads(d)['query']['pages'] if d else sys.exit('Wikipedia kept refusing. Try again later.')
def chunks(v, n): return [v[i:i + n] for i in range(0, len(v), n)]
plain = lambda s: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s or ''))).strip()
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')[:70]

def short(text, limit=420):
    """The first sentences that fit, never cut in the middle."""
    text = re.sub(r'\s+', ' ', re.sub(r'\s*\((?:[^()]*(?:listen|pronounced|ISO|IAST|transl)[^()]*)\)', '', text)).strip(); out = ''
    for s in re.split(r'(?<=[a-z0-9)\]]\.)\s+(?=[A-Z])', text):
        if len(out) + len(s) + 1 > limit or re.search(r'[A-Z]{5,}:|\b\d\.$|:\s*\d\.', s): break  # too long, or the start of a list
        out = f'{out} {s}'.strip()
    return out if len(out) > 60 else ''
def acres(text):
    for key in ('campus_size', 'campus'):
        v = (re.search(rf'^\s*\|\s*{key}\s*=[ \t]*(.*)', text, re.M | re.I) or [0, ''])[1]
        v = re.sub(r'<ref.*?(?:/>|</ref>|$)', '', v); m = re.search(r'([\d,]+(?:\.\d+)?)\s*(?:\|\s*|-|&nbsp;|\s)*(acre|ha\b|hectare)', v, re.I)
        if m:
            n = float(m[1].replace(',', '')) * (1 if m[2].lower() == 'acre' else 2.471)
            if 2 <= n <= 5000: return round(n)
    return ''

titles = sorted({r['title'] for r in csv.DictReader(open(ROOT / 'data/colleges.csv'))})
intros = {}
for group in chunks(titles, 20):
    for p in pages(prop='extracts|revisions', exintro=1, explaintext=1, exlimit=20, rvprop='content', rvslots='main', titles='|'.join(group)):
        if 'revisions' in p: intros[p['title']] = [short(p.get('extract', '')), acres(p['revisions'][0]['slots']['main']['content'])]
with open(ROOT / 'data/college-intros.csv', 'w', newline='') as g:
    w = csv.writer(g); w.writerow(['title', 'text', 'acres']); w.writerows([t, *v] for t, v in sorted(intros.items()) if any(v))
print(len(intros), 'introductions', flush=True)

picks = list(csv.DictReader(open(ROOT / 'data/photo-picks.csv'))); credit = {}
for group in chunks(sorted({p['file'] for p in picks}), 40):
    for p in pages(prop='imageinfo', iiprop='url|extmetadata', iiurlwidth=960, titles='|'.join('File:' + f for f in group)):
        if 'imageinfo' not in p: print('gone:', p['title']); continue
        i = p['imageinfo'][0]; word = lambda k: plain(i.get('extmetadata', {}).get(k, {}).get('value'))
        if FREE.match(word('LicenseShortName')): credit[p['title'][5:]] = [i.get('thumburl') or i['url'], word('Artist')[:60] or 'Unknown', word('LicenseShortName'), i['descriptionurl'].split('?')[0]]
        else: print('not free:', p['title'])
rows, count = {}, {}
def save():
    with open(ROOT / 'data/college-photos.csv', 'w', newline='') as g:
        w = csv.writer(g); w.writerow('title photo photo_by photo_license photo_page'.split()); w.writerows(rows[i] for i in sorted(rows))
todo = []; skip = set((ROOT / 'data/photo-skip.txt').read_text().split())  # looked at and turned down
for i, p in enumerate(picks):
    c = credit.get(p['file'])
    if not c: continue
    n = count[p['title']] = count.get(p['title'], 1) + 1; name = f"{slug(p['title'])}-{slug(p['file'].rsplit('.', 1)[0])[:24].strip('-') or n}"
    if name in skip or (ROOT / f'public/photos/{name}.webp').exists(): rows[i] = [p['title'], name, *c[1:]]
    else: todo.append((i, p, name, c))
save(); print(len(rows), 'photos here,', len(todo), 'to fetch', flush=True)
for i, p, name, c in [] if '--no-photos' in sys.argv else todo:
    raw = get(c[0])
    try: ImageOps.fit(ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert('RGB'), (800, 500), Image.LANCZOS, centering=(.5, .45)).save(ROOT / f'public/photos/{name}.webp', quality=66, method=6)
    except Exception as e: print('no photo for', p, e, flush=True); continue
    rows[i] = [p['title'], name, *c[1:]]; save()
print('done', len(rows), 'photos')
