"""Reads one of MCC's NEET UG allotment PDFs into a CSV of the seats given out in that round. Needs PyMuPDF.

    python3 tools/read_mcc.py allotment.pdf out.csv

Each table cell in these PDFs is drawn as its own box, so words are matched to boxes, not guessed from spacing.
Only the rank and the seat are kept.
"""
import csv, multiprocessing as mp, re, sys
import pymupdf

WIDTHS = {8: (1, 2, 3, 4, 5, 7), 12: (0, 5, 6, 7, 8, 11), 13: (1, 6, 7, 8, 9, 12), 16: (0, 9, 10, 11, 12, 15)}  # rank, quota, institute, course, category, remarks

def read(job):
    path, first, last = job
    out, odd = [], []
    doc = pymupdf.open(path)
    for n in range(first, last):
        page = doc[n]
        turn = page.rotation_matrix  # some of these pages are stored sideways
        boxes = sorted({(round(r.y0), round(r.x0), round(r.y1), round(r.x1)) for r in ((d['rect'] * turn).normalize() for d in page.get_drawings()) if r.width > 8 and r.height > 6})
        rows = {}
        for b in boxes: rows.setdefault(b[0], []).append(b)
        words = [(*(pymupdf.Rect(w[:4]) * turn).normalize(), w[4], i) for i, w in enumerate(page.get_text('words'))]
        for y, cells in rows.items():
            if len(cells) not in WIDTHS:
                if len(cells) > 5: odd.append((n + 1, y, len(cells)))
                continue
            inside = [w for w in words if y - 1 <= (w[1] + w[3]) / 2 <= cells[0][2] + 1]
            text = [' '.join(w[4] for w in inside if c[1] <= (w[0] + w[2]) / 2 < c[3]) for c in cells]
            rank, *seat = (text[i] for i in WIDTHS[len(cells)])
            if re.fullmatch(r'\d+(\.\d+)?', rank): out.append([int(float(rank)), *seat])
            elif not re.search(r'[A-Za-z]', rank): odd.append((n + 1, y, rank))
    return out, odd

if __name__ == '__main__':
    path, target = sys.argv[1:3]
    pages = len(pymupdf.open(path)); step = 60
    with mp.Pool(int(sys.argv[3]) if len(sys.argv) > 3 else 4) as pool: parts = pool.map(read, [(path, i, min(i + step, pages)) for i in range(0, pages, step)])
    rows = [r for p in parts for r in p[0]]; odd = [o for p in parts for o in p[1]]
    with open(target, 'w', newline='') as f: csv.writer(f, lineterminator='\n').writerows([['rank', 'quota', 'institute', 'course', 'category', 'remarks'], *rows])
    print(target.rsplit('/', 1)[-1], pages, 'pages', len(rows), 'rows', len(odd), 'odd rows', odd[:4])
