# Witt's Robo Works

2nd-grade Texas TEKS math practice for Witten ("Witt", age 7) at River Place Elementary (Leander ISD). Sibling of Beck's app in `../becks-brain-gym` (Grade 4) and Max's in `../tx-teks-tutoring`. Witt builds robots out of boxes, wires, and any parts he can find, so the app is a robot workshop.

The repo is public. The only personal details allowed in code, copy, commits, or docs are the approved ones: first name and nickname (Witten, Witt), school (River Place Elementary), and district (Leander ISD). Beck may be named as "Beck" in docs. No last name, teacher names, photos, addresses, real scores, or other details the parent mentions in chat. Beck's Titans mascot and navy/silver colors are not Witt's; don't carry them over.

## Commands

```bash
npm run dev                                   # http://localhost:5173/witts-robo-works/ (base path required)
npm test                                      # all unit tests (vitest run), a few seconds
npx vitest run src/__tests__/pacing.test.ts   # one file
npx vitest run -t "2.4C"                      # tests whose name contains 2.4C
npm run lint                                  # eslint
npm run build                                 # tsc -b && vite build -> dist/ (also the typecheck)
npm run preview                               # serve dist/ at http://localhost:4173/witts-robo-works/
npm run e2e                                   # Playwright, both projects (desktop Chromium, iPhone WebKit), a few minutes
npm run e2e -- e2e/landing.spec.ts --project=desktop-chromium   # one spec, one browser
npm run e2e:headed                            # watch it run; e2e:ui and e2e:report also exist
npx playwright install chromium webkit        # once per machine, if browsers are missing
```

## Learning model

Same engine as Beck's app: each Grade 2 TEKS student expectation (e.g. 2.4C) has randomized problem templates at three difficulties (kid-facing: Tinker, Gear Up, Turbo; easy/Tinker is the default). A problem is a "part" and a set of 10 is a "build". Progress, the Build Log, and Fix-It weak spots (per code, by error rate) live in localStorage. Any topic prints as a worksheet with an answer key (`#/print/2.4C?d=easy&n=20`). The finish screen's "next move" is a plain level ladder on the same code: 8+ of 10 steps up, 5 or fewer steps down.

Witt is 7, so every problem, hint, and worked solution has a "Read it to me" button (browser `speechSynthesis`, hidden when unsupported). A template can set `speak` on a generated problem when `questionText` wouldn't sound right read aloud.

The "class now" card and topic badges follow the Leander ISD pacing (Amplify Desmos Math Texas Grade 2 units, estimated dates) so Witt can warm up on what his class is doing. "★ Power part" marks the key skills: Grade 2 codes that feed a Grade 3 readiness standard. Grade 2 has no state test; never mention STAAR in kid copy.

Builds earn trophies: medals (per code and level), effort trophies (showing up, not accuracy; nothing can be lost), and workbench "Boss" trophies. Trophies unlock robot parts (61, from a box head to a Banana Blaster), and Witt builds his own robot from them in the Robot Bay ("My Robot" tab). Pairs like arms and eyes unlock one piece at a time so he can mix and match. The Trophy Shelf stays as the full list of what's left to earn. Design and decisions: `docs/robot-parts.md`.

## Where to change things

- Kid-facing copy: `src/config/brand.ts` only. Components read strings from `brand`, including the pacing card copy, per-unit blurbs, station names, and difficulty labels.
- Colors: CSS tokens in `:root` of `src/index.css`; Tailwind utilities come from them (`bg-brand-primary`, `text-strand-3-ink`). Strand classes are mapped in `src/config/strand-styles.ts`.
- Mascot: Sprocket, an original cardboard-box robot, `src/components/Mascot.tsx`, colored by `--mascot-*` tokens. `public/favicon.svg` is a hand-copied head with hardcoded colors; update both together.
- Read-aloud: `src/utils/speech.ts` (`toSpeech()` turns symbols and numbers into words) and the `SpeakButton` component. `GeneratedProblem.speak` in `src/templates/types.ts` overrides the spoken question.
- Templates: `src/templates/strand-N/teks-2.X.ts`, each exporting `teks2XTemplates` (`teks22Templates`, `teks210Templates`), all wired in `src/templates/registry.ts`. Figures come from `src/utils/svg*.ts` (coins, clocks, rulers, graphs, shapes, solids, fraction parts, base-ten blocks, area grids, number lines).
- Catalog: `src/data/teks-catalog.ts` (43 codes, 5 strands; `readiness: true` marks the "★ Power part" key skills). Pacing calendar: `src/data/pacing.ts`. Next move: `src/data/next-step.ts`.
- Trophy Shelf (`#/trophies`): rules in `src/data/trophies.ts` (pure; derived from the build log), copy in `brand.trophies`, art in `src/components/TrophyIcon.tsx`. Medals: 8+ on a build; bronze/silver/gold = Tinker/Gear Up/Turbo, one slot per level a code has templates for. `wrw-trophies` stores only the ids Witt has seen (for "New!" tags), so changing a rule re-derives everything and never strips history, but renaming a trophy id re-marks it new.
- Robot Bay (`#/robot`, `src/components/RobotBay.tsx`): parts catalog and unlock rules in `src/data/robot-parts.ts` (pure; derived from earned trophies, medals unlock by count), drawings in `src/components/robot/PartArt.tsx` (`--part-*` tokens), names and copy in `brand.robot`. `wrw-robot` stores the seen part ids (also a ratchet: a seen part stays owned) and the layout, normalized to a 320 × 400 build area. The finish screen (`TrophyUnlocked.tsx`) shows new parts first. Adding a part: `docs/robot-parts.md`.
- Curriculum facts (TEKS source, key skills, Grade 2 content limits, hands-on standards, where the pacing dates came from, Grade 3 preview): `docs/curriculum.md`. Read it before writing problems or changing pacing.

