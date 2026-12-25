"""Builds public/data/start.json: the dozen well-known colleges per exam on the front page.

The names are picked by hand, but every rank is looked up in the data the rest of the site uses,
so run this after the other build scripts.
"""
import json
import packed
from pathlib import Path

DATA = Path(__file__).parent.parent / 'public/data'
CE, CSE, MECH, CIVIL, IT = 'Computer Engineering', 'Computer Science and Engineering', 'Mechanical Engineering', 'Civil Engineering', 'Information Technology'
SHORT = {CE: 'Computer', CSE: 'Computer Science', MECH: 'Mechanical', CIVIL: 'Civil', IT: 'IT', 'MBBS': 'MBBS'}
PICKS = {
    'main': [('NIT Tiruchirappalli (Trichy)', CSE, 'NIT Trichy'), ('NIT Warangal', CSE, ''), ('MNNIT Allahabad', CSE, ''), ('NIT Tiruchirappalli (Trichy)', MECH, 'NIT Trichy'),
             ('IIIT Lucknow', IT, ''), ('NIT Silchar', CSE, ''), ('MNIT Jaipur', MECH, ''), ('NIT Agartala', CSE, ''), ('NIT Jalandhar', MECH, ''),
             ('Jawaharlal Nehru University, Delhi', CSE, 'JNU Delhi'), ('NIT Srinagar', MECH, ''), ('Assam University, Silchar', CSE, 'Assam University')],
    'advanced': [('IIT Bombay', CSE, ''), ('IIT Kanpur', CSE, ''), ('IIT Roorkee', CSE, ''), ('IIT (BHU) Varanasi', CSE, 'IIT BHU'), ('IIT Delhi', MECH, ''), ('IIT Patna', CSE, ''),
                 ('IIT Bombay', CIVIL, ''), ('IIT Goa', CSE, ''), ('IIT Guwahati', CIVIL, ''), ('IIT Indore', CIVIL, ''), ('IIT Bhilai', MECH, ''), ('IIT Jammu', CIVIL, '')],
    'neet': [('AIIMS, New Delhi', 'MBBS', 'AIIMS Delhi'), ('Maulana Azad Medical College, New Delhi', 'MBBS', 'Maulana Azad, Delhi'), ('AIIMS, Jodhpur', 'MBBS', 'AIIMS Jodhpur'),
             ('AIIMS, Nagpur', 'MBBS', 'AIIMS Nagpur'), ('AIIMS, Patna', 'MBBS', 'AIIMS Patna'), ('King George Medical University, Lucknow', 'MBBS', 'KGMU Lucknow'),
             ('Grant Medical College, Mumbai', 'MBBS', 'Grant Medical, Mumbai'), ('Jawaharlal Nehru Medical College, Ajmer', 'MBBS', 'JLN Ajmer'),
             ('Employees State Insurance Corporation Medical College, Bangalore', 'MBBS', 'ESIC Bengaluru'), ('Jawaharlal Nehru Medical College, Bhagalpur', 'MBBS', 'JLN Bhagalpur'),
             ('Jawaharlal Nehru Institute of Medical Sciences, Porompet, Imphal', 'MBBS', 'JNIMS Imphal')],
    'kcet': [('M S Ramaiah Institute of Technology, Bengaluru', CSE, 'Ramaiah'), ('B M S College of Engineering, Basavanagudi, Bengaluru', CSE, 'BMS College'),
             ('University of Visvesvaraya College of Engineering, Bengaluru', CSE, 'UVCE'), ('Dayananda Sagar College of Engineering, Bengaluru', CSE, 'Dayananda Sagar'),
             ('Siddaganga Institute of Technology, Tumkur', CSE, 'Siddaganga, Tumkur'), ('The National Institute of Engineering, Mysore', CSE, 'NIE Mysuru'),
             ('REVA University, Bengaluru', CSE, 'REVA University'), ('Sir M.Visvesvaraya Institute of Technology, Bengaluru', CSE, 'Sir MVIT'),
             ('New Horizon College of Engineering, Varthur, Bengaluru', CSE, 'New Horizon'), ('Visvesvaraya Technological University, Belagavi Campus', CSE, 'VTU Belagavi'), ('CMR University, Bengaluru', CSE, 'CMR University')],
    'comedk': [('R V College of Engineering, Bengaluru', CSE, 'RV College'), ('M.S. Ramaiah Institute of Technology, Bengaluru', CSE, 'Ramaiah'), ('BMS College of Engineering, Bengaluru', CSE, 'BMS College'),
               ('Dayananda Sagar College of Engineering, Bengaluru', CSE, 'Dayananda Sagar'), ('Bangalore Institute of Technology, Bengaluru', CSE, 'BIT Bengaluru'), ('Siddaganga Institute of Technology, Tumakuru', CSE, 'Siddaganga, Tumakuru'),
               ('CMR Institute of Technology, ITPL Main Road, Kundalahalli, Bengaluru', CSE, 'CMR Institute'), ('Sir M.Visvesvaraya Institute of Technology, Bengaluru', CSE, 'Sir MVIT'), ('BMS College of Engineering, Bengaluru', MECH, 'BMS College'),
               ('R V College of Engineering, Bengaluru', MECH, 'RV College'), ('Atria Institute of Technology, Bengaluru', CSE, 'Atria')],
    'mht': [('Veermata Jijabai Technological Institute(VJTI), Matunga, Mumbai', CE, 'VJTI Mumbai'), ('COEP Technological University', CSE, 'COEP Pune'), ('Sardar Patel Institute of Technology, Andheri, Mumbai', CE, 'SPIT Mumbai'), ('Walchand College of Engineering, Sangli', CSE, 'Walchand, Sangli'),
            ('Vishwakarma Institute of Technology, Bibwewadi, Pune', CE, 'VIT Pune'), ('Vivekanand Education Society\'s Institute of Technology, Chembur, Mumbai', CE, 'VESIT Mumbai'), ('Government College of Engineering, Amravati', CSE, 'GCOE Amravati'),
            ('K. K. Wagh Institute of Engineering Education and Research, Nashik', CE, 'K. K. Wagh, Nashik'), ('COEP Technological University', MECH, 'COEP Pune'), ('Walchand Institute of Technology, Solapur', CSE, 'Walchand, Solapur'), ('G.H.Raisoni College of Engineering, Nagpur', MECH, 'Raisoni Nagpur')],
    'tnea': [('College of Engineering Guindy (CEG), Anna University, Chennai', CSE, 'CEG, Guindy'), ('PSG College of Technology, Coimbatore', CSE, 'PSG Tech'), ('Madras Institute of Technology (MIT), Anna University, Chennai', CSE, 'MIT Chennai'), ('Coimbatore Institute of Technology, Coimbatore', CSE, 'CIT Coimbatore'),
             ('Thiagarajar College of Engineering, Madurai', CSE, 'Thiagarajar, Madurai'), ('Government College of Technology, Coimbatore', CSE, 'GCT Coimbatore'), ('College of Engineering Guindy (CEG), Anna University, Chennai', MECH, 'CEG, Guindy'), ('Government College of Engineering, Salem', CSE, 'GCE Salem'),
             ('Government College of Engineering, Tirunelveli', CIVIL, 'GCE Tirunelveli'), ('Annamalai University, Cuddalore', CSE, 'Annamalai University'), ('PSG College of Technology, Coimbatore', CIVIL, 'PSG Tech')],
    'keam': [('College of Engineering Trivandrum (CET), Thiruvananthapuram', CSE, 'CET Trivandrum'), ('Government Engineering College, Thrissur', CSE, 'GEC Thrissur'), ('Model Engineering College, Ernakulam', CSE, 'Model, Kochi'), ('Government Engineering College, Idukki', CSE, 'GEC Idukki'),
             ('Government Engineering College, Thrissur', MECH, 'GEC Thrissur'), ('Sree Chitra Thirunal College of Engineering (SCT), Thiruvananthapuram', CSE, 'Sree Chitra'), ('College of Engineering Chengannur, Alappuzha', CSE, 'CE Chengannur'), ('NSS College of Engineering, Palakkad', MECH, 'NSS Palakkad'),
             ('Saintgits College of Engineering, Kottayam', CSE, 'Saintgits, Kottayam'), ('Christ College of Engineering, Thrissur', CSE, 'Christ, Thrissur'), ('Vidya Academy of Science and Technology, Thrissur', MECH, 'Vidya, Thrissur')],
    'wbjee': [('Jadavpur University, Kolkata', CSE, 'Jadavpur University'), ('Jadavpur University, Kolkata', MECH, 'Jadavpur University'), ('Jadavpur University, Kolkata', CIVIL, 'Jadavpur University'), ('University Institute of Technology, Burdwan University, Bardhaman', CSE, 'UIT Burdwan'),
              ('Kalyani Government Engineering College, Kalyani, Nadia', CSE, 'Kalyani Government'), ('Jalpaiguri Government Engineering College, Jalpaiguri', CSE, 'Jalpaiguri Government'), ('Heritage Institute of Technology, Kolkata', CSE, 'Heritage, Kolkata'), ('Netaji Subhas Engineering College, Garia, Kolkata', CSE, 'Netaji Subhash'),
              ('Haldia Institute of Technology, Haldia', CSE, 'Haldia Institute'), ('Techno Main Salt Lake, Kolkata', CSE, 'Techno Main'), ('MCKV Institute of Engineering, Liluah, Howrah', CSE, 'MCKV, Howrah')],
}
VIT = [('Vellore', 'CSE (AI and Machine Learning)', 'AI and ML'), ('Vellore', 'CSE (Data Science)', 'Data Science'), ('Vellore', 'Computer Science (core)', 'Computer Science'),
       ('Vellore', 'Electronics and Communication', 'Electronics'), ('Vellore', 'Information Technology', 'IT'), ('Chennai', 'Computer Science (core)', 'Computer Science'),
       ('Chennai', 'Electronics and Communication', 'Electronics'), ('Chennai', 'Mechanical', 'Mechanical'), ('Bhopal', 'Computer Science (core)', 'Computer Science'),
       ('Amaravati', 'Computer Science (core)', 'Computer Science')]


