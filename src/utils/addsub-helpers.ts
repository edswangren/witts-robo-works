/**
 * Helpers for the Grade 2 add/subtract and money templates (TEKS 2.4A–2.4D, 2.5A–2.5B):
 * kid names with pronouns, place-value digit helpers, integer-answer assembly, and two small figures
 * (ten frames and a stacked "vertical" sum or difference).
 *
 * Figures follow src/utils/svg.ts conventions: role="img" + aria-label, currentColor lines and text,
 * --figure-fill for shading, no <title>, RangeError on bad input.
 */
import { pick, shuffle } from './computation-helpers'
import { escapeXml } from './svg'
import type { GeneratedProblem } from '../templates/types'

export const MINUS = '−'

// ---------------------------------------------------------------------------
// Names
// ---------------------------------------------------------------------------

export interface Kid {
  name: string
  /** Subject pronoun, lower case: "he" / "she". */
  he: string
  /** Possessive / object pronoun, lower case: "his" / "her". */
  his: string
  him: string
}

const KID_LIST: Kid[] = [
  ...['Mia', 'Ava', 'Zoe', 'Lily', 'Sofia', 'Priya', 'Camila', 'Maya', 'Nora', 'Ruby'].map((name) => ({ name, he: 'she', his: 'her', him: 'her' })),
  ...['Leo', 'Diego', 'Mateo', 'Jalen', 'Eli', 'Noah', 'Owen', 'Sam', 'Theo', 'Max'].map((name) => ({ name, he: 'he', his: 'his', him: 'him' })),
]
const WITT: Kid = { name: 'Witt', he: 'he', his: 'his', him: 'him' }

/** `n` different kids. Witt shows up often since the app is his. */
export function kids(n: number): Kid[] {
  const pool = shuffle(KID_LIST)
  if (Math.random() < 0.3) pool.unshift(WITT)
  return pool.slice(0, n)
}

export function kid(): Kid {
  return kids(1)[0]
}

/** "He" from "he". */
export function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

// ---------------------------------------------------------------------------
// Numbers
// ---------------------------------------------------------------------------

export function ones(n: number): number {
  return n % 10
}

export function tens(n: number): number {
  return Math.floor(n / 10) % 10
}

export function hundreds(n: number): number {
  return Math.floor(n / 100) % 10
}

/** Whole number with a comma at 1,000 or more. */
export function fmt(n: number): string {
  return n.toLocaleString('en-US')
}

/** True when adding the numbers needs a regroup in the ones (or tens) place. */
export function addRegroups(nums: readonly number[]): boolean {
  const o = nums.reduce((s, n) => s + ones(n), 0)
  const t = nums.reduce((s, n) => s + tens(n), 0) + Math.floor(o / 10)
  return o >= 10 || t >= 10
}

/** True when a − b needs a trade in the ones or tens place. */
export function subRegroups(a: number, b: number): boolean {
  return ones(a) < ones(b) || tens(a) < tens(b)
}

/** Answer forms a kid might type for a number of cents: "40¢", "40 cents", "40c". */
export function centsForms(c: number): string[] {
  return [`${c}¢`, `${c} cents`, `${c}c`]
}

/** Integer-answer problem with the required hint and worked check. */
export function intProblem(
  questionText: string,
  answer: number,
  hint: string,
  checkWork: string,
  extra: { figureSvg?: string; speak?: string; acceptableAnswers?: string[] } = {},
): GeneratedProblem {
  return {
    questionText,
    correctAnswer: fmt(answer),
    answerFormat: 'integer',
    hint,
    checkWork,
    ...(extra.figureSvg ? { figureSvg: extra.figureSvg } : {}),
    ...(extra.speak ? { speak: extra.speak } : {}),
    ...(extra.acceptableAnswers?.length ? { acceptableAnswers: extra.acceptableAnswers } : {}),
  }
}

/** Random element helper re-exported so template files import one helper module. */
export { pick, shuffle }

// ---------------------------------------------------------------------------
// Figures
// ---------------------------------------------------------------------------

const FONT = 'font-family="system-ui, sans-serif"'

function r(n: number): number {
  return Math.round(n * 100) / 100
}

function assert(cond: boolean, msg: string): asserts cond {
  if (!cond) throw new RangeError(msg)
}

function svg(width: number, height: number, ariaLabel: string, body: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r(width)} ${r(height)}" width="${r(width)}" height="${r(height)}" ` +
    `role="img" aria-label="${escapeXml(ariaLabel)}">${body}</svg>`
  )
}

function text(x: number, y: number, content: string, size: number, weight = 'bold'): string {
  return `<text x="${r(x)}" y="${r(y)}" font-size="${size}" text-anchor="middle" fill="currentColor" ${FONT} font-weight="${weight}">${escapeXml(content)}</text>`
}

export interface TenFrame {
  /** Solid counters, filled first (0..10). */
  solid: number
  /** Open (hollow) counters, after the solid ones. solid + hollow ≤ 10. */
  hollow?: number
}

export interface TenFramesOptions {
  /** 1 or 2 frames, side by side. */
  frames: readonly TenFrame[]
  ariaLabel?: string
}

/**
 * Ten frames (2 rows of 5). Solid counters fill the top row first, then hollow counters follow,
 * so "7 + 2" shows 7 solid and 2 open dots, and "how many more make 10?" shows the empty boxes.
 */
