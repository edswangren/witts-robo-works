/**
 * Figure builders for Grade 2 fractions (TEKS 2.3) and equal groups (TEKS 2.6):
 * - shapes (circle, rectangle, square) cut into equal or unequal parts, some parts shaded
 * - equal-group pictures (boxes of bolts, robots with wheels, rings of dots) and "share these" piles
 *
 * Conventions match src/utils/svg*.ts: complete <svg> with role="img" + aria-label, currentColor strokes,
 * --figure-fill shading, no <title>, RangeError on bad input. Builders that return a `Drawing` can go into
 * lettered panels with `panels()` from svg-geometry.
 */
import { FIG_FILL, figAssert, rd, svgRoot, svgText, type Drawing } from './svg-geometry'

// ---------------------------------------------------------------------------
// Shapes cut into parts
// ---------------------------------------------------------------------------

export type PartsShape = 'circle' | 'rect' | 'square'

/**
 * How a shape is cut. Positions (`at`) are fractions of the width/height/diameter, strictly increasing in (0, 1).
 * - wedges: circle only; slices from the center. `angles` (degrees, sum 360) default to equal; `start` rotates
 *   the first cut (0 = straight up).
 * - slices: circle only; straight up-and-down cuts at `at` across the diameter (not through the center unless 0.5).
 * - cols / rows: rect or square; cuts at `at` (default: `parts` equal strips).
 * - grid: rect or square; `rows` x `cols` cells, optional uneven `rowAt` / `colAt`.
 * - diag: rect or square; one corner-to-corner cut (two equal halves).
 * - x: square only; both diagonals (four equal fourths).
 * - star: square only; both diagonals plus the middle cross (eight equal eighths).
 */
export type PartsCut =
  | { kind: 'wedges'; parts: number; angles?: number[]; start?: number }
  | { kind: 'slices'; at: number[] }
  | { kind: 'cols'; parts?: number; at?: number[] }
  | { kind: 'rows'; parts?: number; at?: number[] }
  | { kind: 'grid'; rows: number; cols: number; rowAt?: number[]; colAt?: number[] }
  | { kind: 'diag' }
  | { kind: 'x' }
  | { kind: 'star' }

export interface PartsShapeOptions {
  shape: PartsShape
  cut: PartsCut
  /** How many parts to shade (the first n, in reading/clockwise order) or exactly which part indexes. */
  shaded?: number | number[]
  /** Scale factor for the drawing (default 1: circle 140 across, rect 190x100, square 130). */
  scale?: number
}

const SIZES: Record<PartsShape, [number, number]> = { circle: [140, 140], rect: [190, 100], square: [130, 130] }
const PAD = 4
const toRad = (deg: number) => (deg * Math.PI) / 180

function evenCuts(parts: number): number[] {
  return Array.from({ length: parts - 1 }, (_, i) => (i + 1) / parts)
}

function checkCuts(at: number[], what: string): void {
  figAssert(at.length >= 1 && at.length <= 11, `${what}: need 1..11 cuts`)
  at.forEach((v, i) => {
    figAssert(Number.isFinite(v) && v > 0 && v < 1, `${what}: cut positions must be in (0, 1)`)
    if (i > 0) figAssert(v > at[i - 1] + 0.02, `${what}: cut positions must increase`)
  })
}

const poly = (pts: [number, number][]) => `M${pts.map(([x, y]) => `${rd(x)} ${rd(y)}`).join(' L')} Z`

