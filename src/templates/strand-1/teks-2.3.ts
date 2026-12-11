import type { ProblemTemplate } from '../types'
import { randInt } from '../../utils/math'
import { panels, type Drawing } from '../../utils/svg-geometry'
import { partsDrawing, shapeRow, type PartsCut, type PartsShape } from '../../utils/svg-parts'
import {
  cap, equalCuts, fracCount, fracWords, mc, numWord, pick, pickNames, randomEqualCut, shuffle, tpl, unequalCut,
  unitPlural, unitSingle, yesNo, type ProblemParts, type Unit,
} from '../../utils/groups-helpers'

// 2.3 Fractions (halves, fourths, eighths, in words): 2.3A–2.3D
// 2.3A name equal parts (key skill) · 2.3B more parts, smaller parts (key skill)
// 2.3C count parts past one whole · 2.3D examples and non-examples
// Fractions are always words here ("three fourths"), never a/b.

// ---------------------------------------------------------------------------
// Shared bits
// ---------------------------------------------------------------------------

interface Thing {
  one: string
  many: string
  shape: PartsShape
  /** Something you can eat (for "eats 2 pieces" stories). */
  food?: boolean
}

const THINGS: Thing[] = [
  { one: 'pizza', many: 'pizzas', shape: 'circle', food: true },
  { one: 'cookie', many: 'cookies', shape: 'circle', food: true },
  { one: 'pancake', many: 'pancakes', shape: 'circle', food: true },
  { one: 'robot shield', many: 'robot shields', shape: 'circle' },
  { one: 'granola bar', many: 'granola bars', shape: 'rect', food: true },
  { one: 'flag', many: 'flags', shape: 'rect' },
  { one: 'solar panel', many: 'solar panels', shape: 'rect' },
  { one: 'sandwich', many: 'sandwiches', shape: 'square', food: true },
  { one: 'cracker', many: 'crackers', shape: 'square', food: true },
  { one: 'waffle', many: 'waffles', shape: 'square', food: true },
  { one: 'sticky note', many: 'sticky notes', shape: 'square' },
]

const UNITS: Unit[] = [2, 4, 8]
const thing = (shape?: PartsShape) => pick(shape ? THINGS.filter((t) => t.shape === shape) : THINGS)
const shapeWord = (s: PartsShape) => (s === 'rect' ? 'rectangle' : s)

/** One shape as a figure. The aria-label never says how many parts, or whether they are equal. */
function oneShape(shape: PartsShape, cut: PartsCut, shaded: number | number[] = 0, label?: string): string {
  const name = shapeWord(shape)
  const some = (Array.isArray(shaded) ? shaded.length : shaded) > 0
  return shapeRow({
    drawings: [partsDrawing({ shape, cut, shaded })],
    labels: label ? [label] : undefined,
    ariaLabel: `A ${name} cut into parts${some ? ', some parts shaded' : ''}`,
  })
}

/** Lettered panels in a random order; returns the figure and the letter of the correct panel. */
function letteredPanels(correct: Drawing, wrong: Drawing[], aria: string): { figureSvg: string; letter: string; letters: string[] } {
  const items = shuffle([{ d: correct, ok: true }, ...wrong.map((d) => ({ d, ok: false }))])
  const letters = ['A', 'B', 'C', 'D'].slice(0, items.length)
  return {
    figureSvg: panels(items.map((x) => x.d), aria, letters),
    letter: letters[items.findIndex((x) => x.ok)],
    letters,
  }
}

const otherUnits = (d: Unit) => UNITS.filter((u) => u !== d)

// ---------------------------------------------------------------------------
// 2.3A Name equal parts (key skill)
// ---------------------------------------------------------------------------

