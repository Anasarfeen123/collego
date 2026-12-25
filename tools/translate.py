"""Drafts Hindi, Kannada and Marathi with AI4Bharat's IndicTrans2, for a fluent reader to check.

    uv venv --python 3.12 .venv-translate
    uv pip install --python .venv-translate/bin/python torch --index-url https://download.pytorch.org/whl/cpu   (leave out the address to use a graphics card)
    uv pip install --python .venv-translate/bin/python "transformers>=4.51,<4.54" sentencepiece accelerate IndicTransToolkit "huggingface_hub[cli]"
    .venv-translate/bin/hf auth login                      (after accepting the terms on both models' pages)
    .venv-translate/bin/python tools/translate.py          writes data/translations/hi.csv, kn.csv and mr.csv

Each row has the English, the draft, and the draft turned back into English. Lines marked "yes" under checked are never overwritten.
"""
import csv, html, pathlib, re, sys
ROOT = pathlib.Path(__file__).parent.parent; OUT = ROOT / 'data/translations'
LANGS = {'hi': 'hin_Deva', 'kn': 'kan_Knda', 'mr': 'mar_Deva'}
MODELS = {'out': 'ai4bharat/indictrans2-en-indic-dist-200M', 'back': 'ai4bharat/indictrans2-indic-en-dist-200M'}

def lines():
    """Every piece of text on the page, whole sentences together, with its links left as plain words."""
    page = re.sub(r'<(script|style|svg|datalist)\b.*?</\1>', '', (ROOT / 'public/index.html').read_text(), flags=re.S)
    page = re.sub(r'<p\b.*?</p>', lambda m: re.sub(r'</?(a|b|em|strong|span|small)\b[^>]*>', '', m[0]), page, flags=re.S)
    found = re.findall(r'>([^<>]+)<', page) + re.findall(r'(?:placeholder|aria-label)="([^"]+)"', page)
    return list(dict.fromkeys(t for t in (html.unescape(re.sub(r'\s+', ' ', x)).strip() for x in found) if re.search(r'[a-z]{2}', t)))

def translator(name):
    import torch
    from IndicTransToolkit.processor import IndicProcessor
    from transformers import AutoModelForSeq2SeqLM, AutoTokenizer
    on = 'cuda' if torch.cuda.is_available() else 'cpu'; tok = AutoTokenizer.from_pretrained(name, trust_remote_code=True); ip = IndicProcessor(inference=True)
    model = AutoModelForSeq2SeqLM.from_pretrained(name, trust_remote_code=True, torch_dtype=torch.float16 if on == 'cuda' else torch.float32).to(on).eval()
    def run(texts, src, tgt, size=8):
        done = []
        for i in range(0, len(texts), size):
            batch = tok(ip.preprocess_batch(texts[i:i + size], src_lang=src, tgt_lang=tgt), truncation=True, padding='longest', return_tensors='pt').to(on)
            with torch.no_grad(): out = model.generate(**batch, num_beams=5, max_length=256)
            done += ip.postprocess_batch(tok.batch_decode(out, skip_special_tokens=True, clean_up_tokenization_spaces=True), lang=tgt)
        return done
    return run

if __name__ == '__main__':
    texts = lines(); print(len(texts), 'lines')
    if '--list' in sys.argv: print('\n'.join(texts)); sys.exit()
    # A long paragraph is translated a sentence at a time, then put back together.
    parts = [re.split(r'(?<=[.?!]) (?=[A-Z])', t) for t in texts]; flat = [s for p in parts for s in p]; OUT.mkdir(exist_ok=True)
    forward = translator(MODELS['out']); drafts = {k: forward(flat, 'eng_Latn', code) for k, code in LANGS.items()}; del forward
    backward = translator(MODELS['back'])
    for k, code in LANGS.items():
        back, path = backward(drafts[k], code, 'eng_Latn'), OUT / f'{k}.csv'; kept = {r['english']: r for r in csv.DictReader(open(path))} if path.exists() else {}; i = 0
        with open(path, 'w', newline='') as f:
            w = csv.DictWriter(f, ['english', 'draft', 'back', 'checked']); w.writeheader()
            for t, p in zip(texts, parts):
                row = {'english': t, 'draft': ' '.join(drafts[k][i:i + len(p)]), 'back': ' '.join(back[i:i + len(p)]), 'checked': ''}; i += len(p); w.writerow(kept[t] if kept.get(t, {}).get('checked') == 'yes' else row)
        print(k, path)
