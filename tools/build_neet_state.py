"""Makes public/data/neet-state.json from data/neet-state-2026.csv, with college names people know."""
import csv, json, pathlib, re
ROOT = pathlib.Path(__file__).parent.parent
MH = dict(line.split('=', 1) for line in '''1101=Grant Medical College|Mumbai
1102=L.T. Medical College (Tilak)|Mumbai
1103=G.S. Medical College|Mumbai
1104=T.N. Medical College (Nair)|Mumbai
1105=K.J. Somaiya Medical College|Mumbai
1108=Terna Medical College|Navi Mumbai
1109=Rajeev Gandhi Medical College|Kalwa, Thane
1110=B.J. Medical College|Pune
1112=MIMER Medical College|Talegaon, Pune
1114=Dr. V.M. Medical College|Solapur
1115=Government Medical College|Miraj
1118=Dr. V.P. Medical College|Nashik
1119=Shree Bhausaheb Hire Medical College|Dhule
1120=ACPM Medical College|Dhule
1132=R.C.S.M. Government Medical College|Kolhapur
1135=Dr. V.V.P.F.'s Medical College|Ahilyanagar
1137=Ashwini Rural Medical College|Solapur
1138=Dr. Ulhas Patil Medical College|Jalgaon
1139=B.K.L. Walawalkar Rural Medical College|Ratnagiri
1140=HBT and Dr. R.N. Cooper Medical College|Juhu, Mumbai
1143=Prakash Institute of Medical Sciences|Islampur, Sangli
1144=SMBT Institute of Medical Sciences|Nashik
1147=Vedanta Medical College|Palghar
1149=Government Medical College|Jalgaon
1150=Government Medical College|Baramati
1151=Government Medical College|Nandurbar
1152=Sindhudurg Shikshan Prasarak Mandal Medical College|Kudal, Sindhudurg
1153=Government Medical College|Alibaug
1154=Government Medical College|Sindhudurg
1155=Government Medical College|Satara
1156=Dr. N.Y. Tasgaonkar Institute of Medical Science|Karjat
1157=Bharatratna Atal Bihari Vajpayee Medical College|Pune
1159=Government Medical College|Ratnagiri
1163=Government Medical College and GT Hospital|Mumbai
1164=Government Medical College|Nashik
1166=Government Medical College|Ambernath
1174=ESIC Medical College|Andheri, Mumbai
1175=Smt. Sakhubai Narayanrao Katkade Medical College|Kopergaon
1221=Government Medical College|Nagpur
1222=Indira Gandhi Medical College|Nagpur
1223=N.K.P. Salve Medical College|Nagpur
1225=Dr. Panjabrao Deshmukh Medical College|Amravati
1226=Shri V.N. Government Medical College|Yavatmal
1234=Government Medical College|Akola
1241=Karmvir M.S. Kannamwar Government Medical College|Chandrapur
1242=Government Medical College|Gondia
1248=Mahatma Gandhi Institute of Medical Sciences|Sevagram, Wardha
1261=Dr. Rajendra Gode Medical College|Amravati
1267=Government Medical College|Amravati
1268=Government Medical College|Bhandara
1269=Government Medical College|Buldhana
1270=Government Medical College|Washim
1276=Malati Multispeciality Hospital and Medical College|Murtizapur, Akola
1327=Government Medical College|Chhatrapati Sambhajinagar
1328=Dr. Shankarrao Chavan Government Medical College|Nanded
1329=S.R.T.R. Medical College|Ambajogai
1330=MIMSR Medical College|Latur
1333=Vilasrao Deshmukh Government Medical College|Latur
1358=Government Medical College|Dharashiv
1360=Government Medical College|Parbhani
1362=Parbhani Medical College and RP Hospital|Parbhani
1365=R.K. Damani Medical College|Chhatrapati Sambhajinagar
1371=Government Medical College|Hingoli
1372=Government Medical College|Jalna
1373=Government Medical College|Gadchiroli
1377=BSP Medical College and Hospital|Chhatrapati Sambhajinagar
2101=Government Dental College|Mumbai
2102=Nair Hospital Dental College|Mumbai
2104=Shri Vasantdada Patil Dental College|Sangli
2105=Mahatma Gandhi Vidya Mandir's Dental College|Nashik
2115=YMT's Dental College|Kharghar, Navi Mumbai
2116=Dr. D.Y. Patil Dental College|Lohegaon, Pune
2117=SMBT Dental College|Sangamner
2118=Pt. Deendayal Upadhyay Dental College|Solapur
2120=Tatyasaheb Kore Dental College|Warananagar, Kolhapur
2121=ACPM Dental College|Dhule
2122=Terna Dental College|Navi Mumbai
2123=MGM's Dental College|Navi Mumbai
2127=Yogita Dental College|Khed, Ratnagiri
2134=Y.C.M. Dental College|Ahilyanagar
2135=SMBT Dental College|Igatpuri, Nashik
2136=Government Dental College|Jalgaon
2207=Government Dental College|Nagpur
2211=V.Y.W.S. Dental College|Amravati
2212=Ranjeet Deshmukh Dental College|Hingna, Nagpur
2229=Dr. R.R. Kambe Dental College|Akola
2230=Swargiya Dadasaheb Kalmegh Smruti Dental College|Nagpur
2313=Government Dental College|Chhatrapati Sambhajinagar
2314=C.S.M.S.S. Dental College|Chhatrapati Sambhajinagar
2325=MIDSR Dental College|Latur
2326=Saraswati Dhanwantari Dental College|Parbhani
2331=Aditya Dental College|Beed
2332=Dr. Hedgewar Smruti Rugna Seva Mandal's Dental College|Hingoli
2333=Nanded Rural Dental College|Nanded'''.splitlines())
# Karnataka prints the address after the name. These are the ones where the first and last parts aren't the name and the city.
KA = dict(line.split('=', 1) for line in '''D104=M.S. Ramaiah University of Applied Sciences, Dental|Bangalore
D111=Dayananda Sagar Dental College|Bangalore
D119=KLE Society's Institute of Dental Sciences|Bangalore
D121=K.G.F. College of Dental Sciences|KGF
D444=HKDET's Dental College|Humnabad, Bidar
D551=Coorg Institute of Dental Sciences|Kodagu
D666=ESIC Dental College|Gulbarga
M023=Adichunchanagiri Institute of Medical Sciences|Bellur, Mandya
M032=Jawaharlal Nehru Medical College|Belgaum
M050=Father Muller Medical College|Mangalore
M061=Jaya Jagadguru Murugharajendra Medical College|Davangere
M062=Shamanur Shivashankarappa Institute of Medical Sciences|Davangere
M065=Srinivasa Institute of Medical Research Center|Mangalore
M074=K.H. Patil Institute of Medical Sciences|Gadag
M076=Karwar Institute of Medical Science|Karwar
M083=Dr. Chandramma Dayananda Sagar Institute of Medical Education|Harohalli
M084=Nandi Medical College and Research Institute|Chikkaballapura
M088=G.R. Medical College|Mangalore
M091=Sri Chamundeshwari Medical College|Channapatna, Ramanagara
M094=PES University Institute of Medical Sciences|Bangalore
M097=Farookh Academy of Medical Education|Mysore
M098=Alva's Institute of Medical Sciences|Dakshina Kannada'''.splitlines())
CITY = {'bangalore': 'Bengaluru', 'gulbarga': 'Kalaburagi', 'kalaburgi': 'Kalaburagi', 'mangalore': 'Mangaluru', 'mysore': 'Mysuru', 'belgaum': 'Belagavi', 'bellary': 'Ballari', 'shimoga': 'Shivamogga', 'bijapur': 'Vijayapura', 'vijayapur': 'Vijayapura', 'hubli': 'Hubballi', 'tumkur': 'Tumakuru', 'chikkaballapura': 'Chikkaballapura', 'chamarajanagar': 'Chamarajanagar'}
def named(code, printed):
    if code in MH: return MH[code].split('|')
    name, place = KA[code[:4]].split('|') if code[:4] in KA else (printed.split(',')[0].strip(), printed.split(',')[-1].strip(' .'))
    key = re.sub(r'\s', '', place).lower(); place = CITY.get(key, place.title() if place.isupper() and len(place) > 3 else place)
    return [re.sub(r'\.(?=[A-Z][a-z])', '. ', name).replace('Sri. ', 'Sri '), place]