function namePartsEasy(): ProblemParts {
  const d = pick(UNITS)
  const t = thing()
  const { cut } = randomEqualCut(d, t.shape)
  return {
    questionText: `This ${t.one} is cut into equal parts. What are the parts called?`,
    ...mc(unitPlural(d), otherUnits(d).map(unitPlural)),
    figureSvg: oneShape(t.shape, cut),
    hint: 'Count the equal parts first.',
    checkWork: `There are ${d} equal parts. ${cap(numWord(d))} equal parts are called ${unitPlural(d)}.`,
  }
}

function nameOnePartEasy(): ProblemParts {
  const d = pick(UNITS)
  const t = thing()
  const { cut } = randomEqualCut(d, t.shape)
  const name = pickNames(1)[0]
  return {
    questionText: `${name} cut a ${t.one} into equal parts. What is the shaded part called?`,
    ...mc(fracWords(1, d), otherUnits(d).map((u) => fracWords(1, u))),
    figureSvg: oneShape(t.shape, cut, [randInt(0, d - 1)]),
    hint: `How many equal parts make the whole ${t.one}?`,
    checkWork: `The ${t.one} has ${d} equal parts. One of ${d} equal parts is one ${unitSingle(d)}.`,
  }
}

function countPartsEasy(): ProblemParts {
  const d = pick(UNITS)
  const t = thing()
  const name = pickNames(1)[0]
  return {
    questionText: `${name} cuts a ${t.one} into ${unitPlural(d)}. How many equal parts are there?`,
    correctAnswer: String(d),
    hint: `Say "${unitPlural(d)}" slowly. The name tells you how many parts.`,
    checkWork: `${cap(unitPlural(d))} means ${numWord(d)} equal parts. There are ${d} parts.`,
  }
}

function nameShadedMedium(): ProblemParts {
  const d = pick<Unit>([4, 8])
  const n = randInt(2, d - 1)
  const t = thing()
  const { cut } = randomEqualCut(d, t.shape)
  const wrong: string[] = []
  if (d - n !== n) wrong.push(fracWords(d - n, d)) // counted the parts that are not shaded
  for (const u of otherUnits(d)) if (n < u) wrong.push(fracWords(n, u)) // right count, wrong part name
  wrong.push(fracWords(d, d)) // counted every part
  if (wrong.length < 3) wrong.push(fracWords(n - 1, d)) // missed one when counting
  return {
    questionText: `What part of the ${t.one} is shaded?`,
    ...mc(fracWords(n, d), wrong.slice(0, 3)),
    figureSvg: oneShape(t.shape, cut, n),
    hint: 'Count all the equal parts. Then count the shaded parts.',
    checkWork: `There are ${d} equal parts, so each part is one ${unitSingle(d)}. ${n} parts are shaded: ${fracWords(n, d)}.`,
  }
}

/** Panels: which picture shows `n` of `d` shaded? Distractors: wrong part size, unequal parts, the other parts shaded. */
function showItProblem(d: Unit, n: number): ProblemParts {
  const shape = pick<PartsShape>(['circle', 'rect', 'square'])
  const draw = (u: Unit, k: number) => partsDrawing({ shape, cut: pick(equalCuts(shape, u)), shaded: k })
  const wrong: Drawing[] = [partsDrawing({ shape, cut: unequalCut(shape, d), shaded: n })]
  for (const u of shuffle(otherUnits(d))) if (n < u) wrong.push(draw(u, n))
  if (d - n !== n) wrong.push(draw(d, d - n))
  const use = wrong.slice(0, 3)
  const p = letteredPanels(draw(d, n), use, `${use.length + 1} ${shapeWord(shape)}s, labeled A to ${'ABCD'[use.length]}, cut into parts with some parts shaded`)
  return {
    questionText: `Which picture shows ${fracWords(n, d)} shaded?`,
    correctAnswer: p.letter,
    choices: p.letters,
    figureSvg: p.figureSvg,
    hint: `${cap(unitPlural(d))} means ${d} equal parts. Find ${d} parts that are all the same size.`,
    checkWork: `Picture ${p.letter} has ${d} equal parts with ${n} shaded. That is ${fracWords(n, d)}.`,
  }
}

