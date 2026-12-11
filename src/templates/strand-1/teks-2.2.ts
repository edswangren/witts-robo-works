import type { ProblemTemplate } from '../types'
import { randInt } from '../../utils/math'
import { numberLine } from '../../utils/svg'
import { baseTenBlocks } from '../../utils/svg-base-ten'
import { retry } from '../../utils/computation-helpers'
import { COMPARE_CHOICES, compareSymbol, pick, sample, shuffle } from '../../utils/place-value'
import {
  expanded, fmt, kid, kids, letterChoices, listAnd, mc, numberWords, partOrThing, partsText, pickWrong, placesOf,
  pronoun, tpl, valueOf, type Places, type Problem,
} from '../../utils/number-helpers'

// 2.2 Place value: 2.2A–2.2F (numbers up to 1,200)
// 2.2A Build numbers more than one way (key skill)
// 2.2B Standard, word, and expanded forms
// 2.2C Make a number greater or less than a given number
// 2.2D Compare and order with words and > < = (key skill)
// 2.2E Find where a number goes on an open number line
// 2.2F Name the number at a point on a number line

/** A 3-digit number with a nonzero hundreds digit; `zeroChance` of a 0 in the tens or ones. */
function threeDigit(zeroChance = 0.15): number {
  const h = randInt(1, 9)
  const t = Math.random() < zeroChance ? 0 : randInt(1, 9)
  const o = Math.random() < zeroChance ? 0 : randInt(1, 9)
  return h * 100 + t * 10 + o
}

/** "3 hundreds, 4 tens, and 7 ones" (with "and" before the last part). */
function partsSentence(p: Partial<Places>, keepZeros = false): string {
  return listAnd(partsText(p, keepZeros).split(', '))
}

/** "300 + 40 + 7 = 347" style work for a set of parts (any counts). */
function partsWork(p: Partial<Places>): string {
  const vals = [(p.th ?? 0) * 1000, (p.h ?? 0) * 100, (p.t ?? 0) * 10, p.o ?? 0].filter((v) => v > 0)
  return vals.length === 1 ? fmt(vals[0]) : `${vals.map(fmt).join(' + ')} = ${fmt(valueOf(p))}`
}

// ===========================================================================
// 2.2A  Build numbers (key skill)
// ===========================================================================

function a22BlocksCount(): Problem {
  const n = threeDigit(0.2)
  const { h, t, o } = placesOf(n)
  return {
    questionText: pick(['What number do the blocks show?', 'Sprocket built a number with blocks. What number is it?']),
    correctAnswer: fmt(n),
    figureSvg: baseTenBlocks({ hundreds: h, tens: t, ones: o }),
    hint: 'Count the flats by hundreds. Count the rods by tens. Then count the little cubes.',
    checkWork: `${partsSentence({ h, t, o })}: ${partsWork({ h, t, o })}.`,
  }
}

function a22PartsToNumber(): Problem {
  const n = threeDigit(0.25)
  const { h, t, o } = placesOf(n)
  return {
    questionText: `What number has ${partsSentence({ h, t, o }, true)}?`,
    correctAnswer: fmt(n),
    hint: 'Write the hundreds digit, then the tens digit, then the ones digit.',
    checkWork: `${partsWork({ h, t, o })}.${t === 0 ? ' 0 tens means a 0 in the tens place.' : ''}${o === 0 ? ' 0 ones means a 0 in the ones place.' : ''}`,
  }
}

function a22BoltBoxes(): Problem {
  const name = kid()
  const item = pick(['bolts', 'nuts', 'screws', 'beads'])
  const n = threeDigit(0.15)
  const { h, t, o } = placesOf(n)
  const bits = [`${h} ${h === 1 ? 'box' : 'boxes'} of 100 ${item}`]
  if (t) bits.push(`${t} ${t === 1 ? 'bag' : 'bags'} of 10 ${item}`)
  if (o) bits.push(`${o} loose ${o === 1 ? item.slice(0, -1) : item}`)
  return {
    questionText: `${name} has ${listAnd(bits)}. How many ${item} does ${name} have?`,
    correctAnswer: fmt(n),
    hint: 'Each box is 1 hundred. Each bag is 1 ten. Each loose one is 1 one.',
    checkWork: `${partsSentence({ h, t, o })}: ${partsWork({ h, t, o })} ${item}.`,
  }
}

/** Ways to regroup the blocks for n; each keeps the value. */
function regroupings(n: number): Places[] {
  const { h, t, o } = placesOf(n)
  const out: Places[] = []
  if (h >= 1) out.push({ th: 0, h: h - 1, t: t + 10, o })
  if (t >= 1) out.push({ th: 0, h, t: t - 1, o: o + 10 })
  return out
}

/** Regrouping slips: forgot to take one away, traded for only 1, traded a hundred for 10 ones. Never worth n. */
function regroupSlips(n: number, way: Places): Places[] {
  const { h, t, o } = placesOf(n)
  const raw: Places[] = [
    { th: 0, h: way.h + 1, t: way.t, o: way.o }, // kept the hundred too
    { th: 0, h: way.h, t: way.t + 1, o: way.o }, // kept the ten too
    { th: 0, h, t: t + 10, o: o + 10 },
    { th: 0, h: h - 1, t: t + 1, o }, // traded a hundred for just 1 ten
    { th: 0, h: h - 1, t, o: o + 10 }, // traded a hundred for 10 ones
    { th: 0, h, t: t - 1, o: o + 1 }, // traded a ten for just 1 one
    { th: 0, h: h - 1, t: t + 10, o: o + 10 },
  ]
  return raw.filter((p) => p.h >= 0 && p.t >= 0 && p.o >= 0 && valueOf(p) !== n && p.h + p.t + p.o > 0)
}

