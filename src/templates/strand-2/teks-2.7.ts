import type { ProblemTemplate } from '../types'
import { randInt } from '../../utils/math'
import { baseTenBlocks, pairCounters } from '../../utils/svg-base-ten'
import { stripDiagram } from '../../utils/svg-computation'
import { pick, shuffle } from '../../utils/place-value'
import { fmt, kid, mc, pickWrong, pronoun, tpl, type Problem } from '../../utils/number-helpers'

// 2.7 Algebraic reasoning: 2.7A–2.7C
// 2.7A Even or odd (up to 40) by making pairs
// 2.7B 10 or 100 more or less (up to 1,200)
// 2.7C Addition and subtraction stories with the unknown in any spot, within 1,000 (key skill)

const MINUS = '−'

/** "13 is 6 pairs and 1 left over" / "14 is 7 pairs with none left over". */
function pairsWork(n: number): string {
  const pairs = Math.floor(n / 2)
  return n % 2 === 0
    ? `${n} makes ${pairs} ${pairs === 1 ? 'pair' : 'pairs'} with none left over. ${n} is even.`
    : `${n} makes ${pairs} ${pairs === 1 ? 'pair' : 'pairs'} and 1 left over. ${n} is odd.`
}

const EVEN_ODD = ['even', 'odd']

// ===========================================================================
// 2.7A  Even or odd
// ===========================================================================

function a27PairsPicture(): Problem {
  const n = randInt(3, 20)
  const name = pick([kid(), 'Sprocket'])
  return {
    questionText: `${name} put the nuts in pairs. Is the number of nuts even or odd?`,
    correctAnswer: n % 2 === 0 ? 'even' : 'odd',
    choices: [...EVEN_ODD],
    figureSvg: pairCounters({ count: n, layout: 'pairs' }),
    hint: 'Look for one with no partner. If every one has a partner, the number is even.',
    checkWork: pairsWork(n),
  }
}

function a27OnesDigit(): Problem {
  const n = randInt(2, 40)
  return {
    questionText: `Is ${n} even or odd?`,
    correctAnswer: n % 2 === 0 ? 'even' : 'odd',
    choices: [...EVEN_ODD],
    hint: 'Look at the ones digit. Numbers that end in 0, 2, 4, 6, or 8 are even.',
    checkWork: `${n} ends in ${n % 10}. ${pairsWork(n)}`,
  }
}

function a27WhichEven(): Problem {
  const even = Math.random() < 0.5
  // the right answer has a tens digit that "looks" wrong (an odd tens digit for even, an even one for odd)
  const correct = even ? pick([1, 3]) * 10 + pick([0, 2, 4, 6, 8]) : 20 + pick([1, 3, 5, 7, 9])
  const pool = shuffle(Array.from({ length: 36 }, (_, i) => i + 5))
  // distractors: the other kind, starting with ones whose tens digit looks right
  const looksRight = (x: number) => (even ? Math.floor(x / 10) % 2 === 0 : Math.floor(x / 10) % 2 === 1)
  const wrongKind = pool.filter((x) => (x % 2 === 0) !== even)
  const wrong = pickWrong(correct, [...wrongKind.filter(looksRight), ...wrongKind], 3)
  const word = even ? 'even' : 'odd'
  const m = mc(`Which number is ${word}?`, String(correct), wrong.map(String))
  return {
    ...m,
    hint: 'Only the ones digit matters. Even numbers end in 0, 2, 4, 6, or 8.',
    checkWork: `${correct} ends in ${correct % 10}, so it is ${word}. ${pairsWork(correct)}`,
  }
}

function a27RowsCount(): Problem {
  const n = randInt(11, 40)
  return {
    questionText: 'Is the number of nuts even or odd?',
    correctAnswer: n % 2 === 0 ? 'even' : 'odd',
    choices: [...EVEN_ODD],
    figureSvg: pairCounters({ count: n, layout: 'rows' }),
    hint: 'Each full row has 10, and 10 is even. Look at the last row. Can those nuts all make pairs?',
    checkWork: `There are ${n} nuts. ${pairsWork(n)}`,
  }
}

function a27OneMore(): Problem {
  const name = kid()
  const he = pronoun(name)
  const n = randInt(12, 38)
  const delta = pick([1, 1, 2])
  const gets = Math.random() < 0.6
  const after = gets ? n + delta : n - delta
  const item = pick(['bolts', 'stickers', 'marbles', 'gears', 'wheels'])
  const verb = gets ? `${he === 'he' ? 'He' : 'She'} gets ${delta} more` : `${he === 'he' ? 'He' : 'She'} gives away ${delta}`
  return {
    questionText: `${name} has ${n} ${item}. ${verb}. Is the number of ${item} even or odd now?`,
    correctAnswer: after % 2 === 0 ? 'even' : 'odd',
    choices: [...EVEN_ODD],
    hint: `First find how many ${item} ${name} has now. Then make pairs.`,
    checkWork: `${n} ${gets ? '+' : MINUS} ${delta} = ${after}. ${pairsWork(after)}`,
  }
}

