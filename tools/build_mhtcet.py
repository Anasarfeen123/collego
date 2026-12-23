"""Builds public/data/mht.json from the CET Cell's engineering cutoffs.

    python3 tools/build_mhtcet.py

data/mhtcet-*.csv.gz come from the CET Cell's PDFs through tools/read_mhtcet.py: every round of 2024, 2025 and 2026.
"""
import collections, csv, gzip, json, pathlib, re
from build_kcet import field
from states import moves, test
ROOT = pathlib.Path(__file__).parent.parent
GROUPS = ['OPEN', 'OBC', 'SEBC', 'SC', 'ST', 'VJ', 'NT1', 'NT2', 'NT3']
seats, first, college, course, status, pairs = collections.defaultdict(dict), {}, {}, {}, {}, []
homes = collections.defaultdict(collections.Counter)
for year, last in ((2024, 3), (2025, 4), (2026, 4)):
    for n in range(1, last + 1):
        for r in csv.DictReader(gzip.open(ROOT / f'data/mhtcet-{year}-{n}.csv.gz', 'rt')):
            m = re.fullmatch(r'([GL])(' + '|'.join(GROUPS) + ')[HOS]', r['seat'])
            seat = m[1] + m[2] if m else r['seat'] if r['seat'] in ('EWS', 'TFWS') else None  # not defence, disability, orphan or minority seats
            if not seat: continue
            code = r['course_code'].lstrip('0'); key = (r['code'], code, r['scope'], seat); rank = int(r['rank'])
            seats[year][key] = max(seats[year].get(key, 0), rank)
            if year == 2026:
                college[r['code']], course[code], status[r['code']] = r['college'], r['course'], r['status']
                if 'Autonomous' not in r['home'] and 'Deemed' not in r['home']: homes[r['code']][r['home']] += 1
                pairs.append((float(r['percentile']), rank))
                if n == 1: first[key] = rank
size = lambda r: 0 if r < 10000 else 1 if r < 40000 else 2 if r < 100000 else 3
kind = lambda seat, rank: ('open' if seat[3][1:] == 'OPEN' else 'res') + str(size(rank))
SMALL = {'and', 'of', 'the', 'in', 'for', 'at', 'with'}
def tidy_college(t):
    t = re.sub(r'\s+', ' ', t).strip(' ,.'); t = re.sub(r',(?=\S)', ', ', t); t = re.sub(r'\bEngg\b\.?', 'Engineering', t); t = re.sub(r'\bTech\b\.?', 'Technology', t); t = re.sub(r'\bInstt?\b\.?', 'Institute', t)
    if sum(c.isupper() for c in t) > sum(c.islower() for c in t): t = re.sub(r"[A-Za-z][A-Za-z']*", lambda m: m[0].upper() if len(m[0]) <= 3 and m[0].lower() not in SMALL else m[0].lower() if m[0].lower() in SMALL else m[0].capitalize(), t)
    t = re.sub(r'\s+,', ',', t).replace('’', "'").replace("'S ", "'s ").replace(' Of ', ' of ').replace(' And ', ' and ').replace(' For ', ' for ').replace('&', 'and').replace('Reserch', 'Research')
    # Trusts' names come first and hide the college's own, so they go unless what's left would say too little.
    short = re.sub(r"^.{4,90}?(?:Trust|Society|Sanstha|Mandal|Manda'l|Foundation|Sabha|Charities|Kelvani Mandal|Vidya Bhavan|Bhavan|MAEER|KJEI)(?:'s?)?,?\s+(?=[A-Z])", '', t)
    if short != t and re.search('College|Institute|School|Academy|Campus|University', short) and not re.match(r'(?:College|Institute|School|Group|Faculty|Technical|Campus|of|and|Integrated)\b', short): t = short
    return t[:1].upper() + t[1:]