def load(name):
    return packed.load(name) if name in ('kcet', 'mht') else json.loads((DATA / f'{name}.json').read_text())


josaa, neet, kcet, comedk, mht, tnea, vit = (load(n) for n in ('josaa', 'neet', 'kcet', 'comedk', 'mht', 'tnea', 'vit'))
STATES = {n: load(n) for n in ('keam', 'wbjee')}
ranks = {}
for i, c, q, s, female, now, *_ in josaa['rows']:
    if josaa['seats'][s] == 'OPEN' and not female and josaa['quotas'][q] in ('AI', 'OS') and josaa['courses'][c][1] == '4-year BTech':
        ranks['josaa', josaa['institutes'][i][0], josaa['courses'][c][0]] = now
for i, c, q, s, now, *_ in neet['rows']:
    if neet['categories'][s] == 'Open' and q in (0, 1):
        ranks['neet', neet['colleges'][i], neet['courses'][c]] = now
for i, c, cells in kcet['rows']:
    for s, now, *_ in cells:
        if kcet['categories'][s] == 'GMG':
            key = 'kcet', kcet['colleges'][i][0], kcet['courses'][c][0]
            ranks[key] = max(now, ranks.get(key, 0))
for i, c, cells, _ in comedk['rows']:
    if cells[0][0] == 0: ranks['comedk', comedk['colleges'][i][0], comedk['courses'][c][0]] = cells[0][1]
