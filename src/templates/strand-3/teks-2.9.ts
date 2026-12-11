import type { ProblemTemplate } from '../types'
import { randInt } from '../../utils/math'
import { type ProblemParts, makeTemplate, multipleChoice, panelChoice, pick, pickDistractors, sample, shuffle } from '../../utils/strand3-helpers'
import { frequencyTable } from '../../utils/svg'
import { type ClockTime, analogClock, clockPanels } from '../../utils/svg-clock'
import { type EndToEndRow, type LengthObject, type UnitKind, type UnitLayout, OBJECT_NAMES, UNIT_NAMES, distanceLine, endToEnd, rulerFigure } from '../../utils/svg-ruler'
import { type GridRect, areaGrid, tiledRect } from '../../utils/svg-area'
import {
  CUSTOMARY,
  DAY_EVENTS,
  LENGTH_ESTIMATES,
  METRIC,
  NAMES,
  eventTime,
  fmtTime,
  pickUnitPair,
  randomTime,
  rowsSum,
  speakTimes,
  timeMistakes,
  unitText,
} from '../../utils/measure-helpers'

// 2.9 Measurement (length, area, time): 2.9A–2.9G
// Grade 2 limits: inches, feet, yards, centimeters, meters (no conversions); area only by counting
// squares (rows added, never multiplied); time to the minute with a.m./p.m. (no elapsed time).

const OBJECTS: LengthObject[] = ['pencil', 'crayon', 'bolt', 'wire', 'straw', 'stick']
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
const name = () => pick(NAMES)

// ===========================================================================
// 2.9A — units laid end to end
// ===========================================================================

function make29ACount(unit: UnitKind): ProblemParts {
  const count = unit === 'clip' ? randInt(3, 8) : randInt(3, 10)
  const unitPx = unit === 'clip' ? 36 : 28
  const obj = pick(OBJECTS)
  const thing = OBJECT_NAMES[obj]
  const { many } = UNIT_NAMES[unit]
  return {
    questionText: `${name()} lines up ${many} under a ${thing}. How many ${many} long is the ${thing}?`,
    correctAnswer: String(count),
    hint: `Count the ${many} from one end of the ${thing} to the other.`,
    checkWork: `The ${many} touch end to end with no gaps. Count them: there are ${count}. The ${thing} is ${count} ${many} long.`,
    figureSvg: endToEnd({
      rows: [
        { type: 'object', object: obj, length: count * unitPx },
        { type: 'units', unit, count, unitPx },
      ],
      ariaLabel: `A ${thing} with ${many} lined up under it`,
    }),
  }
}

const LAYOUT_WHY: Record<Exclude<UnitLayout, 'end-to-end'>, string> = {
  gaps: 'has gaps between them',
  overlap: 'has them on top of each other',
  offset: 'does not start at the end',
}

function make29ARightWay(): ProblemParts {
  const unit = pick<UnitKind>(['clip', 'cube'])
  const u = unit === 'clip' ? 30 : 26
  const n = randInt(5, 8)
  const L = n * u
  const obj = pick(OBJECTS)
  const thing = OBJECT_NAMES[obj]
  const { many } = UNIT_NAMES[unit]
  const wrong = sample<Exclude<UnitLayout, 'end-to-end'>>(['gaps', 'overlap', 'offset'], 2)
  const tries = shuffle<UnitLayout>(['end-to-end', ...wrong])
  const letters = ['A', 'B', 'C']
  const rows: EndToEndRow[] = []
  tries.forEach((layout, i) => {
    const count = layout === 'gaps' ? Math.floor((L - u) / (1.4 * u)) + 1 : layout === 'overlap' ? Math.round((L - u) / (0.65 * u)) + 1 : n
    rows.push({ type: 'object', object: obj, length: L, label: letters[i] })
    rows.push({ type: 'units', unit, count, unitPx: u, layout })
  })
  const right = letters[tries.indexOf('end-to-end')]
  const whyWrong = tries
    .map((layout, i) => (layout === 'end-to-end' ? '' : `${letters[i]} ${LAYOUT_WHY[layout]}.`))
    .filter(Boolean)
    .join(' ')
  return {
    ...panelChoice(`${name()} measured a ${thing} three ways. Which way is right?`, right, 3),
    hint: `The ${many} should start at the end of the ${thing} and touch, with no gaps and no overlaps.`,
    checkWork: `${whyWrong} In ${right}, the ${many} start at the end and touch end to end. ${right} is right.`,
    figureSvg: endToEnd({ rows, breaksAfter: [1, 3], ariaLabel: `Three ways to measure a ${thing} with ${many}, labeled A, B, and C` }),
  }
}

function make29ACompare(): ProblemParts {
  const u = 22
  const a = randInt(6, 13)
  const b = randInt(3, a - 2)
  const [o1, o2] = sample(OBJECTS, 2)
  const longFirst = Math.random() < 0.5
  const rows: EndToEndRow[] = []
  const add = (obj: LengthObject, count: number) => {
    rows.push({ type: 'object', object: obj, length: count * u })
    rows.push({ type: 'units', unit: 'cube', count, unitPx: u })
  }
  if (longFirst) {
    add(o1, a)
    add(o2, b)
  } else {
    add(o2, b)
    add(o1, a)
  }
  const t1 = OBJECT_NAMES[o1]
  const t2 = OBJECT_NAMES[o2]
  return {
    questionText: `How many cubes longer is the ${t1} than the ${t2}?`,
    correctAnswer: String(a - b),
    hint: 'Count the cubes under each one. Then subtract.',
    checkWork: `The ${t1} is ${a} cubes long. The ${t2} is ${b} cubes long. ${a} − ${b} = ${a - b}. The ${t1} is ${a - b} cubes longer.`,
    figureSvg: endToEnd({ rows, breaksAfter: [1], ariaLabel: `A ${t1} and a ${t2}, each with cubes lined up under it` }),
  }
}

