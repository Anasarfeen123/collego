"""Builds public/data/keam.json from Kerala's own last rank tables.

    python3 tools/build_keam.py

data/keam-*.csv come from the official PDFs through tools/read_keam.py. The fees are from KEAM's notice of 30 June 2026
(https://cee.kerala.gov.in/keam2026/noti_view/87/Upload1), and G.O.(Ms) 513/2026 for the Catholic colleges' group.
"""
import collections, csv, re
from seats_file import ROOT, check, learn, save
SEATS = ['SM', 'EW', 'EZ', 'MU', 'BH', 'LA', 'DV', 'VK', 'KN', 'BX', 'KU', 'SC', 'ST', 'FW']
PLACES = 'Thiruvananthapuram Kollam Pathanamthitta Alappuzha Kottayam Idukki Ernakulam Thrissur Palakkad Malappuram Kozhikode Wayanad Kannur Kasaragod'.split()
NAMES = {'MAC': 'Mar Athanasius College of Engineering, Kothamangalam, Ernakulam', 'TVE': 'College of Engineering Trivandrum (CET), Thiruvananthapuram', 'TCR': 'Government Engineering College, Thrissur', 'KKE': 'Government Engineering College, Kozhikode', 'TRV': 'Government Engineering College, Barton Hill, Thiruvananthapuram', 'KTE': 'Rajiv Gandhi Institute of Technology (Government), Kottayam', 'NSS': 'NSS College of Engineering, Palakkad', 'TKM': 'TKM College of Engineering, Kollam', 'CDT': 'Verghese Kurien Institute of Dairy and Food Technology, Mannuthy, Thrissur', 'CDP': 'College of Dairy Science and Technology, Pookode, Wayanad', 'COU': 'KUFOS School of Ocean Engineering and Underwater Technology, Ernakulam', 'KCT': 'Kelappaji College of Agricultural Engineering and Food Technology, Tavanur, Malappuram',
         'SCT': 'Sree Chitra Thirunal College of Engineering (SCT), Thiruvananthapuram', 'PTA': 'College of Engineering Kallooppara, Pathanamthitta', 'AEC': 'College of Engineering Aranmula, Pathanamthitta', 'KGR': 'College of Engineering Kidangoor, Kottayam', 'TKR': 'College of Engineering Trikaripur, Kasaragod', 'TLY': 'College of Engineering Thalassery, Kannur', 'VDA': 'College of Engineering Vadakara, Kozhikode', 'ADR': 'College of Engineering Adoor, Pathanamthitta', 'CEA': 'College of Engineering Attingal, Thiruvananthapuram', 'CEC': 'College of Engineering Cherthala, Alappuzha', 'CEK': 'College of Engineering Kottarakkara, Kollam', 'CHN': 'College of Engineering Chengannur, Alappuzha', 'KNP': 'College of Engineering Karunagappally, Kollam', 'MNR': 'College of Engineering Munnar, Idukki', 'UCC': 'Calicut University Institute of Engineering and Technology, Malappuram', 'UCE': 'University College of Engineering, Thodupuzha, Idukki',
         'CIM': 'Mentor Academy for Design, Entrepreneurship, Innovation and Technology, Ernakulam', 'CCV': 'MGM Technological Campus, Valanchery, Malappuram', 'NIE': 'Nirmala College of Engineering, Technology and Management, Thrissur', 'MHP': 'ACE College of Engineering, Thiruvananthapuram', 'MCC': 'Musaliar College of Engineering, Thiruvananthapuram', 'STC': 'St. Thomas College of Engineering and Technology, Alappuzha', 'STM': 'St. Thomas College of Engineering and Technology, Kannur', 'STI': 'St. Thomas Institute for Science and Technology, Thiruvananthapuram', 'KMI': 'KMCT Institute of Technology and Management, Kuttippuram, Malappuram', 'KMV': 'KMCT College of Engineering for Emerging Technologies and Management, Vadakara, Kozhikode', 'KMZ': 'KMCT College of Engineering for Emerging Technologies and Management, Kasaragod', 'MES': 'MES College of Engineering, Kuttippuram, Malappuram', 'MEA': 'MEA Engineering College, Perinthalmanna, Malappuram', 'KME': 'KMEA Engineering College, Aluva, Ernakulam',
         'MGE': 'MGM College of Engineering and Technology, Ernakulam', 'SJC': 'St. Joseph\'s College of Engineering and Technology, Palai, Kottayam', 'SNP': 'Sree Narayana Institute of Technology, Adoor, Pathanamthitta', 'PRC': 'Providence College of Engineering, Chengannur, Alappuzha', 'VKE': 'Valia Koonambaikulathamma College of Engineering and Technology, Parippally, Thiruvananthapuram', 'AIK': 'Albertian Institute of Science and Technology, Kochi, Ernakulam', 'CDI': 'College of Dairy Science and Technology, Kolahalamedu, Idukki', 'VIT': 'VISAT Engineering College, Ernakulam'}
def tidy(code, text):
    if code in NAMES: return NAMES[code]
    t = re.sub(r'\s+', ' ', re.sub(r',(?=\S)', ', ', text)).strip(' .').replace('&', 'and').replace('Kozhikkode', 'Kozhikode').replace('Colllege', 'College').replace('John Cox Memorial C S I', 'John Cox Memorial CSI')
    t = re.sub(r'\b([A-Z]) ([A-Z]) ([A-Z]) (?=[A-Z][a-z])', r'\1\2\3 ', t); t = re.sub(r'\b(Of|For|And)\b', lambda m: m[1].lower(), t); return t
