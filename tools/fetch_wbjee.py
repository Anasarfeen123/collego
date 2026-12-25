"""Saves West Bengal's official opening and closing ranks, every round, as CSV.

    python3 tools/fetch_wbjee.py YEAR...

The board links one table for each year from https://wbjeeb.nic.in/ewbjee/. Only WBJEE seats are kept, because the others go by JEE Main rank.
"""
import csv, gzip, html, http.cookiejar, io, pathlib, re, sys, time, urllib.request
ROOT = pathlib.Path(__file__).parent.parent
web = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar())); web.addheaders = [('User-Agent', 'Mozilla/5.0 (cutoff data import)')]
get = lambda u: web.open(u, timeout=120).read().decode('utf8', 'replace')
clean = lambda s: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s))).strip()
index = get('https://wbjeeb.nic.in/ewbjee/')
for year in sys.argv[1:]:
    url = html.unescape(re.search(rf'ORCR WBJEEB {year} Counselling.{{0,900}}?href="(https://admissions\.nic\.in[^"]+)"', index, re.S)[1]); time.sleep(2); page = get(url)
    rows = [[clean(c) for c in re.findall(r'<td[^>]*>(.*?)</td>', r, re.S)] for r in re.findall(r'<tr[^>]*>(.*?)</tr>', page, re.S)]; rows = [r[1:] for r in rows if len(r) == 10]
    print(year, len(rows), 'rows;', *({r[i] for r in rows} for i in (0, 3, 4, 5, 6)), sep='\n  ')
    text = io.StringIO(); w = csv.writer(text, lineterminator='\n'); w.writerow('round college course stream quota category first last'.split())
    w.writerows([r[0][-1], r[1], r[2], r[3], r[5], r[6], r[7], r[8]] for r in rows if 'WBJEE' in r[4])
    (ROOT / f'data/wbjee-{year}.csv.gz').write_bytes(gzip.compress(text.getvalue().encode(), mtime=0))