function a27PairsPlusOne(): Problem {
  const name = kid()
  const pairs = randInt(5, 19)
  const extra = Math.random() < 0.55 ? 1 : 0
  const n = pairs * 2 + extra
  const item = pick([
    { many: 'socks', pairWord: 'pairs of socks', one: 'sock' },
    { many: 'robot eyes', pairWord: 'pairs of robot eyes', one: 'robot eye' },
    { many: 'shoes', pairWord: 'pairs of shoes', one: 'shoe' },
    { many: 'gloves', pairWord: 'pairs of gloves', one: 'glove' },
  ])
  const stem = extra
    ? `${name} has ${pairs} ${item.pairWord} and 1 more ${item.one}.`
    : `${name} has ${pairs} ${item.pairWord}. Each pair has 2 ${item.many}.`
  return {
    questionText: `${stem} Is the number of ${item.many} even or odd?`,
    correctAnswer: n % 2 === 0 ? 'even' : 'odd',
    choices: [...EVEN_ODD],
    hint: 'Pairs are even. Is there one left over with no partner?',
    checkWork: `${pairs} pairs is ${pairs * 2}.${extra ? ` ${pairs * 2} + 1 = ${n}.` : ''} ${pairsWork(n)}`,
  }
}

// ===========================================================================
// 2.7B  10 or 100 more or less
// ===========================================================================

function moreLessText(amount: 10 | 100, more: boolean, n: number): string {
  return `${amount} ${more ? 'more' : 'less'} than ${fmt(n)}`
}

function moreLessWork(amount: 10 | 100, more: boolean, n: number): string {
  const place = amount === 10 ? 'tens' : 'hundreds'
  return `${fmt(n)} ${more ? '+' : MINUS} ${amount} = ${fmt(more ? n + amount : n - amount)}. The ${place} go ${more ? 'up' : 'down'} by 1.`
}

function b27TenMoreLess(): Problem {
  const more = Math.random() < 0.5
  const h = randInt(1, 9)
  const t = more ? randInt(0, 8) : randInt(1, 9)
  const n = h * 100 + t * 10 + randInt(0, 9)
  return {
    questionText: `What is ${moreLessText(10, more, n)}?`,
    correctAnswer: fmt(more ? n + 10 : n - 10),
    hint: `${more ? 'Add' : 'Take away'} 1 ten. Only the tens digit changes.`,
    checkWork: moreLessWork(10, more, n),
  }
}

function b27HundredMoreLess(): Problem {
  const more = Math.random() < 0.5
  const h = more ? randInt(1, 8) : randInt(2, 9)
  const n = h * 100 + randInt(0, 99)
  return {
    questionText: `What is ${moreLessText(100, more, n)}?`,
    correctAnswer: fmt(more ? n + 100 : n - 100),
    hint: `${more ? 'Add' : 'Take away'} 1 hundred. Only the hundreds digit changes.`,
    checkWork: moreLessWork(100, more, n),
  }
}

function b27Blocks(): Problem {
  const name = kid()
  const h = randInt(1, 8)
  const t = randInt(0, 9)
  const o = randInt(1, 9)
  const n = h * 100 + t * 10 + o
  const options: { amount: 10 | 100; more: boolean }[] = [{ amount: 10, more: true }, { amount: 100, more: true }]
  if (t > 0 || h > 1) options.push({ amount: 10, more: false })
  if (h > 1) options.push({ amount: 100, more: false })
  const { amount, more } = pick(options)
  const piece = amount === 10 ? 'ten rod' : 'hundred flat'
  const after = more ? n + amount : n - amount
  return {
    questionText: `${name} ${more ? 'adds' : 'takes away'} 1 ${piece}. What number do the blocks show now?`,
    correctAnswer: fmt(after),
    figureSvg: baseTenBlocks({ hundreds: h, tens: t, ones: o }),
    hint: `Find the number the blocks show first. Then count ${more ? 'on' : 'back'} ${amount}.`,
    checkWork: `The blocks show ${fmt(n)}. ${moreLessWork(amount, more, n)}`,
  }
}

