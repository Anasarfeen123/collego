"""Builds public/data/tnea.json from Tamil Nadu's own allotment lists.

    python3 tools/build_tnea.py

data/tnea-*.csv come from the public PDFs through tools/read_tnea.py. 2026 has all three rounds. 2025 has rounds 1 and 3.
"""
import collections, csv, json, pathlib, re
from build_kcet import field
from states import spread, stayed, BANDS
ROOT = pathlib.Path(__file__).parent.parent; SEATS = ['OC', 'BC', 'BCM', 'MBC', 'SC', 'SCA', 'ST']
read = lambda n: csv.DictReader(open(ROOT / f'data/tnea-{n}.csv'))
rounds = {y: collections.defaultdict(dict) for y in (2025, 2026)}
for y in rounds:
    for r in read(y): rounds[y][r['college'], r['branch'], r['seat']][int(r['round'])] = int(r['rank'])
# The government lists run the name and address together, so these are cut by hand.
NAMES = {'1': 'College of Engineering Guindy (CEG), Anna University, Chennai', '2': 'Alagappa College of Technology (ACT), Anna University, Chennai', '3': 'School of Architecture and Planning, Anna University, Chennai', '4': 'Madras Institute of Technology (MIT), Anna University, Chennai',
         '5': 'Annamalai University, Cuddalore', '1013': 'University College of Engineering, Villupuram', '1014': 'University College of Engineering, Tindivanam', '1015': 'University College of Engineering, Arni', '1026': 'University College of Engineering, Kancheepuram', '1243': 'St. Lourdes Engineering College, Kancheepuram',
         '1321': 'Central Institute of Petrochemicals Engineering and Technology (CIPET), Chennai', '1333': 'Shikshaa Institute of Advanced Technologies, Chengalpattu', '1399': 'Chennai Institute of Technology, Chennai', '1516': 'Thanthai Periyar Government Institute of Technology, Vellore',
         '2005': 'Government College of Technology, Coimbatore', '2006': 'PSG College of Technology, Coimbatore', '2007': 'Coimbatore Institute of Technology, Coimbatore', '2025': 'Anna University Regional Campus, Coimbatore', '2323': 'Dhanalakshmi Srinivasan College of Engineering and Technology, Tiruppur',
         '2343': 'Indian Institute of Handloom Technology, Salem', '2350': 'Jairupa College of Engineering, Tiruppur', '2369': 'Government College of Engineering, Dharmapuri', '2603': 'Government College of Engineering, Bargur, Krishnagiri', '2615': 'Government College of Engineering, Salem', '2709': 'Government College of Engineering, Erode',
         '3011': 'University College of Engineering (BIT Campus), Tiruchirappalli', '3016': 'University College of Engineering, Ariyalur', '3018': 'University College of Engineering, Thirukkuvalai, Nagapattinam', '3019': 'University College of Engineering, Panruti, Cuddalore', '3021': 'University College of Engineering, Pattukkottai, Thanjavur',
         '3464': 'Government College of Engineering, Thanjavur', '3465': 'Government College of Engineering, Srirangam, Tiruchirappalli', '3795': 'SRM TRP Engineering College, Tiruchirappalli', '4020': 'Anna University Regional Campus, Tirunelveli', '4023': 'University College of Engineering, Nagercoil, Kanniyakumari',
         '4024': 'University V.O.C. College of Engineering, Thoothukudi', '4911': 'Sree Krishna College of Engineering and Technology, Nagercoil, Kanniyakumari', '4964': 'PSN College of Engineering and Technology, Tirunelveli', '4974': 'Government College of Engineering, Tirunelveli', '5008': 'Thiagarajar College of Engineering, Madurai',
         '5009': 'Government College of Engineering, Bodinayakkanur, Theni', '5010': 'Anna University Regional Campus, Madurai', '5012': 'Central Electrochemical Research Institute (CECRI), Karaikudi, Sivaganga', '5017': 'University College of Engineering, Ramanathapuram', '5022': 'University College of Engineering, Dindigul',
         '5533': 'Karaikudi Institute of Technology, Sivaganga', '5901': 'Alagappa Chettiar Government College of Engineering and Technology, Karaikudi, Sivaganga'}
