/**
 * 3-D solid figures for the Grade 2 geometry templates (TEKS 2.8B, 2.8D): simple line drawings of a
 * sphere, cone, cylinder, rectangular prism, cube, and triangular prism (hidden edges dashed), stacks of
 * cubes, flat nets that fold into a solid, and a robot built from solids.
 *
 * Conventions match src/utils/svg.ts: currentColor strokes, --figure-fill fills (faces are filled solid
 * so parts in front cover parts behind; a faint currentColor wash shades the side faces), no <title>,
 * RangeError on bad input. Prisms use an oblique view: depth goes up and to the right.
 */
import { type Drawing, FIG_FILL, figAssert, rd, svgRoot } from './svg-geometry'
import { type SP, arcPts, ellipsePts, shapeDrawing } from './svg-shapes'

export type SolidKind = 'sphere' | 'cone' | 'cylinder' | 'cube' | 'rectangular prism' | 'triangular prism'
export const SOLID_KINDS: readonly SolidKind[] = ['sphere', 'cone', 'cylinder', 'cube', 'rectangular prism', 'triangular prism']

/** Screen offset for one px of depth (up and to the right). */
const DX = 0.55
const DY = -0.45

type XY = [number, number]

const EDGE = 'stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"'
const HIDDEN = 'stroke="currentColor" stroke-width="1.6" stroke-dasharray="5 4" stroke-opacity="0.8" stroke-linecap="round"'

const ptsAttr = (pts: readonly XY[]) => pts.map((p) => `${rd(p[0])},${rd(p[1])}`).join(' ')

/** A filled face (no outline). shade = opacity of a currentColor wash over the fill. */
function face(pts: readonly XY[], shade = 0): string {
  const a = ptsAttr(pts)
  let s = `<polygon points="${a}" style="${FIG_FILL}" stroke="none"/>`
  if (shade > 0) s += `<polygon points="${a}" fill="currentColor" fill-opacity="${shade}" stroke="none"/>`
  return s
}

function seg(a: XY, b: XY, hidden = false): string {
  return `<line x1="${rd(a[0])}" y1="${rd(a[1])}" x2="${rd(b[0])}" y2="${rd(b[1])}" ${hidden ? HIDDEN : EDGE}/>`
}

const off = (p: XY, d: number): XY => [p[0] + d * DX, p[1] + d * DY]

interface Placed {
  body: string
  /** Bounding box in px. */
  x0: number
  y0: number
  x1: number
  y1: number
}

function bbox(pts: readonly XY[], body: string): Placed {
  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  return { body, x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }
}

function boxSolid(x: number, y: number, w: number, h: number, d: number, hidden: boolean): Placed {
  const F0: XY = [x, y]
  const F1: XY = [x + w, y]
  const F2: XY = [x + w, y - h]
  const F3: XY = [x, y - h]
  const [B0, B1, B2, B3] = [F0, F1, F2, F3].map((p) => off(p, d))
  let body = face([F0, F1, F2, F3], 0.04) + face([F3, F2, B2, B3]) + face([F1, B1, B2, F2], 0.14)
  if (hidden) body += seg(B0, B1, true) + seg(B0, B3, true) + seg(B0, F0, true)
  body += seg(F0, F1) + seg(F1, F2) + seg(F2, F3) + seg(F3, F0) + seg(F3, B3) + seg(B3, B2) + seg(B2, F2) + seg(F1, B1) + seg(B1, B2)
  return bbox([F0, F1, F2, F3, B1, B2, B3], body)
}

function triPrism(x: number, y: number, w: number, h: number, d: number, hidden: boolean): Placed {
  const F0: XY = [x, y]
  const F1: XY = [x + w, y]
  const F2: XY = [x + w / 2, y - h]
  const [B0, B1, B2] = [F0, F1, F2].map((p) => off(p, d))
  let body = face([F0, F1, F2], 0.04) + face([F1, B1, B2, F2], 0.14)
  if (hidden) body += seg(B0, B1, true) + seg(B0, B2, true) + seg(B0, F0, true)
  body += seg(F0, F1) + seg(F1, F2) + seg(F2, F0) + seg(F2, B2) + seg(B2, B1) + seg(F1, B1)
  return bbox([F0, F1, F2, B1, B2], body)
}

