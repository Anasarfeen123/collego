"""Turns KEA's engineering cutoffs into public/data/kcet.json.

    python3 tools/build_kcet.py

2025 and 2026 come from KEA's PDFs through tools/read_kea.py. 2021 to 2024 come from the r/kcet
community's database (MIT), and are used for past closing ranks and to learn how far they move.
"""
import collections, csv, gzip, json, pathlib, re

ROOT = pathlib.Path(__file__).parent.parent
letters = lambda s: re.sub('[^a-z]', '', s.lower())
# KEA used two-letter course codes until 2024 and full names from 2025. Only certain matches are listed (bulletin, pages 9-10).
CODES = dict(CE='civilengineering', ME='mechanicalengineering', IE='informationscienceandengineering', EE='electricalelectronicsengineering', EC='electronicsandcommunicationengg', CS='computerscienceandengineering',
    AI='artificialintelligenceandmachinelearning', CA='computerscienceandenggartificialintelligenceandmachinelearning', DS='computerscienceandengineeringdatascience', AD='artificialintelligenceanddatascience',
    IC='computerscienceandengginternetofthingscybersecurityincludingblockchaintech', CY='computerscienceandengineeringcybersecurity', CD='computerscienceanddesign', CB='computerscienceandbusinesssystems',
    AE='aeronauticalengineering', BT='biotechnology', CH='chemicalengineering', EI='electronicsandinstrumentationengineering', ET='electronicsandtelecommunicationengineering', RI='roboticsandartificialintelligence',
    ES='electronicscomputerengineering', CF='computerscienceandenggartificialintelligence', SE='aerospaceengineering', EV='electronicsengineeringvlsidesigntechnology', IM='industrialengineeringmanagement',
    EA='agricultureengineering', RA='roboticsandautomation', AU='automobileengineering', BM='biomedicalengineering', IP='industrialproductionengineering', MT='mechatronics', TX='textilestechnology', ST='silktechnology',
    MD='medicalelectronicsengineering', BW='btechincomputerscienceandengineering', BB='btechinelectronicscommunicationengineering', BJ='btechinelectricalelectronicsengineering', DB='btechinmechanicalengineering',
    BP='btechincivilengineering', BG='btechinartificialintelligenceanddatascience', BH='btechinartificialintelligenceandmachinelearning')
REUSED = {'E081'}  # a different college has had this code since 2025
# Design and planning don't go by the engineering rank alone, and one course is only for students with disabilities.
SKIP = re.compile(r'^(DESIGN|PLANNING|B\.? ?PLAN)$|(FASHION|INDUSTRIAL|INTERIOR|COMMUNICATION|ACCESSORY) DESIGN|DIFFERENTLY ABLED|ARCHITECTURE')
CATEGORIES = [f'{c}{s}' for c in ('GM', '1', '2A', '2B', '3A', '3B', 'S1', 'S2', 'S3', 'S4', 'ST') for s in 'GRK']
seats = collections.defaultdict(dict); first = {}; colleges = {}; courses = {}

def add(year, number, code, course, category, rank):
    category = 'GMG' if category == 'GM' else category
    seat = (code, course, category); seats[year][seat] = max(seats[year].get(seat, 0), round(float(rank)))
    if year == 2026 and number == 1: first[seat] = round(float(rank))
for x in csv.DictReader(gzip.open(ROOT / 'data/kcet-2021-2024.csv.gz', 'rt')):
    if x['code'] not in REUSED: add(int(x['year']), int(x['round']), x['code'], CODES.get(x['course'], x['course']), x['category'], x['rank'])
for year in (2025, 2026):
    for number in (1, 2, 3):
        for x in csv.DictReader(gzip.open(ROOT / f'data/kcet-{year}-{number}.csv.gz', 'rt')):
            name = re.sub(r'\s+', ' ', x['course']).strip()
            if SKIP.search(name.upper()): continue
            add(year, number, x['code'], letters(name), x['category'], x['rank'])
            if year == 2026:
                colleges[x['code']] = re.sub(r'\s+', ' ', x['college'])
                # Narrow columns break words, so keep the spelling with the fewest pieces.
                old = courses.get(letters(name)); courses[letters(name)] = min(filter(None, (old, name)), key=lambda n: n.count(' '))