/** A number where adding or taking away 10 or 100 crosses a hundred (or the thousand). */
function crossing(): { n: number; amount: 10 | 100; more: boolean } {
  const kind = randInt(0, 3)
  if (kind === 0) return { n: randInt(1, 10) * 100 + 90 + randInt(0, 9), amount: 10, more: true } // 395 -> 405
  if (kind === 1) return { n: randInt(1, 11) * 100 + randInt(0, 9), amount: 10, more: false } // 602 -> 592
  if (kind === 2) return { n: 900 + randInt(0, 99), amount: 100, more: true } // 950 -> 1,050
  return { n: 1000 + randInt(0, 99), amount: 100, more: false } // 1,040 -> 940
}

function b27Crossing(): Problem {
  const { n, amount, more } = crossing()
  const v = Math.min(n, 1200 - (more ? amount : 0))
  return {
    questionText: `What is ${moreLessText(amount, more, v)}?`,
    correctAnswer: fmt(more ? v + amount : v - amount),
    hint: amount === 10
      ? `Watch out: 10 tens make a hundred. The hundreds digit may change too.`
      : `Watch out: 10 hundreds make a thousand.`,
    checkWork: `${fmt(v)} ${more ? '+' : MINUS} ${amount} = ${fmt(more ? v + amount : v - amount)}.`,
  }
}

function b27Story(): Problem {
  const name = kid()
  const he = pronoun(name) === 'he' ? 'He' : 'She'
  const kind = pick([
    { item: 'bolts', more: 'gets a box of 100 more', less: 'uses 100 of them', amount: 100 as const },
    { item: 'stickers', more: 'gets 10 more', less: 'gives 10 away', amount: 10 as const },
    { item: 'beads', more: 'gets a bag of 10 more', less: 'loses 10', amount: 10 as const },
    { item: 'screws', more: 'gets a box of 100 more', less: 'uses 100 of them', amount: 100 as const },
    { item: 'wires', more: 'finds 10 more', less: 'uses 10 of them', amount: 10 as const },
  ])
  const more = Math.random() < 0.55
  const n = more ? randInt(120, 1200 - kind.amount) : randInt(kind.amount + 100, 1200)
  const after = more ? n + kind.amount : n - kind.amount
  return {
    questionText: `${name} has ${fmt(n)} ${kind.item}. ${he} ${more ? kind.more : kind.less}. How many ${kind.item} does ${name} have now?`,
    correctAnswer: fmt(after),
    hint: `This is ${kind.amount} ${more ? 'more' : 'less'}. Which digit changes?`,
    checkWork: `${fmt(n)} ${more ? '+' : MINUS} ${kind.amount} = ${fmt(after)} ${kind.item}.`,
  }
}

function b27WhichMC(): Problem {
  const amount = pick([10, 100] as const)
  const more = Math.random() < 0.5
  const n = amount === 100
    ? (more ? randInt(150, 1099) : randInt(200, 1200))
    : (more ? randInt(110, 1189) : randInt(110, 1200))
  const correct = more ? n + amount : n - amount
  const other = amount === 10 ? 100 : 10
  // wrong place, wrong way, or 1 more/less
  const cands = [more ? n + other : n - other, more ? n - amount : n + amount, more ? n + 1 : n - 1, more ? n - other : n + other]
  const wrong = pickWrong(correct, cands, 3, (x) => x >= 0 && x <= 1200)
  const m = mc(`Which number is ${moreLessText(amount, more, n)}?`, fmt(correct), wrong.map(fmt))
  return {
    ...m,
    hint: `${amount} ${more ? 'more' : 'less'} changes the ${amount === 10 ? 'tens' : 'hundreds'}. Check if it crosses a hundred.`,
    checkWork: `${fmt(n)} ${more ? '+' : MINUS} ${amount} = ${fmt(correct)}.`,
  }
}

function b27StartUnknown(): Problem {
  const amount = pick([10, 100] as const)
  const more = Math.random() < 0.5
  let start: number
  if (amount === 10) {
    // usually cross a hundred, so more than one digit changes
    const H = randInt(1, 10)
    start = Math.random() < 0.6 ? H * 100 + (more ? randInt(90, 99) : randInt(0, 9)) : H * 100 + randInt(10, 89)
  } else {
    start = more ? randInt(150, 1100) : randInt(200, 1199)
  }
  const end = more ? start + amount : start - amount
  if (Math.random() < 0.5) {
    const k = someKid()
    const item = pick(['wires', 'bolts', 'stickers', 'beads'])
    return {
      questionText: `${k.name} had some ${item}. ${k.He} ${more ? `got ${amount} more` : `used ${amount}`}. Now ${k.he} has ${fmt(end)}. How many did ${k.name} have at first?`,
      correctAnswer: fmt(start),
      hint: `Work backward. ${more ? `Take ${amount} away from` : `Add ${amount} to`} ${fmt(end)}.`,
      checkWork: `${fmt(end)} ${more ? MINUS : '+'} ${amount} = ${fmt(start)}. Check: ${fmt(start)} ${more ? '+' : MINUS} ${amount} = ${fmt(end)}.`,
    }
  }
  return {
    questionText: `${fmt(end)} is ${amount} ${more ? 'more' : 'less'} than what number?`,
    correctAnswer: fmt(start),
    hint: `Go the other way: find ${amount} ${more ? 'less' : 'more'} than ${fmt(end)}.`,
    checkWork: `${fmt(end)} ${more ? MINUS : '+'} ${amount} = ${fmt(start)}. ${fmt(end)} is ${amount} ${more ? 'more' : 'less'} than ${fmt(start)}.`,
  }
}

