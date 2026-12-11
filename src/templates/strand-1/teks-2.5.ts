import type { AnswerFormat, Difficulty, GeneratedProblem, ProblemTemplate } from '../types'
import { randInt } from '../../utils/math'
import { cap, centsForms, distractors, intProblem, kid, mc, pick, shuffle } from '../../utils/addsub-helpers'
import {
  COIN_VALUE,
  coinGroups,
  coinList,
  coinSet,
  coinTotal,
  coinsFromCounts,
  countCoins,
  type CoinKind,
} from '../../utils/svg-coins'

// 2.5 Money (coins up to $1.00): 2.5A count coins, 2.5B write the value with ¢ or $0.xx (strand 1).
// Pennies, nickels, dimes, quarters only. Totals never pass $1.00.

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

type Counts = Partial<Record<CoinKind, number>>

const COUNT_BY: Record<CoinKind, string> = { quarter: 'Count by 25s.', dime: 'Count by 10s.', nickel: 'Count by 5s.', penny: 'Count by 1s.' }

/** "$0.75", "$0.05", "$1.00". */
export function dollars(cents: number): string {
  return `$${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`
}

/** Running count, biggest coins first: "25, 50, 60, 65, 66". */
function countOn(coins: readonly CoinKind[]): string {
  let t = 0
  return coins.map((c) => (t += COIN_VALUE[c])).join(', ')
}

/** Coins sorted biggest value first. */
function sorted(coins: readonly CoinKind[]): CoinKind[] {
  return coinsFromCounts(countCoins(coins))
}

/** Random collection from the given kinds, each used at least once, total in [lo, hi]. */
function randomCoins(kinds: readonly CoinKind[], lo: number, hi: number, maxCoins = 10): CoinKind[] {
  for (let tries = 0; tries < 200; tries++) {
    const counts: Counts = {}
    for (const k of kinds) {
      const most = k === 'quarter' ? 3 : k === 'dime' ? 5 : k === 'nickel' ? 4 : 6
      counts[k] = randInt(1, most)
    }
    const coins = coinsFromCounts(counts)
    const total = coinTotal(coins)
    if (total >= lo && total <= hi && coins.length <= maxCoins) return coins
  }
  throw new Error(`randomCoins: no collection of ${kinds.join(', ')} in ${lo}..${hi}`)
}

/** Kinds for a mixed collection: 2 to 4 different coins. */
function mixedKinds(n: number): CoinKind[] {
  return shuffle<CoinKind>(['quarter', 'dime', 'nickel', 'penny']).slice(0, n)
}

/** Value you get if you count every coin as 1¢ ("counted the coins, not the value"). */
function countedCoins(coins: readonly CoinKind[]): number {
  return coins.length
}

/** Value with nickels and dimes swapped (the classic mix-up). */
function nickelDimeSwap(coins: readonly CoinKind[]): number {
  return coins.reduce((s, c) => s + (c === 'nickel' ? 10 : c === 'dime' ? 5 : COIN_VALUE[c]), 0)
}

// ---------------------------------------------------------------------------
// 2.5A Count coins (value in cents)
// ---------------------------------------------------------------------------

const oneKindEasy = (): GeneratedProblem => {
  const kind = pick<CoinKind>(['dime', 'dime', 'nickel', 'nickel', 'penny', 'quarter'])
  const n = kind === 'quarter' ? randInt(2, 4) : kind === 'penny' ? randInt(4, 12) : randInt(3, 9)
  const coins = Array<CoinKind>(n).fill(kind)
  const total = coinTotal(coins)
  return intProblem(
    'How many cents are these coins worth?',
    total,
    COUNT_BY[kind],
    `${countOn(coins)}. That is ${total}¢.`,
    { figureSvg: coinSet({ coins }), acceptableAnswers: centsForms(total) },
  )
}

const twoKindsEasy = (): GeneratedProblem => {
  const [big, small] = pick<[CoinKind, CoinKind]>([['dime', 'penny'], ['dime', 'penny'], ['nickel', 'penny'], ['dime', 'nickel']])
  const counts: Counts = { [big]: randInt(1, big === 'dime' ? 6 : 5), [small]: randInt(1, small === 'penny' ? 6 : 4) }
  const coins = coinsFromCounts(counts)
  const total = coinTotal(coins)
  return intProblem(
    'How many cents are these coins worth?',
    total,
    `Count the ${big === 'dime' ? 'dimes' : 'nickels'} first. Then count on.`,
    `${countOn(coins)}. That is ${total}¢.`,
    { figureSvg: coinSet({ coins }), acceptableAnswers: centsForms(total) },
  )
}

