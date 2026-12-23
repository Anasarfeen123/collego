"""What the COMEDK and MHT CET builds share: how far closing ranks move in a year, and a fair test of that on 2026."""
import collections
STEPS = 50
BANDS = [('safe', .9), ('good', .6), ('close', .3), ('reach', .08)]
def spread(v): v = sorted(v); return [round(v[round(i / STEPS * (len(v) - 1))], 3) for i in range(STEPS + 1)]
def moves(seats, years, kind):
    out = collections.defaultdict(list)
    for y in years:
        for seat, rank in seats[y].items():
            if seat in seats[y + 1]: out[kind(seat, rank)].append(seats[y + 1][seat] / rank)
    assert all(len(v) >= 30 for v in out.values()), {k: len(v) for k, v in out.items()}
    return {k: spread(v) for k, v in sorted(out.items())}
def stayed(s, need):
    if need <= s[0]: return 1
    if need > s[-1]: return 0
    i = next(i for i, v in enumerate(s) if v >= need); part = 0 if s[i] == s[i - 1] else (need - s[i - 1]) / (s[i] - s[i - 1])
    return 1 - (i - 1 + part) / (len(s) - 1)
def test(seats, kind):
    """Learns from 2024 to 2025, then says how often each group of 2025 seats really stayed open in 2026."""
    m = moves(seats, [2024], kind); got = collections.defaultdict(list)
    for seat, rank in seats[2025].items():
        if seat not in seats[2026] or kind(seat, rank) not in m: continue
        for k in range(-30, 31):  # ranks from about a fifth of the closing rank to five times it
            need = 1.055 ** k; p = stayed(m[kind(seat, rank)], need); band = next((b for b, f in BANDS if p >= f), None)
            if band: got[band].append(seats[2026][seat] >= rank * need)
    return {b: f'{sum(v) / len(v):.0%} of {len(v):,}' for b, v in got.items()}
