"""Reads one COMEDK engineering cut-off PDF into a CSV: code,college,seat,course_code,course,rank.

    python3 -I tools/read_comedk.py ranks.pdf out.csv      (needs: pip install pdfplumber)

The PDFs are on https://www.comedk.org/counselling-document-2026 and the pages for earlier years. Every page is one drawn table.
"""
import csv, re, sys
import pdfplumber
clean = lambda s: re.sub(r'\s+', ' ', s or '').strip()
out, odd = [], 0
with pdfplumber.open(sys.argv[1]) as pdf:
    for page in pdf.pages:
        heads = None
        for table in page.extract_tables():
            for row in table:
                row = [clean(c) for c in row]
                if 'College Name' in row: heads = row; continue
                if not heads or not re.fullmatch(r'E\d{3}', row[0]): continue
                seat = row[heads.index('Seat Category')]
                if seat not in ('GM', 'KKR'): odd += 1; continue
                for head, value in zip(heads[3:], row[3:]):
                    if not value: continue
                    m = re.match(r'([A-Z]{2,4}\d?)\s*-\s*(.+)', head); value = value.replace(' ', '').replace(',', '')
                    if not m or not value.isdigit(): odd += 1; print('odd:', page.page_number, head, value); continue
                    out.append([row[0], row[1], seat, m[1], m[2], int(value)])
        page.close()
with open(sys.argv[2], 'w', newline='') as f: w = csv.writer(f, lineterminator='\n'); w.writerow(['code', 'college', 'seat', 'course_code', 'course', 'rank']); w.writerows(out)
print(sys.argv[1], len(out), 'ranks,', len({r[0] for r in out}), 'colleges,', len({r[3] for r in out}), 'courses,', odd, 'odd')
