"""Builds public/data/colleges.json: where each college is, its photo, and what we know about it.

    python3 tools/build_colleges.py

Reads data/college-pages.csv (which article is about which college), data/colleges.csv (from tools/fetch_colleges.py), and
data/josaa-fees.csv (yearly fees, read from each college's profile on josaa.admissions.nic.in),
data/college-photos.csv and data/college-intros.csv (from tools/fetch_extras.py), and data/college-logos.csv (from tools/fetch_logos.py). Introductions go to public/data/notes.json.
"""
import csv, json, pathlib, re
import packed
ROOT = pathlib.Path(__file__).parent.parent
load = lambda n: packed.load(n) if n in ('kcet', 'mht') else json.loads((ROOT / f'public/data/{n}.json').read_text())
names = {'jee': [i[0] for i in load('josaa')['institutes']], 'neet': load('neet')['colleges'], 'kcet': [c[0] for c in load('kcet')['colleges']], 'comedk': [c[0] for c in load('comedk')['colleges']], 'mht': [c[0] for c in load('mht')['colleges']], **{e: [c[0] for c in load(e)['colleges']] for e in ('tnea', 'keam', 'wbjee')}, 'vit': ['Vellore', 'Chennai', 'Bhopal', 'Amaravati']}
facts = {r['article']: r for r in csv.DictReader(open(ROOT / 'data/colleges.csv'))}
# KCET and COMEDK are all in Karnataka, so their colleges are grouped by city instead. MHT CET's are grouped by region, and TNEA's by district.
CITIES = {'Bengaluru': 'bengaluru|bangalore|bidadi|yelahank|anekal|nelamangala|devanahalli|doddaballap', 'Mysuru': 'mysore|mysuru', 'Mangaluru and Udupi': 'mangalore|mangaluru|udupi|manipal|moodabidre|moodbidri|karkala|nitte|puttur|sullia|bantakal|kundapur|ujire|bantwal|d\\.k|adyar',
          'Belagavi': 'belgaum|belagavi|nipani|chikodi|gokak|angol', 'Hubballi and Dharwad': 'hubli|hubballi|dharwad', 'Tumakuru': 'tumkur|tumakuru|tiptur', 'Kalaburagi and Bidar': 'gulbarga|kalaburagi|bidar|bhalki|basavakalyan',
          'Davangere and Chitradurga': 'davang|davan|chitradurga|harihar', 'Shivamogga and Chikkamagaluru': 'shimoga|shivamogga|sagar\\b|chi[ck]+a?magal|bhadravathi', 'Hassan': 'hassan|shravanabelagola|arsikere', 'Mandya and Ramanagara': 'mandya|ramanagar|maddur|srirangapatna|kanakapura|channapatna|b\\.?g\\.? ?nagar',
          'Vijayapura and Bagalkote': 'bijapur|vijayapura|bagalkot|mudhol|jamkhandi', 'Ballari and Raichur': 'bellary|ballari|raichur|hospet|hosapete|koppal|gangavathi', 'Kolar and Chikkaballapur': 'kolar|k\\.?g\\.?f|chi[ck]+a?bal|chintamani|mulbagal'}
def city(name): return next((c for c, p in CITIES.items() if re.search(p, name.split(',', 1)[-1] if ',' in name else name, re.I)), None) or next((c for c, p in CITIES.items() if re.search(p, name, re.I)), 'Rest of Karnataka')
logos = {r['title']: r['logo'] for r in csv.DictReader(open(ROOT / 'data/college-logos.csv')) if r['logo'] not in (ROOT / 'data/logo-skip.txt').read_text().split()}
extra = {}  # more photos of the same colleges, picked by hand in data/photo-picks.csv
for r in csv.DictReader(open(ROOT / 'data/college-photos.csv')): extra.setdefault(r['title'], []).append({'photo': r['photo'], 'by': r['photo_by'], 'license': r['photo_license'], 'page': r['photo_page']})
intros = {r['title']: r for r in csv.DictReader(open(ROOT / 'data/college-intros.csv'))}
def tidy(text):
    """Drops footnote marks, pronunciations and other languages from an introduction."""
    text = re.sub(r'\[\d+\]', '', text or ''); text = re.sub(r'\s*\((?=[^()]*(?:pronunciation|French:|[^\x00-\u024f\u2010-\u2027]))[^()]*\)', '', text)
    text = re.sub(r'\(\s*[,;]\s*', '(', text); text = re.sub(r'\s+([,.;)])', r'\1', re.sub(r'\s+', ' ', text)).strip()
    return text if not text or text[-1] in '.!)' else text + '.'
