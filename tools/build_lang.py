"""Puts checked translations on the site.

    python3 tools/build_lang.py

A fluent reader opens data/translations/hi.csv (or kn, mr), corrects the "draft" column, and writes yes under "checked".
Only checked rows are used, and a language only shows up in the switch once nine rows in ten are checked.
"""
import csv, json, pathlib, re
ROOT = pathlib.Path(__file__).parent.parent; NAMES = {'hi': 'हिन्दी', 'kn': 'ಕನ್ನಡ', 'mr': 'मराठी'}; ready = {}
for k, name in NAMES.items():
    path = ROOT / f'data/translations/{k}.csv'; out = ROOT / f'public/lang/{k}.json'; out.unlink(missing_ok=True)
    if not path.exists(): print(k, 'has no drafts yet'); continue
    rows = list(csv.DictReader(open(path))); good = {r['english']: r['draft'].strip() for r in rows if r['checked'].strip().lower() == 'yes' and r['draft'].strip()}
    print(k, len(good), 'of', len(rows), 'checked')
    if rows and len(good) >= .9 * len(rows): out.parent.mkdir(exist_ok=True); out.write_text(json.dumps(good, ensure_ascii=False, separators=(',', ':'))); ready[k] = name
p = ROOT / 'public/lang.js'; p.write_text(re.sub(r'export const READY = \{.*?\};', lambda m: f'export const READY = {json.dumps(ready, ensure_ascii=False)};', p.read_text(), count=1)); print('in the switch:', list(ready) or 'none yet')