function showOneMedium(): ProblemParts {
  return showItProblem(pick<Unit>([4, 8]), 1)
}

function showManyHard(): ProblemParts {
  const d = pick<Unit>([4, 8])
  return showItProblem(d, d === 4 ? pick([2, 3]) : pick([2, 3, 5]))
}

function partLeftHard(): ProblemParts {
  const d = pick<Unit>([4, 8])
  const t = pick(THINGS.filter((x) => x.food))
  const [a, b] = pickNames(2)
  if (d === 8 && Math.random() < 0.5) {
    // two people eat
    const x = randInt(1, 3)
    const y = randInt(1, 3)
    const left = d - x - y
    const correct = fracWords(left, d)
    const cands = [fracWords(x + y, d), fracWords(d - x, d), fracWords(d - y, d), fracWords(d, d)] // part eaten, only took away one, whole
    const wrong = [...new Set(cands)].filter((w) => w !== correct).slice(0, 3)
    return {
      questionText: `${a} cuts a ${t.one} into eighths. ${a} eats ${plural1(x)}. ${b} eats ${plural1(y)}. What part is left?`,
      ...mc(correct, wrong),
      hint: 'Eighths means 8 equal pieces. Take away the pieces they ate.',
      checkWork: `8 − ${x} − ${y} = ${left}. ${cap(correct)} is left.`,
    }
  }
  const eaten = d === 4 ? pick([1, 3]) : randInt(1, 3)
  const left = d - eaten
  const wrong = [fracWords(eaten, d), fracWords(d, d)] // the part eaten, the whole
  wrong.push(d === 4 ? fracWords(left, 8) : fracWords(left - 1, d)) // wrong part name, or off by one
  return {
    questionText: `${a} cuts a ${t.one} into ${unitPlural(d)}. ${a} eats ${plural1(eaten)}. What part is left?`,
    ...mc(fracWords(left, d), wrong),
    hint: `${cap(unitPlural(d))} means ${d} equal pieces. How many pieces are not eaten?`,
    checkWork: `${d} − ${eaten} = ${left}. ${cap(fracWords(left, d))} is left.`,
  }
}

const plural1 = (n: number) => `${n} ${n === 1 ? 'piece' : 'pieces'}`

// ---------------------------------------------------------------------------
// 2.3B More parts, smaller parts (key skill)
// ---------------------------------------------------------------------------

/** Two different part sizes, smaller count first. */
function unitPair(): [Unit, Unit] {
  return pick<[Unit, Unit]>([[2, 4], [4, 8], [2, 8], [4, 8]])
}

/** Two same-size shapes side by side, one piece shaded in each. */
function pairFigure(t: Thing, left: Unit, right: Unit, labels: string[]): string {
  const cutFor = (u: Unit) => pick(equalCuts(t.shape, u))
  return shapeRow({
    drawings: [partsDrawing({ shape: t.shape, cut: cutFor(left), shaded: 1 }), partsDrawing({ shape: t.shape, cut: cutFor(right), shaded: 1 })],
    labels,
    ariaLabel: `Two ${t.many} of the same size, cut into different numbers of equal parts, one part of each shaded`,
  })
}

function biggerPieceEasy(): ProblemParts {
  const [few, more] = unitPair()
  const t = thing()
  const askBig = Math.random() < 0.6
  const [l, r] = shuffle([few, more])
  const ans = askBig ? few : more
  return {
    questionText: `Both ${t.many} are the same size. Which shaded piece is ${askBig ? 'bigger' : 'smaller'}?`,
    ...mc(fracWords(1, ans), [fracWords(1, ans === few ? more : few), 'They are the same']),
    figureSvg: pairFigure(t, l, r, [fracWords(1, l), fracWords(1, r)]),
    hint: 'Look at the two shaded pieces. Which one covers more?',
    checkWork: `The ${t.one} cut into ${few} parts has bigger parts than the one cut into ${more}. ` +
      (askBig ? `One ${unitSingle(few)} is bigger.` : `One ${unitSingle(more)} is smaller.`),
  }
}

