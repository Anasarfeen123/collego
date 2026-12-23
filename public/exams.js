/** Exam dates and patterns. Dates only ever come from the official sites named here, read on the day in CHECKED. */
export const CHECKED = '2026-12-23';
const BULLETIN = 'https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/10/202610241890224107.pdf';
/** Dates are [first day, last day or '', what happens, planned rather than fixed]. */
export const GUIDES = {
  main: { site: 'https://jeemain.nta.nic.in/', source: [BULLETIN, 'NTA\'s 2027 bulletin'], by: 'NTA',
    dates: [['2026-12-30', '', 'Session 1 exam city'], ['2027-01-05', '2027-02-03', 'Apply for session 2'], ['2027-01-13', '', 'Session 1 admit card'], ['2027-01-20', '2027-01-28', 'Session 1 exam', 'On 20 to 24 and 28 January'], ['2027-02-08', '2027-02-10', 'Correct your session 2 form'], ['2027-03-12', '', 'Session 2 exam city'], ['2027-03-25', '', 'Session 2 admit card'], ['2027-04-02', '2027-04-07', 'Session 2 exam']],
    pattern: [['Questions', '75'], ['Marks', '300'], ['Time', '3 hours'], ['Right', '+4'], ['Wrong', '−1']], parts: [['Maths', 25], ['Physics', 25], ['Chemistry', 25]],
    about: 'On a computer. Each subject has 20 multiple choice questions and 5 where you type a whole number. Wrong answers cost a mark in both. If you sit both sessions, your better score counts.', then: 'It leads to NITs, IIITs and other colleges through JoSAA, and decides who can sit JEE Advanced.' },
  advanced: { site: 'https://jeeadv.ac.in/', source: ['https://jeeadv.ac.in/eligibility.html', 'IIT Delhi\'s 2027 exam site'], by: 'IIT Delhi',
    dates: [['2027-05-23', '', 'Exam day']],
    pattern: [['Papers', '2'], ['Time', '3 hours each'], ['Who can sit it', 'Top 2,50,000']], parts: [['Maths', 1], ['Physics', 1], ['Chemistry', 1]],
    about: 'In past years both papers were on the same day, and you had to sit both. The types of question and their marks change every year, so read the instructions on the day.', then: 'You need to be in the top 2,50,000 of JEE Main 2027 across all categories. It leads to the IITs, through JoSAA.' },
  neet: { site: 'https://neet.nta.nic.in/', source: ['https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2026/02/202602231394640855.pdf', 'NTA\'s 2026 bulletin'], by: 'NTA', dates: [], old: true,
    pattern: [['Questions', '180'], ['Marks', '720'], ['Time', '3 hours'], ['Right', '+4'], ['Wrong', '−1']], parts: [['Biology', 90], ['Physics', 45], ['Chemistry', 45]],
    about: 'In 2026 it was on paper, and every question was multiple choice.', then: 'It leads to MBBS and BDS seats, through MCC for all India seats and your state for the rest.' },
  kcet: { site: 'https://cetonline.karnataka.gov.in/kea/', source: ['https://engineering.careers360.com/articles/kcet-exam-pattern', 'Careers360. KEA\'s own brochure has the final word'], by: 'KEA', dates: [], old: true,
    pattern: [['Marks', '180'], ['Time', '80 minutes a subject']], parts: [['Maths', 60], ['Physics', 60], ['Chemistry', 60]],
    about: 'In 2026 it was on paper, with 60 marks for each subject.', then: 'It leads to government and private colleges in Karnataka, through KEA.' },
  comedk: { site: 'https://www.comedk.org/', source: ['https://www.comedk.org/uploads/Notification-of-UG-Entrance-Test-Date.pdf', 'COMEDK\'s 2027 notice'], by: 'COMEDK',
    dates: [['2027-05-08', '', 'Exam day']],
    pattern: [['Questions', '180'], ['Marks', '180'], ['Time', '3 hours'], ['Right', '+1'], ['Wrong', '0']], parts: [['Maths', 60], ['Physics', 60], ['Chemistry', 60]],
    about: 'On a computer, in cities across India. The 2027 notice only gives the date, and the pattern here is the one used in past years.', then: 'It leads to private engineering colleges in Karnataka, through COMEDK\'s own counselling. You don\'t have to be from Karnataka.' },
  mht: { site: 'https://cetcell.mahacet.org/', source: ['https://cetcell.mahacet.org/wp-content/uploads/2026/11/Cet_2027_28.pdf', 'the CET Cell\'s 2027 syllabus'], by: 'The CET Cell',
    dates: [['2027-04-16', '2027-04-26', 'First exam', 'Planned'], ['2027-05-10', '2027-05-15', 'Second exam', 'Planned']],
    pattern: [['Questions', '150'], ['Marks', '200'], ['Time', '3 hours'], ['Maths', '+2'], ['Physics, chemistry', '+1'], ['Wrong', '0']], parts: [['Maths', 100], ['Physics', 50], ['Chemistry', 50]],
    about: 'These are the dates for the physics, chemistry and maths group. There are two papers of 90 minutes: maths, then physics and chemistry. The first exam is compulsory and the second is optional. Your better percentile counts.', then: 'It leads to engineering colleges in Maharashtra, through the CET Cell\'s CAP rounds.' },
  vit: { site: 'https://viteee.vit.ac.in/', source: ['https://viteee.vit.ac.in/', 'VIT\'s 2027 admission page'], by: 'VIT',
    dates: [['2027-03-31', '', 'Last day to apply'], ['2027-04-25', '2027-04-30', 'Admit card', 'Planned'], ['2027-04-27', '2027-05-02', 'Exam', 'Planned']],
    pattern: [['Questions', '100'], ['Time', '2 hours'], ['Right', '+4'], ['Wrong', '−1']], parts: [['Maths or Biology', 40], ['Physics', 25], ['Chemistry', 25], ['English', 5], ['Aptitude', 5]],
    about: 'On a computer, all multiple choice, and you can only sit it once. Each part has its own time limit.', then: 'It leads to VIT Vellore, Chennai, Bhopal and Amaravati. Results are planned for the second week of May.' },
};
/** Today in India, like '2026-12-23', whatever the visitor's own time zone. */
export const today = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);
export const daysTo = (day, from) => Math.round((Date.parse(day) - Date.parse(from)) / 864e5);
/** Every date that isn't over yet, soonest first. */
export const coming = (from, only) => Object.entries(GUIDES).filter(([id]) => !only || id === only).flatMap(([id, g]) => g.dates.map(([start, end, what, note]) => ({ id, start, end: end || start, what, note }))).filter((d) => d.end >= from).sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
