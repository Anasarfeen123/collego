<div align="center">

# Collego

**See the colleges your rank can get you.**

Enter a rank from any of ten Indian entrance exams and see which engineering and medical colleges are safe, close or a long shot, going by real closing ranks.

[![Open Collego](https://img.shields.io/badge/Open%20Collego-3f5f00?style=for-the-badge)](https://anasarfeen123.github.io/collego/)

[![Tests](https://github.com/Anasarfeen123/collego/actions/workflows/site.yml/badge.svg?branch=main)](https://github.com/Anasarfeen123/collego/actions/workflows/site.yml)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-59636e)](LICENSE)

![The front page, with a box to pick an exam and type a rank.](docs/screenshot.png)

</div>

It's free, with no ads and no sign-up. Your exact rank stays in your browser.

## What you can do

- **See your chances.** Every course is marked Safe, Good chance, Either way or Reach, with its closing ranks from the past years.
- **Start with what you have.** A rank, a percentile or marks all work for most exams.
- **Build your choice list.** Collego can draft one from the subjects, places and fees you want. Put it in order, add notes, and get a warning if nothing on it is safe.
- **Practise counselling.** Play the five JoSAA rounds with your own list, and see what Freeze, Float and Slide do.
- **Look up colleges.** Photos, fees, NIRF ranks and closing ranks, with up to four colleges side by side.
- **Show your parents.** Send a page with your list, its fees, your chances and the dates. They don't need an account.
- **Add your result.** Once sign-in is on, students can add this year's marks and ranks, so the next person sees how the new paper compares.
- **Keep track of dates.** What's coming up for each exam, with reminders for your calendar.

![Results for a JEE Main rank, with the number of safe courses, filters, and a list of colleges with their closing ranks.](docs/results.png)

## Exams

| Exam | What it covers | Not included |
|---|---|---|
| [JEE Main](https://anasarfeen123.github.io/collego/jee-main/) | NITs, IIITs and other institutes in JoSAA counselling, by category, home state, women-only and PwD seats | Architecture and planning |
| [JEE Advanced](https://anasarfeen123.github.io/collego/jee-advanced/) | The IITs and IISc | Architecture and planning |
| [NEET](https://anasarfeen123.github.io/collego/neet/) | MBBS and BDS at 607 colleges in MCC's all India counselling, and last ranks from Karnataka's and Maharashtra's own 2026 counselling | Other states' own counselling |
| [KCET](https://anasarfeen123.github.io/collego/kcet/) | Engineering at 238 Karnataka colleges, with rural and Kannada medium quotas | Kalyana Karnataka (371(J)) seats |
| [COMEDK](https://anasarfeen123.github.io/collego/comedk/) | Engineering at 147 Karnataka colleges, with Kalyana Karnataka seats | |
| [MHT CET](https://anasarfeen123.github.io/collego/mht-cet/) | Engineering at 387 Maharashtra colleges, by category, home university, women-only seats and fee waiver | Seats for other states and for minorities |
| [TNEA](https://anasarfeen123.github.io/collego/tnea/) | Engineering at 419 Tamil Nadu colleges, from a rank or a cutoff mark out of 200 | The 7.5% government school seats, and those for sports, disability and ex-servicemen's children |
| [KEAM](https://anasarfeen123.github.io/collego/keam/) | Engineering at 141 Kerala colleges, with reserved categories, fee waiver seats and the rules for students from elsewhere | Architecture, and the sports, disability and management quotas |
| [WBJEE](https://anasarfeen123.github.io/collego/wbjee/) | Engineering at 87 West Bengal colleges, by category, home state and fee waiver | JEE Main seats |
| [VITEEE](https://anasarfeen123.github.io/collego/viteee/) | Every branch, campus and fee category at VIT | |

## Can I trust it?

Closing ranks come from the official counselling bodies, except VIT's, which students reported, and KCET's for 2021 to 2024, which come from a community database. The chances are Collego's own estimate.

To check them, we predicted 2026 for JEE using only earlier years. Of the seats Collego called Safe, **96% stayed open**. Some exams are less certain than that, NEET and VITEEE most of all.

- [Where the numbers come from](docs/data.md)
- [How the chances are worked out, and how well they held up](docs/chances.md)

## Run it on your computer

There's nothing to install. You need Python 3 to serve the site, and Node.js 20 or newer for the tests and the preview.

```bash
git clone https://github.com/Anasarfeen123/collego.git
cd collego
npm start        # http://localhost:8000
npm run preview  # the site as it's published, at http://localhost:8080
npm test
```

`tests/browser.mjs` uses the built site in a real browser. The top of that file says how to run it.

## How it's organised

The site is plain HTML, CSS and JavaScript with no framework. Python scripts turn the official papers into the files it reads.

| Path | What it holds |
|---|---|
| `public/` | The website |
| `public/engine.js` | Who can take which seat, and the chances |
| `public/exams.js` | Exam dates and patterns |
| `public/seat.js` | Counselling rules, papers and scholarships |
| `public/config.js` | Keys for sign-in, usage counts and the UPI button. Leave one empty to turn it off. |
| `data/` | The original tables, notices and VIT reports |
| `tools/` | Scripts that download and prepare the data |
| `supabase/` | The database and server function for sign-in |
| `docs/` | The guides below |

## Guides

- [Updating the data](docs/updating.md): what to do each year, and how each file is made
- [Setting up sign-in](supabase/README.md): it's switched off until you do this

## Help out

Found a wrong rank, fee or photo? Press **Report a mistake** on the site, or [open an issue](https://github.com/Anasarfeen123/collego/issues) with a link to the right figure. Issues are public, so leave out your rank and anything private.

For a change to the code, run `npm test` before you open a pull request. Edit `public/index.html`, never the exam pages made from it. Never commit allotment lists that have a row for each student.

## Credits

Made by Anas Arfeen and Daksh Sablok. The VIT reports come from their earlier project, [VIT Counselling Predictor](https://github.com/Anasarfeen123/vit-counselling-recommendor).

Collego isn't run by JoSAA, MCC, KEA, VIT or any other counselling body. Always check the official sites before you decide.

The code is under the [MIT licence](LICENSE). College photos have their own licences, listed in `data/colleges.csv` and on each college's page. The typeface is Bricolage Grotesque, under the SIL Open Font License.
