import type { AnswerFormat, Difficulty, GeneratedProblem, ProblemTemplate } from '../types'
import { randInt } from '../../utils/math'
import { multipleChoice, panelChoice, pick, pickDistractors, sample, shuffle } from '../../utils/strand3-helpers'
import { dataBarGraph, graphChoices, pictograph, tallyChart, type PictoIcon, type UnitWords } from '../../utils/svg-graphs'
import { stackFigures } from '../../utils/svg-fractions'

// 2.10 Data (pictographs, bar graphs): 2.10A–2.10D
// 2.10A what a bar or a row of pictures shows; 2.10B organize data into a graph (key skill);
// 2.10C one-step story problems from a graph (scale of one); 2.10D conclusions and predictions.
// Up to 4 categories. Pictures stand for 1 (or 2 on Turbo); bar scales count by 1 (or 2 or 5 on Turbo, 2.10A/B only).

type Parts = Omit<GeneratedProblem, 'answerFormat'>

function tpl(id: string, teksCode: string, title: string, difficulty: Difficulty, answerFormat: AnswerFormat, gen: () => Parts): ProblemTemplate {
  return { id, teksCode, strand: 4, title, difficulty, answerFormat, generate: () => ({ ...gen(), answerFormat }) }
}

const LETTERS = ['A', 'B', 'C', 'D']

// ---------------------------------------------------------------------------
// Data contexts
// ---------------------------------------------------------------------------

interface Item {
  /** Category name on the graph ("Grapes"). */
  label: string
  /** The category in a sentence ("grapes", "a dog", "Monday"). */
  obj: string
  /** Singular for a count of 1, when it differs ("gear"). */
  one?: string
}

interface Ctx {
  title: string
  /** Tally chart first-column header ("Snack"). */
  header: string
  items: Item[]
  /** Keep items in pool order (days of the week). */
  ordered?: boolean
  unit: UnitWords
  icon: PictoIcon
  valueLabel: string
  howMany: (a: Item) => string
  fact: (a: Item, n: number) => string
  more: (a: Item, b: Item) => string
  fewer: (a: Item, b: Item) => string
  inAll: (a: Item, b: Item) => string
  total: string
  most: string
  fewest: string
  moreThan: (a: Item, b: Item) => string
  moreBy: (a: Item, b: Item, n: number) => string
  predict?: string
}

const items = (pairs: [string, string, string?][]): Item[] => pairs.map(([label, obj, one]) => ({ label, obj, one }))
const kids = (n: number) => (n === 1 ? 'kid' : 'kids')

/** Kids voting or answering a survey: "How many kids picked grapes?" */
function voteCtx(o: {
  title: string; header: string; thing: string; verb: [string, string]; base: string; aux: string
  items: Item[]; total: string; predict?: string
}): Ctx {
  const v = (n: number) => (n === 1 ? o.verb[0] : o.verb[1])
  return {
    title: o.title, header: o.header, items: o.items, unit: ['kid', 'kids'], icon: 'smile', valueLabel: 'Number of kids',
    howMany: (a) => `How many kids ${o.verb[1]} ${a.obj}?`,
    fact: (a, n) => `${n} ${kids(n)} ${v(n)} ${a.obj}.`,
    more: (a, b) => `How many more kids ${o.verb[1]} ${a.obj} than ${b.obj}?`,
    fewer: (a, b) => `How many fewer kids ${o.verb[1]} ${a.obj} than ${b.obj}?`,
    inAll: (a, b) => `How many kids ${o.verb[1]} ${a.obj} or ${b.obj} in all?`,
    total: o.total,
    most: `Which ${o.thing} ${o.aux} the most kids ${o.base}?`,
    fewest: `Which ${o.thing} ${o.aux} the fewest kids ${o.base}?`,
    moreThan: (a, b) => `More kids ${o.verb[1]} ${a.obj} than ${b.obj}.`,
    moreBy: (a, b, n) => `${n} more ${kids(n)} ${v(n)} ${a.obj} than ${b.obj}.`,
    predict: o.predict,
  }
}

const SNACKS = voteCtx({
  title: 'Favorite Snacks', header: 'Snack', thing: 'snack', verb: ['picked', 'picked'], base: 'pick', aux: 'did',
  items: items([['Apples', 'apples'], ['Grapes', 'grapes'], ['Crackers', 'crackers'], ['Pretzels', 'pretzels'], ['Carrots', 'carrots'], ['Cheese', 'cheese'], ['Popcorn', 'popcorn']]),
  total: 'How many kids voted in all?',
  predict: 'One more kid votes. Which snack will that kid most likely pick?',
})

const GAMES = voteCtx({
  title: 'Favorite Recess Games', header: 'Game', thing: 'game', verb: ['picked', 'picked'], base: 'pick', aux: 'did',
  items: items([['Tag', 'tag'], ['Swings', 'swings'], ['Slide', 'the slide'], ['Soccer', 'soccer'], ['Hopscotch', 'hopscotch']]),
  total: 'How many kids voted in all?',
  predict: 'One more kid votes. Which game will that kid most likely pick?',
})

