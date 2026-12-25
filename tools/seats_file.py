"""What the KEAM and WBJEE builds share: seats over three years in, one small file out."""
import collections, json, pathlib
from build_kcet import field
from states import spread, stayed, BANDS
ROOT = pathlib.Path(__file__).parent.parent
def learn(pairs, kind, middle=True):
    """How far seats move in a year. With only one change to learn from, which way everyone moved says little, so `middle` sets the usual change to none."""
    out = collections.defaultdict(list)
    for year in pairs:
        one = collections.defaultdict(list)
        for seat, a, b in year: one[kind(seat, a)].append(b / a)
        for k, v in one.items():
            if len(v) >= 12: mid = sorted(v)[len(v) // 2] if middle else 1; out[k] += [x / mid for x in v]
    return {k: spread(v) for k, v in sorted(out.items()) if len(v) >= 30}
def check(pairs, kind, code, middle=True):
    """Learns from half the colleges, then says how the other half really turned out, that year's shift included."""
    got = collections.defaultdict(list); half = lambda s, n: sum(map(ord, code(s))) % 2 == n
    for n in (0, 1):
        m = learn([[x for x in year if half(x[0], n)] for year in pairs], kind, middle)
        for seat, a, b in pairs[-1]:
            if half(seat, n) or kind(seat, a) not in m: continue
            for k in range(-30, 31):
                p = stayed(m[kind(seat, a)], 1.055 ** k); band = next((x for x, f in BANDS if p >= f), None)
                if band: got[band].append(b >= a * 1.055 ** k)
    print('In the latest year:', {b: f'{sum(v) / len(v):.0%} of {len(v):,}' for b, v in got.items()})
def save(name, categories, colleges, seats, first, moves, fee=lambda code, course: ()):
    """`colleges` is {code: [name, kind, code, place]}, `seats` is {year: {(code, course, category): last rank}}."""
    keep = sorted({s[:2] for s in seats[2026]}, key=lambda k: (colleges[k[0]][0].lower(), k[1])); codes = sorted({k[0] for k in keep}, key=lambda c: colleges[c][0].lower()); courses = sorted({k[1] for k in keep}); rows = []
    for c, k in keep: rows.append([codes.index(c), courses.index(k), [[i, now, seats[2025].get((c, k, s), 0), seats[2024].get((c, k, s), 0), first.get((c, k, s), 0)] for i, s in enumerate(categories) if (now := seats[2026].get((c, k, s)))], *fee(c, k)])
    data = {'categories': categories, 'colleges': [colleges[c] for c in codes], 'courses': [[c, field(c)] for c in courses], 'moves': moves, 'rows': rows}
    (ROOT / f'public/data/{name}.json').write_text(json.dumps(data, separators=(',', ':'), ensure_ascii=False)); cells = [c for r in rows for c in r[2]]
    print(len(codes), 'colleges,', len(rows), 'courses,', len(cells), 'seats,', sum(1 for c in cells if c[2]), 'with 2025,', sum(1 for c in cells if c[3]), 'with 2024,', sum(1 for r in rows if len(r) > 3 and r[3]), 'with a fee'); print({k: (v[5], v[25], v[45]) for k, v in moves.items()}); return data