/** Piece outlines (SVG path data) for a shape and cut, in the shape's own box at (PAD, PAD). */
export function shapePieces(shape: PartsShape, cut: PartsCut, scale = 1): { pieces: string[]; outline: string; w: number; h: number } {
  figAssert(scale > 0.2 && scale <= 2, 'shapePieces: scale out of range')
  const [bw, bh] = SIZES[shape]
  const W = bw * scale
  const H = bh * scale
  const x0 = PAD
  const y0 = PAD
  const pieces: string[] = []
  let outline: string

  if (shape === 'circle') {
    const R = W / 2
    const cx = x0 + R
    const cy = y0 + R
    outline = `<circle cx="${rd(cx)}" cy="${rd(cy)}" r="${rd(R)}" fill="none" stroke="currentColor" stroke-width="3"/>`
    if (cut.kind === 'wedges') {
      figAssert(Number.isInteger(cut.parts) && cut.parts >= 2 && cut.parts <= 12, 'shapePieces: wedges parts must be 2..12')
      const angles = cut.angles ?? Array.from({ length: cut.parts }, () => 360 / cut.parts)
      figAssert(angles.length === cut.parts, 'shapePieces: angles must have one entry per part')
      figAssert(angles.every((a) => a > 5 && a < 360), 'shapePieces: wedge angles must be 5..360')
      figAssert(Math.abs(angles.reduce((s, a) => s + a, 0) - 360) < 1e-6, 'shapePieces: wedge angles must add to 360')
      // 0 degrees = straight up, increasing clockwise on screen.
      const P = (deg: number): [number, number] => [cx + R * Math.sin(toRad(deg)), cy - R * Math.cos(toRad(deg))]
      let a = cut.start ?? 0
      for (const span of angles) {
        const [x1, y1] = P(a)
        const [x2, y2] = P(a + span)
        pieces.push(`M${rd(cx)} ${rd(cy)} L${rd(x1)} ${rd(y1)} A${rd(R)} ${rd(R)} 0 ${span > 180 ? 1 : 0} 1 ${rd(x2)} ${rd(y2)} Z`)
        a += span
      }
    } else if (cut.kind === 'slices') {
      checkCuts(cut.at, 'shapePieces slices')
      const xs = [0, ...cut.at, 1].map((f) => x0 + f * W)
      const half = (x: number) => Math.sqrt(Math.max(0, R * R - (x - cx) ** 2))
      for (let i = 0; i < xs.length - 1; i++) {
        const a = xs[i]
        const b = xs[i + 1]
        const ha = half(a)
        const hb = half(b)
        // left edge down, bottom arc to the right, right edge up, top arc back to the left
        pieces.push(
          `M${rd(a)} ${rd(cy - ha)} L${rd(a)} ${rd(cy + ha)} A${rd(R)} ${rd(R)} 0 0 0 ${rd(b)} ${rd(cy + hb)} ` +
          `L${rd(b)} ${rd(cy - hb)} A${rd(R)} ${rd(R)} 0 0 0 ${rd(a)} ${rd(cy - ha)} Z`,
        )
      }
    } else {
      throw new RangeError(`shapePieces: a circle can't be cut with "${cut.kind}"`)
    }
  } else {
    outline = `<rect x="${rd(x0)}" y="${rd(y0)}" width="${rd(W)}" height="${rd(H)}" fill="none" stroke="currentColor" stroke-width="3"/>`
    const cell = (xa: number, xb: number, ya: number, yb: number) =>
      poly([[x0 + xa * W, y0 + ya * H], [x0 + xb * W, y0 + ya * H], [x0 + xb * W, y0 + yb * H], [x0 + xa * W, y0 + yb * H]])
    const C: [number, number] = [x0 + W / 2, y0 + H / 2]
    const TL: [number, number] = [x0, y0]
    const TR: [number, number] = [x0 + W, y0]
    const BR: [number, number] = [x0 + W, y0 + H]
    const BL: [number, number] = [x0, y0 + H]
    const mid = (p: [number, number], q: [number, number]): [number, number] => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
    switch (cut.kind) {
      case 'cols':
      case 'rows': {
        const at = cut.at ?? evenCuts(cut.parts ?? 2)
        checkCuts(at, `shapePieces ${cut.kind}`)
        const edges = [0, ...at, 1]
        for (let i = 0; i < edges.length - 1; i++) {
          pieces.push(cut.kind === 'cols' ? cell(edges[i], edges[i + 1], 0, 1) : cell(0, 1, edges[i], edges[i + 1]))
        }
        break
      }
      case 'grid': {
        figAssert(Number.isInteger(cut.rows) && Number.isInteger(cut.cols) && cut.rows >= 1 && cut.cols >= 1 && cut.rows * cut.cols <= 16 && cut.rows * cut.cols >= 2, 'shapePieces: grid must have 2..16 cells')
        const ra = cut.rowAt ?? evenCuts(cut.rows)
        const ca = cut.colAt ?? evenCuts(cut.cols)
        if (cut.rows > 1) checkCuts(ra, 'shapePieces grid rows')
        if (cut.cols > 1) checkCuts(ca, 'shapePieces grid cols')
        figAssert(ra.length === cut.rows - 1 && ca.length === cut.cols - 1, 'shapePieces: grid cut counts must match rows/cols')
        const re = [0, ...ra, 1]
        const ce = [0, ...ca, 1]
        for (let rI = 0; rI < cut.rows; rI++) for (let cI = 0; cI < cut.cols; cI++) pieces.push(cell(ce[cI], ce[cI + 1], re[rI], re[rI + 1]))
        break
      }
      case 'diag':
        pieces.push(poly([TL, TR, BR]), poly([TL, BR, BL]))
        break
      case 'x':
        figAssert(shape === 'square', 'shapePieces: "x" cut is for squares only')
        pieces.push(poly([TL, TR, C]), poly([TR, BR, C]), poly([BR, BL, C]), poly([BL, TL, C]))
        break
      case 'star': {
        figAssert(shape === 'square', 'shapePieces: "star" cut is for squares only')
        const T = mid(TL, TR)
        const Rm = mid(TR, BR)
        const B = mid(BR, BL)
        const L = mid(BL, TL)
        pieces.push(poly([T, TR, C]), poly([TR, Rm, C]), poly([Rm, BR, C]), poly([BR, B, C]), poly([B, BL, C]), poly([BL, L, C]), poly([L, TL, C]), poly([TL, T, C]))
        break
      }
      default:
        throw new RangeError(`shapePieces: a ${shape} can't be cut with "${cut.kind}"`)
    }
  }
  return { pieces, outline, w: W + 2 * PAD, h: H + 2 * PAD }
}