const coinNameEasy = (): GeneratedProblem => {
  const kind = pick<CoinKind>(['penny', 'nickel', 'dime', 'quarter'])
  const v = COIN_VALUE[kind]
  const others = (['penny', 'nickel', 'dime', 'quarter'] as const).filter((k) => k !== kind)
  // nickel/dime mix-up first, then the rest
  const order = kind === 'dime' ? ['nickel', 'quarter', 'penny'] : kind === 'nickel' ? ['dime', 'penny', 'quarter'] : others
  return mc(
    `Which coin is worth ${v}¢?`,
    kind,
    distractors(kind, order, 3),
    {
      hint: 'Say each coin and what it is worth: penny, nickel, dime, quarter.',
      checkWork: `A ${kind} is worth ${v}¢.`,
      speak: `Which coin is worth ${v} ${v === 1 ? 'cent' : 'cents'}?`,
    },
  )
}

const mixedMedium = (): GeneratedProblem => {
  const coins = randomCoins(mixedKinds(randInt(2, 3)), 20, 100, 9)
  const total = coinTotal(coins)
  return intProblem(
    'How many cents are these coins worth?',
    total,
    'Start with the coins worth the most. Then count on.',
    `${countOn(coins)}. That is ${total}¢.`,
    { figureSvg: coinSet({ coins, label: 'letter' }), acceptableAnswers: centsForms(total) },
  )
}

const wordsMedium = (): GeneratedProblem => {
  const k = kid()
  const coins = randomCoins(mixedKinds(2), 15, 100, 9)
  const total = coinTotal(coins)
  const list = coinList(countCoins(coins))
  return intProblem(
    `${k.name} has ${list}. How many cents does ${k.he} have?`,
    total,
    'Count the coins worth the most first. Then count on.',
    `${countOn(coins)}. ${cap(k.he)} has ${total}¢.`,
    { acceptableAnswers: centsForms(total) },
  )
}

const shuffledHard = (): GeneratedProblem => {
  const coins = randomCoins(mixedKinds(randInt(3, 4)), 40, 100, 10)
  const total = coinTotal(coins)
  return intProblem(
    'How many cents are these coins worth?',
    total,
    'The coins are mixed up. Find the quarters first, then dimes, nickels, and pennies.',
    `Biggest first: ${countOn(sorted(coins))}. That is ${total}¢.`,
    { figureSvg: coinSet({ coins: shuffle(coins), label: 'letter' }), acceptableAnswers: centsForms(total) },
  )
}

/** "Which group shows 60¢?" Groups: right, nickel/dime mix-up, one coin more or less. */
const whichGroupHard = (): GeneratedProblem => {
  for (;;) {
    const target = pick([30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90])
    const q = randInt(0, Math.min(3, Math.floor(target / 25)))
    const rest = target - 25 * q
    const d = randInt(0, Math.floor(rest / 10))
    const n = (rest - 10 * d) / 5
    if (q + d + n > 6 || q + d + n < 2 || d + n < 1) continue
    const right = coinsFromCounts({ quarter: q, dime: d, nickel: n })
    // swap one dime for a nickel (or a nickel for a dime)
    const swapIdx = right.findIndex((c) => c === 'dime' || c === 'nickel')
    const swapped = right.map((c, i) => (i === swapIdx ? (c === 'dime' ? 'nickel' : 'dime') : c))
    const extra: CoinKind[] = right.length < 6 && Math.random() < 0.5 ? [...right, 'nickel'] : right.slice(0, -1)
    const groups = [right, swapped, extra].map(sorted)
    if (new Set(groups.map(coinTotal)).size !== 3) continue
    const order = shuffle([0, 1, 2])
    const letter = String.fromCharCode(65 + order.indexOf(0))
    return mc(
      `Which group of coins is worth ${target}¢?`,
      letter,
      ['A', 'B', 'C'].filter((l) => l !== letter),
      {
        hint: 'Count each group. Start with the biggest coins.',
        checkWork: `Group ${letter}: ${countOn(right)}. That is ${target}¢.`,
        figureSvg: coinGroups({ groups: order.map((i) => groups[i]) }),
        speak: `Which group of coins is worth ${target} cents? Count each group.`,
      },
    )
  }
}

const needMoreHard = (): GeneratedProblem => {
  const k = kid()
  const price = pick([50, 60, 75, 80, 90, 100])
  const coins = randomCoins(mixedKinds(2), 15, price - 5, 8)
  const have = coinTotal(coins)
  const thing = pick(['a robot sticker', 'a bag of bolts', 'a toy spring', 'a box of gears'])
  const priceText = price === 100 ? '$1.00' : `${price}¢`
  return intProblem(
    `${k.name} has ${coinList(countCoins(coins))}. ${cap(thing)} costs ${priceText}. How many more cents does ${k.he} need?`,
    price - have,
    `First count ${k.his} coins. Then count up to ${price}¢.`,
    `${countOn(coins)}. ${cap(k.he)} has ${have}¢. ${price} − ${have} = ${price - have}. ${cap(k.he)} needs ${price - have}¢ more.`,
    { acceptableAnswers: centsForms(price - have) },
  )
}

