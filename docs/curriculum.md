# Curriculum reference: Grade 2 math, Leander ISD (River Place Elementary)

Researched 2026-12-11. Re-verify each school year: pacing dates shift, and Grade 3 (2027–28) is the first year Witt takes the state test, which becomes the SST (Student Success Tool) that fall.

## TEKS source

- 19 TAC §111.4 (Grade 2 mathematics, adopted 2012, still in effect): https://www.law.cornell.edu/regulations/texas/19-Tex-Admin-Code-SS-111-4
- All 43 student expectations (2.2A–2.11F) are in `src/data/teks-catalog.ts`, in five strands. 2.1 process standards run through everything and are not practiced on their own.
- Grade 2 has no state test, so there are no readiness or supporting standards at this grade. The catalog's `readiness: true` means **key skill**: a Grade 2 code that feeds a Grade 3 readiness standard. The topic list shows key skills as "★ Power part", and the year-end review block holds them. Never mention STAAR or tests in kid copy.

| Strand (workbench) | Codes |
|---|---|
| 1 Number & Operations (Number Factory) | 2.2A–F, 2.3A–D, 2.4A–D, 2.5A–B, 2.6A–B |
| 2 Algebraic Reasoning (Pattern Circuits) | 2.7A–C |
| 3 Geometry & Measurement (Shape Shop) | 2.8A–E, 2.9A–G |
| 4 Data Analysis (Sensor Lab) | 2.10A–D |
| 5 Personal Financial Literacy (Coin Bank) | 2.11A–F |

## Key skills

Source for the Grade 3 side: TEA's Grade 3 math assessed curriculum (SST, revised August 2026; the content standards are unchanged from STAAR): https://tea2.tea.texas.gov/data-reports/staar/sst-3-math-assessed-curriculum.pdf

| Grade 2 code | Skill | Feeds Grade 3 readiness standard |
|---|---|---|
| 2.2A | Build numbers to 1,200 (thousands, hundreds, tens, ones) | 3.2A compose and decompose numbers to 100,000 |
| 2.2D | Compare and order numbers to 1,200 | 3.2D compare and order whole numbers to 100,000 |
| 2.3A | Halves, fourths, eighths of a whole | 3.3F equivalent fractions; 3.3H compare fractions |
| 2.3B | More parts, smaller parts | 3.3F; 3.3H |
| 2.4A | Facts within 20 | 3.4A add and subtract within 1,000 |
| 2.4B | Add and subtract 2-digit numbers | 3.4A |
| 2.4C | One- and two-step stories within 1,000 | 3.4A |
| 2.6A | Join equal groups | 3.4K multiplication and division facts in problems; 3.5B one- and two-step × and ÷ problems |
| 2.6B | Share into equal groups | 3.4K; 3.5B |
| 2.7C | Find the missing number in a story | 3.5A represent one- and two-step + and − problems |
| 2.8C | Sort polygons by sides and vertices | 3.6A classify 2-D and 3-D figures |
| 2.9F | Area by counting squares | 3.6C area of rectangles |
| 2.10B | Organize data in pictographs and bar graphs | 3.8A summarize data in tables, dot plots, pictographs, bar graphs |

Two Grade 3 readiness standards have no Grade 2 key skill: 3.5E (number pairs in a table) and 3.7B (perimeter). Grade 2 has no perimeter, so the app doesn't teach it.

## Grade 2 content limits (for problem writers)

Stay inside these. They are what Witt's class covers; anything past them is Grade 3.