function b27Pattern(): Problem {
  const amount = pick([10, 100] as const)
  const up = Math.random() < 0.6
  // four numbers, the last one missing; usually crosses a hundred along the way
  const step = up ? amount : -amount
  // stays under 1,000 so the list never needs commas inside numbers
  const first = amount === 10
    ? (up ? randInt(1, 8) * 100 + randInt(60, 79) : randInt(2, 9) * 100 + randInt(10, 39))
    : (up ? randInt(1, 5) * 100 + randInt(0, 99) : randInt(5, 9) * 100 + randInt(0, 99))
  const seq = [0, 1, 2, 3].map((i) => first + i * step)
  const shown = seq.slice(0, 3).map(fmt)
  return {
    questionText: `What number comes next? ${shown.join(', ')}, ___`,
    speak: `${seq.slice(0, 3).join(', ')}. What number comes next?`,
    correctAnswer: fmt(seq[3]),
    hint: `How much does each number ${up ? 'grow' : 'go down'} by? Do it one more time.`,
    checkWork: `Each number is ${amount} ${up ? 'more' : 'less'}. ${fmt(seq[2])} ${up ? '+' : MINUS} ${amount} = ${fmt(seq[3])}.`,
  }
}

// ===========================================================================
// 2.7C  Find the missing number (key skill)
// ===========================================================================

interface Kid {
  name: string
  he: string
  He: string
}

function someKid(): Kid {
  const name = kid()
  const he = pronoun(name)
  return { name, he, He: he === 'he' ? 'He' : 'She' }
}

/** Kid stories: [present, past] verbs that read "He finds 12 more." / "He found some more." */
const GAIN = [
  { item: 'bolts', now: 'finds', past: 'found', base: 'find' },
  { item: 'wires', now: 'gets', past: 'got', base: 'get' },
  { item: 'stickers', now: 'gets', past: 'got', base: 'get' },
  { item: 'gears', now: 'finds', past: 'found', base: 'find' },
  { item: 'marbles', now: 'wins', past: 'won', base: 'win' },
  { item: 'shells', now: 'finds', past: 'found', base: 'find' },
  { item: 'blocks', now: 'gets', past: 'got', base: 'get' },
] as const

const LOSE = [
  { item: 'bolts', now: 'uses', past: 'used', base: 'use' },
  { item: 'wires', now: 'uses', past: 'used', base: 'use' },
  { item: 'stickers', now: 'gives away', past: 'gave away', base: 'give away' },
  { item: 'springs', now: 'uses', past: 'used', base: 'use' },
  { item: 'marbles', now: 'loses', past: 'lost', base: 'lose' },
  { item: 'cards', now: 'gives away', past: 'gave away', base: 'give away' },
  { item: 'crackers', now: 'eats', past: 'ate', base: 'eat' },
] as const

/** Bigger-number stories for a shop, club, or school (within 1,000). */
const PLACES = [
  { place: 'The robot shop', item: 'bolts', gain: 'got', lose: 'sold', loseBase: 'sell' },
  { place: 'The robot club', item: 'screws', gain: 'got', lose: 'used', loseBase: 'use' },
  { place: 'The toy store', item: 'toy cars', gain: 'got', lose: 'sold', loseBase: 'sell' },
  { place: 'The school', item: 'pencils', gain: 'got', lose: 'gave out', loseBase: 'give out' },
  { place: 'The library', item: 'books', gain: 'got', lose: 'lent out', loseBase: 'lend out' },
  { place: 'The farm', item: 'eggs', gain: 'got', lose: 'sold', loseBase: 'sell' },
] as const

const solveHint = {
  add: 'Add the two numbers.',
  sub: 'Take the smaller number away from the bigger one.',
}

