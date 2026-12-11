/**
 * Coin figures for TEKS 2.5A–2.5B (and any money item up to $1.00).
 *
 * Coins are told apart by size and label, never by color, so they read in black-and-white print:
 * dime smallest, then penny, nickel, quarter (the real order). Dimes and quarters get a ridged
 * (dashed) inner ring like their real edges; the penny gets the soft figure fill.
 *
 * Label modes:
 * - 'value'  — each coin shows its worth ("25¢"). Use for gentle items.
 * - 'letter' — each coin shows its first letter ("Q"), and a key under the coins names each letter
 *              ("Q = quarter"). Witt has to know what each coin is worth.
 *
 * Same conventions as src/utils/svg.ts: role="img" + aria-label, currentColor strokes and text,
 * --figure-fill for shading, no <title>, RangeError on bad input.
 */
import { escapeXml } from './svg'

export type CoinKind = 'penny' | 'nickel' | 'dime' | 'quarter'
export type CoinLabel = 'value' | 'letter'

export const COIN_VALUE: Record<CoinKind, number> = { penny: 1, nickel: 5, dime: 10, quarter: 25 }
export const COIN_KINDS: readonly CoinKind[] = ['quarter', 'dime', 'nickel', 'penny']

const PLURAL: Record<CoinKind, string> = { penny: 'pennies', nickel: 'nickels', dime: 'dimes', quarter: 'quarters' }

/** "1 dime", "3 pennies". */
export function coinCount(kind: CoinKind, n: number): string {
  return `${n} ${n === 1 ? kind : PLURAL[kind]}`
}

/** "2 quarters, 1 dime, and 3 pennies" (kinds in the order given, zero counts skipped). */
export function coinList(counts: Partial<Record<CoinKind, number>>, order: readonly CoinKind[] = COIN_KINDS): string {
  const parts = order.filter((k) => (counts[k] ?? 0) > 0).map((k) => coinCount(k, counts[k]!))
  if (parts.length <= 1) return parts.join('')
  if (parts.length === 2) return `${parts[0]} and ${parts[1]}`
  return `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]}`
}

/** Total value in cents. */
export function coinTotal(coins: readonly CoinKind[]): number {
  return coins.reduce((s, c) => s + COIN_VALUE[c], 0)
}

/** Count each kind: ['dime','dime','penny'] -> { dime: 2, penny: 1 }. */
export function countCoins(coins: readonly CoinKind[]): Partial<Record<CoinKind, number>> {
  const out: Partial<Record<CoinKind, number>> = {}
  for (const c of coins) out[c] = (out[c] ?? 0) + 1
  return out
}

/** Expand counts into a coin list, biggest value first. */
export function coinsFromCounts(counts: Partial<Record<CoinKind, number>>): CoinKind[] {
  return COIN_KINDS.flatMap((k) => Array<CoinKind>(counts[k] ?? 0).fill(k))
}

const RADIUS: Record<CoinKind, number> = { dime: 17, penny: 18.5, nickel: 20.5, quarter: 23 }
const LETTER: Record<CoinKind, string> = { penny: 'P', nickel: 'N', dime: 'D', quarter: 'Q' }
const RIDGED: Record<CoinKind, boolean> = { penny: false, nickel: false, dime: true, quarter: true }

const FILL = 'fill:var(--figure-fill,#bcd3f0)'
const FONT = 'font-family="system-ui, sans-serif"'
const W_MAX = 360
const PAD = 8
const GAP = 8
const ROW_H = RADIUS.quarter * 2
const KEY_H = 26

function r(n: number): number {
  return Math.round(n * 100) / 100
}

function assert(cond: boolean, msg: string): asserts cond {
  if (!cond) throw new RangeError(msg)
}

function text(x: number, y: number, content: string, size: number, anchor: 'start' | 'middle' | 'end' = 'middle', weight = 'bold'): string {
  return `<text x="${r(x)}" y="${r(y)}" font-size="${size}" text-anchor="${anchor}" fill="currentColor" ${FONT} font-weight="${weight}">${escapeXml(content)}</text>`
}

function svg(width: number, height: number, ariaLabel: string, body: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r(width)} ${r(height)}" width="${r(width)}" height="${r(height)}" ` +
    `role="img" aria-label="${escapeXml(ariaLabel)}">${body}</svg>`
  )
}

/** One coin centered at (cx, cy). */
export function coinShape(kind: CoinKind, cx: number, cy: number, label: CoinLabel): string {
  const rad = RADIUS[kind]
  const fill = kind === 'penny' ? `style="${FILL}"` : 'fill="none"'
  let s = `<circle cx="${r(cx)}" cy="${r(cy)}" r="${rad}" ${fill} stroke="currentColor" stroke-width="${kind === 'nickel' ? 3 : 2}"/>`
  if (RIDGED[kind]) {
    s += `<circle cx="${r(cx)}" cy="${r(cy)}" r="${rad - 2.5}" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="1.2 1.8"/>`
  }
  if (label === 'value') s += text(cx, cy + 4.5, `${COIN_VALUE[kind]}¢`, kind === 'dime' ? 12 : 13)
  else s += text(cx, cy + 6, LETTER[kind], 17)
  return s
}