function whoGetsMoreEasy(): ProblemParts {
  const [few, more] = unitPair()
  const t = thing()
  const [a, b] = pickNames(2)
  const aUnit = Math.random() < 0.5 ? few : more
  const bUnit = aUnit === few ? more : few
  const askBig = Math.random() < 0.6
  const winner = (aUnit === few) === askBig ? a : b
  return {
    questionText: `${a} gets one ${unitSingle(aUnit)} of a ${t.one}. ${b} gets one ${unitSingle(bUnit)} of the same size ${t.one}. Who gets ${askBig ? 'more' : 'less'}?`,
    ...mc(winner, [winner === a ? b : a, 'They get the same']),
    figureSvg: pairFigure(t, aUnit, bUnit, [a, b]),
    hint: 'Look at the shaded pieces. Which piece is bigger?',
    checkWork: `One ${unitSingle(few)} is bigger than one ${unitSingle(more)}. ${winner} gets ${askBig ? 'more' : 'less'}.`,
  }
}

function moreCutsMedium(): ProblemParts {
  const [few, more] = unitPair()
  const t = thing()
  const [a, b] = pickNames(2)
  const aUnit = Math.random() < 0.5 ? few : more
  const bUnit = aUnit === few ? more : few
  const askBig = Math.random() < 0.5
  const winner = (aUnit === few) === askBig ? a : b
  return {
    questionText: `${a} cuts a ${t.one} into ${aUnit} equal parts. ${b} cuts the same size ${t.one} into ${bUnit} equal parts. Whose parts are ${askBig ? 'bigger' : 'smaller'}?`,
    ...mc(`${winner}'s`, [`${winner === a ? b : a}'s`, 'They are the same size']),
    hint: 'Same size whole, more parts. Are the parts bigger or smaller?',
    checkWork: `Cutting into ${few} parts makes bigger parts than cutting into ${more}. The more parts, the smaller each part. ${winner}'s parts are ${askBig ? 'bigger' : 'smaller'}.`,
  }
}

function bestCutMedium(): ProblemParts {
  const t = thing()
  const name = pickNames(1)[0]
  const big = Math.random() < 0.5
  const ans = big ? 2 : 8
  return {
    questionText: big
      ? `${name} wants the biggest pieces of ${t.one}. How should ${name} cut it?`
      : `${name} wants the smallest pieces of ${t.one}. How should ${name} cut it?`,
    ...mc(`into ${unitPlural(ans)}`, otherUnits(ans).map((u) => `into ${unitPlural(u)}`)),
    hint: 'Fewer parts are bigger. More parts are smaller.',
    checkWork: big
      ? 'Halves are 2 parts. That is the fewest parts, so each part is the biggest. Cut it into halves.'
      : 'Eighths are 8 parts. That is the most parts, so each part is the smallest. Cut it into eighths.',
  }
}

function ruleMedium(): ProblemParts {
  const t = thing()
  const name = pickNames(1)[0]
  const more = Math.random() < 0.6
  return {
    questionText: `${name} cuts a ${t.one} into ${more ? 'more' : 'fewer'} equal parts. What happens to each part?`,
    ...mc(more ? 'It gets smaller' : 'It gets bigger', [more ? 'It gets bigger' : 'It gets smaller', 'It stays the same']),
    hint: 'Picture a pizza cut into 2 parts and one cut into 8 parts.',
    checkWork: more
      ? 'The same whole is shared by more parts, so each part gets smaller.'
      : 'The same whole is shared by fewer parts, so each part gets bigger.',
  }
}

