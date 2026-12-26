"""Draws public/upi.svg, the QR code on the Support us page, from the UPI ID in public/config.js.

Needs Node.js and segno: uv run --with segno tools/build_upi.py, or pip install segno first.
"""
import subprocess
from pathlib import Path

import segno

PUBLIC = Path(__file__).parent.parent / 'public'
link = subprocess.run(['node', '--input-type=module', '-e', f"import('{(PUBLIC / 'upi.js').as_uri()}').then((m) => process.stdout.write(m.upiLink))"], capture_output=True, text=True, check=True).stdout
if not link:
    raise SystemExit('UPI_ID is empty in public/config.js, so there is nothing to draw.')
segno.make(link, error='m', micro=False).save(PUBLIC / 'upi.svg', border=4, dark='#000', light='#fff', desc=link, xmldecl=False, svgclass=None, lineclass=None, omitsize=True)
print(link)