/** A shape cut into parts as a Drawing (for rows of shapes or lettered panels). */
export function partsDrawing({ shape, cut, shaded = 0, scale = 1 }: PartsShapeOptions): Drawing {
  const { pieces, outline, w, h } = shapePieces(shape, cut, scale)
  const on = new Set<number>()
  if (Array.isArray(shaded)) {
    for (const i of shaded) {
      figAssert(Number.isInteger(i) && i >= 0 && i < pieces.length, `partsDrawing: shaded index ${i} out of range`)
      on.add(i)
    }
  } else {
    figAssert(Number.isInteger(shaded) && shaded >= 0 && shaded <= pieces.length, `partsDrawing: shaded must be 0..${pieces.length}`)
    for (let i = 0; i < shaded; i++) on.add(i)
  }
  let body = ''
  pieces.forEach((d, i) => {
    body += `<path d="${d}" style="${on.has(i) ? FIG_FILL : 'fill:none'}" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>`
  })
  body += outline
  return { w, h, body }
}

export interface ShapeRowOptions {
  /** One or more drawings, placed left to right (wrapping is not supported; keep it to 1..4). */
  drawings: Drawing[]
  /** Optional caption under each drawing (e.g. "Witt", "A"). */
  labels?: string[]
  ariaLabel: string
  gap?: number
}

/** Drawings side by side, centered, scaled down together if they don't fit 360 wide. */
export function shapeRow({ drawings, labels, ariaLabel, gap = 24 }: ShapeRowOptions): string {
  figAssert(drawings.length >= 1 && drawings.length <= 4, 'shapeRow: need 1..4 drawings')
  figAssert(!labels || labels.length === drawings.length, 'shapeRow: one label per drawing')
  const W = 360
  const natural = drawings.reduce((s, d) => s + d.w, 0) + gap * (drawings.length - 1)
  const s = Math.min(1, (W - 8) / natural)
  const maxH = Math.max(...drawings.map((d) => d.h)) * s
  const labelH = labels ? 24 : 0
  let x = (W - natural * s) / 2
  let body = ''
  drawings.forEach((d, i) => {
    const y = (maxH - d.h * s) / 2 + 4
    body += `<g transform="translate(${rd(x)} ${rd(y)})${s < 1 ? ` scale(${rd(s * 1000) / 1000})` : ''}">${d.body}</g>`
    if (labels) body += svgText(x + (d.w * s) / 2, maxH + 4 + 14, labels[i], { size: 15, weight: 'bold' })
    x += (d.w + gap) * s
  })
  return svgRoot(W, maxH + 8 + labelH, ariaLabel, body)
}

