"""Reads the 2026 state NEET allotment lists into the last rank at each college. Needs pdftotext (poppler).

    python3 -I tools/read_state_neet.py maharashtra-round-2.pdf maharashtra-seats.pdf karnataka-medical.pdf karnataka-dental.pdf data/neet-state-2026.csv

The lists name every candidate, so never add them to the repo. Only the last All India rank for each college and kind of seat is written out.
"""
import collections, csv, re, subprocess, sys
mh, seats, ka_med, ka_den, out = sys.argv[1:]
text = lambda pdf, how: subprocess.run(['pdftotext', how, pdf, '-'], capture_output=True, text=True, check=True).stdout
tidy = lambda t: re.sub(r'\s+', ' ', t).strip(' ,')
last, taken = collections.defaultdict(int), collections.Counter()
def add(*key, rank): last[key] = max(last[key], rank); taken[key] += 1

# Maharashtra: full names and kinds are in the seat list, by the same college codes.
names, kind, heads = {}, '', set()
for line in text(seats, '-layout').splitlines():
    if m := re.match(r'\s*(\S.*?)\s*COLLEGES?[^:]*:\s*(?:MBBS|BDS)', line): kind = m[1]; heads.add(kind)
    if m := re.match(r'\s*\d+\s+(\d{4})\s+(\S.*?)\s{2,}', line): names[m[1]] = (tidy(m[2]), 'Private' if kind.startswith('PVT') else 'Government')
MH = {f'{c}{w}': (c, bool(w)) for c in ('OPEN', 'OBC', 'SEBC', 'EWS', 'SC', 'ST', 'VJA', 'NTB', 'NTC', 'NTD') for w in ('', '(W)')}
lost = collections.Counter(); rows = 0
for line in text(mh, '-layout').splitlines():
    m = re.match(r'\s*\d+\s+(\d+)\s+\d{10}\s', line); k = re.search(r'\s(\d{4}):\s*(.+?)(?:\((?:Ret|No )[^)]*\))?\s*$', line)
    if not m or not k: continue
    rows += 1; seat = MH.get(re.sub(r'\s', '', line[84:k.start()]))
    if not seat: continue
    if k[1] not in names: lost[k[1]] += 1; continue
    add('Maharashtra', 'BDS' if k[1][0] == '2' else 'MBBS', k[1], *names[k[1]], seat[0], 'women' if seat[1] else '', '', rank=int(m[1]))
print('Maharashtra', rows, 'allotted; colleges not in the seat list', dict(lost), 'headings', heads)

# Karnataka: a row can run over several lines, so read it as one piece.
ROW = re.compile(r'(?:^|\n)\d+ (\d+) ([MD]\d{3}[A-Z]{2})\s(.*?)\s(MBBS|BDS)-([A-Z]+)\.?\s(\S+)\s(\d+)\s(\w+)', re.S); kinds = collections.Counter(); full = collections.defaultdict(collections.Counter); found = []
for pdf in (ka_med, ka_den):
    t = text(pdf, '-raw'); n = len(re.findall(r'\n\d+ \d+ [MD]\d{3}[A-Z]{2}\b', t)); got = ROW.findall(t); print('Karnataka', len(got), 'of', n, 'rows read'); found += got
for rank, code, name, course, how, seat, fee, status in found: kinds[how, seat] += 1; full[code][tidy(name)] += 1
KA = {**{f'{g}G': g for g in ('1', '2A', '2B', '3A', '3B', 'ST')}, **{f'S{i}G': f'S{i}' for i in range(1, 5)}, 'GM': 'GM', 'GMP': 'GMP', 'OPN': 'OPN'}
for rank, code, name, course, how, seat, fee, status in found:
    if how in ('GOVT', 'PRIV') and (g := KA.get(seat)): add('Karnataka', course, code, full[code].most_common(1)[0][0], 'Government' if how == 'GOVT' else 'Private', g, '', fee, rank=int(rank))
print(kinds.most_common(60))
with open(out, 'w', newline='') as f:
    w = csv.writer(f); w.writerow(['state', 'course', 'code', 'college', 'kind', 'seat', 'women', 'fee', 'rank']); w.writerows([*k, r] for k, r in sorted(last.items()))
print(len(last), 'last ranks,', len({k[2] for k in last}), 'colleges')
gov = max(r for k, r in last.items() if k[:2] == ('Maharashtra', 'MBBS') and k[4] == 'Government' and k[5] == 'OPEN' and not k[6]); print('Maharashtra open government MBBS closed at', gov)
