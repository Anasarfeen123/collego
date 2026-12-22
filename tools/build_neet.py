"""Turns MCC's allotment lists into NEET closing ranks for the site.

    python3 tools/build_neet.py

The input, data/neet-YEAR-ROUND.csv.gz, comes from tools/read_mcc.py.
"""
import collections, csv, gzip, json, math, pathlib, re

ROOT = pathlib.Path(__file__).parent.parent
YEARS = (2024, 2025, 2026)
squash = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
QUOTAS = {'allindia': 0, 'openseatquota': 1, 'selffinancedmeritseat': 2, 'deemedpaidseatsquota': 2}
CATEGORIES = ['Open', 'EWS', 'OBC', 'SC', 'ST']
CATEGORIES += [f'{c} PwD' for c in CATEGORIES]
COURSES = ['MBBS', 'BDS']
GIVEN = re.compile(r'Allotted|Fresh|Upgraded|Retained')
COMMON = set('government govt medical college hospital and of the institute sciences science research centre center road near dist district state university society new city attached autonomous associated campus dental post office opp po no for in at'.split())

def split(text):
    """The PDFs run the address on after the name, with a comma that has no space after it, or one before it."""
    return re.split(r'\s+,|,(?=\S)', text, maxsplit=1)[0].strip(' .,')
def words(text):
    text = re.sub(r'(?<=\d) (?=\d)', '', text.lower())
    return {w for w in re.findall(r'[a-z]{3,}|\d{6}', text) if w not in COMMON}

def read(year):
    closing, first, info = collections.defaultdict(int), {}, {}
    rounds = [list(csv.DictReader(gzip.open(ROOT / f'data/neet-{year}-{r}.csv.gz', 'rt'))) for r in (1, 2, 3)]
    known = {}
    for row in rounds[0]: known.setdefault(squash(split(row['institute'])), (split(row['institute']), row['institute']))
    ordered = sorted(known, key=len, reverse=True); seen = {}
    for number, rows in enumerate(rounds, 1):
        for row in rows:
            quota, course = QUOTAS.get(squash(row['quota'])), row['course'].upper()
            category = re.sub(r'\s+', ' ', row['category']).strip()
            if quota is None or course not in COURSES or category not in CATEGORIES or not GIVEN.match(row['remarks']): continue
            text = row['institute']
            if text not in seen:
                # Later rounds wrap long names mid-word, so compare without spaces, longest name first.
                key = next((k for k in ordered if squash(text).startswith(k)), None)
                if key is None:
                    key = squash(split(text)); known[key] = (split(text), text); ordered = sorted(known, key=len, reverse=True)
                seen[text] = key
            key = seen[text]; info[key] = known[key]
            seat = (key, COURSES.index(course), quota, CATEGORIES.index(category)); rank = int(row['rank'])
            closing[seat] = max(closing[seat], rank)
            if number == 1: first[seat] = max(first.get(seat, 0), rank)
    return dict(closing), first, info

data = {y: read(y) for y in YEARS}

def links(old, new):
    """Colleges get renamed between years. Match on rare words in the name and address, and only when each is clearly the other's best match."""
    a, b = data[old][2], data[new][2]
    ta, tb = ({k: (words(n), words(full)) for k, (n, full) in d.items()} for d in (a, b))
    seen = collections.Counter(w for t in (ta, tb) for _, full in t.values() for w in full)
    weight = lambda w: math.log(2 * len(ta) / seen[w]) if seen[w] < 2 * len(ta) else 0
    teach = lambda d, k: {q for (i, c, q, _) in d[0] if i == k for q in [(c, q)]}
    ka, kb = ({k: teach(data[y], k) for k in t} for y, t in ((old, ta), (new, tb)))
    def score(x, y):
        if x == y: return 9
        if not ka[x] & kb[y]: return 0
        (nx, fx), (ny, fy) = ta[x], tb[y]
        both = sum(map(weight, fx & fy)); least = min(sum(map(weight, fx)), sum(map(weight, fy))) or 1
        name = sum(map(weight, nx & ny)) / (min(sum(map(weight, nx)), sum(map(weight, ny))) or 1)
        return 0.5 * both / least + 0.5 * name
    grid = {x: sorted(((score(x, y), y) for y in tb), reverse=True)[:2] for x in ta}
    back = collections.defaultdict(list)
    for x, best in grid.items():
        for s, y in best: back[y].append((s, x))
    out = {}
    for x, best in grid.items():
        (s, y), other = best[0], best[1][0]
        if s >= 0.62 and s - other >= 0.12 and max(back[y])[1] == x: out[y] = x
    return out

