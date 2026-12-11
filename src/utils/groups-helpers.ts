/**
 * Shared helpers for the Grade 2 fraction-words (TEKS 2.3) and equal-groups (TEKS 2.6) templates:
 * a template factory, kid names, number and fraction words, multiple choice, and ways to cut shapes
 * into equal and unequal parts for the svg-parts figures.
 */
import { randInt } from './math'
import { makeChoices, pick, shuffle } from './fraction-helpers'
import type { PartsCut, PartsShape } from './svg-parts'
import type { AnswerFormat, Difficulty, GeneratedProblem, ProblemTemplate } from '../templates/types'

export { pick, shuffle }

export type ProblemParts = Omit<GeneratedProblem, 'answerFormat'>

/** Strand 1 template; stamps answerFormat onto every generated problem so the two always match. */
export function tpl(id: string, teksCode: string, title: string, difficulty: Difficulty, answerFormat: AnswerFormat, gen: () => ProblemParts): ProblemTemplate {
  return { id, teksCode, strand: 1, title, difficulty, answerFormat, generate: () => ({ ...gen(), answerFormat }) }
}

/** Multiple choice: the correct option shuffled in with distractors (throws on duplicates). */
export function mc(correct: string, distractors: string[]): { correctAnswer: string; choices: string[] } {
  const { options } = makeChoices(correct, distractors)
  return { correctAnswer: correct, choices: options }
}

/** Yes / No in a fixed order so the buttons don't jump around. */
export function yesNo(yes: boolean): { correctAnswer: string; choices: string[] } {
  return { correctAnswer: yes ? 'Yes' : 'No', choices: ['Yes', 'No'] }
}

export const NAMES = ['Witt', 'Ana', 'Mateo', 'Priya', 'Kai', 'Zoe', 'Eli', 'Lena', 'Omar', 'Ivy', 'Sam', 'Mia', 'Leo', 'Ruby'] as const

/** n different kid names (Witt shows up more often than the others). */
export function pickNames(n: number): string[] {
  const rest = shuffle(NAMES.filter((x) => x !== 'Witt'))
  return (Math.random() < 0.35 ? ['Witt', ...rest] : rest).slice(0, n)
}

export function pickName(): string {
  return pickNames(1)[0]
}

const SMALL = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']

/** 0..20 as a word ("seven"). */
export function numWord(n: number): string {
  const w = SMALL[n]
  if (!Number.isInteger(n) || w === undefined) throw new RangeError(`numWord: ${n} out of range`)
  return w
}

export function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export type Unit = 2 | 4 | 8

const UNIT: Record<Unit, [string, string]> = { 2: ['half', 'halves'], 4: ['fourth', 'fourths'], 8: ['eighth', 'eighths'] }

/** "halves", "fourths", "eighths" */
export function unitPlural(d: Unit): string {
  return UNIT[d][1]
}

/** "half", "fourth", "eighth" */
export function unitSingle(d: Unit): string {
  return UNIT[d][0]
}

/** Fraction in words: (1, 4) -> "one fourth", (3, 8) -> "three eighths", (2, 2) -> "two halves". */
export function fracWords(n: number, d: Unit): string {
  return `${numWord(n)} ${n === 1 ? UNIT[d][0] : UNIT[d][1]}`
}

/** Same with a numeral count: (5, 4) -> "5 fourths", (1, 8) -> "1 eighth". */
export function fracCount(n: number, d: Unit): string {
  return `${n} ${n === 1 ? UNIT[d][0] : UNIT[d][1]}`
}

