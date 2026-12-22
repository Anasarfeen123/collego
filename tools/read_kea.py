"""Reads one KEA engineering cutoff PDF into a CSV: code,college,course,category,rank.

    python3 -I tools/read_kea.py round.pdf out.csv      (needs: pip install pymupdf)

Long numbers wrap inside their boxes ("124589." then "5"), so each word goes to the row between two
drawn lines and to the column whose heading is nearest.
"""
import bisect, csv, re, sys
import pymupdf

CATEGORY = re.compile(r'(1|2A|2B|3A|3B|SC|ST|S1|S2|S3|S4)[GKR]|GM[KRP]?|NRI|OPN|OTH')
out, code, college, columns, bad, last = [], None, None, None, 0, None
for page in pymupdf.open(sys.argv[1]):
    turn = page.rotation_matrix
    words = sorted((*(pymupdf.Rect(w[:4]) * turn), w[4]) for w in page.get_text('words'))
    edges = set()
    for d in page.get_drawings():
        for i in d['items']:
            box = pymupdf.Rect(i[1], i[2]) if i[0] == 'l' else pymupdf.Rect(i[1]) if i[0] == 're' else None
            if box is None: continue
            box = box * turn
            if box.width > 15: edges |= {round(box.y0, 1), round(box.y1, 1)}
    edges |= {w[1] - 1 for w in words if w[4] == 'College:'}  # the row above a college's title has no line under it
    lines = []
    for y in sorted(edges):
        if not lines or y - lines[-1] > 3: lines.append(y)
    # The last row has no line under it, so stop where the footer starts.
    foot = min([w[1] for w in words if w[4] in ('Generated', 'abbreviation:')] or [1e9])
    words = [w for w in words if w[1] < foot - 1]
    rows = {}
    for x0, y0, x1, y1, text in words: rows.setdefault(bisect.bisect(lines, (y0 + y1) / 2), []).append((x0, y0, x1, y1, text))
    for n in sorted(rows):
        row = sorted(rows[n], key=lambda w: (round(w[1]), w[0]))
        text = ' '.join(w[4] for w in row)
        title = re.search(r'College:\s*(E\d{3})\s*(.*)', text)
        if title: code, college = title[1], title[2].split('Course Name')[0].strip()
        heads = [w for w in row if CATEGORY.fullmatch(w[4])]
        if len(heads) > 20: columns = [((w[0] + w[2]) / 2, w[4]) for w in sorted(heads)]; continue
        if title or not columns or not code: continue
        gap = columns[1][0] - columns[0][0]; left = columns[0][0] - gap * .75
        cells, name = {}, []
        for w in row:
            middle = (w[0] + w[2]) / 2
            if middle < left or not re.search(r'[\d-]', w[4]): name.append(w[4]); continue
            cells.setdefault(min(columns, key=lambda c: abs(c[0] - middle))[1], []).append(w[4])
        if not cells: continue
        course = ' '.join(name)
        for category, parts in cells.items():
            value = ''.join(parts)
            if set(value) <= {'-'}: continue
            if not course or not re.fullmatch(r'\d{1,6}(\.\d+)?', value): bad += 1; print('odd', page.number + 1, code, course[:40], category, value, file=sys.stderr); continue
            out.append([code, college, course, category, value])
with open(sys.argv[2], 'w', newline='') as f:
    w = csv.writer(f); w.writerow(['code', 'college', 'course', 'category', 'rank']); w.writerows(out)
print(sys.argv[1].split('/')[-1], len(out), 'cutoffs,', len({r[0] for r in out}), 'colleges,', len({(r[0], r[2]) for r in out}), 'courses,', bad, 'not read')
