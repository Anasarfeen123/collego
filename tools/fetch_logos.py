"""Fetches college logos from Wikipedia, for telling colleges apart where there's no photo.

    python3 tools/fetch_logos.py    (needs Pillow; run tools/fetch_colleges.py first)

Takes the logo named in each article's infobox and saves a small copy in public/logos. The logos belong to the colleges, and
data/college-logos.csv says where each came from. Slugs in data/logo-skip.txt are ignored: photos, wordmarks and wrong files.
"""
import csv, io, json, pathlib, re, sys, time, urllib.error, urllib.parse, urllib.request
from PIL import Image, ImageChops
ROOT = pathlib.Path(__file__).parent.parent
FIELD = re.compile(r'^\s*\|\s*(image_logo|logo_image|seal|crest|coat_of_arms|image_name|image|logo)\s*=\s*(.*)', re.M | re.I)
FILE = re.compile(r'(?:File:|Image:)?\s*([^|\[\]{}<>\n=!]+?\.(?:png|jpe?g|svg|gif|webp))', re.I)
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')[:70]

def get(url):
    for _ in range(10):
        time.sleep(2)
        try: return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (college facts import)'}), timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503): print(e.code, url[:120], file=sys.stderr); return None
            pause = int(e.headers.get('Retry-After') or 30) + 5; print('waiting', pause, file=sys.stderr, flush=True); time.sleep(pause)
        except OSError as e: print('retry', e, file=sys.stderr, flush=True); time.sleep(20)
def pages(**q): return json.loads(get('https://en.wikipedia.org/w/api.php?' + urllib.parse.urlencode({'action': 'query', 'format': 'json', 'formatversion': 2, **q})))['query']['pages']
def chunks(v, n): return [v[i:i + n] for i in range(0, len(v), n)]
def looks_like_logo(field, name): return bool(re.search(r'logo|seal|emblem|crest|monogram|\.svg$', name, re.I)) or (field.lower() not in ('image', 'image_name') and not re.search(r'wordmark|\.jpe?g$', name, re.I)) or bool(re.search(r'\.png$', name, re.I))

titles, want = sorted({r['title'] for r in csv.DictReader(open(ROOT / 'data/colleges.csv'))}), {}
for group in chunks(titles, 40):
    for p in pages(prop='revisions', rvprop='content', rvslots='main', rvsection=0, titles='|'.join(group)):
        if 'revisions' not in p: continue
        found = [(k, m[1].strip().replace('_', ' ')) for k, v in FIELD.findall(p['revisions'][0]['slots']['main']['content']) if (m := FILE.search(v))]
        found = [f for f in found if looks_like_logo(*f) and not re.search(r'wordmark|text logo|official font|black and white', f[1], re.I)]
        if found: want[p['title']] = found[0][1][0].upper() + found[0][1][1:]
print(len(want), 'logos named', flush=True)
info = {}
for group in chunks(sorted(set(want.values())), 40):
    for p in pages(prop='imageinfo', iiprop='url', iiurlwidth=250, titles='|'.join('File:' + f for f in group)):
        if 'imageinfo' in p: info[p['title'][5:]] = p['imageinfo'][0]
def small(raw):
    """Trims the empty edge and fits it in 200 pixels."""
    im = Image.open(io.BytesIO(raw)); im.seek(0); im = im.convert('RGBA'); flat = Image.new('RGBA', im.size, 'white'); flat.alpha_composite(im); flat = flat.convert('RGB')
    box = ImageChops.difference(flat, Image.new('RGB', flat.size, 'white')).point(lambda v: 255 if v > 12 else 0).getbbox()
    if box: flat = flat.crop(box)
    flat.thumbnail((200, 200), Image.LANCZOS); return flat
(ROOT / 'public/logos').mkdir(exist_ok=True); rows = []
for t, f in sorted(want.items()):
    i, name = info.get(f), slug(t); path = ROOT / f'public/logos/{name}.webp'
    if not i: print('gone:', t, f); continue
    if not path.exists():
        try: small(get(i.get('thumburl') or i['url'])).save(path, quality=82, method=6)
        except Exception as e: print('no logo for', t, e, flush=True); continue
    rows.append([t, name, i['descriptionurl'].split('?')[0]])
    with open(ROOT / 'data/college-logos.csv', 'w', newline='') as g: w = csv.writer(g, lineterminator='\n'); w.writerow(['title', 'logo', 'page']); w.writerows(rows)
print('done', len(rows), 'logos')