const PETS = voteCtx({
  title: 'Our Pets', header: 'Pet', thing: 'pet', verb: ['has', 'have'], base: 'have', aux: 'do',
  items: items([['Dogs', 'a dog'], ['Cats', 'a cat'], ['Fish', 'a fish'], ['Birds', 'a bird'], ['Turtles', 'a turtle']]),
  total: 'How many kids are on the graph in all?',
  predict: 'A new kid joins the class. Which pet will that kid most likely have?',
})

const PARTS: Ctx = {
  title: "Witt's Parts", header: 'Part', unit: ['part', 'parts'], icon: 'gear', valueLabel: 'Number of parts',
  items: items([['Gears', 'gears', 'gear'], ['Bolts', 'bolts', 'bolt'], ['Springs', 'springs', 'spring'], ['Wheels', 'wheels', 'wheel'], ['Wires', 'wires', 'wire'], ['Magnets', 'magnets', 'magnet']]),
  howMany: (a) => `How many ${a.obj} does Witt have?`,
  fact: (a, n) => `Witt has ${n} ${n === 1 ? a.one : a.obj}.`,
  more: (a, b) => `How many more ${a.obj} than ${b.obj} does Witt have?`,
  fewer: (a, b) => `How many fewer ${a.obj} than ${b.obj} does Witt have?`,
  inAll: (a, b) => `How many ${a.obj} and ${b.obj} does Witt have in all?`,
  total: 'How many parts does Witt have in all?',
  most: 'Which part does Witt have the most of?',
  fewest: 'Which part does Witt have the fewest of?',
  moreThan: (a, b) => `Witt has more ${a.obj} than ${b.obj}.`,
  moreBy: (a, b, n) => `Witt has ${n} more ${n === 1 ? a.one : a.obj} than ${b.obj}.`,
  predict: 'Witt grabs one part without looking. Which part will he most likely grab?',
}

const COLORS: Ctx = {
  title: 'Robot Colors', header: 'Color', unit: ['robot', 'robots'], icon: 'robot', valueLabel: 'Number of robots',
  items: items([['Red', 'red'], ['Blue', 'blue'], ['Green', 'green'], ['Yellow', 'yellow'], ['Orange', 'orange'], ['Purple', 'purple']]),
  howMany: (a) => `How many robots are ${a.obj}?`,
  fact: (a, n) => `${n} ${n === 1 ? 'robot is' : 'robots are'} ${a.obj}.`,
  more: (a, b) => `How many more robots are ${a.obj} than ${b.obj}?`,
  fewer: (a, b) => `How many fewer robots are ${a.obj} than ${b.obj}?`,
  inAll: (a, b) => `How many robots are ${a.obj} or ${b.obj} in all?`,
  total: 'How many robots are there in all?',
  most: 'Which color has the most robots?',
  fewest: 'Which color has the fewest robots?',
  moreThan: (a, b) => `More robots are ${a.obj} than ${b.obj}.`,
  moreBy: (a, b, n) => `${n} more ${n === 1 ? 'robot is' : 'robots are'} ${a.obj} than ${b.obj}.`,
  predict: 'Sprocket picks one robot without looking. Which color will it most likely be?',
}

const robots = (n: number) => (n === 1 ? 'robot' : 'robots')

const DAYS: Ctx = {
  title: 'Robots Built', header: 'Day', ordered: true, unit: ['robot', 'robots'], icon: 'robot', valueLabel: 'Number of robots',
  items: items([['Monday', 'Monday'], ['Tuesday', 'Tuesday'], ['Wednesday', 'Wednesday'], ['Thursday', 'Thursday'], ['Friday', 'Friday']]),
  howMany: (a) => `How many robots did the class build on ${a.obj}?`,
  fact: (a, n) => `The class built ${n} ${robots(n)} on ${a.obj}.`,
  more: (a, b) => `How many more robots did the class build on ${a.obj} than on ${b.obj}?`,
  fewer: (a, b) => `How many fewer robots did the class build on ${a.obj} than on ${b.obj}?`,
  inAll: (a, b) => `How many robots did the class build on ${a.obj} and ${b.obj} in all?`,
  total: 'How many robots did the class build in all?',
  most: 'On which day did the class build the most robots?',
  fewest: 'On which day did the class build the fewest robots?',
  moreThan: (a, b) => `The class built more robots on ${a.obj} than on ${b.obj}.`,
  moreBy: (a, b, n) => `The class built ${n} more ${robots(n)} on ${a.obj} than on ${b.obj}.`,
}