// ===========================================================================
// 2.9B — bigger unit, fewer units
// ===========================================================================

const PICTURED_PAIRS: { big: UnitKind; U: number; small: UnitKind; u: number }[] = [
  { big: 'stick', U: 60, small: 'cube', u: 30 },
  { big: 'stick', U: 72, small: 'cube', u: 24 },
  { big: 'stick', U: 66, small: 'clip', u: 33 },
  { big: 'clip', U: 40, small: 'cube', u: 20 },
]

function make29BPictured(): ProblemParts {
  const p = pick(PICTURED_PAIRS)
  const a = randInt(2, Math.floor(300 / p.U))
  const L = a * p.U
  const b = L / p.u
  const obj = pick(OBJECTS.filter((o) => o !== 'stick'))
  const thing = OBJECT_NAMES[obj]
  const big = UNIT_NAMES[p.big].many
  const small = UNIT_NAMES[p.small].many
  const fewer = Math.random() < 0.5
  const answer = fewer ? big : small
  return {
    questionText: `${name()} measured the same ${thing} with ${big} and with ${small}. Which took ${fewer ? 'fewer' : 'more'}?`,
    correctAnswer: answer,
    choices: shuffle([big, small]),
    hint: 'Longer units cover more, so you need fewer of them.',
    checkWork: `It took ${a} ${big} and ${b} ${small}. ${cap(big)} are longer, so it took fewer ${big} and more ${small}. The answer is ${answer}.`,
    figureSvg: endToEnd({
      rows: [
        { type: 'object', object: obj, length: L },
        { type: 'units', unit: p.big, count: a, unitPx: p.U },
        { type: 'units', unit: p.small, count: b, unitPx: p.u },
      ],
      ariaLabel: `A ${thing} measured with a row of ${big} and a row of ${small}`,
    }),
  }
}

const MEASURE_THINGS = ['robot', 'box', 'desk', 'rug', 'door', 'table', 'bookshelf']

function make29BMoreUnits(): ProblemParts {
  const { small, big, thing } = pickUnitPair()
  const [first, second] = Math.random() < 0.5 ? [small, big] : [big, small]
  const mc = multipleChoice(`${name()} measures a ${thing} in ${first} and in ${second}. Will it be more ${first} or more ${second}?`, `more ${small}`, [`more ${big}`, 'the same number'])
  return {
    ...mc,
    hint: 'Which unit is shorter? Shorter units fit more times.',
    checkWork: `${cap(small)} are shorter than ${big}. Shorter units fit more times, so it takes more ${small}.`,
  }
}

function make29BMoreOrLess(): ProblemParts {
  const { small, big, thing, bigN, smallN } = pickUnitPair()
  const toSmall = Math.random() < 0.5
  const n = toSmall ? randInt(...bigN) : randInt(...smallN)
  const [given, other] = toSmall ? [big, small] : [small, big]
  const answer = toSmall ? `more than ${n}` : `less than ${n}`
  const mc = multipleChoice(`A ${thing} is ${n} ${given} long. Now ${name()} measures it in ${other}. Will the number be more or less than ${n}?`, answer, [toSmall ? `less than ${n}` : `more than ${n}`, `exactly ${n}`])
  return {
    ...mc,
    hint: `Are ${other} longer or shorter than ${given}?`,
    checkWork: toSmall
      ? `${cap(small)} are shorter than ${big}, so it takes more of them. The number will be more than ${n}.`
      : `${cap(big)} are longer than ${small}, so it takes fewer of them. The number will be less than ${n}.`,
  }
}

function make29BWhoLongest(): ProblemParts {
  const kids = sample(NAMES, 3)
  const counts = sample([3, 4, 5, 6, 7, 8, 9, 10, 12], 3)
  const longest = Math.random() < 0.5
  const target = longest ? Math.min(...counts) : Math.max(...counts)
  const who = kids[counts.indexOf(target)]
  const thing = pick(MEASURE_THINGS)
  const word = longest ? 'longest' : 'shortest'
  const stem = `Three kids measured the same ${thing}. Each used a different unit. Who used the ${word} unit?`
  return {
    ...multipleChoice(stem, who, kids.filter((k) => k !== who)),
    speak: `Three kids measured the same ${thing}. Each used a different unit. ${kids.map((k, i) => `${k} counted ${counts[i]}.`).join(' ')} Who used the ${word} unit?`,
    hint: longest ? 'The longest unit fits the fewest times.' : 'The shortest unit fits the most times.',
    checkWork: `The ${word} unit fits the ${longest ? 'fewest' : 'most'} times. ${who} counted ${target}, the ${longest ? 'fewest' : 'most'}. So ${who} used the ${word} unit.`,
    figureSvg: frequencyTable({
      headers: ['Kid', 'Units counted'],
      rows: kids.map((k, i): [string, number] => [k, counts[i]]),
      ariaLabel: `Table: ${kids.map((k, i) => `${k} counted ${counts[i]}`).join(', ')}`,
    }),
  }
}

// ===========================================================================
// 2.9C — whole numbers as distances on a number line
// ===========================================================================