older = {2025: links(2025, 2026), 2024: links(2024, 2025)}
def past(key, year):
    k = older[2025].get(key)
    return k if year == 2025 or k is None else older[2024].get(k)

def size(c): return 0 if c < 1000 else 1 if c < 30000 else 2 if c < 200000 else 3
def kind(seat, closing): return f"{'deemed' if seat[2] == 2 else 'open' if seat[3] == 0 else 'reserved' if seat[3] < 5 else 'pwd'}{size(closing)}"
def ratios(old, new):
    out = collections.defaultdict(list)
    for seat, closing in data[new][0].items():
        was = data[old][0].get((older[old].get(seat[0]), *seat[1:]))
        if was: out[kind(seat, was)].append(closing / was)
    return out
STEPS = 50
def spread(v): v = sorted(v); return [round(v[round(i / STEPS * (len(v) - 1))], 3) for i in range(STEPS + 1)]
def fit(pair):
    every = collections.defaultdict(list)
    for k, v in pair.items(): every[k] += v; every['any' + k[-1]] += v; every['any'] += v
    names = [f'{a}{i}' for a in ('deemed', 'open', 'reserved', 'pwd') for i in range(4)]
    return {n: spread(next(v for v in (every[n], every['any' + n[-1]], every['any']) if len(v) >= 40)) for n in names}

# Names that don't say which college they mean, and what the address says they are.
CLEARER = [('Pariyaram, Kannur', 'Government Medical College, Kannur'), ('ESIC, Parippally', 'Government Medical College, Kollam'), ('GDC,PT.BDS', 'Post Graduate Institute of Dental Sciences, Rohtak'), ('GovernmentMedical Collage', 'Government Medical College, Manendragarh')]
def tidy(name, full=''):
    for sign, better in CLEARER:
        if sign in full: return better
    plain = re.sub(r',? ?(Since-[^(]*)?\s*\((previously|formerly|formely|erstwhile|prev)[^)]*\)', '', name, flags=re.I).strip()
    if ',' in plain or 'Cuddalore' in plain: name = plain
    name = re.sub(r'\s+', ' ', name).replace(' ,', ',')
    if sum(c.isupper() for c in name) > 0.7 * sum(c.isalpha() for c in name): name = re.sub(r"[A-Za-z']+", lambda m: m[0] if m[0] in ('AIIMS', 'ESIC', 'JIPMER', 'GMERS', 'KMC', 'SRM', 'JSS', 'KLE', 'MGM', 'ACPM', 'SMBT', 'BJ', 'RVM') else m[0].lower() if m[0].lower() in ('and', 'of', 'the') else m[0].capitalize(), name)
    return re.sub(r'\bGovt\b\.?', 'Government', name).strip(' ,')

if __name__ == '__main__':
    # One set per year. The site uses whichever gives the lower chance, because NEET cutoffs can all move the same way at once.
    model = [fit(ratios(2024, 2025)), fit(ratios(2025, 2026))]
    closing, first, info = data[2026]
    keys = sorted({s[0] for s in closing}, key=lambda k: tidy(*info[k]).lower()); place = {k: i for i, k in enumerate(keys)}
    rows = [[place[s[0]], *s[1:], c, *(data[y][0].get((past(s[0], y), *s[1:]), 0) for y in (2025, 2024)), first.get(s, 0)] for s, c in sorted(closing.items())]
    names = [tidy(*info[k]) for k in keys]
    (ROOT / 'public/data/neet.json').write_text(json.dumps({'categories': CATEGORIES, 'courses': COURSES, 'colleges': names, 'moves': model, 'rows': rows}, separators=(',', ':'), ensure_ascii=False))
    print(len(rows), 'seat pools,', len(names), 'colleges,', sum(1 for r in rows if r[5]), 'matched to 2025,', sum(1 for r in rows if r[6]), 'to 2024')
