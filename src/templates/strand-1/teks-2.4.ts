import type { AnswerFormat, Difficulty, GeneratedProblem, ProblemTemplate } from '../types'
import { randInt } from '../../utils/math'
import {
  MINUS,
  addRegroups,
  cap,
  distractors,
  intProblem,
  kid,
  kids,
  mc,
  ones,
  pick,
  tenFrames,
  tens,
  verticalMath,
  type Kid,
} from '../../utils/addsub-helpers'

// 2.4 Add and subtract: 2.4A–2.4D (strand 1).
// 2.4A fast facts within 20, 2.4B two-digit add/subtract, 2.4C story problems within 1,000,
// 2.4D matching a number sentence to a story. Numbers stay within 1,000.

function tpl(teksCode: string, key: string, difficulty: Difficulty, title: string, answerFormat: AnswerFormat, gen: () => GeneratedProblem): ProblemTemplate {
  return {
    id: `${teksCode}-${key}-${difficulty}`,
    teksCode,
    strand: 1,
    title,
    difficulty,
    answerFormat,
    generate: () => ({ ...gen(), answerFormat }),
  }
}

/** Two numbers in a random order. */
function either(a: number, b: number): [number, number] {
  return Math.random() < 0.5 ? [a, b] : [b, a]
}

// ---------------------------------------------------------------------------
// 2.4A Fast facts within 20
// ---------------------------------------------------------------------------

const factAddEasy = (): GeneratedProblem => {
  const sum = randInt(5, 10)
  const big = randInt(Math.ceil(sum / 2), sum - 1)
  const [a, b] = either(big, sum - big)
  const showFrame = Math.random() < 0.5
  return intProblem(
    `What is ${a} + ${b}?`,
    sum,
    showFrame ? 'Count all the dots in the frame.' : `Start at ${Math.max(a, b)}. Count on ${Math.min(a, b)} more.`,
    `${Math.max(a, b)} and ${Math.min(a, b)} more is ${sum}. ${a} + ${b} = ${sum}.`,
    showFrame ? { figureSvg: tenFrames({ frames: [{ solid: a, hollow: b }], ariaLabel: `A ten frame with ${a} dark dots and ${b} open dots` }) } : {},
  )
}

const factSubEasy = (): GeneratedProblem => {
  const a = randInt(5, 10)
  const b = randInt(1, a - 1)
  return intProblem(
    `What is ${a} ${MINUS} ${b}?`,
    a - b,
    b <= 3 ? `Start at ${a}. Count back ${b}.` : `Think: ${b} + what makes ${a}?`,
    `${a} ${MINUS} ${b} = ${a - b}. Check: ${a - b} + ${b} = ${a}.`,
  )
}

const factDoublesEasy = (): GeneratedProblem => {
  const n = randInt(2, Math.random() < 0.6 ? 5 : 10)
  return intProblem(
    `What is ${n} + ${n}?`,
    2 * n,
    `This is a double. Think of ${n} and ${n} more.`,
    `${n} + ${n} = ${2 * n}. Doubles are fast facts!`,
  )
}

const makeTenEasy = (): GeneratedProblem => {
  const n = randInt(1, 9)
  if (Math.random() < 0.5) {
    return intProblem(
      'How many more dots make 10?',
      10 - n,
      'Count the empty boxes.',
      `There are ${n} dots. ${n} + ${10 - n} = 10.`,
      { figureSvg: tenFrames({ frames: [{ solid: n }], ariaLabel: `A ten frame with ${n} dots` }) },
    )
  }
  return intProblem(
    `${n} + ___ = 10. What number is missing?`,
    10 - n,
    `Start at ${n}. Count up to 10.`,
    `${n} + ${10 - n} = 10.`,
    { speak: `${n} plus what number makes 10?` },
  )
}

const makeTenAddMedium = (): GeneratedProblem => {
  const x = randInt(6, 9)
  const y = randInt(11 - x, 9)
  const big = Math.max(x, y)
  const small = Math.min(x, y)
  const [a, b] = either(big, small)
  const need = 10 - big
  const sum = big + small
  return intProblem(
    `What is ${a} + ${b}?`,
    sum,
    `Make a ten. ${big} needs ${need} more to make 10.`,
    `${big} + ${need} = 10. ${small} ${MINUS} ${need} = ${small - need} left. 10 + ${small - need} = ${sum}.`,
    Math.random() < 0.4 ? { figureSvg: tenFrames({ frames: [{ solid: big }, { solid: small }], ariaLabel: `Two ten frames, one with ${big} dots and one with ${small} dots` }) } : {},
  )
}

const teenSubMedium = (): GeneratedProblem => {
  const a = randInt(11, 18)
  const b = randInt(a - 9, 9)
  const diff = a - b
  const toTen = a - 10
  return intProblem(
    `What is ${a} ${MINUS} ${b}?`,
    diff,
    Math.random() < 0.5 ? `Think addition: ${b} + what makes ${a}?` : `Take away ${toTen} to get to 10 first.`,
    `${a} ${MINUS} ${toTen} = 10. Then take ${b - toTen} more: 10 ${MINUS} ${b - toTen} = ${diff}. So ${a} ${MINUS} ${b} = ${diff}.`,
  )
}

