---
name: add-templates
description: Add, fix, or improve randomized problem templates for a Grade 2 TEKS code (e.g. 2.4C) in Witt's Robo Works, then review real generated samples before calling it done. Use when Witt needs more practice on a topic, a problem is wrong or confusing, a parent reports a bad question, or a Grade 2 TEKS code has thin coverage.
when_to_use: "Triggers: 'add problems for 2.x', 'this question is wrong', 'make 2.x harder/easier', 'more variety in coins/clocks/graphs', 'Witt got stuck on ...', a screenshot of a bad problem."
argument-hint: "[TEKS code, e.g. 2.4C] [what to add or fix]"
---

# Add or fix problem templates

Target: $ARGUMENTS

The authoring rules are in `.claude/rules/templates.md`, which loads when you open a template file. Follow them. This skill is the procedure.

## 1. Understand the target

1. Look up the code in `src/data/teks-catalog.ts` for its title, its description, and its strand id.
2. Check `docs/curriculum.md`: is it a key skill (`readiness: true`, "★ Power part"), what are the Grade 2 content limits for it, and is it a hands-on standard (and how the app turns that into pictures and choices). Key skills get at least 2 templates per difficulty. Others get at least 2 easy and 1 each of medium and hard where the standard allows.
3. Open the file: `src/templates/strand-N/teks-2.X.ts`. 2.2–2.6 are in strand-1, 2.7 in strand-2, 2.8–2.9 in strand-3, 2.10 in strand-4, and 2.11 in strand-5. Read the existing templates for the code and the export array at the bottom. Note which factory and helper modules the file uses.
4. Dump current samples (step 4 command) to see what exists before changing it.
5. For a reported bad problem, find the generator from the template title or the question wording (`grep -rn "some phrase" src/templates`). Reproduce it with the dump before fixing it.

## 2. Write or change the generator

- Write one generator function per variant, returning the file's problem shape. Construct valid numbers directly; don't loop until lucky.
- Difficulty ladder:
  - Easy (Tinker): one step, small friendly numbers, a picture when it helps.
  - Medium (Gear Up): the grade-level form, e.g. 2-digit numbers with regrouping, coins up to $1.00.
  - Hard (Turbo): two steps, bigger numbers within 1,200, or a picture plus choices whose distractors model mistakes. Still Grade 2: never ×, ÷, `a/b` fractions, elapsed time, or unit conversions.
- For multiple choice, build the distractors from named mistakes (see the rules file) and use the file's MC builder.
- Read the stem out loud. If it wouldn't make sense spoken (symbols in a table, a blank inside a comparison, words that only work with the figure), set `speak`.
- Add a figure with an existing `src/utils/svg*.ts` builder unless none fits. A new builder goes in a file named for its topic and needs a test in `src/__tests__/svg-*.test.ts`.
- Register it in the file's exported array with a new, unique id that starts with the code (`2.4C-two-step-robots-hard`). Never rename or reuse a shipped id.
- New template files only: import and spread the array in `src/templates/registry.ts`. Existing files are already wired.

## 3. Tests

```bash
npx vitest run src/__tests__/templates.test.ts   # harness: runs every template automatically
npx vitest run -t "2.4"                           # everything mentioning the code
```

- The harness needs no edits. If it fails, fix the template.
- When the math has an edge case the harness can't see, add checks to the matching `src/__tests__/teks-*.test.ts` file (or a new one). Examples: a sum that must stay within 1,000, a coin total that must stay at or under $1.00, a clock time whose minute must not be a multiple of 5 on hard. Generate 100 or more times in a loop and assert on the values.

## 4. Sample-dump review (required)

Tests prove the answers are self-consistent, not that the problems are good. Read real output:

```bash
D=$(mktemp -d) && sed "s|'../../../src/|'$PWD/src/|" .claude/skills/add-templates/dump-samples.ts > "$D/dump.test.ts" \
  && TEKS=2.4C N=8 npx vitest run --root "$D"
# then read $TMPDIR/wrw-samples-2.4C.txt (or set OUT=/path/file.txt)
```

Read every sample and check each item:

- [ ] The answer is mathematically right. Work at least three by hand, including one hard one.
- [ ] Each stem reads clearly to a 7-year-old: one or two short sentences, one question, question last.
- [ ] It sounds right read aloud (the dump prints `speak` when set; otherwise imagine `questionText` spoken).
- [ ] It stays inside the Grade 2 limits in `docs/curriculum.md`.
- [ ] Multiple choice: each distractor is a plausible mistake, none is also correct, and the stem doesn't list the options.
- [ ] The hint nudges toward the method and never contains the answer.
- [ ] `checkWork` shows the real numbers and ends at the answer.
- [ ] The figure's text and `aria-label` don't give away the answer.
- [ ] There's enough variety: 8 samples aren't near-duplicates, and easy is really easier than hard.
- [ ] Numbers are formatted right: commas at 1,000 or more, money as `$0.75` or `75¢`.
- [ ] The context is something Witt knows (robots, boxes, pets, recess, snacks, toys), and names come from the file's list.

## 5. See it in the app

Figures and long stems need a visual check on a phone-sized screen.

```bash
npm run e2e -- e2e/practice-all.spec.ts -g "2.4C"   # each template once at every level, on the phone: figures fit, no overflow, answers accepted
```

Values are random and each template plays once per run, so run it two or three times for a new template. If you fixed a template listed in the spec's known-issues map, remove its entry. For a look by eye, run `npm run dev` and open `http://localhost:5173/witts-robo-works/#/practice/2.4C?d=hard` at 375px wide, and tap "Read it to me" once. Also check the printed worksheet at `#/print/2.4C?d=hard&n=20`.

## 6. Finish

```bash
npm test && npm run lint && npm run build && npm run e2e
```

Report to the parent: the codes touched, the templates added or changed per difficulty, two or three example problems pasted from the dump, and anything you were unsure about. Don't commit or push unless asked. Shipping goes through `/deploy`.