/** One shape cut into parts as a complete figure. Default aria-label names the shape only (no part count). */
export function partsFigure(opts: PartsShapeOptions & { ariaLabel?: string; label?: string }): string {
  const d = partsDrawing(opts)
  const name = opts.shape === 'rect' ? 'rectangle' : opts.shape
  const shaded = Array.isArray(opts.shaded) ? opts.shaded.length : opts.shaded ?? 0
  return shapeRow({
    drawings: [d],
    labels: opts.label ? [opts.label] : undefined,
    ariaLabel: opts.ariaLabel ?? `A ${name} cut into parts${shaded ? ', some parts shaded' : ''}`,
  })
}

// ---------------------------------------------------------------------------
// Equal groups
// ---------------------------------------------------------------------------

export type GroupItem = 'bolt' | 'gear' | 'battery' | 'dot' | 'wheel'
export type GroupContainer = 'box' | 'ring' | 'robot'

const ITEM = 22 // cell size for one item

/** One small item centered at (x, y). */
export function itemIcon(item: GroupItem, x: number, y: number): string {
  const sw = 'stroke="currentColor" stroke-width="1.6"'
  switch (item) {
    case 'bolt': {
      // hex nut with a hole
      const pts = Array.from({ length: 6 }, (_, k) => {
        const a = toRad(60 * k + 30)
        return `${rd(x + 8 * Math.cos(a))} ${rd(y + 8 * Math.sin(a))}`
      })
      return `<path d="M${pts.join(' L')} Z" style="${FIG_FILL}" ${sw}/><circle cx="${rd(x)}" cy="${rd(y)}" r="3" fill="none" ${sw}/>`
    }
    case 'gear': {
      let teeth = ''
      for (let k = 0; k < 8; k++) {
        const a = toRad(45 * k)
        teeth += `<line x1="${rd(x + 6 * Math.cos(a))}" y1="${rd(y + 6 * Math.sin(a))}" x2="${rd(x + 9.5 * Math.cos(a))}" y2="${rd(y + 9.5 * Math.sin(a))}" stroke="currentColor" stroke-width="3"/>`
      }
      return `${teeth}<circle cx="${rd(x)}" cy="${rd(y)}" r="6.5" style="${FIG_FILL}" ${sw}/><circle cx="${rd(x)}" cy="${rd(y)}" r="2" fill="currentColor"/>`
    }
    case 'battery':
      return `<rect x="${rd(x - 5)}" y="${rd(y - 7)}" width="10" height="16" rx="2" style="${FIG_FILL}" ${sw}/><rect x="${rd(x - 2.5)}" y="${rd(y - 10)}" width="5" height="3" fill="currentColor"/>`
    case 'wheel':
      return `<circle cx="${rd(x)}" cy="${rd(y)}" r="8" style="${FIG_FILL}" stroke="currentColor" stroke-width="2.5"/><circle cx="${rd(x)}" cy="${rd(y)}" r="2.5" fill="currentColor"/>`
    case 'dot':
      return `<circle cx="${rd(x)}" cy="${rd(y)}" r="7" style="${FIG_FILL}" ${sw}/>`
  }
}

/** Columns for laying out n items in a little block: 1,2,3,2,3,3,4,4,3,5 for n = 1..10. */
export function itemCols(n: number): number {
  return [1, 1, 2, 3, 2, 3, 3, 4, 4, 3, 5][n] ?? 5
}