/** "P = penny  D = dime" key under letter-labeled coins, for the kinds shown (biggest value first). */
function keyRow(kinds: readonly CoinKind[], y: number, width: number): string {
  const shown = COIN_KINDS.filter((k) => kinds.includes(k))
  const slot = Math.min(86, (width - PAD * 2) / shown.length)
  const x0 = (width - slot * shown.length) / 2
  return shown.map((k, i) => text(x0 + slot * i + slot / 2, y, `${LETTER[k]} = ${k}`, 13, 'middle', 'normal')).join('')
}

function describe(coins: readonly CoinKind[]): string {
  return `Coins: ${coinList(countCoins(coins))}`
}

/** Lay coins left to right in rows that wrap at the figure width. Returns centers and the used size. */
function flow(coins: readonly CoinKind[], x0: number, maxRight: number): { xs: number[]; rows: number[]; right: number; nRows: number } {
  const xs: number[] = []
  const rows: number[] = []
  let x = x0
  let row = 0
  let right = x0
  for (const c of coins) {
    const d = RADIUS[c] * 2
    if (x + d > maxRight && x > x0) {
      x = x0
      row++
    }
    xs.push(x + RADIUS[c])
    rows.push(row)
    x += d + GAP
    right = Math.max(right, x - GAP)
  }
  return { xs, rows, right, nRows: row + 1 }
}

export interface CoinSetOptions {
  /** Coins in drawing order (1..16). Sort biggest first for gentle items; shuffle for harder ones. */
  coins: readonly CoinKind[]
  label?: CoinLabel
  ariaLabel?: string
}

/**
 * A collection of coins in wrapping rows (up to 6 quarters across), with a letter key when label is 'letter'.
 * The default aria-label lists the coins by kind, never the total.
 */
export function coinSet({ coins, label = 'value', ariaLabel }: CoinSetOptions): string {
  assert(coins.length >= 1 && coins.length <= 16, `coinSet: need 1..16 coins (got ${coins.length})`)
  assert(coins.every((c) => c in COIN_VALUE), 'coinSet: unknown coin')
  const { xs, rows, right, nRows } = flow(coins, PAD, W_MAX - PAD)
  const keyW = label === 'letter' ? new Set(coins).size * 86 + PAD * 2 : 0
  const W = Math.min(W_MAX, Math.max(right + PAD, keyW))
  const shift = (W - (right + PAD)) / 2
  let body = ''
  coins.forEach((c, i) => {
    body += coinShape(c, xs[i] + shift, PAD + rows[i] * (ROW_H + GAP) + ROW_H / 2, label)
  })
  let H = PAD + nRows * (ROW_H + GAP) - GAP + PAD
  if (label === 'letter') {
    body += keyRow(coins, H + 12, W)
    H += KEY_H
  }
  return svg(W, H, ariaLabel ?? describe(coins), body)
}

export interface CoinGroupsOptions {
  /** 2..4 groups of 1..6 coins, drawn as rows labeled A, B, C, D. */
  groups: readonly (readonly CoinKind[])[]
  label?: CoinLabel
  ariaLabel?: string
}

/** Rows of coins labeled A, B, C, D for "Which group shows 60¢?" items (choices are the letters). */
export function coinGroups({ groups, label = 'letter', ariaLabel }: CoinGroupsOptions): string {
  assert(groups.length >= 2 && groups.length <= 4, `coinGroups: need 2..4 groups (got ${groups.length})`)
  assert(groups.every((g) => g.length >= 1 && g.length <= 6), 'coinGroups: each group needs 1..6 coins')
  const LABEL_W = 30
  const W = W_MAX
  let body = ''
  let y = PAD
  groups.forEach((g, gi) => {
    const cy = y + ROW_H / 2
    body += text(PAD + 8, cy + 6, String.fromCharCode(65 + gi), 18)
    const { xs } = flow(g, PAD + LABEL_W, W - PAD)
    g.forEach((c, i) => {
      body += coinShape(c, xs[i], cy, label)
    })
    y += ROW_H + GAP + 4
    if (gi < groups.length - 1) {
      body += `<line x1="${PAD}" y1="${r(y - GAP / 2 - 2)}" x2="${W - PAD}" y2="${r(y - GAP / 2 - 2)}" stroke="currentColor" stroke-width="1" stroke-dasharray="4 4"/>`
    }
  })
  let H = y - GAP - 4 + PAD
  if (label === 'letter') {
    body += keyRow(groups.flat(), H + 12, W)
    H += KEY_H
  }
  const desc = groups.map((g, i) => `Group ${String.fromCharCode(65 + i)}: ${coinList(countCoins(g))}.`).join(' ')
  return svg(W, H, ariaLabel ?? desc, body)
}
