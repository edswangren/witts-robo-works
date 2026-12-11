---
paths:
  - "src/templates/**"
  - "src/utils/**"
---

# Problem templates and figure helpers

`src/templates/types.ts` defines the contract. `docs/curriculum.md` has the key skills, the Grade 2 content limits, and how hands-on standards become pictures and choices. Read it before writing a new code.

## What the harness enforces (`src/__tests__/templates.test.ts`)

Fix the template, never the harness.

- `teksCode` exists in `src/data/teks-catalog.ts`, and `strand` equals that code's strand id (2.2–2.6 → 1, 2.7 → 2, 2.8–2.9 → 3, 2.10 → 4, 2.11 → 5).
- Every code with templates has at least one `easy` template. Easy (Tinker) is the default level.
- Ids are unique across the app and start with the code: `2.4A-facts-make-ten-easy`. Progress and weak spots are keyed by code, not id, but don't rename shipped ids or codes anyway.
- Every generated problem's `answerFormat` equals the template's `answerFormat`. Use the file's factory, which stamps it.
- 50 generations each: no `NaN`, `undefined`, `null`, `Infinity`, or `[object Object]` in any text; `correctAnswer` and every `acceptableAnswers` entry pass `checkAnswer`; any `figureSvg` is well-formed XML.

## Grade 2 limits (never cross them)

- Whole numbers up to 1,200. No negative numbers, decimals (except money), or fractions written as `a/b`.
- No `×` or `÷` symbols, times tables, or division facts. Equal groups are repeated addition and sharing.
- Fractions are words, halves, fourths, and eighths only: "one fourth", "three eighths", "two halves". Never the `fraction` answer format.
- Money: pennies, nickels, dimes, quarters only, totals up to $1.00. Write `75¢` or `$0.75`.
- Time: to the minute on analog and digital clocks, with a.m. and p.m. No elapsed time.
- Length: inches, feet, yards, centimeters, meters. No conversions. Area only by counting squares (never length × width). No perimeter, capacity, or weight.
- Data: pictographs and bar graphs with up to 4 categories. Graph story problems use a scale of one.
- No Grade 1 or Grade 3 content, and no "review" or "next year" wording.

## Answers

- Mostly `integer` and `multiple-choice`; `money` for 2.5B-style "write the value" answers (accepts `$0.75` or `0.75`). The input hint for each format is in `brand.answerFormatHints`. Other formats in `types.ts` are Beck-era leftovers; don't use them.
- `acceptableAnswers` holds exact alternate spellings (case- and space-insensitive). Never add a value a distractor also has.
- Format numbers the way Witt's class does: commas at 1,000 or more (`1,050`), money as `$0.75` or `75¢`. Use the formatting helpers.

## Multiple choice (`choices`)

- 2 to 4 short options (the harness allows 2 to 5), shuffled, unique ignoring case and spaces. `correctAnswer` is the correct option's exact text, not a letter.
- Don't list the options in `questionText`; the UI renders `choices` as buttons A–D.
- Use the file's builder; builders throw on duplicates.
- Distractors model real 2nd-grade mistakes: off by one when counting on, added when it should subtract, mixed up tens and ones, counted a nickel as 1¢ or a dime as 5¢, read the hour hand as the minute hand, counted unequal parts as fourths, started the ruler at 1. No random filler numbers.

## Text, reading level, and read-aloud

- Reading level is early 2nd grade. One or two very short sentences, one question, question last. Short, common words; no idioms.
- Contexts a 7-year-old knows: robots, boxes, wires, bolts, pets, school, recess, snacks, toys, Lego-like bricks. Keep counts and prices realistic.
- Names: use the file's list. Witt and Sprocket may appear; no other real people.
- Plain text with Unicode `−` and `¢`. Templates don't use `questionLatex`. If set, it replaces `questionText` entirely.
- Everything must sound right when read aloud. `toSpeech()` in `src/utils/speech.ts` reads `+ − = > < ¢ $` and blanks (`___`, `□`) aloud. When the stem still wouldn't make sense spoken (a table, a figure label, "Which is true?" over symbols), set `speak` to plain words. `speak` must never say the answer.
- `hint` and `checkWork` are also read aloud, so the same rule applies to them.

## `hint` and `checkWork`

- `hint` is a nudge toward the method ("Count the dimes first: 10, 20, 30."). It never states the answer or the final number.
- `checkWork` is the worked solution shown after answering. It's short, shows the actual numbers, and ends at the answer.
- Both talk to Witt in second person or plain imperatives. No "simply" or "obviously".

## Figures (`figureSvg`)

- Build them with the `src/utils/svg*.ts` builders: number lines, base-ten blocks, coins, clocks, rulers, pictographs and bar graphs, 2-D shapes, 3-D solids, fraction parts, and area grids each have one. Add a new builder only when none fits, in a file named for its topic, and put a test for it in `src/__tests__/svg-*.test.ts`.
- Prefer a picture plus choices for anything hands-on or hard to say in words (see `docs/curriculum.md`).
- No answer leaks. The figure, its `aria-label`, and any label in it can't show the value being asked for. Pass `ariaLabel` when the default would reveal it. Never add a `<title>`; browsers show it as a tooltip.
- Lines and text use `currentColor`; fills use `var(--figure-fill, ...)`. No hardcoded theme colors, since figures also print in black and white. Coins are told apart by size and label, not color.
- Builders throw `RangeError` on bad input so template bugs fail tests. Escape text with the builder module's XML escape helper.
- Keep figures 360px wide or less, with text at 12px or more, so they're readable on a phone.

## Randomness

- Generators run thousands of times in tests. Loops that retry a random draw must be able to succeed on most draws. Prefer constructing valid values directly.
- Don't let easy problems collapse into a handful of repeats, and don't let a "hard" variant sometimes come out trivially easy.
- Reuse the helper module your file already imports (`place-value.ts`, `computation-helpers.ts`, `strand3-helpers.ts`, `fraction-helpers.ts`, or a topic helper) rather than adding another copy of `pick` or `shuffle`.