function make29CHopFromZero(): ProblemParts {
  const max = pick([10, 12])
  const n = randInt(2, max)
  return {
    questionText: 'Sprocket hops from 0 to the end of the arrow. How many units long is the hop?',
    correctAnswer: String(n),
    hint: 'Count the spaces from 0 to where the arrow ends.',
    checkWork: `The hop starts at 0 and ends at ${n}. That is ${n} units long.`,
    figureSvg: distanceLine({ min: 0, max, jumps: [{ from: 0, to: n, label: '?' }], ariaLabel: `A number line from 0 to ${max} with one hop that starts at 0` }),
  }
}

function make29CWhichPoint(): ProblemParts {
  const n = pick([1, 2, 3, 4, 6, 7, 8, 9])
  const cands = shuffle([n + 1, n - 1, n + 2, n - 2, 10 - n].filter((v) => v >= 1 && v <= 9 && v !== n && v !== 5))
  const vals = [n, ...pickDistractors(n, cands, 2)].sort((a, b) => a - b)
  const letters = ['A', 'B', 'C']
  const right = letters[vals.indexOf(n)]
  return {
    ...panelChoice(`Which point is ${n} units from 0?`, right, 3),
    hint: 'Start at 0. Count the spaces, one jump at a time.',
    checkWork: `Count ${n} spaces from 0: ${Array.from({ length: n }, (_, i) => i + 1).join(', ')}. Point ${right} is at ${n}.`,
    figureSvg: distanceLine({ min: 0, max: 10, labelEvery: 5, points: vals.map((v, i) => ({ value: v, label: letters[i] })), ariaLabel: 'A number line from 0 to 10 with points A, B, and C' }),
  }
}

function make29CJumpBetween(): ProblemParts {
  const a = randInt(1, 10)
  const b = randInt(a + 3, 20)
  const labelEvery = pick([2, 5])
  return {
    questionText: 'A robot rolls along the arrow. How many units does it roll?',
    correctAnswer: String(b - a),
    hint: 'Find where the arrow starts and ends. Count the spaces between, or subtract.',
    checkWork: `It starts at ${a} and stops at ${b}. ${b} − ${a} = ${b - a}. It rolls ${b - a} units.`,
    figureSvg: distanceLine({ min: 0, max: 20, labelEvery, jumps: [{ from: a, to: b }], ariaLabel: 'A number line from 0 to 20 with one arrow' }),
  }
}

function make29CRollFrom(): ProblemParts {
  const forward = Math.random() < 0.6
  const s = forward ? randInt(1, 12) : randInt(8, 19)
  const d = forward ? randInt(3, 20 - s) : randInt(3, s - 1)
  const e = forward ? s + d : s - d
  return {
    questionText: `A robot starts at ${s}. It rolls ${d} units ${forward ? 'forward' : 'back'}. Where does it stop?`,
    correctAnswer: String(e),
    hint: `Start at ${s}. Count ${d} spaces ${forward ? 'to the right' : 'to the left'}.`,
    checkWork: `Start at ${s}. ${forward ? `${s} + ${d} = ${e}` : `${s} − ${d} = ${e}`}. It stops at ${e}.`,
    figureSvg: distanceLine({ min: 0, max: 20, labelEvery: pick([2, 5]), points: [{ value: s, label: 'Start' }], ariaLabel: `A number line from 0 to 20 with the start marked at ${s}` }),
  }
}

function make29CTwoRolls(): ProblemParts {
  const a = randInt(0, 6)
  const b = randInt(a + 3, 13)
  const c = randInt(b + 3, 20)
  return {
    questionText: 'A robot makes two rolls. How many units does it roll in all?',
    correctAnswer: String(c - a),
    hint: 'Find how long each roll is. Then add.',
    checkWork: `First roll: ${a} to ${b} is ${b - a}. Second roll: ${b} to ${c} is ${c - b}. ${b - a} + ${c - b} = ${c - a} units.`,
    figureSvg: distanceLine({ min: 0, max: 20, labelEvery: pick([2, 5]), jumps: [{ from: a, to: b }, { from: b, to: c }], ariaLabel: 'A number line from 0 to 20 with two arrows, one after the other' }),
  }
}

function make29CPointsApart(): ProblemParts {
  const a = 5 * randInt(1, 12)
  const b = 5 * randInt(a / 5 + 3, 20)
  return {
    questionText: 'How many units apart are points A and B?',
    correctAnswer: String(b - a),
    hint: 'Find the number at A and at B. The marks between the numbers count by fives.',
    checkWork: `A is at ${a}. B is at ${b}. ${b} − ${a} = ${b - a}. They are ${b - a} units apart.`,
    figureSvg: distanceLine({ min: 0, max: 100, step: 5, labelEvery: 10, points: [{ value: a, label: 'A' }, { value: b, label: 'B' }], ariaLabel: 'A number line from 0 to 100 with points A and B' }),
  }
}

// ===========================================================================
// 2.9D — use a ruler
// ===========================================================================

const UNIT_WORDS = { in: { many: 'inches', one: 'inch' }, cm: { many: 'centimeters', one: 'centimeter' } }
const FRACS = [0.2, 0.25, 0.3, 0.7, 0.75, 0.8]

function rulerLength(unit: 'in' | 'cm'): number {
  return unit === 'in' ? randInt(6, 12) : randInt(10, 15)
}

function make29DFromZero(unit: 'in' | 'cm'): ProblemParts {
  const length = rulerLength(unit)
  const end = randInt(unit === 'in' ? 2 : 3, length)
  const obj = pick(OBJECTS)
  const thing = OBJECT_NAMES[obj]
  const { many } = UNIT_WORDS[unit]
  return {
    questionText: `How many ${many} long is the ${thing}?`,
    correctAnswer: String(end),
    hint: `The ${thing} starts at 0. Look at the number at its other end.`,
    checkWork: `It starts at 0 and ends at ${end}. The ${thing} is ${end} ${many} long.`,
    figureSvg: rulerFigure({ unit, length, start: 0, end, object: obj }),
  }
}