const CONTEXTS: Ctx[] = [SNACKS, GAMES, PETS, PARTS, COLORS, DAYS]
const PREDICT_CONTEXTS = CONTEXTS.filter((c) => c.predict)

interface Data {
  ctx: Ctx
  cats: Item[]
  values: number[]
}

function chooseItems(ctx: Ctx, n: number): Item[] {
  const chosen = sample(ctx.items, n)
  return ctx.ordered ? ctx.items.filter((it) => chosen.includes(it)) : chosen
}

function range(min: number, max: number, step = 1): number[] {
  const out: number[] = []
  for (let v = min; v <= max; v += step) out.push(v)
  return out
}

/** n categories with different values from min..max (multiples of step). */
function distinctData(n: number, min: number, max: number, step = 1, ctx: Ctx = pick(CONTEXTS)): Data {
  return { ctx, cats: chooseItems(ctx, n), values: sample(range(min, max, step), n) }
}

/** n categories with values from min..max (repeats allowed). */
function anyData(n: number, min: number, max: number, step = 1, ctx: Ctx = pick(CONTEXTS)): Data {
  const vals = range(min, max, step)
  return { ctx, cats: chooseItems(ctx, n), values: Array.from({ length: n }, () => pick(vals)) }
}

const labels = (d: Data) => d.cats.map((c) => c.label)

function picto(d: Data, opts: { per?: 1 | 2; missing?: number; values?: number[] } = {}): string {
  return pictograph({ title: d.ctx.title, categories: labels(d), counts: opts.values ?? d.values, icon: d.ctx.icon, perPicture: opts.per ?? 1, unit: d.ctx.unit, missing: opts.missing })
}

function bars(d: Data, opts: { horizontal?: boolean; step?: 1 | 2 | 5; axisMax?: number; missing?: number; values?: number[] } = {}): string {
  return dataBarGraph({
    title: d.ctx.title, categories: labels(d), values: opts.values ?? d.values, orientation: opts.horizontal ? 'horizontal' : 'vertical',
    step: opts.step ?? 1, axisMax: opts.axisMax, valueLabel: d.ctx.valueLabel, missing: opts.missing,
  })
}

function tally(d: Data): string {
  return tallyChart({ title: d.ctx.title, header: [d.ctx.header, 'Tally'], categories: labels(d), counts: d.values })
}

/** Indices of the largest and smallest values (values must be distinct). */
function maxIndex(values: number[]): number {
  return values.indexOf(Math.max(...values))
}
function minIndex(values: number[]): number {
  return values.indexOf(Math.min(...values))
}

/** Two different random indices. */
function twoIndices(n: number): [number, number] {
  const [a, b] = sample(range(0, n - 1), 2)
  return [a, b]
}

/** Indices (big, small) of two categories with different values, bigger first. */
function bigSmall(values: number[]): [number, number] {
  const [i, j] = twoIndices(values.length)
  return values[i] > values[j] ? [i, j] : [j, i]
}

function intAnswer(n: number): string {
  return String(n)
}

/** Letter-panel choice: shuffle the option data sets, return the figure order and the correct letter. */
function shufflePanels(correct: number[], wrong: number[][]): { options: number[][]; letter: string } {
  const all = shuffle([correct, ...wrong])
  return { options: all, letter: LETTERS[all.indexOf(correct)] }
}

// ---------------------------------------------------------------------------
// 2.10A What a graph shows
// ---------------------------------------------------------------------------

function a210PictoCount(): Parts {
  const d = anyData(randInt(3, 4), 1, 8)
  const t = randInt(0, d.cats.length - 1)
  const c = d.cats[t]
  const n = d.values[t]
  return {
    questionText: d.ctx.howMany(c),
    correctAnswer: intAnswer(n),
    figureSvg: picto(d),
    hint: `Find the ${c.label} row. Count the pictures. Each picture is 1.`,
    checkWork: `The ${c.label} row has ${n} ${n === 1 ? 'picture' : 'pictures'}. Each picture is 1. ${d.ctx.fact(c, n)}`,
  }
}

function a210BarRead(): Parts {
  const d = anyData(randInt(3, 4), 1, 9)
  const t = randInt(0, d.cats.length - 1)
  const c = d.cats[t]
  const n = d.values[t]
  return {
    questionText: d.ctx.howMany(c),
    correctAnswer: intAnswer(n),
    figureSvg: bars(d, { axisMax: 10 }),
    hint: `Find the top of the ${c.label} bar. Look across to the numbers.`,
    checkWork: `The ${c.label} bar stops at ${n}. ${d.ctx.fact(c, n)}`,
  }
}

function a210WhichRow(): Parts {
  const d = distinctData(randInt(3, 4), 1, 8)
  const t = randInt(0, d.cats.length - 1)
  const c = d.cats[t]
  const n = d.values[t]
  const mc = multipleChoice(`Which row has ${n} ${n === 1 ? 'picture' : 'pictures'}?`, c.label, labels(d).filter((l) => l !== c.label))
  return {
    ...mc,
    figureSvg: picto(d),
    hint: `Count the pictures in each row. Find the row with ${n}.`,
    checkWork: `The ${c.label} row has ${n} ${n === 1 ? 'picture' : 'pictures'}. ${d.ctx.fact(c, n)}`,
  }
}

