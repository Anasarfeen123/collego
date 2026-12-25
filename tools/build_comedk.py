"""Builds public/data/comedk.json from COMEDK's own closing ranks.

    python3 tools/build_comedk.py

data/comedk-*.csv come from COMEDK's PDFs through tools/read_comedk.py: 2024 and 2025 after all rounds, and rounds 1 to 4 of 2026.
"""
import collections, csv, json, pathlib, re
from build_kcet import field, kind as college_kind
from states import moves, test
ROOT = pathlib.Path(__file__).parent.parent
FEES = {(r['code'], r['course_code']): int(r['total']) for r in csv.DictReader(open(ROOT / 'data/comedk-fees-2026.csv'))}  # from COMEDK's 7 July 2026 notice, through tools/read_comedk_fees.py
SKIP = re.compile(r'Design$|Planning|Bachelor of Design')
seats, first, college, course = collections.defaultdict(dict), {}, {}, {}
for name in ('2024-last', '2025-last', '2026-1', '2026-2', '2026-3', '2026-4'):
    year = int(name[:4])
    for r in csv.DictReader(open(ROOT / f'data/comedk-{name}.csv')):
        if SKIP.search(r['course']) and 'VLSI' not in r['course'] and 'Computer' not in r['course'] or r['course_code'] in ('DE',): continue
        seat = (r['code'], r['course_code'], r['seat']); seats[year][seat] = max(seats[year].get(seat, 0), int(r['rank']))
        if name == '2026-1': first[seat] = int(r['rank'])
        if year == 2026: college[r['code']] = max(college.get(r['code'], ''), r['college'], key=len); course[r['course_code']] = min(filter(None, (course.get(r['course_code']), r['course'])), key=lambda n: (n.count(' '), n.count('-'), len(n)))
NAMES = {'CR': 'Computer Science (CR)'}
def tidy_course(code, t):
    t = NAMES.get(code) or re.sub(r'(?<=[a-z])- ?(?=[a-z]{3})', '', t).replace('&', 'and').replace('(V LSI', '(VLSI').replace('VLS I', 'VLSI').replace('Instrumentatio n', 'Instrumentation').replace('Instrumentat ion', 'Instrumentation').replace('Telecommunic ation', 'Telecommunication').replace('Communicatio n', 'Communication')
    t = re.sub(r'\s+', ' ', t).replace('IOT', 'IoT').replace('Block Chain', 'Blockchain').replace('Bio-Medical', 'Biomedical').replace('Bio Medical', 'Biomedical').replace('Devops', 'DevOps').strip()
    return t + ')' if t.count('(') > t.count(')') else t
CITY = r'Bengaluru Rural|Bengaluru|Mysuru|Mangaluru|Belagavi|Hubballi|Tumakuru|Davan[a-z]+|Udupi|Vijayapura|Kalaburagi|Ballari|Hassan|Shivamogga|Bagalkote?|Bidar|Mandya|Kolar|Raichur|Dharwad|Chitradurga|Chikkaballapura?|Ramanagara?|South Kodagu|Dakshina Kannada'
def tidy_college(t):
    """COMEDK writes "Name-Street, City"."""
    t = re.sub(r'\s+', ' ', t).strip(' ,'); m = re.findall(CITY, t); city = m[-1] if m else ''
    name = re.split(r'\s*-\s*(?=[A-Z0-9])', t)[0].strip(' ,'); name = re.sub(r'\s*[,.]?\s*Formerly.*', '', name)
    name = name.replace(' Of ', ' of ').replace(' And ', ' and ').replace('DON BOSCO', 'Don Bosco').replace('andTechnology', 'and Technology').replace('Trust s ', 'Trust\'s ').replace('Societys', 'Society\'s').replace(' -(Mysore Road)', '')
    return f'{name}, {city}' if city and city.split()[0] not in name else name
size = lambda r: 0 if r < 10000 else 1 if r < 40000 else 2
kind = lambda seat, rank: f'all{size(rank)}'
if __name__ == '__main__':
    print('Seats that stayed open in 2026, by what 2025 said:', test(seats, kind))
    codes = sorted({s[0] for s in seats[2026]}, key=lambda c: tidy_college(college[c]).lower()); names = [tidy_college(college[c]) for c in codes]
    twice = [n for n, k in collections.Counter(names).items() if k > 1]; names = [f'{n} ({c})' if n in twice else n for n, c in zip(names, codes)]
    label = {c: tidy_course(c, t) for c, t in course.items()}; again = [n for n, k in collections.Counter(label.values()).items() if k > 1]; label = {c: f'{n} ({c})' if n in again else n for c, n in label.items()}
    courses = sorted(label.values()); rows = []
    for code, c in sorted({s[:2] for s in seats[2026]}, key=lambda s: (codes.index(s[0]), label[s[1]])):
        mine = [[i, seats[2026][k], seats[2025].get(k, 0), seats[2024].get(k, 0), first.get(k, 0)] for i, s in enumerate(('GM', 'KKR')) if (k := (code, c, s)) in seats[2026]]
        rows.append([codes.index(code), courses.index(label[c]), mine, FEES.get((code, c), 0)])
    data = {'categories': ['GM', 'KKR'], 'colleges': [[n, college_kind(n), c] for n, c in zip(names, codes)], 'courses': [[c, field(c)] for c in courses], 'moves': [moves(seats, (y,), kind) for y in (2024, 2025)], 'rows': rows}
    (ROOT / 'public/data/comedk.json').write_text(json.dumps(data, separators=(',', ':'), ensure_ascii=False))
    print(len(codes), 'colleges,', len(rows), 'courses,', sum(len(r[2]) for r in rows), 'seats,', sum(1 for r in rows for c in r[2] if c[2]), 'with 2025')