function c27ResultUnknown(): Problem {
  const k = someKid()
  if (Math.random() < 0.5) {
    const g = pick(GAIN)
    const a = randInt(12, 60)
    const b = randInt(5, Math.min(39, 99 - a))
    return {
      questionText: `${k.name} has ${a} ${g.item}. ${k.He} ${g.now} ${b} more. How many ${g.item} does ${k.name} have now?`,
      correctAnswer: String(a + b),
      hint: `${k.name} gets more, so the number grows. ${solveHint.add}`,
      checkWork: `${a} + ${b} = ${a + b} ${g.item}.`,
    }
  }
  const l = pick(LOSE)
  const a = randInt(25, 99)
  const b = randInt(5, a - 8)
  return {
    questionText: `${k.name} has ${a} ${l.item}. ${k.He} ${l.now} ${b}. How many ${l.item} are left?`,
    correctAnswer: String(a - b),
    hint: `Some go away, so the number gets smaller. ${solveHint.sub}`,
    checkWork: `${a} ${MINUS} ${b} = ${a - b} ${l.item}.`,
  }
}

function c27ChangeUnknownEasy(): Problem {
  const k = someKid()
  const g = pick(GAIN)
  // friendly numbers: a ten plus a few, or counting on to a ten
  const a = randInt(10, 60)
  let end = Math.random() < 0.5 ? Math.ceil((a + 5) / 10) * 10 + pick([0, 10, 20]) : a + randInt(5, 30)
  if (end === 2 * a) end += 10 // not a double, so the answer never repeats a number in the story
  const b = end - a
  return {
    questionText: `${k.name} has ${a} ${g.item}. ${k.He} ${g.now} some more. Now ${k.he} has ${end}. How many more did ${k.he} ${g.base}?`,
    correctAnswer: String(b),
    hint: `Count on from ${a} to ${end}.`,
    checkWork: `${end} ${MINUS} ${a} = ${b}. ${k.name} ${g.past} ${b} more. Check: ${a} + ${b} = ${end}.`,
  }
}

function c27MissingAddendEasy(): Problem {
  const total = Math.random() < 0.5 ? randInt(2, 5) * 10 : randInt(11, 50)
  let a = randInt(1, total - 1)
  if (a * 2 === total) a -= 1 // not a double
  const b = total - a
  const first = Math.random() < 0.5
  const q = first ? `${a} + ___ = ${total}` : `___ + ${b} = ${total}`
  return {
    questionText: `${q}. What number goes in the blank?`,
    speak: first ? `${a} plus what number equals ${total}?` : `What number plus ${b} equals ${total}?`,
    correctAnswer: String(first ? b : a),
    hint: `Count on from ${first ? a : b} to ${total}.`,
    checkWork: `${total} ${MINUS} ${first ? a : b} = ${first ? b : a}. ${a} + ${b} = ${total}.`,
  }
}

function c27StartUnknown(): Problem {
  const k = someKid()
  if (Math.random() < 0.5) {
    const g = pick(GAIN)
    const start = randInt(12, 60)
    let b = randInt(8, 35)
    if (b === start) b += 1 // not a double
    const end = start + b
    return {
      questionText: `${k.name} had some ${g.item}. ${k.He} ${g.past} ${b} more. Now ${k.he} has ${end}. How many did ${k.name} have at first?`,
      correctAnswer: String(start),
      hint: `Work backward. ${k.name} got ${b} more, so take ${b} away from ${end}.`,
      checkWork: `${end} ${MINUS} ${b} = ${start}. Check: ${start} + ${b} = ${end}.`,
    }
  }
  const l = pick(LOSE)
  const end = randInt(12, 60)
  const b = randInt(8, 35)
  const start = end + b
  return {
    questionText: `${k.name} had some ${l.item}. ${k.He} ${l.past} ${b}. Now ${k.he} has ${end}. How many did ${k.name} have at first?`,
    correctAnswer: String(start),
    hint: `Work backward. Put the ${b} back with the ${end}.`,
    checkWork: `${end} + ${b} = ${start}. Check: ${start} ${MINUS} ${b} = ${end}.`,
  }
}

function c27SeparateChange(): Problem {
  const k = someKid()
  const l = pick(LOSE)
  const a = randInt(40, 99)
  let end = randInt(10, a - 12)
  if (end * 2 === a) end -= 1 // not a double
  const b = a - end
  return {
    questionText: `${k.name} had ${a} ${l.item}. ${k.He} ${l.past} some. Now ${k.he} has ${end}. How many did ${k.he} ${l.base}?`,
    correctAnswer: String(b),
    hint: `Count up from ${end} to ${a}, or take ${end} away from ${a}.`,
    checkWork: `${a} ${MINUS} ${end} = ${b}. Check: ${a} ${MINUS} ${b} = ${end}.`,
  }
}