const nearDoublesMedium = (): GeneratedProblem => {
  const n = randInt(3, 9)
  const [a, b] = either(n, n + 1)
  return intProblem(
    `What is ${a} + ${b}?`,
    2 * n + 1,
    `Use a double. ${n} + ${n} is close. Then add 1 more.`,
    `${n} + ${n} = ${2 * n}. One more is ${2 * n + 1}. So ${a} + ${b} = ${2 * n + 1}.`,
  )
}

const factFamilyMedium = (): GeneratedProblem => {
  const a = randInt(3, 9)
  let b = randInt(3, 9)
  if (b === a) b = a === 9 ? 4 : a + 1
  const c = a + b
  const big = Math.max(a, b)
  const small = Math.min(a, b)
  const correct = pick([`${c} ${MINUS} ${a} = ${b}`, `${c} ${MINUS} ${b} = ${a}`, `${b} + ${a} = ${c}`])
  // True facts that use other numbers: added the total, subtracted the two parts, off by one.
  const wrong = distractors(correct, [
    `${big} ${MINUS} ${small} = ${big - small}`,
    `${c} + ${a} = ${c + a}`,
    `${c + 1} ${MINUS} ${a} = ${b + 1}`,
  ], 3)
  return mc(
    `${a} + ${b} = ${c}. Which fact is in the same family?`,
    correct,
    wrong,
    {
      hint: `A fact family uses the same three numbers: ${a}, ${b}, and ${c}.`,
      checkWork: `${a}, ${b}, and ${c} make the family. ${correct} uses just those numbers.`,
      speak: `${a} plus ${b} equals ${c}. Which fact is in the same family?`,
    },
  )
}

const missingAddendHard = (): GeneratedProblem => {
  const a = randInt(3, 9)
  const c = randInt(Math.max(11, a + 2), Math.min(18, a + 9))
  const x = c - a
  const blankFirst = Math.random() < 0.5
  return intProblem(
    blankFirst ? `___ + ${a} = ${c}. What number is missing?` : `${a} + ___ = ${c}. What number is missing?`,
    x,
    `Think: ${c} ${MINUS} ${a}. Or count up from ${a} to ${c}.`,
    `${c} ${MINUS} ${a} = ${x}, so ${blankFirst ? `${x} + ${a}` : `${a} + ${x}`} = ${c}.`,
    { speak: blankFirst ? `What number plus ${a} equals ${c}?` : `${a} plus what number equals ${c}?` },
  )
}

const missingSubHard = (): GeneratedProblem => {
  const whole = randInt(11, 18)
  const part = randInt(whole - 9, 9)
  const rest = whole - part
  if (Math.random() < 0.5) {
    return intProblem(
      `${whole} ${MINUS} ___ = ${rest}. What number is missing?`,
      part,
      `Think addition: ${rest} + what makes ${whole}?`,
      `${rest} + ${part} = ${whole}, so ${whole} ${MINUS} ${part} = ${rest}.`,
      { speak: `${whole} minus what number equals ${rest}?` },
    )
  }
  return intProblem(
    `___ ${MINUS} ${part} = ${rest}. What number is missing?`,
    whole,
    `The missing number is the biggest one. Put ${rest} and ${part} together.`,
    `${rest} + ${part} = ${whole}, so ${whole} ${MINUS} ${part} = ${rest}.`,
    { speak: `What number minus ${part} equals ${rest}?` },
  )
}

const balanceHard = (): GeneratedProblem => {
  const a = randInt(4, 9)
  const b = randInt(Math.max(3, 11 - a), Math.min(9, 16 - a))
  const s = a + b
  const cs: number[] = []
  for (let c = Math.max(2, s - 9); c <= 9; c++) if (c !== a && c !== b) cs.push(c)
  const c = pick(cs)
  const x = s - c
  return intProblem(
    `${a} + ${b} = ___ + ${c}. What number makes it true?`,
    x,
    `Both sides must be the same. First find ${a} + ${b}.`,
    `${a} + ${b} = ${s}. ${x} + ${c} = ${s} too.`,
    { speak: `${a} plus ${b} is the same as what number plus ${c}?` },
  )
}

// ---------------------------------------------------------------------------
// 2.4B Add up to four 2-digit numbers; subtract 2-digit numbers
// ---------------------------------------------------------------------------

/** "Ones: 4 + 5 = 9. Tens: 30 + 20 = 50. 50 + 9 = 59." */
function addSteps(nums: readonly number[]): string {
  const o = nums.map(ones)
  const t = nums.map((n) => tens(n) * 10)
  const os = o.reduce((s, v) => s + v, 0)
  const ts = t.reduce((s, v) => s + v, 0)
  return `Ones: ${o.join(' + ')} = ${os}. Tens: ${t.join(' + ')} = ${ts}. ${ts} + ${os} = ${ts + os}.`
}

