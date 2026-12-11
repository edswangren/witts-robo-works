/**
 * Shape catalogs and random polygons for the Grade 2 geometry templates (TEKS 2.8).
 * Points are in plain units, y up (see src/utils/svg-shapes.ts). Every polygon here is "readable":
 * each corner clearly turns, so the side count a kid sees is exactly pts.length.
 */
import { randInt } from './math'
import { pick } from './strand3-helpers'
import { type SP, ccw, ellipsePts, readablePolygon, regularPolygon, transformPts, arcPts } from './svg-shapes'

/** Grade 2 shape names by number of sides. Other counts (7, 9–12) are asked about by count, not name. */
export const POLY_NAMES: Readonly<Record<number, string>> = { 3: 'triangle', 4: 'quadrilateral', 5: 'pentagon', 6: 'hexagon', 8: 'octagon' }
export const NAMED_SIDES = [3, 4, 5, 6, 8] as const

export function polyName(n: number): string {
  const name = POLY_NAMES[n]
  if (!name) throw new RangeError(`polyName: no Grade 2 name for ${n} sides`)
  return name
}

/** "a hexagon", "an octagon" */
export function withArticle(word: string): string {
  return `${/^[aeiou]/i.test(word) ? 'an' : 'a'} ${word}`
}

/** "triangles", "octagons", "rhombuses" */
export function plural(word: string): string {
  return word.endsWith('s') ? `${word}es` : `${word}s`
}

export const NAMES = ['Witt', 'Witt', 'Sprocket', 'Ana', 'Mateo', 'Priya', 'Kai', 'Zoe', 'Eli', 'Lena', 'Omar'] as const

/** Random turn (degrees) and mirror, so the same shape doesn't always sit the same way. */
export function randomPose(pts: readonly SP[], turn = true): SP[] {
  const deg = turn ? randInt(0, 359) : 0
  return ccw(transformPts(pts, deg, 1, Math.random() < 0.5))
}

/** Regular polygon, turned at random. */
export function randomRegular(n: number): SP[] {
  return regularPolygon(n, 1, randInt(0, 359))
}

function isConvex(pts: readonly SP[]): boolean {
  const n = pts.length
  let sign = 0
  for (let i = 0; i < n; i++) {
    const a = pts[i]
    const b = pts[(i + 1) % n]
    const c = pts[(i + 2) % n]
    const cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])
    if (cr === 0) return false
    const s = Math.sign(cr)
    if (sign === 0) sign = s
    else if (s !== sign) return false
  }
  return true
}

/** Lopsided convex polygon with n sides (3..12). */
export function randomConvex(n: number): SP[] {
  if (!Number.isInteger(n) || n < 3 || n > 12) throw new RangeError(`randomConvex: n must be 3..12 (got ${n})`)
  const step = 360 / n
  const jit = n <= 6 ? 0.32 : n <= 9 ? 0.18 : 0.1
  const rMin = n <= 5 ? 0.62 : n <= 8 ? 0.82 : 0.93
  // every corner must clearly turn: at least 60% of a regular polygon's turn
  const minTurn = Math.max(18, Math.min(28, 0.6 * step))
  for (let tries = 0; tries < 300; tries++) {
    const start = randInt(0, 359)
    const pts: SP[] = Array.from({ length: n }, (_, k) => {
      const a = ((start + k * step + (Math.random() * 2 - 1) * jit * step) * Math.PI) / 180
      const r = rMin + Math.random() * (1 - rMin)
      return [r * Math.cos(a), r * Math.sin(a)] as const
    })
    if (isConvex(pts) && readablePolygon(pts, minTurn)) return ccw(pts)
  }
  return randomRegular(n)
}

