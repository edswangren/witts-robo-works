import { describe, it, expect } from 'vitest'
import {
  groupDrawing, groupPanels, groupsDrawing, groupsFigure, itemIcon, partsDrawing, partsFigure, shapePieces, shapeRow, shareFigure,
  type GroupItem, type PartsShape,
} from '../utils/svg-parts'
import { equalCuts, unequalCut, unevenAngles, unevenCuts, type Unit } from '../utils/groups-helpers'
import { assertValidFigureSvg } from './helpers/xml'

const count = (s: string, re: RegExp) => (s.match(re) ?? []).length
const widthOf = (svg: string) => Number(svg.match(/^<svg [^>]*width="([\d.]+)"/)![1])
const SHAPES: PartsShape[] = ['circle', 'rect', 'square']
const UNITS: Unit[] = [2, 4, 8]

describe('shapePieces / partsDrawing', () => {
  it('every equal cut makes the right number of parts', () => {
    for (const shape of SHAPES) {
      for (const d of UNITS) {
        for (const cut of equalCuts(shape, d)) expect(shapePieces(shape, cut).pieces.length, `${shape} ${JSON.stringify(cut)}`).toBe(d)
      }
    }
  })

  it('every unequal cut makes the right number of parts', () => {
    for (let i = 0; i < 200; i++) {
      for (const shape of SHAPES) {
        for (const d of UNITS) {
          const cut = unequalCut(shape, d)
          expect(shapePieces(shape, cut).pieces.length, `${shape} ${JSON.stringify(cut)}`).toBe(d)
        }
      }
    }
  })

  it('shades the first n parts, or the listed parts', () => {
    const a = partsDrawing({ shape: 'rect', cut: { kind: 'cols', parts: 4 }, shaded: 3 })
    expect(count(a.body, /--figure-fill/g)).toBe(3)
    expect(count(a.body, /<path /g)).toBe(4)
    const b = partsDrawing({ shape: 'circle', cut: { kind: 'wedges', parts: 8 }, shaded: [2, 5] })
    expect(count(b.body, /--figure-fill/g)).toBe(2)
    const c = partsDrawing({ shape: 'square', cut: { kind: 'star' } })
    expect(count(c.body, /--figure-fill/g)).toBe(0)
    expect(count(c.body, /<path /g)).toBe(8)
  })

  it('circle slices and uneven grids draw', () => {
    assertValidFigureSvg(partsFigure({ shape: 'circle', cut: { kind: 'slices', at: [0.25, 0.5, 0.75] }, shaded: 1 }))
    assertValidFigureSvg(partsFigure({ shape: 'square', cut: { kind: 'grid', rows: 2, cols: 4, rowAt: [0.3], colAt: [0.1, 0.5, 0.8] } }))
    assertValidFigureSvg(partsFigure({ shape: 'rect', cut: { kind: 'diag' }, shaded: 1 }))
    assertValidFigureSvg(partsFigure({ shape: 'square', cut: { kind: 'x' }, shaded: 2 }))
  })

  it('rejects bad input', () => {
    expect(() => shapePieces('rect', { kind: 'x' })).toThrow(RangeError)
    expect(() => shapePieces('circle', { kind: 'cols', parts: 2 })).toThrow(RangeError)
    expect(() => shapePieces('square', { kind: 'diag' }, 5)).toThrow(RangeError)
    expect(() => shapePieces('circle', { kind: 'wedges', parts: 4, angles: [90, 90, 90] })).toThrow(RangeError)
    expect(() => shapePieces('circle', { kind: 'wedges', parts: 2, angles: [100, 100] })).toThrow(RangeError)
    expect(() => shapePieces('rect', { kind: 'cols', at: [0.6, 0.3] })).toThrow(RangeError)
    expect(() => shapePieces('rect', { kind: 'grid', rows: 2, cols: 2, colAt: [0.3, 0.6] })).toThrow(RangeError)
    expect(() => partsDrawing({ shape: 'rect', cut: { kind: 'cols', parts: 4 }, shaded: 5 })).toThrow(RangeError)
    expect(() => partsDrawing({ shape: 'rect', cut: { kind: 'cols', parts: 4 }, shaded: [4] })).toThrow(RangeError)
  })

  it('default aria-label never says how many parts or whether they are equal', () => {
    const s = partsFigure({ shape: 'circle', cut: { kind: 'wedges', parts: 4 }, shaded: 1 })
    const label = s.match(/aria-label="([^"]*)"/)![1]
    expect(label).not.toMatch(/\d|equal|half|halves|fourth|eighth/i)
  })
})