function c27EquationMedium(): Problem {
  const kind = randInt(0, 3)
  const a = randInt(15, 60)
  const b = randInt(11, 39)
  const c = a + b
  // c = a + b, written four ways with one blank
  const forms = [
    { q: `${a} + ___ = ${c}`, s: `${a} plus what number equals ${c}?`, ans: b, work: `${c} ${MINUS} ${a} = ${b}.` },
    { q: `___ + ${b} = ${c}`, s: `What number plus ${b} equals ${c}?`, ans: a, work: `${c} ${MINUS} ${b} = ${a}.` },
    { q: `${c} ${MINUS} ___ = ${a}`, s: `${c} minus what number equals ${a}?`, ans: b, work: `${c} ${MINUS} ${a} = ${b}.` },
    { q: `___ ${MINUS} ${b} = ${a}`, s: `What number minus ${b} equals ${a}?`, ans: c, work: `${a} + ${b} = ${c}.` },
  ]
  const f = forms[kind]
  return {
    questionText: `${f.q}. What number goes in the blank?`,
    speak: f.s,
    correctAnswer: String(f.ans),
    hint: kind === 3 ? 'The blank is the starting number. Add to work backward.' : 'Think: what goes with one part to make the whole?',
    checkWork: `${f.work} So ${f.q.replace('___', String(f.ans))}.`,
  }
}

function c27Strip(): Problem {
  const total = randInt(40, 99)
  const a = randInt(Math.ceil(total * 0.3), Math.floor(total * 0.7))
  const b = total - a
  const name = kid()
  const ctx = pick([
    { all: `${name} has ${total} bolts. ${a} are big.`, q: 'The rest are small. How many are small?', item: 'small bolts' },
    { all: `There are ${total} robots in the show. ${a} are red.`, q: 'The rest are blue. How many are blue?', item: 'blue robots' },
    { all: `${name} has ${total} wires. ${a} are long.`, q: 'The rest are short. How many are short?', item: 'short wires' },
    { all: `There are ${total} kids at recess. ${a} are on the swings.`, q: 'The rest are on the slide. How many are on the slide?', item: 'kids on the slide' },
  ])
  return {
    questionText: `${ctx.all} ${ctx.q}`,
    correctAnswer: String(b),
    figureSvg: stripDiagram({
      bars: [{ segments: [{ label: String(a), units: a }, { label: '?', units: b }] }],
      topTotal: String(total),
      ariaLabel: `Strip diagram: a whole of ${total} split into ${a} and an unknown part`,
    }),
    hint: 'The whole bar is the total. Take away the part you know.',
    checkWork: `${total} ${MINUS} ${a} = ${b} ${ctx.item}. Check: ${a} + ${b} = ${total}.`,
  }
}

function c27StartUnknownHard(): Problem {
  const p = pick(PLACES)
  const friendly = Math.random() < 0.6
  const r = (lo: number, hi: number) => (friendly ? randInt(Math.ceil(lo / 10), Math.floor(hi / 10)) * 10 : randInt(lo, hi))
  if (Math.random() < 0.5) {
    const b = r(120, 450)
    let end = r(b + 100, 990)
    if (end === 2 * b) end += 10 // not a double
    const start = end - b
    return {
      questionText: `${p.place} had some ${p.item}. It ${p.gain} ${b} more. Now it has ${end}. How many ${p.item} did it have at first?`,
      correctAnswer: fmt(start),
      hint: `Work backward. Take away the ${b} it got.`,
      checkWork: `${end} ${MINUS} ${b} = ${start}. Check: ${start} + ${b} = ${end}.`,
    }
  }
  const b = r(110, 450)
  const end = r(110, 990 - b)
  const start = end + b
  return {
    questionText: `${p.place} had some ${p.item}. It ${p.lose} ${b}. Now it has ${end}. How many ${p.item} did it have at first?`,
    correctAnswer: fmt(start),
    hint: `Work backward. Put back the ${b} it ${p.lose}.`,
    checkWork: `${end} + ${b} = ${start}. Check: ${start} ${MINUS} ${b} = ${end}.`,
  }
}

function c27ChangeUnknownHard(): Problem {
  const p = pick(PLACES)
  const friendly = Math.random() < 0.5
  const r = (lo: number, hi: number) => (friendly ? randInt(Math.ceil(lo / 10), Math.floor(hi / 10)) * 10 : randInt(lo, hi))
  if (Math.random() < 0.5) {
    const start = r(150, 700)
    let end = r(start + 110, 990)
    if (end === 2 * start) end += 5 // not a double
    return {
      questionText: `${p.place} had ${start} ${p.item}. It ${p.gain} some more. Now it has ${end}. How many more did it get?`,
      correctAnswer: fmt(end - start),
      hint: `Count up from ${start} to ${end}: jump by hundreds, then tens, then ones.`,
      checkWork: `${end} ${MINUS} ${start} = ${end - start}. Check: ${start} + ${end - start} = ${end}.`,
    }
  }
  const start = r(300, 995)
  let end = r(100, start - 110)
  if (end * 2 === start) end -= 5 // not a double
  return {
    questionText: `${p.place} had ${start} ${p.item}. It ${p.lose} some. Now it has ${end}. How many did it ${p.loseBase}?`,
    correctAnswer: fmt(start - end),
    hint: `Count up from ${end} to ${start}, or take ${end} away from ${start}.`,
    checkWork: `${start} ${MINUS} ${end} = ${start - end}. Check: ${start} ${MINUS} ${start - end} = ${end}.`,
  }
}