function a22AnotherWay(): Problem {
  const h = randInt(1, 8)
  const t = randInt(1, 8)
  const o = randInt(0, 9)
  const n = h * 100 + t * 10 + o
  const way = pick(regroupings(n))
  const m = mc('The blocks show a number. Which is another way to make it?', partsText(way), shuffle(regroupSlips(n, way)).map((p) => partsText(p)))
  const brokeHundred = way.h === h - 1
  return {
    ...m,
    figureSvg: baseTenBlocks({ hundreds: h, tens: t, ones: o }),
    hint: '1 hundred is the same as 10 tens. 1 ten is the same as 10 ones.',
    checkWork: `The blocks show ${fmt(n)}. Trade 1 ${brokeHundred ? 'hundred for 10 tens' : 'ten for 10 ones'}: ${partsText(way)}. ${partsWork(way)}.`,
  }
}

function a22RegroupedBlocks(): Problem {
  const bigTens = Math.random() < 0.6
  const h = randInt(1, 7)
  const t = bigTens ? randInt(10, 16) : randInt(1, 8)
  const o = bigTens ? randInt(0, 9) : randInt(10, 16)
  const n = h * 100 + t * 10 + o
  const trade = bigTens
    ? `${t} tens is 1 hundred and ${t - 10} ${t - 10 === 1 ? 'ten' : 'tens'}.`
    : `${o} ones is 1 ten and ${o - 10} ${o - 10 === 1 ? 'one' : 'ones'}.`
  return {
    questionText: 'What number do the blocks show?',
    correctAnswer: fmt(n),
    figureSvg: baseTenBlocks({ hundreds: h, tens: t, ones: o }),
    hint: bigTens ? 'There are lots of rods. 10 rods make 1 hundred.' : 'There are lots of little cubes. 10 cubes make 1 ten.',
    checkWork: `${trade} ${partsWork({ h, t, o })}.`,
  }
}

function a22ThousandParts(): Problem {
  const n = randInt(1001, 1199)
  const { th, h, t, o } = placesOf(n)
  if (Math.random() < 0.5) {
    return {
      questionText: 'What number do the blocks show?',
      correctAnswer: fmt(n),
      figureSvg: baseTenBlocks({ thousands: th, hundreds: h, tens: t, ones: o }),
      hint: 'The big cube is 1 thousand. Then count the hundreds, tens, and ones.',
      checkWork: `${partsSentence({ th, h, t, o })}: ${partsWork({ th, h, t, o })}.`,
    }
  }
  return {
    questionText: `What number has ${partsSentence({ th, h, t, o }, true)}?`,
    correctAnswer: fmt(n),
    hint: 'A number with thousands has 4 digits. Write one digit for each place.',
    checkWork: `${partsWork({ th, h, t, o })}.${[h, t, o].includes(0) ? ' A place with 0 still gets a 0 digit.' : ''}`,
  }
}

function a22BagsNeeded(): Problem {
  const name = kid()
  const item = pick(['bolts', 'nuts', 'screws', 'beads'])
  const h = randInt(2, 9)
  const t = randInt(0, 9)
  const o = randInt(1, 9)
  const n = h * 100 + t * 10 + o
  const he = pronoun(name)
  if (Math.random() < 0.6) {
    // one fewer box, so the tens make up a whole hundred
    const boxes = h - 1
    return {
      questionText: `${name} needs ${fmt(n)} ${item}. ${he === 'he' ? 'He' : 'She'} has ${boxes} ${boxes === 1 ? 'box' : 'boxes'} of 100 and ${o} loose ${o === 1 ? item.slice(0, -1) : item}. How many bags of 10 does ${name} still need?`,
      correctAnswer: String(t + 10),
      hint: `${boxes} ${boxes === 1 ? 'box makes' : 'boxes make'} ${boxes * 100}. How many tens are left to get to ${fmt(n)}?`,
      checkWork: `${fmt(n)} − ${boxes * 100} − ${o} = ${(t + 10) * 10}. ${(t + 10) * 10} is ${t + 10} tens, so ${name} needs ${t + 10} bags.`,
    }
  }
  // extra loose ones, so one fewer bag
  const tt = randInt(2, 9)
  const nn = h * 100 + tt * 10 + o
  return {
    questionText: `${name} needs ${fmt(nn)} ${item}. ${he === 'he' ? 'He' : 'She'} has ${h} boxes of 100 and ${o + 10} loose ${item}. How many bags of 10 does ${name} still need?`,
    correctAnswer: String(tt - 1),
    hint: `${o + 10} loose ${item} is 1 ten and ${o} ones. Count the tens you already have.`,
    checkWork: `${fmt(nn)} − ${h * 100} − ${o + 10} = ${(tt - 1) * 10}. That is ${tt - 1} ${tt - 1 === 1 ? 'ten' : 'tens'}, so ${name} needs ${tt - 1} ${tt - 1 === 1 ? 'bag' : 'bags'}.`,
  }
}

function a22WhichWay(): Problem {
  const h = randInt(2, 9)
  const t = randInt(1, 9)
  const o = randInt(0, 9)
  const n = h * 100 + t * 10 + o
  const ways = regroupings(n)
  ways.push({ th: 0, h: h - 1, t: t + 9, o: o + 10 }) // both trades
  const way = pick(ways)
  const m = mc(`Which is another way to make ${fmt(n)}?`, partsText(way), shuffle(regroupSlips(n, way)).map((p) => partsText(p)))
  return {
    ...m,
    hint: 'Find the value of each choice. 10 tens make 1 hundred. 10 ones make 1 ten.',
    checkWork: `${partsText(way)}: ${partsWork(way)}.`,
  }
}

function a22ElevenHundreds(): Problem {
  const h = randInt(10, 11)
  const t = h === 11 ? randInt(0, 9) : randInt(1, 9)
  const o = randInt(0, 9)
  const n = h * 100 + t * 10 + o
  return {
    questionText: 'What number do the blocks show?',
    correctAnswer: fmt(n),
    figureSvg: baseTenBlocks({ hundreds: h, tens: t, ones: o }),
    hint: 'Count the flats. 10 hundreds make 1 thousand.',
    checkWork: `${h} hundreds is ${fmt(h * 100)}. ${fmt(h * 100)}${t ? ` + ${t * 10}` : ''}${o ? ` + ${o}` : ''} = ${fmt(n)}.`,
  }
}

