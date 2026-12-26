# Where the numbers come from

The official sources, and how far to trust each one. `public/sources.js` lists the same thing on the site, so change its row whenever a data file changes.

## Closing ranks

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
| VIT | 946 seats students reported in our own forms, 506 from 2026 and 440 from 2025, and how full each fee category was after each 2025 counselling phase. Fees are from [VIT's fee page](https://vit.ac.in/admission/ug/fee-structure), and the 2027 branches from [its programme list](https://vit.ac.in/programmes-offered-ug-admissions). | Nobody has checked the reports. Ranks are rounded, and names, emails, dates and screenshots never enter the repo. `data/vit-reports.csv` also lists the answers we left out and why. VIT doesn't publish cutoffs. |

Architecture and planning are left out because they use separate ranks. [CSAB's](https://csab.nic.in/) official closing ranks for its last special round of 2024, 2025 and 2026 are shown beside JoSAA's, but never count towards a chance, because so few seats are left by then.

Colleges are often renamed between years. We match them on the distinctive words in their names and addresses, and leave the past years blank when a match isn't clear. NEET colleges' states are worked out from their names and addresses.

### KCET's community database

It has some wrong cells for 2025, where a number that wraps in the PDF is joined to the next one (rank 121,655 became 5,121,655). That's why 2025 and 2026 are read from the PDFs with `tools/read_kea.py`. For 2026, all 50,229 cutoffs match the database, apart from rounding.

## Ranks from marks

| | How it works | Source |
|---|---|---|
| JEE Main | The share of people above your percentile, times how many sat the exam | [NTA's result notices](https://jeemain.nta.nic.in/). The [2026 notice](https://cdnbbsr.s3waas.gov.in/s3f8e59f4b2fe7c5705bf878bbd494ccdf/uploads/2026/04/20260420809492136.pdf) is a scan. We read the candidate total from it, and took its cutoffs from [a transcription](https://mycollegepath.in/jee-main-2026-category-wise-analysis.html). |
| JEE Advanced | The marks at every 100th rank, for the common list and each category | The IITs' official reports for [2025](https://jeeadv.ac.in/reports/2025.pdf) and [2026](https://jeeadv.ac.in/reports/2026.pdf) |
| NEET | The marks at certain ranks, plus how many people were in each band of marks | NTA's result notices for [2025](https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2025/06/2025061472.pdf) and [2026](https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2026/07/20260716180970800.pdf) (last pages) |

To check the JEE Main method, we worked out the rank at the General cutoff for JEE Advanced and compared it with how many people made that list. It was 0.5% out in 2025 and 0.1% out in 2026.

Papers change every year, so the same marks can get a very different rank. In NEET, 560 marks was about rank 8,000 in 2025 and 29,000 in 2026. That's why Collego shows both years. KEA, COMEDK and VIT don't publish marks for ranks. For those, Collego shows the range that other sites' estimates cover, and says so. They're in `data/marks-estimates.csv` with their sources. MHT CET percentiles use the percentile and merit number pairs printed in the 2026 cutoff lists.

## JEE Main marks to percentile

NTA doesn't publish the marks behind each percentile, so this is the least certain part of Collego. `data/jee-main-shifts.csv` holds estimates that other people made after each result, for all 38 shifts of 2025 and 2026:

| Shifts | Source |
|---|---|
| 2025, January and April | [Vedantu](https://www.vedantu.com/jee-main/jee-main-marks-vs-percentile-2025) |
| 2026, January | A sheet put together by students |
| 2026, April | [JEEPredictor](https://jeepredictor.in/articles/jee-mains-marks-vs-percentile-vs-rank-2026) and [Competishun](https://competishun.com/jee-main-2026-final-cutoff-marks-vs-percentile-shift-wise-analysis/) (it has no 8 April) |

The first two were collected by [jee-percentile-predictor](https://github.com/AdityaOnam/jee-percentile-predictor) (MIT).

NTA has given one thing to check against: in April 2026, the 99th percentile needed [165 marks in the hardest shift and 196 in the easiest](https://x.com/NTA_Exams/status/2046507802877931686). These estimates say 160 and 195. So Collego allows 5 marks either way, and shows the whole range when two sources disagree. For some shifts they are over 10 marks apart.

Left out: Competishun's January 2026 table, because its 22 January row is the same as one of 2025's. Also 2024, where sources put the 99th percentile for one shift at both 185 and 236 marks.

## Fees

Every fee comes from an official paper. Where we have no official figure, none is shown. `data/josaa-fees.csv` holds the ones read from JoSAA's college profiles.

## Exam dates

These are typed by hand from the official sites. KCET's 2027 dates are from a news report of KEA's announcement, because its own notice wasn't up yet, and the page says so. KCET's pattern came from Careers360, because KEA's brochure for the new year isn't out.

## College photos and facts

Photos, founding years, websites and locations come from Wikipedia. `data/college-pages.csv` says which article is about which college, and was checked by hand. Where no article clearly matched, the college has no photo. Only freely licensed photos are used. Their authors and licences are in `data/colleges.csv` and on each college's page, and the MIT licence doesn't cover them.

`data/photo-picks.csv` lists extra photos from Wikimedia Commons, each picked after looking at it. To add one, put in the Wikipedia article's title and the Commons file name, then run `tools/fetch_extras.py` (it needs Pillow) and `tools/build_colleges.py`. Introductions are the first lines of each Wikipedia article, under CC BY-SA 4.0.

Colleges without a photo show their logo if there is one. Logos belong to the colleges and are only there to identify them. `data/logo-skip.txt` and `data/photo-skip.txt` list files we looked at and left out.
