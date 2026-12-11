import { describe, it, expect } from 'vitest'
import { baseTenBlocks, baseTenChoices, pairCounters } from '../utils/svg-base-ten'
import { assertValidFigureSvg } from './helpers/xml'

const count = (s: string, re: RegExp) => (s.match(re) ?? []).length
const width = (s: string) => Number(s.match(/^<svg [^>]*?width="([\d.]+)"/)![1])
/** Every x coordinate used by a rect, line, circle, or polygon, so we can check nothing spills past the width. */
const xs = (s: string) => [
  ...[...s.matchAll(/ x="([\d.]+)" y="[\d.]+" width="([\d.]+)"/g)].map((m) => Number(m[1]) + Number(m[2])),
  ...[...s.matchAll(/ cx="([\d.]+)"/g)].map((m) => Number(m[1])),
  ...[...s.matchAll(/points="([^"]+)"/g)].flatMap((m) => m[1].split(' ').map((p) => Number(p.split(',')[0]))),
]

describe('baseTenBlocks', () => {
  it('draws a flat, rod, and cube for each block and stays 360 wide or less', () => {
    const s = baseTenBlocks({ hundreds: 3, tens: 4, ones: 7 })
    assertValidFigureSvg(s)
    expect(width(s)).toBeLessThanOrEqual(360)
    // each flat and rod is a filled rect plus an outline rect; each ones cube is one rect
    expect(count(s, /<rect /g)).toBe(3 * 2 + 4 * 2 + 7)
    for (const x of xs(s)) expect(x).toBeLessThanOrEqual(width(s))
  })

  it('wraps big regrouped counts into rows that still fit', () => {
    for (const c of [{ hundreds: 12 }, { hundreds: 2, tens: 20, ones: 20 }, { thousands: 1, hundreds: 1, tens: 9, ones: 9 }, { hundreds: 11, tens: 9, ones: 9 }]) {
      const s = baseTenBlocks(c)
      assertValidFigureSvg(s)
      expect(width(s)).toBeLessThanOrEqual(360)
      for (const x of xs(s)) expect(x).toBeLessThanOrEqual(width(s))
    }
  })

  it('draws a thousand cube with a top and a side', () => {
    const s = baseTenBlocks({ thousands: 1 })
    assertValidFigureSvg(s)
    expect(count(s, /<path d="M[^"]*Z"/g)).toBeGreaterThanOrEqual(2)
  })

  it('never says how many blocks there are in the default aria-label', () => {
    const s = baseTenBlocks({ hundreds: 4, tens: 2, ones: 5 })
    const label = s.match(/aria-label="([^"]*)"/)![1]
    expect(label).not.toMatch(/\d/)
    expect(s).not.toMatch(/<title/)
    expect(s).not.toMatch(/<text/)
  })

  it('uses currentColor and the figure fill token, no theme colors', () => {
    const s = baseTenBlocks({ hundreds: 1, tens: 1, ones: 1 })
    expect(s).toContain('var(--figure-fill')
    expect(s).toContain('currentColor')
    expect(s.replace(/var\(--figure-fill,#[0-9a-f]+\)/g, '')).not.toMatch(/#[0-9a-f]{3,6}\b/i)
  })

  it('rejects bad counts', () => {
    expect(() => baseTenBlocks({})).toThrow(RangeError)
    expect(() => baseTenBlocks({ thousands: 2 })).toThrow(RangeError)
    expect(() => baseTenBlocks({ hundreds: 13 })).toThrow(RangeError)
    expect(() => baseTenBlocks({ tens: 21 })).toThrow(RangeError)
    expect(() => baseTenBlocks({ ones: -1 })).toThrow(RangeError)
    expect(() => baseTenBlocks({ ones: 1.5 })).toThrow(RangeError)
  })
})

describe('baseTenChoices', () => {
  it('stacks lettered panels A to D within 360 wide', () => {
    const s = baseTenChoices([{ hundreds: 3, tens: 2 }, { hundreds: 2, tens: 12 }, { hundreds: 3, ones: 20 }, { tens: 20, ones: 5 }])
    assertValidFigureSvg(s)
    expect(width(s)).toBe(360)
    for (const l of ['A', 'B', 'C', 'D']) expect(s).toContain(`>${l}</text>`)
    for (const x of xs(s)) expect(x).toBeLessThanOrEqual(360)
    expect(s).toContain('aria-label="4 pictures of base-ten blocks labeled A to D"')
  })

  it('needs 2 to 4 panels', () => {
    expect(() => baseTenChoices([{ ones: 1 }])).toThrow(RangeError)
    expect(() => baseTenChoices([{ ones: 1 }, { ones: 2 }, { ones: 3 }, { ones: 4 }, { ones: 5 }])).toThrow(RangeError)
    expect(() => baseTenChoices([{ ones: 1 }, { hundreds: 20 }])).toThrow(RangeError)
  })
})

describe('pairCounters', () => {
  it('draws one nut per counter and a ring around each full pair', () => {
    for (const n of [1, 2, 13, 20, 27, 40]) {
      const s = pairCounters({ count: n, layout: 'pairs' })
      assertValidFigureSvg(s)
      expect(count(s, /<polygon /g)).toBe(n)
      expect(count(s, /stroke-dasharray/g)).toBe(Math.floor(n / 2))
      expect(width(s)).toBeLessThanOrEqual(360)
      for (const x of xs(s)) expect(x).toBeLessThanOrEqual(width(s))
    }
  })

  it('draws rows of 10 with no pair rings', () => {
    for (const n of [7, 10, 31, 40]) {
      const s = pairCounters({ count: n, layout: 'rows' })
      assertValidFigureSvg(s)
      expect(count(s, /<polygon /g)).toBe(n)
      expect(s).not.toContain('stroke-dasharray')
      expect(width(s)).toBeLessThanOrEqual(360)
    }
  })

  it('keeps the count out of the default aria-label', () => {
    expect(pairCounters({ count: 17, layout: 'pairs' }).match(/aria-label="([^"]*)"/)![1]).not.toMatch(/\d/)
    expect(pairCounters({ count: 17, layout: 'rows', ariaLabel: 'Bolts' })).toContain('aria-label="Bolts"')
  })

  it('rejects counts outside 1..40', () => {
    expect(() => pairCounters({ count: 0, layout: 'pairs' })).toThrow(RangeError)
    expect(() => pairCounters({ count: 41, layout: 'rows' })).toThrow(RangeError)
    expect(() => pairCounters({ count: 2.5, layout: 'pairs' })).toThrow(RangeError)
  })
})