function make29DNearest(): ProblemParts {
  const unit = pick<'in' | 'cm'>(['in', 'cm'])
  const length = rulerLength(unit)
  const n = randInt(2, length - 1)
  const end = n + pick(FRACS)
  const ans = Math.round(end)
  const obj = pick(OBJECTS)
  const thing = OBJECT_NAMES[obj]
  const { many } = UNIT_WORDS[unit]
  return {
    questionText: `The ${thing} ends between two marks. About how many ${many} long is it?`,
    correctAnswer: String(ans),
    hint: `Which mark is the end of the ${thing} closest to?`,
    checkWork: `The end is between ${n} and ${n + 1}. It is closer to ${ans}. The ${thing} is about ${ans} ${many} long.`,
    figureSvg: rulerFigure({ unit, length, start: 0, end, object: obj }),
  }
}

function make29DNotZero(): ProblemParts {
  const unit = pick<'in' | 'cm'>(['in', 'cm'])
  const length = rulerLength(unit)
  const s = randInt(1, 3)
  const e = randInt(s + 2, length)
  const d = e - s
  const obj = pick(OBJECTS)
  const thing = OBJECT_NAMES[obj]
  const { many, one } = UNIT_WORDS[unit]
  const fmt = (v: number) => `${v} ${v === 1 ? one : many}`
  const wrong = pickDistractors(d, [e, d + 1, d - 1], 2, (v) => v > 0)
  return {
    ...multipleChoice(`The ${thing} does not start at 0. How long is it?`, fmt(d), wrong.map(fmt)),
    hint: 'Count the spaces from one end to the other. Don’t start counting at 0.',
    checkWork: `It starts at ${s} and ends at ${e}. ${e} − ${s} = ${d}. The ${thing} is ${fmt(d)} long.`,
    figureSvg: rulerFigure({ unit, length, start: s, end: e, object: obj }),
  }
}

function make29DNotZeroNearest(): ProblemParts {
  const unit = pick<'in' | 'cm'>(['in', 'cm'])
  const length = rulerLength(unit)
  const s = randInt(1, 3)
  const n = randInt(s + 2, length - 1)
  const end = n + pick(FRACS)
  const near = Math.round(end)
  const d = near - s
  const obj = pick(OBJECTS)
  const thing = OBJECT_NAMES[obj]
  const { many } = UNIT_WORDS[unit]
  return {
    questionText: `The ${thing} does not start at 0. About how many ${many} long is it?`,
    correctAnswer: String(d),
    hint: 'Find the mark closest to the end. Then count the spaces back to the start.',
    checkWork: `It starts at ${s}. The end is closest to ${near}. ${near} − ${s} = ${d}. The ${thing} is about ${d} ${many} long.`,
    figureSvg: rulerFigure({ unit, length, start: s, end, object: obj }),
  }
}

// ===========================================================================
// 2.9E — length problems and estimating
// ===========================================================================

function make29EBestUnit(): ProblemParts {
  const e = pick(LENGTH_ESTIMATES)
  const units = CUSTOMARY.includes(e.unit) ? CUSTOMARY : METRIC
  return {
    ...multipleChoice(`${e.stem} ${e.value} ___ ${e.dim}. Which unit makes sense?`, e.unit, units.filter((u) => u !== e.unit)),
    hint: 'Picture it. Is it small like your finger, or big like a door?',
    checkWork: `${e.why} The unit that makes sense is ${e.unit}.`,
  }
}

function make29EBestEstimate(): ProblemParts {
  const e = pick(LENGTH_ESTIMATES)
  return {
    ...multipleChoice(`About how ${e.dim} is ${e.thing}?`, unitText(e.value, e.unit), e.wrong.map((w) => unitText(w, e.unit))),
    hint: 'Picture it next to something you know, like your hand or a door.',
    checkWork: `${e.why} So ${e.thing} is about ${unitText(e.value, e.unit)} ${e.dim}.`,
  }
}

function make29ECutOrAdd(): ProblemParts {
  const unit = pick(['inches', 'centimeters'] as const)
  const who = name()
  if (Math.random() < 0.5) {
    const L = randInt(8, 20)
    const c = randInt(2, L - 3)
    return {
      questionText: `${who} has a wire ${L} ${unit} long. ${who} cuts off ${c} ${unit}. How long is the wire now?`,
      correctAnswer: String(L - c),
      hint: 'Cutting off makes it shorter. Subtract.',
      checkWork: `${L} − ${c} = ${L - c}. The wire is ${L - c} ${unit} long now.`,
    }
  }
  const a = randInt(4, 14)
  const b = randInt(2, 20 - a)
  return {
    questionText: `${who} has a wire ${a} ${unit} long. ${who} adds a piece ${b} ${unit} long. How long is the wire now?`,
    correctAnswer: String(a + b),
    hint: 'Adding a piece makes it longer. Add the two lengths.',
    checkWork: `${a} + ${b} = ${a + b}. The wire is ${a + b} ${unit} long now.`,
  }
}

