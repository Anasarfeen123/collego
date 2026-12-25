"""Looks for next year's exams on the official sites. .github/workflows/watch.yml runs it every day and opens a GitHub issue for anything new.
When a page says something it didn't before, like a changed date, the issue gets a comment, even if it's closed.

    python3 tools/watch_exams.py            what it can see today
    python3 tools/watch_exams.py --json     the same, for the workflow

The next year is worked out from the data the site already has, so it moves on by itself after each update.
"""
import html, json, pathlib, re, sys, urllib.request
ROOT = pathlib.Path(__file__).parent.parent
MARKS = json.loads((ROOT / 'public/data/marks.json').read_text())
NEXT = max(int(y) for k in ('main', 'advanced', 'neet') for y in MARKS[k]) + 1
SITES = {
    'JEE Main': ['https://jeemain.nta.nic.in/'],
    'JEE Advanced': ['https://jeeadv.ac.in/'],
    'JoSAA counselling': ['https://josaa.nic.in/'],
    'CSAB special rounds': ['https://csab.nic.in/'],
    'NEET': ['https://neet.nta.nic.in/'],
    'NEET counselling': ['https://mcc.nic.in/ug-medical-counselling/'],
    'KCET': ['https://cetonline.karnataka.gov.in/kea/'],
    'VITEEE': ['https://viteee.vit.ac.in/'],
    'COMEDK': ['https://www.comedk.org/'],
    'TNEA': ['https://www.tneaonline.org/'],
    'KEAM': ['https://cee.kerala.gov.in/'],
    'WBJEE': ['https://wbjeeb.nic.in/wbjee/'],
    'MHT CET': ['https://cetcell.mahacet.org/'],
    'MHT CET counselling': ['https://fe{year}.mahacet.org/StaticPages/HomePage'],  # a new address every year, there from about June
}
# KEA's and the CET Cell's pages list every exam they run, so only these count.
ONLY = {'KCET': r'UGCET|KCET|engineering', 'MHT CET': r'MHT|engineering|B\.? ?Tech|technical education|all CET|various CET|commencement'}
IGNORE = re.compile(r'copyright|©', re.I)
# The furthest stage a notice shows. Each stage is reported once.
STAGES = [('cutoffs', r'cut-?\s?off|opening (and|&|-) closing|closing rank|orcr|final (seat )?allot|round\s*-?\s*[3-6].*(result|allot)', 'Closing ranks may be out. Follow "Update it for a new year" in the README.'),
          ('results', r'result|score\s?card|rank list|percentile|nta score', 'Results may be out. Check for marks and ranks to add to data/marks-*.csv.'),
          ('dates', r'regist|application|apply|schedule|time\s?table|exam date|commencement|admit card|hall ticket', 'Dates may be out or changed. Compare them with public/exams.js and change CHECKED.'),
          ('announced', r'', 'The exam has been announced. Add its dates to public/exams.js and change CHECKED.')]

def notices(url):
    request = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (exam notice check)'})
    page = urllib.request.urlopen(request, timeout=40).read(3_000_000).decode('utf8', 'replace')
    page = re.sub(r'(?is)<(script|style|option)\b.*?</\1>', ' ', page)
    for part in re.split(r'(?i)</?(?:a|li|p|h\d|div|td|tr|br|span|marquee|title)\b[^>]*>', page):
        text = re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', part))).strip()
        if 8 < len(text) < 300: yield text

def look(url, year, only=''):
    """The notices that name next year's exam, sorted into stages."""
    found = {}
    # "2026-27" is an academic year, so it doesn't count as 2027.
    for text in dict.fromkeys(notices(url)):
        if not re.search(rf'(?<![\d/.-]){year}(?!\d)', text) or re.search(rf'\d{{1,2}}[./-]\d{{1,2}}[./-]{year}', text): continue
        if IGNORE.search(text) or not re.search(only, text, re.I): continue
        stage = next(s for s, words, _ in STAGES if re.search(words, text, re.I)); found.setdefault(stage, []).append(text)
    return found

if __name__ == '__main__':
    year = int(next((a for a in sys.argv[1:] if a.isdigit()), NEXT)); out, failed = [], []
    for exam, urls in SITES.items():
        for url in urls:
            try: found = look(url.format(year=year), year, ONLY.get(exam, ''))
            except Exception as e:
                if '{year}' in url: continue  # not made yet
                failed.append(f'{exam}: {type(e).__name__} {str(e)[:80]}'); continue
            for stage, _, todo in STAGES:
                if stage in found: out.append({'title': f'{exam} {year}: {stage}', 'body': '\n'.join([todo, '', f'Seen on {url.format(year=year)}:', '', *(f'- {t}' for t in found[stage][:40])]), 'notices': found[stage][:40], 'site': url.format(year=year)})
    if '--json' in sys.argv: print(json.dumps({'found': out, 'failed': failed}))
    else:
        print('Looking for', year)
        for o in out: print('\n##', o['title']); print(o['body'])
        for f in failed: print('\nCouldn\'t read', f)
