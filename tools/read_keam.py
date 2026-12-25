"""Reads Kerala's official last rank tables into data/keam-*.csv.

    uv run --no-project --with pdfplumber python tools/read_keam.py FOLDER

FOLDER holds the engineering PDFs from https://www.cee.kerala.gov.in/keam2026/last_rank and /keam2025/last_rank, named 2026-1.pdf, 2026-2.pdf, 2025-1.pdf and 2025-2.pdf.
"""
import csv, pathlib, re, sys
import pdfplumber
ROOT = pathlib.Path(__file__).resolve().parent.parent; here = pathlib.Path(sys.argv[1]); flat = lambda t: re.sub(r'\s+', ' ', t or '').strip()
for year in ('2025', '2026'):
    out = {}
    for r in '12':
        course = heads = None; n = 0
        with pdfplumber.open(here / f'{year}-{r}.pdf') as pdf:
            for page in pdf.pages:
                for table in page.extract_tables():
                    for row in table:
                        cells = [flat(c) for c in row]
                        if len(cells) == 18: cells.pop(1 if not cells[1] else 2)  # some pages have a spare empty column
                        if cells[0] and not any(cells[1:]): course = cells[0]; continue
                        if cells[0].startswith('Name of College'): heads = cells; continue
                        if not re.fullmatch(r'[A-Z]{3}', cells[0]): sys.exit(f'{year}-{r}: can\'t read {cells}')
                        seats = {h: c for h, c in zip(heads[3:-1], cells[3:-1])}; seats |= dict(re.findall(r'([A-Z]{2}):(\d+)', cells[-1]))
                        for s, v in seats.items():
                            if v.isdigit(): out[cells[0], cells[1], cells[2], course, s, r] = int(v); n += 1
                            elif v != '-': sys.exit(f'{year}-{r}: odd rank {v} in {cells}')
        print(year, r, n, 'last ranks')
    with open(ROOT / f'data/keam-{year}.csv', 'w', newline='') as f: w = csv.writer(f, lineterminator='\n'); w.writerow('code college type course seat round rank'.split()); w.writerows((*k, v) for k, v in out.items())
