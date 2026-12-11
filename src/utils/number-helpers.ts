/**
 * Helpers for the Grade 2 number templates (TEKS 2.2 place value and 2.7 algebraic reasoning):
 * the template factory, kid names, robot-workshop contexts, place-value parts, and multiple choice.
 * Whole numbers only, 0..1,200.
 */
import type { AnswerFormat, Difficulty, GeneratedProblem, ProblemTemplate } from '../templates/types'
import { getStrandForCode } from '../data/teks-catalog'
import { randInt } from './math'
import { multipleChoice, pick, shuffle, wholeToWords, withCommas } from './place-value'

export type Problem = Omit<GeneratedProblem, 'answerFormat'>

/**
 * A template whose strand comes from the catalog and whose answerFormat is stamped on every problem,
 * so neither can drift from what the harness checks.
 */
export function tpl(id: string, teksCode: string, title: string, difficulty: Difficulty, answerFormat: AnswerFormat, gen: () => Problem): ProblemTemplate {
  const strand = getStrandForCode(teksCode)
  if (!strand) throw new RangeError(`tpl: ${teksCode} is not in the catalog`)
  return { id, teksCode, strand: strand.id, title, difficulty, answerFormat, generate: () => ({ ...gen(), answerFormat }) }
}

// ---------------------------------------------------------------------------
// Names and contexts
// ---------------------------------------------------------------------------

const KIDS = ['Witt', 'Ana', 'Mateo', 'Priya', 'Jayden', 'Sofia', 'Eli', 'Zoe', 'Diego', 'Kai', 'Lena', 'Omar', 'Ivy', 'Beck', 'Maya', 'Leo']

/** `n` different kid names. Witt shows up often since the app is his. */
export function kids(n: number): string[] {
  const pool = shuffle(KIDS)
  if (Math.random() < 0.35) {
    pool.splice(pool.indexOf('Witt'), 1)
    pool.unshift('Witt')
  }
  return pool.slice(0, n)
}

export function kid(): string {
  return kids(1)[0]
}

/** Witt and Beck are boys; the rest get "they"-free wording by repeating the name. */
export function pronoun(name: string): 'he' | 'she' {
  return ['Ana', 'Priya', 'Sofia', 'Zoe', 'Lena', 'Ivy', 'Maya'].includes(name) ? 'she' : 'he'
}

/** Things kids count in the workshop and at school (plural nouns). */
export const PARTS = ['bolts', 'nuts', 'screws', 'gears', 'springs', 'buttons', 'wires', 'bottle caps'] as const
export const THINGS = ['stickers', 'beads', 'blocks', 'marbles', 'cards', 'shells'] as const

export function partOrThing(): string {
  return Math.random() < 0.65 ? pick(PARTS) : pick(THINGS)
}

// ---------------------------------------------------------------------------
// Numbers
// ---------------------------------------------------------------------------

/** 1150 -> "1,150". */
export const fmt = withCommas

/** Number words for 0..1,200: 1105 -> "one thousand, one hundred five". */
export function numberWords(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 1200) throw new RangeError(`numberWords: ${n} is outside 0..1,200`)
  return wholeToWords(n)
}

export interface Places {
  th: number
  h: number
  t: number
  o: number
}

/** Digits of n by place (n up to 9,999). 1,105 -> { th: 1, h: 1, t: 0, o: 5 }. */
export function placesOf(n: number): Places {
  if (!Number.isInteger(n) || n < 0 || n > 9999) throw new RangeError(`placesOf: bad value ${n}`)
  return { th: Math.floor(n / 1000), h: Math.floor(n / 100) % 10, t: Math.floor(n / 10) % 10, o: n % 10 }
}

/** Blocks or parts -> value. */
export function valueOf(p: Partial<Places>): number {
  return (p.th ?? 0) * 1000 + (p.h ?? 0) * 100 + (p.t ?? 0) * 10 + (p.o ?? 0)
}

function unit(count: number, one: string): string {
  return `${count} ${count === 1 ? one : `${one}s`}`
}

/**
 * "3 hundreds, 14 tens, 2 ones". Places with 0 are left out unless `keepZeros`. Thousands are folded into
 * hundreds unless `th` is given.
 */
export function partsText(p: Partial<Places>, keepZeros = false): string {
  const items: string[] = []
  if (p.th !== undefined && (p.th || keepZeros)) items.push(unit(p.th, 'thousand'))
  if (p.h !== undefined && (p.h || keepZeros)) items.push(unit(p.h, 'hundred'))
  if (p.t !== undefined && (p.t || keepZeros)) items.push(unit(p.t, 'ten'))
  if (p.o !== undefined && (p.o || keepZeros)) items.push(unit(p.o, 'one'))
  if (!items.length) throw new RangeError('partsText: nothing to show')
  return items.join(', ')
}

/** Expanded form with the place values written out: 608 -> "600 + 8", 1,150 -> "1,000 + 100 + 50". */
export function expanded(n: number): string {
  const { th, h, t, o } = placesOf(n)
  const parts = [th * 1000, h * 100, t * 10, o].filter((v) => v > 0)
  if (!parts.length) return '0'
  return parts.map(fmt).join(' + ')
}

/** "a and b", "a, b, and c" */
export function listAnd(items: readonly string[]): string {
  if (items.length <= 2) return items.join(' and ')
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`
}

/** Random multiple of `step` in [min, max]. */
export function randStep(min: number, max: number, step: number): number {
  return randInt(Math.ceil(min / step), Math.floor(max / step)) * step
}

// ---------------------------------------------------------------------------
// Multiple choice
// ---------------------------------------------------------------------------

const norm = (s: string) => s.replace(/\s+/g, '').toLowerCase()

/**
 * Multiple choice with 4 options when there are enough different mistakes, else 3 (throws below 3).
 * Returns questionText, correctAnswer, and shuffled choices.
 */
export function mc(stem: string, correct: string, wrong: readonly string[]): Pick<Problem, 'questionText' | 'correctAnswer' | 'choices'> {
  const distinct = new Set(wrong.map(norm).filter((w) => w !== norm(correct))).size
  const m = multipleChoice(stem, correct, wrong, Math.max(3, Math.min(4, distinct + 1)))
  return { questionText: m.questionText, correctAnswer: m.correctAnswer, choices: m.choices }
}

/** Distinct whole numbers from `candidates` (in order) that differ from `correct` and pass `ok`. */
export function pickWrong(correct: number, candidates: readonly number[], n: number, ok: (x: number) => boolean = () => true): number[] {
  const out: number[] = []
  for (const c of candidates) {
    if (out.length >= n) break
    if (c === correct || out.includes(c) || !Number.isInteger(c) || !ok(c)) continue
    out.push(c)
  }
  return out
}

/** Letter-only choices for "Which point shows ...?" items: always A, B, C, ... in order (not shuffled). */
export function letterChoices(count: number, correctIndex: number): Pick<Problem, 'choices' | 'correctAnswer'> {
  if (correctIndex < 0 || correctIndex >= count) throw new RangeError(`letterChoices: bad index ${correctIndex}`)
  const choices = Array.from({ length: count }, (_, i) => String.fromCharCode(65 + i))
  return { choices, correctAnswer: choices[correctIndex] }
}
