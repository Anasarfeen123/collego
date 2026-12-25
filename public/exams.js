/** Exam dates and patterns, read on the day in CHECKED. Dates come from the official sites named here. Where an authority has announced dates but not put up its notice yet, `news` says who reported them. */
export const CHECKED = '2026-12-25';
const BULLETIN = 'https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/10/202610241890224107.pdf';
/** Dates are [first day, last day or '', what happens, planned rather than fixed]. */
export const GUIDES = {
  main: { steps: ['Apply on NTA\'s site. You can sit one session or both.', 'Sit the exam. Your better percentile across the two sessions counts.', 'Get your rank after session 2.', 'If you\'re in the top 2,50,000, register for JEE Advanced on its own site. It doesn\'t happen by itself.', 'Register with JoSAA and put your choices in order. It takes both your JEE Main and Advanced ranks.', 'Accept a seat, pay the fee and upload your documents. Then freeze, float or slide.', 'If seats are left after JoSAA, CSAB runs special rounds for NITs, IIITs and others. You register for those separately.'],
    site: 'https://jeemain.nta.nic.in/', source: [BULLETIN, 'NTA\'s 2027 bulletin'], by: 'NTA',
    dates: [['2026-12-30', '', 'Session 1 exam city'], ['2027-01-05', '2027-02-03', 'Apply for session 2'], ['2027-01-13', '', 'Session 1 admit card'], ['2027-01-20', '2027-01-28', 'Session 1 exam', 'On 20 to 24 and 28 January'], ['2027-02-08', '2027-02-10', 'Correct your session 2 form'], ['2027-03-12', '', 'Session 2 exam city'], ['2027-03-25', '', 'Session 2 admit card'], ['2027-04-02', '2027-04-07', 'Session 2 exam']],
    pattern: [['Questions', '75'], ['Marks', '300'], ['Time', '3 hours'], ['Right', '+4'], ['Wrong', '−1']], parts: [['Maths', 25], ['Physics', 25], ['Chemistry', 25]],
    about: 'On a computer. Each subject has 20 multiple choice questions and 5 where you type a whole number. Wrong answers cost a mark in both. If you sit both sessions, your better score counts.', then: 'It leads to NITs, IIITs and other colleges through JoSAA, and decides who can sit JEE Advanced.' },
  advanced: { steps: ['Finish in the top 2,50,000 of JEE Main.', 'Register and pay on the JEE Advanced site.', 'Sit both papers on the same day.', 'Get your common rank and any category rank.', 'For architecture at an IIT, register for the AAT straight after the result.', 'Register with JoSAA, put your choices in order, then accept a seat and freeze, float or slide.'],
    site: 'https://jeeadv.ac.in/', source: ['https://jeeadv.ac.in/eligibility.html', 'IIT Delhi\'s 2027 exam site'], by: 'IIT Delhi',
    dates: [['2027-05-23', '', 'Exam day']],
    pattern: [['Papers', '2'], ['Time', '3 hours each'], ['Who can sit it', 'Top 2,50,000']], parts: [['Maths', 1], ['Physics', 1], ['Chemistry', 1]],
    about: 'In past years both papers were on the same day, and you had to sit both. The types of question and their marks change every year, so read the instructions on the day.', then: 'You need to be in the top 2,50,000 of JEE Main 2027 across all categories. It leads to the IITs, through JoSAA.' },
  neet: { steps: ['Apply on NTA\'s site.', 'Sit the exam and get your All India rank.', 'Register with MCC for all India, central and deemed seats.', 'Register with your state\'s own counselling too. It fills most government seats.', 'Fill in and lock your choices for each round.', 'Report to the college you\'re given with your original documents. Check the rules on leaving a seat before you join.'],
    site: 'https://neet.nta.nic.in/', source: ['https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2026/02/202602231394640855.pdf', 'NTA\'s 2026 bulletin'], by: 'NTA', dates: [], old: true,
    pattern: [['Questions', '180'], ['Marks', '720'], ['Time', '3 hours'], ['Right', '+4'], ['Wrong', '−1']], parts: [['Biology', 90], ['Physics', 45], ['Chemistry', 45]],
    about: 'In 2026 it was on paper, and every question was multiple choice. The government has said it could move to computers in 2027, but NTA hasn\'t confirmed that.', then: 'It leads to MBBS and BDS seats, through MCC for all India seats and your state for the rest.' },
  kcet: { steps: ['Apply on KEA\'s site, and claim any quota you qualify for.', 'Sit the exam.', 'Give KEA your Class 12 marks if it asks, and get your documents checked.', 'Get your rank.', 'Enter your options, then look at the mock allotment and reorder them.', 'Choose what to do with the seat you\'re given in each round, pay the fee and report to the college.'],
    site: 'https://cetonline.karnataka.gov.in/kea/', source: ['https://engineering.careers360.com/articles/kcet-exam-pattern', 'Careers360. KEA\'s own brochure has the final word'], by: 'KEA', old: true,
    news: ['https://thebengalurulive.com/kcet-2027-on-april-16-17-applications-from-january-10-rural-government-school-quota/', 'The Bengaluru Live, 24 December 2026'],
    dates: [['2027-01-10', '2027-02-10', 'Apply'], ['2027-04-15', '', 'Kannada language test', 'Only for Horanadu and Gadinadu Kannadigas'], ['2027-04-16', '2027-04-17', 'Exam', 'Physics and chemistry on the 16th, maths and biology on the 17th']],
    pattern: [['Marks', '180'], ['Time', '80 minutes a subject']], parts: [['Maths', 60], ['Physics', 60], ['Chemistry', 60]],
    about: 'In 2026 it was on paper, with 60 marks for each subject. From 2027, part of the rural quota is reported to be set aside for students from rural government schools, so past rural cutoffs may not carry over.', then: 'It leads to government and private colleges in Karnataka, through KEA.' },
  comedk: { steps: ['Apply on COMEDK\'s site.', 'Sit the exam and get your rank card.', 'Register for counselling and upload your documents.', 'Put your choices in order and check the mock allotment.', 'Accept a seat, or wait for a better one, in each round. Then pay and report to the college.'],
    site: 'https://www.comedk.org/', source: ['https://www.comedk.org/uploads/Notification-of-UG-Entrance-Test-Date.pdf', 'COMEDK\'s 2027 notice'], by: 'COMEDK',
    dates: [['2027-05-08', '', 'Exam day']],
    pattern: [['Questions', '180'], ['Marks', '180'], ['Time', '3 hours'], ['Right', '+1'], ['Wrong', '0']], parts: [['Maths', 60], ['Physics', 60], ['Chemistry', 60]],
    about: 'On a computer, in cities across India. The 2027 notice only gives the date, and the pattern here is the one used in past years.', then: 'It leads to private engineering colleges in Karnataka, through COMEDK\'s own counselling. You don\'t have to be from Karnataka.' },
  mht: { steps: ['Apply on the CET Cell\'s site.', 'Sit the first exam, and the second if you want to try for more.', 'Register for CAP separately, once your result is out, and get your documents checked.', 'Check the draft merit list and object if anything is wrong.', 'Fill in your option form for each CAP round.', 'Accept the seat or wait for a better one, then report to the college.'],
    site: 'https://cetcell.mahacet.org/', source: ['https://cetcell.mahacet.org/wp-content/uploads/2026/11/Cet_2027_28.pdf', 'the CET Cell\'s 2027 syllabus'], by: 'The CET Cell',
    dates: [['2027-04-16', '2027-04-26', 'First exam', 'Planned'], ['2027-05-10', '2027-05-15', 'Second exam', 'Planned']],
    pattern: [['Questions', '150'], ['Marks', '200'], ['Time', '3 hours'], ['Maths', '+2'], ['Physics, chemistry', '+1'], ['Wrong', '0']], parts: [['Maths', 100], ['Physics', 50], ['Chemistry', 50]],
    about: 'These are the dates for the physics, chemistry and maths group. There are two papers of 90 minutes: maths, then physics and chemistry. The first exam is compulsory and the second is optional. Your better percentile counts.', then: 'It leads to engineering colleges in Maharashtra, through the CET Cell\'s CAP rounds.' },
  vit: { steps: ['Apply on VIT\'s site and book your slot.', 'Sit the exam and get your rank.', 'Register and pay for counselling when your rank\'s phase opens.', 'Put branch, campus and fee category in the order you\'d take them.', 'Pay for the seat you\'re given. You can\'t move up later.'],
    site: 'https://viteee.vit.ac.in/', source: ['https://viteee.vit.ac.in/', 'VIT\'s 2027 admission page'], by: 'VIT',
    dates: [['2027-03-31', '', 'Last day to apply'], ['2027-04-25', '2027-04-30', 'Admit card', 'Planned'], ['2027-04-27', '2027-05-02', 'Exam', 'Planned']],
    pattern: [['Questions', '100'], ['Time', '2 hours'], ['Right', '+4'], ['Wrong', '−1']], parts: [['Maths or Biology', 40], ['Physics', 25], ['Chemistry', 25], ['English', 5], ['Aptitude', 5]],
    about: 'On a computer, all multiple choice, and you can only sit it once. Each part has its own time limit.', then: 'It leads to VIT Vellore, Chennai, Bhopal and Amaravati. Results are planned for the second week of May.' },
};
/** What a year costs, from official papers. `rows` are [who or where, amounts...]. */
export const FEES = {
  kcet: { title: 'What a year costs through KCET', heads: ['College', 'Most students', 'Category 1, income up to ₹2.5 lakh', 'Supernumerary quota (SNQ)'],
    rows: [['Government', '₹47,100', '₹24,150', '₹22,910'], ['Government, for mechanical, civil, automobile, textile and silk', '₹29,985', '₹12,075', '₹17,910'], ['Aided course at an aided college', '₹47,100', '₹24,150', 'Not listed'], ['UVCE', '₹56,500', '₹33,600', 'Not listed'], ['VTU constituent college, higher fee', '₹1,10,910', '₹86,760', '₹22,910'], ['Private college', '₹1,20,320 or ₹1,30,320', '₹96,170 or ₹1,06,170', '₹32,320'], ['Private or deemed university', '₹1,20,320 or ₹1,30,320', '₹96,170 or ₹1,06,170', 'Not listed']],
    note: 'SC and ST students with a family income up to ₹10 lakh pay nothing. Private colleges choose one of the two fees. Hostel and any optional college charges are extra.',
    small: ['KEA\'s provisional 2026-27 fees, dated 1 July 2026. The state has since asked KEA to check the "other fee" part for aided colleges, so confirm it before you pay. Source: ', 'https://chanakyauniversity.edu.in/wp-content/uploads/2026/07/CU_RO-CIR_0703_2026-dt-09-07-2026.pdf', 'KEA\'s table, in Chanakya University\'s circular'] },
  comedk: { title: 'What a year costs through COMEDK', heads: ['Course fee', 'A year'], rows: [['Highest', '₹3,22,000'], ['Most common', '₹2,35,000']],
    note: 'Each course has its own fee, and it\'s shown beside the course in your results. It covers tuition and the college\'s other fees, but not the hostel.',
    small: ['For 2026-27, from COMEDK\'s notice of 7 July 2026, before round 1. Source: ', 'https://comedk.org/uploads/Engineering-Revised-Provisional-Seat-Availability&Fee-before-start-of-Round-1.Notified-on-07.07.2026.pdf', 'COMEDK\'s seats and fees'] },
  main: { title: 'What tuition costs at an NIT', heads: ['Your family\'s yearly income', 'Tuition for a year'], rows: [['Above ₹5 lakh', '₹1,25,000'], ['₹1 lakh to ₹5 lakh', 'About ₹41,670'], ['Below ₹1 lakh', 'Nothing'], ['SC, ST or PwD, any income', 'Nothing']],
    note: 'Each NIT adds its own charges for exams, the hostel and food. IIITs and other colleges set their own fees, and many charge more.',
    small: ['We read two NITs\' own lists for 2026-27 and they agree. Check your college\'s list too. Source: ', 'https://nitsikkim.ac.in/documents/Fee%20Structure/2026_April/B.Tech.%20Fee%20structure%20for%20Academic%20Year%202026-27.pdf', 'NIT Sikkim', 'https://www.nituk.ac.in/uploads/topics/Fees%20structure%20-%20B.Tech%202026%20batch%20(1).pdf', 'NIT Uttarakhand'] },
};
FEES.advanced = { title: 'What tuition costs at an IIT', heads: ['Who you are', 'Tuition for a year'], rows: [['Most students', '₹2,00,000'], ['SC, ST or PwD, any income', 'Nothing']],
  note: 'Tuition is ₹1,00,000 a semester. IIT Bombay adds about ₹8,150 a semester in other fees, and ₹16,000 once when you join. Many IITs also cut or drop tuition for families with low incomes, so ask yours.',
  small: ['IIT Bombay\'s fees for students who joined in 2026. Other IITs\' extra fees differ. Source: ', 'https://acad.iitb.ac.in/sites/default/files/Fee_Circular_for_UG_New_Entrants_2026-2027.pdf', 'IIT Bombay\'s circular'] };
