"""Builds a page of its own for every exam, like public/jee-main/index.html, and the sitemap.

    python3 tools/build_pages.py

They're all public/index.html with that exam's part showing, its own title for search and sharing, and its own questions.
Change public/index.html or the words below, then run this. Never edit the pages it makes.
"""
import html, json, pathlib, re
PUBLIC = pathlib.Path(__file__).parent.parent / 'public'; SITE = 'https://anasarfeen123.github.io/collego/'
SAFE = ('What do Safe, Good chance and Reach mean?', 'They say how often seats like that one stayed open to a rank like yours a year later. Safe means it nearly always did, and Reach means it seldom did. How each exam tested is on the <a href="#about">About page</a>.')
FAIR = ('What do Safe, Fair chance and Reach mean?', 'They say how often seats like that one stayed open to a rank like yours a year later. Safe means it usually did, and Reach means it seldom did. Cutoffs here swing a lot from year to year, so a fair chance is closer to an even one. How each exam tested is on the <a href="#about">About page</a>.')
PAGES = {
    'main': ('jee-main', 'JEE Main college predictor: NITs, IIITs and more', 'Enter your JEE Main rank, percentile or marks and see which NITs, IIITs and other colleges it could get you, from three years of JoSAA closing ranks.', [
        ('How close is the rank from my marks?', 'Pick your shift and you\'ll get a range, because the same marks are worth more in a hard shift. A percentile gives a much closer rank. NTA doesn\'t publish marks for each shift, so nobody can tell you exactly before your result.'), SAFE,
        ('Should I use my common rank or my category rank?', 'Both, if you have them. Open seats go by common rank and reserved seats go by category rank. Your scorecard shows both.'),
        ('Why does my home state matter?', 'NITs keep half their seats for students who passed Class 12 in that state, and those seats have their own closing ranks.'),
        ('Can a JEE Main rank get me into an IIT?', 'No. IITs only use JEE Advanced ranks. JEE Main decides whether you can sit JEE Advanced.')]),
    'advanced': ('jee-advanced', 'JEE Advanced college predictor: every IIT course', 'Enter your JEE Advanced rank or marks and see which courses at the 23 IITs it could get you, from three years of JoSAA closing ranks.', [
        ('How good is the rank from my marks?', 'It comes from the IITs\' own reports, which list the marks at every 100th rank. The paper changes every year, so treat it as a guide until your result is out.'), SAFE,
        ('Which rank should I use?', 'Use your common rank for open seats and your category rank for reserved ones. If you have both, add both.'),
        ('Do IITs have home state seats?', 'No. Everyone in India competes for the same IIT seats, though some are only for women.')]),
    'neet': ('neet', 'NEET college predictor: MBBS and BDS seats', 'Enter your NEET rank or marks and see which medical and dental colleges it could get you, from three years of official MCC all India results.', [
        ('Which seats are these?', 'All India seats: 15% of seats at government colleges, all seats at AIIMS, JIPMER and central universities, and deemed universities. Your state fills the rest of its government seats separately, often at later ranks.'), FAIR,
        ('Why do 2025 and 2026 give such different ranks for the same marks?', 'The papers were very different, so the same marks were worth far more in 2025. That\'s why we show both years.'),
        ('Do private seats cost more?', 'Yes, usually far more than government ones. Check the college\'s fee before you put it on your list.')]),
    'kcet': ('kcet', 'KCET college predictor: engineering in Karnataka', 'Enter your KCET rank, or your KCET and Class 12 marks, and see which Karnataka engineering colleges it could get you, from three years of KEA cutoffs.', [
        ('Why do you need my Class 12 marks?', 'Half your KCET engineering rank comes from the exam and half from your Class 12 marks in physics, chemistry and maths. One without the other can\'t give a rank.'), SAFE,
        ('What do 1G, 2AG and GMG mean?', 'The first part is your category and the G means a general seat. Tick rural or Kannada medium above if you qualify, and we\'ll add those seats too.'),
        ('Should I sit COMEDK as well?', 'Many private colleges in Karnataka fill some seats through KCET and others through COMEDK, usually at a higher fee. Sitting both gives you two chances. <a href="../comedk/">See COMEDK colleges</a>.')]),
    'comedk': ('comedk', 'COMEDK college predictor: private engineering colleges in Karnataka', 'Enter your COMEDK rank or marks and see which of 147 engineering colleges in Karnataka it could get you, from COMEDK\'s own closing ranks.', [
        ('Do I have to be from Karnataka?', 'No. COMEDK seats are open to students from anywhere in India. Only the Kalyana Karnataka seats need you to be from that region.'), FAIR,
        ('Does my category change anything?', 'No. COMEDK gives everyone one rank and has no reserved seats by category.'),
        ('How does it differ from KCET?', 'KCET is run by the state and is for Karnataka students, with lower fees and category seats. COMEDK fills other seats at many of the same private colleges. <a href="../kcet/">See KCET colleges</a>.')]),
    'mht': ('mht-cet', 'MHT CET college predictor: engineering in Maharashtra', 'Enter your MHT CET percentile, merit number or marks and see which of 387 Maharashtra engineering colleges it could get you, from three years of CAP cutoffs.', [
        ('Percentile or merit number: which is better?', 'Your state merit number, once the CET Cell publishes it. Until then your percentile gives a close estimate, from the pairs printed in the 2026 lists.'), SAFE,
        ('What is my home university?', 'It\'s the university whose area you passed Class 12 in. Many colleges keep most of their seats for their own area, so choosing yours changes your results.'),
        ('Can students from other states apply?', 'Yes, but for a separate share of seats with its own merit list, which isn\'t here yet. These results are for Maharashtra candidates.')]),
    'tnea': ('tnea', 'TNEA college predictor: engineering in Tamil Nadu', 'Enter your TNEA rank, or your cutoff mark out of 200, and see which of 419 Tamil Nadu engineering colleges it could get you, from the state\'s own allotment lists.', [
        ('How do I work out my cutoff mark?', 'Take your Class 12 maths mark out of 100. Add half your physics mark and half your chemistry mark, each out of 100. That gives a mark out of 200.'), SAFE,
        ('Can I get an OC seat if I\'m BC, MBC or SC?', 'Yes. OC seats are open to everyone, so we always show them along with your own community\'s seats. SC Arunthathiyar students can also take SC seats.'),
        ('Why are so many 2025 ranks missing?', 'Tamil Nadu doesn\'t have its round 2 list for 2025 online. We only show a 2025 rank when the seat was still being filled in round 3, because that\'s the only time we know it was the last one.')]),
    'keam': ('keam', 'KEAM college predictor: engineering in Kerala', 'Enter your KEAM engineering rank and see which of 141 Kerala engineering colleges it could get you, with yearly fees, from the state\'s own last ranks.', [
        ('Can I use my KEAM score instead of a rank?', 'Not yet. Your rank depends on your Class 12 marks as well as the exam, and Kerala doesn\'t publish which totals got which rank. Use the rank on the CEE\'s rank list.'), SAFE,
        ('What if I\'m not from Kerala?', 'If you studied or lived in Kerala, you can take state merit seats at every college. If not, you can only take them at private colleges at first. Reserved seats are only for people of Kerala origin.'),
        ('What do the fees cover?', 'They\'re what a merit student pays in the first year, from the 2026-27 orders and college lists. Where there are two figures, the lower one is for families with lower incomes. Hostel costs and deposits are extra.')]),
    'wbjee': ('wbjee', 'WBJEE college predictor: engineering in West Bengal', 'Enter your WBJEE general rank and see which of 87 West Bengal engineering colleges it could get you, from four years of the board\'s own closing ranks.', [
        ('Should I use my GMR or my category rank?', 'Your general merit rank, GMR. The board prints closing ranks for every seat by GMR, even for SC, ST and OBC seats.'), FAIR,
        ('Can students from other states apply?', 'Yes, for the all India seats. Home state, reserved and fee waiver seats need West Bengal domicile: ten years living there, or a parent with a permanent address there.'),
        ('Where are the fees?', 'We couldn\'t find an official list for West Bengal, so we left them out. Ask each college before you choose, because private ones cost far more than government ones.')]),
    'vit': ('viteee', 'VITEEE college predictor: branches at every VIT campus', 'Enter your VITEEE rank or marks and see which branches, campuses and fee categories you could get at VIT, from ranks students reported.', [
        ('Where do these ranks come from?', 'VIT doesn\'t publish cutoffs. We use 946 seats that students told us about, 506 from 2026 and 440 from 2025. Nobody has checked them, so use this as a rough guide.'),
        ('What are the fee categories?', 'VIT sells the same branch at five fees. Category 1 costs the least and fills first, and category 5 costs the most.'),
        ('Can I change my branch later?', 'No. Once VIT gives you a branch, campus and category, you can\'t move up, so put your choices in the right order.')]),
}
HOME = ('Collego: see which colleges your rank can get you', 'Enter your JEE Main, JEE Advanced, NEET, KCET, COMEDK, MHT CET, TNEA, KEAM, WBJEE or VITEEE rank and see the engineering and medical colleges it could reach, from real closing ranks.')
def head(page, title, about, address, image, words):
    for pattern, value in ((r'(<title>).*?(</title>)', title), (r'(<meta name="description" content=").*?(">)', about), (r'(<link rel="canonical" href=").*?(">)', address), (r'(<meta property="og:url" content=").*?(">)', address),
                           (r'(<meta property="og:title" content=").*?(">)', title), (r'(<meta property="og:description" content=").*?(">)', about), (r'(<meta property="og:image" content=").*?(">)', SITE + image), (r'(<meta property="og:image:alt" content=").*?(">)', words)):
        page, n = re.subn(pattern, lambda m: m[1] + html.escape(value, quote=True) + m[2], page, count=1); assert n == 1, pattern
    return page
