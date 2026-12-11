import { describe, expect, it } from 'vitest'
import { assertValidFigureSvg } from './helpers/xml'
import { ccw, ellipsePts, readablePolygon, regularPolygon, shapeDrawing, shapeFigure, shapeGrid, transformPts } from '../utils/svg-shapes'
import { SOLID_KINDS, cubeStackDrawing, netDrawing, netFaces, robotCounts, robotFigure, solidDrawing, solidFigure, solidsRow } from '../utils/svg-solids'
import { NAMED_SIDES, SPECIAL_SHAPES, anyPolygon, plural, polyName, randomConcave, randomConvex, randomNonPolygon, randomQuad, withArticle } from '../utils/shape-helpers'

const widthOf = (svg: string) => Number(svg.match(/<svg[^>]*\swidth="([\d.]+)"/)![1])

function isConvex(pts: readonly (readonly [number, number])[]): boolean {
  const n = pts.length
  let sign = 0
  for (let i = 0; i < n; i++) {
    const [a, b, c] = [pts[i], pts[(i + 1) % n], pts[(i + 2) % n]]
    const s = Math.sign((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]))
    if (sign === 0) sign = s
    else if (s !== sign) return false
  }
  return true
}

describe('svg-shapes point helpers', () => {
  it('regularPolygon has n readable sides and rejects bad n', () => {
    for (let n = 3; n <= 12; n++) {
      const p = regularPolygon(n)
      expect(p).toHaveLength(n)
      expect(readablePolygon(p)).toBe(true)
    }
    expect(() => regularPolygon(2)).toThrow(RangeError)
    expect(() => regularPolygon(13)).toThrow(RangeError)
  })

  it('readablePolygon rejects a corner that is really a straight line, a crossing, and a tiny side', () => {
    expect(readablePolygon([[0, 0], [2, 0], [4, 0], [4, 3], [0, 3]])).toBe(false)
    expect(readablePolygon([[0, 0], [4, 4], [4, 0], [0, 4]])).toBe(false)
    expect(readablePolygon([[0, 0], [4, 0], [4, 3], [0.05, 3], [0, 3]])).toBe(false)
    expect(readablePolygon([[0, 0], [4, 0], [4, 3], [0, 3]])).toBe(true)
  })

  it('ccw and transformPts keep the point count', () => {
    const p = transformPts(regularPolygon(5), 33, 2, true)
    expect(ccw(p)).toHaveLength(5)
  })
})