skip = set((ROOT / 'data/photo-skip.txt').read_text().split())  # free and about the right college, but no help in seeing what it looks like
out, notes = {k: {} for k in names}, {}
for r in csv.DictReader(open(ROOT / 'data/college-pages.csv')):
    if r['college'] not in names[r['exam']]: continue
    f = facts.get(r['article'], {})
    c = {'place': r['state'], 'article': f.get('title'), 'founded': int(f['founded']) if f.get('founded') else None, 'site': f.get('website'), 'at': [float(f['lat']), float(f['lon'])] if f.get('lat') else None}
    shots = [{'photo': f['photo'], 'by': f['photo_by'], 'license': f['photo_license'], 'page': f['photo_page']}] if f.get('photo') and f['photo'] not in skip else []
    shots += [p for p in extra.get(f.get('title'), []) if p['photo'] not in skip]
    if shots: c.update(shots[0])
    if f.get('title') in logos: c['logo'] = logos[f['title']]
    # Only a college's own page needs these, so they're in a file of their own.
    about = {'text': tidy(intros.get(f.get('title'), {}).get('text')), 'acres': int(intros.get(f.get('title'), {}).get('acres') or 0), 'photos': shots[1:]}
    if any(about.values()): notes[f['title']] = {k: v for k, v in about.items() if v}
    out[r['exam']][r['college']] = {k: v for k, v in c.items() if v}
for exam in ('kcet', 'comedk'):
    for n in names[exam]: out[exam].setdefault(n, {})['place'] = city(n)
# The same college, under the two names KEA and COMEDK give it.
twins = {r['comedk']: r['kcet'] for r in csv.DictReader(open(ROOT / 'data/comedk-kcet.csv'))}
for n, _, code in load('comedk')['colleges']:
    if code in twins:
        out['comedk'][n]['kcet'] = twins[code]
        kea = out['kcet'].setdefault(twins[code], {}); mine = out['comedk'][n]
        if kea.get('place') == 'Rest of Karnataka': kea['place'] = mine['place']
        for k, v in kea.items(): mine.setdefault(k, v)
        if mine['place'] == 'Rest of Karnataka': mine['place'] = kea['place']
for c in load('tnea')['colleges']: out['tnea'].setdefault(c[0], {})['place'] = c[3] or 'Rest of Tamil Nadu'
for e, state in (('keam', 'Kerala'), ('wbjee', 'West Bengal')):
    for c in load(e)['colleges']: out[e].setdefault(c[0], {})['place'] = c[3] or f'Rest of {state}'
for c in load('mht')['colleges']: out['mht'].setdefault(c[0], {})['place'] = c[4]
# What a year costs at the IIITs and other colleges JoSAA fills, from the profile each one gave JoSAA. `source` is its code there.
for r in csv.DictReader(open(ROOT / 'data/josaa-fees.csv')):
    assert r['college'] in names['jee'], r['college']
    out['jee'].setdefault(r['college'], {}).update(fee=[int(r['fee']), int(r['low'] or 0), int(r['year']), int(r['what'] == 'tuition'), int(r['source'])])
# Ranks come only from NIRF's own 2025 lists (tools/read_nirf.py), so no two years are mixed.
new = {r['code']: r for r in csv.DictReader(open(ROOT / 'data/nirf-2025.csv'))}
for r in csv.DictReader(open(ROOT / 'data/nirf-colleges.csv')): out[r['exam']][r['college']].update(nirf=int(new[r['code']]['rank']), year=int(new[r['code']]['year']), paper=r['code'], **({'dental': 1} if new[r['code']]['list'] == 'dental' else {}))
for exam, v in out.items():
    print(exam, len(names[exam]), 'colleges,', sum('photo' in c for c in v.values()), 'photos,', sum('logo' in c and 'photo' not in c for c in v.values()), 'with only a logo,', sum('nirf' in c for c in v.values()), 'NIRF ranks,', sum('place' in c for c in v.values()), 'places')
used = {c['photo'] for v in out.values() for c in v.values() if 'photo' in c} | {p['photo'] for n in notes.values() for p in n.get('photos', [])}
print(len(used), 'photos in all,', len(notes), 'introductions')
shown = {c['logo'] for v in out.values() for c in v.values() if 'logo' in c}
for f in (ROOT / 'public/logos').glob('*.webp'):
    if f.stem not in shown: print('logo not used:', f.name)
for f in (ROOT / 'public/photos').glob('*.webp'):
    if f.stem not in used: print('not used:', f.name)
(ROOT / 'public/data/colleges.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
(ROOT / 'public/data/notes.json').write_text(json.dumps(notes, ensure_ascii=False, separators=(',', ':')))
