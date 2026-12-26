"""Turns the VIT counselling forms' answers into data/vit-reports.csv: year, campus, branch, fee category and a rounded rank, and nothing else.

    uv run --with openpyxl tools/read_vit_forms.py 2025.xlsx 2026.xlsx

Download the two response sheets as Excel files, and keep them out of the repo: they hold emails, contacts and screenshots.
Every answer gets a line saying whether we use it and why not. Rows from other people's sheets aren't read.
"""
import collections, csv, math, pathlib, re, sys
ROOT = pathlib.Path(__file__).parent.parent
CORE = 'Computer Science (core)'
# Words to look for in what people picked or typed, first match wins.
WORDS = [('DEAKIN', 'CSE (Cyber Security, with Deakin)'), ('CYBER', 'CSE (Cyber Security)'), ('BUISNESS|BUSINESS|CSBS', 'CSE and Business Systems'), ('BIOINFO', 'CSE (Bioinformatics)'), ('CSE.*ROBO', 'CSE (AI and Robotics)'),
         ('CSE.*(MACHINE|AI ?ML)', 'CSE (AI and Machine Learning)'), ('CSE.*(DATA ENG|AI/? ?DE)', 'CSE (AI and Data Engineering)'), ('CSE.*(DATA SCI| DS)', 'CSE (Data Science)'), ('CSE CS$', 'CSE (Cyber Security)'), ('QUANTUM', 'CSE (Quantum Computing)'),
         ('CPS', 'CSE (Cyber Physical Systems)'), ('BLOCK', 'CSE (Blockchain)'), ('SOFTWARE', 'CSE (Software Engineering)'), ('CLOUD', 'CSE (Cloud Computing)'), ('CSE SPEC', 'CSE (specialisation not given)'), ('CSE CORE', CORE),
         ('ECM|COMPUTER ENGINEERING', 'Electronics and Computer'), ('VLSI|VSLI', 'Electronics (VLSI)'), ('^ECS', 'Electrical and Computer Science'), ('ECE', 'Electronics and Communication'), ('EEE', 'Electrical and Electronics'), ('EIE', 'Electronics and Instrumentation'),
         ('MECHATRON', 'Mechatronics'), (r'MECH.*\bEV\b', 'Mechanical (Electric Vehicles)'), ('MECH', 'Mechanical'), ('BIOTECH', 'Biotechnology'), ('CHEM', 'Chemical'), ('CIVIL.*L&T', 'Civil (with L&T)'), ('CIVIL', 'Civil'), ('HST', 'Health Sciences and Technology'), ('^IT$', 'Information Technology')]
RAN_BEFORE = {('Chennai', 'CSE (Cyber Physical Systems)'), ('Vellore', 'Electronics and Computer Science')}  # not on the 2027 list
offered = {(r['campus'], r['name']) for r in csv.DictReader(open(ROOT / 'data/vit-2027-programmes.csv'))} | RAN_BEFORE
text = lambda v: re.sub(r'\s+', ' ', str(v if v is not None else '')).strip()
rounded = lambda n: round(n, -2) if n >= 10000 else round(n, -1) if n >= 1000 else max(10, round(n, -1))  # close enough to use, too rough to point at anyone


def branch(said):
    said = text(said).upper()
    if ',' in said or re.search(r'M ?TECH|\bIOT\b', said): return None
    return next((name for want, name in WORDS if re.search(want, said)), None)


def answers(path25, path26):
    import openpyxl
    sheet = lambda path, tab: openpyxl.load_workbook(path, data_only=True)[tab].iter_rows(min_row=2, values_only=True)
    for r in csv.DictReader(open(ROOT / 'data/vit-2025-reports.csv')):
        yield 2025, r['rank'], r['campus'], 'Electronics and Computer Science' if r['branch'] == 'ECSE' else branch(r['branch']), r['category'], r['branch']
    for r in sheet(path25, 'Form Responses 1'): yield 2025, r[1], r[2], branch(r[3]), r[4], r[3]
    for r in sheet(path26, 'RAW DATA'): said = r[7] if 'SPECIALIZ' in text(r[4]) else r[4]; yield 2026, r[2], r[3], branch(said), r[5], said


def clashes(cats):
    """Pairs where someone got a cheap category at a later rank than someone who had to pay more. A small overlap is normal, so only big ones count."""
    return [(low, high) for low in cats for high in cats if low['category'] < high['category'] and low['rank'] > high['rank'] * 1.1]


def main(path25, path26):
    seen, rows = set(), []
    for year, rank, campus, name, category, said in answers(path25, path26):
        if text(rank) == '': continue
        exact, campus, category = int(float(rank)), text(campus).replace('VIT ', '').replace('AP', 'Amaravati'), int(re.search(r'[1-5]', text(category))[0])
        # Few people share an exact rank, so the same one twice is one person answering twice. Round numbers can be shared.
        key = (year, exact) if exact % 100 else (year, exact, campus, name, category)
        if key in seen: continue
        seen.add(key); row = {'year': year, 'campus': campus, 'branch': name or text(said), 'category': category, 'rank': rounded(exact), 'left_out': ''}; rows.append(row)
        if not name: row['left_out'] = 'branch not clear'
        elif (campus, name) not in offered and 'not given' not in name: row['left_out'] = 'VIT does not run this branch at this campus'
        elif campus in ('Vellore', 'Chennai') and exact > 100000: row['left_out'] = 'these campuses were full before this rank'
    # The two 2025 sheets hold many of the same answers, one with rounded ranks.
    once, kept = set(), []
    for r in rows:
        key = tuple(r.values())
        if key not in once or r['year'] == 2026: kept.append(r)
        once.add(key)
    groups = collections.defaultdict(list)
    for r in kept:
        if not r['left_out']: groups[r['year'], r['campus'], r['branch']].append(r)
    core = {(y, c, k): max(r['rank'] for r in g if r['category'] == k) for (y, c, b), g in groups.items() if b == CORE for k in {r['category'] for r in g}}
    for (year, campus, name), group in groups.items():
        last = core.get((year, campus, 5))
        for r in group:  # special kinds of CSE fill up around when core CSE does, never long after its dearest category
            if last and name.startswith('CSE') and r['rank'] > last * 1.6: r['left_out'] = 'long after every CSE seat had gone'
        while pairs := clashes([r for r in group if not r['left_out']]):
            count = collections.Counter(id(r) for p in pairs for r in p)
            # Drop whoever disagrees with the most people. When it's one against one, drop the one further from what core CSE did.
            odd = lambda r: (count[id(r)], abs(math.log(r['rank'] / core.get((year, campus, r['category']), r['rank']))))
            max((r for p in pairs for r in p), key=odd)['left_out'] = 'does not fit the other reports'
    kept.sort(key=lambda r: (r['year'], r['campus'], r['branch'], r['category'], r['rank']))
    with open(ROOT / 'data/vit-reports.csv', 'w', newline='') as f:
        w = csv.DictWriter(f, kept[0], lineterminator='\n'); w.writeheader(); w.writerows(kept)
    for y in (2025, 2026): print(y, collections.Counter(r['left_out'] or 'used' for r in kept if r['year'] == y))
    for r in kept:
        if r['left_out']: print(' ', *r.values(), sep=' | ')


if __name__ == '__main__':
    if len(sys.argv) != 3: sys.exit(__doc__)
    main(*sys.argv[1:])