function ellipseArc(cx: number, cy: number, rx: number, ry: number, front: boolean, style: string): string {
  // front = the lower half on screen (left → right through the bottom: sweep 0)
  return `<path d="M${rd(cx - rx)} ${rd(cy)} A${rd(rx)} ${rd(ry)} 0 0 ${front ? 0 : 1} ${rd(cx + rx)} ${rd(cy)}" fill="none" ${style}/>`
}

function cylinder(x: number, y: number, w: number, h: number, hidden: boolean): Placed {
  const rx = w / 2
  const ry = w * 0.16
  const cx = x + rx
  const top = y - h
  let body = `<path d="M${rd(x)} ${rd(top)} L${rd(x)} ${rd(y)} A${rd(rx)} ${rd(ry)} 0 0 0 ${rd(x + w)} ${rd(y)} L${rd(x + w)} ${rd(top)} Z" style="${FIG_FILL}" stroke="none"/>`
  body += `<path d="M${rd(x)} ${rd(top)} L${rd(x)} ${rd(y)} A${rd(rx)} ${rd(ry)} 0 0 0 ${rd(x + w)} ${rd(y)} L${rd(x + w)} ${rd(top)} Z" fill="currentColor" fill-opacity="0.08" stroke="none"/>`
  body += `<ellipse cx="${rd(cx)}" cy="${rd(top)}" rx="${rd(rx)}" ry="${rd(ry)}" style="${FIG_FILL}" ${EDGE}/>`
  if (hidden) body += ellipseArc(cx, y, rx, ry, false, HIDDEN)
  body += ellipseArc(cx, y, rx, ry, true, EDGE) + seg([x, top], [x, y]) + seg([x + w, top], [x + w, y])
  return { body, x0: x, x1: x + w, y0: top - ry, y1: y + ry }
}

function cone(x: number, y: number, w: number, h: number, hidden: boolean): Placed {
  const rx = w / 2
  const ry = w * 0.16
  const cx = x + rx
  const apex: XY = [cx, y - h]
  const d = `M${rd(x)} ${rd(y)} L${rd(apex[0])} ${rd(apex[1])} L${rd(x + w)} ${rd(y)} A${rd(rx)} ${rd(ry)} 0 0 1 ${rd(x)} ${rd(y)} Z`
  let body = `<path d="${d}" style="${FIG_FILL}" stroke="none"/><path d="${d}" fill="currentColor" fill-opacity="0.08" stroke="none"/>`
  if (hidden) body += ellipseArc(cx, y, rx, ry, false, HIDDEN)
  body += ellipseArc(cx, y, rx, ry, true, EDGE) + seg([x, y], apex) + seg([x + w, y], apex)
  return { body, x0: x, x1: x + w, y0: y - h, y1: y + ry }
}

function sphere(x: number, y: number, w: number, hidden: boolean): Placed {
  const r = w / 2
  const cx = x + r
  const cy = y - r
  let body = `<circle cx="${rd(cx)}" cy="${rd(cy)}" r="${rd(r)}" style="${FIG_FILL}" stroke="none"/>`
  body += `<circle cx="${rd(cx)}" cy="${rd(cy)}" r="${rd(r)}" fill="currentColor" fill-opacity="0.05" ${EDGE}/>`
  const ry = r * 0.28
  if (hidden) body += ellipseArc(cx, cy, r, ry, false, HIDDEN)
  body += ellipseArc(cx, cy, r, ry, true, 'stroke="currentColor" stroke-width="1.6" stroke-opacity="0.85"')
  return { body, x0: x, x1: x + w, y0: y - w, y1: y }
}

export interface SolidSize {
  /** Width of the front, px. */
  w: number
  /** Height, px (ignored for a sphere). */
  h?: number
  /** Depth, px (prisms only; drawn up and to the right). */
  d?: number
}