/** Star-like polygon with n sides (5..12) that has at least one corner pointing in. */
export function randomConcave(n: number): SP[] {
  if (!Number.isInteger(n) || n < 5 || n > 12) throw new RangeError(`randomConcave: n must be 5..12 (got ${n})`)
  const step = 360 / n
  for (let tries = 0; tries < 400; tries++) {
    const start = randInt(0, 359)
    // pull in every other corner (stars) or one or two corners (dents)
    const star = n % 2 === 0 && n >= 8 && Math.random() < 0.5
    const dents = new Set<number>()
    if (star) for (let k = 0; k < n; k += 2) dents.add(k)
    else {
      dents.add(randInt(0, n - 1))
      if (n >= 8 && Math.random() < 0.5) dents.add((([...dents][0] + Math.floor(n / 2)) % n))
    }
    const pts: SP[] = Array.from({ length: n }, (_, k) => {
      const a = ((start + k * step + (Math.random() * 2 - 1) * 0.12 * step) * Math.PI) / 180
      // a dent must sit well inside the line joining its neighbors, or the corner looks flat
      const r = dents.has(k) ? Math.min(0.38 + Math.random() * 0.14, 0.9 * Math.cos((step * Math.PI) / 180) * (0.25 + Math.random() * 0.4)) : 0.85 + Math.random() * 0.15
      return [r * Math.cos(a), r * Math.sin(a)] as const
    })
    if (!isConvex(pts) && readablePolygon(pts, 28, 0.14)) return ccw(pts)
  }
  // fallback (rare): a hand-drawn dented shape with n sides
  const special = SPECIAL_SHAPES.find((s) => s.pts.length === n && !isConvex(s.pts))
  if (!special) throw new RangeError(`randomConcave: no fallback for ${n}`)
  return randomPose(special.pts)
}

/** Hand-drawn shapes kids know: arrows, letters, stars, a brick. All corners are clear. */
export interface SpecialShape {
  id: string
  pts: SP[]
}

const star = (points: number, inner: number): SP[] =>
  Array.from({ length: points * 2 }, (_, k) => {
    const a = ((90 + (k * 180) / points) * Math.PI) / 180
    const r = k % 2 ? inner : 1
    return [r * Math.cos(a), r * Math.sin(a)] as const
  })

export const SPECIAL_SHAPES: readonly SpecialShape[] = [
  { id: 'arrow', pts: [[0, 1], [3, 1], [3, 0], [5, 2], [3, 4], [3, 3], [0, 3]] },
  { id: 'L', pts: [[0, 0], [4, 0], [4, 2], [2, 2], [2, 5], [0, 5]] },
  { id: 'chevron', pts: [[0, 0], [2, 0], [4, 2], [2, 4], [0, 4], [2, 2]] },
  { id: 'house', pts: [[0, 0], [4, 0], [4, 3], [2, 5], [0, 3]] },
  { id: 'notch', pts: [[0, 0], [4, 0], [4, 3], [2, 1.6], [0, 3]] },
  { id: 'bowtie', pts: [[0, 0], [2, 1], [4, 0], [4, 3], [2, 2], [0, 3]] },
  { id: 'tail-arrow', pts: [[0, 1.2], [2.6, 1.2], [2.6, 0], [5, 2], [2.6, 4], [2.6, 2.8], [0, 2.8], [0.9, 2]] },
  { id: 'crown', pts: [[0, 0], [6, 0], [6, 4], [5, 2.4], [4, 4], [3, 2.4], [2, 4], [1, 2.4], [0, 4]] },
  { id: 'big-crown', pts: [[0, 0], [8, 0], [8, 4], [7, 2.4], [6, 4], [5, 2.4], [4, 4], [3, 2.4], [2, 4], [1, 2.4], [0, 4]] },
  { id: 'T', pts: [[2, 0], [4, 0], [4, 4], [6, 4], [6, 6], [0, 6], [0, 4], [2, 4]] },
  { id: 'U', pts: [[0, 0], [5, 0], [5, 5], [3.4, 5], [3.4, 1.6], [1.6, 1.6], [1.6, 5], [0, 5]] },
  { id: 'stairs', pts: [[0, 0], [6, 0], [6, 6], [4, 6], [4, 4], [2, 4], [2, 2], [0, 2]] },
  { id: 'zigzag', pts: [[0, 0], [4, 0], [4, 2], [6, 2], [6, 4], [2, 4], [2, 2], [0, 2]] },
  { id: 'plus', pts: [[2, 0], [4, 0], [4, 2], [6, 2], [6, 4], [4, 4], [4, 6], [2, 6], [2, 4], [0, 4], [0, 2], [2, 2]] },
  { id: 'E', pts: [[0, 0], [5, 0], [5, 1.5], [1.7, 1.5], [1.7, 2.75], [4, 2.75], [4, 4.25], [1.7, 4.25], [1.7, 5.5], [5, 5.5], [5, 7], [0, 7]] },
  { id: 'H', pts: [[0, 0], [1.7, 0], [1.7, 2.2], [3.3, 2.2], [3.3, 0], [5, 0], [5, 6], [3.3, 6], [3.3, 3.8], [1.7, 3.8], [1.7, 6], [0, 6]] },
  { id: 'brick', pts: [[0, 0], [8, 0], [8, 3], [6.7, 3], [6.7, 4.3], [5, 4.3], [5, 3], [3, 3], [3, 4.3], [1.3, 4.3], [1.3, 3], [0, 3]] },
  { id: 'star5', pts: star(5, 0.45) },
  { id: 'star4', pts: star(4, 0.42) },
  { id: 'star6', pts: star(6, 0.55) },
]

