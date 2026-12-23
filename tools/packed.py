"""Saves the two biggest data files small: what a first look needs in one, and the older years in another.

NAME-now.json has 2026's closing ranks as steps from the seat before, and 2025's as the difference from 2026.
NAME-past.json has 2024's and round 1's, as differences too, and is only opened once results are on screen.
unpack() in public/engine.js puts them back together. An empty string means there was no closing rank.
"""
import json, pathlib, zlib
DATA = pathlib.Path(__file__).parent.parent / 'public/data'
def save(name, data):
    """data['rows'] end with a list of [seat, 2026, 2025, 2024, round 1]."""
    now, last, before, first = [], [], [], []
    for *_, cells in data['rows']:
        step = 0
        for _, n, l, b, f in cells:
            now.append(n - step); step = n; last.append(l - n if l else ''); before.append(b - (l or n) if b else ''); first.append(f - n if f else '')
    small = {**data, 'rows': [[*head, [c[0] for c in cells]] for *head, cells in data['rows']], 'now': now, 'last': last}
    key = zlib.crc32(json.dumps([small, before, first]).encode())  # so files from two different builds are never mixed
    for part, d in (('now', {'key': key, **small}), ('past', {'key': key, 'before': before, 'first': first})):
        (DATA / f'{name}-{part}.json').write_text(json.dumps(d, separators=(',', ':'), ensure_ascii=False))
def load(name):
    """The same data as it went in."""
    d, p = (json.loads((DATA / f'{name}-{part}.json').read_text()) for part in ('now', 'past')); assert d.pop('key') == p['key']; at = iter(zip(d.pop('now'), d.pop('last'), p['before'], p['first'])); rows = []
    for *head, seats in d['rows']:
        cells, n = [], 0
        for s in seats: step, l, b, f = next(at); n += step; l = 0 if l == '' else n + l; cells.append([s, n, l, 0 if b == '' else (l or n) + b, 0 if f == '' else n + f])
        rows.append([*head, cells])
    return {**d, 'rows': rows}