def tidy_course(t):
    if t.isupper(): t = t.title().replace(' And ', ' and ')
    t = re.sub(r'\s+', ' ', t.replace('&', 'and')).replace('Telecommunication Engg', 'Telecommunication Engineering').replace('Including Block Chain', 'including Blockchain)' if t.count('(') > t.count(')') else 'including Blockchain')
    t = re.sub(r'(?<=\w)[\[(]', lambda m: ' ' + m[0], t).replace('( ', '(').replace('[', '(').replace(']', ')').replace('Engg', 'Engineering').replace('Bio Technology', 'Biotechnology').replace('Bio Medical', 'Biomedical')
    return re.sub(r'Artificial Intelligence \(AI\) and', 'Artificial Intelligence and', t).strip()
REGIONS = {'1': 'Amravati', '2': 'Marathwada', '3': 'Mumbai and Konkan', '4': 'Nagpur', '5': 'Nashik', '6': 'Pune and western Maharashtra'}
def college_kind(s): return 'other' if 'Deemed' in s or 'University Managed' in s else 'nit' if s.startswith(('Government', 'University')) else 'iiit'
def ladder():
    """Percentile to merit number, from the pairs printed in the 2026 lists: the middle merit number at each step."""
    out = []; pairs.sort(reverse=True); points = [99.99, 99.95, 99.9, 99.8, 99.7, 99.5, 99.25] + [x / 2 for x in range(198, 179, -1)] + list(range(89, 4, -1))
    for p in points:
        gap = .004 if p >= 99.9 else .02 if p > 99 else .08 if p >= 90 else .25; near = sorted(r for q, r in pairs if abs(q - p) <= gap)
        if near: out.append([p, near[len(near) // 2]])
    return [x for i, x in enumerate(out) if not i or x[1] > max(y[1] for y in out[:i])]
if __name__ == '__main__':
    print('Seats that stayed open in 2026, by what 2025 said:', test(seats, kind))
    codes = sorted({s[0] for s in seats[2026]}, key=lambda c: (tidy_college(college[c]).lower(), c)); names = [tidy_college(college[c]) for c in codes]
    twice = [n for n, k in collections.Counter(names).items() if k > 1]; names = [f'{n} ({c})' if n in twice else n for n, c in zip(names, codes)]
    types = [g + s for s in GROUPS for g in 'GL'] + ['EWS', 'TFWS']; label = {c: tidy_course(t) for c, t in course.items()}; courses = sorted(set(label.values()))
    universities = sorted({c.most_common(1)[0][0] for c in homes.values()}); groups = collections.defaultdict(list)
    for s in seats[2026]: groups[s[:2]].append(s)
    count = collections.Counter((s[0], label[s[1]]) for s in groups); rows = []
    for (code, c), mine in sorted(groups.items(), key=lambda g: (codes.index(g[0][0]), label[g[0][1]], g[0][1])):
        cells = [['hos'.index(s[2]) * 32 + types.index(s[3]), seats[2026][s], seats[2025].get(s, 0), seats[2024].get(s, 0), first.get(s, 0)] for s in sorted(mine, key=lambda s: (types.index(s[3]), s[2]))]
        rows.append([codes.index(code), courses.index(label[c]), c if count[code, label[c]] > 1 else '', cells])
    ladder = ladder()
    data = {'types': types, 'universities': universities, 'colleges': [[n, college_kind(status[c]), c, universities.index(homes[c].most_common(1)[0][0]) if homes[c] else -1, REGIONS[c[1]]] for n, c in zip(names, codes)], 'courses': [[c, field(c)] for c in courses], 'moves': moves(seats, (2024, 2025), kind), 'ladder': ladder, 'rows': rows}
    out = ROOT / 'public/data/mht.json'; out.write_text(json.dumps(data, separators=(',', ':'), ensure_ascii=False))
    print(len(codes), 'colleges,', len(rows), 'courses,', sum(len(r[3]) for r in rows), 'seats,', f'{out.stat().st_size:,} bytes'); print(ladder[:14], len(ladder)); print(universities)
