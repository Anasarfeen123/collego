"""Builds public/data/marks.json, which turns marks or a percentile into a rank.

Everything comes from official documents:
- JEE Advanced: the marks at every 100th rank, from the IITs' reports (tools/read_jeeadv.py)
- NEET: NTA's "marks obtained at a few selected ranks" and "candidates within the given marks range"
- JEE Main: how many people sat it in either session, from NTA's result notices

The one exception is JEE Main marks to percentile. NTA doesn't publish that, so data/jee-main-shifts.csv holds
estimates made by other people after each result, with who made them. docs/data.md says how far they can be trusted.
"""
import csv
import json
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).parent.parent


def rows(name):
    with open(ROOT / 'data' / name, newline='') as file:
        return list(csv.DictReader(file))


def falling(points, what):
    """Marks must never rise as ranks get later. This is what catches a misread number."""
    points = sorted(points)
    for (r1, m1), (r2, m2) in zip(points, points[1:]):
        assert r1 < r2 and m1 >= m2, f'{what}: rank {r1} has {m1} marks but rank {r2} has {m2}'
    return points


advanced = defaultdict(lambda: defaultdict(list))
for r in rows('marks-jee-advanced.csv'):
    advanced[r['year']][r['list']].append((int(r['rank']), int(r['marks'])))
advanced = {y: {name: falling(p, f'JEE Advanced {y} {name}') for name, p in lists.items()} for y, lists in advanced.items()}

neet = defaultdict(list)
for r in rows('marks-neet-ranks.csv'):
    neet[r['year']].append((int(r['rank']), int(r['marks'])))
total = defaultdict(int)
for r in rows('marks-neet-bands.csv'):  # best marks first, so the running total is the last rank with those marks
    total[r['year']] += int(r['candidates'])
    neet[r['year']].append((total[r['year']], int(r['from'])))
neet = {y: falling(p, f'NEET {y}') for y, p in neet.items()}

main = {}
for r in rows('jee-main-candidates.csv'):
    main[r['year']] = int(r['candidates'])
    # The General cutoff should land on the size of the General list.
    guess, real = (100 - float(r['general_cutoff'])) / 100 * main[r['year']], int(r['general_list']) + int(r['general_pwd_list'])
    print(f"JEE Main {r['year']}: the cutoff gives rank {guess:,.0f}, and {real:,} people made the list ({guess / real - 1:+.2%})")
    assert abs(guess / real - 1) < 0.01

shifts = defaultdict(lambda: defaultdict(list))
for r in rows('jee-main-shifts.csv'):
    shifts[f"{r['date']}-{r['shift']}"][r['source']].append((float(r['percentile']), int(r['marks'])))
for sources in shifts.values():
    for points in sources.values():
        points.sort(reverse=True)
        for i in range(1, len(points)):  # a lower percentile can't need more marks
            points[i] = (points[i][0], min(points[i][1], points[i - 1][1]))
shifts = {key: list(sources.values()) for key, sources in sorted(shifts.items())}
assert len(shifts) == 38, 'there were 19 shifts in each of 2025 and 2026'

# KEA, VIT and COMEDK publish no marks at all, so these are other sites' estimates: the score (a percentage for KCET and VITEEE, marks for COMEDK and MHT CET), and the last rank it might get.
# MindzSpark gives percentiles for MHT CET, so those rows hold the merit number the 2026 cutoff lists print beside that percentile.
estimates = {'kcet': {}, 'vit': {}, 'comedk': {}, 'mht': {}}
for r in rows('marks-estimates.csv'):
    estimates[r['exam']].setdefault(r['source'], []).append((float(r['score']), int(r['rank'])))
for exam, sources in estimates.items():
    for name, points in sources.items():
        assert all(a[0] > b[0] and a[1] < b[1] for a, b in zip(points, points[1:])), f'{exam}, {name}: fewer marks must mean a later rank'
    estimates[exam] = list(sources.values())

out = ROOT / 'public/data/marks.json'
out.write_text(json.dumps({'main': main, 'advanced': advanced, 'neet': neet, **estimates, 'tneaLadder': [[float(r['mark']), int(r['rank'])] for r in csv.DictReader(open(ROOT / 'data/tnea-marks-2026.csv'))], 'mhtLadder': json.loads((ROOT / 'public/data/mht-now.json').read_text())['ladder'], 'shifts': shifts}, separators=(',', ':')) + '\n')
print(f'{out.stat().st_size:,} bytes')