/** Squares, rectangles, rhombuses, and lopsided 4-sided shapes. */
export function randomQuad(kind: 'square' | 'rectangle' | 'rhombus' | 'any' = 'any'): SP[] {
  const k = kind === 'any' ? pick(['square', 'rectangle', 'rhombus', 'other', 'other'] as const) : kind
  if (k === 'square') return transformPts([[0, 0], [2, 0], [2, 2], [0, 2]], pick([0, 0, 45, randInt(5, 40)]))
  if (k === 'rectangle') {
    const w = pick([3, 3.5, 4])
    const h = pick([1.5, 2, 2.4])
    return transformPts([[0, 0], [w, 0], [w, h], [0, h]], pick([0, 0, 90, randInt(5, 30)]))
  }
  if (k === 'rhombus') {
    const a = randInt(45, 65)
    const r = (a * Math.PI) / 180
    return transformPts([[0, 0], [2, 0], [2 + 2 * Math.cos(r), 2 * Math.sin(r)], [2 * Math.cos(r), 2 * Math.sin(r)]], pick([0, 0, randInt(10, 80)]))
  }
  return randomConvex(4)
}

/** Any polygon with n sides, mixing regular, lopsided, dented, and known shapes. */
export function anyPolygon(n: number, allowConcave = true): SP[] {
  const specials = SPECIAL_SHAPES.filter((s) => s.pts.length === n)
  const roll = Math.random()
  if (allowConcave && specials.length && roll < 0.3) return randomPose(pick(specials).pts)
  if (allowConcave && n >= 5 && roll < 0.5) return randomConcave(n)
  if (n === 4 && roll < 0.75) return randomQuad()
  if (roll < 0.75) return randomConvex(n)
  return randomRegular(n)
}

// ---------------------------------------------------------------------------
// Shapes that are not polygons
// ---------------------------------------------------------------------------

export interface NonPolygon {
  id: string
  /** Why it isn't a polygon (for checkWork). */
  why: string
  polys?: SP[][]
  paths?: SP[][]
}

export function randomNonPolygon(): NonPolygon {
  const which = pick(['circle', 'oval', 'half circle', 'arch', 'open', 'open'] as const)
  switch (which) {
    case 'circle':
      return { id: 'circle', why: 'A circle has a curved side, so it is not a polygon.', polys: [ellipsePts(0, 0, 1)] }
    case 'oval':
      return { id: 'oval', why: 'An oval is curved all the way around, so it is not a polygon.', polys: [ellipsePts(0, 0, 1.4, 0.85)] }
    case 'half circle':
      return { id: 'half circle', why: 'That shape has a curved side, so it is not a polygon.', polys: [transformPts(arcPts(0, 0, 1, 0, 180), pick([0, 90, 180, 270]))] }
    case 'arch': {
      const pts: SP[] = [[-1, -1.2], [1, -1.2], ...arcPts(0, 0, 1, 0, 180)]
      return { id: 'arch', why: 'That shape has a curved side, so it is not a polygon.', polys: [pts] }
    }
    case 'open': {
      // a polygon with one side left open
      const n = pick([3, 4, 5])
      const p = n === 4 ? randomQuad('any') : randomConvex(n)
      const last = p[n - 1]
      const first = p[0]
      const stop: SP = [last[0] + (first[0] - last[0]) * 0.45, last[1] + (first[1] - last[1]) * 0.45]
      return { id: 'open', why: 'That shape has a gap. It is not closed, so it is not a polygon.', paths: [[...p, stop]] }
    }
  }
}
