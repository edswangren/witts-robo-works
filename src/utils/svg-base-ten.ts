/**
 * Base-ten block pictures (TEKS 2.2A, 2.7B) and paired-counter pictures for even and odd (TEKS 2.7A).
 * Same conventions as src/utils/svg.ts: a complete <svg> with role="img" and an aria-label, currentColor
 * lines, --figure-fill shading, no <title>, RangeError on bad input. Default aria-labels never say how many
 * blocks or counters there are, since that is usually the question.
 */
import { escapeXml } from './svg'

const FILL = 'fill:var(--figure-fill,#93c5fd)'
const MAX_W = 360
const PAD = 10

function r(n: number): number {
  return Math.round(n * 100) / 100
}

function svgDoc(width: number, height: number, ariaLabel: string, body: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r(width)} ${r(height)}" width="${r(width)}" height="${r(height)}" ` +
    `role="img" aria-label="${escapeXml(ariaLabel)}">${body}</svg>`
  )
}

function assert(cond: boolean, msg: string): asserts cond {
  if (!cond) throw new RangeError(msg)
}

const isCount = (n: number, max: number) => Number.isInteger(n) && n >= 0 && n <= max

function rect(x: number, y: number, w: number, h: number, style: string, sw = 1.5): string {
  return `<rect x="${r(x)}" y="${r(y)}" width="${r(w)}" height="${r(h)}" style="${style}" stroke="currentColor" stroke-width="${sw}"/>`
}

/** Thin grid lines inside a block (cells are still visible when printed in black and white). */
function gridPath(d: string): string {
  return `<path d="${d}" fill="none" stroke="currentColor" stroke-width="0.6" stroke-opacity="0.7"/>`
}

// ---------------------------------------------------------------------------
// Base-ten blocks
// ---------------------------------------------------------------------------

export interface BaseTenCounts {
  /** Thousand cubes, 0..1. */
  thousands?: number
  /** Hundred flats, 0..12. */
  hundreds?: number
  /** Ten rods, 0..20. */
  tens?: number
  /** Ones cubes, 0..20. */
  ones?: number
}

export interface BaseTenBlocksOptions extends BaseTenCounts {
  ariaLabel?: string
}

const CELL = 6 // one small square on a flat or rod
const FLAT = CELL * 10 // 60
const ROD_W = 11
const ONE = 10
const CUBE_FACE = 60
const CUBE_DEPTH = 14

interface Item {
  kind: 'th' | 'h' | 't' | 'o'
  w: number
  h: number
  draw: (x: number, y: number) => string
  gapAfter: number
}

function flat(x: number, y: number): string {
  let d = ''
  for (let i = 1; i < 10; i++) {
    d += `M${r(x + i * CELL)} ${r(y)}V${r(y + FLAT)}M${r(x)} ${r(y + i * CELL)}H${r(x + FLAT)}`
  }
  return rect(x, y, FLAT, FLAT, FILL) + gridPath(d) + rect(x, y, FLAT, FLAT, 'fill:none', 1.8)
}

function rod(x: number, y: number): string {
  let d = ''
  for (let i = 1; i < 10; i++) d += `M${r(x)} ${r(y + i * CELL)}H${r(x + ROD_W)}`
  return rect(x, y, ROD_W, FLAT, FILL) + gridPath(d) + rect(x, y, ROD_W, FLAT, 'fill:none', 1.8)
}

function oneCube(x: number, y: number): string {
  return rect(x, y, ONE, ONE, FILL, 1.6)
}

/** A thousand cube drawn as a front face (10 by 10 grid) with a top and a side. */
function thousandCube(x: number, y: number): string {
  const fx = x
  const fy = y + CUBE_DEPTH
  const s = CUBE_FACE
  const dd = CUBE_DEPTH
  const top = `M${r(fx)} ${r(fy)}L${r(fx + dd)} ${r(fy - dd)}H${r(fx + s + dd)}L${r(fx + s)} ${r(fy)}Z`
  const side = `M${r(fx + s)} ${r(fy)}L${r(fx + s + dd)} ${r(fy - dd)}V${r(fy + s - dd)}L${r(fx + s)} ${r(fy + s)}Z`
  let grid = ''
  const step = s / 10
  for (let i = 1; i < 10; i++) {
    grid += `M${r(fx + i * step)} ${r(fy)}V${r(fy + s)}M${r(fx)} ${r(fy + i * step)}H${r(fx + s)}`
    // lines on the top and side faces
    grid += `M${r(fx + i * step)} ${r(fy)}l${dd} ${-dd}`
    grid += `M${r(fx + s)} ${r(fy + i * step)}l${dd} ${-dd}`
  }
  return (
    `<path d="${top}" style="${FILL}" fill-opacity="0.6" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>` +
    `<path d="${side}" style="${FILL}" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>` +
    rect(fx, fy, s, s, FILL) +
    gridPath(grid) +
    `<path d="${top}${side}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>` +
    rect(fx, fy, s, s, 'fill:none', 1.8)
  )
}

