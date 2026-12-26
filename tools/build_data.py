"""Turns the official JoSAA cutoffs and the VIT student reports into the two files the site loads.

    python3 tools/build_data.py
"""
import collections, csv, gzip, json, pathlib, re

ROOT = pathlib.Path(__file__).parent.parent
THIS, LAST, BEFORE, FIRST = '2026-last', '2025-last', '2024-last', '2026-1'

def rank(text):
    # Ranks ending in P come from the preparatory course list, so they can't be compared with ordinary ranks.
    # CSAB's site writes ranks over 10 lakh like 1.22154e+006, which is right to the nearest 10.
    m = re.fullmatch(r'(\d+)(\.0*)?|\d\.\d+e\+\d+', text.strip())
    return round(float(m.group())) if m else None

def load(name):
    with gzip.open(ROOT / f'data/josaa-{name}.csv.gz', 'rt') as f:
        rows = csv.DictReader(f)
        return {(r['Institute'], r['Academic Program Name'], r['Quota'], r['Seat Type'], r['Gender']): rank(r['Closing Rank']) for r in rows}

years = {n: {k: v for k, v in load(n).items() if v} for n in (THIS, LAST, BEFORE, FIRST)}

NAMES = {
    'Malaviya National Institute of Technology Jaipur': 'MNIT Jaipur', 'Maulana Azad National Institute of Technology Bhopal': 'MANIT Bhopal',
    'Motilal Nehru National Institute of Technology Allahabad': 'MNNIT Allahabad', 'Dr. B R Ambedkar National Institute of Technology, Jalandhar': 'NIT Jalandhar',
    'Sardar Vallabhbhai National Institute of Technology, Surat': 'SVNIT Surat', 'Visvesvaraya National Institute of Technology, Nagpur': 'VNIT Nagpur',
    'National Institute of Technology Karnataka, Surathkal': 'NIT Karnataka, Surathkal', 'National Institute of Technology, Tiruchirappalli': 'NIT Tiruchirappalli (Trichy)',
    'Indian Institute of Engineering Science and Technology, Shibpur': 'IIEST Shibpur', 'Indian Institute of Science, Bangalore': 'IISc Bangalore',
    'Atal Bihari Vajpayee Indian Institute of Information Technology & Management Gwalior': 'IIIT Gwalior',
    'Pt. Dwarka Prasad Mishra Indian Institute of Information Technology, Design & Manufacture Jabalpur': 'IIIT Jabalpur',
    'Indian Institute of Information Technology Design & Manufacturing Kurnool, Andhra Pradesh': 'IIIT Kurnool',
    'Indian Institute of Information Technology, Design & Manufacturing, Kancheepuram': 'IIIT Kancheepuram',
    'Indian Institute of Information Technology, Vadodara International Campus Diu (IIITVICD)': 'IIIT Vadodara, Diu campus',
    'INDIAN INSTITUTE OF INFORMATION TECHNOLOGY SENAPATI MANIPUR': 'IIIT Manipur', 'Indian Institute of Information Technology(IIIT), Vadodara, Gujrat': 'IIIT Vadodara',
    'Indian Institute of Information Technology(IIIT) Kilohrad, Sonepat, Haryana': 'IIIT Sonepat', 'Punjab Engineering College, Chandigarh': 'PEC Chandigarh',
    'Institute of Chemical Technology, Mumbai: Indian Oil Odisha Campus, Bhubaneswar': 'ICT Mumbai, Odisha campus',
    'Central institute of Technology Kokrajar, Assam': 'CIT Kokrajhar',
    'J.K. Institute of Applied Physics & Technology, Department of Electronics & Communication, University of Allahabad- Allahabad': 'JK Institute, University of Allahabad',
    'North Eastern Regional Institute of Science and Technology, Nirjuli-791109 (Itanagar),Arunachal Pradesh': 'NERIST, Arunachal Pradesh',
    'Institute of Engineering and Technology, Dr. H. S. Gour University. Sagar (A Central University)': 'Dr. H. S. Gour University, Sagar',
    'Chhattisgarh Swami Vivekanada Technical University, Bhilai (CSVTU Bhilai)': 'CSVTU Bhilai',
}
def short(n):
    if n in NAMES: return NAMES[n]
    s = re.sub(r'\s+', ' ', n)
    s = re.sub(r'^National Institute of Electronics and Information Technology,?', 'NIELIT', s)
    s = re.sub(r'^National Institute of Food Technology Entrepreneurship and Management,?', 'NIFTEM', s)
    s = re.sub(r'^Indian institute of information technology,?\s*(\(IIIT\))?,?\s*', 'IIIT ', s, flags=re.I)
    s = re.sub(r'^International Institute of Information Technology,?', 'International IIIT', s)
    s = re.sub(r'^Indian Institute of Technology', 'IIT', s)
    s = re.sub(r'^National Institute of Technology,?', 'NIT', s)
    if s.startswith('IIIT '): s = s.split(',')[0]
    return re.sub(r'\s+', ' ', s).strip()