function sameCountHard(): ProblemParts {
  const [few, more] = pick<[Unit, Unit]>([[4, 8], [4, 8], [4, 8], [2, 4], [2, 8]])
  const t = thing()
  const count = few === 2 ? 1 : randInt(2, 3)
  const askMore = Math.random() < 0.6
  const ans = askMore ? fracWords(count, few) : fracWords(count, more)
  return {
    questionText: `Which is ${askMore ? 'more' : 'less'} of the same ${t.one}?`,
    ...mc(ans, [askMore ? fracWords(count, more) : fracWords(count, few), 'They are the same']),
    hint: `Which pieces are bigger, ${unitPlural(few)} or ${unitPlural(more)}?`,
    checkWork: `${cap(unitPlural(few))} are bigger pieces than ${unitPlural(more)}. ` +
      (count > 1 ? `${cap(numWord(count))} big pieces are more than ${numWord(count)} small pieces. ` : '') +
      `So ${fracWords(count, few)} is more${askMore ? '' : `, and ${fracWords(count, more)} is less`}.`,
  }
}

function orderHard(): ProblemParts {
  const big = Math.random() < 0.5
  const order = (us: Unit[]) => us.map((u) => fracWords(1, u)).join(', ')
  const correct = big ? order([2, 4, 8]) : order([8, 4, 2])
  const all = [[2, 4, 8], [8, 4, 2], [4, 2, 8], [2, 8, 4], [8, 2, 4], [4, 8, 2]].map((o) => order(o as Unit[]))
  const wrong = shuffle(all.filter((o) => o !== correct))
  // always include the backwards order (the classic mix-up: bigger number, bigger piece)
  const backwards = big ? order([8, 4, 2]) : order([2, 4, 8])
  const picks = [backwards, ...wrong.filter((o) => o !== backwards).slice(0, 2)]
  return {
    questionText: `Each piece comes from the same size pizza. Which list goes from the ${big ? 'biggest' : 'smallest'} piece to the ${big ? 'smallest' : 'biggest'}?`,
    ...mc(correct, picks),
    hint: 'The more parts in the pizza, the smaller each part.',
    checkWork: `Halves are the biggest pieces (2 parts). Eighths are the smallest (8 parts). So the order is ${correct}.`,
  }
}

// ---------------------------------------------------------------------------
// 2.3C Count parts past one whole
// ---------------------------------------------------------------------------

function partsInWholeEasy(): ProblemParts {
  const d = pick(UNITS)
  const t = thing()
  const { cut } = randomEqualCut(d, t.shape)
  return {
    questionText: `How many ${unitPlural(d)} make one whole ${t.one}?`,
    correctAnswer: String(d),
    figureSvg: oneShape(t.shape, cut),
    hint: `Count the parts in the whole ${t.one}.`,
    checkWork: `The ${t.one} has ${d} equal parts. ${d} ${unitPlural(d)} make one whole.`,
  }
}

/** Two same shapes, same cut, `n` parts shaded (filling the first one first). */
function twoWholes(t: Thing, d: Unit, n: number): string {
  const cut = pick(equalCuts(t.shape, d))
  return shapeRow({
    drawings: [partsDrawing({ shape: t.shape, cut, shaded: Math.min(n, d) }), partsDrawing({ shape: t.shape, cut, shaded: Math.max(0, n - d) })],
    ariaLabel: `Two ${t.many}, each cut into ${unitPlural(d)}, some parts shaded`,
  })
}

function countPastWholeEasy(): ProblemParts {
  const d = pick<Unit>([2, 4, 4])
  const n = randInt(d + 1, 2 * d - 1)
  const t = thing()
  return {
    questionText: `Each ${t.one} is cut into ${unitPlural(d)}. How many ${unitPlural(d)} are shaded?`,
    correctAnswer: String(n),
    figureSvg: twoWholes(t, d, n),
    hint: `Count the shaded parts in both ${t.many}. Keep counting from the first one.`,
    checkWork: `${d} ${unitPlural(d)} in the first ${t.one}, then ${n - d} more: ${Array.from({ length: n }, (_, i) => i + 1).join(', ')}. ${fracCount(n, d)} are shaded.`,
  }
}