/** Yearly fees to pick from when adding up a whole degree. COMEDK's come from each course instead. */
export const YEARLY = {
  main: [['Family income above ₹5 lakh', 125000], ['₹1 lakh to ₹5 lakh', 41670], ['Below ₹1 lakh, or SC, ST or PwD', 0]],
  advanced: [['Most students', 216300], ['SC, ST or PwD', 16300]],
  kcet: [['Government college', 47100], ['Government, for mechanical, civil, automobile, textile or silk', 29985], ['Private college, lower fee', 120320], ['Private college, higher fee', 130320], ['UVCE', 56500], ['Fee waiver seat (SNQ) at a private college', 32320]],
};
/** What a year in the hostel costs, with food, to give people an idea. From each college's own 2026-27 list. */
export const HOSTELS = [['NIT Calicut', 90000, 'https://nitc.ac.in/imgserver/uploads/attachments/hostel-fee-structure-2026-27-ay_2a4d4e68-3576-4409-8b73-07945b3029ee_0.pdf'], ['NIT Trichy', 104700, 'https://nitt.edu/home/students/facilitiesnservices/hostelsnmess/HOSTEL_FEES_ODD_SEM_2026-27_UG_FY.pdf']];
/** Today in India, like '2026-12-23', whatever the visitor's own time zone. */
export const today = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);
export const daysTo = (day, from) => Math.round((Date.parse(day) - Date.parse(from)) / 864e5);
/** Every date that isn't over yet, soonest first. */
export const coming = (from, only) => Object.entries(GUIDES).filter(([id]) => !only || id === only).flatMap(([id, g]) => g.dates.map(([start, end, what, note]) => ({ id, start, end: end || start, what, note }))).filter((d) => d.end >= from).sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