def kind(n):
    if n.startswith('Indian Institute of Technology') or n.startswith('Indian Institute of Science,'): return 'iit'
    if re.search(r'National Institute of Technology|Engineering Science and Technology, Shibpur', n): return 'nit'
    if re.search(r'Indian Institute of Information Technology', n, re.I): return 'iiit'
    return 'other'

# Who counts as home state, from sections 11 and 12 of JoSAA's 2026 business rules.
NORTH_EAST = ['Arunachal Pradesh', 'Assam', 'Nagaland', 'Manipur', 'Meghalaya', 'Mizoram', 'Sikkim', 'Tripura']
HOME = {
    'Assam University': ['Assam'], 'Deoghar': ['Jharkhand'], 'Patna': ['Bihar'], 'Jalandhar': ['Punjab'], 'Ghani Khan': NORTH_EAST, 'Shibpur': ['West Bengal'],
    'Odisha Campus': ['Odisha'], 'Islamic University': ['Jammu and Kashmir'], 'Jaipur': ['Rajasthan'], 'Azad National': ['Madhya Pradesh'], 'Motilal': ['Uttar Pradesh'],
    'Agartala': ['Tripura'], 'Technology Arunachal': ['Arunachal Pradesh'], 'Calicut': ['Kerala'], 'Technology Delhi': ['Delhi', 'Chandigarh'], 'Durgapur': ['West Bengal'],
    'Technology Goa': ['Daman and Diu', 'Dadra and Nagar Haveli', 'Lakshadweep'], 'Hamirpur': ['Himachal Pradesh'], 'Surathkal': ['Karnataka'], 'Meghalaya': ['Meghalaya'],
    'Technology Nagaland': ['Nagaland'], 'Technology Puducherry': ['Puducherry', 'Andaman and Nicobar Islands'], 'Raipur': ['Chhattisgarh'], 'Sikkim': ['Sikkim'],
    'Technology, Andhra': ['Andhra Pradesh'], 'Jamshedpur': ['Jharkhand'], 'Kurukshetra': ['Haryana'], 'Technology, Manipur': ['Manipur'], 'Technology, Mizoram': ['Mizoram'],
    'Rourkela': ['Odisha'], 'Technology, Silchar': ['Assam'], 'Tiruchirappalli': ['Tamil Nadu'], 'Uttarakhand': ['Uttarakhand'], 'Warangal': ['Telangana'],
    'Puducherry Tech': ['Puducherry'], 'Punjab Engineering': ['Chandigarh'], 'Vallabhbhai': ['Gujarat'], 'Visvesvaraya': ['Maharashtra'],
}
FIXED = {'GO': ['Goa'], 'JK': ['Jammu and Kashmir'], 'LA': ['Ladakh']}

def course(p):
    name, length, degree = re.fullmatch(r'(.*) \((\d) Years, (.*)\)', p).groups()
    name = re.sub(r'\s+', ' ', name).replace('( ', '(').strip()
    if name.isupper(): name = name.title()
    degree = {'Bachelor of Technology': 'BTech', 'Bachelor of Science': 'BS', 'Bachelor and Master of Technology (Dual Degree)': 'BTech and MTech',
              'Integrated Master of Science': 'Integrated MSc', 'Bachelor of Science and Master of Science (Dual Degree)': 'BS and MS',
              'Integrated Bachelor of Science-Master of Science': 'BS and MS', 'Integrated Master of Technology': 'Integrated MTech'}.get(degree, degree)
    return name, f'{length}-year {degree}'