COURSES = {'B.Tech. (Agricultural Engg.)': 'Agricultural Engineering', 'B.Tech Agriculture Engineering': 'Agriculture Engineering', 'B.Tech Agricultural Engineering': 'Agriculture Engineering', 'B.Tech. (Agrl. Engg.)': 'Agricultural Engineering', 'Bio Technology and Biochemical Engg.': 'Biotechnology and Biochemical Engineering', 'Bio Technology and Biochemical Engineering': 'Biotechnology and Biochemical Engineering', 'Bio Technology': 'Biotechnology', 'Bio Medical Engineering': 'Biomedical Engineering', 'Dairy Technology.': 'Dairy Technology', 'Electrical & Electronics': 'Electrical and Electronics Engineering', 'Electronics & Communication': 'Electronics and Communication Engineering', 'Electronics & Biomedical Engg': 'Electronics and Biomedical Engineering', 'Mechanical (Automobile)': 'Mechanical Engineering (Automobile)', 'Mechanical Engg. (Automobile)': 'Mechanical Engineering (Automobile)',
           'Naval Arch. & Ship Building Engineering': 'Naval Architecture and Shipbuilding Engineering', 'Naval Architecture & Ship Building Engineering': 'Naval Architecture and Shipbuilding Engineering', 'Polymer Engg.': 'Polymer Engineering', 'Instrumentation & Control Engg.': 'Instrumentation and Control Engineering', 'Computer Science & Engineering (Internet of Things & Cyber Security including Block Chain': 'Computer Science and Engineering (Internet of Things and Cyber Security including Blockchain)', 'Computer Science & Engineering (Internet of Things & Cyber Security including Block Chain)': 'Computer Science and Engineering (Internet of Things and Cyber Security including Blockchain)'}
course = lambda t: COURSES.get(t) or t.replace('&', 'and')
CATHOLIC = set('AIK BJK CMA JEC LMC MCE VJC AJC CCE SHR SJC VML MBT RET'.split()); ALONE = set('JCE MGP NCE SBC FIT KME MUT RIE STC UKP'.split())
IHRD = set('ADR CEC PTA KNP CEA CEK PJR'.split()); COOP = 'DMC'
def fee(code, name):
    """[the most a merit student pays a year, the lower fee where some seats have one]"""
    cs = name.startswith('Computer Science'); plain = name == 'Computer Science and Engineering'; ec = name.startswith('Electronics and Communication')
    if code in ('CDI', 'CDT', 'CDP', 'CDV'): return 8400,
    if code == 'COU': return 66000,
    if code == 'KCT': return 58430 if name == 'Food Technology' else 36000,
    if kinds[code] == 'G': return 8650,
    if code == 'UCK': return 68250, 36750
    if code == 'SCT': return (105530 if cs else 91290 if ec else 87140), 46920
    if code in ('MDL', 'CHN'): return (82688, 49613) if cs or ec else (77175, 44100)
    if code in IHRD: return 71663, 44100
    if code == 'MNR': return (65000, 35000) if cs or name.startswith('Mech') else (35000,)
    if code == 'UCC': return 40000,
    if code == 'UCE': return 50000,
    if code == 'CEM': return 55000 if plain else 45000,
    if code == 'KGR': return (65000, 55000) if plain else (50000 if ec else 45000,)
    if code in ('PRN', 'TLY'): return (80000, 60000) if plain else (60000,)
    if code in ('PRP', 'PEC', 'AEC'): return 45000,
    if code == 'VDA': return (80000, 60000) if plain else (55000 if ec or name == 'Information Technology' else 50000,)
    if code == 'TKR': return (65000, 60000) if plain else (60000 if cs else 55000 if ec else 50000,)
    if code in ('KSD', 'LBT'): return 82700, 49650
    if code in CATHOLIC: return 105525,
    if code in ALONE: return 100500,
    if kinds[code] == 'S' and code != COOP: return 105531, 70355
    return ()
seats = collections.defaultdict(dict); first = {}; names = {}; kinds = {}
for y in (2025, 2026):
    for r in csv.DictReader(open(ROOT / f'data/keam-{y}.csv')):
        if r['seat'] not in SEATS: continue
        s = (r['code'], course(r['course']), r['seat']); n = int(r['rank']); seats[y][s] = max(seats[y].get(s, 0), n)
        if y == 2026:
            names[r['code']] = r['college']; kinds[r['code']] = r['type']
            if r['round'] == '1': first[s] = n
kind = lambda s, r: ('open' if s[2] == 'SM' else 'res') + str(0 if r < 6000 else 1 if r < 20000 else 2)
if __name__ == '__main__':
    pairs = [[(s, a, seats[2026][s]) for s, a in seats[2025].items() if s in seats[2026]]]; check(pairs, kind, lambda s: s[0])
    def place(n): return max(((n.rfind(p), p) for p in PLACES), default=(-1, ''))[1] if any(p in n for p in PLACES) else ''
    colleges = {c: [tidy(c, n), {'G': 'nit', 'N': 'other', 'S': 'iiit'}[kinds[c]], c] for c, n in names.items()}
    for c in colleges.values(): c.append(place(c[0]))
    data = save('keam', SEATS, colleges, seats, first, learn(pairs, kind), fee)
    print('no place:', [c for c in data['colleges'] if not c[3]]); print('no fee:', {data['colleges'][r[0]][0] for r in data['rows'] if len(r) == 3}); n = [c[0] for c in data['colleges']]; print('twice:', {x for x in n if n.count(x) > 1}); print(n); print([c[0] for c in data['courses']])