function subSteps(a: number, b: number): string {
  const d = a - b
  if (ones(a) >= ones(b)) {
    return `Ones: ${ones(a)} ${MINUS} ${ones(b)} = ${ones(d)}. Tens: ${tens(a) * 10} ${MINUS} ${tens(b) * 10} = ${tens(a) * 10 - tens(b) * 10}. ${a} ${MINUS} ${b} = ${d}.`
  }
  return (
    `Trade 1 ten for 10 ones: ${a} is ${tens(a) - 1} tens and ${ones(a) + 10} ones. ` +
    `Ones: ${ones(a) + 10} ${MINUS} ${ones(b)} = ${ones(a) + 10 - ones(b)}. Tens: ${tens(a) - 1} ${MINUS} ${tens(b)} = ${tens(a) - 1 - tens(b)}. ${a} ${MINUS} ${b} = ${d}.`
  )
}

const addTwoEasy = (): GeneratedProblem => {
  const at = randInt(1, 7)
  const bt = randInt(1, 8 - at)
  const ao = randInt(0, 8)
  const bo = randInt(1, 9 - ao)
  const [a, b] = either(at * 10 + ao, bt * 10 + bo)
  return intProblem(`What is ${a} + ${b}?`, a + b, 'Add the ones. Then add the tens.', addSteps([a, b]))
}

const subTwoEasy = (): GeneratedProblem => {
  const at = randInt(2, 9)
  const ao = randInt(1, 9)
  const bt = randInt(1, at - 1)
  const bo = randInt(0, ao)
  const a = at * 10 + ao
  const b = bt * 10 + bo
  return intProblem(`What is ${a} ${MINUS} ${b}?`, a - b, 'Take away the ones. Then take away the tens.', subSteps(a, b))
}

/** Three 2-digit numbers whose ones and tens both stay under 10 (no regrouping). */
const addThreeEasy = (): GeneratedProblem => {
  const t1 = randInt(1, 4)
  const t2 = randInt(1, 7 - t1)
  const t3 = randInt(1, 8 - t1 - t2)
  const o1 = randInt(0, 5)
  const o2 = randInt(0, 7 - o1)
  const o3 = randInt(0, 9 - o1 - o2)
  const nums = [t1 * 10 + o1, t2 * 10 + o2, t3 * 10 + o3].sort(() => Math.random() - 0.5)
  const sum = nums[0] + nums[1] + nums[2]
  return intProblem(
    'Add. What is the sum?',
    sum,
    'Add the ones column first. Then add the tens column.',
    addSteps(nums),
    { figureSvg: verticalMath({ numbers: nums, op: '+' }), speak: `Add ${nums[0]}, ${nums[1]}, and ${nums[2]}. What is the sum?` },
  )
}

const addRegroupMedium = (): GeneratedProblem => {
  const ao = randInt(2, 9)
  const bo = randInt(Math.max(1, 10 - ao), 9)
  const a = randInt(1, 8) * 10 + ao
  const b = randInt(1, 8) * 10 + bo
  const sum = a + b
  return intProblem(
    `What is ${a} + ${b}?`,
    sum,
    `The ones make ${ao + bo}. Trade 10 ones for 1 ten.`,
    addSteps([a, b]),
  )
}

const subRegroupMedium = (): GeneratedProblem => {
  const at = randInt(3, 9)
  const ao = randInt(0, 7)
  const bo = randInt(ao + 1, 9)
  const bt = randInt(1, at - 1)
  const a = at * 10 + ao
  const b = bt * 10 + bo
  const vertical = Math.random() < 0.5
  return intProblem(
    vertical ? 'Subtract. What is the difference?' : `What is ${a} ${MINUS} ${b}?`,
    a - b,
    `You can't take ${bo} from ${ao}. Trade 1 ten for 10 ones.`,
    subSteps(a, b),
    vertical ? { figureSvg: verticalMath({ numbers: [a, b], op: '−' }), speak: `${a} minus ${b}. What is the difference?` } : {},
  )
}

const addThreeMedium = (): GeneratedProblem => {
  let nums: number[]
  do {
    nums = [randInt(11, 59), randInt(11, 49), randInt(11, 39)]
  } while (!addRegroups(nums) || nums.reduce((s, n) => s + ones(n), 0) < 10)
  nums.sort(() => Math.random() - 0.5)
  return intProblem(
    'Add. What is the sum?',
    nums[0] + nums[1] + nums[2],
    'Add the ones first. If you get 10 or more, trade 10 ones for 1 ten.',
    addSteps(nums),
    { figureSvg: verticalMath({ numbers: nums, op: '+' }), speak: `Add ${nums[0]}, ${nums[1]}, and ${nums[2]}. What is the sum?` },
  )
}

const addFourHard = (): GeneratedProblem => {
  let nums: number[]
  do {
    nums = [randInt(12, 69), randInt(12, 59), randInt(12, 49), randInt(12, 39)]
  } while (nums.reduce((s, n) => s + ones(n), 0) < 12)
  nums.sort(() => Math.random() - 0.5)
  const sum = nums.reduce((s, n) => s + n, 0)
  return intProblem(
    'Add. What is the sum?',
    sum,
    'Add the ones column. Trade each group of 10 ones for 1 ten. Then add the tens.',
    addSteps(nums),
    { figureSvg: verticalMath({ numbers: nums, op: '+' }), speak: `Add ${nums[0]}, ${nums[1]}, ${nums[2]}, and ${nums[3]}. What is the sum?` },
  )
}