// ===========================================================================
// 2.2B  Number forms
// ===========================================================================

function b22ExpandedToStandard(): Problem {
  const n = threeDigit(0.25)
  return {
    questionText: `What number is ${expanded(n)}?`,
    correctAnswer: fmt(n),
    hint: 'Each part gives one digit. A place with no part gets a 0.',
    checkWork: `${expanded(n)} = ${fmt(n)}.`,
  }
}

function b22WordsToStandard(): Problem {
  const n = threeDigit(0.25)
  return {
    questionText: `Write ${numberWords(n)} with digits.`,
    correctAnswer: fmt(n),
    hint: 'Write the hundreds digit first. Then the tens. Then the ones.',
    checkWork: expanded(n) === fmt(n) ? `${numberWords(n)} = ${fmt(n)}.` : `${numberWords(n)} = ${expanded(n)} = ${fmt(n)}.`,
  }
}

function digitsToNumber(ds: number[]): number {
  return Number(ds.join(''))
}

function b22ExpandedMC(): Problem {
  const n = Math.random() < 0.25 ? randInt(1001, 1199) : threeDigit(0.3)
  const ds = String(n).split('').map(Number)
  const nonzero = ds.map((d, i) => ({ d, p: ds.length - 1 - i })).filter((x) => x.d > 0)
  const join = (vals: number[]) => vals.map(fmt).join(' + ')
  const wrong: string[] = []
  // dropped the 0, so the digits slide over (608 -> 60 + 8)
  if (nonzero.length < ds.length) wrong.push(join(nonzero.map((x, i) => x.d * 10 ** (nonzero.length - 1 - i))))
  // just the digits
  wrong.push(nonzero.map((x) => x.d).join(' + '))
  // one digit one place off
  for (const x of shuffle(nonzero)) {
    for (const dp of [1, -1]) {
      const q = x.p + dp
      if (q < 0 || q >= ds.length || nonzero.some((y) => y.p === q)) continue
      wrong.push(join(nonzero.map((y) => (y === x ? x.d * 10 ** q : y.d * 10 ** y.p)).sort((a, b) => b - a)))
    }
  }
  // the leading digit written one place too low (347 -> 30 + 40 + 7)
  if (nonzero.length > 1) wrong.push(join(nonzero.map((y, i) => (i === 0 ? y.d * 10 ** (y.p - 1) : y.d * 10 ** y.p))))
  // tens and ones digits swapped
  const sw = [...ds]
  ;[sw[ds.length - 1], sw[ds.length - 2]] = [sw[ds.length - 2], sw[ds.length - 1]]
  if (digitsToNumber(sw) !== n) wrong.push(expanded(digitsToNumber(sw)))
  const m = mc(`Which is ${fmt(n)} in expanded form?`, expanded(n), wrong)
  return {
    ...m,
    hint: 'Find the value of each digit. A 0 does not get a part.',
    checkWork: `${fmt(n)} = ${expanded(n)}.`,
  }
}

function b22WordFormMC(): Problem {
  const h = randInt(1, 9)
  const t = randInt(2, 9)
  const o = Math.random() < 0.4 ? 0 : randInt(1, 9)
  const n = h * 100 + t * 10 + o
  const cands = [
    h * 100 + t, // the 0 slid over: 470 -> 407
    h * 100 + 10 + t, // forty vs fourteen
    h * 100 + o * 10 + t, // tens and ones swapped
    t * 10 + o, // left out the hundreds
    t * 100 + h * 10 + o, // hundreds and tens swapped
  ]
  const wrong = pickWrong(n, cands, 3, (x) => x >= 10 && x <= 999)
  const m = mc(`Which words name ${fmt(n)}?`, numberWords(n), wrong.map(numberWords))
  return {
    ...m,
    hint: 'Say the hundreds first. Then say the tens and ones together.',
    checkWork: `${fmt(n)} is ${expanded(n)}: ${numberWords(n)}.`,
  }
}

function b22BigForms(): Problem {
  const n = randInt(1001, 1199)
  if (Math.random() < 0.5) {
    return {
      questionText: `Write ${numberWords(n)} with digits.`,
      correctAnswer: fmt(n),
      hint: 'A thousand number has 4 digits. Put a 0 in any place that is not named.',
      checkWork: `${numberWords(n)} = ${expanded(n)} = ${fmt(n)}.`,
    }
  }
  return {
    questionText: `What number is ${expanded(n)}?`,
    correctAnswer: fmt(n),
    hint: 'Start with the thousand. Then the hundreds, tens, and ones. Use a 0 for an empty place.',
    checkWork: `${expanded(n)} = ${fmt(n)}.`,
  }
}

function b22MissingPart(): Problem {
  const n = Math.random() < 0.3 ? randInt(1001, 1199) : threeDigit(0)
  const { th, h, t, o } = placesOf(n)
  const parts = [th * 1000, h * 100, t * 10, o].filter((v) => v > 0)
  const miss = randInt(0, parts.length - 1)
  const answer = parts[miss]
  const shown = parts.map((v, i) => (i === miss ? '___' : fmt(v)))
  // sometimes the parts come out of order
  const order = Math.random() < 0.3 ? shuffle(shown) : shown
  const spoken = order.map((s) => (s === '___' ? 'what number' : s.replace(/,/g, ''))).join(' plus ')
  return {
    questionText: `${order.join(' + ')} = ${fmt(n)}. What number goes in the blank?`,
    correctAnswer: fmt(answer),
    speak: `${spoken} equals ${n}?`,
    hint: `Look at each digit of ${fmt(n)}. Which place is missing?`,
    checkWork: `${fmt(n)} = ${expanded(n)}, so the missing part is ${fmt(answer)}.`,
  }
}

// ===========================================================================
// 2.2C  Greater or less than a number
// ===========================================================================

/** n with the digit in place p (0 = ones) moved by delta, or undefined if that is not a digit. */
function nudge(n: number, p: number, delta: number): number | undefined {
  const d = Math.floor(n / 10 ** p) % 10
  const nd = d + delta
  if (nd < 0 || nd > 9) return undefined
  const v = n + delta * 10 ** p
  if (p === Math.floor(Math.log10(n)) && nd === 0) return undefined
  return v
}