describe('uneven cuts look clearly unequal', () => {
  it('unevenCuts: increasing, inside (0, 1), biggest part at least twice the smallest', () => {
    for (let i = 0; i < 300; i++) {
      for (const n of [2, 4]) {
        const at = unevenCuts(n)
        expect(at.length).toBe(n - 1)
        const widths = [0, ...at, 1].slice(1).map((v, k) => v - [0, ...at][k])
        expect(Math.min(...widths)).toBeGreaterThan(0)
        expect(Math.max(...widths) / Math.min(...widths)).toBeGreaterThanOrEqual(2)
      }
    }
  })

  it('unevenAngles: add to 360, biggest at least twice the smallest', () => {
    for (let i = 0; i < 300; i++) {
      for (const n of [4, 8]) {
        const a = unevenAngles(n)
        expect(a.length).toBe(n)
        expect(a.reduce((s, x) => s + x, 0)).toBeCloseTo(360, 6)
        expect(Math.max(...a) / Math.min(...a)).toBeGreaterThanOrEqual(2)
      }
    }
  })
})

describe('shapeRow', () => {
  it('fits 360 wide and labels each drawing', () => {
    const d = partsDrawing({ shape: 'rect', cut: { kind: 'cols', parts: 8 } })
    const s = shapeRow({ drawings: [d, d, d], labels: ['A', 'B', 'C'], ariaLabel: 'three bars' })
    assertValidFigureSvg(s)
    expect(widthOf(s)).toBeLessThanOrEqual(360)
    expect(count(s, /<text /g)).toBe(3)
    expect(() => shapeRow({ drawings: [d, d], labels: ['A'], ariaLabel: 'x' })).toThrow(RangeError)
  })
})

describe('equal groups', () => {
  const items: GroupItem[] = ['bolt', 'gear', 'battery', 'dot', 'wheel']

  it('every item icon is well formed', () => {
    for (const it of items) assertValidFigureSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="40" height="40" role="img" aria-label="item">${itemIcon(it, 20, 20)}</svg>`)
  })

  it('groups hold the right number of items', () => {
    for (let n = 0; n <= 10; n++) {
      const box = groupDrawing('box', 'dot', n)
      expect(count(box.body, /<circle /g)).toBe(n)
    }
    const robot = groupDrawing('robot', 'wheel', 4)
    // each wheel is a tire plus a hub; the antenna bulb and two eyes are the other circles
    expect(count(robot.body, /<circle /g)).toBe(4 * 2 + 3)
    expect(() => groupDrawing('box', 'dot', 11)).toThrow(RangeError)
    expect(() => groupDrawing('robot', 'wheel', 7)).toThrow(RangeError)
  })

  it('groupsFigure fits 360 wide even with many big groups', () => {
    const s = groupsFigure({ counts: Array(6).fill(10), item: 'bolt', container: 'box', ariaLabel: '6 boxes' })
    assertValidFigureSvg(s)
    expect(widthOf(s)).toBeLessThanOrEqual(360)
    const r = groupsFigure({ counts: Array(5).fill(6), item: 'wheel', container: 'robot', ariaLabel: '5 robots' })
    assertValidFigureSvg(r)
    expect(count(r, /<g transform/g)).toBe(5 + 1) // 5 robots inside one centering group
  })

  it('shareFigure draws the pile and the empty boxes', () => {
    const s = shareFigure({ total: 12, item: 'dot', boxes: 3, ariaLabel: '12 marbles and 3 cups' })
    assertValidFigureSvg(s)
    expect(count(s, /<circle /g)).toBe(12)
    expect(count(s, /<g transform/g)).toBe(3)
    assertValidFigureSvg(shareFigure({ total: 40, item: 'bolt', ariaLabel: '40 bolts' }))
    expect(() => shareFigure({ total: 41, item: 'dot', ariaLabel: 'x' })).toThrow(RangeError)
    expect(() => shareFigure({ total: 10, item: 'dot', boxes: 6, ariaLabel: 'x' })).toThrow(RangeError)
  })

  it('groupPanels letters each panel and keeps items readable', () => {
    const ds = [[3, 3], [2, 2, 2], [4, 2], [3, 3, 3]].map((counts) => groupsDrawing2(counts))
    const s = groupPanels(ds, 'Four pictures')
    assertValidFigureSvg(s)
    expect(widthOf(s)).toBe(360)
    for (const L of ['A', 'B', 'C', 'D']) expect(s).toContain(`>${L}</text>`)
    const scales = [...s.matchAll(/scale\(([\d.]+)\)/g)].map((m) => Number(m[1]))
    for (const k of scales) expect(k).toBeGreaterThan(0.6)
    expect(() => groupPanels(ds.slice(0, 1), 'x')).toThrow(RangeError)
  })
})

function groupsDrawing2(counts: number[]) {
  return groupsDrawing({ counts, item: 'gear', container: 'ring', perRow: 2 })
}