function a210BarMeans(): Parts {
  const d = distinctData(randInt(3, 4), 2, 10)
  const [t, o] = twoIndices(d.cats.length)
  const c = d.cats[t]
  const n = d.values[t]
  const mc = multipleChoice(`What does the ${c.label} bar show?`, d.ctx.fact(c, n), [d.ctx.fact(d.cats[o], n), d.ctx.fact(c, d.values[o])])
  return {
    ...mc,
    figureSvg: bars(d, { axisMax: 10 }),
    hint: `A bar shows how many. Look at the top of the ${c.label} bar, then across to the numbers.`,
    checkWork: `The ${c.label} bar stops at ${n}. ${d.ctx.fact(c, n)}`,
  }
}

function a210HBarRead(): Parts {
  const d = anyData(4, 3, 15)
  const t = randInt(0, 3)
  const c = d.cats[t]
  const n = d.values[t]
  return {
    questionText: d.ctx.howMany(c),
    correctAnswer: intAnswer(n),
    figureSvg: bars(d, { horizontal: true, axisMax: 16 }),
    hint: `Find the end of the ${c.label} bar. Look down to the numbers. Some lines have no number, so count the lines.`,
    checkWork: `The ${c.label} bar stops at ${n}. ${d.ctx.fact(c, n)}`,
  }
}

function a210PictoKey2(): Parts {
  const d = anyData(randInt(3, 4), 2, 20, 2)
  const t = randInt(0, d.cats.length - 1)
  // Make sure the asked row has at least 3 pictures, so counting by twos matters.
  if (d.values[t] < 6) d.values[t] = pick([6, 8, 10, 12, 14])
  const c = d.cats[t]
  const n = d.values[t]
  const pics = n / 2
  return {
    questionText: d.ctx.howMany(c),
    correctAnswer: intAnswer(n),
    figureSvg: picto(d, { per: 2 }),
    hint: 'Look at the key. Each picture is 2. Count by twos.',
    checkWork: `The ${c.label} row has ${pics} pictures. Count by twos: ${range(2, n, 2).join(', ')}. ${d.ctx.fact(c, n)}`,
  }
}

function a210BarScale(): Parts {
  const step = pick([2, 5] as const)
  const d = step === 2 ? anyData(4, 2, 20, 2) : anyData(randInt(3, 4), 5, 40, 5)
  const t = randInt(0, d.cats.length - 1)
  const c = d.cats[t]
  const n = d.values[t]
  return {
    questionText: d.ctx.howMany(c),
    correctAnswer: intAnswer(n),
    figureSvg: bars(d, { step, axisMax: step === 2 ? 20 : 40 }),
    hint: `The numbers count by ${step === 2 ? 'twos' : 'fives'}. Find the top of the ${c.label} bar and look across.`,
    checkWork: `The lines count by ${step}s. The ${c.label} bar stops at ${n}. ${d.ctx.fact(c, n)}`,
  }
}

// ---------------------------------------------------------------------------
// 2.10B Make a graph (key skill)
// ---------------------------------------------------------------------------

function b210TallyToPicto(): Parts {
  const d = anyData(3, 1, 8)
  const t = randInt(0, 2)
  const c = d.cats[t]
  const n = d.values[t]
  return {
    questionText: `Witt makes a pictograph from the tally chart. How many pictures go in the ${c.label} row?`,
    correctAnswer: intAnswer(n),
    figureSvg: stackFigures([tally(d), picto(d, { missing: t })], `Tally chart and pictograph titled ${d.ctx.title}. The ${c.label} row of the pictograph is empty.`, 14),
    hint: `Count the tally marks for ${c.label}. Each picture is 1.`,
    checkWork: `The tally for ${c.label} shows ${n}. Each picture is 1, so draw ${n} ${n === 1 ? 'picture' : 'pictures'}.`,
  }
}

function b210BarHeight(): Parts {
  const d = anyData(randInt(3, 4), 1, 9)
  const t = randInt(0, d.cats.length - 1)
  const c = d.cats[t]
  const n = d.values[t]
  return {
    questionText: `${d.ctx.fact(c, n)} How tall should the ${c.label} bar be?`,
    correctAnswer: intAnswer(n),
    figureSvg: bars(d, { axisMax: 10, missing: t }),
    hint: 'A bar goes up to the number it shows.',
    checkWork: `${d.ctx.fact(c, n)} So the ${c.label} bar goes up to ${n}.`,
  }
}