function greaterLessParts(n: number, greater: boolean): { correct: number; wrong: number[] } {
  const ds = String(n).split('').map(Number)
  const len = ds.length
  const dir = greater ? 1 : -1
  const ok = (x: number) => (greater ? x > n : x < n)
  const ups = [0, 1, 2].flatMap((p) => [1, 2, 3].map((k) => nudge(n, p, dir * k))).filter((x): x is number => x !== undefined && ok(x))
  const correct = pick(ups)
  // same digits in another order, one digit moved the wrong way, or the number itself
  const perms = [[0, 2, 1], [1, 0, 2], [2, 1, 0], [1, 2, 0], [2, 0, 1]].map((ix) => (len === 3 ? digitsToNumber(ix.map((i) => ds[i])) : NaN))
  const back = [0, 1, 2].flatMap((p) => [1, 2].map((k) => nudge(n, p, -dir * k))).filter((x): x is number => x !== undefined)
  const wrong = pickWrong(correct, [n, ...shuffle([...perms, ...back])], 3, (x) => Number.isInteger(x) && !ok(x) && x >= 100 && x <= 1200)
  return { correct, wrong }
}

function c22GreaterLess(): Problem {
  const n = randInt(2, 8) * 100 + randInt(1, 8) * 10 + randInt(1, 8)
  const greater = Math.random() < 0.5
  const { correct, wrong } = greaterLessParts(n, greater)
  const word = greater ? 'greater' : 'less'
  const m = mc(`Which number is ${word} than ${fmt(n)}?`, fmt(correct), wrong.map(fmt))
  return {
    ...m,
    hint: 'Compare the hundreds first. If they are the same, compare the tens. Then the ones.',
    checkWork: `${fmt(correct)} ${greater ? '>' : '<'} ${fmt(n)}. The others are ${greater ? 'less than or equal to' : 'greater than or equal to'} ${fmt(n)}.`,
  }
}

function c22StoryMore(): Problem {
  const [a, b] = kids(2)
  const item = partOrThing()
  const n = randInt(2, 8) * 100 + randInt(1, 8) * 10 + randInt(1, 8)
  const greater = Math.random() < 0.5
  const { correct, wrong } = greaterLessParts(n, greater)
  const m = mc(
    `${a} has ${fmt(n)} ${item}. ${b} has ${greater ? 'more' : 'fewer'} ${item} than ${a}. How many could ${b} have?`,
    fmt(correct), wrong.map(fmt),
  )
  return {
    ...m,
    hint: `${greater ? 'More' : 'Fewer'} means the number is ${greater ? 'greater' : 'less'} than ${fmt(n)}. Compare place by place.`,
    checkWork: `${fmt(correct)} ${greater ? '>' : '<'} ${fmt(n)}, so ${b} could have ${fmt(correct)} ${item}.`,
  }
}