/** A solid placed with the bottom-left of its front at (x, y), screen px. */
function placeSolid(kind: SolidKind, x: number, y: number, s: SolidSize, hidden: boolean): Placed {
  const { w } = s
  const h = s.h ?? w
  const d = s.d ?? w
  figAssert(w > 0 && h > 0 && d > 0, `solid: sizes must be positive (${kind})`)
  switch (kind) {
    case 'sphere':
      return sphere(x, y, w, hidden)
    case 'cone':
      return cone(x, y, w, h, hidden)
    case 'cylinder':
      return cylinder(x, y, w, h, hidden)
    case 'cube':
      return boxSolid(x, y, w, w, w, hidden)
    case 'rectangular prism':
      figAssert(!(w === h && h === d), 'solid: a rectangular prism with all sides equal is a cube; ask for "cube"')
      return boxSolid(x, y, w, h, d, hidden)
    case 'triangular prism':
      return triPrism(x, y, w, h, d, hidden)
  }
}

const DEFAULT_SIZE: Record<SolidKind, SolidSize> = {
  sphere: { w: 112 },
  cone: { w: 96, h: 118 },
  cylinder: { w: 84, h: 104 },
  cube: { w: 84 },
  'rectangular prism': { w: 120, h: 62, d: 70 },
  'triangular prism': { w: 96, h: 80, d: 100 },
}

function toDrawing(parts: Placed[], margin = 8): Drawing {
  const x0 = Math.min(...parts.map((p) => p.x0))
  const y0 = Math.min(...parts.map((p) => p.y0))
  const x1 = Math.max(...parts.map((p) => p.x1))
  const y1 = Math.max(...parts.map((p) => p.y1))
  const body = `<g transform="translate(${rd(margin - x0)} ${rd(margin - y0)})">${parts.map((p) => p.body).join('')}</g>`
  return { w: x1 - x0 + 2 * margin, h: y1 - y0 + 2 * margin, body }
}

export interface SolidDrawingOptions {
  size?: SolidSize
  /** Dashed hidden edges. Default true. */
  hidden?: boolean
}

/** One solid as a drawing (for panels or grids). Default size fits a 150 × 140 cell. */
export function solidDrawing(kind: SolidKind, o: SolidDrawingOptions = {}): Drawing {
  return toDrawing([placeSolid(kind, 0, 0, o.size ?? DEFAULT_SIZE[kind], o.hidden ?? true)])
}

/** One solid as a figure. The aria-label is required, since the default would name the solid. */
export function solidFigure(kind: SolidKind, ariaLabel: string, o: SolidDrawingOptions = {}): string {
  const d = solidDrawing(kind, { size: scaleSize(o.size ?? DEFAULT_SIZE[kind], 1.12), hidden: o.hidden })
  return centered(d, ariaLabel)
}

function scaleSize(s: SolidSize, k: number): SolidSize {
  return { w: s.w * k, h: s.h === undefined ? undefined : s.h * k, d: s.d === undefined ? undefined : s.d * k }
}

function centered(d: Drawing, ariaLabel: string, minW = 280): string {
  figAssert(d.w <= 360, `solid figure: ${Math.round(d.w)}px is wider than 360px`)
  if (d.w >= minW) return svgRoot(d.w, d.h, ariaLabel, d.body)
  return svgRoot(minW, d.h, ariaLabel, `<g transform="translate(${rd((minW - d.w) / 2)} 0)">${d.body}</g>`)
}

/** Solids side by side in one row (2 or 3), bottoms lined up. */
export function solidsRow(kinds: readonly SolidKind[], ariaLabel: string, sizes?: readonly SolidSize[]): string {
  figAssert(kinds.length >= 1 && kinds.length <= 3, 'solidsRow: need 1..3 solids')
  const gap = 26
  let x = 0
  const parts = kinds.map((k, i) => {
    const p = placeSolid(k, x, 0, sizes?.[i] ?? DEFAULT_SIZE[k], true)
    x = p.x1 + gap
    return p
  })
  return centered(toDrawing(parts, 10), ariaLabel)
}

// ---------------------------------------------------------------------------
// Stacks of cubes (compose a bigger prism)
// ---------------------------------------------------------------------------