function make29EJoinCompare(): ProblemParts {
  const unit = pick(['inches', 'centimeters'] as const)
  if (Math.random() < 0.5) {
    // join with regrouping in the ones
    const a = 10 * randInt(1, 5) + randInt(1, 9)
    const bOnes = randInt(Math.max(1, 10 - (a % 10)), 9)
    const b = 10 * randInt(1, Math.floor((99 - a - bOnes) / 10)) + bOnes
    return {
      questionText: `${name()} puts two wires end to end. One is ${a} ${unit}. The other is ${b} ${unit}. How long are they together?`,
      correctAnswer: String(a + b),
      hint: 'End to end means add the two lengths.',
      checkWork: `${a} + ${b} = ${a + b}. Together they are ${a + b} ${unit} long.`,
    }
  }
  const [long, short] = sample(['arm', 'leg', 'antenna', 'tail'], 2)
  const a = randInt(30, 95)
  const b = randInt(12, a - 10)
  return {
    questionText: `Sprocket’s ${long} is ${a} ${unit} long. Its ${short} is ${b} ${unit} long. How much longer is the ${long}?`,
    correctAnswer: String(a - b),
    hint: 'How much longer means find the difference. Subtract.',
    checkWork: `${a} − ${b} = ${a - b}. The ${long} is ${a - b} ${unit} longer.`,
  }
}

function make29ELeftOver(): ProblemParts {
  const unit = pick(['inches', 'centimeters'] as const)
  const total = randInt(50, 99)
  const arm = randInt(12, 30)
  const leg = randInt(12, total - arm - 5)
  const left = total - arm - leg
  return {
    questionText: `${name()} has ${total} ${unit} of wire. A robot arm uses ${arm} ${unit}. A leg uses ${leg} ${unit}. How much wire is left?`,
    correctAnswer: String(left),
    hint: 'Take away the arm. Then take away the leg.',
    checkWork: `${total} − ${arm} = ${total - arm}. ${total - arm} − ${leg} = ${left}. There are ${left} ${unit} left.`,
  }
}

function make29EThreeWires(): ProblemParts {
  const unit = pick(['inches', 'centimeters'] as const)
  const a = randInt(12, 39)
  const b = randInt(11, 35)
  const c = randInt(8, Math.min(40, 99 - a - b))
  const sum = a + b + c
  return {
    questionText: `${name()} joins three wires end to end. They are ${a}, ${b}, and ${c} ${unit} long. How long is the new wire?`,
    correctAnswer: String(sum),
    hint: 'Add two lengths first. Then add the third.',
    checkWork: `${a} + ${b} = ${a + b}. ${a + b} + ${c} = ${sum}. The new wire is ${sum} ${unit} long.`,
  }
}

// ===========================================================================
// 2.9F — area by counting square units (key skill)
// ===========================================================================

const AREA_THINGS = ['a box lid', 'a robot door', 'a robot’s chest plate', 'a game board', 'a tray']

function areaWork(cols: number, rows: number): string {
  return rows === 1 ? `1 row of ${cols}: ${cols}` : `${rows} rows of ${cols}: ${rowsSum(cols, rows)} = ${cols * rows}`
}

function make29FTiles(cMin: number, cMax: number, rMin: number, rMax: number): ProblemParts {
  const cols = randInt(cMin, cMax)
  const rows = randInt(rMin, rMax)
  const area = cols * rows
  return {
    questionText: `${name()} covers ${pick(AREA_THINGS)} with square tiles. What is the area in square units?`,
    correctAnswer: String(area),
    hint: 'Count every tile once. Count one row at a time.',
    checkWork: `${areaWork(cols, rows)}. The area is ${area} square units.`,
    figureSvg: tiledRect({ cols, rows, show: 'all' }),
  }
}

function make29FGrid(cMin: number, cMax: number, rMin: number, rMax: number): ProblemParts {
  const cols = randInt(cMin, cMax)
  const rows = randInt(rMin, rMax)
  const gridCols = Math.min(12, cols + randInt(2, 4))
  const gridRows = Math.min(8, rows + randInt(1, 3))
  const rect: GridRect = { col: randInt(0, gridCols - cols), row: randInt(0, gridRows - rows), cols, rows }
  const area = cols * rows
  return {
    questionText: 'Count the squares. What is the area of the shaded rectangle?',
    correctAnswer: String(area),
    hint: 'Count only the squares inside the dark outline. Count one row at a time.',
    checkWork: `${areaWork(cols, rows)}. The area is ${area} square units.`,
    figureSvg: areaGrid({ gridCols, gridRows, rects: [rect] }),
  }
}

/** Two rectangles of different area, side by side; widths fit on a 14-column grid. */
function twoRects(maxArea: number, minDiff: number): [GridRect, GridRect] {
  for (;;) {
    const c1 = randInt(1, 6)
    const r1 = randInt(1, 5)
    const c2 = randInt(1, 6)
    const r2 = randInt(1, 5)
    const a1 = c1 * r1
    const a2 = c2 * r2
    if (a1 < 3 || a2 < 3 || a1 > maxArea || a2 > maxArea || Math.abs(a1 - a2) < minDiff || c1 + c2 > 11) continue
    return [
      { col: 1, row: 1, cols: c1, rows: r1, label: 'A' },
      { col: c1 + 2, row: 1, cols: c2, rows: r2, label: 'B' },
    ]
  }
}

function twoRectGrid(a: GridRect, b: GridRect): string {
  return areaGrid({ gridCols: a.cols + b.cols + 3, gridRows: Math.max(a.rows, b.rows) + 2, rects: [a, b], ariaLabel: 'Two shaded rectangles on a grid, labeled A and B' })
}

function make29FCompare(): ProblemParts {
  const [a, b] = twoRects(16, 2)
  const areaA = a.cols * a.rows
  const areaB = b.cols * b.rows
  const bigger = Math.random() < 0.5
  const right = (bigger ? areaA > areaB : areaA < areaB) ? 'A' : 'B'
  return {
    ...panelChoice(`Which rectangle has the ${bigger ? 'bigger' : 'smaller'} area?`, right, 2),
    hint: 'Count the squares in each rectangle. Then compare.',
    checkWork: `A covers ${areaA} squares. B covers ${areaB} squares. ${right} has the ${bigger ? 'bigger' : 'smaller'} area.`,
    figureSvg: twoRectGrid(a, b),
  }
}