SEATS = {'Karnataka': [('GM', 'General merit'), ('1', 'Category 1'), *((c, c) for c in ('2A', '2B', '3A', '3B')), *((f'S{i}', f'SC group {i}') for i in range(1, 5)), ('ST', 'ST'), ('GMP', 'Private seat, Karnataka students'), ('OPN', 'Private seat, any state')],
         'Maharashtra': [(c, {'OPEN': 'Open', 'NTB': 'NT-B', 'NTC': 'NT-C', 'NTD': 'NT-D'}.get(c, c)) for c in ('OPEN', 'OBC', 'SEBC', 'EWS', 'SC', 'ST', 'VJA', 'NTB', 'NTC', 'NTD')]}
out = {s: {'seats': v, 'colleges': [], 'rows': []} for s, v in SEATS.items()}; index = {}
for r in csv.DictReader(open(ROOT / 'data/neet-state-2026.csv')):
    s = out[r['state']]; key = (r['state'], r['code'][:4])
    if key not in index: index[key] = len(s['colleges']); s['colleges'].append(named(r['code'], r['college']))
    s['rows'].append([index[key], int(r['course'] == 'BDS'), [c for c, _ in SEATS[r['state']]].index(r['seat']), int(bool(r['women'])), int(r['fee'] or 0), int(r['rank']), int(r['kind'] == 'Private')])
(ROOT / 'public/data/neet-state.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')))
for s, d in out.items(): print(s, len(d['colleges']), 'colleges', len(d['rows']), 'last ranks')