def size(rank): return 0 if rank < 5000 else 1 if rank < 25000 else 2 if rank < 80000 else 3
STEPS = 50
def spread(v): v = sorted(v); return [round(v[round(i / STEPS * (len(v) - 1))], 3) for i in range(STEPS + 1)]
def moves(years):
    """How far closing ranks moved in a year, over every year given."""
    out = collections.defaultdict(list)
    for year in years:
        for seat, rank in seats[year].items():
            if seat in seats[year + 1]: out[('gm' if seat[2][:2] == 'GM' else 'res') + str(size(rank))].append(seats[year + 1][seat] / rank)
    return {k: spread(v) for k, v in sorted(out.items())}

SMALL = {'and', 'of', 'the', 'in', 'for'}
KEEP = set('AIML RV BMS BNM PES RNS SJB SJC JSS KLE KLS KLES BLDEA BLDEAS VTU CMR AMC ACS GM MS PDA SDM NMAM KVG MVJ RR HKBK KS JNN GSSS NIE AJ PA AGM ISBR BGS NPS AI IOT AR VR VLSI ML CPGS VIAT ATME VSM STJ SGBIT GMIT BTL NIT IIT SJM HKE HMS KCT TOCE REVA'.split())
def title(text):
    def one(m):
        w = m[0]
        if w.upper() in KEEP or len(w) == 1 and w.isupper(): return w.upper()
        return w.lower() if w.lower() in SMALL else w[0].upper() + w[1:].lower()
    text = re.sub(r"[A-Za-z][A-Za-z']*", one, text); return text[:1].upper() + text[1:]