const subZeroHard = (): GeneratedProblem => {
  const at = randInt(4, 9)
  const ao = pick([0, 0, randInt(1, 3)])
  const bo = randInt(Math.max(ao + 1, 4), 9)
  const bt = randInt(1, at - 1)
  const a = at * 10 + ao
  const b = bt * 10 + bo
  return intProblem(
    'Subtract. What is the difference?',
    a - b,
    ao === 0 ? 'There are no ones on top. Trade 1 ten for 10 ones first.' : `There are only ${ao} ones on top. Trade 1 ten for 10 ones first.`,
    subSteps(a, b),
    { figureSvg: verticalMath({ numbers: [a, b], op: '−' }), speak: `${a} minus ${b}. What is the difference?` },
  )
}

const fixMistakeHard = (): GeneratedProblem => {
  const at = randInt(4, 9)
  const ao = randInt(0, 6)
  const bo = randInt(ao + 2, 9)
  const bt = randInt(1, at - 2)
  const a = at * 10 + ao
  const b = bt * 10 + bo
  const d = a - b
  const sprocket = (at - bt) * 10 + (bo - ao) // took the small digit from the big one
  // Sprocket's answer is in the stem, so the choices are the other mistakes: kept the traded ten, added, one ten short.
  const wrong = distractors(String(d), [d + 10, a + b, d > 10 ? d - 10 : d + 20, d + 20].filter((v) => v !== sprocket).map(String), 3)
  return mc(
    `Sprocket says ${a} ${MINUS} ${b} = ${sprocket}. Bzzt! That's wrong. What is ${a} ${MINUS} ${b}?`,
    String(d),
    wrong,
    {
      hint: `Look at the ones. The top number has ${ao === 0 ? 'no' : ao} ones. You can't take away ${bo}, so trade 1 ten for 10 ones.`,
      checkWork: subSteps(a, b),
      speak: `Sprocket says ${a} minus ${b} equals ${sprocket}. Buzz! That's wrong. What is ${a} minus ${b}?`,
    },
  )
}

const missingPartHard = (): GeneratedProblem => {
  const part = randInt(14, 48)
  const other = randInt(15, 49)
  const whole = part + other
  if (Math.random() < 0.5) {
    return intProblem(
      `___ + ${other} = ${whole}. What number is missing?`,
      part,
      `Think: ${whole} ${MINUS} ${other}.`,
      `${whole} ${MINUS} ${other} = ${part}. Check: ${part} + ${other} = ${whole}.`,
      { speak: `What number plus ${other} equals ${whole}?` },
    )
  }
  return intProblem(
    `${whole} ${MINUS} ___ = ${other}. What number is missing?`,
    part,
    `Think addition: ${other} + what makes ${whole}?`,
    `${whole} ${MINUS} ${part} = ${other}. Check: ${other} + ${part} = ${whole}.`,
    { speak: `${whole} minus what number equals ${other}?` },
  )
}

// ---------------------------------------------------------------------------
// Stories (shared by 2.4C and 2.4D)
// ---------------------------------------------------------------------------

const ROBOT_PARTS = ['bolts', 'wires', 'gears', 'springs', 'buttons', 'bricks']
const SHOP_PARTS = ['bolts', 'nuts', 'gears', 'springs', 'screws', 'wires']

interface Story {
  /** One or two short sentences. */
  setup: string
  /** The question, last. */
  question: string
  /** One sentence, no question, for story choices in 2.4D. */
  short: string
}

/** One setting with an adding version and a taking-away version, so 2.4D choices differ only in the math. */
interface Context {
  join: (a: number, b: number) => Story
  take: (a: number, b: number) => Story
}

/** Person and classroom settings: counts under 100. */
function smallContext(k: Kid = kid()): Context {
  const t = pick(ROBOT_PARTS)
  return pick<Context>([
    {
      join: (a, b) => ({ setup: `${k.name} has ${a} ${t}. ${cap(k.he)} finds ${b} more.`, question: `How many ${t} does ${k.he} have now?`, short: `${k.name} has ${a} ${t} and finds ${b} more.` }),
      take: (a, b) => ({ setup: `${k.name} has ${a} ${t}. ${cap(k.he)} uses ${b} on a robot.`, question: `How many ${t} are left?`, short: `${k.name} has ${a} ${t} and uses ${b} on a robot.` }),
    },
    {
      join: (a, b) => ({ setup: `${k.name} has ${a} stickers. ${cap(k.he)} gets ${b} more.`, question: `How many stickers does ${k.he} have now?`, short: `${k.name} has ${a} stickers and gets ${b} more.` }),
      take: (a, b) => ({ setup: `${k.name} has ${a} stickers. ${cap(k.he)} gives ${b} to a friend.`, question: `How many stickers does ${k.he} have left?`, short: `${k.name} has ${a} stickers and gives away ${b}.` }),
    },
    {
      join: (a, b) => ({ setup: `${a} kids are at recess. ${b} more kids come out.`, question: 'How many kids are at recess now?', short: `${a} kids are at recess, and ${b} more come out.` }),
      take: (a, b) => ({ setup: `${a} kids are at recess. ${b} kids go inside.`, question: 'How many kids are still at recess?', short: `${a} kids are at recess, and ${b} go inside.` }),
    },
    {
      join: (a, b) => ({ setup: `The class has ${a} crackers. The teacher brings ${b} more.`, question: 'How many crackers are there now?', short: `The class has ${a} crackers and gets ${b} more.` }),
      take: (a, b) => ({ setup: `The class has ${a} crackers. The kids eat ${b} at snack time.`, question: 'How many crackers are left?', short: `The class has ${a} crackers and eats ${b}.` }),
    },
  ])
}

