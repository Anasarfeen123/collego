<div align="center">

# Collego

Enter your JEE, NEET, KCET, COMEDK, MHT CET, TNEA, KEAM, WBJEE or VITEEE rank and see which colleges it could get you, using real closing ranks.

[![Open Collego](https://img.shields.io/badge/Open%20Collego-a84b00?style=for-the-badge)](https://anasarfeen123.github.io/collego/)

[![Licence: MIT](https://img.shields.io/badge/licence-MIT-59636e)](LICENSE)

![Collego's front page, with a photo for each engineering and medical exam to choose from.](docs/screenshot.png)

</div>

Choose Engineering or Medical, then your exam. Each exam has a page of its own that you can share, like [JEE Main](https://anasarfeen123.github.io/collego/jee-main/).

## What it does

- **JEE Main:** covers BTech and science seats at NITs, IIITs and other institutes in JoSAA counselling. It takes your category, home state, women-only seats and PwD seats into account.
- **JEE Advanced:** covers the IITs and IISc, from your rank or your marks.
- **NEET:** covers MBBS and BDS seats at 607 colleges in MCC's all India counselling, from your rank or your marks. It also shows last ranks from Karnataka's and Maharashtra's own 2026 counselling.
- **KCET:** covers engineering at 238 Karnataka colleges, with the rural and Kannada medium quotas. Kalyana Karnataka (371(J)) seats aren't included.
- **COMEDK:** covers engineering at 147 Karnataka colleges, with the Kalyana Karnataka seats.
- **MHT CET:** covers engineering at 387 Maharashtra colleges, by category, home university, women-only seats and tuition fee waiver. Seats for other states and for minorities aren't included.
- **TNEA:** covers engineering at 419 Tamil Nadu colleges, from your rank or your cutoff mark out of 200. The 7.5% government school seats, and those for sports, disability and ex-servicemen's children, aren't included.
- **KEAM:** covers engineering at 141 Kerala colleges, with reserved categories, fee waiver seats and the rules for students from outside Kerala. Architecture and the sports, disability and management quotas aren't included.
- **WBJEE:** covers engineering at 87 West Bengal colleges, by category, home state and fee waiver. The JEE Main seats aren't included.
- **VITEEE:** shows your chance at all five fee categories for each branch and campus, with VIT's fees, going by what students reported in 2025.
- **Marks to percentile:** turns JEE Main marks into a percentile and rank for any shift of 2025 or 2026, and shows how the same marks did in every other shift.
- **Rank, percentile or marks:** start with whichever you have, on the front page or the exam's own page. JEE Main can add up your three subjects.
- **Exam dates:** what's coming up for each exam and how the paper works, from the official sites, with a file for your calendar. If a date isn't announced, it says so.
- **What you could study:** see how much of each subject is open at your rank.
- **Filters and sorting:** pick whole subjects or single courses, then narrow by state, type of college, NIRF rank or degree. Sort by how hard a seat is, NIRF rank, or how much easier it got since 2025.
- **Colleges:** browse every college with its photos, a short introduction, facts, similar colleges, closing ranks and, for JEE, how each seat moved from round to round.
- **My list:** put your choices in order, see which seat that list would have won in 2026, and compare up to four side by side.
- **List check and what if:** warns when a list has nothing safe or a choice is stuck below a safe one, and shows how the list would have done at a better or worse rank.
- **A seat, round by round:** pick the round and the seat you've been offered, and see what to answer and which choices above it opened up to your rank in 2026. It follows the 2026 rules of JoSAA, MCC, KEA, CAP, COMEDK, TNEA, KEAM and WBJEE (`public/seat.js`).
- **Practise the rounds:** plays the five JoSAA rounds of 2026 with your own list, so you can try freeze, float and slide first.
- **After your result:** what every answer means in every round, a list of papers to tick off, and scholarships that could fit. The family income you pick stays in the browser, even with an account.
- **What a degree costs:** four years of fees from official papers, plus the hostel figure you type in. Colleges that NIRF ranks also link to the placement figures they gave it.
- **Full college names:** `public/proper.js` spells out the names counselling sites shorten. The official name is still the key everywhere, and is shown beneath.
- **Dark mode:** follows the device, or pick one at the bottom of any page (`public/theme.js`).
- **Report a mistake:** say what's wrong on any college's page in one tap.
- **Fees:** shown on courses at NITs, IIITs, IITs, KCET, COMEDK, KEAM and VIT, from official papers. `data/josaa-fees.csv` holds the ones read from JoSAA's college profiles. Where we have no official figure, none is shown.
- **Budget and distance:** courses can be filtered and sorted by yearly fee where we know it, and JEE colleges sorted by how far they are from a city you pick (`public/home.js`). Distances are straight lines, for colleges whose place on the map we know.
- **To share:** a picture of your best options, and a page for your parents with your list in order, its fees, chances and dates. It opens from a link, with no account, and can be printed.
- **Branch guide and sources:** `public/branches.js` holds the introductions we wrote, and `public/sources.js` lists where every figure comes from. Change its row whenever a data file changes.
- **Counting:** `public/usage.js` counts how the site is used without anything that identifies someone. The PostHog key is in `public/config.js`; empty it to turn counting off. It never runs on localhost.
- **Build my list for me:** say what you'd study, where, what you can pay and how safe to play it, and get a list to edit. Then drag it into order, add notes and download it.
- **Compare colleges:** put up to four side by side, even from different exams.
- **Quick filters:** one tap for computer science, government colleges, NITs, fees under ₹1 lakh or the NIRF top 100.
- **Support us:** other ways to help, and a UPI button once `UPI_ID` and `UPI_NAME` are filled in in `public/config.js`.
- **Search:** forgives spelling mistakes, and says which spelling it used.
- **Share your results:** send a link that shows your results without changing what the other person has saved.
- **My ranks:** keep your rank for every exam in one place, see what each could get you, and move everything to another device in a file, with no account.
- **College search:** find any college by name or city from the front page.

Your ranks and lists stay on your device. Once sign-in is set up, you can choose to keep them in a Google account and see them on your other devices.

## Where the numbers come from

| | Source | How far to trust it |
|---|---|---|
| JEE | [JoSAA's official closing ranks](https://josaa.admissions.nic.in/applicant/SeatAllotmentResult/CurrentORCR.aspx), last round of 2024, 2025 and 2026 | Official figures. The chances are our own estimate. |
| NEET | [MCC's official allotment lists](https://mcc.nic.in/ug-medical-counselling/), rounds 1 to 3 of 2024, 2025 and 2026 | We worked out the closing ranks from the lists. The chances are rougher than JEE's. |
| KCET | KEA's cutoff PDFs for rounds 1 to 3 of 2025 and 2026, and the [r/kcet community's database](https://github.com/r-kcet/kcet-cutoff-data) (MIT) for 2021 to 2024 | 2026 round 3 is the provisional list. We couldn't check 2021 to 2024 against KEA's own files. |
| COMEDK | [COMEDK's](https://www.comedk.org/) closing rank PDFs for 2024, 2025 and 2026 | Official figures. Predicting 2026 from 2025, seats we'd call Safe stayed open 94% of the time. |
| MHT CET | [The CET Cell's](https://cetcell.mahacet.org/) CAP cutoff PDFs for 2024, 2025 and 2026 | Official figures. The same test gave 98% for Safe. |
| TNEA | Tamil Nadu's public [allotment lists](https://www.tneaonline.org/), rounds 1 to 3 of 2026 and rounds 1 and 3 of 2025 | Official but provisional, from before students accept or move up. Round 2 of 2025 isn't online, so the chances rest on one incomplete year-to-year change. |
| KEAM | [CEE Kerala's](https://cee.kerala.gov.in/) last rank lists for 2025 and 2026 | Official figures, but only two years, so the chances rest on one year-to-year change. |
| WBJEE | The [board's](https://wbjeeb.nic.in/) opening and closing ranks for 2023 to 2026 | Official figures. |
| VIT | 202 ranks reported by students in 2025, and how full each fee category was after each counselling phase. Fees are from [VIT's fee page](https://vit.ac.in/admission/ug/fee-structure). | Nobody has checked the reports, and many branches have only one or two. VIT doesn't publish cutoffs. |

### College photos and facts

Photos, founding years, websites and locations come from Wikipedia. `data/college-pages.csv` says which article is about which college, and was checked by hand. Where no article clearly matched, the college has no photo. Only freely licensed photos are used. Their authors and licences are in `data/colleges.csv` and on each college's page, and the MIT licence doesn't cover them.

`data/photo-picks.csv` lists extra photos from Wikimedia Commons, each picked after looking at it. To add one, put in the Wikipedia article's title and the Commons file name, then run `tools/fetch_extras.py` (it needs Pillow) and `tools/build_colleges.py`. Introductions are the first lines of each Wikipedia article, under CC BY-SA 4.0.

Colleges without a photo show their logo if there is one. Logos belong to the colleges and are only there to identify them. `data/logo-skip.txt` and `data/photo-skip.txt` list files we looked at and left out.

### Kerala and West Bengal

`tools/read_keam.py` reads CEE Kerala's PDFs and `tools/fetch_wbjee.py` fetches the West Bengal board's tables. `tools/build_keam.py` and `tools/build_wbjee.py` then make the files the site uses.

### Tamil Nadu's lists

Save the PDFs named at the top of `tools/read_tnea.py` in a folder, run it, then `tools/build_tnea.py`. The lists have a row for every student, so only the last rank of each seat is written to `data/`. Never commit the PDFs.

### The two big files

MHT CET and KCET are each saved in two parts by `tools/packed.py`: `-now.json` has 2026 and 2025, and `-past.json` has 2024 and round 1. The page shows results from the first and then adds the second.

### Exam pages

`tools/build_pages.py` makes each exam's page from `public/index.html`. Edit that file or the words in the script, never the pages themselves.

### College pages

`tools/build_site.mjs` makes a page for each college when the site is published, so search engines can find them. It also adds a release number to scripts and data, so a browser never mixes two releases. These pages aren't kept in the repo.

People search for nicknames like "rvce", so `public/names.js` lists them. After adding photos, run `tools/build_thumbs.py` for the small copies phones use.

### Fees

Every fee comes from an official paper. COMEDK's are for each course: save its seat and fee PDF, run `python3 -I tools/read_comedk_fees.py fees.pdf data/comedk-fees-2026.csv`, then `tools/build_comedk.py`. KCET's and NIT tuition are typed into `FEES` in `public/exams.js`, with links to their sources.

### State NEET seats

Save the two states' allotment PDFs, run `tools/read_state_neet.py` on them, then `tools/build_neet_state.py`. The PDFs name every candidate, so keep them out of the repo. Only the last rank for each college and kind of seat is stored.

### Languages

`tools/translate.py` drafts Hindi, Kannada and Marathi into `data/translations`. A fluent reader corrects the drafts and writes `yes` under `checked`, then `tools/build_lang.py` puts them on the site. The language switch stays hidden until nine in ten lines of a language are checked.

### The rules, papers and scholarships

`public/seat.js` holds them all, each with a link to its official paper. Read the new papers every year, and change the last dates in `till`. Check the names of the rounds too, because they change.

### NIRF ranks

NIRF's site turns away scripts, so save a ranking page from a browser and run `tools/read_nirf.py`, then `tools/build_colleges.py`. `data/nirf-colleges.csv` says which college is which.

### Translating

`tools/translate.py` drafts Hindi, Kannada and Marathi with [IndicTrans2](https://github.com/AI4Bharat/IndicTrans2) and translates each line back to English, so mistakes are easier to spot. AI4Bharat asks you to accept its terms on Hugging Face first. A fluent reader has to check a draft before it goes on the site.

### Exam dates

These are typed by hand into `public/exams.js` from the official sites. KCET's 2027 dates are from a news report of KEA's announcement, because its own notice wasn't up yet, and the page says so. Change `CHECKED` whenever you check them again. KCET's pattern came from Careers360, because KEA's brochure for the new year isn't out.

NEET colleges' states are worked out from their names and addresses.

### Ranks from marks

| | How it works | Source |
|---|---|---|
| JEE Main | The share of people above your percentile, times how many sat the exam | [NTA's result notices](https://jeemain.nta.nic.in/). The [2026 notice](https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/04/20260420809492136.pdf) is a scan. We read the candidate total from it, and took its cutoffs from [a transcription](https://mycollegepath.in/jee-main-2026-category-wise-analysis.html). |
| JEE Advanced | The marks at every 100th rank, for the common list and each category | The IITs' official reports for [2025](https://jeeadv.ac.in/reports/2025.pdf) and [2026](https://jeeadv.ac.in/reports/2026.pdf) |
| NEET | The marks at certain ranks, plus how many people were in each band of marks | NTA's result notices for [2025](https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2025/06/2025061472.pdf) and [2026](https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2026/07/20260716180970800.pdf) (last pages) |

To check the JEE Main method, we worked out the rank at the General cutoff for JEE Advanced and compared it with how many people made that list. It was 0.5% out in 2025 and 0.1% out in 2026.

Papers change every year, so the same marks can get a very different rank. In NEET, 560 marks was about rank 8,000 in 2025 and 29,000 in 2026. That's why Collego shows both years. KEA, COMEDK and VIT don't publish marks for ranks. For those, Collego shows the range that other sites' estimates cover, and says so. They're in `data/marks-estimates.csv` with their sources. MHT CET percentiles use the percentile and merit number pairs printed in the 2026 cutoff lists.

### JEE Main marks to percentile

NTA doesn't publish the marks behind each percentile, so this is the least certain part of Collego. `data/jee-main-shifts.csv` holds estimates that other people made after each result, for all 38 shifts of 2025 and 2026:

| Shifts | Source |
|---|---|
| 2025, January and April | [Vedantu](https://www.vedantu.com/jee-main/jee-main-marks-vs-percentile-2025) |
| 2026, January | A sheet put together by students |
| 2026, April | [JEEPredictor](https://jeepredictor.in/articles/jee-mains-marks-vs-percentile-vs-rank-2026) and [Competishun](https://competishun.com/jee-main-2026-final-cutoff-marks-vs-percentile-shift-wise-analysis/) (it has no 8 April) |

The first two were collected by [jee-percentile-predictor](https://github.com/AdityaOnam/jee-percentile-predictor) (MIT).

NTA has given one thing to check against: in April 2026, the 99th percentile needed [165 marks in the hardest shift and 196 in the easiest](https://x.com/NTA_Exams/status/2046507802877931686). These estimates say 160 and 195. So Collego allows 5 marks either way, and shows the whole range when two sources disagree. For some shifts they are over 10 marks apart.

Left out: Competishun's January 2026 table, because its 22 January row is the same as one of 2025's. Also 2024, where sources put the 99th percentile for one shift at both 185 and 236 marks.

Architecture and planning are left out because they use separate ranks. [CSAB's](https://csab.nic.in/) official closing ranks for its last special round of 2024, 2025 and 2026 are shown beside JoSAA's, but never count towards a chance, because so few seats are left by then.

### How the chances work

Closing ranks move every year. Collego looks at how much they moved between 2024 and 2025, and between 2025 and 2026, for seats of a similar kind. Your chance is the share of those seats that would still have been open to you.

To test the method, we used only the 2024 to 2025 changes to predict 2026:

| Collego said | Average chance given | Actually stayed open |
|---|---|---|
| Safe | 96% | 96% |
| Good chance | 79% | 81% |
| Could go either way | 46% | 55% |
| Reach | 18% | 24% |

### Why NEET works differently

NEET cutoffs can all move the same way in one year. When we used the 2024 to 2025 changes to predict 2026, the results were too hopeful:

| Collego said | Average chance given | Actually stayed open |
|---|---|---|
| Safe | 97% | 91% |
| Good chance | 77% | 41% |
| Could go either way | 43% | 21% |
| Reach | 19% | 9% |

So for NEET, Collego works out the chance from each of the last two yearly changes and uses the lower one. It shows only the group, not a percentage. There isn't a third year to test this on yet.

Colleges are often renamed between years. We match them on the distinctive words in their names and addresses, and leave the past years blank when a match isn't clear.

### How well the KCET groups held up

We predicted each year using only the years before it. This is how many seats in each group stayed open:

| Collego said | 2024 | 2025 | 2026 |
|---|---|---|---|
| Safe | 99% | 95% | 96% |
| Good chance | 94% | 60% | 79% |
| Could go either way | 79% | 25% | 57% |
| Reach | 52% | 8% | 32% |

"Safe" is dependable. The rest depend on whether it's an easy or hard year, so Collego shows the group and not a percentage.

The database has some wrong cells for 2025, where a number that wraps in the PDF is joined to the next one (rank 121,655 became 5,121,655). That's why 2025 and 2026 are read from the PDFs with `tools/read_kea.py`. For 2026, all 50,229 cutoffs match the database, apart from rounding.

## Run it

There's nothing to install. You need Python 3 to serve the page, and Node.js 20 or newer for the tests and the preview.

```bash
git clone https://github.com/Anasarfeen123/collego.git
cd collego
npm start        # then open http://localhost:8000
npm run preview  # the site as it's published, with every college's own page, at http://localhost:8080
npm test
```

`tests/browser.mjs` uses the built site in a real browser. The top of that file says how to run it.

## Update it for a new year

1. Download the new cutoffs: `python3 tools/fetch_josaa.py new.csv 2027 last`. Change `CURRENT` at the top of that script to the year JoSAA is running now. Add `csab` to the end for CSAB's special rounds, save them as `data/csab-YEAR-last.csv.gz`, and run `tools/build_csab.py`.
2. Compress the file into `data/`, using the same naming as the others.
3. Change the years at the top of `tools/build_data.py`, run it, then update the years in the page's text.
4. For NEET, download the final results for rounds 1 to 3 from MCC. Turn each into a CSV with `tools/read_mcc.py` (it needs `pip install pymupdf`), compress them as `data/neet-YEAR-ROUND.csv.gz`, and run `tools/build_neet.py`. You need all three years. These files have a row for each student, so they're kept out of the repo.
5. For KCET, turn KEA's round 1 to 3 PDFs into CSVs with `tools/read_kea.py`, compress them as `data/kcet-YEAR-ROUND.csv.gz`, add the year to `tools/build_kcet.py` and run it.
6. For ranks from marks, add the new year to the `data/marks-*.csv` files and `data/jee-main-candidates.csv`. `tools/read_jeeadv.py` reads the JEE Advanced report, and the rest are short enough to type. Run `tools/build_marks.py`, which stops if the numbers don't fit together, then change the years in `guess` in `public/app.js`. For the front page, run `tools/build_start.py` after that. To refresh the college photos and facts, run `tools/fetch_colleges.py` (it needs Pillow) and then `tools/build_colleges.py`.
7. Check the home-state rules against JoSAA's new business rules.

Every day, `.github/workflows/watch.yml` runs `tools/watch_exams.py`, which looks for the next year on the official sites. It opens a GitHub issue when an exam is announced, when results seem to be out, and when closing ranks seem to be out. GitHub emails you about the issue if you watch the repo. GitHub pauses scheduled jobs after 60 days without a commit, so if you get an email about that, press the button to turn it back on.

## Sign-in and results students add

Students can keep their ranks and choices in an account, and add their own marks, percentile and rank to help others, after signing in with Google. It's switched off until you fill in `public/config.js`. [supabase/README.md](supabase/README.md) explains how to set it up, how it stops fakes, and how to review what's held back. On your own computer the form shows without any setup, and saves only in your browser.

## How it's organised

| Path | What it holds |
|---|---|
| `public/` | The website |
| `public/engine.js` | Who can take which seat, and the chances |
| `public/exams.js` | Exam dates and patterns |
| `public/sw.js` | Keeps pages you've opened working offline |
| `public/photos/` | College photos, each under its own licence |
| `data/` | The original tables, notices and VIT reports |
| `tools/` | Scripts that download and prepare the data |
| `supabase/` | The database and server function for results students add |

## Credits

Made by Anas Arfeen and Daksh Sablok. The VIT reports come from their earlier project, [VIT Counselling Predictor](https://github.com/Anasarfeen123/vit-counselling-recommendor).

Collego isn't run by JoSAA, MCC, KEA or VIT. Always check the official sites before you decide.

The code is under the [MIT licence](LICENSE). The typeface is Bricolage Grotesque, under the SIL Open Font License.
