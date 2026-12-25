/** Where every figure comes from, for the "Where our data comes from" page. Change a row whenever its file changes.
 * how: final (official and final), early (official but provisional), few (official, but only part of the picture), others (not official). */
export const STANDING = { final: 'Official', early: 'Official, provisional', few: 'Official, partial', others: 'Not official' };
const NTA = 'https://jeemain.nta.nic.in/', KEA = 'https://cetonline.karnataka.gov.in/kea/';
export const SOURCES = [
  ['Closing ranks', [
    ['JEE Main and Advanced', 'JoSAA', 'https://josaa.nic.in/', 'Last round of 2024, 2025 and 2026', 'final'],
    ['JEE special rounds', 'CSAB', 'https://csab.nic.in/', 'Last special round of 2024, 2025 and 2026', 'final'],
    ['NEET, all India seats', 'MCC', 'https://mcc.nic.in/', 'Rounds 1 to 3 of 2024, 2025 and 2026', 'final'],
    ['NEET, Karnataka seats', 'KEA', `${KEA}ugneet2026`, 'Round 1 of 2026 only', 'few'],
    ['NEET, Maharashtra seats', 'CET Cell', 'https://medical2026.mahacet.org/', 'Round 2 of 2026 only, from the provisional list', 'early'],
    ['KCET, 2025 and 2026', 'KEA', KEA, 'Rounds 1 to 3. Round 3 of 2026 is the provisional list', 'early'],
    ['KCET, 2021 to 2024', 'r/kcet community', 'https://github.com/r-kcet/kcet-cutoff-data', 'We couldn\'t check these against KEA\'s own files', 'others'],
    ['COMEDK', 'COMEDK', 'https://www.comedk.org/', 'Last round of 2024 and 2025, rounds 1 to 4 of 2026', 'final'],
    ['MHT CET', 'CET Cell', 'https://cetcell.mahacet.org/', 'Every CAP round of 2024, 2025 and 2026', 'final'],
    ['VITEEE', 'Students', '', '202 ranks reported in 2025. Nobody has checked them', 'others'],
  ]],
  ['Marks and ranks', [
    ['JEE Advanced marks to rank', 'The IITs', 'https://jeeadv.ac.in/reports/2026.pdf', 'Every 100th rank in 2025 and 2026', 'final'],
    ['NEET marks to rank', 'NTA', 'https://neet.nta.nic.in/', 'Certain marks in 2025 and 2026', 'few'],
    ['JEE Main marks to percentile', 'Coaching sites and students', '', 'Estimates for all 38 shifts of 2025 and 2026', 'others'],
    ['JEE Main percentile to rank', 'NTA', NTA, 'Worked out from how many people sat the exam', 'few'],
    ['KCET, COMEDK and VITEEE marks', 'Other predictor sites', '', 'The range their estimates cover', 'others'],
  ]],
  ['Fees', [
    ['COMEDK', 'COMEDK', 'https://www.comedk.org/', 'Each course for 2026-27, from its provisional notice', 'early'],
    ['KCET', 'KEA', KEA, 'By type of college for 2026-27', 'early'],
    ['NIT tuition', 'Two NITs', '', 'NIT Sikkim\'s and NIT Uttarakhand\'s lists for 2026-27', 'few'],
    ['IIT tuition', 'IIT Bombay', 'https://acad.iitb.ac.in/sites/default/files/Fee_Circular_for_UG_New_Entrants_2026-2027.pdf', 'Its 2026-27 circular. Other IITs\' extra fees differ', 'few'],
    ['Hostel examples', 'NIT Calicut and NIT Trichy', '', 'Their own 2026-27 lists. Trichy\'s is one semester, doubled', 'few'],
    ['VIT', 'VIT', 'https://vit.ac.in/admission/ug/fee-structure', 'Vellore and Chennai only', 'few'],
  ]],
  ['After your result', [
    ['What to do with a seat', 'JoSAA, MCC, KEA, CET Cell and COMEDK', '#after/seat', 'Their own 2026 rules, linked on each page', 'final'],
    ['Papers to carry', 'JoSAA, MCC, KEA, CET Cell and COMEDK', '#after/papers', 'KEA doesn\'t print a full list', 'few'],
    ['Scholarships', 'The ministries, AICTE and the states', '#after/money', 'Terms from each scheme\'s own page, last dates from the National Scholarship Portal on 25 December 2026', 'final'],
  ]],
  ['Colleges and dates', [
    ['Engineering NIRF ranks', 'NIRF', 'https://www.nirfindia.org/Rankings/2025/EngineeringRanking.html', 'The 2025 top 100', 'final'],
    ['Medical NIRF ranks', 'NIRF', 'https://www.nirfindia.org/Rankings/2025/MedicalRanking.html', 'The 2025 top 50', 'final'],
    ['Dental NIRF ranks', 'NIRF', 'https://www.nirfindia.org/Rankings/2025/DentalRanking.html', 'The 2025 top 40', 'final'],
    ['Placements and salaries', 'Each college, through NIRF', 'https://www.nirfindia.org/Rankings/2025/EngineeringRanking.html', 'We link to the paper each ranked college gave NIRF, and don\'t copy its figures', 'final'],
    ['Photos and introductions', 'Wikipedia', '', 'Credited on each college\'s page', 'others'],
    ['Exam dates', 'Each exam\'s own site', '', 'KCET\'s are from a news report until KEA posts its notice', 'few'],
  ]],
];