def questions(list_):
    return '<section class="lit faq" aria-labelledby="askfor">\n        <h2 id="askfor">Common questions</h2>\n' + ''.join(f'        <details><summary>{q}</summary><p>{a}</p></details>\n' for q, a in list_) + '      </section>'
if __name__ == '__main__':
    home = head((PUBLIC / 'index.html').read_text(), *HOME, SITE, 'share.png', 'Collego: what can your rank get you?'); (PUBLIC / 'index.html').write_text(home)
    assert '<!-- faq -->' in home
    for id_, (slug, title, about, asked) in PAGES.items():
        page = head(home, title, about, f'{SITE}{slug}/', f'share/{slug}.png', title)
        page = page.replace('<html lang="en">', f'<html lang="en" data-exam="{id_}">')
        page = re.sub(r'((?:href|src)=")(?!https?:|#|mailto:|data:)(?:\./)?([^"]*)"', r'\1../\2"', page)
        page = re.sub(r'srcset="([^"]*)"', lambda m: 'srcset="' + re.sub(r'(^|, )', r'\1../', m[1]) + '"', page)
        page = page.replace('<section class="home" id="home">', '<section class="home" id="home" hidden>').replace(f'<section class="exam own" id="{id_}" hidden>', f'<section class="exam own" id="{id_}">').replace('<div class="extra" id="extra" hidden>', '<div class="extra" id="extra">')
        page = page.replace('  <link rel="preload" href="../data/start.json" as="fetch" crossorigin>\n', '')  # only the front page needs it early
        page = page.replace('<!-- faq -->', questions(asked)); assert f'<section class="exam own" id="{id_}">' in page
        about_it = {'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': re.sub('<[^>]+>', '', a)}} for q, a in asked]}
        page = page.replace('</head>', f'  <script type="application/ld+json">{json.dumps(about_it, ensure_ascii=False)}</script>\n</head>')
        (PUBLIC / slug).mkdir(exist_ok=True); (PUBLIC / slug / 'index.html').write_text(page)
    urls = [SITE] + [f'{SITE}{p[0]}/' for p in PAGES.values()]
    (PUBLIC / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + ''.join(f'<url><loc>{u}</loc></url>' for u in urls) + '</urlset>\n')
    print(len(PAGES), 'exam pages')
