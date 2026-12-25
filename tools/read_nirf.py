"""Reads a saved NIRF ranking page into data/nirf-2025.csv. NIRF's site turns away scripts, so save the page from a browser first.

    python3 -I tools/read_nirf.py data/nirf-2025.csv engineering=page.html medical=page.html dental=page.html
"""
import csv, html, re, sys
out, *pages = sys.argv[1:]; rows = []
for item in pages:
    field, path = item.split('=', 1); t = open(path, encoding='utf-8', errors='replace').read(); t = re.sub(r'\s*(<[^>]*>)\s*', r'\1', t)  # browsers save the same page with different spacing
    t, gone = re.subn(r'<tr[^>]*>(?:(?!</tr>).)*Rank Withdrawn.*?</tr>', '', re.sub(r'<!--.*?-->', '', t, flags=re.S), flags=re.S)  # NIRF took these ranks back
    title = re.search(r'India Rankings (\d{4}):\s*([A-Za-z ]+)', t); assert title and title[2].strip().lower().startswith(field), f'{path} is not the {field} page: {title and title[0]}'
    got = re.findall(r'<td>(IR-[A-Z]-[A-Z]-\w+)</td><td>(.*?)<div.*?</table></div></td><td>(.*?)</td><td>(.*?)</td><td>([\d.]+)</td><td>(\d+)\w*</td>', t, re.S)
    ranks = [int(r[5]) for r in got]; assert ranks == sorted(ranks) and {r[0] for r in got} == set(re.findall(r'<td>(IR-[A-Z]-[A-Z]-\w+)</td>', t)), f'{path}: some rows could not be read'
    rows += [[field, title[1], int(r[5]), r[0], *(html.unescape(re.sub(r'\s+', ' ', x)).strip() for x in r[1:4]), r[4]] for r in got]; print(field, title[1], len(got), 'colleges', f'({gone} withdrawn)' if gone else '')
with open(out, 'w', newline='') as f: w = csv.writer(f); w.writerow('list year rank code name city state score'.split()); w.writerows(rows)