// ---------------------------------------------------------------------------
// 2.5B Write the value with ¢ or $
// ---------------------------------------------------------------------------

/** Digits of a 2-digit cents value flipped: 35 -> 53. Undefined when it would match or lose a digit. */
function flipped(c: number): number | undefined {
  if (c < 10 || c > 99) return undefined
  const f = (c % 10) * 10 + Math.floor(c / 10)
  return f !== c && f >= 10 ? f : undefined
}

const whichShowsCoinsEasy = (): GeneratedProblem => {
  const coins = randomCoins(pick<CoinKind[]>([['dime', 'penny'], ['dime', 'nickel'], ['quarter', 'dime'], ['nickel', 'penny']]), 12, 99, 9)
  const total = coinTotal(coins)
  const correct = `${total}¢`
  const f = flipped(total)
  const wrong = distractors(correct, [`$${total}`, `${countedCoins(coins)}¢`, ...(f ? [`${f}¢`] : []), `${total + 10}¢`], 3)
  return mc(
    'Which shows the value of these coins?',
    correct,
    wrong,
    {
      hint: 'Count the coins by their value. Cents use the ¢ sign.',
      checkWork: `${countOn(coins)}. The coins are worth ${total}¢.`,
      figureSvg: coinSet({ coins }),
      speak: 'Count the coins. Which one shows how much they are worth?',
    },
  )
}

const centsToDollarsEasy = (): GeneratedProblem => {
  const c = randInt(11, 99)
  const correct = dollars(c)
  const f = flipped(c)
  const wrong = distractors(correct, [`$${c}.00`, `$${Math.floor(c / 10)}.${c % 10}0`, ...(f ? [dollars(f)] : [])], 3)
  return mc(
    `Which shows ${c}¢?`,
    correct,
    wrong,
    {
      hint: 'Less than a dollar starts with $0. The cents go after the dot.',
      checkWork: `${c}¢ is 0 dollars and ${c} cents: ${correct}.`,
      speak: `Which one shows ${c} cents?`,
    },
  )
}

const dollarsToCentsMedium = (): GeneratedProblem => {
  const c = pick([randInt(1, 9), randInt(10, 99), randInt(10, 99), randInt(10, 99)])
  const shown = dollars(c)
  const correct = `${c}¢`
  const f = flipped(c)
  const wrong = distractors(correct, [
    `$${c}`,
    `${shown.slice(1)}¢`, // both a dot and a cent sign: "0.45¢"
    c < 10 ? `${c * 10}¢` : f ? `${f}¢` : `${c + 10}¢`,
  ], 3)
  return mc(
    `Which is the same as ${shown}?`,
    correct,
    wrong,
    {
      hint: 'The two digits after the dot are the cents.',
      checkWork: `${shown} is 0 dollars and ${c} ${c === 1 ? 'cent' : 'cents'}: ${correct}.`,
    },
  )
}

function moneyProblem(questionText: string, cents: number, hint: string, checkWork: string, extra: { figureSvg?: string; speak?: string } = {}): GeneratedProblem {
  return {
    questionText,
    correctAnswer: dollars(cents),
    answerFormat: 'money',
    hint,
    checkWork,
    ...(extra.figureSvg ? { figureSvg: extra.figureSvg } : {}),
    ...(extra.speak ? { speak: extra.speak } : {}),
  }
}

const writeDollarsMedium = (): GeneratedProblem => {
  const c = randInt(10, 99)
  return moneyProblem(
    `Write ${c}¢ with a dollar sign.`,
    c,
    'Start with $0 and a dot. The cents go after the dot.',
    `${c}¢ = ${dollars(c)}.`,
    { speak: `Write ${c} cents with a dollar sign and a dot.` },
  )
}

const coinsToDollarsMedium = (): GeneratedProblem => {
  const coins = randomCoins(mixedKinds(2), 15, 100, 9)
  const total = coinTotal(coins)
  return moneyProblem(
    'Write the value of these coins with a dollar sign.',
    total,
    'Count the coins first. Then write $0, a dot, and the cents.',
    `${countOn(coins)}. That is ${total}¢ = ${dollars(total)}.`,
    { figureSvg: coinSet({ coins }), speak: 'Count the coins. Then write how much they are worth with a dollar sign and a dot.' },
  )
}