# Names the rules below can't separate from the address, or that KEA misspells.
NAMES = dict(line.split(' ', 1) for line in """E001 University of Visvesvaraya College of Engineering, Bengaluru
E254 A J Institute of Engineering and Technology, Mangalore
E142 Adhichunchanagiri University (formerly BGS Institute of Technology)
E297 Aditya College of Engineering and Technology, Yelahanka, Bengaluru
E300 Akash Institute of Engineering and Technology, Bengaluru Rural
E220 Alliance University, Bengaluru
E302 Amity University, Bengaluru
E168 Amruta Institute of Engineering & Management Science, Ramanagar
E304 Anuvartik Mirji Bharatesh Institute of Technology, Belagavi
E085 APS College of Engineering, Somanahalli, Bengaluru
E098 Atria Institute of Technology, Hebbal, Bengaluru
E049 BVV Sangha's Basaveshwara Engineering College, Bagalkote
E031 BVV Sangha's Basaveshwara Engineering College, Bagalkote
E204 Bengaluru Technological Institute, Sarjapura Road, Bengaluru
E286 BGS College of Engineering & Technology, Bengaluru
E038 BLDEA's Dr. P.G. Hallakatti College of Engineering & Technology, Bijapur
E318 BMS University, Bengaluru
E149 Cambridge Institute of Technology, K.R. Puram, Bengaluru
E123 Canara Engineering College, Bantwal
E314 Cauvery College of Engineering, Mysore
E101 Channabasaveshwara Institute of Technology, Gubbi, Tumkur
E257 CMR University, Bengaluru
E308 Constituent College of VTU, Chintamani, Chikkaballapur
E309 Constituent College of VTU, Chintamani, Chikkaballapur
E212 Dayananda Sagar Academy of Technology & Management, Bengaluru
E015 Dr. T. Thimmaiah Institute of Technology
E255 GITAM University, Bengaluru
E288 Garden City University, Bengaluru
E299 Ghousia Institute of Technology for Women, Bengaluru
E303 GM University, Davanagere
E310 Government Engineering College, Arasikere, Hassan
E305 H N N College of Engineering, Bengaluru
E083 HKBK College of Engineering, Bengaluru
E313 Harsha Institute of Technology, Nelamangala, Bengaluru Rural
E196 Jain College of Engineering, Machche, Belgaum
E065 Jawaharlal Nehru New College of Engineering, Shimoga
E036 KLE Technological University, Belgaum Campus (formerly KLE Dr. M.S. Sheshagiri College)
E156 Government Engineering College, K R Pet, Mandya
E042 Khaja Bandanawaz University, Kalaburagi
E301 Kishkinda University, Ballari
E241 KLE Technological University, Hubballi
E320 Koshys Institute of Technology, Bengaluru
E326 Krupanidhi Institute of Technology, Bengaluru
E029 Maratha Mandal Engineering College, Belgaum
E312 New Ebenezer Institute of Technology, Bengaluru
E055 P A College of Engineering, Mangalore
E009 PES University, Ring Road Campus, Bengaluru
E141 PES University, Electronic City Campus, Bengaluru
E237 Presidency University, Bengaluru
E256 Rai Technological University, Doddaballapur
E319 Ramaiah University College of Engineering, Bengaluru
E311 Rathinam Institute of Technology, Bengaluru
E232 REVA University, Bengaluru
E316 RV University, Bengaluru
E285 RV University, Bengaluru
E202 Sampoorna Group of Institutions, Channapatana
E108 Sapthagiri NPS University, Bengaluru
E307 Seshadripuram Institute of Technology, Mysuru
E198 Sharanbasava University (for women), Kalaburagi
E128 Sharanbasava University, Kalaburagi
E328 Shri Swami Nagabhushan Gurukul College of Engineering and Technology, Vijayapura
E284 Sri Jayachamarajendra College of Engineering, Mysore (JSS Science & Technology University)
E021 Sri Jayachamarajendra College of Engineering, Mysore (JSS Science & Technology University)
E112 Sri Krishna Institute of Technology, Bengaluru
E081 Sri Siddhartha School of Engineering, Tumkur
E017 Sri Siddhartha Institute of Technology, Tumkur
E033 Sri Taralabalu Jagadguru Institute of Technology, Ranebennur
E144 Srinivas Institute of Technology, Mangalore (Srinivas University)
E193 Srinivas University, Mangalore
E306 The Chanakya University, Devanahalli
E066 University B.D.T College of Engineering, Davanagere
E061 University B.D.T College of Engineering, Davanagere
E207 VSM's Somashekhar R Kothiwale Institute of Technology, Nippani, Belgaum
E121 Vivekananda College of Engineering & Technology, Puttur
E087 Vivekananda Institute of Technology, Kengeri, Bengaluru
E287 Vidyashilp University, Bengaluru
E279 Visvesvaraya Technological University, Belagavi Campus
E278 Visvesvaraya Technological University, Muddenahalli Campus, Chikkaballapur
E289 Visvesvaraya Technological University, Kalaburagi Campus
E290 Visvesvaraya Technological University, Mysuru Campus""".splitlines())
def college(text):
    """KEA prints the address straight after the name, usually in capitals."""
    head = re.split(r'\s*\(\s*(?:AUTONOMOUS|A State Autonomous)[^)]*\)?', text, flags=re.I)
    if len(head) > 1 and len(head[0]) > 12: name = head[0]
    else:
        words = text.split(' '); cut = len(words)
        if sum(c.islower() for c in text) > 8:
            seen = False
            for i, w in enumerate(words):
                if re.search('[a-z]{3}', w): seen = True
                plain = re.sub('[^A-Za-z0-9]', '', w)
                if seen and i > 2 and not re.search('[a-z]', w) and (len(plain) > 2 or re.search(r'\d|#', w)) and not any(re.search('[a-z]{4}', z) for z in words[i:i + 3]): cut = i; break
        name = ' '.join(words[:cut])
    name = title(re.sub(r'\s+([,.])', r'\1', re.sub(r',(?=\S)', ', ', name)).strip(' ,.#'))
    for a, b in FIXES: name = re.sub(a, b, name)
    return name