/** A box built from nx wide × ny tall × nz deep unit cubes, with the cube lines showing. */
export function cubeStackDrawing(nx: number, ny: number, nz: number, unit = 34): Drawing {
  for (const n of [nx, ny, nz]) figAssert(Number.isInteger(n) && n >= 1 && n <= 4, `cubeStack: counts must be 1..4 (got ${nx}, ${ny}, ${nz})`)
  const W = nx * unit
  const H = ny * unit
  const D = nz * unit
  const placed = boxSolid(0, 0, W, H, D, false)
  let grid = ''
  const thin = (a: XY, b: XY) => `<line x1="${rd(a[0])}" y1="${rd(a[1])}" x2="${rd(b[0])}" y2="${rd(b[1])}" stroke="currentColor" stroke-width="1.4"/>`
  // front face
  for (let i = 1; i < nx; i++) grid += thin([i * unit, 0], [i * unit, -H])
  for (let j = 1; j < ny; j++) grid += thin([0, -j * unit], [W, -j * unit])
  // top face
  for (let i = 1; i < nx; i++) grid += thin([i * unit, -H], off([i * unit, -H], D))
  for (let k = 1; k < nz; k++) grid += thin(off([0, -H], k * unit), off([W, -H], k * unit))
  // right face
  for (let k = 1; k < nz; k++) grid += thin(off([W, 0], k * unit), off([W, -H], k * unit))
  for (let j = 1; j < ny; j++) grid += thin([W, -j * unit], off([W, -j * unit], D))
  return toDrawing([{ ...placed, body: placed.body + grid }])
}

// ---------------------------------------------------------------------------
// Nets (flat patterns that fold into a solid)
// ---------------------------------------------------------------------------

export type NetKind = 'cube' | 'cube-t' | 'cube-steps' | 'rectangular prism' | 'triangular prism' | 'cylinder' | 'cone'

const sq = (x: number, y: number, w = 1, h = 1): SP[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]

/** Faces of a net, in units (y up). */
export function netFaces(kind: NetKind): SP[][] {
  switch (kind) {
    case 'cube': // cross
      return [sq(1, 0), sq(0, 1), sq(1, 1), sq(2, 1), sq(3, 1), sq(1, 2)]
    case 'cube-t': // T shape
      return [sq(0, 3), sq(1, 3), sq(2, 3), sq(1, 2), sq(1, 1), sq(1, 0)]
    case 'cube-steps': // 1-4-1 with the flaps at different ends
      return [sq(0, 0), sq(0, 1), sq(1, 1), sq(2, 1), sq(3, 1), sq(3, 2)]
    case 'rectangular prism': {
      // a long box, a × b × b: a strip of 4 faces around, 2 square ends on the sides
      const a = 2
      const b = 1.1
      return [
        sq(b, 0, a, b), // bottom flap
        sq(0, b, b, b), // end
        sq(b, b, a, b), // front
        sq(b + a, b, b, b), // end
        sq(2 * b + a, b, a, b), // back
        sq(b, 2 * b, a, b), // top flap
      ]
    }
    case 'triangular prism': {
      const s = 1.2
      const L = 2
      const th = (s * Math.sqrt(3)) / 2
      return [
        sq(0, 0, s, L),
        sq(s, 0, s, L),
        sq(2 * s, 0, s, L),
        [[s, L], [2 * s, L], [1.5 * s, L + th]],
        [[s, 0], [1.5 * s, -th], [2 * s, 0]],
      ]
    }
    case 'cylinder': {
      const r = 0.55
      const w = 2 * Math.PI * r
      const h = 1.6
      return [sq(0, 0, w, h), ellipsePts(w / 2, h + r, r), ellipsePts(w / 2, -r, r)]
    }
    case 'cone': {
      const r = 0.6
      const slant = 1.9
      const sweep = (360 * r) / slant
      const sector: SP[] = [[0, 0], ...arcPts(0, 0, slant, 270 - sweep / 2, 270 + sweep / 2, 30)]
      return [sector, ellipsePts(0, -slant - r, r)]
    }
  }
}