def general(cells): return max((now for s, now, *_ in cells if mht['types'][s & 31] == 'GOPEN'), default=0)
for i, c, _, cells in mht['rows']:
    key = 'mht', mht['colleges'][i][0], mht['courses'][c][0]
    ranks[key] = max(general(cells), ranks.get(key, 0))
for i, c, cells in tnea['rows']:
    if cells[0][0] == 0: key = 'tnea', tnea['colleges'][i][0], tnea['courses'][c][0].replace(', self-supporting', ''); ranks[key] = min(cells[0][1], ranks.get(key, 10**9))

for exam, d in STATES.items():
    for i, c, cells, *_ in d['rows']:
        open_ = [now for s, now, *_ in cells if d['categories'][s] in ('SM', 'AI', 'HS')]
        if open_: ranks[exam, d['colleges'][i][0], d['courses'][c][0]] = max(open_)

start = {}
for exam, picks in PICKS.items():
    data = 'josaa' if exam in ('main', 'advanced') else exam
    start[exam] = [[label or name, SHORT[course], ranks[data, name, course], name] for name, course, label in picks]
reports = {(campus, branch): max(r for ranks_ in categories for r in ranks_) for campus, branch, categories, _ in vit if any(categories)}
start['vit'] = [[f'VIT {campus}', label, reports[campus, branch], campus] for campus, branch, label in VIT]
for exam, items in start.items():
    items.sort(key=lambda item: item[2])
    print(exam, [(a, b, r) for a, b, r, _ in items])

# Every general closing rank by subject, for the bars on the front page. Seats anyone in India can take, so not home state ones.
subjects = {k: {} for k in ('main', 'advanced', 'neet', 'kcet', 'comedk', 'mht', 'tnea', 'keam', 'wbjee')}
def add(exam, subject, now):
    if now: subjects[exam].setdefault(subject, []).append(now)
for i, c, q, s, female, now, *_ in josaa['rows']:
    if josaa['seats'][s] == 'OPEN' and not female and josaa['quotas'][q] in ('AI', 'OS'):
        add('advanced' if josaa['institutes'][i][1] == 'iit' else 'main', josaa['courses'][c][2], now)
for i, c, q, s, now, *_ in neet['rows']:
    if neet['categories'][s] == 'Open': add('neet', f"{neet['courses'][c]}|{q}", now)
for i, c, cells in kcet['rows']:
    for s, now, *_ in cells:
        if kcet['categories'][s] == 'GMG': add('kcet', kcet['courses'][c][1], now)
for i, c, cells, _ in comedk['rows']:
    if cells[0][0] == 0: add('comedk', comedk['courses'][c][1], cells[0][1])
for i, c, _, cells in mht['rows']: add('mht', mht['courses'][c][1], general(cells))
for i, c, cells in tnea['rows']:
    if cells[0][0] == 0: add('tnea', tnea['courses'][c][1], cells[0][1])
for exam, d in STATES.items():
    for i, c, cells, *_ in d['rows']:
        for s, now, *_ in cells:
            if d['categories'][s] in ('SM', 'AI', 'HS'): add(exam, d['courses'][c][1], now)
start['subjects'] = {e: {k: sorted(v) for k, v in s.items()} for e, s in subjects.items()}
for e, s in subjects.items(): print(e, {k: (len(v), min(v), max(v)) for k, v in s.items()})
(DATA / 'start.json').write_text(json.dumps(start, ensure_ascii=False, separators=(',', ':')) + '\n')