/** "1 bolt", "3 bolts" */
export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`
}

/** "4 + 4 + 4" */
export function repeatedSum(groups: number, each: number): string {
  return Array.from({ length: groups }, () => String(each)).join(' + ')
}

/** Running totals for counting on by a group size: (3, 4) -> "4, 8, 12". */
export function skipCount(groups: number, each: number): string {
  return Array.from({ length: groups }, (_, i) => String(each * (i + 1))).join(', ')
}

/** Distinct random integers in [min, max]. */
export { distinctInts } from './fraction-helpers'

// ---------------------------------------------------------------------------
// Cutting shapes for the svg-parts figures
// ---------------------------------------------------------------------------

export interface ShapeCut {
  shape: PartsShape
  cut: PartsCut
}

/** Every equal way to cut each shape into halves, fourths, or eighths. */
export function equalCuts(shape: PartsShape, parts: Unit): PartsCut[] {
  if (shape === 'circle') {
    const starts = parts === 2 ? [0, 90] : parts === 4 ? [0, 45] : [0, 22.5]
    return starts.map((start) => ({ kind: 'wedges', parts, start }))
  }
  if (parts === 2) return [{ kind: 'cols', parts: 2 }, { kind: 'rows', parts: 2 }, { kind: 'diag' }]
  if (parts === 4) {
    const cuts: PartsCut[] = [{ kind: 'cols', parts: 4 }, { kind: 'grid', rows: 2, cols: 2 }]
    if (shape === 'square') cuts.push({ kind: 'x' }, { kind: 'rows', parts: 4 })
    return cuts
  }
  const cuts: PartsCut[] = [{ kind: 'grid', rows: 2, cols: 4 }]
  if (shape === 'rect') cuts.push({ kind: 'cols', parts: 8 })
  if (shape === 'square') cuts.push({ kind: 'star' }, { kind: 'grid', rows: 4, cols: 2 })
  return cuts
}

/** A random equal cut of a random (or given) shape. */
export function randomEqualCut(parts: Unit, shape?: PartsShape): ShapeCut {
  const s = shape ?? pick<PartsShape>(['circle', 'rect', 'square'])
  return { shape: s, cut: pick(equalCuts(s, parts)) }
}

/**
 * Uneven cut positions in (0, 1) for `parts` strips: widths drawn from 1..3 units, shuffled, with the
 * biggest at least twice the smallest so the parts look clearly unequal.
 */
export function unevenCuts(parts: number): number[] {
  const widths = shuffle(Array.from({ length: parts }, (_, i) => (i === 0 ? 1 : i === 1 ? 2.4 : pick([1, 1.6, 2.4]))))
  const total = widths.reduce((s, w) => s + w, 0)
  const out: number[] = []
  let acc = 0
  for (let i = 0; i < parts - 1; i++) {
    acc += widths[i]
    out.push(Math.round((acc / total) * 1000) / 1000)
  }
  return out
}

/** Uneven wedge angles (degrees, sum 360) for a circle cut into `parts` pieces. */
export function unevenAngles(parts: number): number[] {
  // eighths are thin, so their big and small slices need a bigger gap to be seen
  const [lo, hi] = parts >= 8 ? [1, 3] : [1, 2.2]
  const w = shuffle(Array.from({ length: parts }, (_, i) => (i === 0 ? lo : i === 1 ? hi : pick([lo, hi]))))
  const total = w.reduce((s, x) => s + x, 0)
  const angles = w.map((x) => Math.round((x / total) * 360 * 10) / 10)
  angles[angles.length - 1] = Math.round((360 - angles.slice(0, -1).reduce((s, a) => s + a, 0)) * 10) / 10
  return angles
}

/** A way to cut the shape into `parts` pieces that are NOT equal (the classic non-examples). */
export function unequalCut(shape: PartsShape, parts: Unit): PartsCut {
  if (shape === 'circle') {
    // parallel straight cuts across a circle never make equal parts (except one cut through the middle)
    if (parts === 2) return pick<PartsCut>([{ kind: 'slices', at: [pick([0.28, 0.32, 0.68, 0.72])] }, { kind: 'wedges', parts: 2, angles: [130, 230], start: pick([0, 90]) }])
    if (parts === 4) return pick<PartsCut>([{ kind: 'slices', at: [0.25, 0.5, 0.75] }, { kind: 'wedges', parts: 4, angles: unevenAngles(4) }])
    return { kind: 'wedges', parts: 8, angles: unevenAngles(8) }
  }
  if (parts === 2) return { kind: pick(['cols', 'rows'] as const), at: [pick([0.3, 0.33, 0.67, 0.7])] }
  if (parts === 4) {
    return pick<PartsCut>([
      { kind: 'cols', at: unevenCuts(4) },
      { kind: 'grid', rows: 2, cols: 2, colAt: [pick([0.3, 0.7])] },
      { kind: 'grid', rows: 2, cols: 2, rowAt: [pick([0.3, 0.7])], colAt: [pick([0.3, 0.7])] },
    ])
  }
  return pick<PartsCut>([
    { kind: 'grid', rows: 2, cols: 4, colAt: unevenCuts(4) },
    { kind: 'grid', rows: 2, cols: 4, rowAt: [pick([0.3, 0.7])], colAt: unevenCuts(4) },
  ])
}

/** A random number in [min, max] different from `not`. */
export function randOther(min: number, max: number, not: number): number {
  const v = randInt(min, max - 1)
  return v >= not ? v + 1 : v
}