function c22NearHundred(): Problem {
  // a number right at a hundred or the thousand, with look-alike choices on the wrong side
  const H = pick([2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
  const n = H * 100 + (Math.random() < 0.5 ? 0 : randInt(1, 9))
  const greater = Math.random() < 0.5
  const ok = (x: number) => (greater ? x > n : x < n)
  const correct = greater ? n + pick([1, 5, 10, 20, 100 - (n % 100)]) : n - pick([1, 2, 10, 11])
  const cands = greater
    ? [n, n - 1, n - 10, n - 100, n - 9, (H - 1) * 100 + 99, (H - 1) * 100 + 90]
    : [n, n + 1, n + 10, n + 100, n + 9, H * 100 + 10]
  const wrong = pickWrong(correct, shuffle(cands), 3, (x) => !ok(x) && x >= 100 && x <= 1200)
  const word = greater ? 'greater' : 'less'
  const m = mc(`Which number is ${word} than ${fmt(n)}?`, fmt(correct), wrong.map(fmt))
  return {
    ...m,
    hint: 'Compare the biggest place first. A number with more digits is greater.',
    checkWork: `${fmt(correct)} ${greater ? '>' : '<'} ${fmt(n)}. Each other choice is ${greater ? 'less than or equal to' : 'greater than or equal to'} ${fmt(n)}.`,
  }
}

function c22Between(): Problem {
  const mid = randInt(2, 11) * 100
  const lo = mid - pick([10, 20, 30])
  const hi = mid + pick([10, 20, 30])
  const correct = randInt(lo + 1, hi - 1)
  const cands = shuffle([lo, hi, lo - randInt(1, 9), hi + randInt(1, 9), lo - 100 + randInt(1, 9), hi + 100 - randInt(1, 9)])
  const wrong = pickWrong(correct, cands, 3, (x) => (x <= lo || x >= hi) && x >= 100 && x <= 1200)
  const m = mc(`Which number is greater than ${fmt(lo)} and less than ${fmt(hi)}?`, fmt(correct), wrong.map(fmt))
  return {
    ...m,
    hint: `The number must be bigger than ${fmt(lo)}. It must also be smaller than ${fmt(hi)}. Check both.`,
    checkWork: `${fmt(lo)} < ${fmt(correct)} < ${fmt(hi)}.`,
  }
}

// ===========================================================================
// 2.2D  Compare and order (key skill)
// ===========================================================================

function placeWord(p: number): string {
  return ['ones', 'tens', 'hundreds', 'thousands'][p]
}

function compareWork(a: number, b: number): string {
  const sym = compareSymbol(a, b)
  const A = fmt(a)
  const B = fmt(b)
  if (sym === '=') return `They are the same number, so ${A} = ${B}.`
  const da = String(a)
  const db = String(b)
  if (da.length !== db.length) return `${fmt(Math.max(a, b))} has more digits, so it is greater. ${A} ${sym} ${B}.`
  const i = [...da].findIndex((d, j) => d !== db[j])
  const p = da.length - 1 - i
  return `Look at the ${placeWord(p)}: ${da[i]} ${Number(da[i]) > Number(db[i]) ? '>' : '<'} ${db[i]}. So ${A} ${sym} ${B}.`
}

/** A partner for n that differs in one digit, a swapped pair, or (sometimes) is equal; stays in 100..1,200. */
function lookAlike(n: number, allowEqual: boolean): number {
  if (allowEqual && Math.random() < 0.1) return n
  return retry(() => {
    const ds = String(n).split('').map(Number)
    let v: number
    if (Math.random() < 0.45) {
      // swap two neighbor digits that differ (a moved 0 looks almost the same)
      const spots = ds.slice(0, -1).map((_, i) => i).filter((i) => ds[i] !== ds[i + 1] && !(i === 0 && ds[1] === 0))
      if (!spots.length) return undefined
      const i = pick(spots)
      const c = [...ds]
      ;[c[i], c[i + 1]] = [c[i + 1], c[i]]
      v = digitsToNumber(c)
    } else {
      // change one digit (never the thousands)
      const p = randInt(0, Math.min(2, ds.length - 1))
      const idx = ds.length - 1 - p
      const c = [...ds]
      c[idx] = randInt(idx === 0 ? 1 : 0, 9)
      v = digitsToNumber(c)
    }
    return v !== n && v >= 100 && v <= 1200 ? v : undefined
  })
}

function d22CompareSymbol(): Problem {
  let a = threeDigit(0.15)
  let b = lookAlike(a, true)
  if (Math.random() < 0.5) [a, b] = [b, a]
  return {
    questionText: `Compare: ${fmt(a)} ___ ${fmt(b)}`,
    speak: `Compare ${a} and ${b}. Which sign goes in the blank?`,
    correctAnswer: compareSymbol(a, b),
    choices: [...COMPARE_CHOICES],
    hint: 'Start with the hundreds. The open side of > or < faces the bigger number.',
    checkWork: compareWork(a, b),
  }
}

function d22WhoHasMore(): Problem {
  const [x, y] = kids(2)
  const item = partOrThing()
  const a = threeDigit(0.1)
  const b = lookAlike(a, false)
  const more = Math.random() < 0.6
  const winner = (more ? a > b : a < b) ? x : y
  return {
    questionText: `${x} has ${fmt(a)} ${item}. ${y} has ${fmt(b)} ${item}. Who has ${more ? 'more' : 'fewer'} ${item}?`,
    correctAnswer: winner,
    choices: [x, y],
    hint: 'Compare the hundreds first. If they match, compare the tens, then the ones.',
    checkWork: `${compareWork(a, b)} ${winner} has ${more ? 'more' : 'fewer'}.`,
  }
}

function d22GreatestLeast(): Problem {
  let nums: number[]
  if (Math.random() < 0.5) {
    // the same three digits in different orders
    const [x, y, z] = sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 3)
    const perms = [[x, y, z], [x, z, y], [y, x, z], [y, z, x], [z, x, y], [z, y, x]].map(digitsToNumber)
    nums = sample(perms, 4)
  } else {
    // same hundreds digit, so the tens decide
    const h = randInt(1, 9)
    const set = new Set<number>()
    while (set.size < 4) set.add(h * 100 + randInt(0, 99))
    nums = [...set]
  }
  const greatest = Math.random() < 0.5
  const target = greatest ? Math.max(...nums) : Math.min(...nums)
  const word = greatest ? 'greatest' : 'least'
  const m = mc(`Which number is the ${word}?`, fmt(target), nums.filter((n) => n !== target).map(fmt))
  return {
    ...m,
    hint: 'Compare the hundreds digits first. If they are the same, compare the tens.',
    checkWork: `${[...nums].sort((p, q) => p - q).map(fmt).join(' < ')}. The ${word} is ${fmt(target)}.`,
  }
}

const COMPARE_WORDS = { '>': 'greater than', '<': 'less than', '=': 'equal to' } as const

function d22CompareWords(): Problem {
  let a = Math.random() < 0.35 ? randInt(1000, 1200) : threeDigit(0.35)
  let b = lookAlike(a, true)
  if (Math.random() < 0.5) [a, b] = [b, a]
  const sym = compareSymbol(a, b)
  return {
    questionText: `${fmt(a)} is ___ ${fmt(b)}.`,
    speak: `${a} is blank ${b}. Which words go in the blank?`,
    correctAnswer: COMPARE_WORDS[sym],
    choices: ['greater than', 'less than', 'equal to'],
    hint: 'Count the digits first. Then compare place by place from the left.',
    checkWork: `${compareWork(a, b)} ${fmt(a)} is ${COMPARE_WORDS[sym]} ${fmt(b)}.`,
  }
}

function d22Order(): Problem {
  const base = threeDigit(0.1)
  const set = new Set<number>([base])
  let guard = 0
  while (set.size < 3 && guard++ < 50) {
    const v = lookAlike(base, false)
    if (v >= 100 && v <= 999) set.add(v)
  }
  while (set.size < 3) set.add(base + set.size * 100 > 999 ? base - set.size * 11 : base + set.size * 100)
  const asc = [...set].sort((x, y) => x - y)
  const ascending = Math.random() < 0.6
  const target = ascending ? asc : [...asc].reverse()
  let shown: number[]
  do shown = shuffle(asc)
  while (shown.every((v, i) => v === target[i]))
  const swap = (arr: number[], i: number) => {
    const c = [...arr]
    ;[c[i], c[i + 1]] = [c[i + 1], c[i]]
    return c
  }
  const list = (arr: number[]) => arr.map(fmt).join(', ')
  const dir = ascending ? 'least to greatest' : 'greatest to least'
  const m = mc(`Put ${listAnd(shown.map(fmt))} in order from ${dir}.`, list(target), [swap(target, 0), swap(target, 1), [...target].reverse()].map(list))
  return {
    ...m,
    hint: 'Find the smallest number first. Compare hundreds, then tens, then ones.',
    checkWork: `${asc.map(fmt).join(' < ')}. From ${dir}: ${list(target)}.`,
  }
}

function d22CompareForms(): Problem {
  const n = Math.random() < 0.35 ? randInt(1001, 1199) : threeDigit(0.4)
  const other = lookAlike(n, true)
  const useWords = Math.random() < 0.4
  const form = useWords ? numberWords(n) : expanded(n)
  const formFirst = Math.random() < 0.5
  const [a, b] = formFirst ? [n, other] : [other, n]
  const left = formFirst ? form : fmt(other)
  const right = formFirst ? fmt(other) : form
  const say = (s: string) => s.replace(/,/g, '').replace(/\+/g, 'plus')
  return {
    questionText: `Compare: ${left} ___ ${right}`,
    speak: `Compare ${say(left)} and ${say(right)}. Which sign goes in the blank?`,
    correctAnswer: compareSymbol(a, b),
    choices: [...COMPARE_CHOICES],
    hint: `Write ${useWords ? 'the words' : 'the parts'} as one number first. Then compare place by place.`,
    checkWork: `${form} = ${fmt(n)}. ${compareWork(a, b)}`,
  }
}

function d22TrueStatement(): Problem {
  // numbers near 1,000 or with a 0 that moves
  const base = Math.random() < 0.5 ? randInt(1000, 1100) : threeDigit(0.4)
  const pool = new Set<number>([base])
  let guard = 0
  while (pool.size < 4 && guard++ < 60) {
    const v = Math.random() < 0.3 ? base - randInt(1, 60) : lookAlike(base, false)
    if (v >= 100 && v <= 1200) pool.add(v)
  }
  const nums = shuffle([...pool]).slice(0, 4)
  while (nums.length < 4) nums.push(nums[0] + 100 * nums.length)
  const [a, b] = nums
  const sym = compareSymbol(a, b)
  const correct = `${fmt(a)} ${sym} ${fmt(b)}`
  // false statements: the sign flipped, or another pair with the wrong sign
  const flip = (x: number, y: number) => `${fmt(x)} ${x > y ? '<' : x < y ? '>' : '<'} ${fmt(y)}`
  const wrong = [flip(a, b), flip(nums[2], nums[3]), flip(nums[1], nums[2]), flip(nums[0], nums[3])]
  const m = mc('Which is true?', correct, wrong)
  return {
    ...m,
    speak: 'Which one is true? Read each choice.',
    hint: 'Read each one out loud. Check that the open side of the sign faces the bigger number.',
    checkWork: `${compareWork(a, b)}`,
  }
}

function d22LeastGreatestBig(): Problem {
  // two 3-digit and two 4-digit numbers near 1,000, so both "greatest" and "least" take a real compare
  let nums: number[]
  if (Math.random() < 0.5) {
    nums = shuffle([randInt(950, 989), randInt(990, 999), randInt(1000, 1009), randInt(1010, 1200)])
  } else {
    // a digit that moves around the 0s: 1,005 / 1,050 / 955 / 995
    const d = randInt(1, 8)
    nums = shuffle([1000 + d, 1000 + 10 * d, 900 + 11 * d, 990 + d])
  }
  const greatest = Math.random() < 0.5
  const target = greatest ? Math.max(...nums) : Math.min(...nums)
  const word = greatest ? 'greatest' : 'least'
  const m = mc(`Which number is the ${word}?`, fmt(target), nums.filter((n) => n !== target).map(fmt))
  return {
    ...m,
    hint: 'Count the digits first. A 3-digit number is less than a 4-digit number.',
    checkWork: `${[...nums].sort((p, q) => p - q).map(fmt).join(' < ')}. The ${word} is ${fmt(target)}.`,
  }
}

// ===========================================================================
// 2.2E  Find where a number goes (open number line)
// ===========================================================================

const tick = (v: number) => fmt(Math.round(v))

function e22WhichPoint(): Problem {
  // ticks every 10 (labels at the ends and middle), or every 100 from 0 to 1,000
  const hundreds = Math.random() < 0.35
  const step = hundreds ? 100 : 10
  const min = hundreds ? 0 : randInt(0, 11) * 100
  const max = min + step * 10
  const labelAt = [0, 5, 10]
  const spots = sample([1, 2, 3, 4, 6, 7, 8, 9], 4).sort((x, y) => x - y)
  const target = randInt(0, 3)
  const value = min + spots[target] * step
  const letters = letterChoices(4, target)
  return {
    questionText: `Which point shows ${fmt(value)}?`,
    ...letters,
    figureSvg: numberLine({
      min, max, intervals: 10, tickLabels: 'all',
      formatTick: (v, i) => (labelAt.includes(i) ? tick(v) : ''),
      points: spots.map((s, i) => ({ value: min + s * step, label: letters.choices![i] })),
    }),
    hint: `Each tick mark is ${step} more. Count on from the closest number.`,
    checkWork: `Count by ${step}s from ${tick(min + (spots[target] < 5 ? 0 : 5) * step)}: point ${letters.correctAnswer} is at ${fmt(value)}.`,
  }
}

function e22BetweenHundreds(): Problem {
  const H = randInt(1, 11)
  const value = H * 100 + randInt(1, 9) * 10 + (Math.random() < 0.4 ? randInt(1, 9) : 0)
  const min = Math.max(0, Math.min(H - 2, 7) * 100)
  const pair = (a: number) => `${fmt(a)} and ${fmt(a + 100)}`
  const wrong = [H - 1, H + 1, H - 2, H + 2].filter((k) => k >= 0 && k * 100 + 100 <= 1200).map((k) => pair(k * 100))
  const m = mc(`${fmt(value)} goes between which two numbers?`, pair(H * 100), wrong)
  return {
    ...m,
    figureSvg: numberLine({ min, max: min + 500, intervals: 5, tickLabels: 'all', formatTick: tick }),
    hint: `Look at the hundreds digit of ${fmt(value)}. Then find that hundred on the line.`,
    checkWork: `${fmt(H * 100)} < ${fmt(value)} < ${fmt(H * 100 + 100)}, so ${fmt(value)} goes between ${pair(H * 100)}.`,
  }
}

/** Four point positions in (min, max), one of them `value`, at least `gap` apart. */
function spreadPoints(min: number, max: number, value: number, gap: number, step = 1): number[] {
  return retry(() => {
    const pts = [value]
    for (let tries = 0; pts.length < 4 && tries < 60; tries++) {
      const v = Math.round(randInt(min + gap / 2, max - gap / 2) / step) * step
      if (pts.every((p) => Math.abs(p - v) >= gap)) pts.push(v)
    }
    return pts.length === 4 ? pts.sort((a, b) => a - b) : undefined
  })
}

function openLineProblem(min: number, max: number, intervals: number, value: number, gap: number): Problem {
  const pts = spreadPoints(min, max, value, gap)
  const target = pts.indexOf(value)
  const letters = letterChoices(4, target)
  const mid = (min + max) / 2
  const side = value === mid ? 'right in the middle' : value < mid ? `before the middle, ${fmt(mid)}` : `past the middle, ${fmt(mid)}`
  return {
    questionText: `Which point is at about ${fmt(value)}?`,
    ...letters,
    figureSvg: numberLine({
      min, max, intervals, tickLabels: intervals <= 2 ? 'all' : 'ends', formatTick: tick,
      points: pts.map((v, i) => ({ value: v, label: letters.choices![i] })),
      ariaLabel: `Number line from ${fmt(min)} to ${fmt(max)} with points A, B, C, and D`,
    }),
    hint: `Find the middle of the line first. Is ${fmt(value)} before or after it?`,
    checkWork: `${fmt(value)} is ${side}. Point ${letters.correctAnswer} is closest.`,
  }
}

function e22OpenLine(): Problem {
  const min = randInt(0, 11) * 100
  let value = min + randInt(1, 9) * 10 + randInt(0, 9)
  if (value === min + 50) value += pick([-3, 3])
  return openLineProblem(min, min + 100, 2, value, 18)
}

function e22OpenLineFives(): Problem {
  const min = randInt(0, 11) * 100 + pick([0, 50])
  const spots = sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 4).sort((x, y) => x - y)
  const target = randInt(0, 3)
  const value = min + spots[target] * 5
  const letters = letterChoices(4, target)
  return {
    questionText: `Which point shows ${fmt(value)}?`,
    ...letters,
    figureSvg: numberLine({
      min, max: min + 50, intervals: 10, tickLabels: 'ends', formatTick: tick,
      points: spots.map((s, i) => ({ value: min + s * 5, label: letters.choices![i] })),
    }),
    hint: 'There are 10 jumps from one end to the other. Each jump is 5.',
    checkWork: `Count by 5s from ${fmt(min)}: ${Array.from({ length: spots[target] }, (_, k) => fmt(min + (k + 1) * 5)).join(', ')}. That is point ${letters.correctAnswer}.`,
  }
}