export function tenFrames({ frames, ariaLabel }: TenFramesOptions): string {
  assert(frames.length >= 1 && frames.length <= 2, `tenFrames: need 1 or 2 frames (got ${frames.length})`)
  for (const f of frames) {
    const h = f.hollow ?? 0
    assert(Number.isInteger(f.solid) && Number.isInteger(h) && f.solid >= 0 && h >= 0 && f.solid + h <= 10, 'tenFrames: each frame holds 0..10 counters')
  }
  const cell = 30
  const pad = 8
  const gap = 18
  const frameW = cell * 5
  const W = pad * 2 + frames.length * frameW + (frames.length - 1) * gap
  const H = pad * 2 + cell * 2
  let body = ''
  frames.forEach((f, fi) => {
    const x0 = pad + fi * (frameW + gap)
    body += `<rect x="${x0}" y="${pad}" width="${frameW}" height="${cell * 2}" fill="none" stroke="currentColor" stroke-width="2.5"/>`
    for (let k = 1; k < 5; k++) body += `<line x1="${x0 + k * cell}" y1="${pad}" x2="${x0 + k * cell}" y2="${pad + cell * 2}" stroke="currentColor" stroke-width="1.5"/>`
    body += `<line x1="${x0}" y1="${pad + cell}" x2="${x0 + frameW}" y2="${pad + cell}" stroke="currentColor" stroke-width="1.5"/>`
    const total = f.solid + (f.hollow ?? 0)
    for (let i = 0; i < total; i++) {
      const cx = x0 + (i % 5) * cell + cell / 2
      const cy = pad + Math.floor(i / 5) * cell + cell / 2
      body += i < f.solid
        ? `<circle cx="${r(cx)}" cy="${r(cy)}" r="10" fill="currentColor"/>`
        : `<circle cx="${r(cx)}" cy="${r(cy)}" r="9" fill="none" stroke="currentColor" stroke-width="2.5"/>`
    }
  })
  return svg(W, H, ariaLabel ?? `${frames.length === 1 ? 'A ten frame' : 'Two ten frames'} with counters`, body)
}

export interface VerticalMathOptions {
  /** 2..4 whole numbers (0..999), top to bottom. Subtraction takes exactly 2, the bigger on top. */
  numbers: readonly number[]
  op: '+' | '−'
  ariaLabel?: string
}

/**
 * A stacked problem the way Witt's class writes it: numbers lined up by place, the sign on the last row,
 * a line, and an empty answer space. No answer is drawn.
 */
export function verticalMath({ numbers, op, ariaLabel }: VerticalMathOptions): string {
  assert(numbers.length >= 2 && numbers.length <= 4, `verticalMath: need 2..4 numbers (got ${numbers.length})`)
  assert(numbers.every((n) => Number.isInteger(n) && n >= 0 && n <= 999), 'verticalMath: numbers must be whole, 0..999')
  assert(op === '+' || numbers.length === 2, 'verticalMath: subtraction takes 2 numbers')
  assert(op === '+' || numbers[0] >= numbers[1], 'verticalMath: put the bigger number on top')
  const result = op === '+' ? numbers.reduce((a, b) => a + b, 0) : numbers[0] - numbers[1]
  const cols = Math.max(...numbers.map((n) => String(n).length), String(result).length)
  const colW = 24
  const rowH = 36
  const size = 30
  const pad = 10
  const signW = 30
  const W = pad * 2 + signW + cols * colW
  const right = W - pad
  let body = ''
  numbers.forEach((n, i) => {
    const y = pad + (i + 1) * rowH - 8
    const digits = String(n).split('')
    digits.forEach((dg, k) => {
      const col = digits.length - 1 - k // 0 = ones
      body += text(right - col * colW - colW / 2, y, dg, size, 'normal')
    })
    if (i === numbers.length - 1) body += text(pad + signW / 2, y, op, size, 'normal')
  })
  const lineY = pad + numbers.length * rowH + 4
  body += `<line x1="${pad}" y1="${lineY}" x2="${right}" y2="${lineY}" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>`
  const H = lineY + rowH
  const word = op === '+' ? ' plus ' : ' minus '
  return svg(W, H, ariaLabel ?? `${numbers.join(word)}, written in a column`, body)
}

// ---------------------------------------------------------------------------
// Multiple choice
// ---------------------------------------------------------------------------

const squash = (s: string) => s.replace(/\s+/g, '').toLowerCase()

/**
 * Up to `n` distractors from `candidates`, in order, skipping any that match the answer or each other
 * (ignoring case and spaces). Candidates go best mistake first, so the strongest ones survive collisions.
 */
export function distractors(correct: string, candidates: readonly string[], n: number): string[] {
  const seen = new Set([squash(correct)])
  const out: string[] = []
  for (const c of candidates) {
    const k = squash(c)
    if (seen.has(k)) continue
    seen.add(k)
    out.push(c)
    if (out.length === n) break
  }
  return out
}

/** Multiple-choice problem (shuffled choices) with an optional spoken version and figure. */
export function mc(
  questionText: string,
  correct: string,
  wrong: readonly string[],
  extra: { hint: string; checkWork: string; figureSvg?: string; speak?: string },
): GeneratedProblem {
  const options = [correct, ...wrong]
  if (options.length < 2 || options.length > 5) throw new RangeError(`mc: need 2..5 options (got ${options.length})`)
  if (new Set(options.map(squash)).size !== options.length) throw new RangeError(`mc: duplicate options ${JSON.stringify(options)}`)
  return {
    questionText,
    correctAnswer: correct,
    answerFormat: 'multiple-choice',
    choices: shuffle(options),
    hint: extra.hint,
    checkWork: extra.checkWork,
    ...(extra.figureSvg ? { figureSvg: extra.figureSvg } : {}),
    ...(extra.speak ? { speak: extra.speak } : {}),
  }
}
