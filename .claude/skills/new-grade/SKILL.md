---
name: new-grade
description: Add the next grade (Grade 3 for the 2027–28 school year) to Witt's Robo Works, keeping Grade 2 available and keeping Witt's saved progress. Use when Witt moves up from 2nd grade or the parent asks for Grade 3 content.
when_to_use: "Triggers: 'Witt starts 3rd grade', 'add grade 3', 'next school year', summer before a new grade."
argument-hint: "[grade number, default 3]"
---

# Add a grade

Grade: $ARGUMENTS (default 3)

This is a multi-phase project. Run it in plan mode, and settle the design with the parent before writing code.

## Phase 1: research

1. Get the TEKS from 19 TAC §111.5 (Grade 3), https://www.law.cornell.edu/regulations/texas/19-Tex-Admin-Code-SS-111-5. Grade 3 groups roughly as:
   - Number & Operations: 3.2–3.4
   - Algebraic Reasoning: 3.5
   - Geometry & Measurement: 3.6–3.7
   - Data Analysis: 3.8
   - Personal Financial Literacy: 3.9

   Confirm every student expectation from the source.
2. Grade 3 is the first tested grade. Find the readiness standards, the assessed curriculum (https://tea2.tea.texas.gov/data-reports/staar/sst-3-math-assessed-curriculum.pdf), and the test format for that year. Texas replaces STAAR with the SST starting in 2027–28, Witt's Grade 3 year, so check the current TEA pages. The "Grade 3 preview" in `docs/curriculum.md` is a starting point, not a source.
3. Get the Leander ISD Grade 3 pacing (Amplify Desmos Math Texas is district-wide in 2027–28; see `docs/curriculum.md`). Ask the parent first; see `/update-pacing`. Use the Texas edition, not the national one.
4. Read the sibling apps:
   - `../becks-brain-gym` (Beck, Grade 4) has Grade 3 "core" templates in `src/templates/core/` (`number.ts`, `multiply.ts`, `fractions.ts`, `measure-data.ts`) for 17 Grade 3 codes, written at Grade 4 reading level. Good starting material; rewrite the wording for an 8-year-old and the Robo Works voice. Its STAAR notes in `docs/curriculum.md` show the test-style item work.
   - `../tx-teks-tutoring` (Max, grades 6 and 7) has the multi-grade pattern:
     - `src/data/teks-catalog.ts`: the `Grade` type, `SUPPORTED_GRADES`, `grade` on each strand, `getStrand(grade, id)`, `getStrandsByGrade`, `getGradeForCode`, `parseGrade`
     - `src/templates/registry.ts`: imports from `grade-6/` and `grade-7/`, and `hasTemplatesForGrade`
     - `src/App.tsx`: the `/g/:grade/...` routes, plus `RootRedirect` and `LegacyRedirect` for old un-prefixed bookmarks
     - `src/hooks/useGrade.ts`, `src/utils/grade-storage.ts`, `src/components/GradeSelector.tsx`
   - Read them as references, don't copy blindly. Neither uses the `wrw-` prefix, and strand colors here live in `strand-styles.ts`.
5. Write up findings for the parent: the Grade 3 catalog, readiness standards, test format, pacing, and the proposed structure.

## Phase 2: design (ask, don't assume)

Questions to settle with the parent:

- Does Grade 2 stay available, or get replaced? The default recommendation is to keep it, since 2nd-grade gaps (facts within 20, place value, coins, time) show up all through 3rd.
- Which grade opens by default? The recommendation is the current grade, remembered per device under `storageKey('selected-grade')`, which gives `wrw-selected-grade`.
- Where does the grade switch go (header or Workshop page), and what does it say (`brand.ts`)?
- Does the "class now" card show only for the current grade? It should, because pacing tracks only Witt's current class.
- Grade 3 brings a state test. `readiness: true` stops meaning "key skill for next year" and becomes the real readiness standards. Does kid copy start naming the test, or stay test-free? Does "★ Power part" keep its label? Is there a test-prep review block at the end of the year, as in Beck's app?
- Grade 3 brings ×, ÷, fraction notation (`a/b`), perimeter, and elapsed time, so content limits become per grade: the `fraction` answer format comes back for Grade 3 templates only, and the Grade 2 limits in `.claude/rules/templates.md` stay for Grade 2. How should read-aloud say `3/4` (`toSpeech()` needs it)?
- Reading level moves to early 3rd grade. Does the "Read it to me" button stay on every problem?
- Do workbench names and strand colors stay the same across grades? Do `siteName`, `gradeLabel`, and `pacing.eyebrowBeforeYear` change?
- Robot parts (`docs/robot-parts.md`): medal parts unlock by total medal count, so Grade 3 medals would count toward the same milestones. Ask whether Grade 3 adds new parts for the same robot or starts a second robot.

Facts that shape the design:

- Saved progress is keyed by TEKS code (`2.4C` vs `3.4A`); the build log and weak spots by code, and template ids all start with their code. Codes and ids never collide across grades, so the existing `wrw-progress`, `wrw-sessions`, `wrw-trophies`, and `wrw-robot` data carries over with no migration. Don't change their keys or shape. If a shape change is unavoidable, bump `version` and migrate in `load()`.
- Strand ids 1–5 repeat in every grade. Anything that looks up a strand by id alone (`TopicList`, `strand-styles`, `brand.stations`, champion trophies in `src/data/trophies.ts`, the harness's catalog test) needs the grade too. Trophy ids like `champion:1` would collide across grades: namespace new ones (`champion:3:1`) and keep the Grade 2 ids as they are.
- Old links like `#/practice/2.4C` must keep working. Redirect them to `#/g/2/practice/2.4C`, taking the grade from the code prefix.
- `pacing.ts` only describes Witt's current grade. Replace its data for the new year rather than keeping two calendars.

## Phase 3: implement

1. Catalog: add `Grade`, add `grade` to strands, add the Grade 3 strands, and add helpers. Keep the Grade 2 data unchanged.
2. Templates: move `src/templates/strand-*` to `src/templates/grade-2/strand-*` with `git mv`, fix the imports, and create `grade-3/strand-*/teks-3.X.ts` files that export `teks3XTemplates`. Wire them in `registry.ts`. The template rule's `paths:` globs in `.claude/rules/templates.md` use `src/templates/**`, so they still match; split its Grade 2 limits into a per-grade section.
3. Routes: `/g/:grade/...`, `RootRedirect`, and `LegacyRedirect`, still under `createHashRouter`.
4. UI: a grade switch, grade-aware Workshop, TopicList, Fix-It, Build Log, and Trophy Shelf, with all copy in `brand.ts`.
5. Pacing: replace the data via `/update-pacing` (section B) for the new grade.
6. Content: write templates per `/add-templates`, starting with readiness standards and the first units in the pacing calendar. Every code needs an easy template before it shows as ready.
7. Docs: update `docs/curriculum.md` (Grade 3 sections, real test formats), `README.md` (coverage table), `CLAUDE.md` wherever it says "Grade 2" or `strand-N/teks-2.X.ts`, and the skills' descriptions.

## Phase 4: test

- Generalize `src/__tests__/templates.test.ts`. The Grade 2 catalog test becomes per grade. The rest of the harness already loops over every registered template.
- Add unit tests for grade parsing, redirects (grade from the code prefix), the stored-grade fallback, and trophy ids staying unique across grades.
- E2E: update the route paths in `e2e/`. Add flows for switching grades, an old bookmark redirect, and Grade 2 progress still showing after the upgrade (seed `wrw-progress` and `wrw-sessions` in localStorage before load).
- `npm test`, `npm run lint`, `npm run build`, and `npm run e2e` all pass. Then use `/deploy` when the parent asks.
