"""Builds public/data/wbjee.json from West Bengal's own opening and closing ranks.

    python3 tools/build_wbjee.py

data/wbjee-*.csv.gz come from the board's tables through tools/fetch_wbjee.py. Only seats filled by WBJEE rank are used, not the JEE Main ones.
"""
import collections, csv, gzip, re
from seats_file import ROOT, check, learn, save
SEATS = ['AI', 'HS', 'OBC', 'SC', 'ST', 'EWS', 'TFW']; GROUP = {'Open': 'HS', 'Tuition Fee Waiver': 'TFW', 'OBC': 'OBC', 'SC': 'SC', 'ST': 'ST', 'EWS': 'EWS'}
AREAS = {'South 24 Parganas': 'Baruipur|Sonarpur|Budge|24.Parganas|Pailan|Batanagar|Diamond Harbour', 'Kolkata and Howrah': 'Kolkata|Salt Lake|New Town|Garia|Howrah|Dum Dum|Jadavpur|Calcutta', 'North 24 Parganas and Nadia': r'Barasat|Kalyani|Nadia|Sodepur|Agarpara|Madhyamgram|Haringhata|Barrackpore', 'Hooghly': 'Hooghly|Serampore|Mogra|Bainchi|Mankundu', 'Durgapur, Asansol and Bardhaman': 'Durgapur|Asansol|Burdwan|Bardhaman', 'Bankura, Birbhum and Purulia': 'Bankura|Birbhum|Purulia', 'Medinipur and Haldia': 'Medinipur|Haldia|Kolaghat', 'Murshidabad and Malda': 'Murshidabad|Malda|Berhampore', 'North Bengal': 'Siliguri|Jalpaiguri|Cooch|Alipurduar|Darjeeling|North Bengal'}
NAMES = {'ALIPURDUAR GOVERNMENT': 'Alipurduar Government Engineering and Management College', 'Adamas': 'Adamas University, Barasat', 'BRAINWARE': 'Brainware University, Barasat', 'Bidhan Chandra Krishi': 'Bidhan Chandra Krishi Viswavidyalaya, Mohanpur, Nadia', 'Budge Budge': 'Budge Budge Institute of Technology, Budge Budge', 'DARJEELING HILL': 'Darjeeling Hill Institute of Technology and Management', 'Dr.Sudhir': 'Dr. Sudhir Chandra Sur Institute of Technology and Sports Complex, Dum Dum, Kolkata', 'Dr. B. C.': 'Dr. B.C. Roy Engineering College, Durgapur', 'Dream': 'Dream Institute of Technology, Bishnupur, South 24 Parganas', 'Elitte': 'Elitte College of Engineering, Sodepur', 'FACULTY OF TECHNOLOGY, UTTAR': 'Uttar Banga Krishi Viswavidyalaya, Faculty of Technology, Cooch Behar', 'Future Institute of Technology': 'Future Institute of Technology, Garia, Kolkata',
         'Goverment College of Engineering and Leather': 'Government College of Engineering and Leather Technology, Kolkata', 'Govt. College of Engg. & Textile Technology, Berhampore': 'Government College of Engineering and Textile Technology, Berhampore', 'Govt. College of Engineering & Ceramic': 'Government College of Engineering and Ceramic Technology, Kolkata', 'Govt. College of Engineering & Textile Technology, Serampore': 'Government College of Engineering and Textile Technology, Serampore', 'Jalpaiguri Goverment': 'Jalpaiguri Government Engineering College, Jalpaiguri', 'Jis College': 'JIS College of Engineering, Kalyani, Nadia', 'Jis University': 'JIS University, Agarpara', 'Jld': 'JLD Engineering and Management College, Baruipur', 'KINGSTON': 'Kingston College of Advanced Engineering and Management, Barasat', 'Kalyani Goverment': 'Kalyani Government Engineering College, Kalyani, Nadia', 'Jadavpur': 'Jadavpur University, Kolkata',
         'Maulana': 'Maulana Abul Kalam Azad University of Technology (MAKAUT), Haringhata, Nadia', 'Mckv': 'MCKV Institute of Engineering, Liluah, Howrah', 'Imps': 'IMPS College of Engineering and Technology, Malda', 'Nshm': 'NSHM Knowledge Campus, Durgapur', 'Rcc': 'RCC Institute of Information Technology, Kolkata', 'Regent': 'Regent Education and Research Foundation, Barasat', 'SEACOM': 'Seacom Skills University, Birbhum', 'Sanaka': 'Sanaka Educational Trust\'s Group of Institutions, Durgapur', 'Swami Vivekananda University': 'Swami Vivekananda University, Barrackpore', 'TECHNO BENGAL': 'Techno Bengal Institute of Technology, Kolkata', 'TECHNO INSTITUTE': 'Techno Institute of Engineering and Management', 'THE NEOTIA': 'The Neotia University, Diamond Harbour, South 24 Parganas', 'Techno India University': 'Techno India University, Salt Lake, Kolkata', 'Techno Main': 'Techno Main Salt Lake, Kolkata', 'Techno International New': 'Techno International New Town, Kolkata', 'Techno International Bat': 'Techno International Batanagar, South 24 Parganas',
         'UNIVERSITY INSTITUTE': 'University Institute of Technology, Burdwan University, Bardhaman', 'UNIVERSITY OF KALYANI': 'University of Kalyani, Nadia', 'University Of Calcutta': 'University of Calcutta, Kolkata', 'West Bengal University of Animal': 'West Bengal University of Animal and Fishery Sciences, Kolkata', 'Aliah': 'Aliah University, New Town, Kolkata', 'Heritage': 'Heritage Institute of Technology, Kolkata', 'Sister': 'Sister Nivedita University, New Town, Kolkata', 'Haldia': 'Haldia Institute of Technology, Haldia', 'Ghani': 'Ghani Khan Choudhury Institute of Engineering and Technology (GKCIET), Malda', 'Institute of Science and Technology': 'Institute of Science and Technology, Paschim Medinipur'}