/** Shop, pet store, and library settings: fine for counts up to 1,000. */
function bigContext(): Context {
  const t = pick(SHOP_PARTS)
  return pick<Context>([
    {
      join: (a, b) => ({ setup: `The robot shop has ${a} ${t}. Sprocket brings ${b} more.`, question: `How many ${t} are in the shop now?`, short: `The shop has ${a} ${t}, and Sprocket brings ${b} more.` }),
      take: (a, b) => ({ setup: `The robot shop has ${a} ${t}. Kids take ${b} for their robots.`, question: `How many ${t} are left?`, short: `The shop has ${a} ${t}, and kids take ${b}.` }),
    },
    {
      join: (a, b) => ({ setup: `A pet store has ${a} fish. It gets ${b} more fish.`, question: 'How many fish does it have now?', short: `A pet store has ${a} fish and gets ${b} more.` }),
      take: (a, b) => ({ setup: `A pet store has ${a} fish. It sells ${b} fish.`, question: 'How many fish are left?', short: `A pet store has ${a} fish and sells ${b}.` }),
    },
    {
      join: (a, b) => ({ setup: `The school library has ${a} books. It gets ${b} new books.`, question: 'How many books does it have now?', short: `The library has ${a} books and gets ${b} new ones.` }),
      take: (a, b) => ({ setup: `The school library has ${a} books. Kids check out ${b} books.`, question: 'How many books are still on the shelves?', short: `The library has ${a} books, and kids check out ${b}.` }),
    },
    {
      join: (a, b) => ({ setup: `There are ${a} boxes in the robot shop. Kids bring ${b} more.`, question: 'How many boxes are there now?', short: `There are ${a} boxes, and kids bring ${b} more.` }),
      take: (a, b) => ({ setup: `There are ${a} boxes in the robot shop. Kids use ${b} to build robots.`, question: 'How many boxes are left?', short: `There are ${a} boxes, and kids use ${b}.` }),
    },
  ])
}

function context(small: boolean): Context {
  return small && Math.random() < 0.6 ? smallContext() : bigContext()
}

/** Compare (how many more). `a` is bigger. */
function compareStory(a: number, b: number): Story {
  const [k1, k2] = kids(2)
  const t = pick(ROBOT_PARTS)
  return pick<Story>([
    { setup: `${k1.name} has ${a} ${t}. ${k2.name} has ${b} ${t}.`, question: `How many more ${t} does ${k1.name} have?`, short: '' },
    { setup: `Robot Red has ${a} bolts. Robot Blue has ${b} bolts.`, question: 'How many more bolts does Robot Red have?', short: '' },
    { setup: `The red team has ${a} boxes. The blue team has ${b} boxes.`, question: 'How many more boxes does the red team have?', short: '' },
  ])
}

/** A 2-digit add with no regrouping, sum at most 99. */
function smallAddNoRegroup(): [number, number] {
  const at = randInt(1, 6)
  const ao = randInt(0, 8)
  const bt = randInt(1, Math.min(3, 8 - at))
  const bo = randInt(1, 9 - ao)
  return [at * 10 + ao, bt * 10 + bo]
}

/** A 2-digit subtract with no regrouping. */
function smallSubNoRegroup(): [number, number] {
  const at = randInt(3, 9)
  const ao = randInt(2, 9)
  const bt = randInt(1, at - 1)
  const bo = randInt(0, ao)
  return [at * 10 + ao, bt * 10 + bo]
}

function storyText(s: Story): string {
  return `${s.setup} ${s.question}`
}

// ---------------------------------------------------------------------------
// 2.4C Story problems within 1,000
// ---------------------------------------------------------------------------

const storyAddEasy = (): GeneratedProblem => {
  const [a, b] = smallAddNoRegroup()
  const s = context(true).join(a, b)
  return intProblem(storyText(s), a + b, 'Are you putting together or taking away? Put them together: add.', `${a} + ${b} = ${a + b}.`)
}

const storySubEasy = (): GeneratedProblem => {
  const [a, b] = smallSubNoRegroup()
  const s = context(true).take(a, b)
  return intProblem(storyText(s), a - b, 'Some go away, so subtract.', `${a} ${MINUS} ${b} = ${a - b}.`)
}