/** One group (a box, a ring, or a robot) holding `count` items, as a Drawing. */
export function groupDrawing(container: GroupContainer, item: GroupItem, count: number): Drawing {
  if (container === 'robot') {
    figAssert(Number.isInteger(count) && count >= 1 && count <= 6, 'groupDrawing: a robot has 1..6 wheels')
    const bodyW = Math.max(52, count * 20 + 8)
    const w = bodyW + 8
    const cx = w / 2
    const headW = 34
    let b = ''
    b += `<line x1="${rd(cx)}" y1="10" x2="${rd(cx)}" y2="3" stroke="currentColor" stroke-width="2"/><circle cx="${rd(cx)}" cy="4" r="3" fill="currentColor"/>`
    b += `<rect x="${rd(cx - headW / 2)}" y="10" width="${headW}" height="22" rx="4" fill="none" stroke="currentColor" stroke-width="2"/>`
    b += `<circle cx="${rd(cx - 8)}" cy="20" r="3" fill="currentColor"/><circle cx="${rd(cx + 8)}" cy="20" r="3" fill="currentColor"/>`
    b += `<rect x="4" y="34" width="${rd(bodyW)}" height="30" rx="4" style="${FIG_FILL};fill-opacity:0.35" stroke="currentColor" stroke-width="2"/>`
    const step = bodyW / count
    for (let i = 0; i < count; i++) b += itemIcon('wheel', 4 + step * (i + 0.5), 72)
    return { w, h: 82, body: b }
  }
  figAssert(Number.isInteger(count) && count >= 0 && count <= 10, 'groupDrawing: 0..10 items per group')
  const cols = Math.max(1, itemCols(count))
  const rows = Math.max(1, Math.ceil(count / cols))
  const w = Math.max(2, cols) * ITEM + 14
  const h = Math.max(1, rows) * ITEM + 14
  let b = container === 'box'
    ? `<path d="M3 6 H${rd(w - 3)} V${rd(h - 3)} H3 Z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>` +
      `<path d="M3 6 l-2 -5 M${rd(w - 3)} 6 l2 -5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`
    : `<rect x="3" y="3" width="${rd(w - 6)}" height="${rd(h - 6)}" rx="${rd(Math.min(w, h) / 2 - 3)}" fill="none" stroke="currentColor" stroke-width="2.5"/>`
  const gridW = cols * ITEM
  const gridH = rows * ITEM
  const ox = (w - gridW) / 2
  const oy = (h - gridH) / 2 + (container === 'box' ? 1.5 : 0)
  for (let i = 0; i < count; i++) {
    const rI = Math.floor(i / cols)
    // center a short last row
    const inRow = rI === rows - 1 ? count - rI * cols : cols
    const shift = ((cols - inRow) * ITEM) / 2
    b += itemIcon(item, ox + shift + (i % cols) * ITEM + ITEM / 2, oy + rI * ITEM + ITEM / 2)
  }
  return { w, h, body: b }
}

export interface GroupsOptions {
  /** Items in each group, one entry per group (equal groups: all the same). */
  counts: number[]
  item: GroupItem
  container: GroupContainer
  /** Most groups per row (default: as many as fit in 360). */
  perRow?: number
}

/** Several groups laid out in rows, as a Drawing (fits in 360 wide). */
export function groupsDrawing({ counts, item, container, perRow }: GroupsOptions): Drawing {
  figAssert(counts.length >= 1 && counts.length <= 10, 'groupsDrawing: 1..10 groups')
  const ds = counts.map((c) => groupDrawing(container, item, c))
  const gap = 10
  const W = 356
  const rowsOf: Drawing[][] = []
  let cur: Drawing[] = []
  let curW = 0
  for (const d of ds) {
    const nextW = curW + (cur.length ? gap : 0) + d.w
    if (cur.length && (nextW > W || (perRow !== undefined && cur.length >= perRow))) {
      rowsOf.push(cur)
      cur = []
      curW = 0
    }
    curW += (cur.length ? gap : 0) + d.w
    cur.push(d)
  }
  rowsOf.push(cur)
  const width = Math.max(...rowsOf.map((row) => row.reduce((s, d) => s + d.w, 0) + gap * (row.length - 1)))
  let y = 2
  let body = ''
  for (const row of rowsOf) {
    const rowW = row.reduce((s, d) => s + d.w, 0) + gap * (row.length - 1)
    const rowH = Math.max(...row.map((d) => d.h))
    let x = (width - rowW) / 2 + 2
    for (const d of row) {
      body += `<g transform="translate(${rd(x)} ${rd(y + (rowH - d.h) / 2)})">${d.body}</g>`
      x += d.w + gap
    }
    y += rowH + gap
  }
  return { w: width + 4, h: y - gap + 2, body }
}

/** Equal (or unequal) groups as a complete figure. */
export function groupsFigure(opts: GroupsOptions & { ariaLabel: string }): string {
  const d = groupsDrawing(opts)
  const W = 360
  return svgRoot(W, d.h, opts.ariaLabel, `<g transform="translate(${rd((W - d.w) / 2)} 0)">${d.body}</g>`)
}

