<div align="center">

# Collego

Enter your JEE, NEET, KCET or VITEEE rank and see which colleges it could get you, using real closing ranks.

[![Open Collego](https://img.shields.io/badge/Open%20Collego-a84b00?style=for-the-badge)](https://anasarfeen123.github.io/collego/)

[![Licence: MIT](https://img.shields.io/badge/licence-MIT-59636e)](LICENSE)

![Collego showing colleges for a JEE rank. A vertical line marks the rank, and each college is a dot on one side of it or the other.](docs/screenshot.png)

</div>

Your rank is the line down the page. Seats that closed after it are on the green side, so you'd have got in. Seats that closed before it are on the other side.

## What it does

- **JEE:** covers BTech and science seats at 135 institutes in JoSAA counselling, including the IITs, NITs and IIITs. It takes your category, home state, women-only seats and PwD seats into account.
- **NEET:** covers MBBS and BDS seats at 607 colleges in MCC's all India counselling, including AIIMS, government colleges and private (deemed) ones. State counselling isn't included.
- **KCET:** covers engineering at 238 Karnataka colleges, with the rural and Kannada medium quotas. Kalyana Karnataka (371(J)) seats aren't included.
- **VIT:** shows the fee category that students with ranks near yours said they got in 2025.
- **My list:** put your choices in order and see which seat that list would have won in 2026.

Your ranks and list stay on your device.

## Where the numbers come from

| | Source | How far to trust it |
|---|---|---|
| JEE | [JoSAA's official closing ranks](https://josaa.admissions.nic.in/applicant/SeatAllotmentResult/CurrentORCR.aspx), last round of 2024, 2025 and 2026 | Official figures. The chances are our own estimate. |
| NEET | [MCC's official allotment lists](https://mcc.nic.in/ug-medical-counselling/), rounds 1 to 3 of 2024, 2025 and 2026 | We worked out the closing ranks from the lists. The chances are rougher than JEE's. |
| KCET | KEA's cutoff PDFs for rounds 1 to 3 of 2025 and 2026, and the [r/kcet community's database](https://github.com/r-kcet/kcet-cutoff-data) (MIT) for 2021 to 2024 | 2026 round 3 is the provisional list. We couldn't check 2021 to 2024 against KEA's own files. |
| VIT | 202 ranks reported by students in 2025 | Nobody has checked them, and many branches have only one or two. VIT doesn't publish cutoffs. |

Architecture and planning are left out because they use separate ranks. CSAB's special rounds aren't included.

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

There's nothing to install. You need Python 3 to serve the page, and Node.js 20 or newer for the tests.

```bash
git clone https://github.com/Anasarfeen123/collego.git
cd collego
npm start        # then open http://localhost:8000
npm test
```

## Update it for a new year

1. Download the new cutoffs: `python3 tools/fetch_josaa.py new.csv 2027 last`. Change `CURRENT` at the top of that script to the year JoSAA is running now.
2. Compress the file into `data/`, using the same naming as the others.
3. Change the years at the top of `tools/build_data.py`, run it, then update the years in the page's text.
4. For NEET, download the final results for rounds 1 to 3 from MCC. Turn each into a CSV with `tools/read_mcc.py` (it needs `pip install pymupdf`), compress them as `data/neet-YEAR-ROUND.csv.gz`, and run `tools/build_neet.py`. You need all three years. These files have a row for each student, so they're kept out of the repo.
5. For KCET, turn KEA's round 1 to 3 PDFs into CSVs with `tools/read_kea.py`, compress them as `data/kcet-YEAR-ROUND.csv.gz`, add the year to `tools/build_kcet.py` and run it.
6. Check the home-state rules against JoSAA's new business rules.

## How it's organised

| Path | What it holds |
|---|---|
| `public/` | The website |
| `public/engine.js` | Who can take which seat, and the chances |
| `data/` | The original JoSAA tables and VIT reports |
| `tools/` | Scripts that download and prepare the data |
| `prototype/` | The first design of Collego, which used made-up data |

## Credits

Made by Anas Arfeen and Daksh Sablok. The VIT reports come from their earlier project, [VIT Counselling Predictor](https://github.com/Anasarfeen123/vit-counselling-recommendor).

Collego isn't run by JoSAA, MCC, KEA or VIT. Always check the official sites before you decide.

The code is under the [MIT licence](LICENSE). The typeface is Bricolage Grotesque, under the SIL Open Font License.