describe('shape-helpers random polygons', () => {
  it('randomConvex(n) is convex, readable, and has exactly n sides (3..12)', () => {
    for (let n = 3; n <= 12; n++) {
      for (let i = 0; i < 200; i++) {
        const p = randomConvex(n)
        expect(p).toHaveLength(n)
        expect(isConvex(p), `n=${n}`).toBe(true)
        expect(readablePolygon(p, 18), `n=${n} ${JSON.stringify(p)}`).toBe(true)
      }
    }
  })

  it('randomConcave(n) has a dent, is readable, and has exactly n sides (5..12)', () => {
    for (let n = 5; n <= 12; n++) {
      for (let i = 0; i < 200; i++) {
        const p = randomConcave(n)
        expect(p).toHaveLength(n)
        expect(isConvex(p), `n=${n}`).toBe(false)
        expect(readablePolygon(p, 20, 0.1), `n=${n} ${JSON.stringify(p)}`).toBe(true)
      }
    }
  })

  it('every side count 5..12 has a dented special shape to fall back on', () => {
    for (let n = 5; n <= 12; n++) expect(SPECIAL_SHAPES.some((s) => s.pts.length === n && !isConvex(s.pts)), `n=${n}`).toBe(true)
  })

  it('special shapes are readable and the side counts are what the ids suggest', () => {
    const expected: Record<string, number> = { notch: 5, bowtie: 6, 'tail-arrow': 8, crown: 9, 'big-crown': 11, arrow: 7, L: 6, chevron: 6, house: 5, T: 8, U: 8, stairs: 8, zigzag: 8, plus: 12, E: 12, H: 12, brick: 12, star5: 10, star4: 8, star6: 12 }
    for (const s of SPECIAL_SHAPES) {
      expect(s.pts.length, s.id).toBe(expected[s.id])
      expect(readablePolygon(s.pts, 22, 0.1), s.id).toBe(true)
    }
  })

  it('anyPolygon(n) and randomQuad always give the right number of readable sides', () => {
    for (let n = 3; n <= 12; n++) {
      for (let i = 0; i < 150; i++) {
        const p = anyPolygon(n, i % 2 === 0)
        expect(p).toHaveLength(n)
        expect(readablePolygon(p, 18, 0.1), `n=${n}`).toBe(true)
      }
    }
    for (let i = 0; i < 100; i++) expect(readablePolygon(randomQuad(), 18)).toBe(true)
  })

  it('non-polygons are curved (many tiny sides) or open', () => {
    for (let i = 0; i < 100; i++) {
      const np = randomNonPolygon()
      expect(np.why).toMatch(/not a polygon/)
      if (np.paths) expect(np.polys).toBeUndefined()
      else expect(np.polys![0].length).toBeGreaterThanOrEqual(24)
    }
  })

  it('names and articles', () => {
    expect(NAMED_SIDES.map(polyName)).toEqual(['triangle', 'quadrilateral', 'pentagon', 'hexagon', 'octagon'])
    expect(withArticle('octagon')).toBe('an octagon')
    expect(withArticle('hexagon')).toBe('a hexagon')
    expect(plural('rhombus')).toBe('rhombuses')
    expect(plural('cube')).toBe('cubes')
    expect(() => polyName(7)).toThrow(RangeError)
  })
})

describe('svg-shapes figures', () => {
  it('shapeDrawing fits its box and throws with nothing to draw', () => {
    const d = shapeDrawing({ polys: [regularPolygon(7)], maxW: 150, maxH: 116 })
    expect(d.w).toBeLessThanOrEqual(150.01)
    expect(d.h).toBeLessThanOrEqual(116.01)
    expect(() => shapeDrawing({})).toThrow(RangeError)
    expect(() => shapeDrawing({ polys: [[[0, 0], [1, 1]]] })).toThrow(RangeError)
  })

  it('shapeFigure is well-formed, at most 360 wide, and has no <title>', () => {
    const svg = shapeFigure({
      polys: [ellipsePts(0, 0, 2)],
      paths: [[[0, 0], [1, 1], [2, 0]]],
      dashed: [[[0, 0], [2, 0]]],
      dots: [[0, 0]],
      shaded: [[[0, 0], [1, 0], [0, 1]]],
      labels: [{ at: [0, -2.5], text: 'piece & part' }],
      ariaLabel: 'A shape',
    })
    expect(() => assertValidFigureSvg(svg)).not.toThrow()
    expect(widthOf(svg)).toBeLessThanOrEqual(360)
    expect(svg).not.toMatch(/<title/)
    expect(svg).toContain('stroke-dasharray')
    expect(svg).toContain('piece &amp; part')
  })

  it('shapeGrid lays out up to 12 drawings within 360px', () => {
    const ds = Array.from({ length: 6 }, (_, i) => shapeDrawing({ polys: [regularPolygon(3 + i)], maxW: 104, maxH: 92 }))
    const svg = shapeGrid(ds, 'Six shapes', { cols: 3, cellW: 120, cellH: 104 })
    expect(() => assertValidFigureSvg(svg)).not.toThrow()
    expect(widthOf(svg)).toBeLessThanOrEqual(360)
    expect(() => shapeGrid(ds, 'x', { cols: 4, cellW: 100 })).toThrow(RangeError)
    expect(() => shapeGrid(ds, 'x', { captions: ['a'] })).toThrow(RangeError)
  })
})