function wholeAndMoreMedium(): ProblemParts {
  const d = pick<Unit>([2, 4, 4, 8, 8])
  const n = randInt(d + 1, 2 * d - 1)
  const t = thing()
  const extra = n - d
  return {
    questionText: `${fracCount(n, d)} is one whole and ___ more ${unitPlural(d)}.`,
    speak: `${fracCount(n, d)} is one whole and how many more ${unitPlural(d)}?`,
    correctAnswer: String(extra),
    figureSvg: twoWholes(t, d, n),
    hint: `How many ${unitPlural(d)} make one whole?`,
    checkWork: `${d} ${unitPlural(d)} make one whole. ${n} − ${d} = ${extra}. So ${fracCount(n, d)} is one whole and ${fracCount(extra, d)} more.`,
  }
}

function nameCountMedium(): ProblemParts {
  const d = pick<Unit>([2, 4])
  const n = d === 2 ? 3 : randInt(5, 7)
  const t = thing()
  const wrong = [
    fracWords(n - d, d), // only counted the second whole
    fracWords(n, (2 * d) as Unit), // called every part of both wholes the unit
    fracWords(d, d), // stopped at one whole
  ]
  return {
    questionText: `Each ${t.one} is cut into ${unitPlural(d)}. How much is shaded?`,
    ...mc(fracWords(n, d), wrong),
    figureSvg: twoWholes(t, d, n),
    hint: `Each part is one ${unitSingle(d)}. Count the shaded parts in both ${t.many}.`,
    checkWork: `There are ${n} shaded parts, and each is one ${unitSingle(d)}. That is ${fracWords(n, d)}.`,
  }
}

function moreToWholeHard(): ProblemParts {
  const d = pick<Unit>([4, 8, 8])
  const have = randInt(1, d - 1)
  const t = thing()
  const name = pickNames(1)[0]
  const need = d - have
  return {
    questionText: `${name} has ${fracCount(have, d)} of a ${t.one}. How many more ${unitPlural(d)} make one whole ${t.one}?`,
    correctAnswer: String(need),
    hint: `How many ${unitPlural(d)} make one whole? Count on from ${have}.`,
    checkWork: `${d} ${unitPlural(d)} make one whole. ${have} + ${need} = ${d}. ${name} needs ${need} more.`,
  }
}

function wholesHard(): ProblemParts {
  const d = pick(UNITS)
  const wholes = d === 8 ? 2 : randInt(2, 3)
  const t = thing()
  const name = pickNames(1)[0]
  const total = d * wholes
  const stem = Math.random() < 0.5
    ? `${name} has ${wholes} ${t.many}. ${name} cuts each one into ${unitPlural(d)}. How many ${unitPlural(d)} in all?`
    : `How many ${unitPlural(d)} make ${wholes} whole ${t.many}?`
  return {
    questionText: stem,
    correctAnswer: String(total),
    hint: `One whole ${t.one} is ${d} ${unitPlural(d)}. Add for each ${t.one}.`,
    checkWork: `${Array.from({ length: wholes }, () => d).join(' + ')} = ${total}. That is ${total} ${unitPlural(d)}.`,
  }
}

// ---------------------------------------------------------------------------
// 2.3D Examples and non-examples
// ---------------------------------------------------------------------------

function isItEasy(): ProblemParts {
  const d = pick(UNITS)
  const t = thing()
  const equal = Math.random() < 0.5
  const cut = equal ? pick(equalCuts(t.shape, d)) : unequalCut(t.shape, d)
  return {
    questionText: `Is this ${t.one} cut into ${unitPlural(d)}?`,
    ...yesNo(equal),
    figureSvg: oneShape(t.shape, cut),
    hint: `${cap(unitPlural(d))} are ${d} equal parts. Are all the parts the same size?`,
    checkWork: equal
      ? `Yes. It has ${d} parts, and they are all the same size.`
      : `No. It has ${d} parts, but they are not the same size. ${cap(unitPlural(d))} must be equal.`,
  }
}