function b210WhichGraphEasy(): Parts {
  const d = distinctData(3, 1, 7)
  const [i, j] = twoIndices(3)
  const swapped = [...d.values]
  ;[swapped[i], swapped[j]] = [swapped[j], swapped[i]]
  const { options, letter } = shufflePanels(d.values, [swapped])
  const fig = stackFigures([tally(d), graphChoices({ kind: 'bar', categories: labels(d), options })], `Tally chart titled ${d.ctx.title}, then 2 bar graphs labeled A and B`, 12)
  return {
    ...panelChoice('Which bar graph matches the tally chart?', letter, 2),
    figureSvg: fig,
    hint: 'Count the tally marks in each row. Then check each bar.',
    checkWork: `The tally shows ${labels(d).map((l, k) => `${l} ${d.values[k]}`).join(', ')}. Graph ${letter} has the same numbers.`,
  }
}

function b210WhichGraphMedium(): Parts {
  const d = distinctData(3, 3, 12)
  const [i, j] = twoIndices(3)
  const swapped = [...d.values]
  ;[swapped[i], swapped[j]] = [swapped[j], swapped[i]]
  // Miscounted a tally row by one (the slash in a group of five is easy to skip).
  const k = randInt(0, 2)
  const offByOne = [...d.values]
  offByOne[k] += offByOne[k] >= 5 ? -1 : 1
  const { options, letter } = shufflePanels(d.values, [swapped, offByOne])
  const fig = stackFigures([tally(d), graphChoices({ kind: 'bar', categories: labels(d), options })], `Tally chart titled ${d.ctx.title}, then 3 bar graphs labeled A, B, C`, 12)
  return {
    ...panelChoice('Which bar graph matches the tally chart?', letter, 3),
    figureSvg: fig,
    hint: 'Count the tally marks by fives, then ones. Check every bar, not just one.',
    checkWork: `The tally shows ${labels(d).map((l, k2) => `${l} ${d.values[k2]}`).join(', ')}. Graph ${letter} has the same numbers.`,
  }
}

function b210MissingBarTally(): Parts {
  const d = anyData(randInt(3, 4), 3, 14)
  const t = randInt(0, d.cats.length - 1)
  const c = d.cats[t]
  const n = d.values[t]
  const axisMax = Math.max(...d.values) + randInt(1, 3)
  return {
    questionText: `Witt makes a bar graph from the tally chart. How tall should the ${c.label} bar be?`,
    correctAnswer: intAnswer(n),
    figureSvg: stackFigures([tally(d), bars(d, { axisMax, missing: t })], `Tally chart and bar graph titled ${d.ctx.title}. The ${c.label} bar is missing.`, 14),
    hint: `Count the tally marks for ${c.label}. Count by fives for each bundle, then by ones.`,
    checkWork: `The tally for ${c.label} shows ${n}. So the ${c.label} bar goes up to ${n}.`,
  }
}

function b210WrongBar(step: 1 | 2): Parts {
  const n = randInt(3, 4)
  const d = step === 1 ? distinctData(n, 2, 12) : distinctData(n, 4, 16, 2)
  const w = randInt(0, n - 1)
  const drawn = [...d.values]
  const v = d.values[w]
  // Step 1: miscounted by one or two. Step 2: read each line as 1 (drew half), or one line off.
  drawn[w] = step === 1 ? v + pick([-2, -1, 1, 2]) : pick([v / 2, v + 2, v - 2])
  if (drawn[w] < 1 || drawn[w] === v) drawn[w] = v + step
  const axisMax = step === 1 ? 14 : 20
  const c = d.cats[w]
  const mc = multipleChoice('Witt made this bar graph from the tally chart. Which bar is wrong?', c.label, labels(d).filter((l) => l !== c.label))
  return {
    ...mc,
    figureSvg: stackFigures([tally(d), bars(d, { values: drawn, step, axisMax })], `Tally chart and bar graph titled ${d.ctx.title}`, 14),
    hint: step === 1 ? 'Count each tally. Then check the top of each bar.' : 'Count each tally. The graph lines count by twos, so check each bar carefully.',
    checkWork: `The tally shows ${v} for ${c.label}, but the bar stops at ${drawn[w]}. The ${c.label} bar is wrong.`,
  }
}

function b210PictoKey2Rows(): Parts {
  const d = anyData(3, 4, 16, 2)
  const t = randInt(0, 2)
  const c = d.cats[t]
  const n = d.values[t]
  return {
    questionText: `Each picture stands for 2. How many pictures go in the ${c.label} row?`,
    correctAnswer: intAnswer(n / 2),
    figureSvg: stackFigures([tally(d), picto(d, { per: 2, missing: t })], `Tally chart and pictograph titled ${d.ctx.title}. The ${c.label} row of the pictograph is empty.`, 14),
    hint: `Count the tally marks for ${c.label}. Then count by twos to see how many pictures make that number.`,
    checkWork: `The tally for ${c.label} shows ${n}. Count by twos: ${range(2, n, 2).join(', ')}. That is ${n / 2} pictures.`,
  }
}