function e22OpenLineHard(): Problem {
  const kind = randInt(0, 2)
  if (kind === 0) {
    // 0 to 1,000, only the ends
    const value = randInt(1, 9) * 100 + randInt(1, 9) * 10
    return openLineProblem(0, 1000, 1, value, 160)
  }
  if (kind === 1) {
    // 1,000 to 1,200
    const value = 1000 + randInt(2, 18) * 10 + randInt(0, 9)
    return openLineProblem(1000, 1200, 1, value, 34)
  }
  const min = randInt(0, 10) * 100
  const value = min + randInt(2, 18) * 10 + randInt(0, 9)
  return openLineProblem(min, min + 200, 1, value, 34)
}

// ===========================================================================
// 2.2F  Name the point on a number line
// ===========================================================================

function nameThePoint(min: number, step: number, intervals: number, at: number, labelAt: number[], ariaLabel?: string): Problem {
  const value = min + at * step
  const near = labelAt.reduce((best, i) => (Math.abs(i - at) < Math.abs(best - at) ? i : best), labelAt[0])
  const from = min + near * step
  const jumps = Math.abs(at - near)
  const counted = Array.from({ length: jumps }, (_, k) => fmt(from + (at > near ? 1 : -1) * (k + 1) * step))
  return {
    questionText: 'What number is at the dot?',
    correctAnswer: fmt(value),
    figureSvg: numberLine({
      min, max: min + intervals * step, intervals, tickLabels: 'all',
      formatTick: (v, i) => (labelAt.includes(i) ? tick(v) : ''),
      points: [{ value, label: '?' }],
      ariaLabel: ariaLabel ?? `Number line with some numbers labeled and a dot on one tick mark`,
    }),
    hint: value === step
      ? `How much does each jump add? Count ${at > near ? 'on' : 'back'} from ${fmt(from)}.`
      : `Each jump is ${step}. Count ${at > near ? 'on' : 'back'} from ${fmt(from)}.`,
    checkWork: `Count by ${step}s from ${fmt(from)}: ${counted.join(', ')}. The dot is at ${fmt(value)}.`,
  }
}