function make29FMatchArea(): ProblemParts {
  const c = randInt(2, 3)
  const r = randInt(2, 4)
  const area = c * r
  const variants: [number, number][] = shuffle<[number, number]>([
    [c, r + 1],
    [c + 1, r],
    [c, r - 1],
    [c - 1, r],
    [c + 1, r - 1],
    [c - 1, r + 1],
  ]).filter(([x, y]) => x >= 1 && y >= 1 && x <= 4 && y <= 5 && x * y !== area)
  const picked: [number, number][] = []
  for (const v of variants) {
    if (picked.length < 2 && !picked.some(([x, y]) => x * y === v[0] * v[1])) picked.push(v)
  }
  const shapes = shuffle<[number, number]>([[c, r], ...picked])
  const letters = ['A', 'B', 'C']
  let col = 0
  const rects: GridRect[] = shapes.map(([x, y], i) => {
    const rect = { col, row: 0, cols: x, rows: y, label: letters[i] }
    col += x + 1
    return rect
  })
  const right = letters[shapes.findIndex(([x, y]) => x === c && y === r)]
  return {
    ...panelChoice(`Which rectangle has an area of ${area} square units?`, right, 3),
    hint: 'Count the squares in each rectangle.',
    checkWork: `${rects.map((rc) => `${rc.label} has ${rc.cols * rc.rows}`).join('. ')}. ${right} has an area of ${area} square units.`,
    figureSvg: areaGrid({ gridCols: col - 1, gridRows: Math.max(...shapes.map(([, y]) => y)) + 1, rects, ariaLabel: 'Three shaded rectangles on a grid, labeled A, B, and C' }),
  }
}

function make29FPartialTiles(): ProblemParts {
  const cols = randInt(3, 6)
  const rows = randInt(3, 5)
  const area = cols * rows
  return {
    questionText: `${name()} started to tile ${pick(AREA_THINGS)}. How many tiles will cover all of it?`,
    correctAnswer: String(area),
    hint: 'The top row shows how many tiles fit in each row. The side shows how many rows. Add one row at a time.',
    checkWork: `Each row has ${cols} tiles. There are ${rows} rows. ${rowsSum(cols, rows)} = ${area}. The area is ${area} square units.`,
    figureSvg: tiledRect({ cols, rows, show: 'row-col' }),
  }
}

function make29FHowManyMore(): ProblemParts {
  const [a, b] = twoRects(30, 2)
  const areaA = a.cols * a.rows
  const areaB = b.cols * b.rows
  const [big, small] = areaA > areaB ? ['A', 'B'] : ['B', 'A']
  const hi = Math.max(areaA, areaB)
  const lo = Math.min(areaA, areaB)
  return {
    questionText: `How many more square units does rectangle ${big} cover than rectangle ${small}?`,
    correctAnswer: String(hi - lo),
    hint: 'Find the area of each rectangle. Then subtract.',
    checkWork: `${big} covers ${hi} squares. ${small} covers ${lo} squares. ${hi} − ${lo} = ${hi - lo}. ${big} covers ${hi - lo} more square units.`,
    figureSvg: twoRectGrid(a, b),
  }
}

function make29FRobot(): ProblemParts {
  const bodyCols = randInt(4, 6)
  const bodyRows = randInt(3, 4)
  const headCols = randInt(2, bodyCols - 2)
  const headRows = 2
  const gridCols = bodyCols + 2
  const gridRows = headRows + bodyRows + 2
  const headCol = 1 + Math.floor((bodyCols - headCols) / 2)
  const head: GridRect = { col: headCol, row: 1, cols: headCols, rows: headRows }
  const body: GridRect = { col: 1, row: 1 + headRows, cols: bodyCols, rows: bodyRows }
  const hA = headCols * headRows
  const bA = bodyCols * bodyRows
  return {
    questionText: 'Witt draws a robot on grid paper. It has a head and a body. What is the area of the whole robot?',
    correctAnswer: String(hA + bA),
    hint: 'Find the squares in the head. Find the squares in the body. Then add.',
    checkWork: `Head: ${rowsSum(headCols, headRows)} = ${hA}. Body: ${rowsSum(bodyCols, bodyRows)} = ${bA}. ${hA} + ${bA} = ${hA + bA} square units.`,
    figureSvg: areaGrid({ gridCols, gridRows, rects: [head, body], ariaLabel: 'A robot shape made of a small rectangle on top of a bigger rectangle, on a grid' }),
  }
}

// ===========================================================================
// 2.9G — tell time to the minute; a.m. and p.m.
// ===========================================================================

const nextHour = (h: number) => (h % 12) + 1

function readingWork(t: ClockTime): string {
  const { hour, minute } = t
  const hourPart =
    minute === 0
      ? `The short hand is on the ${hour}.`
      : `The short hand is past the ${hour}${minute >= 30 ? `, but not yet at the ${nextHour(hour)}` : ''}, so the hour is ${hour}.`
  const k = Math.floor(minute / 5)
  const r = minute % 5
  let minutePart: string
  if (minute === 0) minutePart = 'The long hand is on the 12, so it is 0 minutes.'
  else if (r === 0) minutePart = `The long hand is on the ${k}. Count by fives: ${Array.from({ length: k }, (_, i) => 5 * (i + 1)).join(', ')}.`
  else if (k === 0) minutePart = `The long hand is ${r} marks past the 12. Count by ones to ${minute}.`
  else minutePart = `The long hand is ${r} ${r === 1 ? 'mark' : 'marks'} past the ${k}. Count by fives to ${5 * k}, then by ones to ${minute}.`
  return `${hourPart} ${minutePart} It is ${fmtTime(t)}.`
}

