"""Reads the marks at each rank out of an IIT's JEE Advanced report.

    pdftotext -layout 2026.pdf 2026.txt        # reports are at https://jeeadv.ac.in/reports/YEAR.pdf
    python3 tools/read_jeeadv.py 2026.txt 2026 >> data/marks-jee-advanced.csv

Only the totals in sections 6.7 to 6.12 are read. The report also names students; none of that is kept.
"""
import re
import sys

LISTS = {'6.8': 'CRL', '6.9': 'EWS', '6.10': 'OBC-NCL', '6.11': 'SC', '6.12': 'ST'}
NAMES = {'CRL': 'CRL', 'GEN': 'CRL', 'GEN-EWS': 'EWS', 'OBC-NCL': 'OBC-NCL', 'SC': 'SC', 'ST': 'ST'}


def read(lines):
    found = {name: set() for name in LISTS.values()}
    section = name = None
    for line in lines:
        heading = re.match(r'\s*(6\.\d+)\s+[A-Z]', line)
        if heading:
            section = None if '. . .' in line else heading[1]
            continue
        words = line.split()
        if section == '6.7' and words:  # the first and last person on each list
            name = NAMES.get(words[0], name)
            numbers = [int(w) for w in words if w.isdigit()]
            if name and len(numbers) == 5:
                found[name].add((numbers[0], numbers[-1]))
        elif section in LISTS and words and len(words) % 2 == 0 and all(w.isdigit() for w in words):
            numbers = [int(w) for w in words]
            found[LISTS[section]].update(zip(numbers[::2], numbers[1::2]))
    return found


if __name__ == '__main__':
    with open(sys.argv[1], encoding='utf-8', errors='ignore') as file:
        for name, points in read(file).items():
            assert points, f'found nothing for {name}'
            for rank, marks in sorted(points):
                print(f'{sys.argv[2]},{name},{rank},{marks}')