FIXES = [(r'\bUnivesity', 'University'), (r'\bSoceity', 'Society'), (r'\bIntitute', 'Institute'), (r'\bBangalore\b|\bBengaluru\b|\bBangaluru\b', 'Bengaluru'), (r'\bGovt\b\.?', 'Government ')]
BROKEN = 'DATA CYBER DEVOPS SOFTWARE BLOCK ARTIFICIAL ARTIFICAL VLSI INSTRUMENTATION TELECOMMUNICATION PHARMACEUTICAL AIML'.split()
def course(text):
    for word in BROKEN: text = re.sub(r'\b' + ' ?'.join(word) + r'\b', word, text, flags=re.I)
    text = re.sub(r'^B\.? ?TE?C?H\.?\s*(\(HONS\))?\s*(IN)?\s*', lambda m: 'HONS ' if m[1] else '', text, flags=re.I)
    text = re.sub(r'\bENGG\b', 'ENGINEERING', text, flags=re.I); text = re.sub(r'\s*\(', ' (', text); text = re.sub(r'\s*&\s*', ' and ', text)
    for a, b in (('ARTIFICAL', 'ARTIFICIAL'), ('MATHAMATICS', 'MATHEMATICS'), ('VIRUTAL', 'VIRTUAL'), ('TECH\\)', 'TECHNOLOGY)'), ('MGMT', 'MANAGEMENT'), ('AERO SPACE', 'AEROSPACE'), ('BIO-', 'BIO'), ('INTELLIENCE', 'INTELLIGENCE'), ('SICENCE', 'SCIENCE'), ('BLOCK CHAIN', 'BLOCKCHAIN'), ('TEXTILES', 'TEXTILE')): text = re.sub(a, b, text, flags=re.I)
    return re.sub('Iot', 'IoT', title(text)).replace('IOT', 'IoT').replace('Hons ', 'Honours ').replace(' )', ')').replace('Bio Technology', 'Biotechnology').replace('Devops', 'DevOps').replace('(AIML)', '(AI and ML)')
FIELDS = [('Computer science and AI', r'comput|artificial|data|cyber|quantum|^honours comp'), ('Information science', r'information'), ('Electronics', r'electronic|telecom|vlsi|embedded'), ('Electrical', r'electrical'), ('Mechanical and robotics', r'mechan|robot|automo|automation|production|aero|mechatron|manufactur|marine'), ('Civil', r'civil|construction|environmental')]
def field(name):
    if re.match('elect', name, re.I): return 'Electrical' if name.lower().startswith('electrical') else 'Electronics'
    if re.match('mechan|robot|civil|information', name, re.I): return next(f for f, r in FIELDS[1:] if re.match(r.replace('|', '|'), name, re.I))
    return next((f for f, r in FIELDS if re.search(r, name, re.I)), 'Other')
def kind(name):
    if re.search(r'Government|University of (Visvesvaraya|Mys)|University B\.? ?D\.? ?T|Visvesvaraya Technological|\bVTU\b', name): return 'nit'
    return 'other' if 'niversity' in name else 'iiit'

if __name__ == '__main__':
    names = {c: NAMES.get(c) or college(t) for c, t in colleges.items()}
    kept = sorted({s[:2] for s in seats[2026]}, key=lambda s: (names[s[0]].lower(), course(courses[s[1]]), s))
    places = sorted({s[0] for s in kept}, key=lambda c: (names[c].lower(), c))
    label = {c: course(courses[c]) for c in {s[1] for s in kept}}; count = collections.Counter((s[0], label[s[1]]) for s in kept)
    # One college lists a course both with and without "B Tech in". Keep those two apart.
    called = lambda s: label[s[1]] if count[s[0], label[s[1]]] == 1 or not s[1].startswith('btech') else 'B Tech in ' + label[s[1]]
    subjects = sorted({called(s) for s in kept}); rows = []
    for place, subject in kept:
        mine = []
        for i, category in enumerate(CATEGORIES):
            seat = (place, subject, category); now = seats[2026].get(seat)
            if now: mine.append([i, now, seats[2025].get(seat, 0), seats[2024].get(seat, 0), first.get(seat, 0)])
        rows.append([places.index(place), subjects.index(called((place, subject))), mine])
    data = {'categories': CATEGORIES, 'colleges': [[names[c], kind(names[c]), c] for c in places], 'courses': [[c, field(c)] for c in subjects], 'moves': moves(range(2021, 2026)), 'rows': rows}
    (ROOT / 'public/data/kcet.json').write_text(json.dumps(data, separators=(',', ':'), ensure_ascii=False))
    cells = [c for r in rows for c in r[2]]
    print(len(places), 'colleges,', len(rows), 'courses,', len(cells), 'seats,', sum(1 for c in cells if c[2]), 'with 2025,', sum(1 for c in cells if c[3]), 'with 2024')