function checkCounts({ thousands = 0, hundreds = 0, tens = 0, ones = 0 }: BaseTenCounts, who: string): void {
  assert(isCount(thousands, 1), `${who}: thousands must be 0..1 (got ${thousands})`)
  assert(isCount(hundreds, 12), `${who}: hundreds must be 0..12 (got ${hundreds})`)
  assert(isCount(tens, 20), `${who}: tens must be 0..20 (got ${tens})`)
  assert(isCount(ones, 20), `${who}: ones must be 0..20 (got ${ones})`)
  assert(thousands + hundreds + tens + ones > 0, `${who}: need at least one block`)
}

function items({ thousands = 0, hundreds = 0, tens = 0, ones = 0 }: BaseTenCounts): Item[] {
  const out: Item[] = []
  const GROUP = 18
  for (let i = 0; i < thousands; i++) out.push({ kind: 'th', w: CUBE_FACE + CUBE_DEPTH, h: CUBE_FACE + CUBE_DEPTH, draw: thousandCube, gapAfter: 8 })
  for (let i = 0; i < hundreds; i++) out.push({ kind: 'h', w: FLAT, h: FLAT, draw: flat, gapAfter: 7 })
  for (let i = 0; i < tens; i++) out.push({ kind: 't', w: ROD_W, h: FLAT, draw: rod, gapAfter: (i + 1) % 5 === 0 ? 9 : 4 })
  // ones stand in columns of 5, so 5 and 10 are easy to see
  for (let c = 0; c * 5 < ones; c++) {
    const n = Math.min(5, ones - c * 5)
    out.push({
      kind: 'o',
      w: ONE,
      h: FLAT,
      draw: (x, y) => Array.from({ length: n }, (_, k) => oneCube(x, y + FLAT - ONE - k * (ONE + (FLAT - 5 * ONE) / 4))).join(''),
      gapAfter: c % 2 === 0 ? 4 : 9,
    })
  }
  // a wider gap between kinds of blocks
  for (let i = 0; i < out.length - 1; i++) {
    if (out[i].kind !== out[i + 1].kind) out[i].gapAfter = GROUP
  }
  return out
}

/** Lay out blocks left to right, wrapping into rows; returns the markup and its size. */
function layout(counts: BaseTenCounts, x0: number, y0: number, maxW: number): { body: string; w: number; h: number } {
  const list = items(counts)
  const rowH = Math.max(...list.map((it) => it.h))
  const rowGap = 12
  let x = x0
  let y = y0
  let right = x0
  let body = ''
  const groupW = (from: number) => {
    let w = 0
    for (let j = from; j < list.length && list[j].kind === list[from].kind; j++) w += list[j].w + (j > from ? list[j - 1].gapAfter : 0)
    return w
  }
  list.forEach((it, i) => {
    // start a kind of block on a new row when it would fit there but not here; otherwise wrap block by block
    const firstOfKind = i === 0 || list[i - 1].kind !== it.kind
    const wrapGroup = firstOfKind && x > x0 && x + groupW(i) > x0 + maxW && groupW(i) <= maxW
    if (wrapGroup || (x + it.w > x0 + maxW && x > x0)) {
      x = x0
      y += rowH + rowGap
    }
    // bottoms line up within a row (the thousand cube is a little taller)
    body += it.draw(x, y + rowH - it.h)
    right = Math.max(right, x + it.w)
    x += it.w + (i < list.length - 1 ? list[i].gapAfter : 0)
  })
  return { body, w: right - x0, h: y + rowH - y0 }
}

/**
 * Base-ten blocks: a thousand cube, hundred flats (10 by 10), ten rods, and ones cubes in columns of 5.
 * Counts may be "regrouped" (e.g. 14 tens) to show a number another way.
 */
export function baseTenBlocks(opts: BaseTenBlocksOptions): string {
  checkCounts(opts, 'baseTenBlocks')
  const { body, w, h } = layout(opts, PAD, PAD, MAX_W - 2 * PAD)
  return svgDoc(w + 2 * PAD, h + 2 * PAD, opts.ariaLabel ?? 'Base-ten blocks', body)
}

