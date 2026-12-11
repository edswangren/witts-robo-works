/**
 * 2-D shape figures for the Grade 2 geometry templates (TEKS 2.8): polygons up to 12 sides (regular,
 * irregular, or concave), optional vertex dots, open shapes and curvy non-polygons, and shapes put
 * together or cut apart (dashed lines show the joins and cuts).
 *
 * Same conventions as src/utils/svg.ts and svg-geometry.ts:
 * - Every figure is one <svg> with role="img" and an aria-label; no <title> (tooltips could leak answers).
 * - Strokes and text use currentColor; fills use the --figure-fill token.
 * - Bad input throws RangeError so template bugs surface in tests.
 * Shape coordinates are in plain units with y pointing up; drawings scale them to fit.
 */
import { type Drawing, FIG_FILL, figAssert, rd, svgDot, svgRoot, svgText } from './svg-geometry'

/** A point in shape units, y up. */
export type SP = readonly [number, number]

export interface ShapeOptions {
  /** Closed shapes: outline plus a light fill. */
  polys?: readonly (readonly SP[])[]
  /** Fill opacity for each poly (default 0.45; 0 for none). */
  fills?: readonly number[]
  /** Dark fill-only regions with no outline (a piece to cut off), drawn over the polys' fill. */
  shaded?: readonly (readonly SP[])[]
  /** Open broken lines (an unfinished shape). */
  paths?: readonly (readonly SP[])[]
  /** Dashed segments: cut lines, or where two pieces meet. */
  dashed?: readonly (readonly [SP, SP])[]
  /** Thin solid segments inside a shape (borders between pieces). */
  lines?: readonly (readonly [SP, SP])[]
  /** Dots (vertices, or dots to connect). */
  dots?: readonly SP[]
  /** Small text labels placed at a point (units). */
  labels?: readonly { at: SP; text: string; size?: number }[]
  /** Box the drawing must fit in, px. */
  maxW?: number
  maxH?: number
  /** Max px per unit. */
  maxUnit?: number
  /** Margin around the shape, px. */
  margin?: number
}

function finitePts(pts: readonly SP[], what: string) {
  figAssert(pts.every((p) => Number.isFinite(p[0]) && Number.isFinite(p[1])), `${what}: points must be finite`)
}

/** Fit shapes into a box (scale to fit, y flipped). */
export function shapeDrawing(o: ShapeOptions): Drawing {
  const polys = o.polys ?? []
  const paths = o.paths ?? []
  const dashed = o.dashed ?? []
  const lines = o.lines ?? []
  const dots = o.dots ?? []
  const labels = o.labels ?? []
  figAssert(polys.length + paths.length + dots.length > 0, 'shapeDrawing: nothing to draw')
  figAssert(!o.fills || o.fills.length === polys.length, 'shapeDrawing: fills must match polys')
  for (const p of polys) {
    figAssert(p.length >= 3, 'shapeDrawing: a closed shape needs at least 3 points')
    finitePts(p, 'shapeDrawing')
  }
  for (const p of paths) {
    figAssert(p.length >= 2, 'shapeDrawing: a path needs at least 2 points')
    finitePts(p, 'shapeDrawing')
  }
  finitePts(dots, 'shapeDrawing')
  const all: SP[] = [...polys.flat(), ...paths.flat(), ...dots, ...dashed.flat(), ...lines.flat(), ...labels.map((l) => l.at)]
  const xs = all.map((p) => p[0])
  const ys = all.map((p) => p[1])
  const x0 = Math.min(...xs)
  const x1 = Math.max(...xs)
  const y0 = Math.min(...ys)
  const y1 = Math.max(...ys)
  const maxW = o.maxW ?? 300
  const maxH = o.maxH ?? 200
  const m = o.margin ?? 10
  const spanX = Math.max(x1 - x0, 1e-6)
  const spanY = Math.max(y1 - y0, 1e-6)
  const unit = Math.min(o.maxUnit ?? 60, (maxW - 2 * m) / spanX, (maxH - 2 * m) / spanY)
  figAssert(unit > 0, 'shapeDrawing: box too small')
  const w = spanX * unit + 2 * m
  const h = spanY * unit + 2 * m
  const X = (x: number) => m + (x - x0) * unit
  const Y = (y: number) => m + (y1 - y) * unit
  const ptsAttr = (pts: readonly SP[]) => pts.map((p) => `${rd(X(p[0]))},${rd(Y(p[1]))}`).join(' ')

  let body = ''
  polys.forEach((p, i) => {
    const op = o.fills?.[i] ?? 0.45
    const style = op > 0 ? `${FIG_FILL};fill-opacity:${op}` : 'fill:none'
    body += `<polygon points="${ptsAttr(p)}" style="${style}" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>`
  })
  for (const p of o.shaded ?? []) {
    figAssert(p.length >= 3, 'shapeDrawing: a shaded region needs at least 3 points')
    body += `<polygon points="${ptsAttr(p)}" style="${FIG_FILL};fill-opacity:0.9" stroke="none"/><polygon points="${ptsAttr(p)}" fill="currentColor" fill-opacity="0.25" stroke="none"/>`
  }
  // outlines on top of the shading
  if (o.shaded?.length) polys.forEach((p) => (body += `<polygon points="${ptsAttr(p)}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>`))
  for (const p of paths) {
    body += `<polyline points="${ptsAttr(p)}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`
  }
  for (const [a, b] of lines) {
    body += `<line x1="${rd(X(a[0]))}" y1="${rd(Y(a[1]))}" x2="${rd(X(b[0]))}" y2="${rd(Y(b[1]))}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`
  }
  for (const [a, b] of dashed) {
    body += `<line x1="${rd(X(a[0]))}" y1="${rd(Y(a[1]))}" x2="${rd(X(b[0]))}" y2="${rd(Y(b[1]))}" stroke="currentColor" stroke-width="2.2" stroke-dasharray="7 5"/>`
  }
  for (const d of dots) body += svgDot(X(d[0]), Y(d[1]), 4.5)
  for (const l of labels) body += svgText(X(l.at[0]), Y(l.at[1]), l.text, { size: l.size ?? 14, weight: 'bold' })
  return { w, h, body }
}