function clockMC(t: ClockTime): ProblemParts {
  const wrong = timeMistakes(t)
    .slice(0, 3)
    .map((m) => fmtTime(m.time))
  return {
    ...multipleChoice('What time does the clock show?', fmtTime(t), wrong),
    hint: 'The short hand shows the hour. The long hand shows the minutes.',
    checkWork: readingWork(t),
    figureSvg: analogClock(t),
  }
}

function make29GReadClock(level: 'fives' | 'minute' | 'tricky'): ProblemParts {
  if (level === 'fives') return clockMC(randomTime(true))
  if (level === 'minute') return clockMC(randomTime(false))
  return clockMC(Math.random() < 0.7 ? randomTime(false, [41, 59]) : randomTime(false, [1, 9]))
}

function make29GMinutesAfter(fives: boolean): ProblemParts {
  const t = randomTime(fives, [fives ? 5 : 1, 59])
  return {
    questionText: `It is after ${t.hour} o’clock. How many minutes after ${t.hour} is it?`,
    speak: `It is after ${t.hour} o'clock. How many minutes after ${t.hour} is it?`,
    correctAnswer: String(t.minute),
    hint: fives ? 'Start at the 12. Count by fives to the long hand.' : 'Start at the 12. Count by fives, then by ones to the long hand.',
    checkWork: readingWork(t).replace(/ It is \d+:\d+\.$/, ` It is ${t.minute} minutes after ${t.hour}.`),
    figureSvg: analogClock(t),
  }
}

function make29GAmPm(): ProblemParts {
  const e = pick(DAY_EVENTS)
  const t = eventTime(e, true)
  const who = name()
  const q = `${who} ${e.does} at ${fmtTime(t)}. Is that a.m. or p.m.?`
  const am = e.ampm === 'a.m.'
  return {
    questionText: q,
    speak: speakTimes(q),
    correctAnswer: e.ampm,
    choices: ['a.m.', 'p.m.'],
    hint: 'a.m. is the morning, before noon. p.m. is after noon: the afternoon and night.',
    checkWork: `${who} ${e.does} ${e.when}, ${am ? 'before noon' : 'after noon'}. So it is ${fmtTime(t)} ${e.ampm}`,
  }
}

function make29GWhichClock(fives: boolean): ProblemParts {
  const t = fives ? randomTime(true, [5, 55]) : randomTime(false, Math.random() < 0.6 ? [31, 59] : [1, 29])
  const wrong = timeMistakes(t).slice(0, 3).map((m) => m.time)
  const times = shuffle([t, ...wrong])
  const letters = ['A', 'B', 'C', 'D']
  const right = letters[times.indexOf(t)]
  const q = `Which clock shows ${fmtTime(t)}?`
  return {
    ...panelChoice(q, right, times.length),
    speak: speakTimes(q),
    hint: 'Check the short hand for the hour first. Then count the minutes on the long hand.',
    checkWork: `On clock ${right}: ${readingWork(t)}`,
    figureSvg: clockPanels({ times, ariaLabel: `${times.length} analog clocks labeled ${letters.slice(0, times.length).join(', ')}` }),
  }
}

function make29GClockAmPm(): ProblemParts {
  const e = pick(DAY_EVENTS)
  const t = eventTime(e, false)
  const other = e.ampm === 'a.m.' ? 'p.m.' : 'a.m.'
  const mistakes = timeMistakes(t).slice(0, 2)
  const correct = `${fmtTime(t)} ${e.ampm}`
  const who = name()
  return {
    ...multipleChoice(`The clock shows when ${who} ${e.does}. What time is it?`, correct, [`${fmtTime(t)} ${other}`, ...mistakes.map((m) => `${fmtTime(m.time)} ${e.ampm}`)]),
    hint: 'Read the clock first. Then think: is it morning (a.m.) or after noon (p.m.)?',
    checkWork: `${readingWork(t)} ${who} ${e.does} ${e.when}, so it is ${e.ampm} The answer is ${correct}`,
    figureSvg: analogClock(t),
  }
}

// ===========================================================================
// Registry
// ===========================================================================