/** A net as a drawing. */
export function netDrawing(kind: NetKind, maxW = 300, maxH = 200): Drawing {
  const faces = netFaces(kind)
  return shapeDrawing({ polys: faces, fills: faces.map(() => 0.4), maxW, maxH, maxUnit: 58 })
}

// ---------------------------------------------------------------------------
// A robot built from solids
// ---------------------------------------------------------------------------

export interface RobotParts {
  head: 'cube' | 'sphere' | 'cylinder'
  hat: 'cone' | 'cylinder' | 'none'
  arms: 'cylinder' | 'rectangular prism'
  hands: 'sphere' | 'none'
  legs: 'cylinder' | 'cube'
}

/** How many of each solid the robot uses (the body is always a rectangular prism). */
export function robotCounts(p: RobotParts): Record<SolidKind, number> {
  const c: Record<SolidKind, number> = { sphere: 0, cone: 0, cylinder: 0, cube: 0, 'rectangular prism': 1, 'triangular prism': 0 }
  c[p.head]++
  if (p.hat !== 'none') c[p.hat]++
  c[p.arms] += 2
  if (p.hands !== 'none') c[p.hands] += 2
  c[p.legs] += 2
  return c
}

export function robotDrawing(p: RobotParts): Drawing {
  const parts: Placed[] = []
  const bodyW = 104
  const bodyH = 84
  const bodyD = 40
  const bx = 0
  const legH = p.legs === 'cube' ? 34 : 48
  const ground = 0
  const by = ground - legH
  // legs (drawn first, the body covers their tops)
  const legW = p.legs === 'cube' ? 34 : 30
  const legXs = p.legs === 'cube' ? [bx + 4, bx + bodyW - legW + 2] : [bx + 20, bx + bodyW - 10 - legW]
  for (const lx of legXs) {
    parts.push(placeSolid(p.legs, lx, ground, p.legs === 'cube' ? { w: legW } : { w: legW, h: legH + 4 }, false))
  }
  // arms hang from the shoulders, just outside the body
  const armW = 26
  const armH = 66
  const armTop = by - bodyH + 6
  const armXs = [bx - armW - 7, bx + bodyW + bodyD * DX + 7]
  for (const ax of armXs) {
    parts.push(placeSolid(p.arms, ax, armTop + armH, p.arms === 'cylinder' ? { w: armW, h: armH } : { w: armW, h: armH, d: 16 }, false))
  }
  parts.push(placeSolid('rectangular prism', bx, by, { w: bodyW, h: bodyH, d: bodyD }, false))
  if (p.hands === 'sphere') {
    for (const ax of armXs) parts.push(placeSolid('sphere', ax + armW / 2 - 15, armTop + armH + 30, { w: 30 }, false))
  }
  // head sits on the body, hat on the head
  const headW = p.head === 'sphere' ? 70 : 60
  const hx = bx + (bodyW - headW) / 2 + 8
  const hy = by - bodyH - 4
  const headSize: SolidSize = p.head === 'cylinder' ? { w: headW, h: 52 } : { w: headW }
  parts.push(placeSolid(p.head, hx, p.head === 'cylinder' ? hy - 2 : hy, headSize, false))
  const headTop = p.head === 'cube' ? hy - headW + headW * DY : p.head === 'sphere' ? hy - headW : hy - 2 - 52
  if (p.hat !== 'none') {
    const hatW = p.hat === 'cone' ? 52 : 40
    const hatX = hx + (headW - hatW) / 2 + (p.head === 'cube' ? (headW * DX) / 2 : 0)
    const hatBase = p.head === 'cube' ? headTop - (headW * DY) / 2 + 4 : p.head === 'sphere' ? headTop + 8 : headTop + 2
    parts.push(placeSolid(p.hat, hatX, hatBase, p.hat === 'cone' ? { w: hatW, h: 50 } : { w: hatW, h: 30 }, false))
  }
  return toDrawing(parts, 10)
}

export function robotFigure(p: RobotParts, ariaLabel: string): string {
  return centered(robotDrawing(p), ariaLabel)
}