GOVT = {'1', '2', '3', '4', '5', '1013', '1014', '1015', '1026', '1321', '1516', '2005', '2025', '2343', '2369', '2603', '2615', '2709', '3011', '3016', '3018', '3019', '3021', '3464', '3465', '4020', '4023', '4024', '4974', '5009', '5010', '5012', '5017', '5022', '5901'}
AIDED = {'2006', '2007', '5008'}
DISTRICTS = {'Coimbatore': 'coimbatore', 'Tiruppur': 'tirup+ur', 'Erode': 'erode|perundurai', 'Salem': 'salem', 'Namakkal': 'nama[k]+al|komarapalayam|tiruchengode', 'Karur': r'karur\b', 'Krishnagiri': 'krishnagiri|hosur', 'Dharmapuri': 'dharmapuri', 'The Nilgiris': 'nilgiris', 'Madurai': 'madurai', 'Dindigul': 'dindigul', 'Theni': r'theni\b', 'Sivaganga': 'sivagang|kalayarkoil|karaikudi', 'Virudhunagar': 'virudhunagar', 'Ramanathapuram': 'ramanathapuram|paramakudi',
             'Tirunelveli and Tenkasi': 'tirunelve|tenkasi', 'Thoothukudi': 'thoothukudi|tuticorin', 'Kanniyakumari': 'kan+i?yakumar|nagercoil|marthandam', 'Tiruchirappalli': 'tiruchirap+al+i|trichy', 'Perambalur and Ariyalur': 'perambalur|ariyalur', 'Pudukkottai': 'pudukk?ott?ai', 'Thanjavur': 'thanjavur|kumbakonam', 'Nagapattinam, Mayiladuthurai and Tiruvarur': 'nagap+at+inam|mayiladu|thiruvarur|tiruvarur',
             'Cuddalore': 'cuddalore|panruti', 'Villupuram and Kallakurichi': 'vil+upuram|kallakurichi|tindivanam', 'Tiruvannamalai': 'th?iruvannamalai|\\barni\\b', 'Vellore, Ranipet and Tirupathur': 'vellore|ranipet|walaja|arak+onam|tirupattur|thirupathur', 'Chennai and nearby': 'chennai|th?iru?vallur|tiruvallur|kanch|chengalpat|kancheepuram|sriperum'}
def district(address):
    """The last district named, because the road or the nearest city often comes first."""
    at = [(m.start(), d) for d, p in DISTRICTS.items() for m in re.finditer(p, address, re.I)]
    return max(at)[1] if at else ''
TOWNS = {'chennai': 'Chennai', 'kanch': 'Kanchipuram', 'kancheepuram': 'Kanchipuram', 'chengalpat': 'Chengalpattu', 'sriperum': 'Sriperumbudur', 'panruti': 'Panruti', 'arakonam': 'Arakkonam', 'arakkonam': 'Arakkonam', 'walaja': 'Walajapet', 'mayiladu': 'Mayiladuthurai', 'tirunelve': 'Tirunelveli', 'kallakurichi': 'Kallakurichi', 'tindivanam': 'Tindivanam', 'ranipet': 'Ranipet', 'vellore': 'Vellore', 'tenkasi': 'Tenkasi', 'ariyalur': 'Ariyalur', 'perambalur': 'Perambalur', 'kumbakonam': 'Kumbakonam', 'cuddalore': 'Cuddalore'}
def town(address):
    """One place to put after the name."""
    at = [(m.start(), d, m[0].lower()) for d, p in DISTRICTS.items() for m in re.finditer(p, address, re.I)]
    if not at: return ''
    _, d, said = max(at)
    if said in TOWNS: return TOWNS[said]
    return {'th': 'Thiruvallur', 'ti': 'Thiruvallur'}.get(said[:2], 'Chennai') if d == 'Chennai and nearby' else 'Nagapattinam' if said.startswith('nagap') else 'Tiruvarur' if 'varur' in said else 'Villupuram' if 'puram' in said and 'vil' in said else 'Tirupathur' if 'path' in said or 'patt' in said else d
SMALL = {'Of', 'And', 'For', 'The'}
def tidy(code, text):
    if code in NAMES: return NAMES[code]
    name = re.sub(r'\s*\(\s*(Autonomous|Formerly)[^)]*\)?', '', text.split(',')[0], flags=re.I); name = re.sub(r'\s+', ' ', name).strip(' -')
    if name.isupper(): name = ' '.join(w if '.' in w and len(w) < 7 else w.capitalize() for w in name.split())
    name = name.replace('RAMCO', 'Ramco'); name = ' '.join(w.lower() if i and w in SMALL else w for i, w in enumerate(name.split())); name = re.sub(r'\.(?=[A-Z][a-z]{3})', '. ', name)
    d = town(text); return name if not d or d.lower() in name.lower() else f'{name}, {d}'
