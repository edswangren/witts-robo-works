---
paths:
  - "src/components/**"
  - "src/config/**"
  - "src/index.css"
  - "src/App.tsx"
  - "index.html"
  - "public/**"
---

# UI, copy, and theme

## Copy

- Every kid-facing string lives in `src/config/brand.ts`. That includes labels, aria-labels, empty states, spoken-only strings, and pluralized phrases (written as functions, e.g. `count: (earned, total) => ...`). Components hold no literal copy.
- Voice: a robot workshop. A problem is a part, a set of 10 is a build ("Part 3 of 10", "Build complete!"), a best score is a best build, strands are workbenches (Number Factory, Pattern Circuits, Shape Shop, Sensor Lab, Coin Bank), the home tab is the Workshop, weak spots are Fix-It, and the log is the Build Log. Levels are Tinker, Gear Up, and Turbo. Sprocket, an original robot built from a cardboard box, is the mascot and gives hints ("Ask Sprocket", "Sprocket says:"). Robot sounds (Beep boop! Bzzt! Gears turning!) fit.
- Reading level is early 2nd grade: a 7-year-old reading on his own. Very short sentences, simple words, upbeat. Use Witt's name sometimes. Wrong-answer messages are always kind; never tease about a score.
- Grade 2 has no state test. Never mention STAAR, tests, or "next grade" to Witt. Key skills are "★ Power part".
- The public-repo rule applies to copy too: Witten, Witt, River Place Elementary, and Leander ISD only. Beck's Titans mascot and navy and silver are not Witt's.
- Message arrays (`greetings`, `correctMessages`, ...) must stay non-empty; `src/__tests__/brand.test.ts` checks this.

## Read-aloud

- The `SpeakButton` ("Read it to me") uses `src/utils/speech.ts` over the browser's `speechSynthesis`. It renders nothing when speech is unsupported, so no screen depends on it.
- Problems go through `problemToSpeech()`: `speak` when set, otherwise `toSpeech(questionText)`, then the choices. Hints and worked solutions go through `toSpeech()` too.
- Starting a new utterance cancels the one playing. Stop speech when the problem changes or the screen unmounts.
- The button is a real `<button>` with an aria-label from `brand`, at least 44px, and works by keyboard.

## Color and type

- Use tokens only. Add or change colors in `:root` in `src/index.css`, expose them in `@theme inline`, and use the generated utilities (`bg-brand-accent`, `text-ink-muted`). Components have no hex values and no Tailwind palette colors (`blue-600`).
- Palette: robot workshop, not school colors (no navy or blue-and-silver). Gunmetal steel plates (`bg-plate`, `bg-plate-deep`) for the header and heroes, safety orange (`brand-primary`) for everything you press (buttons, selected states, links; Fix-It and Ask Sprocket share it as `brand-secondary`), hazard-yellow accent (caution tape, highlights, the Check button), kraft-cardboard page background, graphite ink. Strand colors are circuit-board LEDs: 1 cyan, 2 signal red, 3 violet, 4 amber, 5 green. Workshop details live in `index.css`: `.hazard` (caution-tape stripes on hero and finish-card edges and under the header), `.bolts` (corner bolts on a positioned plate), `.brushed` (steel grain over a plate fill), and `.halftone` (circuit traces on the hero plates, colored by `--plate-trace`).
- Tailwind v4 needs literal class names. For per-strand styling, add to `src/config/strand-styles.ts`. Don't build `` `text-strand-${id}` ``.
- Accessibility is not a requirement for this app (the parent's call: one 7-year-old with good eyesight and hearing), so pick colors for the look, not a contrast ratio. Readability for a young reader still is: problem text, answers, and hints stay graphite (`text-ink`) on white cards, reading text stays big (`text-sm` and up) and bold where it carries meaning, and colored text is for short labels, titles, and big numbers. Raw yellow (`--brand-accent`, `--strand-4`) disappears as text on white, so yellow text on white uses `--brand-accent-ink` or `--strand-4-ink`, and text on yellow uses `--brand-on-accent`. Each `--strand-N` has `-ink` (the wire color as text on white) and `-on` (text on the plate). `e2e/a11y.spec.ts` still runs axe with `color-contrast` off; its other checks catch real breakage (missing labels, broken roles), so keep them passing.
- Sprocket's colors are the `--mascot-*` tokens. `public/favicon.svg` hardcodes the same values, so change both together.
- The type scale is kid-sized. `text-sm` is 16px, and nothing smaller is used for reading text.

## Layout and interaction

- Mobile first. Witt mostly uses a phone or tablet. Design at 375px wide, then add `sm:` and up.
- Tap targets are at least 44px (`min-h-11`, or `min-h-12` for primary buttons). Whole rows and cards are the link, not just a small "Go".
- Every interactive element has a visible focus style (the `--focus-ring` tokens) and works by keyboard. Multiple-choice answers take A–D keys.
- Motion uses the keyframes in `index.css`. Every animation must be disabled under `prefers-reduced-motion`. The global rule handles CSS animations; for JS-driven motion, check `matchMedia('(prefers-reduced-motion: reduce)')`.
- Screens must print cleanly. Hide chrome (including the speaker button) with `no-print`. Worksheets (`PrintWorksheet.tsx`) print in black and white.

## Routing and dates

- Routes are in `src/App.tsx` under `createHashRouter`. Link with router paths (`to="/practice/2.4C"`), never with `/witts-robo-works/` or `#/` written out. Public assets referenced from code use `import.meta.env.BASE_URL`.
- Components that need today's date read the clock once (`useState(() => new Date())`) and pass `today` to the pure functions in `src/data/pacing.ts`.

## Verify

Run `npm run lint` and `npm run build`, then look at the change at 375px and at desktop width in the dev server or through `npm run e2e`. Check a keyboard-only pass on anything interactive.
