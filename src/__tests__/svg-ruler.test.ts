import { describe, it, expect } from 'vitest'
import { distanceLine, endToEnd, objectShape, rulerFigure, type LengthObject } from '../utils/svg-ruler'
import { assertValidFigureSvg } from './helpers/xml'

const OBJECTS: LengthObject[] = ['pencil', 'crayon', 'bolt', 'wire', 'straw', 'stick']

describe('rulerFigure', () => {
  it('numbers every whole mark and draws each object', () => {
    for (const object of OBJECTS) {
      const s = rulerFigure({ unit: 'in', length: 8, start: 0, end: 5, object })
      assertValidFigureSvg(s)
      for (let v = 0; v <= 8; v++) expect(s).toContain(`>${v}<`)
      expect(s).toContain('>inches<')
      expect(s).toContain('an inch ruler')
    }
    const cm = rulerFigure({ unit: 'cm', length: 15, start: 2, end: 9.3, object: 'bolt' })
    assertValidFigureSvg(cm)
    expect(cm).toContain('>centimeters<')
  })

  it('rejects bad input', () => {
    expect(() => rulerFigure({ unit: 'in', length: 13, start: 0, end: 4, object: 'pencil' })).toThrow(RangeError)
    expect(() => rulerFigure({ unit: 'cm', length: 10, start: 1.5, end: 4, object: 'pencil' })).toThrow(RangeError)
    expect(() => rulerFigure({ unit: 'cm', length: 10, start: 4, end: 4, object: 'pencil' })).toThrow(RangeError)
    expect(() => rulerFigure({ unit: 'cm', length: 10, start: 0, end: 11, object: 'pencil' })).toThrow(RangeError)
    expect(() => objectShape('pencil', 0, 5, 10)).toThrow(RangeError)
  })
})

describe('endToEnd', () => {
  it('draws one unit shape per count', () => {
    const s = endToEnd({ rows: [{ type: 'object', object: 'wire', length: 200 }, { type: 'units', unit: 'cube', count: 8, unitPx: 25 }] })
    assertValidFigureSvg(s)
    expect(s.match(/fill-opacity:0.7/g)?.length).toBe(8)
  })

  it('supports labels, mistakes, and breaks', () => {
    const s = endToEnd({
      rows: [
        { type: 'object', object: 'pencil', length: 180, label: 'A' },
        { type: 'units', unit: 'clip', count: 4, unitPx: 30, layout: 'gaps' },
        { type: 'object', object: 'pencil', length: 180, label: 'B' },
        { type: 'units', unit: 'clip', count: 9, unitPx: 30, layout: 'overlap' },
        { type: 'object', object: 'pencil', length: 180, label: 'C' },
        { type: 'units', unit: 'stick', count: 6, unitPx: 30, layout: 'offset' },
      ],
      breaksAfter: [1, 3],
    })
    assertValidFigureSvg(s)
    for (const l of ['A', 'B', 'C']) expect(s).toContain(`>${l}<`)
  })

  it('rejects rows that run off the figure', () => {
    expect(() => endToEnd({ rows: [{ type: 'object', object: 'wire', length: 400 }, { type: 'units', unit: 'cube', count: 2, unitPx: 20 }] })).toThrow(RangeError)
    expect(() => endToEnd({ rows: [{ type: 'object', object: 'wire', length: 100 }, { type: 'units', unit: 'cube', count: 20, unitPx: 30 }] })).toThrow(RangeError)
    expect(() => endToEnd({ rows: [{ type: 'object', object: 'wire', length: 100 }] })).toThrow(RangeError)
  })
})

describe('distanceLine', () => {
  it('draws ticks, labels, jumps, and points', () => {
    const s = distanceLine({ min: 0, max: 20, labelEvery: 5, jumps: [{ from: 3, to: 11, label: '?' }], points: [{ value: 3, label: 'Start' }] })
    assertValidFigureSvg(s)
    for (const v of [0, 5, 10, 15, 20]) expect(s).toContain(`>${v}<`)
    expect(s).not.toContain('>7<')
    expect(s).toContain('>?<')
    expect(s).toContain('>Start<')
    assertValidFigureSvg(distanceLine({ min: 0, max: 100, step: 5, labelEvery: 10 }))
  })

  it('rejects bad input', () => {
    expect(() => distanceLine({ min: 0, max: 30 })).toThrow(RangeError)
    expect(() => distanceLine({ min: 0, max: 10, step: 3 })).toThrow(RangeError)
    expect(() => distanceLine({ min: 0, max: 10, jumps: [{ from: 2, to: 12 }] })).toThrow(RangeError)
    expect(() => distanceLine({ min: 0, max: 10, points: [{ value: 11, label: 'A' }] })).toThrow(RangeError)
  })
})
