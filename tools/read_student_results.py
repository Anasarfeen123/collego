"""Saves what students reported for a year into data/students-YEAR.csv, to compare with the official figures once they're out.

    python3 tools/read_student_results.py 2027

It only asks for what any visitor can see: rounded figures from 5 or more people. No one's own result is ever downloaded.
"""
import csv, json, re, sys, urllib.request
from pathlib import Path

ROOT = Path(__file__).parent.parent
config = (ROOT / 'public/config.js').read_text()
URL, KEY = (re.search(rf"{name} = '([^']*)'", config)[1] for name in ('SUPABASE_URL', 'SUPABASE_KEY'))
EXAMS = ['main', 'advanced', 'neet', 'kcet', 'comedk', 'mht', 'tnea', 'keam', 'wbjee']


def ask(name, **body):
    request = urllib.request.Request(f'{URL}/rest/v1/rpc/{name}', json.dumps(body).encode(), {'apikey': KEY, 'content-type': 'application/json'})
    with urllib.request.urlopen(request, timeout=20) as reply:
        return json.load(reply)


def shifts(year):
    """The live year's shifts, from the dates in check.js."""
    text = (ROOT / 'public/check.js').read_text()
    if int(re.search(r'year: (\d{4})', text)[1]) != year:
        return [k for k in json.loads((ROOT / 'public/data/marks.json').read_text())['shifts'] if k.startswith(f'{year}-')]
    days = re.search(r"days: \{(.*?)\},\n", text)[1]
    return [f'{year}-{m}-{int(d):02}-{n}' for m, list_ in re.findall(r"'(\d\d)': \[([\d, ]+)\]", days) for d in list_.split(',') for n in (1, 2)]


if __name__ == '__main__':
    if len(sys.argv) != 2 or not sys.argv[1].isdigit():
        sys.exit(__doc__)
    if not URL:
        sys.exit("Sign-in isn't set up yet, so there are no student results. See supabase/README.md.")
    year, rows = int(sys.argv[1]), []
    for exam in EXAMS:
        for shift in ['', *(shifts(year) if exam == 'main' else [])]:
            rows += [[exam, shift, b['kind'], b['starts'], b['width'], b['people'], b['low'], b['middle'], b['high']] for b in ask('student_bands', p_exam=exam, p_year=year, p_shift=shift)]
    rows += [['vit', '', f"{s['campus']}, {s['branch']}, category {s['category']}", '', '', s['people'], '', s['middle'], s['high']] for s in ask('vit_seats', p_year=year)]
    out = ROOT / f'data/students-{year}.csv'
    with out.open('w', newline='') as f:
        csv.writer(f).writerows([['exam', 'shift', 'kind', 'starts', 'width', 'people', 'low', 'middle', 'high'], *rows])
    print(len(rows), 'rows in', out.relative_to(ROOT))