export interface ShapeFigureOptions extends ShapeOptions {
  ariaLabel: string
  /** Pad narrow drawings to at least this width so they aren't blown up on screen. Default 280. */
  minW?: number
}

/** One shape (or a shape made of pieces) as a figure. */
export function shapeFigure(o: ShapeFigureOptions): string {
  const d = shapeDrawing({ maxW: 320, maxH: 200, maxUnit: 50, ...o })
  return drawingFigure(d, o.ariaLabel, o.minW ?? 280)
}

/** Wrap a drawing as a figure, centered in at least minW px so narrow drawings aren't blown up on screen. */
export function drawingFigure(d: Drawing, ariaLabel: string, minW = 280): string {
  figAssert(d.w <= 360, `drawingFigure: ${Math.round(d.w)}px is wider than 360px`)
  if (d.w >= minW) return svgRoot(d.w, d.h, ariaLabel, d.body)
  return svgRoot(minW, d.h, ariaLabel, `<g transform="translate(${rd((minW - d.w) / 2)} 0)">${d.body}</g>`)
}

export interface ShapeGridOptions {
  /** Columns. Default: all in one row (max 4). */
  cols?: number
  /** Cell size, px. Default fits 360 wide. */
  cellW?: number
  cellH?: number
  /** Caption under each drawing (e.g. "Piece", "Shape A"). */
  captions?: readonly string[]
  /** Draw a light box around each cell. Default false. */
  boxes?: boolean
}

/** Several drawings in a grid (no letters), each scaled to fit its cell, never enlarged. */
export function shapeGrid(drawings: readonly Drawing[], ariaLabel: string, o: ShapeGridOptions = {}): string {
  figAssert(drawings.length >= 1 && drawings.length <= 12, 'shapeGrid: need 1..12 drawings')
  figAssert(!o.captions || o.captions.length === drawings.length, 'shapeGrid: captions must match drawings')
  const cols = o.cols ?? Math.min(drawings.length, 4)
  const rows = Math.ceil(drawings.length / cols)
  const cellW = o.cellW ?? Math.floor(360 / cols)
  const capH = o.captions ? 22 : 0
  const cellH = o.cellH ?? 110 + capH
  figAssert(cols * cellW <= 360, 'shapeGrid: wider than 360px')
  let body = ''
  drawings.forEach((d, i) => {
    const cx = (i % cols) * cellW
    const cy = Math.floor(i / cols) * cellH
    const availH = cellH - capH - 8
    const s = Math.min(1, (cellW - 8) / d.w, availH / d.h)
    const tx = cx + (cellW - d.w * s) / 2
    const ty = cy + 4 + (availH - d.h * s) / 2
    if (o.boxes) {
      body += `<rect x="${rd(cx + 3)}" y="${rd(cy + 3)}" width="${rd(cellW - 6)}" height="${rd(cellH - 6)}" rx="8" fill="none" stroke="currentColor" stroke-opacity="0.3" stroke-width="1.5"/>`
    }
    body += s === 1 ? `<g transform="translate(${rd(tx)} ${rd(ty)})">${d.body}</g>` : `<g transform="translate(${rd(tx)} ${rd(ty)}) scale(${rd(s * 1000) / 1000})">${d.body}</g>`
    if (o.captions) body += svgText(cx + cellW / 2, cy + cellH - capH / 2 - 4, o.captions[i], { size: 14, weight: 'bold' })
  })
  return svgRoot(cols * cellW, rows * cellH, ariaLabel, body)
}