describe('svg-solids', () => {
  it('every solid draws as a well-formed figure within 360px', () => {
    for (const k of SOLID_KINDS) {
      const svg = solidFigure(k, 'A 3-D solid')
      expect(() => assertValidFigureSvg(svg), k).not.toThrow()
      expect(widthOf(svg), k).toBeLessThanOrEqual(360)
      expect(svg).toContain('aria-label="A 3-D solid"')
    }
  })

  it('prisms show 3 dashed hidden edges, curved solids 1 dashed back arc; none when hidden is off', () => {
    const dashes = (s: string) => (s.match(/stroke-dasharray/g) ?? []).length
    for (const k of ['cube', 'rectangular prism', 'triangular prism'] as const) expect(dashes(solidDrawing(k).body), k).toBe(3)
    for (const k of ['sphere', 'cone', 'cylinder'] as const) expect(dashes(solidDrawing(k).body), k).toBe(1)
    for (const k of SOLID_KINDS) expect(dashes(solidDrawing(k, { hidden: false }).body), k).toBe(0)
  })

  it('a rectangular prism with all sides equal must be asked for as a cube', () => {
    expect(() => solidDrawing('rectangular prism', { size: { w: 50, h: 50, d: 50 } })).toThrow(RangeError)
  })

  it('solidsRow and cubeStackDrawing fit and validate input', () => {
    expect(widthOf(solidsRow(['cube', 'triangular prism'], 'Two solids', [{ w: 78 }, { w: 84, h: 72, d: 80 }]))).toBeLessThanOrEqual(360)
    expect(cubeStackDrawing(3, 3, 3, 40).w).toBeLessThanOrEqual(360)
    expect(() => cubeStackDrawing(0, 1, 1)).toThrow(RangeError)
    expect(() => cubeStackDrawing(5, 1, 1)).toThrow(RangeError)
  })

  it('nets have the right faces', () => {
    for (const k of ['cube', 'cube-t', 'cube-steps'] as const) {
      const f = netFaces(k)
      expect(f).toHaveLength(6)
      // six different unit squares
      expect(new Set(f.map((sq) => `${sq[0][0]},${sq[0][1]}`)).size).toBe(6)
      for (const sq of f) expect(Math.abs(sq[2][0] - sq[0][0]) === 1 && Math.abs(sq[2][1] - sq[0][1]) === 1).toBe(true)
    }
    expect(netFaces('rectangular prism')).toHaveLength(6)
    expect(netFaces('triangular prism').filter((f) => f.length === 3)).toHaveLength(2)
    expect(netFaces('triangular prism')).toHaveLength(5)
    expect(netFaces('cylinder')).toHaveLength(3)
    expect(netFaces('cone')).toHaveLength(2)
    for (const k of ['cube', 'cube-t', 'cube-steps', 'rectangular prism', 'triangular prism', 'cylinder', 'cone'] as const) {
      expect(netDrawing(k).w).toBeLessThanOrEqual(300.01)
    }
  })

  it('robotCounts counts every part, and the robot fits', () => {
    const p = { head: 'cube', hat: 'cone', arms: 'cylinder', hands: 'sphere', legs: 'cylinder' } as const
    const c = robotCounts(p)
    expect(c).toMatchObject({ cube: 1, cone: 1, cylinder: 4, sphere: 2, 'rectangular prism': 1 })
    expect(Object.values(c).reduce((a, b) => a + b, 0)).toBe(9)
    const q = robotCounts({ head: 'sphere', hat: 'none', arms: 'rectangular prism', hands: 'none', legs: 'cube' })
    expect(q).toMatchObject({ sphere: 1, cube: 2, 'rectangular prism': 3, cone: 0, cylinder: 0 })
    for (const head of ['cube', 'sphere', 'cylinder'] as const) {
      for (const hat of ['cone', 'cylinder', 'none'] as const) {
        const svg = robotFigure({ head, hat, arms: 'cylinder', hands: 'sphere', legs: 'cube' }, 'A robot')
        expect(() => assertValidFigureSvg(svg)).not.toThrow()
        expect(widthOf(svg)).toBeLessThanOrEqual(360)
      }
    }
  })
})
