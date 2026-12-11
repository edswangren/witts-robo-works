# Witt's Robo Works

A robot workshop for Witt, a 2nd grader at River Place Elementary (Leander ISD). It practices every Texas Grade 2 math standard (TEKS) with randomized problems. Each problem is a part, ten parts make a build, and Sprocket, a cardboard-box robot, helps along the way.

**Live:** https://edswangren.github.io/witts-robo-works/

## Features

- **Workbenches and builds.** Pick a workbench (strand), pick a topic, and do a build of 10 randomized parts at Tinker, Gear Up, or Turbo difficulty.
- **Read it to me.** Every problem, hint, and explanation can be read aloud with the browser's built-in speech, so reading never gets in the way of the math.
- **Pictures first.** Coins, clocks, rulers, bar graphs, pictographs, shapes, solids, base-ten blocks, and fraction pictures are drawn in the app. Most answers are a tap.
- **Instant feedback.** An optional hint ("Ask Sprocket") and a short worked explanation after every answer.
- **What's happening in class.** The home screen shows the unit Witt's class is on (estimated from the Amplify Desmos Math Texas Grade 2 units and the Leander ISD calendar), and topics are tagged "In class now" and "Coming up".
- **Progress that sticks.** Build Log, best builds, streaks, a Fix-It list of the trickiest topics, and a Trophy Shelf. Everything is saved in the browser; there are no accounts and no server.
- **Printable worksheets.** Any topic, any level, with an answer key.
- **Made for small hands.** Phone first, big tap targets, readable type, and reduced motion respected.

## TEKS coverage

All 43 Grade 2 student expectations (19 TAC §111.4), with 294 problem templates across five workbenches. Every standard has templates at all three levels.

| Workbench | Strand | TEKS | Templates |
|---|---|---|---|
| Number Factory | Number & Operations | 2.2–2.6 | 125 |
| Pattern Circuits | Algebraic Reasoning | 2.7 | 25 |
| Shape Shop | Geometry & Measurement | 2.8–2.9 | 86 |
| Sensor Lab | Data Analysis | 2.10 | 28 |
| Coin Bank | Personal Financial Literacy | 2.11 | 30 |

"★ Power part" marks the key skills that Grade 3 builds on. Curriculum sources, content limits, and the district pacing calendar are in [docs/curriculum.md](docs/curriculum.md).

## Run it locally

Use Node 22 or later.

```bash
npm install
npm run dev        # http://localhost:5173/witts-robo-works/
npm test           # unit tests (Vitest)
npm run e2e        # end-to-end tests (Playwright); first time: npx playwright install
npm run lint
npm run build      # type-check and production build to dist/
```

## Deploy

Every push to `main` runs [the deploy workflow](.github/workflows/deploy.yml). It installs dependencies, runs the unit tests, builds, and publishes to GitHub Pages. A failing test stops the deploy. The end-to-end suite runs locally before pushing.

The app is served from `/witts-robo-works/`, so `base` in `vite.config.ts` must match the repo name. It uses hash URLs (`#/practice/2.4C`) because GitHub Pages can't route single-page apps.

Built with React, TypeScript, Vite, and Tailwind CSS. Sibling of Beck's Grade 4 app and Max's grade 6–7 app.