// ---------------------------------------------------------------------------
// Point helpers
// ---------------------------------------------------------------------------

const rad = (deg: number) => (deg * Math.PI) / 180

/** Regular polygon with n sides, centered at (0, 0); first vertex at startDeg (90 = straight up). */
export function regularPolygon(n: number, radius = 1, startDeg = 90): SP[] {
  figAssert(Number.isInteger(n) && n >= 3 && n <= 12, `regularPolygon: n must be 3..12 (got ${n})`)
  return Array.from({ length: n }, (_, k) => [radius * Math.cos(rad(startDeg + (360 * k) / n)), radius * Math.sin(rad(startDeg + (360 * k) / n))] as const)
}

/** Points on an ellipse (a smooth curve drawn as many tiny sides; use for circles and ovals). */
export function ellipsePts(cx: number, cy: number, rx: number, ry = rx, steps = 48): SP[] {
  return Array.from({ length: steps }, (_, k) => [cx + rx * Math.cos((2 * Math.PI * k) / steps), cy + ry * Math.sin((2 * Math.PI * k) / steps)] as const)
}

/** Points along a circular arc from a0 to a1 degrees (counterclockwise), endpoints included. */
export function arcPts(cx: number, cy: number, r: number, a0: number, a1: number, steps = 24): SP[] {
  return Array.from({ length: steps + 1 }, (_, k) => {
    const a = rad(a0 + ((a1 - a0) * k) / steps)
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const
  })
}

/** Turn a shape by deg about (0, 0) and scale it. */
export function transformPts(pts: readonly SP[], deg: number, scale = 1, flipX = false): SP[] {
  const c = Math.cos(rad(deg))
  const s = Math.sin(rad(deg))
  return pts.map(([x0, y]) => {
    const x = flipX ? -x0 : x0
    return [scale * (x * c - y * s), scale * (x * s + y * c)] as const
  })
}

/** Counterclockwise order (positive signed area); flips if needed. */
export function ccw(pts: readonly SP[]): SP[] {
  let a = 0
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]
    const q = pts[(i + 1) % pts.length]
    a += p[0] * q[1] - q[0] * p[1]
  }
  return a >= 0 ? [...pts] : [...pts].reverse()
}

function segsCross(a: SP, b: SP, c: SP, d: SP): boolean {
  const cr = (p: SP, q: SP, r: SP) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
  const d1 = cr(c, d, a)
  const d2 = cr(c, d, b)
  const d3 = cr(a, b, c)
  const d4 = cr(a, b, d)
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))
}

/**
 * True when a polygon is easy to read as a shape with exactly pts.length sides: no crossing sides,
 * every corner turns at least minTurn degrees (so no corner looks like a straight line) and no
 * spike sharper than 180 − minTurn, and no side much shorter than the rest.
 */
export function readablePolygon(pts: readonly SP[], minTurn = 22, minSideFrac = 0.16): boolean {
  const n = pts.length
  if (n < 3) return false
  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  const size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys))
  for (let i = 0; i < n; i++) {
    const p = pts[(i - 1 + n) % n]
    const q = pts[i]
    const r = pts[(i + 1) % n]
    const ax = q[0] - p[0]
    const ay = q[1] - p[1]
    const bx = r[0] - q[0]
    const by = r[1] - q[1]
    const la = Math.hypot(ax, ay)
    if (la < minSideFrac * size) return false
    const turn = Math.abs((Math.atan2(ax * by - ay * bx, ax * bx + ay * by) * 180) / Math.PI)
    if (turn < minTurn || turn > 180 - minTurn) return false
  }
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue
      if (segsCross(pts[i], pts[(i + 1) % n], pts[j], pts[(j + 1) % n])) return false
    }
  }
  return true
}