function b210WhichPictoKey2(): Parts {
  const d = distinctData(3, 2, 12, 2)
  const [i, j] = twoIndices(3)
  const swapped = [...d.values]
  ;[swapped[i], swapped[j]] = [swapped[j], swapped[i]]
  // Forgot the key: one picture for each, so every row has twice the pictures it should.
  const forgotKey = d.values.map((v) => v * 2)
  const { options, letter } = shufflePanels(d.values, [swapped, forgotKey])
  const fig = stackFigures(
    [tally(d), graphChoices({ kind: 'picto', categories: labels(d), options, icon: d.ctx.icon, perPicture: 2, unit: d.ctx.unit })],
    `Tally chart titled ${d.ctx.title}, then 3 pictographs labeled A, B, C. In each pictograph, a picture stands for 2.`, 12,
  )
  return {
    ...panelChoice('Each picture stands for 2. Which pictograph matches the tally chart?', letter, 3),
    figureSvg: fig,
    hint: 'Count each tally. Then count each row of pictures by twos.',
    checkWork: `The tally shows ${labels(d).map((l, k) => `${l} ${d.values[k]}`).join(', ')}. In pictograph ${letter}, the rows have ${d.values.map((v) => v / 2).join(', ')} pictures. Counting by twos gives the same numbers.`,
  }
}

// ---------------------------------------------------------------------------
// 2.10C Graph story problems (scale of one)
// ---------------------------------------------------------------------------

function c210HowManyMore(): Parts {
  const d = distinctData(randInt(3, 4), 1, 10)
  const [a, b] = bigSmall(d.values)
  const diff = d.values[a] - d.values[b]
  return {
    questionText: d.ctx.more(d.cats[a], d.cats[b]),
    correctAnswer: intAnswer(diff),
    figureSvg: bars(d, { axisMax: 10 }),
    hint: `Find both bars. Count up from the shorter bar to the taller bar.`,
    checkWork: `${d.cats[a].label} is ${d.values[a]}. ${d.cats[b].label} is ${d.values[b]}. ${d.values[a]} − ${d.values[b]} = ${diff}.`,
  }
}

function c210InAll(): Parts {
  const d = anyData(randInt(3, 4), 1, 9)
  const [a, b] = twoIndices(d.cats.length)
  const sum = d.values[a] + d.values[b]
  return {
    questionText: d.ctx.inAll(d.cats[a], d.cats[b]),
    correctAnswer: intAnswer(sum),
    figureSvg: picto(d),
    hint: `Count the pictures in the ${d.cats[a].label} row and the ${d.cats[b].label} row. Add them.`,
    checkWork: `${d.cats[a].label} is ${d.values[a]}. ${d.cats[b].label} is ${d.values[b]}. ${d.values[a]} + ${d.values[b]} = ${sum}.`,
  }
}

function c210Total(): Parts {
  const d = anyData(randInt(3, 4), 2, 10)
  const sum = d.values.reduce((s, v) => s + v, 0)
  return {
    questionText: d.ctx.total,
    correctAnswer: intAnswer(sum),
    figureSvg: bars(d, { axisMax: 10 }),
    hint: 'Read every bar. Add all the numbers. Look for a make-ten pair first.',
    checkWork: `${d.values.join(' + ')} = ${sum}.`,
  }
}

function c210Fewer(): Parts {
  const d = distinctData(4, 3, 15)
  const [a, b] = bigSmall(d.values)
  const diff = d.values[a] - d.values[b]
  return {
    questionText: d.ctx.fewer(d.cats[b], d.cats[a]),
    correctAnswer: intAnswer(diff),
    figureSvg: bars(d, { horizontal: true, axisMax: 16 }),
    hint: `Read the ${d.cats[a].label} bar and the ${d.cats[b].label} bar. Subtract the smaller number from the bigger one.`,
    checkWork: `${d.cats[a].label} is ${d.values[a]}. ${d.cats[b].label} is ${d.values[b]}. ${d.values[a]} − ${d.values[b]} = ${diff}.`,
  }
}

function c210CompareMC(): Parts {
  // The taller bar is always the biggest one (8 or more), so the numbers stay big.
  const d = distinctData(4, 5, 20)
  const a = maxIndex(d.values)
  const b = pick([0, 1, 2, 3].filter((k) => k !== a))
  const va = d.values[a]
  const vb = d.values[b]
  const diff = va - vb
  const wrong = pickDistractors(diff, [va + vb, diff + 1, diff - 1], 2, (x) => x > 0)
  const mc = multipleChoice(d.ctx.more(d.cats[a], d.cats[b]), String(diff), wrong.map(String))
  return {
    ...mc,
    figureSvg: bars(d, { axisMax: 20 }),
    hint: 'Read both bars carefully; some lines have no number. "How many more" means find the difference.',
    checkWork: `${d.cats[a].label} is ${va}. ${d.cats[b].label} is ${vb}. ${va} − ${vb} = ${diff}.`,
  }
}

