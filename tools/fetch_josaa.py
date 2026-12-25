"""Saves JoSAA's or CSAB's official opening and closing ranks as CSV.

    python3 tools/fetch_josaa.py OUT YEAR ROUND [csab]     ROUND may be 'last', and csab means its special rounds after JoSAA
"""
import csv, html, http.cookiejar, re, sys, time, urllib.parse, urllib.request
out, year, rnd = sys.argv[1:4]; csab = sys.argv[4:] == ['csab']
CURRENT = '2026'
if csab: url = 'https://admissions.nic.in/csabspl/Applicant/seatallotmentresult/' + ('currentorcr.aspx' if year == CURRENT else 'openingclosingrankarchieve.aspx')
else: url = 'https://josaa.admissions.nic.in/applicant/' + ('SeatAllotmentResult/CurrentORCR.aspx' if year == CURRENT else 'seatmatrix/openingclosingrankarchieve.aspx')
web = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
web.addheaders = [('User-Agent', 'Mozilla/5.0 (cutoff data import)')]
P = 'ctl00$ContentPlaceHolder1$'
def get(data=None):
    time.sleep(1)
    return web.open(url, urllib.parse.urlencode(data).encode() if data else None, timeout=90).read().decode('utf8', 'replace')
def hidden(page): return {n: html.unescape(v) for n, v in re.findall(r'<input type="hidden" name="([^"]+)"[^>]*?value="([^"]*)"', page)}
def options(page, name):
    m = re.search(r'<select[^>]*name="' + re.escape(P + name) + r'".*?</select>', page, re.S)
    return [v for v in re.findall(r'<option[^>]*value="([^"]*)"', m.group(0))] if m else []
page = get(); chosen = {}
steps = ([('ddlYear', year)] if year != CURRENT else []) + [('ddlroundno', rnd), ('ddlInstype', 'ALL'), ('ddlInstitute', 'ALL'), ('ddlBranch', 'ALL')]
for name, want in steps:
    have = options(page, name)
    if want == 'last': want = max((v for v in have if v.isdigit()), key=int)
    if want not in have: sys.exit(f'{name}: {want} not in {have[:12]}')
    if name == 'ddlroundno': print(year, 'round', want, 'of', have)
    chosen[P + name] = want
    page = get({**hidden(page), **chosen, '__EVENTTARGET': P + name, '__EVENTARGUMENT': ''})
seat = 'ddlSeattype' if options(page, 'ddlSeattype') else 'ddlSeatType'
have = options(page, seat)
if 'ALL' in have: chosen[P + seat] = 'ALL'
elif not csab: sys.exit(f'seat types {have}')  # CSAB's form doesn't ask
page = get({**hidden(page), **chosen, P + 'btnSubmit': 'Submit'})
clean = lambda s: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s))).strip()
rows = [[clean(c) for c in re.findall(r'<t[dh][^>]*>(.*?)</t[dh]>', r, re.S)] for r in re.findall(r'<tr[^>]*>(.*?)</tr>', page, re.S)]
rows = [r for r in rows if len(r) == 7]
print(len(rows) - 1, 'rows', rows[:2])
csv.writer(open(out, 'w', newline='')).writerows(rows)