UP = {'Ai': 'AI', 'Vlsi': 'VLSI', 'Ar/Vr': 'AR/VR', '(Ai': '(AI', '(Vlsi': '(VLSI', '(Ar/Vr': '(AR/VR', 'M.Tech.': 'MTech', 'B.Plan': 'Planning (BPlan)'}
def course(t):
    own = '(SS)' in t; t = t.replace('(SS)', '').replace('BUSSINESS', 'BUSINESS').replace('STRUCTUTURAL', 'STRUCTURAL').replace('ENGINEEIRNG', 'ENGINEERING').replace('BIO TECH', 'BIOTECH').replace('BIO MEDICAL', 'BIOMEDICAL').replace('BIO CHEM', 'BIOCHEM').replace('PETRO CHEMICAL', 'PETROCHEMICAL').replace('ELECTRO CHEMICAL', 'ELECTROCHEMICAL').replace('BUSINESS SYSTEM ', 'BUSINESS SYSTEMS ').replace('PACKING', 'PACKAGING').replace('&', 'and')
    t = re.sub(r'(?<=\S)\(', ' (', re.sub(r'\s+', ' ', t)).strip(); t = re.sub(r'BUSINESS SYSTEM$', 'BUSINESS SYSTEMS', t)
    t = ' '.join(UP.get(w, w) for w in (w[0] + w[1].upper() + w[2:].lower() if w[0] == '(' and len(w) > 1 else w.capitalize() for w in t.split())); t = re.sub(r'(?<=\s)(And|Of|Including)\b', lambda m: m[1].lower(), t).replace('Ar/vr', 'AR/VR')
    return t + (', self-supporting' if own else '')
size = lambda r: 0 if r < 8000 else 1 if r < 40000 else 2
kind = lambda seat, r: ('open' if seat[2] == 'OC' else 'res') + str(size(r))
def pairs():
    """How far a seat moved from 2025 to 2026. Round 1 against round 1 for the hardest seats, and the last rank of the year for those still filling in round 3."""
    for seat, old in rounds[2025].items():
        new = rounds[2026].get(seat, {})
        if old.get(1, 1e9) < 26000 and 1 in new: yield seat, old[1], new[1]
        if 3 in old and new: yield seat, old[3], max(new.values())
def learn(rows):
    out = collections.defaultdict(list)
    for seat, a, b in rows: out[kind(seat, a)].append(b / a)
    # Most seats closed later in 2026 than in 2025. One year can't show that will happen again, so only the ups and downs around it are kept.
    return {k: spread([x / max(1, sorted(v)[len(v) // 2]) for x in v]) for k, v in sorted(out.items()) if len(v) >= 30}
if __name__ == '__main__':
    every = list(pairs()); half = lambda s, n: int(s[0]) % 2 == n; got = collections.defaultdict(list)
    for n in (0, 1):  # learn from half the colleges, then try it on the other half
        m = learn(x for x in every if half(x[0], n))
        for seat, a, b in every:
            if half(seat, n) or kind(seat, a) not in m: continue
            for k in range(-30, 31):
                p = stayed(m[kind(seat, a)], 1.055 ** k); band = next((x for x, f in BANDS if p >= f), None)
                if band: got[band].append(b >= a * 1.055 ** k)
    print('On colleges it hadn\'t seen:', {b: f'{sum(v) / len(v):.0%} of {len(v):,}' for b, v in got.items()})
    info = {}
    for r in read('courses'):
        if (r['college'], r['branch']) not in info or info[r['college'], r['branch']][0].isupper(): info[r['college'], r['branch']] = (r['name'], r['course'])
    keep = sorted({s[:2] for s in rounds[2026]}); text = {}
    for c, b in keep: text[c] = min((text.get(c, info[c, b][0]), info[c, b][0]), key=lambda t: t.isupper())
    names = {c: tidy(c, t) for c, t in text.items()}; twice = {n for n, k in collections.Counter(names.values()).items() if k > 1}; names = {c: f'{n} ({c})' if n in twice else n for c, n in names.items()}
    codes = sorted(names, key=lambda c: names[c].lower()); label = {k: course(info[k][1]) for k in keep}
    again = collections.Counter((c, label[c, b]) for c, b in keep); label = {(c, b): f'{n} ({b})' if again[c, n] > 1 else n for (c, b), n in label.items()}
    courses = sorted(set(label.values())); rows = []
    for c, b in sorted(keep, key=lambda k: (codes.index(k[0]), label[k])):
        cells = [[i, max(now.values()), rounds[2025].get((c, b, s), {}).get(3, 0)] for i, s in enumerate(SEATS) if (now := rounds[2026].get((c, b, s)))]
        rows.append([codes.index(c), courses.index(label[c, b]), cells])
    sort = lambda c: 'nit' if c in GOVT else 'other' if c in AIDED else 'iiit'
    data = {'categories': SEATS, 'colleges': [[names[c], sort(c), c, district(names[c]) or district(text[c])] for c in codes], 'courses': [[c, field(c)] for c in courses], 'moves': learn(every), 'rows': rows}
    (ROOT / 'public/data/tnea.json').write_text(json.dumps(data, separators=(',', ':'), ensure_ascii=False))
    print(len(codes), 'colleges,', len(rows), 'courses,', sum(len(r[2]) for r in rows), 'seats,', sum(1 for r in rows for c in r[2] if c[2]), 'with 2025; moves', {k: (v[5], v[25], v[45]) for k, v in data['moves'].items()})
    print('no district:', [c for c in data['colleges'] if not c[3]]); print('odd names:', [n for n in names.values() if len(n) > 85 or re.search(r'\d|[A-Z]{5}', n)][:20])
