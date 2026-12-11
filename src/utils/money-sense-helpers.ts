/**
 * Helpers for the personal financial literacy templates (TEKS 2.11): the strand 5 template factory, kid names,
 * whole-dollar and cents formatting, and number lists for "count by" work.
 */
import type { AnswerFormat, Difficulty, GeneratedProblem, ProblemTemplate } from '../templates/types'
import { shuffle } from './strand3-helpers'

export type FinanceParts = Omit<GeneratedProblem, 'answerFormat'>

/** Strand 5 template; answerFormat is stamped onto every generated problem so the two always match. */
export function financeTemplate(id: string, teksCode: string, title: string, difficulty: Difficulty, answerFormat: AnswerFormat, gen: () => FinanceParts): ProblemTemplate {
  return { id, teksCode, strand: 5, title, difficulty, answerFormat, generate: () => ({ ...gen(), answerFormat }) }
}

export const MONEY_NAMES = ['Witt', 'Ana', 'Mateo', 'Priya', 'Jayden', 'Sofia', 'Eli', 'Zoe', 'Diego', 'Kai', 'Lena', 'Omar', 'Ivy', 'Beck'] as const

/** `n` different names. Witt shows up often since the app is his. */
export function moneyNames(n: number): string[] {
  if (n < 1 || n > MONEY_NAMES.length) throw new RangeError(`moneyNames: 1..${MONEY_NAMES.length}`)
  const pool = shuffle(MONEY_NAMES)
  if (Math.random() < 0.35) {
    pool.splice(pool.indexOf('Witt'), 1)
    pool.unshift('Witt')
  }
  return pool.slice(0, n)
}

/** Whole dollars: 6 -> "$6". */
export function dollars(n: number): string {
  if (!Number.isInteger(n) || n < 0) throw new RangeError(`dollars: whole dollars only (got ${n})`)
  return `$${n}`
}

/** Cents up to a dollar: 75 -> "75¢", 100 -> "$1.00". */
export function cents(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 100) throw new RangeError(`cents: 0..100 (got ${n})`)
  return n === 100 ? '$1.00' : `${n}¢`
}

/** "2, 4, 6, 8": counting by `step`, `count` times. */
export function countBy(step: number, count: number, from = 0): string {
  return Array.from({ length: count }, (_, i) => String(from + step * (i + 1))).join(', ')
}

/** "2 + 2 + 2": `step` written `count` times. */
export function repeatedAdd(step: number | string, count: number): string {
  return Array.from({ length: count }, () => String(step)).join(' + ')
}