export const teks29Templates: ProblemTemplate[] = [
  // 2.9A
  makeTemplate('2.9A-count-clips-easy', '2.9A', 'Paper clips end to end', 'easy', 'integer', () => make29ACount('clip')),
  makeTemplate('2.9A-count-cubes-easy', '2.9A', 'Cubes end to end', 'easy', 'integer', () => make29ACount('cube')),
  makeTemplate('2.9A-right-way-medium', '2.9A', 'Which way is right?', 'medium', 'multiple-choice', make29ARightWay),
  makeTemplate('2.9A-compare-cubes-hard', '2.9A', 'How many cubes longer?', 'hard', 'integer', make29ACompare),
  // 2.9B
  makeTemplate('2.9B-pictured-units-easy', '2.9B', 'Long units, short units', 'easy', 'multiple-choice', make29BPictured),
  makeTemplate('2.9B-more-units-easy', '2.9B', 'Which takes more?', 'easy', 'multiple-choice', make29BMoreUnits),
  makeTemplate('2.9B-more-or-less-medium', '2.9B', 'More or less than?', 'medium', 'multiple-choice', make29BMoreOrLess),
  makeTemplate('2.9B-who-used-longest-hard', '2.9B', 'Who used the longest unit?', 'hard', 'multiple-choice', make29BWhoLongest),
  // 2.9C
  makeTemplate('2.9C-hop-from-zero-easy', '2.9C', 'Hop from 0', 'easy', 'integer', make29CHopFromZero),
  makeTemplate('2.9C-which-point-easy', '2.9C', 'How far from 0?', 'easy', 'multiple-choice', make29CWhichPoint),
  makeTemplate('2.9C-jump-between-medium', '2.9C', 'How long is the roll?', 'medium', 'integer', make29CJumpBetween),
  makeTemplate('2.9C-roll-from-medium', '2.9C', 'Where does it stop?', 'medium', 'integer', make29CRollFrom),
  makeTemplate('2.9C-two-rolls-hard', '2.9C', 'Two rolls', 'hard', 'integer', make29CTwoRolls),
  makeTemplate('2.9C-points-apart-hard', '2.9C', 'How far apart?', 'hard', 'integer', make29CPointsApart),
  // 2.9D
  makeTemplate('2.9D-ruler-inches-easy', '2.9D', 'Inch ruler', 'easy', 'integer', () => make29DFromZero('in')),
  makeTemplate('2.9D-ruler-cm-easy', '2.9D', 'Centimeter ruler', 'easy', 'integer', () => make29DFromZero('cm')),
  makeTemplate('2.9D-nearest-unit-medium', '2.9D', 'Nearest mark', 'medium', 'integer', make29DNearest),
  makeTemplate('2.9D-not-at-zero-hard', '2.9D', 'Not starting at 0', 'hard', 'multiple-choice', make29DNotZero),
  makeTemplate('2.9D-not-at-zero-nearest-hard', '2.9D', 'Not at 0, nearest mark', 'hard', 'integer', make29DNotZeroNearest),
  // 2.9E
  makeTemplate('2.9E-best-unit-easy', '2.9E', 'Which unit makes sense?', 'easy', 'multiple-choice', make29EBestUnit),
  makeTemplate('2.9E-cut-or-add-easy', '2.9E', 'Wire pieces', 'easy', 'integer', make29ECutOrAdd),
  makeTemplate('2.9E-best-estimate-medium', '2.9E', 'Best estimate', 'medium', 'multiple-choice', make29EBestEstimate),
  makeTemplate('2.9E-join-compare-medium', '2.9E', 'Join or compare lengths', 'medium', 'integer', make29EJoinCompare),
  makeTemplate('2.9E-wire-left-hard', '2.9E', 'Wire left over', 'hard', 'integer', make29ELeftOver),
  makeTemplate('2.9E-three-wires-hard', '2.9E', 'Three wires', 'hard', 'integer', make29EThreeWires),
  // 2.9F (key skill)
  makeTemplate('2.9F-count-tiles-easy', '2.9F', 'Count the tiles', 'easy', 'integer', () => make29FTiles(2, 5, 2, 3)),
  makeTemplate('2.9F-grid-rect-easy', '2.9F', 'Shaded squares', 'easy', 'integer', () => make29FGrid(2, 4, 1, 3)),
  makeTemplate('2.9F-bigger-area-easy', '2.9F', 'Which is bigger?', 'easy', 'multiple-choice', make29FCompare),
  makeTemplate('2.9F-tiles-rows-medium', '2.9F', 'Rows of tiles', 'medium', 'integer', () => make29FTiles(4, 7, 3, 5)),
  makeTemplate('2.9F-grid-rect-medium', '2.9F', 'Bigger rectangle', 'medium', 'integer', () => make29FGrid(4, 7, 3, 5)),
  makeTemplate('2.9F-match-area-medium', '2.9F', 'Find the area', 'medium', 'multiple-choice', make29FMatchArea),
  makeTemplate('2.9F-partial-tiles-hard', '2.9F', 'Finish the tiling', 'hard', 'integer', make29FPartialTiles),
  makeTemplate('2.9F-how-many-more-hard', '2.9F', 'How many more squares?', 'hard', 'integer', make29FHowManyMore),
  makeTemplate('2.9F-robot-shape-hard', '2.9F', 'Robot on grid paper', 'hard', 'integer', make29FRobot),
  // 2.9G
  makeTemplate('2.9G-read-clock-fives-easy', '2.9G', 'Read the clock', 'easy', 'multiple-choice', () => make29GReadClock('fives')),
  makeTemplate('2.9G-minutes-after-easy', '2.9G', 'Minutes after', 'easy', 'integer', () => make29GMinutesAfter(true)),
  makeTemplate('2.9G-am-or-pm-easy', '2.9G', 'a.m. or p.m.?', 'easy', 'multiple-choice', make29GAmPm),
  makeTemplate('2.9G-read-clock-minute-medium', '2.9G', 'Read to the minute', 'medium', 'multiple-choice', () => make29GReadClock('minute')),
  makeTemplate('2.9G-minutes-after-medium', '2.9G', 'Minutes after, by ones', 'medium', 'integer', () => make29GMinutesAfter(false)),
  makeTemplate('2.9G-which-clock-medium', '2.9G', 'Which clock?', 'medium', 'multiple-choice', () => make29GWhichClock(true)),
  makeTemplate('2.9G-read-clock-tricky-hard', '2.9G', 'Tricky times', 'hard', 'multiple-choice', () => make29GReadClock('tricky')),
  makeTemplate('2.9G-which-clock-hard', '2.9G', 'Which clock, to the minute?', 'hard', 'multiple-choice', () => make29GWhichClock(false)),
  makeTemplate('2.9G-clock-am-pm-hard', '2.9G', 'Clock with a.m. or p.m.', 'hard', 'multiple-choice', make29GClockAmPm),
]