function c210InAllBig(): Parts {
  const d = anyData(4, 6, 20)
  const [a, b] = twoIndices(4)
  const sum = d.values[a] + d.values[b]
  return {
    questionText: d.ctx.inAll(d.cats[a], d.cats[b]),
    correctAnswer: intAnswer(sum),
    figureSvg: bars(d, { horizontal: true, axisMax: 20 }),
    hint: `Read the ${d.cats[a].label} bar and the ${d.cats[b].label} bar. Some lines have no number, so count the lines. Then add.`,
    checkWork: `${d.cats[a].label} is ${d.values[a]}. ${d.cats[b].label} is ${d.values[b]}. ${d.values[a]} + ${d.values[b]} = ${sum}.`,
  }
}

// ---------------------------------------------------------------------------
// 2.10D Conclusions and predictions
// ---------------------------------------------------------------------------

function d210Most(): Parts {
  const d = distinctData(randInt(3, 4), 1, 9)
  const m = maxIndex(d.values)
  const c = d.cats[m]
  return {
    ...multipleChoice(d.ctx.most, c.label, labels(d).filter((l) => l !== c.label)),
    figureSvg: picto(d),
    hint: 'Find the row with the most pictures.',
    checkWork: `The ${c.label} row has the most pictures: ${d.values[m]}.`,
  }
}

function d210Fewest(): Parts {
  const d = distinctData(randInt(3, 4), 1, 10)
  const m = minIndex(d.values)
  const c = d.cats[m]
  return {
    ...multipleChoice(d.ctx.fewest, c.label, labels(d).filter((l) => l !== c.label)),
    figureSvg: bars(d, { axisMax: 10 }),
    hint: 'Find the shortest bar.',
    checkWork: `The ${c.label} bar is the shortest. It stops at ${d.values[m]}.`,
  }
}

function d210TrueStatement(): Parts {
  const d = distinctData(4, 1, 10)
  const [a, b] = bigSmall(d.values)
  const truth = d.ctx.moreThan(d.cats[a], d.cats[b])
  const falsePairs: [number, number][] = []
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (d.values[i] < d.values[j] && !(i === b && j === a)) falsePairs.push([i, j])
  const other = pick(falsePairs)
  const wrong = [d.ctx.moreThan(d.cats[b], d.cats[a]), d.ctx.moreThan(d.cats[other[0]], d.cats[other[1]])]
  return {
    ...multipleChoice('Which sentence is true?', truth, wrong),
    figureSvg: bars(d, { axisMax: 10 }),
    hint: 'Check each sentence against the bars. A taller bar means more.',
    checkWork: `${d.cats[a].label} is ${d.values[a]} and ${d.cats[b].label} is ${d.values[b]}. ${d.values[a]} is more than ${d.values[b]}, so this is true: ${truth}`,
  }
}

function d210Predict(): Parts {
  const d = distinctData(randInt(3, 4), 1, 10, 1, pick(PREDICT_CONTEXTS))
  const m = maxIndex(d.values)
  const c = d.cats[m]
  const usePicto = Math.random() < 0.5
  return {
    ...multipleChoice(d.ctx.predict!, c.label, labels(d).filter((l) => l !== c.label)),
    figureSvg: usePicto ? picto(d) : bars(d, { axisMax: 10 }),
    hint: 'What does the graph show the most of? That is the most likely.',
    checkWork: `${c.label} has the most (${d.values[m]}). So ${c.label} is the most likely.`,
  }
}

function d210MoreByStatement(): Parts {
  const d = distinctData(4, 2, 12)
  const [a, b] = bigSmall(d.values)
  const diff = d.values[a] - d.values[b]
  const truth = d.ctx.moreBy(d.cats[a], d.cats[b], diff)
  const wrong = [d.ctx.moreBy(d.cats[b], d.cats[a], diff), d.ctx.moreBy(d.cats[a], d.cats[b], d.values[a] + d.values[b])]
  return {
    ...multipleChoice('Which sentence is true?', truth, wrong),
    figureSvg: bars(d, { horizontal: true, axisMax: 12 }),
    hint: `Read the ${d.cats[a].label} and ${d.cats[b].label} bars. Which is more? How many more?`,
    checkWork: `${d.cats[a].label} is ${d.values[a]}. ${d.cats[b].label} is ${d.values[b]}. ${d.values[a]} − ${d.values[b]} = ${diff}. ${truth}`,
  }
}