const storyAddBigMedium = (): GeneratedProblem => {
  const a = randInt(12, 58) * 10 + randInt(0, 9)
  const roundB = Math.random() < 0.4
  const maxB = Math.min(399, 999 - a)
  const b = roundB ? randInt(10, Math.floor(maxB / 10)) * 10 : randInt(101, maxB)
  const s = context(false).join(a, b)
  return intProblem(
    storyText(s),
    a + b,
    'Put them together: add. Add the ones place, then the tens, then the hundreds.',
    `${a} + ${b} = ${a + b}.`,
  )
}

const storySubBigMedium = (): GeneratedProblem => {
  // regroup in the ones at most (no trade across hundreds)
  const ah = randInt(3, 9)
  const bh = randInt(1, ah - 1)
  const at = randInt(1, 9)
  const bt = randInt(0, at)
  const ao = randInt(0, 9)
  const bo = randInt(0, 9)
  let a = ah * 100 + at * 10 + ao
  let b = bh * 100 + bt * 10 + bo
  if (ao < bo && at === bt) b -= 10 // keep the tens from needing a trade
  if (a - b < 10) a += 100
  const s = context(false).take(a, b)
  return intProblem(storyText(s), a - b, 'Some are taken away, so subtract. Start with the ones place.', `${a} ${MINUS} ${b} = ${a - b}.`)
}

const storyCompareMedium = (): GeneratedProblem => {
  const a = randInt(42, 99)
  const b = randInt(15, a - 8)
  const s = compareStory(a, b)
  return intProblem(storyText(s), a - b, 'To find how many more, subtract the smaller number from the bigger one.', `${a} ${MINUS} ${b} = ${a - b}. ${a - b} more.`)
}

const twoStepHard = (): GeneratedProblem => {
  const kind = randInt(0, 2)
  const k = kid()
  if (kind === 0) {
    const t = pick(ROBOT_PARTS)
    const b = randInt(12, 29)
    const c = randInt(11, 25)
    const a = randInt(b + c + 5, 99)
    const left = a - b - c
    return intProblem(
      `${k.name} has ${a} ${t}. ${cap(k.he)} uses ${b} on the arms and ${c} on the legs. How many ${t} are left?`,
      left,
      `Take away the ${t} for the arms. Then take away the ${t} for the legs.`,
      `${a} ${MINUS} ${b} = ${a - b}. ${a - b} ${MINUS} ${c} = ${left}.`,
    )
  }
  if (kind === 1) {
    const t = pick(SHOP_PARTS)
    const a = randInt(25, 69)
    const b = randInt(15, 30)
    const c = randInt(12, a + b - 10)
    return intProblem(
      `The shop has ${a} ${t}. Sprocket brings ${b} more. Then kids use ${c}. How many ${t} are left?`,
      a + b - c,
      `First add the ${t} Sprocket brings. Then take away the ${t} the kids use.`,
      `${a} + ${b} = ${a + b}. ${a + b} ${MINUS} ${c} = ${a + b - c}.`,
    )
  }
  const [k1, k2] = kids(2)
  const a = randInt(15, 45)
  const more = randInt(6, 25)
  const b = a + more
  return intProblem(
    `${k1.name} has ${a} bolts. ${k2.name} has ${more} more than ${k1.name}. How many bolts do they have in all?`,
    a + b,
    `First find how many ${k2.name} has. Then add both.`,
    `${k2.name}: ${a} + ${more} = ${b}. In all: ${a} + ${b} = ${a + b}.`,
  )
}

const regroupHundredsHard = (): GeneratedProblem => {
  if (Math.random() < 0.5) {
    // add with a trade into the hundreds
    let a: number
    let b: number
    do {
      a = randInt(150, 580)
      b = randInt(150, 420)
    } while (tens(a) + tens(b) + Math.floor((ones(a) + ones(b)) / 10) < 10 || a + b > 999)
    const s = context(false).join(a, b)
    return intProblem(storyText(s), a + b, 'Add each place. When the tens make 10 or more, trade 10 tens for 1 hundred.', `${a} + ${b} = ${a + b}.`)
  }
  // subtract with a trade from the hundreds (sometimes across a zero)
  const ah = randInt(4, 9)
  const zero = Math.random() < 0.5
  const at = zero ? 0 : randInt(0, 5)
  const ao = zero ? randInt(0, 9) : randInt(0, 9)
  const bh = randInt(1, ah - 2)
  const bt = randInt(at + 1, 9)
  const bo = randInt(0, 9)
  const a = ah * 100 + at * 10 + ao
  const b = bh * 100 + bt * 10 + bo
  const s = context(false).take(a, b)
  return intProblem(
    storyText(s),
    a - b,
    'Subtract each place. When the top digit is too small, trade from the next place.',
    `${a} ${MINUS} ${b} = ${a - b}.`,
  )
}