function c27EquationHard(): Problem {
  const a = randInt(110, 600)
  const b = randInt(105, 990 - a)
  const c = a + b
  const kind = randInt(0, 3)
  const forms = [
    { q: `${fmt(a)} + ___ = ${fmt(c)}`, s: `${a} plus what number equals ${c}?`, ans: b, work: `${fmt(c)} ${MINUS} ${fmt(a)} = ${fmt(b)}.` },
    { q: `___ + ${fmt(b)} = ${fmt(c)}`, s: `What number plus ${b} equals ${c}?`, ans: a, work: `${fmt(c)} ${MINUS} ${fmt(b)} = ${fmt(a)}.` },
    { q: `${fmt(c)} ${MINUS} ___ = ${fmt(a)}`, s: `${c} minus what number equals ${a}?`, ans: b, work: `${fmt(c)} ${MINUS} ${fmt(a)} = ${fmt(b)}.` },
    { q: `___ ${MINUS} ${fmt(b)} = ${fmt(a)}`, s: `What number minus ${b} equals ${a}?`, ans: c, work: `${fmt(a)} + ${fmt(b)} = ${fmt(c)}.` },
  ]
  const f = forms[kind]
  return {
    questionText: `${f.q}. What number goes in the blank?`,
    speak: f.s,
    correctAnswer: fmt(f.ans),
    hint: kind === 3 ? 'The blank is the starting number. Add to work backward.' : 'Use the other two numbers. Subtract to find a missing part.',
    checkWork: `${f.work} So ${f.q.replace('___', fmt(f.ans))}.`,
  }
}

interface Sentence {
  text: string
  /** The value that makes it true (NaN if none). */
  solve: number
}

function c27WhichSentence(): Problem {
  const k = someKid()
  const kind = randInt(0, 3)
  const B = '___'
  let story: string
  let answer: number
  let right: Sentence
  let wrong: Sentence[]
  if (kind === 0) {
    // join, change unknown: a + ? = c
    const g = pick(GAIN)
    const a = randInt(15, 50)
    const c = a + randInt(12, 40)
    answer = c - a
    story = `${k.name} has ${a} ${g.item}. ${k.He} ${g.now} some more. Now ${k.he} has ${c}.`
    right = { text: `${a} + ${B} = ${c}`, solve: c - a }
    wrong = [{ text: `${a} + ${c} = ${B}`, solve: a + c }, { text: `${B} ${MINUS} ${a} = ${c}`, solve: a + c }, { text: `${c} + ${B} = ${a}`, solve: NaN }]
  } else if (kind === 1) {
    // separate, change unknown: a − ? = c
    const l = pick(LOSE)
    const a = randInt(40, 95)
    const c = randInt(10, a - 12)
    answer = a - c
    story = `${k.name} has ${a} ${l.item}. ${k.He} ${l.now} some. Now ${k.he} has ${c}.`
    right = { text: `${a} ${MINUS} ${B} = ${c}`, solve: a - c }
    wrong = [{ text: `${a} + ${c} = ${B}`, solve: a + c }, { text: `${a} + ${B} = ${c}`, solve: NaN }, { text: `${B} ${MINUS} ${a} = ${c}`, solve: a + c }]
  } else if (kind === 2) {
    // join, start unknown: ? + b = c
    const g = pick(GAIN)
    const b = randInt(12, 40)
    const c = b + randInt(15, 50)
    answer = c - b
    story = `${k.name} had some ${g.item}. ${k.He} ${g.past} ${b} more. Now ${k.he} has ${c}.`
    right = { text: `${B} + ${b} = ${c}`, solve: c - b }
    wrong = [{ text: `${b} + ${c} = ${B}`, solve: b + c }, { text: `${B} ${MINUS} ${b} = ${c}`, solve: b + c }, { text: `${c} + ${B} = ${b}`, solve: NaN }]
  } else {
    // separate, start unknown: ? − b = c
    const l = pick(LOSE)
    const b = randInt(12, 40)
    const c = b + randInt(5, 30)
    answer = b + c
    story = `${k.name} had some ${l.item}. ${k.He} ${l.past} ${b}. Now ${k.he} has ${c}.`
    right = { text: `${B} ${MINUS} ${b} = ${c}`, solve: b + c }
    wrong = [
      { text: `${c} ${MINUS} ${b} = ${B}`, solve: c - b },
      { text: `${B} + ${b} = ${c}`, solve: c - b },
      { text: `${b} ${MINUS} ${B} = ${c}`, solve: NaN },
    ]
  }
  // a wrong sentence whose answer happens to match would be a second right answer
  const safe = wrong.filter((w) => w.solve !== answer).map((w) => w.text)
  const m = mc(`${story} Which number sentence matches the story?`, right.text, safe)
  return {
    ...m,
    speak: `${story} Which number sentence matches the story? Read each choice.`,
    hint: 'Read the story in order: the start, the change, then the end. Put the blank where the number you don’t know goes.',
    checkWork: `The story goes ${right.text}. The missing number is ${answer}.`,
  }
}