function f22Tens(): Problem {
  const min = randInt(0, 11) * 100
  return nameThePoint(min, 10, 10, pick([1, 2, 3, 4, 6, 7, 8, 9]), [0, 5, 10])
}

function f22Hundreds(): Problem {
  if (Math.random() < 0.5) return nameThePoint(0, 100, 10, pick([1, 2, 3, 4, 6, 7, 8, 9]), [0, 5, 10])
  return nameThePoint(0, 100, 12, pick([1, 2, 3, 4, 5, 7, 8, 9, 10, 11]), [0, 6, 12])
}

function f22Fives(): Problem {
  if (Math.random() < 0.3) {
    // counting by 2s
    const min = randInt(1, 11) * 100 + pick([0, 20, 40, 60])
    return nameThePoint(min, 2, 10, pick([1, 2, 3, 4, 6, 7, 8, 9]), [0, 5, 10])
  }
  const min = randInt(0, 11) * 100 + pick([0, 50])
  return nameThePoint(min, 5, 10, pick([1, 2, 3, 4, 6, 7, 8, 9]), [0, 10])
}

function f22TwoLabels(): Problem {
  // only two neighbor ticks are labeled, somewhere inside the line: find the jump size first
  const step = pick([5, 10, 10, 100])
  const min = step === 100 ? 0 : randInt(0, 11) * 100
  const i = randInt(1, 6)
  const ats = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((k) => Math.abs(k - i) >= 2 && Math.abs(k - (i + 1)) >= 2)
  return nameThePoint(min, step, 10, pick(ats), [i, i + 1])
}

