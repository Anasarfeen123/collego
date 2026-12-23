"""Builds public/data/start.json: the dozen well-known colleges per exam on the front page.

The names are picked by hand, but every rank is looked up in the data the rest of the site uses,
so run this after the other build scripts.
"""
import json
from pathlib import Path

DATA = Path(__file__).parent.parent / 'public/data'
CSE, MECH, CIVIL, IT = 'Computer Science and Engineering', 'Mechanical Engineering', 'Civil Engineering', 'Information Technology'
SHORT = {CSE: 'Computer Science', MECH: 'Mechanical', CIVIL: 'Civil', IT: 'IT', 'MBBS': 'MBBS'}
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
}
VIT = [('Vellore', 'CSE (AI and Machine Learning)', 'AI and ML'), ('Vellore', 'CSE (Data Science)', 'Data Science'), ('Vellore', 'Computer Science (core)', 'Computer Science'),
       ('Vellore', 'Electronics and Communication', 'Electronics'), ('Vellore', 'Information Technology', 'IT'), ('Chennai', 'Computer Science (core)', 'Computer Science'),
       ('Chennai', 'Electronics and Communication', 'Electronics'), ('Chennai', 'Mechanical', 'Mechanical'), ('Bhopal', 'Computer Science (core)', 'Computer Science'),
       ('Amaravati', 'Computer Science (core)', 'Computer Science')]


def load(name):
    return json.loads((DATA / f'{name}.json').read_text())


josaa, neet, kcet, vit = load('josaa'), load('neet'), load('kcet'), load('vit')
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
subjects = {k: {} for k in ('main', 'advanced', 'neet', 'kcet')}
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
start['subjects'] = {e: {k: sorted(v) for k, v in s.items()} for e, s in subjects.items()}
for e, s in subjects.items(): print(e, {k: (len(v), min(v), max(v)) for k, v in s.items()})
(DATA / 'start.json').write_text(json.dumps(start, ensure_ascii=False, separators=(',', ':')) + '\n')