/**
 * Two to four block pictures stacked and lettered A, B, C, D (for "Which blocks show 342?").
 */
export function baseTenChoices(panels: BaseTenCounts[], ariaLabel?: string): string {
  assert(panels.length >= 2 && panels.length <= 4, `baseTenChoices: 2..4 panels (got ${panels.length})`)
  panels.forEach((p) => checkCounts(p, 'baseTenChoices'))
  const letterW = 30
  let y = 8
  let body = ''
  panels.forEach((p, i) => {
    if (i > 0) {
      body += `<line x1="${PAD}" y1="${r(y)}" x2="${MAX_W - PAD}" y2="${r(y)}" stroke="currentColor" stroke-opacity="0.35" stroke-width="1"/>`
      y += 10
    }
    const part = layout(p, PAD + letterW, y, MAX_W - 2 * PAD - letterW)
    body += `<text x="${PAD + 9}" y="${r(y + part.h / 2 + 6)}" font-size="18" font-weight="bold" text-anchor="middle" fill="currentColor" font-family="system-ui, sans-serif">${String.fromCharCode(65 + i)}</text>`
    body += part.body
    y += part.h + 10
  })
  return svgDoc(MAX_W, y, ariaLabel ?? `${panels.length} pictures of base-ten blocks labeled A to ${String.fromCharCode(64 + panels.length)}`, body)
}

// ---------------------------------------------------------------------------
// Counters for even and odd (drawn as hex nuts)
// ---------------------------------------------------------------------------

export interface PairCountersOptions {
  /** How many counters, 1..40. */
  count: number
  /**
   * 'pairs': two rows, partners stacked in columns with a ring around each pair, so a leftover shows.
   * 'rows': rows of 10 (5, a gap, 5), not paired; the child pairs them up.
   */
  layout: 'pairs' | 'rows'
  ariaLabel?: string
}

const NUT_R = 6.5

function nut(cx: number, cy: number, k: number): string {
  const R = NUT_R * k
  const pts = Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i + Math.PI / 6
    return `${r(cx + R * Math.cos(a))},${r(cy + R * Math.sin(a))}`
  }).join(' ')
  return `<polygon points="${pts}" style="${FILL}" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>` +
    `<circle cx="${r(cx)}" cy="${r(cy)}" r="${r(2.4 * k)}" fill="none" stroke="currentColor" stroke-width="1.3"/>`
}

/** Hex-nut counters for even/odd pictures. Small counts are drawn bigger. */
export function pairCounters({ count, layout: mode, ariaLabel }: PairCountersOptions): string {
  assert(Number.isInteger(count) && count >= 1 && count <= 40, `pairCounters: count must be 1..40 (got ${count})`)
  let body = ''
  let w: number
  let h: number
  if (mode === 'pairs') {
    const cols = Math.ceil(count / 2)
    const k = cols <= 12 ? 1.3 : 1
    const R = NUT_R * k
    const step = 15 * k
    const extra = 8 // wider gap after every 5 pairs
    const colX = (c: number) => PAD + 4 + R + c * step + Math.floor(c / 5) * extra
    const y1 = PAD + 4 + R
    const y2 = y1 + 17 * k
    for (let c = 0; c < cols; c++) {
      const x = colX(c)
      if (2 * c + 1 < count) {
        body += `<rect x="${r(x - R - 2.5)}" y="${r(y1 - R - 2.5)}" width="${r(2 * R + 5)}" height="${r(y2 - y1 + 2 * R + 5)}" rx="${r(R + 1)}" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="3 2"/>`
        body += nut(x, y1, k) + nut(x, y2, k)
      } else {
        body += nut(x, y1, k)
      }
    }
    w = colX(cols - 1) + R + 4 + PAD
    h = y2 + R + 4 + PAD
  } else {
    const k = 1.3
    const R = NUT_R * k
    const per = Math.min(10, count)
    const rows = Math.ceil(count / 10)
    const colX = (c: number) => PAD + R + 2 + c * 17 * k + (c >= 5 ? 12 : 0)
    const rowY = (j: number) => PAD + R + 2 + j * 19 * k
    for (let i = 0; i < count; i++) body += nut(colX(i % 10), rowY(Math.floor(i / 10)), k)
    w = colX(per - 1) + R + 2 + PAD
    h = rowY(rows - 1) + R + 2 + PAD
  }
  return svgDoc(w, h, ariaLabel ?? (mode === 'pairs' ? 'Nuts set out in pairs' : 'Rows of nuts'), body)
}