const missingStartHard = (): GeneratedProblem => {
  const k = kid()
  const t = pick(ROBOT_PARTS)
  const big = Math.random() < 0.5
  const start = big ? randInt(120, 450) : randInt(18, 60)
  const change = big ? randInt(110, 350) : randInt(12, 35)
  if (Math.random() < 0.5) {
    const now = start + change
    return intProblem(
      `${k.name} had some ${t}. ${cap(k.he)} got ${change} more. Now ${k.he} has ${now}. How many ${t} did ${k.he} have at first?`,
      start,
      `The ${now} ${t} are the ones from the start plus ${change}. Take the ${change} back out.`,
      `${now} ${MINUS} ${change} = ${start}. Check: ${start} + ${change} = ${now}.`,
    )
  }
  const now = start + change
  return intProblem(
    `${k.name} has ${start} ${t}. ${cap(k.he)} gets some more. Now ${k.he} has ${now}. How many ${t} did ${k.he} get?`,
    change,
    `Count up from ${start} to ${now}, or subtract.`,
    `${now} ${MINUS} ${start} = ${change}. Check: ${start} + ${change} = ${now}.`,
  )
}

// ---------------------------------------------------------------------------
// 2.4D Match a number sentence and a story
// ---------------------------------------------------------------------------

/** A different but close number: digits flipped (24 -> 42), or 10 / 100 more. Stays below `below` when given. */
function misread(n: number, below = Infinity): number {
  const flipped = Number(String(n).split('').reverse().join(''))
  if (flipped !== n && String(flipped).length === String(n).length && flipped < below) return flipped
  const step = n >= 100 ? 100 : 10
  return n + step < below ? n + step : n - step
}

function whichStory(big: boolean): GeneratedProblem {
  const add = Math.random() < 0.5
  let a: number
  let b: number
  if (big) {
    a = randInt(15, 59) * 10 + pick([0, 0, randInt(1, 9)])
    b = randInt(11, Math.min(39, Math.floor(a / 10) - 2)) * 10 + pick([0, randInt(1, 9)])
  } else {
    ;[a, b] = add ? smallAddNoRegroup() : smallSubNoRegroup()
  }
  const ctx = context(!big)
  const sign = add ? '+' : MINUS
  const story = add ? ctx.join : ctx.take
  const right = story(a, b).short
  const candidates = [(add ? ctx.take : ctx.join)(a, b).short, story(a, misread(b, add ? Infinity : a)).short]
  if (big) {
    const a2 = misread(a)
    candidates.push(story(add || a2 > b ? a2 : a + 100, b).short)
  }
  return mc(
    `Which story matches ${a} ${sign} ${b}?`,
    right,
    distractors(right, candidates, big ? 3 : 2),
    {
      hint: add ? `${a} + ${b} means you start with ${a} and add ${b} more.` : `${a} ${MINUS} ${b} means you start with ${a} and take ${b} away.`,
      checkWork: `${right} That is ${a} ${sign} ${b}.`,
    },
  )
}

/** Story in the stem, number sentences as choices. */
function whichSentence(big: boolean): GeneratedProblem {
  const kind = pick(big ? ['add', 'take', 'compare'] : ['add', 'take'])
  let a: number
  let b: number
  if (big) {
    a = randInt(150, 599)
    b = randInt(110, kind === 'add' ? Math.min(399, 999 - a) : a - 30)
    if (b === a) b += 10
  } else {
    do {
      ;[a, b] = kind === 'add' ? smallAddNoRegroup() : smallSubNoRegroup()
    } while (a === b)
  }
  const ctx = context(!big)
  const s = kind === 'add' ? ctx.join(a, b) : kind === 'take' ? ctx.take(a, b) : compareStory(a, b)
  const add = kind === 'add'
  const sign = add ? '+' : MINUS
  const right = `${a} ${sign} ${b} = ?`
  const cap2 = add ? Infinity : a
  const a2 = misread(a)
  const wrong = distractors(right, [
    add ? `${Math.max(a, b)} ${MINUS} ${Math.min(a, b)} = ?` : `${a} + ${b} = ?`,
    `${a} ${sign} ${misread(b, cap2)} = ?`,
    `${add || a2 > b ? a2 : a + 100} ${sign} ${b} = ?`,
  ], big ? 3 : 2)
  const ask = kind === 'compare' ? `${s.setup} Which number sentence finds how many more?` : `${s.setup} Which number sentence matches the story?`
  return mc(
    ask,
    right,
    wrong,
    {
      hint: add ? 'Things are put together. Look for a plus sign.' : kind === 'compare' ? 'To find how many more, you subtract.' : 'Some go away. Look for a minus sign.',
      checkWork: `Start with ${a}, then ${add ? `add ${b}` : kind === 'compare' ? `subtract ${b} to compare` : `take away ${b}`}: ${a} ${sign} ${b}.`,
      speak: `${ask} You don't need to solve it.`,
    },
  )
}