const coinsToDollarsHard = (): GeneratedProblem => {
  // small totals need a 0 after the dot ($0.07); full dollars are $1.00
  const kind = randInt(0, 3)
  const coins = kind === 0
    ? randomCoins(pick<CoinKind[]>([['nickel', 'penny'], ['penny']]), 2, 9, 9)
    : kind === 1
      ? pick<CoinKind[]>([['quarter', 'quarter', 'quarter', 'quarter'], ['quarter', 'quarter', 'dime', 'dime', 'dime', 'nickel'], ['quarter', 'quarter', 'quarter', 'dime', 'dime', 'nickel'], ['dime', 'dime', 'dime', 'dime', 'dime', 'quarter', 'quarter']])
      : randomCoins(mixedKinds(randInt(3, 4)), 30, 99, 10)
  const total = coinTotal(coins)
  return moneyProblem(
    'Write the value of these coins with a dollar sign.',
    total,
    total < 10 ? 'Less than 10 cents needs a 0 right after the dot.' : 'Count the coins, biggest first. Then write $, the dollars, a dot, and the cents.',
    `${countOn(sorted(coins))}. That is ${total}¢ = ${dollars(total)}.`,
    { figureSvg: coinSet({ coins: shuffle(coins), label: 'letter' }), speak: 'Count the coins. Then write how much they are worth with a dollar sign and a dot.' },
  )
}

const sameAsHard = (): GeneratedProblem => {
  const k = kid()
  const coins = randomCoins(pick<CoinKind[]>([['dime', 'penny'], ['quarter', 'penny'], ['dime', 'nickel'], ['quarter', 'dime'], ['quarter', 'nickel', 'penny']]), 12, 99, 9)
  const total = coinTotal(coins)
  const useDollar = Math.random() < 0.6
  const show = (c: number) => (useDollar ? dollars(c) : `${c}¢`)
  const correct = show(total)
  const f = flipped(total)
  const swap = nickelDimeSwap(coins)
  const wrong = distractors(correct, [
    `${countedCoins(coins)}¢`,
    ...(swap !== total && swap <= 100 ? [show(swap)] : []),
    ...(useDollar ? [`$${Math.floor(total / 10)}.${total % 10}0`] : [`$${total}`]),
    ...(f ? [show(f)] : []),
  ], 3)
  return mc(
    `${k.name} has ${coinList(countCoins(coins))}. Which shows how much money ${k.he} has?`,
    correct,
    wrong,
    {
      hint: 'Count by each coin\'s value, not by how many coins.',
      checkWork: `${countOn(coins)}. That is ${total}¢${useDollar ? ` = ${dollars(total)}` : ''}.`,
    },
  )
}

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------

export const teks25Templates: ProblemTemplate[] = [
  // 2.5A
  tpl('2.5A', 'count-one-kind', 'easy', 'Count one kind of coin', 'integer', oneKindEasy),
  tpl('2.5A', 'count-two-kinds', 'easy', 'Count two kinds of coins', 'integer', twoKindsEasy),
  tpl('2.5A', 'coin-name', 'easy', 'Which coin is it?', 'multiple-choice', coinNameEasy),
  tpl('2.5A', 'count-mixed', 'medium', 'Count mixed coins', 'integer', mixedMedium),
  tpl('2.5A', 'count-words', 'medium', 'Coins in a story', 'integer', wordsMedium),
  tpl('2.5A', 'count-shuffled', 'hard', 'Count mixed-up coins', 'integer', shuffledHard),
  tpl('2.5A', 'which-group', 'hard', 'Which group is worth it?', 'multiple-choice', whichGroupHard),
  tpl('2.5A', 'need-more', 'hard', 'How many more cents?', 'integer', needMoreHard),
  // 2.5B
  tpl('2.5B', 'which-shows-coins', 'easy', 'Name the value with ¢', 'multiple-choice', whichShowsCoinsEasy),
  tpl('2.5B', 'cents-to-dollars', 'easy', 'Match ¢ and $', 'multiple-choice', centsToDollarsEasy),
  tpl('2.5B', 'dollars-to-cents', 'medium', 'Match $ and ¢', 'multiple-choice', dollarsToCentsMedium),
  tpl('2.5B', 'write-dollars', 'medium', 'Write cents with a $', 'money', writeDollarsMedium),
  tpl('2.5B', 'coins-to-dollars', 'medium', 'Write the value of coins', 'money', coinsToDollarsMedium),
  tpl('2.5B', 'coins-to-dollars', 'hard', 'Write the value of mixed coins', 'money', coinsToDollarsHard),
  tpl('2.5B', 'same-as', 'hard', 'Which shows the value?', 'multiple-choice', sameAsHard),
]