function d210CloseCall(): Parts {
  const base = randInt(8, 13)
  const d = distinctData(4, base, base + 5)
  const most = Math.random() < 0.5
  const m = most ? maxIndex(d.values) : minIndex(d.values)
  const c = d.cats[m]
  return {
    ...multipleChoice(most ? d.ctx.most : d.ctx.fewest, c.label, labels(d).filter((l) => l !== c.label)),
    figureSvg: bars(d, { horizontal: true, axisMax: 20 }),
    hint: `The bars are close. Read the end of each bar carefully and find the ${most ? 'biggest' : 'smallest'} number.`,
    checkWork: `The bars show ${labels(d).map((l, k) => `${l} ${d.values[k]}`).join(', ')}. ${c.label} has the ${most ? 'most' : 'fewest'}: ${d.values[m]}.`,
  }
}

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------

export const teks210Templates: ProblemTemplate[] = [
  // 2.10A
  tpl('2.10A-picto-count-easy', '2.10A', 'Count a row of pictures', 'easy', 'integer', a210PictoCount),
  tpl('2.10A-bar-read-easy', '2.10A', 'Read a bar', 'easy', 'integer', a210BarRead),
  tpl('2.10A-which-row-easy', '2.10A', 'Which row shows this many?', 'easy', 'multiple-choice', a210WhichRow),
  tpl('2.10A-bar-means-medium', '2.10A', 'What does this bar show?', 'medium', 'multiple-choice', a210BarMeans),
  tpl('2.10A-hbar-read-medium', '2.10A', 'Read a sideways bar', 'medium', 'integer', a210HBarRead),
  tpl('2.10A-picto-key2-hard', '2.10A', 'Pictures worth 2', 'hard', 'integer', a210PictoKey2),
  tpl('2.10A-bar-scale-hard', '2.10A', 'Bars that count by 2s or 5s', 'hard', 'integer', a210BarScale),
  // 2.10B
  tpl('2.10B-tally-to-picto-easy', '2.10B', 'Tally to pictograph', 'easy', 'integer', b210TallyToPicto),
  tpl('2.10B-bar-height-easy', '2.10B', 'How tall is the bar?', 'easy', 'integer', b210BarHeight),
  tpl('2.10B-which-graph-easy', '2.10B', 'Which graph matches?', 'easy', 'multiple-choice', b210WhichGraphEasy),
  tpl('2.10B-which-graph-medium', '2.10B', 'Which graph matches the tally?', 'medium', 'multiple-choice', b210WhichGraphMedium),
  tpl('2.10B-missing-bar-tally-medium', '2.10B', 'Finish the bar graph', 'medium', 'integer', b210MissingBarTally),
  tpl('2.10B-wrong-bar-medium', '2.10B', 'Find the wrong bar', 'medium', 'multiple-choice', () => b210WrongBar(1)),
  tpl('2.10B-picto-key2-rows-hard', '2.10B', 'Pictures worth 2: how many?', 'hard', 'integer', b210PictoKey2Rows),
  tpl('2.10B-which-picto-key2-hard', '2.10B', 'Which pictograph matches?', 'hard', 'multiple-choice', b210WhichPictoKey2),
  tpl('2.10B-wrong-bar-scale-hard', '2.10B', 'Find the wrong bar (counts by 2s)', 'hard', 'multiple-choice', () => b210WrongBar(2)),
  // 2.10C
  tpl('2.10C-how-many-more-easy', '2.10C', 'How many more?', 'easy', 'integer', c210HowManyMore),
  tpl('2.10C-in-all-easy', '2.10C', 'How many in all?', 'easy', 'integer', c210InAll),
  tpl('2.10C-total-medium', '2.10C', 'Add every bar', 'medium', 'integer', c210Total),
  tpl('2.10C-fewer-medium', '2.10C', 'How many fewer?', 'medium', 'integer', c210Fewer),
  tpl('2.10C-compare-mc-hard', '2.10C', 'How many more? (bigger numbers)', 'hard', 'multiple-choice', c210CompareMC),
  tpl('2.10C-in-all-big-hard', '2.10C', 'How many in all? (bigger numbers)', 'hard', 'integer', c210InAllBig),
  // 2.10D
  tpl('2.10D-most-easy', '2.10D', 'Which has the most?', 'easy', 'multiple-choice', d210Most),
  tpl('2.10D-fewest-easy', '2.10D', 'Which has the fewest?', 'easy', 'multiple-choice', d210Fewest),
  tpl('2.10D-true-statement-medium', '2.10D', 'Which sentence is true?', 'medium', 'multiple-choice', d210TrueStatement),
  tpl('2.10D-predict-medium', '2.10D', 'What will most likely happen?', 'medium', 'multiple-choice', d210Predict),
  tpl('2.10D-more-by-statement-hard', '2.10D', 'How many more? Which is true?', 'hard', 'multiple-choice', d210MoreByStatement),
  tpl('2.10D-close-call-hard', '2.10D', 'Close bars: most or fewest', 'hard', 'multiple-choice', d210CloseCall),
]