// ===========================================================================

export const teks27Templates: ProblemTemplate[] = [
  tpl('2.7A-pairs-picture-easy', '2.7A', 'Pairs in a picture', 'easy', 'multiple-choice', a27PairsPicture),
  tpl('2.7A-ones-digit-easy', '2.7A', 'Even or odd?', 'easy', 'multiple-choice', a27OnesDigit),
  tpl('2.7A-which-even-medium', '2.7A', 'Find the even (or odd) one', 'medium', 'multiple-choice', a27WhichEven),
  tpl('2.7A-rows-count-medium', '2.7A', 'Count and pair', 'medium', 'multiple-choice', a27RowsCount),
  tpl('2.7A-one-more-hard', '2.7A', 'Even or odd after a change', 'hard', 'multiple-choice', a27OneMore),
  tpl('2.7A-pairs-plus-one-hard', '2.7A', 'Pairs and one more', 'hard', 'multiple-choice', a27PairsPlusOne),

  tpl('2.7B-ten-more-less-easy', '2.7B', '10 more or 10 less', 'easy', 'integer', b27TenMoreLess),
  tpl('2.7B-hundred-more-less-easy', '2.7B', '100 more or 100 less', 'easy', 'integer', b27HundredMoreLess),
  tpl('2.7B-blocks-medium', '2.7B', 'Add or take away a block', 'medium', 'integer', b27Blocks),
  tpl('2.7B-crossing-medium', '2.7B', 'Crossing a hundred', 'medium', 'integer', b27Crossing),
  tpl('2.7B-story-medium', '2.7B', '10 or 100 in a story', 'medium', 'integer', b27Story),
  tpl('2.7B-which-mc-hard', '2.7B', 'Pick 10 or 100 more or less', 'hard', 'multiple-choice', b27WhichMC),
  tpl('2.7B-start-unknown-hard', '2.7B', 'What was the number before?', 'hard', 'integer', b27StartUnknown),
  tpl('2.7B-pattern-hard', '2.7B', 'What comes next?', 'hard', 'integer', b27Pattern),

  tpl('2.7C-result-unknown-easy', '2.7C', 'How many now?', 'easy', 'integer', c27ResultUnknown),
  tpl('2.7C-change-unknown-easy', '2.7C', 'How many more?', 'easy', 'integer', c27ChangeUnknownEasy),
  tpl('2.7C-missing-addend-easy', '2.7C', 'Fill in the blank', 'easy', 'integer', c27MissingAddendEasy),
  tpl('2.7C-start-unknown-medium', '2.7C', 'How many at first?', 'medium', 'integer', c27StartUnknown),
  tpl('2.7C-separate-change-medium', '2.7C', 'How many went away?', 'medium', 'integer', c27SeparateChange),
  tpl('2.7C-equation-medium', '2.7C', 'Blank anywhere', 'medium', 'integer', c27EquationMedium),
  tpl('2.7C-strip-medium', '2.7C', 'Strip diagram', 'medium', 'integer', c27Strip),
  tpl('2.7C-start-unknown-hard', '2.7C', 'How many at first? (big numbers)', 'hard', 'integer', c27StartUnknownHard),
  tpl('2.7C-change-unknown-hard', '2.7C', 'How many changed? (big numbers)', 'hard', 'integer', c27ChangeUnknownHard),
  tpl('2.7C-equation-hard', '2.7C', 'Blank anywhere (big numbers)', 'hard', 'integer', c27EquationHard),
  tpl('2.7C-which-sentence-hard', '2.7C', 'Which number sentence?', 'hard', 'multiple-choice', c27WhichSentence),
]