- **Numbers:** whole numbers up to 1,200. Commas at 1,000 or more.
- **Operations:** addition and subtraction only. Facts within 20 (2.4A); add up to four 2-digit numbers and subtract 2-digit numbers (2.4B); word problems within 1,000 (2.4C). No `×` or `÷`, no times tables. Equal groups (2.6A–B) are repeated addition, skip counting, and sharing, written in words.
- **Fractions:** halves, fourths, and eighths only, written in words ("one fourth", "three eighths", "two halves"). No `a/b` notation, no fraction answer format, no comparing different denominators by number.
- **Money:** pennies, nickels, dimes, and quarters only (no bills), totals up to one dollar. Write values with `¢` or with `$` and a decimal point (`75¢`, `$0.75`); 2.5B is about exactly that.
- **Time:** to the minute on analog and digital clocks, with a.m. and p.m. No elapsed time (that's Grade 3).
- **Length:** inches, feet, yards, centimeters, meters. Measure, compare, and estimate; no conversions between units. Rulers measure to the nearest marked unit, starting at 0.
- **Area:** count unit squares inside a rectangle. No length × width.
- **Not in Grade 2:** perimeter, capacity, weight and mass, angles, decimals other than money.
- **Data:** pictographs and bar graphs with up to 4 categories. Graph word problems (2.10C) are one-step, and the scale is one (each picture or grid line is 1).
- **Even and odd (2.7A):** numbers up to 40.
- **Shapes:** polygons with 12 or fewer sides; solids are sphere, cone, cylinder, rectangular prism, cube, and triangular prism.
- **Financial literacy (2.11):** saving, deposits and withdrawals, borrowing and lending, producers and consumers, the cost to make a simple item. Keep amounts in coins up to one dollar where a number appears.
- **Reading level:** early 2nd grade. Every problem can be read aloud ("Read it to me"), so wording must sound right spoken; templates set `speak` when it wouldn't.

## Hands-on standards and how the app approximates them

Many Grade 2 expectations say "using concrete models" or ask Witt to make, build, or measure something. The app can't hand him blocks, so it shows the objects as a picture and asks a question he answers by tapping or typing. Prefer a figure plus multiple choice whenever the standard is about doing rather than computing.

| Code | In class | In the app |
|---|---|---|
| 2.2A | Build numbers with base-ten blocks | Base-ten block pictures; "Which shows 1,045?" and other ways to make the same number |
| 2.3A, 2.3D | Fold and cut shapes into equal parts | Shapes split into parts; pick the one cut into fourths, or tell equal from not equal |
| 2.3C | Count fraction pieces past one whole | Pictures of pieces; count the eighths, or how many fourths make a whole |
| 2.5A | Count real coins | Coin pictures (told apart by size and label, not color); type or pick the total |
| 2.6A, 2.6B | Make equal groups with counters | Pictures of groups (boxes of bolts, bags of snacks); how many in all, or how many in each group |
| 2.7A | Pair objects to test even or odd | Dots shown in pairs; even or odd |
| 2.8A, 2.8D | Draw or build shapes from attributes | Pick the shape that has the attributes, or which shapes put together make a new one |
| 2.8B | Sort real solids | Solid pictures; pick by faces, edges, vertices |
| 2.8E | Take shapes apart | A shape split into parts; name or count the parts |
| 2.9A, 2.9B | Lay paper clips or cubes end to end | Objects next to rows of same-size units; count units, or which unit needs fewer |
| 2.9D | Measure with a ruler | A ruler figure under an object; read the length |
| 2.9F | Cover a rectangle with squares | Grid rectangles; count the squares |
| 2.9G | Set a clock | Clock faces; read the time, or pick the clock that shows it |
| 2.10B | Collect data and make a graph | A tally or list plus graph choices; pick the graph that matches |
| 2.11F | Plan the cost of making an item | A short list of part costs in coins; find the total |

## Leander ISD pacing, 2026–27 (Amplify Desmos Math Texas, Grade 2)

Sources:
- Adoption: https://news.leanderisd.org/board-briefs-june-4-2026/. Trustees approved "Amplify Desmos Math Texas as the district's new Tier 1 K–5 math instructional resource". Early-implementation campuses use it in 2026–27, and it goes district-wide in 2027–28. Three elementary schools piloted it in 2025–26 (https://news.leanderisd.org/board-briefs-may-21-2026/).
- In use this year: https://news.leanderisd.org/board-briefs-oct-15-2026/. The Oct 15, 2026 math goal report lists "Continue implementation of the new K–5 Amplify Desmos Math resource".
- Units, sub-units, lessons, and TEKS per lesson: Amplify's Grade 2 TEKS scope and sequence, prepared for TEA's IMRA review (7 units, 120 lessons): https://rebuild.prod.amplify.com/wp-content/uploads/2025/08/G2-Amplify-Desmos-Math-Texas-CG-Hub-Overview.pdf
- TEA IMRA Grade 2 report: https://im.tea.texas.gov/sites/default/files/evaluations/MATHK12_Amplify%20Desmos%20Math%2C%202.pdf
- Caregiver hub: https://amplify.com/caregiver-hub/tx-amplify-desmos-math-k-5/

About the curriculum:
- No public source names the early-implementation campuses. The parent says River Place uses Amplify (Beck's Grade 4 class there does too).
- Use the Texas edition. The national (CCSS) edition has 8 units: 1 Working With Data and Solving Comparison Problems, 2 Adding and Subtracting Within 100, 3 Measuring Length, 4 Addition and Subtraction on the Number Line, 5 Numbers to 1,000, 6 Geometry and Time, 7 Adding and Subtracting Within 1,000, 8 Equal Groups. Search results with those titles or that numbering are the national edition.
- The caregiver hub's English Grade 2 caregiver-support PDFs are the national edition too, even though they sit on the Texas hub. Ignore them for pacing.
- Expect Amplify in 2027–28 (Grade 3) as well.

How the dates were set:
- Amplify's day counts are in the login-only Teacher Edition. LISD publishes no Amplify pacing.
- So the dates are estimates: one school day per lesson, plus a pre-unit check, one quiz per sub-unit, and an end-of-unit assessment. Units run back to back from the first day, counted over the 172 school days on the LISD calendar below.
  - At that pace, Unit 3 spans fall break, Unit 4 spans winter break, and Unit 6 spans spring break.
  - The 16 school days left after Unit 7 are a year-end review block (not an Amplify unit, `review: true`, id 8) holding the 13 key skills.
- Personal Financial Literacy (2.11A–F) is its own sub-unit in Unit 1, so it gets class badges early in the year.

| Unit | Title | Lessons | Days | TEKS (union of the unit's lessons) | Est. dates |
|---|---|---|---|---|---|
| 1 | Working With Data and Developing Financial Literacy | 18 | 24 | 2.4A, 2.4B, 2.7C, 2.10A–D, 2.11A–F | Aug 12 – Sep 15, 2026 |
| 2 | Adding and Subtracting Within 100 | 25 | 31 | 2.4A–C, 2.5A–B, 2.7B, 2.7C | Sep 16 – Nov 5 |
| 3 | Measuring and Solving Problems Using Length | 12 | 17 | 2.4B, 2.4C, 2.7C, 2.9A–E | Nov 6 – Dec 7 |
| 4 | Numbers to 1,200 | 15 | 20 | 2.2A–F, 2.4B, 2.9C | Dec 8 – Jan 20, 2027 |
| 5 | Geometry and Time | 18 | 23 | 2.3A–D, 2.4B, 2.8A–E, 2.9D, 2.9G | Jan 21 – Feb 25 |
| 6 | Adding and Subtracting Within 1,000 | 21 | 25 | 2.4B–D, 2.7B | Feb 26 – Apr 12 |
| 7 | Equal Groups and Area | 11 | 16 | 2.4A, 2.4B, 2.6A, 2.6B, 2.7A, 2.9F | Apr 13 – May 5 |
| 8 (app only) | Year-End Review | — | 16 | key skills: 2.2A, 2.2D, 2.3A–B, 2.4A–C, 2.6A–B, 2.7C, 2.8C, 2.9F, 2.10B | May 6 – May 27 |

Sub-units, useful when the parent names a topic or lesson number (lesson numbers are unit.lesson, e.g. 5.12):
- U1:
  - Adding and Subtracting (1.01–1.06)
  - Ways to Represent Data (1.07–1.11)
  - Solving Problems About Comparing (1.12–1.14)
  - Financial Literacy (1.15–1.18)
- U2:
  - The Value of Money (2.01–2.04)
  - Adding and Subtracting Within 100 (2.05–2.15)
  - Adding and Subtracting to Compare (2.16–2.19)
  - Solving One- and Two-Step Story Problems (2.20–2.25)
- U3:
  - Measuring in Standard Units (3.01–3.05)
  - Measuring in Inches and Feet (3.06–3.08)
  - Writing and Solving Problems (3.09–3.12)
- U4:
  - The Value of Three and Four Digits (4.01–4.08)
  - Understanding Numbers on the Number Line (4.09–4.11)
  - Comparing and Ordering Numbers Within 1,200 (4.12–4.15)
- U5:
  - Attributes of Shapes (5.01–5.09)
  - Halves, Fourths, Eighths (5.10–5.14)
  - Time on the Clock (5.15–5.18)
- U6:
  - Adding Within 1,000 Using Place Value Strategies (6.01–6.09)
  - Subtracting Within 1,000 Using Place Value Strategies (6.10–6.21)
- U7:
  - Odd and Even (7.01–7.05)
  - Stories About Equal Groups (7.06–7.08)
  - Area of Rectangles (7.09–7.11)

LISD 2026–27 calendar:
- Source: https://www.leanderisd.org/calendar
- First day: Wed Aug 12, 2026.
- Fall break: Nov 23–27 (Thanksgiving week).
- Winter break: Dec 21 – Jan 1. Jan 4 is a staff day; school resumes Tue Jan 5, 2027.
- Spring break: Mar 15–19.
- Other student holidays:
  - Sep 7, Sep 21
  - Oct 9, Oct 12–13
  - Nov 2–3
  - Jan 18
  - Feb 12, Feb 15–16
  - Mar 26, Mar 29
  - Apr 26
- STAAR math: about late April 2027. (Grades 3 and up; Grade 2 isn't tested.)
- Last day: Thu May 27, 2027.

The live pacing data the app uses is `src/data/pacing.ts`. Keep it in sync with this table.

## Grade 3 preview

Grade 2 has no state test, but Grade 3 does, and it starts in Witt's Grade 3 year: Texas replaces STAAR with the SST (Student Success Tool) in fall 2027. TEA says the SST's Grade 3 math content standards are the same as STAAR's. This section explains why the key skills above were picked; it is not kid copy.

- Grade 3 readiness standards (the most heavily tested): 3.2A, 3.2D, 3.3F, 3.3H, 3.4A, 3.4K, 3.5A, 3.5B, 3.5E, 3.6A, 3.6C, 3.7B, 3.8A. Eleven of the 13 rest directly on a Grade 2 key skill (table above).
- Reporting strands: 1 Numerical Representations and Relationships, 2 Computations and Algebraic Relationships, 3 Geometry and Measurement, 4 Data Analysis and Personal Financial Literacy.
- What jumps in Grade 3: numbers to 100,000; multiplication and division facts and stories; fractions written as `a/b` and compared; area by rows × columns; perimeter; elapsed time in minutes; scaled graph intervals and dot plots. The Grade 2 skills that make those easier are fast facts within 20, place value to 1,200, equal groups, equal parts, counting area squares, and reading graphs.
- Format: online, no calculator. Expect multiple choice plus newer item types (multiselect, drag-and-drop, numeric entry). Check TEA's current SST pages before building Grade 3 (`/new-grade`); Beck's app (`../becks-brain-gym/docs/curriculum.md`) has notes on the test-style items.
