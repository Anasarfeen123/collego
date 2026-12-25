"""Reads Tamil Nadu's public allotment lists and keeps only each seat's last rank. No student's row is saved.

    python3 -I tools/read_tnea.py folder      (needs: pip install pdfplumber, and pdftotext)

The folder holds these files from https://static.tneaonline.org/docs/, saved under these names:
    2026-1.pdf 2026-2.pdf 2026-3.pdf   TNEA-2026-ROUND-1-GENERAL-ACADEMIC-PROVISIONAL-ALLOTMENT-LIST.pdf, and 2 and 3
    2025-1.pdf 2025-3.pdf              GENERAL_ACADEMIC_ROUND1_2025.pdf and Round3-gen-allotments.pdf
    vacant.pdf                         TNEA-2026-GENERAL-ACADEMIC-VACANCY-POSITION-AFTER-ROUND-3.pdf
    seats.pdf                          GENERAL_ACADEMIC_SEAT_MATRIX_BEFORE_SPECIAL_RESERVATION_COUNSELLING_2026.pdf
Round 2 of 2025 isn't online, so a 2025 last rank is only known for seats still being filled in round 3.
"""
import csv, pathlib, re, subprocess, sys
import pdfplumber
ROOT = pathlib.Path(__file__).resolve().parent.parent; here = pathlib.Path(sys.argv[1])
ROW = re.compile(r'\s*\d+\s+\d{5,7}\s+[A-Z]+\s+([\d.]+)\s+(\d+)[A-Z]?\s+(\d+)\s+([A-Z0-9]{2})\s+(OC|BC|BCM|MBC|SC|SCA|ST)\s*$')  # tied ranks are written 53A and 53B
def lines(name):
    text = subprocess.run(['pdftotext', '-layout', here / f'{name}.pdf', '-'], capture_output=True, text=True, check=True).stdout; n = 0
    for l in text.split('\n'):
        if m := ROW.match(l): n += 1; yield float(m[1]), int(m[2]), int(m[3]), m[4], m[5]
        elif re.match(r'\s*\d+\s+\d{5,7}\s', l): sys.exit(f'{name}: can\'t read a row')
    print(name, n, 'seats')
def fair(rows):
    """Leaves out the odd row whose rank doesn't fit its mark, like 155 marks at rank 2,21,678, because it would make a seat look easy. A rank that's too good changes nothing."""
    rows = sorted(rows, key=lambda r: -r[0]); ranks = [r[1] for r in rows]; keep = []
    for i, r in enumerate(rows):
        near = sorted(ranks[max(0, i - 25):i + 26]); middle = near[len(near) // 2]
        if r[1] > 300 + middle * 1.1: print('  left out: mark', r[0], 'rank', r[1], 'near', middle)
        else: keep.append(r)
    return keep
marks = {}
for year, rounds in (('2026', '123'), ('2025', '13')):
    last = {}
    for r in rounds:
        for mark, rank, college, branch, seat in fair(lines(f'{year}-{r}')):
            k = (college, branch, seat, r); last[k] = max(last.get(k, 0), rank)
            if year == '2026': marks[mark] = max(marks.get(mark, 0), rank)
    with open(ROOT / f'data/tnea-{year}.csv', 'w', newline='') as f: w = csv.writer(f); w.writerow('college branch seat round rank'.split()); w.writerows((*k, v) for k, v in sorted(last.items()))
# The last rank at each half mark, so nothing points at one person.
steps = {}
for m, r in marks.items(): k = int(m * 2) / 2; steps[k] = max(steps.get(k, 0), r)
with open(ROOT / 'data/tnea-marks-2026.csv', 'w', newline='') as f: w = csv.writer(f); w.writerow(['mark', 'rank']); w.writerows(sorted(steps.items(), reverse=True))
flat = lambda t: re.sub(r'\s+', ' ', t or '').strip(); seats = {}
for name in ('vacant', 'seats'):  # some courses were only added after the seat table came out
    with pdfplumber.open(here / f'{name}.pdf') as pdf:
        for page in pdf.pages:
            for table in page.extract_tables():
                for r in table:
                    if r[0] and r[0].strip().isdigit(): seats[int(r[0]), r[2].strip()] = (flat(r[1]), flat(r[3]))
with open(ROOT / 'data/tnea-courses.csv', 'w', newline='') as f: w = csv.writer(f); w.writerow('college branch name course'.split()); w.writerows((*k, *v) for k, v in sorted(seats.items()))
print(len({k[0] for k in seats}), 'colleges,', len(seats), 'courses')