def field(n):
    n = n.lower()
    for key, pattern in [
        ('electrical', r'^(b\.tech \()?electrical'), ('computing', r'comput|information tech|artificial|data sci|cse|cyber|software|machine learning|data eng|data analytics|\bai\b|internet of things|\(it\)|intelligent systems'),
        ('electronics', r'electronic|vlsi|communication|microelec|semiconductor|instrumentation'), ('electrical', r'electric|power|energy'),
        ('mechanical', r'mechan|production|industrial and|manufactur|automobile|aero|space|robot|naval|ocean|railway|aviation|mechatron|industrial eng'),
        ('civil', r'civil|environment|mining|transport|infrastruct|geo|earth|petrol'), ('chemical', r'chemical|bio|food|pharma|material|metallurg|ceramic|polymer|textile|leather|pulp|plastic|agricult|medical'),
        ('science', r'physic|chemis|math|statist|econom|science')]:
        if re.search(pattern, n): return key
    return 'other'

QUOTAS, SEATS = ['AI', 'HS', 'OS', 'GO', 'JK', 'LA'], ['OPEN', 'EWS', 'OBC-NCL', 'SC', 'ST']
SEATS += [f'{s} (PwD)' for s in SEATS]

institutes, courses, rows, homeless = {}, {}, [], set()
for key in sorted(years[THIS]):
    inst, prog, quota, seat, gender = key
    # Architecture and planning at NITs use separate exam papers, and IIT architecture needs an extra test.
    if re.search(r'Architecture|Planning', prog): continue
    home = sorted({s for k, v in HOME.items() if k in inst for s in v})
    if quota in ('HS', 'OS') and not home and 'Srinagar' not in inst: homeless.add(inst)
    i = institutes.setdefault(inst, [len(institutes), short(inst), kind(inst), home])[0]
    c = courses.setdefault(prog, [len(courses), *course(prog)])[0]
    rows.append([i, c, QUOTAS.index(quota), SEATS.index(seat), int(gender.startswith('Female')), years[THIS][key], years[LAST].get(key, 0), years[BEFORE].get(key, 0), years[FIRST].get(key, 0)])
assert not homeless, homeless

# How far closing ranks moved from one year to the next, for seats of a similar kind and size.
def size(closing): return 0 if closing < 100 else 1 if closing < 1000 else 2 if closing < 10000 else 3
moves = collections.defaultdict(list)
for old, new in ((BEFORE, LAST), (LAST, THIS)):
    for key, closing in years[old].items():
        if key in years[new]:
            ratio = years[new][key] / closing
            moves[f"{'open' if key[3] == 'OPEN' else 'reserved'}{size(closing)}"].append(ratio)
            moves[f'any{size(closing)}'].append(ratio)
STEPS = 50
def spread(v): v = sorted(v); return [round(v[round(i / STEPS * (len(v) - 1))], 3) for i in range(STEPS + 1)]
model = {k: spread(v if len(v) >= 100 else moves['any' + k[-1]]) for k, v in sorted(moves.items())}

out = {'quotas': QUOTAS, 'seats': SEATS, 'institutes': [v[1:] for v in institutes.values()], 'courses': [[*v[1:], field(v[1])] for v in courses.values()], 'fixed': FIXED, 'moves': model, 'rows': rows}
(ROOT / 'public/data/josaa.json').write_text(json.dumps(out, separators=(',', ':')))

# The rounds in between, in the same order as the rows above: opening rank, then how rounds 2, 3 and 4 closed. Only a college's details need these.
between = [load(f'2026-{r}') for r in (2, 3, 4)]
with gzip.open(ROOT / f'data/josaa-{THIS}.csv.gz', 'rt') as f:
    opening = {(r['Institute'], r['Academic Program Name'], r['Quota'], r['Seat Type'], r['Gender']): rank(r['Opening Rank']) for r in csv.DictReader(f)}
