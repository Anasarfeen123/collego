# Collego

**Everything after the exam.** A design prototype for a site that helps Indian students choose a college once their entrance results are out.

![Collego's home page, with the headline "Find the college that fits you. Not just your rank."](docs/screenshot.png)

> [!NOTE]
> This is a front-end prototype. The colleges, cutoffs, forum posts and AI replies are sample data in `app.js`, so **don't use its predictions for real counselling choices**.

## What you can try

- **Predictor:** enter a rank, category and branch to see colleges marked as high chance, good chance or risky.
- **Planner:** a timeline of counselling rounds, with a checklist for each deadline.
- **Forums:** discussion cards you can upvote.
- **AI counsellor and notifications:** panels that slide out from behind the main card.
- **Quick search:** press <kbd>Ctrl</kbd>/<kbd>Cmd</kbd> + <kbd>K</kbd> to jump anywhere.
- **Light and dark themes:** your choice is remembered.

## Run it

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
git clone https://github.com/Anasarfeen123/collego.git
cd collego
npm install
npm run dev
```

It's plain HTML, CSS and JavaScript, with Vite as the development server.

## How it's organised

| File | What it does |
|---|---|
| `index.html` | All the pages and panels |
| `index.css` | Themes, layout and animation |
| `app.js` | Sample data and everything interactive |
| [`COLLEGO_DESIGN_SYSTEM.md`](COLLEGO_DESIGN_SYSTEM.md) | Colours, type and component rules |
| [`collego_landing_page_design.md`](collego_landing_page_design.md) | The thinking behind the landing page |

## What it would need to become real

- Past JoSAA and CSAB cutoffs in place of the sample colleges
- A server and accounts for the forums
- A real model behind the AI counsellor
