"""Builds public/data/csab.json: how the seats in josaa.json closed in CSAB's special rounds, which fill what JoSAA leaves empty.

    python3 tools/build_csab.py     (after tools/build_data.py)

Each entry is [which row of josaa.json, 2026, 2025, 2024], from the last special round of each year. 0 means no such seat was given out.
Few seats are left by then and they swing a lot, so the page shows these beside JoSAA's and never uses them for a chance.
"""
import collections, csv, gzip, json, pathlib, re, sys
from build_data import QUOTAS, SEATS, course, rank, short
ROOT = pathlib.Path(__file__).parent.parent
QUOTA = {'Home State': 'HS', 'Other State': 'OS', 'All India': 'AI', 'Goa': 'GO', 'Jammu & Kashmir': 'JK', 'Jammu and Kashmir': 'JK', 'Ladakh': 'LA', 'Home State for Goa': 'GO', 'Jammu & Kashmir (UT)': 'JK', 'Ladakh (UT)': 'LA'}
odd = collections.Counter()
def load(year):
    out = {}
    with gzip.open(ROOT / f'data/csab-{year}-last.csv.gz', 'rt') as f:
        for r in csv.DictReader(f):
            closing, quota = rank(r['Closing Rank']), QUOTA.get(r['Quota'], r['Quota'])
            if not closing or re.search('Architecture|Planning', r['Academic Program Name']): continue
            if quota not in QUOTAS or r['Seat Type'] not in SEATS: odd[r['Quota'], r['Seat Type']] += 1; continue
            out[short(r['Institute']), *course(r['Academic Program Name']), quota, r['Seat Type'], int(r['Gender'].startswith('Female'))] = closing
    return out
if __name__ == '__main__':
    d = json.loads((ROOT / 'public/data/josaa.json').read_text()); years = [load(y) for y in (2026, 2025, 2024)]
    keys = [(d['institutes'][r[0]][0], *d['courses'][r[1]][:2], d['quotas'][r[2]], d['seats'][r[3]], r[4]) for r in d['rows']]
    rows = [[i, *(y.get(k, 0) for y in years)] for i, k in enumerate(keys) if any(k in y for y in years)]
    (ROOT / 'public/data/csab.json').write_text(json.dumps(rows, separators=(',', ':')))
    print(len(rows), 'seats;', 'matched by year', [f'{sum(k in y for k in keys)} of {len(y)}' for y in years], 'not understood', dict(odd))
    if '-v' in sys.argv: print(*sorted({k[0] for k in years[0]} - {k[0] for k in keys}), sep='\n'); print(*sorted(k for k in years[0] if k not in set(keys))[:15], sep='\n')