export interface ShareOptions {
  /** Items to share (2..40). */
  total: number
  item: GroupItem
  /** Empty boxes to share into, drawn under the pile. 0 = just the pile. */
  boxes?: number
  ariaLabel: string
}

const EMPTY_BOX = '<path d="M3 6 H61 V45 H3 Z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>' +
  '<path d="M3 6 l-2 -5 M61 6 l2 -5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'

/** A pile of items in rows of 5 (easy to count), with empty boxes underneath to share them into. */
export function shareFigure({ total, item, boxes = 0, ariaLabel }: ShareOptions): string {
  figAssert(Number.isInteger(total) && total >= 2 && total <= 40, 'shareFigure: total must be 2..40')
  figAssert(Number.isInteger(boxes) && boxes >= 0 && boxes <= 5, 'shareFigure: boxes must be 0..5')
  const W = 360
  const perRow = total > 20 ? 10 : 5
  const rows = Math.ceil(total / perRow)
  const cell = 26
  // more than 20: two blocks of 5 per line, like a ten frame
  const blockGap = 14
  const lineW = perRow === 10 ? 10 * cell + blockGap : 5 * cell
  const x0 = (W - lineW) / 2
  let body = ''
  for (let i = 0; i < total; i++) {
    const rI = Math.floor(i / perRow)
    const c = i % perRow
    body += itemIcon(item, x0 + c * cell + (c >= 5 ? blockGap : 0) + cell / 2, 6 + rI * cell + cell / 2)
  }
  let y = 6 + rows * cell + 12
  if (boxes > 0) {
    body += `<line x1="20" y1="${rd(y - 6)}" x2="${W - 20}" y2="${rd(y - 6)}" stroke="currentColor" stroke-opacity="0.3" stroke-width="1.5" stroke-dasharray="4 4"/>`
    y += 4
    const gap = 12
    const rowW = boxes * 64 + gap * (boxes - 1)
    let x = (W - rowW) / 2
    for (let b = 0; b < boxes; b++) {
      body += `<g transform="translate(${rd(x)} ${rd(y)})">${EMPTY_BOX}</g>`
      x += 64 + gap
    }
    y += 48 + 4
  }
  return svgRoot(W, y, ariaLabel, body)
}

/**
 * Lettered panels (A, B, ...) in two columns, with rows as tall as the drawings need, so small items
 * (bolts, gears) stay big enough to count. Use instead of svg-geometry `panels()` for group pictures.
 */
export function groupPanels(drawings: Drawing[], ariaLabel: string, letters: string[] = ['A', 'B', 'C', 'D']): string {
  figAssert(drawings.length >= 2 && drawings.length <= letters.length, 'groupPanels: need 2..letters.length drawings')
  const W = 360
  const cellW = W / 2
  const top = 26
  const scales = drawings.map((d) => Math.min(1, (cellW - 16) / d.w))
  const rows = Math.ceil(drawings.length / 2)
  const rowH = Array.from({ length: rows }, (_, rI) =>
    Math.max(...drawings.slice(rI * 2, rI * 2 + 2).map((d, k) => d.h * scales[rI * 2 + k])) + top + 12)
  let body = ''
  let y = 0
  for (let rI = 0; rI < rows; rI++) {
    for (let k = 0; k < 2; k++) {
      const i = rI * 2 + k
      if (i >= drawings.length) break
      const d = drawings[i]
      const s = scales[i]
      const cx = k * cellW
      body += `<rect x="${rd(cx + 3)}" y="${rd(y + 3)}" width="${rd(cellW - 6)}" height="${rd(rowH[rI] - 6)}" rx="8" fill="none" stroke="currentColor" stroke-opacity="0.3" stroke-width="1.5"/>`
      body += svgText(cx + 16, y + 17, letters[i], { size: 16, weight: 'bold', anchor: 'start' })
      const tx = cx + (cellW - d.w * s) / 2
      const ty = y + top + (rowH[rI] - top - 6 - d.h * s) / 2
      body += `<g transform="translate(${rd(tx)} ${rd(ty)})${s < 1 ? ` scale(${rd(s * 1000) / 1000})` : ''}">${d.body}</g>`
    }
    y += rowH[rI]
  }
  return svgRoot(W, y, ariaLabel, body)
}
