"""Reads one Maharashtra CAP engineering cutoff PDF into a CSV.

    python3 -I tools/read_mhtcet.py round.pdf out.csv.gz      (needs pdftotext, from poppler)

The PDFs are linked from https://fe2026.mahacet.org/. Each number sits under its seat type, with the percentile below it.
Only stage I is kept: in later stages an empty seat has already been passed to another category.
scope is who the seat is for: h for the college's own university area, o for everywhere else, s for the whole state.
"""
import csv, gzip, io, re, subprocess, sys
text = subprocess.run(['pdftotext', '-layout', sys.argv[1], '-'], capture_output=True, text=True, check=True).stdout
SCOPE = {'State Level': 's', 'Home University Seats Allotted to Home University Candidates': 'h', 'Other Than Home University Seats Allotted to Home University Candidates': 'h',
         'Home University Seats Allotted to Other Than Home University Candidates': 'o', 'Other Than Home University Seats Allotted to Other Than Home University Candidates': 'o'}
out, bad = [], []
code = college = course = name = home = status = scope = heads = None; want = []
near = lambda x, cols: min(cols, key=lambda c: abs(c[0] - x))
for line in text.replace('\f', '\n').split('\n'):
    s = line.strip()
    if not s: continue
    if m := re.match(r'(\d{4,5}) - (.+)', s): code, college = m[1].zfill(5), m[2]; scope = heads = None; want = []; continue
    if m := re.match(r'(\d{9,10}[A-Z]?) - (.+)', s): course, name = m[1], m[2]; home = scope = heads = None; want = []; continue
    if m := re.match(r'Status: *(.*?)(?: *Home University *: *(.*))?$', s): status, home = re.sub(' +', ' ', m[1]), m[2] or ''; continue  # some rounds leave out the home university
    if s in SCOPE: scope, heads, want = SCOPE[s], None, []; continue
    if 'Seats Allotted to' in s and re.match('(Minority|Maharashtra|All India)', s): scope, heads, want = '', None, []; continue
    if s.startswith('Stage'): heads = [((m.start() + m.end()) / 2, m[0]) for m in re.finditer(r'\S+', line) if m[0] != 'Stage']; want = []; continue
    if not heads: continue
    if want and '(' in s and re.fullmatch(r'(\(\d+(\.\d+)?\)\s*)+', s):
        for m in re.finditer(r'\((\d+(?:\.\d+)?)\)', line):
            w = near((m.start() + m.end()) / 2, want); w[2].append(float(m[1]))
        for x, seat, pct in want:
            if len(pct) != 1: bad.append(s); continue
            if scope: out.append([code, college, course, name, home, status, scope, seat, seats[seat], pct[0]])
        want = []; continue
    m = re.match(r'([IVX]+(?:-[A-Za-z ]+?)?)\s+(?=\d)', s)
    if m:
        want = []; seats = {}
        if m[1] != 'I': continue
        skip = line.index(m[1]) + len(m[1])
        for v in re.finditer(r'\d+', line[skip:]):
            x = skip + (v.start() + v.end()) / 2; c = near(x, heads)
            if c[1] in seats or abs(c[0] - x) > 9: bad.append(s)
            seats[c[1]] = int(v[0]); want.append((x, c[1], []))
with gzip.GzipFile(sys.argv[2], 'wb', mtime=0) as f:
    t = io.TextIOWrapper(f, newline='', encoding='utf-8'); w = csv.writer(t, lineterminator='\n')
    w.writerow('code college course_code course home status scope seat rank percentile'.split()); w.writerows(out); t.flush(); t.detach()
print(sys.argv[1], len(out), 'cutoffs,', len({r[0] for r in out}), 'colleges,', len({r[2] for r in out}), 'courses,', len(bad), 'odd', bad[:3])