function pickTwoEasy(): ProblemParts {
  const d = pick(UNITS)
  const shape = pick<PartsShape>(['circle', 'rect', 'square'])
  const p = letteredPanels(
    partsDrawing({ shape, cut: pick(equalCuts(shape, d)) }),
    [partsDrawing({ shape, cut: unequalCut(shape, d) })],
    `Two ${shapeWord(shape)}s, A and B, each cut into parts`,
  )
  return {
    questionText: `Which ${shapeWord(shape)} shows ${unitPlural(d)}?`,
    correctAnswer: p.letter,
    choices: p.letters,
    figureSvg: p.figureSvg,
    hint: `Both have ${d} parts. Which one has parts that are all the same size?`,
    checkWork: `${p.letter} has ${d} equal parts, so it shows ${unitPlural(d)}. The other one's parts are not equal.`,
  }
}

function whichShowsMedium(): ProblemParts {
  const d = pick(UNITS)
  const shapes = shuffle<PartsShape>(['circle', 'rect', 'square', pick<PartsShape>(['circle', 'rect', 'square'])])
  const other = pick(otherUnits(d))
  const p = letteredPanels(
    partsDrawing({ shape: shapes[0], cut: pick(equalCuts(shapes[0], d)) }),
    [
      partsDrawing({ shape: shapes[1], cut: unequalCut(shapes[1], d) }),
      partsDrawing({ shape: shapes[2], cut: unequalCut(shapes[2], d) }),
      partsDrawing({ shape: shapes[3], cut: pick(equalCuts(shapes[3], other)) }),
    ],
    'Four shapes, A to D, each cut into parts',
  )
  return {
    questionText: `Which shape shows ${unitPlural(d)}?`,
    correctAnswer: p.letter,
    choices: p.letters,
    figureSvg: p.figureSvg,
    hint: `Look for ${d} parts that are all the same size.`,
    checkWork: `Shape ${p.letter} has ${d} equal parts. That is ${unitPlural(d)}.`,
  }
}

function whichNotHard(): ProblemParts {
  const d = pick(UNITS)
  const shapes = shuffle<PartsShape>(['circle', 'rect', 'square', pick<PartsShape>(['circle', 'rect', 'square'])])
  const p = letteredPanels(
    partsDrawing({ shape: shapes[0], cut: unequalCut(shapes[0], d) }),
    shapes.slice(1).map((s) => partsDrawing({ shape: s, cut: pick(equalCuts(s, d)) })),
    'Four shapes, A to D, each cut into parts',
  )
  return {
    questionText: `Which shape is NOT cut into ${unitPlural(d)}?`,
    speak: `Which shape is not cut into ${unitPlural(d)}?`,
    correctAnswer: p.letter,
    choices: p.letters,
    figureSvg: p.figureSvg,
    hint: `All of them have ${d} parts. Check if the parts are the same size.`,
    checkWork: `Shape ${p.letter} has ${d} parts, but they are not equal. So it is not cut into ${unitPlural(d)}.`,
  }
}

function whyNotHard(): ProblemParts {
  const d = pick(UNITS)
  const t = thing()
  const name = pickNames(1)[0]
  const kind = pick(['yes', 'unequal', 'count'] as const)
  const other = pick(otherUnits(d))
  const cut = kind === 'yes' ? pick(equalCuts(t.shape, d)) : kind === 'unequal' ? unequalCut(t.shape, d) : pick(equalCuts(t.shape, other))
  const yes = 'Yes'
  const unequal = 'No, the parts are not equal'
  const count = `No, there are not ${d} parts`
  const correct = kind === 'yes' ? yes : kind === 'unequal' ? unequal : count
  return {
    questionText: `${name} says this ${t.one} is cut into ${unitPlural(d)}. Is ${name} right?`,
    correctAnswer: correct,
    choices: [yes, unequal, count],
    figureSvg: oneShape(t.shape, cut),
    hint: `${cap(unitPlural(d))} need ${d} parts, and the parts must be equal. Check both.`,
    checkWork: kind === 'yes'
      ? `There are ${d} parts, and they are all the same size. ${name} is right.`
      : kind === 'unequal'
        ? `There are ${d} parts, but they are not the same size. So they are not ${unitPlural(d)}.`
        : `There are ${other} equal parts, not ${d}. Those are ${unitPlural(other)}.`,
  }
}

