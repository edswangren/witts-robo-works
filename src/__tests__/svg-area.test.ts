import { describe, it, expect } from 'vitest'
import { areaGrid, tiledRect } from '../utils/svg-area'
import { assertValidFigureSvg } from './helpers/xml'

describe('areaGrid', () => {
  it('shades rectangles on a grid without stating their area', () => {
    const s = areaGrid({ gridCols: 8, gridRows: 5, rects: [{ col: 1, row: 1, cols: 3, rows: 2, label: 'A' }, { col: 5, row: 1, cols: 2, rows: 3, label: 'B' }] })
    assertValidFigureSvg(s)
    expect(s.match(/<line /g)?.length).toBe(9 + 6)
    expect(s).toContain('>A<')
    expect(s).toContain('>B<')
    expect(s).not.toMatch(/\b6\b.*square/)
  })

  it('allows touching rectangles but rejects overlap and rectangles off the grid', () => {
    assertValidFigureSvg(areaGrid({ gridCols: 6, gridRows: 6, rects: [{ col: 1, row: 1, cols: 2, rows: 2 }, { col: 0, row: 3, cols: 4, rows: 2 }] }))
    expect(() => areaGrid({ gridCols: 6, gridRows: 6, rects: [{ col: 0, row: 0, cols: 3, rows: 3 }, { col: 2, row: 2, cols: 2, rows: 2 }] })).toThrow(RangeError)
    expect(() => areaGrid({ gridCols: 6, gridRows: 6, rects: [{ col: 4, row: 0, cols: 3, rows: 1 }] })).toThrow(RangeError)
    expect(() => areaGrid({ gridCols: 20, gridRows: 6, rects: [{ col: 0, row: 0, cols: 3, rows: 1 }] })).toThrow(RangeError)
  })

  it('stays 360px wide or less', () => {
    const s = areaGrid({ gridCols: 14, gridRows: 10, rects: [{ col: 0, row: 0, cols: 14, rows: 10 }] })
    expect(Number(s.match(/width="([\d.]+)"/)![1])).toBeLessThanOrEqual(360)
  })
})

describe('tiledRect', () => {
  it('draws every tile, or only the top row and left column', () => {
    const all = tiledRect({ cols: 5, rows: 3, show: 'all' })
    assertValidFigureSvg(all)
    expect(all.match(/rx="3"/g)?.length).toBe(15)
    const part = tiledRect({ cols: 5, rows: 3, show: 'row-col' })
    assertValidFigureSvg(part)
    expect(part.match(/rx="3"/g)?.length).toBe(5 + 2)
    expect(() => tiledRect({ cols: 0, rows: 3, show: 'all' })).toThrow(RangeError)
    expect(() => tiledRect({ cols: 11, rows: 3, show: 'all' })).toThrow(RangeError)
  })
})