const unknownSentenceHard = (): GeneratedProblem => {
  const k = kid()
  const t = pick(ROBOT_PARTS)
  const start = randInt(18, 59)
  const change = randInt(12, 39)
  const now = start + change
  const startUnknown = Math.random() < 0.5
  const story = startUnknown
    ? `${k.name} had some ${t}. ${cap(k.he)} found ${change} more. Now ${k.he} has ${now}.`
    : `${k.name} has ${start} ${t}. ${cap(k.he)} gets some more. Now ${k.he} has ${now}.`
  const right = startUnknown ? `? + ${change} = ${now}` : `${start} + ? = ${now}`
  // Not "now − change = ?": that one also fits the story, so it never appears.
  const wrong = startUnknown
    ? [`${now} + ${change} = ?`, `? ${MINUS} ${change} = ${now}`, `${change} + ${now} = ?`]
    : [`${start} + ${now} = ?`, `${start} ${MINUS} ? = ${now}`, `? ${MINUS} ${start} = ${now}`]
  return mc(
    `${story} Which number sentence matches the story?`,
    right,
    wrong,
    {
      hint: startUnknown ? 'You don\'t know the start. Put the ? where the start goes.' : 'You don\'t know how many more. Put the ? where the more goes.',
      checkWork: startUnknown
        ? `Some ${t}, plus ${change}, makes ${now}: ${right}.`
        : `${start} ${t}, plus some more, makes ${now}: ${right}.`,
      speak: `${story} Which number sentence matches the story? The question mark is the number you don't know.`,
    },
  )
}

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------

export const teks24Templates: ProblemTemplate[] = [
  // 2.4A
  tpl('2.4A', 'facts-add', 'easy', 'Add within 10', 'integer', factAddEasy),
  tpl('2.4A', 'facts-sub', 'easy', 'Subtract within 10', 'integer', factSubEasy),
  tpl('2.4A', 'facts-doubles', 'easy', 'Doubles', 'integer', factDoublesEasy),
  tpl('2.4A', 'facts-make-ten', 'easy', 'Make 10', 'integer', makeTenEasy),
  tpl('2.4A', 'facts-make-ten-add', 'medium', 'Add by making 10', 'integer', makeTenAddMedium),
  tpl('2.4A', 'facts-sub-teens', 'medium', 'Subtract from teens', 'integer', teenSubMedium),
  tpl('2.4A', 'facts-near-doubles', 'medium', 'Near doubles', 'integer', nearDoublesMedium),
  tpl('2.4A', 'fact-family', 'medium', 'Fact families', 'multiple-choice', factFamilyMedium),
  tpl('2.4A', 'facts-missing-addend', 'hard', 'Missing addend', 'integer', missingAddendHard),
  tpl('2.4A', 'facts-missing-sub', 'hard', 'Missing number in subtraction', 'integer', missingSubHard),
  tpl('2.4A', 'facts-balance', 'hard', 'Make both sides equal', 'integer', balanceHard),
  // 2.4B
  tpl('2.4B', 'add-two', 'easy', 'Add 2-digit numbers', 'integer', addTwoEasy),
  tpl('2.4B', 'sub-two', 'easy', 'Subtract 2-digit numbers', 'integer', subTwoEasy),
  tpl('2.4B', 'add-three', 'easy', 'Add three numbers', 'integer', addThreeEasy),
  tpl('2.4B', 'add-regroup', 'medium', 'Add with regrouping', 'integer', addRegroupMedium),
  tpl('2.4B', 'sub-regroup', 'medium', 'Subtract with regrouping', 'integer', subRegroupMedium),
  tpl('2.4B', 'add-three-regroup', 'medium', 'Add three numbers with regrouping', 'integer', addThreeMedium),
  tpl('2.4B', 'add-four', 'hard', 'Add four numbers', 'integer', addFourHard),
  tpl('2.4B', 'sub-zero', 'hard', 'Subtract with a trade', 'integer', subZeroHard),
  tpl('2.4B', 'fix-mistake', 'hard', "Fix Sprocket's mistake", 'multiple-choice', fixMistakeHard),
  tpl('2.4B', 'missing-part', 'hard', 'Missing number', 'integer', missingPartHard),
  // 2.4C
  tpl('2.4C', 'story-add', 'easy', 'Adding stories', 'integer', storyAddEasy),
  tpl('2.4C', 'story-sub', 'easy', 'Taking-away stories', 'integer', storySubEasy),
  tpl('2.4C', 'story-add-big', 'medium', 'Adding stories to 1,000', 'integer', storyAddBigMedium),
  tpl('2.4C', 'story-sub-big', 'medium', 'Taking-away stories to 1,000', 'integer', storySubBigMedium),
  tpl('2.4C', 'story-compare', 'medium', 'How many more?', 'integer', storyCompareMedium),
  tpl('2.4C', 'two-step', 'hard', 'Two-step stories', 'integer', twoStepHard),
  tpl('2.4C', 'regroup-hundreds', 'hard', 'Big-number stories with trades', 'integer', regroupHundredsHard),
  tpl('2.4C', 'missing-start', 'hard', 'Stories with a missing number', 'integer', missingStartHard),
  // 2.4D
  tpl('2.4D', 'which-story', 'easy', 'Which story matches?', 'multiple-choice', () => whichStory(false)),
  tpl('2.4D', 'which-sentence', 'easy', 'Which number sentence matches?', 'multiple-choice', () => whichSentence(false)),
  tpl('2.4D', 'which-story-big', 'medium', 'Which story matches? (to 1,000)', 'multiple-choice', () => whichStory(true)),
  tpl('2.4D', 'which-sentence-big', 'medium', 'Which number sentence matches? (to 1,000)', 'multiple-choice', () => whichSentence(true)),
  tpl('2.4D', 'unknown-sentence', 'hard', 'Number sentences with a ?', 'multiple-choice', unknownSentenceHard),
]