export const teks23Templates: ProblemTemplate[] = [
  tpl('2.3A-name-parts-easy', '2.3A', 'What are the parts called?', 'easy', 'multiple-choice', namePartsEasy),
  tpl('2.3A-name-one-part-easy', '2.3A', 'Name the shaded part', 'easy', 'multiple-choice', nameOnePartEasy),
  tpl('2.3A-count-parts-easy', '2.3A', 'How many equal parts?', 'easy', 'integer', countPartsEasy),
  tpl('2.3A-name-shaded-medium', '2.3A', 'What part is shaded?', 'medium', 'multiple-choice', nameShadedMedium),
  tpl('2.3A-show-one-medium', '2.3A', 'Find the picture', 'medium', 'multiple-choice', showOneMedium),
  tpl('2.3A-show-many-hard', '2.3A', 'Find the picture with more parts shaded', 'hard', 'multiple-choice', showManyHard),
  tpl('2.3A-part-left-hard', '2.3A', 'What part is left?', 'hard', 'multiple-choice', partLeftHard),

  tpl('2.3B-bigger-piece-easy', '2.3B', 'Which piece is bigger?', 'easy', 'multiple-choice', biggerPieceEasy),
  tpl('2.3B-who-gets-more-easy', '2.3B', 'Who gets more?', 'easy', 'multiple-choice', whoGetsMoreEasy),
  tpl('2.3B-more-cuts-medium', '2.3B', 'Whose parts are bigger?', 'medium', 'multiple-choice', moreCutsMedium),
  tpl('2.3B-best-cut-medium', '2.3B', 'How should it be cut?', 'medium', 'multiple-choice', bestCutMedium),
  tpl('2.3B-rule-medium', '2.3B', 'More parts, smaller parts', 'medium', 'multiple-choice', ruleMedium),
  tpl('2.3B-same-count-hard', '2.3B', 'Which is more?', 'hard', 'multiple-choice', sameCountHard),
  tpl('2.3B-order-hard', '2.3B', 'Biggest to smallest', 'hard', 'multiple-choice', orderHard),

  tpl('2.3C-parts-in-whole-easy', '2.3C', 'How many make one whole?', 'easy', 'integer', partsInWholeEasy),
  tpl('2.3C-count-past-whole-easy', '2.3C', 'Count the shaded parts', 'easy', 'integer', countPastWholeEasy),
  tpl('2.3C-whole-and-more-medium', '2.3C', 'One whole and more', 'medium', 'integer', wholeAndMoreMedium),
  tpl('2.3C-name-count-medium', '2.3C', 'Name parts past one whole', 'medium', 'multiple-choice', nameCountMedium),
  tpl('2.3C-more-to-whole-hard', '2.3C', 'How many more make a whole?', 'hard', 'integer', moreToWholeHard),
  tpl('2.3C-wholes-hard', '2.3C', 'Parts in more than one whole', 'hard', 'integer', wholesHard),

  tpl('2.3D-is-it-easy', '2.3D', 'Equal parts or not?', 'easy', 'multiple-choice', isItEasy),
  tpl('2.3D-pick-two-easy', '2.3D', 'Which one is equal?', 'easy', 'multiple-choice', pickTwoEasy),
  tpl('2.3D-which-shows-medium', '2.3D', 'Which shape shows it?', 'medium', 'multiple-choice', whichShowsMedium),
  tpl('2.3D-which-not-hard', '2.3D', 'Which one is not?', 'hard', 'multiple-choice', whichNotHard),
  tpl('2.3D-why-not-hard', '2.3D', 'Is it right?', 'hard', 'multiple-choice', whyNotHard),
]
