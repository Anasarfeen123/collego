"""Builds public/data/colleges.json: where each college is, its photo, and what we know about it.

    python3 tools/build_colleges.py

Reads data/college-pages.csv (which article is about which college) and data/colleges.csv (from tools/fetch_colleges.py).
"""
import csv, json, pathlib, re
ROOT = pathlib.Path(__file__).parent.parent
load = lambda n: json.loads((ROOT / f'public/data/{n}.json').read_text())
names = {'jee': [i[0] for i in load('josaa')['institutes']], 'neet': load('neet')['colleges'], 'kcet': [c[0] for c in load('kcet')['colleges']], 'vit': ['Vellore', 'Chennai', 'Bhopal', 'Amaravati']}
facts = {r['article']: r for r in csv.DictReader(open(ROOT / 'data/colleges.csv'))}
# KCET is all in Karnataka, so its colleges are grouped by city instead.
CITIES = {'Bengaluru': 'bengaluru|bangalore|bidadi|yelahank|anekal|nelamangala|devanahalli|doddaballap', 'Mysuru': 'mysore|mysuru', 'Mangaluru and Udupi': 'mangalore|mangaluru|udupi|manipal|moodabidre|moodbidri|karkala|nitte|puttur|sullia|bantakal|kundapur|ujire|bantwal|d\\.k|adyar',
          'Belagavi': 'belgaum|belagavi|nipani|chikodi|gokak|angol', 'Hubballi and Dharwad': 'hubli|hubballi|dharwad', 'Tumakuru': 'tumkur|tumakuru|tiptur', 'Kalaburagi and Bidar': 'gulbarga|kalaburagi|bidar|bhalki|basavakalyan',
          'Davangere and Chitradurga': 'davang|davan|chitradurga|harihar', 'Shivamogga and Chikkamagaluru': 'shimoga|shivamogga|sagar\\b|chi[ck]+a?magal|bhadravathi', 'Hassan': 'hassan|shravanabelagola|arsikere', 'Mandya and Ramanagara': 'mandya|ramanagar|maddur|srirangapatna|kanakapura|channapatna|b\\.?g\\.? ?nagar',
          'Vijayapura and Bagalkote': 'bijapur|vijayapura|bagalkot|mudhol|jamkhandi', 'Ballari and Raichur': 'bellary|ballari|raichur|hospet|hosapete|koppal|gangavathi', 'Kolar and Chikkaballapur': 'kolar|k\\.?g\\.?f|chi[ck]+a?bal|chintamani|mulbagal'}
def city(name): return next((c for c, p in CITIES.items() if re.search(p, name.split(',', 1)[-1] if ',' in name else name, re.I)), None) or next((c for c, p in CITIES.items() if re.search(p, name, re.I)), 'Rest of Karnataka')
skip = set((ROOT / 'data/photo-skip.txt').read_text().split())  # free and about the right college, but no help in seeing what it looks like
out = {k: {} for k in names}
for r in csv.DictReader(open(ROOT / 'data/college-pages.csv')):
    if r['college'] not in names[r['exam']]: continue
    f = facts.get(r['article'], {}); ranks = f.get('nirf_medical') or f.get('nirf_dental') if r['exam'] == 'neet' else f.get('nirf_engineering')
    if r['exam'] == 'neet' and re.search(r'dent', r['college'], re.I): ranks = f.get('nirf_dental')
    c = {'place': r['state'], 'article': f.get('title'), 'founded': int(f['founded']) if f.get('founded') else None, 'site': f.get('website'), 'at': [float(f['lat']), float(f['lon'])] if f.get('lat') else None}
    if ranks: year, rank = ranks.split('/'); c.update(nirf=int(rank), year=int(year))
    if f.get('photo') and f['photo'] not in skip: c.update(photo=f['photo'], by=f['photo_by'], license=f['photo_license'], page=f['photo_page'])
    out[r['exam']][r['college']] = {k: v for k, v in c.items() if v}
for n in names['kcet']: out['kcet'].setdefault(n, {})['place'] = city(n)
for exam, v in out.items():
    print(exam, len(names[exam]), 'colleges,', sum('photo' in c for c in v.values()), 'photos,', sum('nirf' in c for c in v.values()), 'NIRF ranks,', sum('place' in c for c in v.values()), 'places')
used = {c['photo'] for v in out.values() for c in v.values() if 'photo' in c}
for f in (ROOT / 'public/photos').glob('*.webp'):
    if f.stem not in used: print('not used:', f.name)
(ROOT / 'public/data/colleges.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