## Gotchas

- localStorage: every key goes through `storageKey()` and gets the `wrw-` prefix (`wrw-progress`, `wrw-sessions`, `wrw-trophies`, `wrw-robot`). `bbg-` is Beck's app; both apps share the `edswangren.github.io` origin, so a wrong prefix reads or clobbers his data. Renaming a key, changing the prefix, or changing a stored shape without a migration in the store's `load()` wipes Witt's progress. The stores carry `version: 1`; bump it and migrate. Progress and weak spots are keyed by code, so renaming a code orphans history.
- Weak spots hold codes, not template ids. Despite its name, `Mistake.templateId` stores the missed part's code; `getWeakSpots` counts `session.reps` per code and falls back to `mistakes` for older sessions.
- Grade 2 only. No Grade 1 or Grade 3 content, no "review" or "next grade" framing in kid copy. Content limits (numbers to 1,200, coins to $1, no × or ÷, fractions in words only, no elapsed time, no unit conversions, graphs with up to 4 categories) are in `docs/curriculum.md` and `.claude/rules/templates.md`.
- Fractions are words ("one fourth", "three eighths"): never `a/b`, never a `fraction` answer format, never KaTeX.
- Dates: everything in `pacing.ts` is a pure function of a `today: Date` argument and compares local `YYYY-MM-DD` strings. Never read the clock there. Components read it once (`useState(() => new Date())`) and pass it down. Unit tests build fixed dates (`new Date(2026, 11, 9, 12)`); E2E pins the browser clock with Playwright's `page.clock`. `pacing.test.ts` hardcodes the current school year's dates, so it changes with the calendar.
- GitHub Pages: the site lives under `/witts-robo-works/`, so `vite.config.ts` has `base: '/witts-robo-works/'`; it must match the repo name. The app uses `createHashRouter` on purpose. Pages has no SPA fallback, so `BrowserRouter` deep links would 404. Links use router paths (`/practice/2.4C`); never hardcode the base path.
- Tailwind v4 only sees literal class names. Build them from a lookup like `strand-styles.ts`, not `` `bg-strand-${id}` ``.
- `npm run build` runs `tsc -b` with `noUnusedLocals`; an unused import fails the build (and CI) even when tests pass.
- Unit tests are only `src/**/*.test.{ts,tsx}` (the `test.include` in `vite.config.ts`). Playwright specs live in `e2e/`. E2E builds its own bundle with `--mode test` into `dist-e2e/` and serves it on port 4317 (`E2E_PORT=4337 npm run e2e` if another session holds it). In that mode only, `PracticeSession` exposes the answer as `data-test-*` attributes and deals templates round-robin instead of at random. Keep both behind `import.meta.env.MODE === 'test'`.
- Speech is never required: every screen works when `speechSynthesis` is missing (the button hides), and specs must not depend on audio.

## Testing

- `src/__tests__/templates.test.ts` covers every registered template on its own: 50 generations each, the correct answer passes `checkAnswer`, the multiple-choice contract, well-formed SVG, `strand`/`teksCode` matching the catalog, and an easy template for every code. New templates need no harness edits. Put template-specific checks in a `teks-*.test.ts` file and figure-builder checks in `svg-*.test.ts`.
- `e2e/practice-all.spec.ts` plays every registered template once, on the phone project only: figures fit, no sideways scroll, no leaked text, and the right answer is accepted. It also covers new templates automatically. Its known-issues list holds template ids the content work still owes fixes; remove an entry when you fix that template.
- Playwright projects: `desktop-chromium` and `mobile-webkit` (iPhone 13). Everything except `practice-all` and `tap-targets` (phone only) runs on both; keyboard tests are desktop only. `a11y.spec.ts` runs axe with `color-contrast` disabled (accessibility isn't a requirement here; the other checks catch broken labels and roles).
- Before pushing, all four pass: `npm test`, `npm run lint`, `npm run build`, `npm run e2e`.
- CI (`.github/workflows/deploy.yml`) runs `npm ci`, `npx vitest run`, and `npm run build` on every push to `main`. A failure blocks the deploy. E2E runs only locally.
- Check UI changes yourself in a browser at phone width (375px) and desktop. Don't ask the parent to verify.

## Workflow

- The parent's flow is implement, then test (unit and E2E), then push. Never push untested work.
- Pushing to `main` deploys to https://edswangren.github.io/witts-robo-works/, which Witt uses. Use `/deploy` for it.

## Skills and rules

- `/add-templates`: add or fix templates for a Grade 2 TEKS code, with a sample-dump review.
- `/update-pacing`: new school year, or Witt's class is ahead of or behind the calendar.
- `/deploy`: verify, commit, push, and check the deploy. Run it only when asked.
- `/new-grade`: add Grade 3 when Witt moves up (2027–28).
- `.claude/rules/templates.md` loads for `src/templates/**` and `src/utils/**`. `.claude/rules/ui-and-copy.md` loads for components, config, and `index.css`.

<!-- Maintainer: keep this file under ~100 lines. Facts readable from the code don't belong here; put procedures in skills and file-specific rules in .claude/rules/. -->