keys = [k for k in sorted(years[THIS]) if not re.search(r'Architecture|Planning', k[1])]
assert len(keys) == len(rows)
(ROOT / 'public/data/rounds.json').write_text(json.dumps([[opening[k] or 0, *(b.get(k) or 0 for b in between)] for k in keys], separators=(',', ':')))

# VIT: what students said they were given. "CSE CS" is Cyber Security, going by the notes in the original spreadsheet.
CAMPUS = {'AP': 'Amaravati'}
BRANCH = {'CSE AIML': 'CSE (AI and Machine Learning)', 'CSE DS': 'CSE (Data Science)', 'CSE CS': 'CSE (Cyber Security)', 'CSE AI/Robo': 'CSE (AI and Robotics)', 'CSE BioInfo': 'CSE (Bioinformatics)',
          'CSE Core': 'Computer Science (core)', 'IT': 'Information Technology', 'ECE': 'Electronics and Communication', 'ECM': 'Electronics and Computer', 'ECSE': 'Electronics and Computer Science',
          'EE ( VLSI )': 'Electronics (VLSI)', 'CSBS': 'CSE and Business Systems', 'CSE AI/DE': 'CSE (AI and Data Engineering)', 'EEE': 'Electrical and Electronics', 'EIE': 'Electronics and Instrumentation',
          'CSE CPS': 'CSE (Cyber Physical Systems)', 'CSE Cloud Computing': 'CSE (Cloud Computing)', 'Mechanical': 'Mechanical', 'Mechatronics': 'Mechatronics', 'CSE Spec ( Unspecified )': 'CSE (specialisation not given)'}
vit = collections.defaultdict(lambda: {y: [[] for _ in range(5)] for y in (2026, 2025)})
for r in csv.DictReader(open(ROOT / 'data/vit-reports.csv')):  # made by tools/read_vit_forms.py, which says why some are left out
    if not r['left_out']: vit[r['campus'], r['branch']][int(r['year'])][int(r['category']) - 1].append(int(r['rank']))
# How full each fee category was after each counselling phase, from the same spreadsheet: 0 not known, 1 full, 2 nearly full, 3 some left, 4 open.
FULL = ['', 'full', 'nearly full', 'some left', 'open']
PHASE = {'CSE (DS)': 'CSE DS', 'CSE (AI & ML)': 'CSE AIML', 'CSE (AI & DE)': 'CSE AI/DE', 'CSE (Cyber Security)': 'CSE CS', 'CSE & Business Systems': 'CSBS', 'CSE & Bio Informatics': 'CSE BioInfo', 'EE (VLSI)': 'EE ( VLSI )',
         'CSE (AI & Robotics)': 'CSE AI/Robo', 'CSE (Cyber Physical Systems)': 'CSE CPS', 'CSE Spec': 'CSE Spec ( Unspecified )'}
phases = collections.defaultdict(lambda: [[0] * 5 for _ in range(4)])
for r in csv.DictReader(open(ROOT / 'data/vit-2025-phases.csv')):
    phases[CAMPUS.get(r['campus'], r['campus']), BRANCH[PHASE.get(r['branch'], r['branch'])]][int(r['phase']) - 1] = [FULL.index(r[f'cat{n}']) for n in range(1, 6)]
for k in phases: vit[k]
# Bhopal's phase table has one line for every specialisation together, so each of them goes by that.
for k in list(vit):
    if k[0] == 'Bhopal' and k[1].startswith('CSE (') and k not in phases: phases[k] = phases['Bhopal', BRANCH['CSE Spec ( Unspecified )']]
(ROOT / 'public/data/vit.json').write_text(json.dumps([[*k, *([sorted(x) for x in years[y]] for y in (2026, 2025)), phases.get(k)] for k, years in sorted(vit.items())], separators=(',', ':')))
# What VIT offers for 2027, from vit.ac.in/programmes-offered-ug-admissions, read on 26 December 2026.
offered = collections.defaultdict(list)
for r in csv.DictReader(open(ROOT / 'data/vit-2027-programmes.csv')): offered[r['campus']].append(r['name'])
(ROOT / 'public/data/vit-now.json').write_text(json.dumps(offered, separators=(',', ':')))
print(len(rows), 'seat pools,', len(institutes), 'institutes,', len(courses), 'courses,', len(vit), 'VIT branches')
