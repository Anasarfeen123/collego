# Updating the data

## Every year

1. Download the new cutoffs: `python3 tools/fetch_josaa.py new.csv 2027 last`. Change `CURRENT` at the top of that script to the year JoSAA is running now. Add `csab` to the end for CSAB's special rounds, save them as `data/csab-YEAR-last.csv.gz`, and run `tools/build_csab.py`.
2. Compress the file into `data/`, using the same naming as the others.
3. Change the years at the top of `tools/build_data.py`, run it, then update the years in the page's text.
4. For NEET, download the final results for rounds 1 to 3 from MCC. Turn each into a CSV with `tools/read_mcc.py` (it needs `pip install pymupdf`), compress them as `data/neet-YEAR-ROUND.csv.gz`, and run `tools/build_neet.py`. You need all three years. These files have a row for each student, so they're kept out of the repo.
5. For KCET, turn KEA's round 1 to 3 PDFs into CSVs with `tools/read_kea.py`, compress them as `data/kcet-YEAR-ROUND.csv.gz`, add the year to `tools/build_kcet.py` and run it.
6. For ranks from marks, add the new year to the `data/marks-*.csv` files and `data/jee-main-candidates.csv`. `tools/read_jeeadv.py` reads the JEE Advanced report, and the rest are short enough to type. Run `tools/build_marks.py`, which stops if the numbers don't fit together, then change the years in `guess` in `public/app.js`. For the front page, run `tools/build_start.py` after that. To refresh the college photos and facts, run `tools/fetch_colleges.py` (it needs Pillow) and then `tools/build_colleges.py`.
7. Check the home-state rules against JoSAA's new business rules.

Every day, `.github/workflows/watch.yml` runs `tools/watch_exams.py`, which looks for the next year on the official sites. It opens a GitHub issue when an exam is announced, when results seem to be out, and when closing ranks seem to be out. GitHub emails you about the issue if you watch the repo. GitHub pauses scheduled jobs after 60 days without a commit, so if you get an email about that, press the button to turn it back on.

### Exam dates

They're typed by hand into `public/exams.js` from the official sites. Change `CHECKED` whenever you check them again.

### The rules, papers and scholarships

`public/seat.js` holds them all, each with a link to its official paper. Read the new papers every year, and change the last dates in `till`. Check the names of the rounds too, because they change.

### What students reported

With sign-in on, students add this year's results from the day after each exam. [The sign-in guide](../supabase/README.md#results-for-a-new-year) says how to save them and how to open the next year.

## How each file is made

### VIT's reports

Download the form's answers as an Excel file, keep it out of the repo, and run `tools/read_vit_forms.py`. It keeps only the year, campus, branch, fee category and a rounded rank, and prints what it leaves out. Then run `tools/build_data.py` and `tools/build_start.py`.

### Kerala and West Bengal

`tools/read_keam.py` reads CEE Kerala's PDFs and `tools/fetch_wbjee.py` fetches the West Bengal board's tables. `tools/build_keam.py` and `tools/build_wbjee.py` then make the files the site uses.

### Tamil Nadu's lists

Save the PDFs named at the top of `tools/read_tnea.py` in a folder, run it, then `tools/build_tnea.py`. The lists have a row for every student, so only the last rank of each seat is written to `data/`. Never commit the PDFs.

### State NEET seats

Save the two states' allotment PDFs, run `tools/read_state_neet.py` on them, then `tools/build_neet_state.py`. The PDFs name every candidate, so keep them out of the repo. Only the last rank for each college and kind of seat is stored.

### MHT CET and KCET

Each is saved in two parts by `tools/packed.py`: `-now.json` has 2026 and 2025, and `-past.json` has 2024 and round 1. The page shows results from the first and then adds the second.

### Fees

COMEDK's are for each course: save its seat and fee PDF, run `python3 -I tools/read_comedk_fees.py fees.pdf data/comedk-fees-2026.csv`, then `tools/build_comedk.py`. KCET's and NIT tuition are typed into `FEES` in `public/exams.js`, with links to their sources.

### NIRF ranks

NIRF's site turns away scripts, so save a ranking page from a browser and run `tools/read_nirf.py`, then `tools/build_colleges.py`. `data/nirf-colleges.csv` says which college is which.

### College photos

`data/photo-picks.csv` lists extra photos from Wikimedia Commons, each picked after looking at it. [Where the numbers come from](data.md#college-photos-and-facts) says how to add one. Afterwards, run `tools/build_thumbs.py` for the small copies phones use.

## How the pages are made

### Exam pages

`tools/build_pages.py` makes each exam's page from `public/index.html`. Edit that file or the words in the script, never the pages themselves.

### College pages

`tools/build_site.mjs` makes a page for each college when the site is published, so search engines can find them. It also adds a release number to scripts and data, so a browser never mixes two releases. These pages aren't kept in the repo.

People search for nicknames like "rvce", so `public/names.js` lists them.

`public/proper.js` spells out the names counselling sites shorten. The official name is still the key everywhere.

### Languages

`tools/translate.py` drafts Hindi, Kannada and Marathi with [IndicTrans2](https://github.com/AI4Bharat/IndicTrans2) and translates each line back to English, so mistakes are easier to spot. AI4Bharat asks you to accept its terms on Hugging Face first.

Drafts go into `data/translations`. A fluent reader corrects them and writes `yes` under `checked`, then `tools/build_lang.py` puts them on the site. The language switch stays hidden until nine in ten lines of a language are checked.

### Counting visits

`public/usage.js` counts how the site is used without anything that identifies someone. The PostHog key is in `public/config.js`. Empty it to turn counting off. It never runs on localhost.
