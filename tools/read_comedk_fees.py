"""Reads COMEDK's seat and fee PDF into a CSV. Needs pdftotext (poppler).

    python3 -I tools/read_comedk_fees.py fees.pdf data/comedk-fees-2026.csv
"""
import csv, re, subprocess, sys
text = subprocess.run(['pdftotext', '-layout', sys.argv[1], '-'], capture_output=True, text=True, check=True).stdout
money, out, odd, above = r'([\d,]+)', {}, [], ''
ROW, COURSE = re.compile(rf'^\s*(E\d{{3}})\s.*?\s{money}\s+(-|{money[1:-1]})\s+{money}\s*$'), re.compile(r'\s([A-Z]{2,3})-(?=\S)')
for line in text.splitlines():
    if not re.match(r'\s*E\d{3}\s', line):
        # A long course name wraps, and then its code is on the line above the figures.
        if line.strip(): above = COURSE.search(line)
        continue
    m, course = ROW.match(line), COURSE.search(line[60:]) or above; above = None
    fees = [int(x.replace(',', '').replace('-', '0')) for x in m.groups()[1:]] if m else []
    # Tuition and other fees have to add up to the total, so a misread line can't get through.
    if not m or not course or fees[0] + fees[1] != fees[2] or fees[2] < 30000: odd.append(line.strip()); continue
    if out.setdefault((m[1], course[1]), fees) != fees: odd.append('twice: ' + line.strip())
with open(sys.argv[2], 'w', newline='') as f:
    w = csv.writer(f); w.writerow(['code', 'course_code', 'tuition', 'other', 'total']); w.writerows([*k, *v] for k, v in sorted(out.items()))
print(len(out), 'courses,', len({k[0] for k in out}), 'colleges,', len(odd), 'lines not read'); print('\n'.join(odd[:25]))