function f22Twenties(): Problem {
  // ticks by 20 or 50 with only the ends labeled
  if (Math.random() < 0.5) {
    const min = randInt(0, 10) * 100
    return nameThePoint(min, 20, 10, pick([2, 3, 4, 6, 7, 8]), [0, 10])
  }
  return nameThePoint(0, 50, 20, pick([3, 4, 6, 7, 9, 11, 13, 14, 16, 17]), [0, 10, 20])
}

// ===========================================================================

export const teks22Templates: ProblemTemplate[] = [
  tpl('2.2A-blocks-count-easy', '2.2A', 'What number do the blocks show?', 'easy', 'integer', a22BlocksCount),
  tpl('2.2A-parts-to-number-easy', '2.2A', 'Hundreds, tens, and ones', 'easy', 'integer', a22PartsToNumber),
  tpl('2.2A-bolt-boxes-easy', '2.2A', 'Boxes of 100, bags of 10', 'easy', 'integer', a22BoltBoxes),
  tpl('2.2A-another-way-medium', '2.2A', 'Make it another way', 'medium', 'multiple-choice', a22AnotherWay),
  tpl('2.2A-regrouped-blocks-medium', '2.2A', 'Lots of rods or cubes', 'medium', 'integer', a22RegroupedBlocks),
  tpl('2.2A-thousand-parts-medium', '2.2A', 'Numbers past 1,000', 'medium', 'integer', a22ThousandParts),
  tpl('2.2A-bags-needed-hard', '2.2A', 'How many bags of 10?', 'hard', 'integer', a22BagsNeeded),
  tpl('2.2A-which-way-hard', '2.2A', 'Another way to make it', 'hard', 'multiple-choice', a22WhichWay),
  tpl('2.2A-eleven-hundreds-hard', '2.2A', '10 or more hundreds', 'hard', 'integer', a22ElevenHundreds),

  tpl('2.2B-expanded-to-standard-easy', '2.2B', 'Parts to a number', 'easy', 'integer', b22ExpandedToStandard),
  tpl('2.2B-words-to-standard-easy', '2.2B', 'Words to digits', 'easy', 'integer', b22WordsToStandard),
  tpl('2.2B-expanded-mc-medium', '2.2B', 'Pick the expanded form', 'medium', 'multiple-choice', b22ExpandedMC),
  tpl('2.2B-word-form-mc-medium', '2.2B', 'Pick the number words', 'medium', 'multiple-choice', b22WordFormMC),
  tpl('2.2B-big-forms-hard', '2.2B', 'Forms past 1,000', 'hard', 'integer', b22BigForms),
  tpl('2.2B-missing-part-hard', '2.2B', 'Missing part', 'hard', 'integer', b22MissingPart),

  tpl('2.2C-greater-less-easy', '2.2C', 'Greater or less', 'easy', 'multiple-choice', c22GreaterLess),
  tpl('2.2C-story-more-easy', '2.2C', 'More or fewer', 'easy', 'multiple-choice', c22StoryMore),
  tpl('2.2C-near-hundred-medium', '2.2C', 'Close to a hundred', 'medium', 'multiple-choice', c22NearHundred),
  tpl('2.2C-between-hard', '2.2C', 'In between', 'hard', 'multiple-choice', c22Between),

  tpl('2.2D-compare-symbol-easy', '2.2D', 'Compare with > < =', 'easy', 'multiple-choice', d22CompareSymbol),
  tpl('2.2D-who-has-more-easy', '2.2D', 'Who has more?', 'easy', 'multiple-choice', d22WhoHasMore),
  tpl('2.2D-greatest-least-medium', '2.2D', 'Greatest or least', 'medium', 'multiple-choice', d22GreatestLeast),
  tpl('2.2D-compare-words-medium', '2.2D', 'Greater than, less than, equal to', 'medium', 'multiple-choice', d22CompareWords),
  tpl('2.2D-order-medium', '2.2D', 'Put in order', 'medium', 'multiple-choice', d22Order),
  tpl('2.2D-compare-forms-hard', '2.2D', 'Compare different forms', 'hard', 'multiple-choice', d22CompareForms),
  tpl('2.2D-true-statement-hard', '2.2D', 'Which is true?', 'hard', 'multiple-choice', d22TrueStatement),
  tpl('2.2D-greatest-least-big-hard', '2.2D', 'Greatest or least near 1,000', 'hard', 'multiple-choice', d22LeastGreatestBig),

  tpl('2.2E-which-point-easy', '2.2E', 'Which point?', 'easy', 'multiple-choice', e22WhichPoint),
  tpl('2.2E-between-hundreds-easy', '2.2E', 'Between two hundreds', 'easy', 'multiple-choice', e22BetweenHundreds),
  tpl('2.2E-open-line-medium', '2.2E', 'Open number line', 'medium', 'multiple-choice', e22OpenLine),
  tpl('2.2E-fives-medium', '2.2E', 'Jumps of 5', 'medium', 'multiple-choice', e22OpenLineFives),
  tpl('2.2E-open-line-hard', '2.2E', 'Open number line, big jumps', 'hard', 'multiple-choice', e22OpenLineHard),

  tpl('2.2F-tens-easy', '2.2F', 'Count by 10s', 'easy', 'integer', f22Tens),
  tpl('2.2F-hundreds-easy', '2.2F', 'Count by 100s', 'easy', 'integer', f22Hundreds),
  tpl('2.2F-fives-medium', '2.2F', 'Count by 5s or 2s', 'medium', 'integer', f22Fives),
  tpl('2.2F-two-labels-hard', '2.2F', 'Find the jump first', 'hard', 'integer', f22TwoLabels),
  tpl('2.2F-twenties-hard', '2.2F', 'Count by 20s or 50s', 'hard', 'integer', f22Twenties),
]