tidy = lambda t: next((v for k, v in NAMES.items() if t.startswith(k)), re.sub(r',(?=\S)', ', ', t.replace('&', 'and')).strip())
GOVT = re.compile(r'Government|^Jadavpur|Kalyani, Nadia$|^University of (Calcutta|Kalyani)|MAKAUT|Aliah|Kaji Nazrul|Burdwan University|Krishi|Animal and Fishery|GKCIET|Darjeeling Hill')
def kind(name): return 'nit' if GOVT.search(name) and not name.startswith('JIS') else 'other' if re.search(r'\bUniversity\b', name) else 'iiit'
UP = {'Ai': 'AI', '(Ai)': '(AI)', 'Vlsi': 'VLSI', '(Vlsi': '(VLSI'}
def course(t):
    t = re.sub(r'\s*(-\s*TFW|\(TFW\)|with TFW)\s*$', '', t, flags=re.I); t = re.sub(r'(Engineering)with Tfw$', r'\1', t, flags=re.I); loud = sum(c.isupper() for c in t) > sum(c.islower() for c in t); t = t.replace('&', 'and')
    if loud or 'Petrochem' in t: t = ' '.join(w[0] + w[1:].capitalize() if w[0] == '(' else w.capitalize() for w in t.split())
    t = ' '.join(UP.get(w, w) for w in re.sub(r'\s+', ' ', t).split()); t = re.sub(r'(?<=\s)(And|Of|Including)\b', lambda m: m[1].lower(), t)
    return t.replace('Artificial Intelligence (AI)', 'Artificial Intelligence').replace('Block Chain Technology', 'Blockchain').replace('Tele-Communication', 'Telecommunication').replace('Bio Chemical', 'Biochemical').replace('Petrochem and', 'Petrochemical and').replace('Petro Refinery', 'Petroleum Refinery').replace('Business System', 'Business Systems').strip()
NOT = re.compile(r'^B\.? ?ARCH|^Architecture$', re.I)  # these also need the architecture test
rounds = {y: collections.defaultdict(dict) for y in range(2023, 2027)}; names = {}
for y in rounds:
    for r in csv.DictReader(gzip.open(ROOT / f'data/wbjee-{y}.csv.gz', 'rt')):
        if not r['stream'].startswith('B.E') or NOT.search(r['course']): continue
        seat = 'AI' if r['quota'] == 'All India' and r['category'] == 'Open' else GROUP.get(r['category'])
        if not seat: continue  # West Bengal had two OBC groups before 2026, so those can't be compared with 2026's one
        code = re.sub('[^a-z]', '', r['college'].lower()); s = (code, course(r['course']), seat); n = int(float(r['last'])); rounds[y][s][r['round']] = max(rounds[y][s].get(r['round'], 0), n)
        if y == 2026: names[code] = r['college']
seats = {y: {s: max(v.values()) for s, v in d.items()} for y, d in rounds.items()}; first = {s: v['1'] for s, v in rounds[2026].items() if '1' in v}
size = lambda s, r: ('open' if s[2] in ('AI', 'HS') else 'res') + str(0 if r < 8000 else 1 if r < 30000 else 2)
def pairs(y):
    """The same rounds on both sides, because some years had fewer."""
    both = {r for v in rounds[y].values() for r in v} & {r for v in rounds[y + 1].values() for r in v}; top = lambda v: max((n for r, n in v.items() if r in both), default=0)
    return [(s, a, b) for s, v in rounds[y].items() if s in rounds[y + 1] and (a := top(v)) and (b := top(rounds[y + 1][s]))]
if __name__ == '__main__':
    both = [pairs(y) for y in range(2023, 2026)]; print([(len(p), sorted(b / a for _, a, b in p)[len(p) // 2]) for p in both]); [check(both[:n], size, lambda s: s[0], False) for n in (1, 2, 3)]
    def area(n): return next((a for a, p in AREAS.items() if re.search(p, n, re.I)), '')
    colleges = {c: [n := tidy(t), kind(n), '', area(n)] for c, t in names.items()}
    data = save('wbjee', SEATS, colleges, seats, first, learn(both, size, False))
    for c in data['colleges']: print(c)
    print([c[0] for c in data['courses']])
