import { describe, it, expect } from 'vitest'
import { dataBarGraph, graphChoices, pictograph, pictoIcon, savingsJars, tallyChart, tallyMarks } from '../utils/svg-graphs'
import { assertValidFigureSvg } from './helpers/xml'

const count = (s: string, re: RegExp) => (s.match(re) ?? []).length
const texts = (s: string) => [...s.matchAll(/<text[^>]*>([^<]*)</g)].map((m) => m[1])
const ariaLabel = (s: string) => s.match(/aria-label="([^"]*)"/)?.[1] ?? ''

/** Every figure: well-formed, at most 360 wide, text 12px or more, no <title>. */
function assertPhoneFriendly(svg: string): void {
  assertValidFigureSvg(svg)
  expect(Number(svg.match(/^<svg [^>]*?width="([\d.]+)"/)?.[1])).toBeLessThanOrEqual(360)
  for (const m of svg.matchAll(/font-size="([\d.]+)"/g)) expect(Number(m[1])).toBeGreaterThanOrEqual(12)
  expect(svg).not.toMatch(/<title[\s>]/)
}

describe('pictoIcon', () => {
  it('draws every icon kind with currentColor and the figure fill', () => {
    for (const kind of ['smile', 'gear', 'star', 'robot'] as const) {
      const icon = pictoIcon(kind, 0, 0, 20)
      expect(icon).toContain('currentColor')
      expect(icon).toContain('--figure-fill')
    }
  })
})

describe('pictograph', () => {
  const base = { title: 'Favorite Snacks', categories: ['Apples', 'Grapes', 'Cheese'], icon: 'smile' as const, unit: ['kid', 'kids'] as const }

  it('draws one picture per item with a key of 1', () => {
    const s = pictograph({ ...base, counts: [3, 5, 0] })
    assertPhoneFriendly(s)
    expect(count(s, /<circle [^>]*r="[\d.]+" style="fill:var\(--figure-fill/g)).toBe(3 + 5 + 1) // + the key picture
    expect(texts(s)).toContain('= 1 kid')
  })

  it('draws half as many pictures with a key of 2, and shows a ? for the missing row', () => {
    const s = pictograph({ ...base, counts: [4, 8, 6], perPicture: 2, missing: 2 })
    assertPhoneFriendly(s)
    expect(count(s, /<circle [^>]*style="fill:var\(--figure-fill/g)).toBe(2 + 4 + 1)
    expect(texts(s)).toContain('?')
    expect(texts(s)).toContain('= 2 kids')
  })

  it('fits 12 pictures in a row', () => {
    assertPhoneFriendly(pictograph({ ...base, counts: [12, 1, 2], icon: 'robot' }))
  })

  it('aria-label names the rows and key but not the counts', () => {
    const label = ariaLabel(pictograph({ ...base, counts: [3, 7, 9] }))
    expect(label).toContain('Apples')
    expect(label).not.toMatch(/[379]/)
  })

  it('validates input', () => {
    expect(() => pictograph({ ...base, counts: [3, 5, 1], perPicture: 2 })).toThrow(RangeError)
    expect(() => pictograph({ ...base, counts: [13, 1, 1] })).toThrow(RangeError)
    expect(() => pictograph({ ...base, categories: ['A', 'B', 'C', 'D', 'E'], counts: [1, 1, 1, 1, 1] })).toThrow(RangeError)
    expect(() => pictograph({ ...base, counts: [1, 2] })).toThrow(RangeError)
    expect(() => pictograph({ ...base, counts: [1, 2, 3], missing: 3 })).toThrow(RangeError)
  })
})

describe('dataBarGraph', () => {
  const base = { title: 'Our Pets', categories: ['Dogs', 'Cats', 'Fish', 'Birds'] }

  it('draws a bar per nonzero value and numbers every gridline when there is room', () => {
    const s = dataBarGraph({ ...base, values: [7, 4, 0, 5], valueLabel: 'Number of kids' })
    assertPhoneFriendly(s)
    expect(count(s, /<rect /g)).toBe(3)
    for (const n of ['0', '1', '5', '7']) expect(texts(s)).toContain(n)
    expect(s).toContain('rotate(-90')
  })

  it('skips some numbers when the lines are close together (scale of 1 up to 20)', () => {
    const s = dataBarGraph({ ...base, values: [19, 9, 8, 15], axisMax: 20 })
    assertPhoneFriendly(s)
    expect(texts(s)).toContain('20')
    expect(texts(s)).not.toContain('19')
    expect(count(s, /stroke-opacity="0.25"/g)).toBe(21) // every gridline still drawn
  })

  it('draws sideways bars, scales by 2 or 5, and leaves the missing bar as a ?', () => {
    const h = dataBarGraph({ ...base, values: [10, 25, 15, 5], orientation: 'horizontal', step: 5, missing: 1 })
    assertPhoneFriendly(h)
    expect(count(h, /<rect /g)).toBe(3)
    expect(texts(h)).toContain('?')
    expect(texts(h)).toContain('25')
    const v = dataBarGraph({ ...base, values: [2, 4, 6, 8], step: 2 })
    assertPhoneFriendly(v)
    expect(texts(v)).not.toContain('3')
  })

  it('shrinks long day names so they never touch', () => {
    const s = dataBarGraph({ title: 'Robots Built', categories: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'], values: [1, 2, 3, 4] })
    expect(s).toMatch(/font-size="12"[^>]*>Wednesday</)
  })

  it('aria-label does not give values away', () => {
    expect(ariaLabel(dataBarGraph({ ...base, values: [7, 4, 2, 5] }))).not.toMatch(/\d/)
  })

  it('validates input', () => {
    expect(() => dataBarGraph({ ...base, values: [1, 2, 3] })).toThrow(RangeError)
    expect(() => dataBarGraph({ ...base, values: [1, 2, 3, 4], step: 3 as 2 })).toThrow(RangeError)
    expect(() => dataBarGraph({ ...base, values: [1, 2, 3, 9], axisMax: 8 })).toThrow(RangeError)
    expect(() => dataBarGraph({ ...base, values: [1, 2, 3, 4], step: 2, axisMax: 7 })).toThrow(RangeError)
    expect(() => dataBarGraph({ ...base, values: [1, 2, 3, 30] })).toThrow(RangeError) // more than 20 lines
    expect(() => dataBarGraph({ ...base, categories: ['Dogs', 'Cats', 'Fish', 'Hamsters and mice'], values: [1, 2, 3, 4] })).toThrow(RangeError)
  })
})

describe('tallyChart / tallyMarks', () => {
  it('groups tally marks by five', () => {
    expect(tallyMarks(0, 0, 0)).toBe('')
    expect(count(tallyMarks(4, 0, 0), /<line /g)).toBe(4)
    expect(count(tallyMarks(5, 0, 0), /<line /g)).toBe(5)
    expect(count(tallyMarks(7, 0, 0), /<line /g)).toBe(7)
    expect(count(tallyMarks(10, 0, 0), /<line /g)).toBe(10)
  })

  it('draws a header row and one row per category', () => {
    const s = tallyChart({ title: 'Favorite Snacks', header: ['Snack', 'Tally'], categories: ['Apples', 'Grapes', 'Cheese'], counts: [4, 12, 7] })
    assertPhoneFriendly(s)
    expect(count(s, /<rect /g)).toBe(8)
    expect(count(s, /<line /g)).toBe(4 + 12 + 7)
    expect(ariaLabel(s)).not.toMatch(/\d/)
    expect(() => tallyChart({ header: ['A', 'B'], categories: ['X', 'Y'], counts: [1, 26] })).toThrow(RangeError)
  })
})

describe('graphChoices', () => {
  it('stacks lettered bar graph panels on one scale', () => {
    const s = graphChoices({ kind: 'bar', categories: ['Apples', 'Grapes', 'Cheese'], options: [[4, 7, 6], [7, 4, 6], [4, 6, 7]] })
    assertPhoneFriendly(s)
    for (const l of ['A', 'B', 'C']) expect(texts(s)).toContain(l)
    expect(texts(s)).not.toContain('D')
    expect(ariaLabel(s)).toBe('3 bar graphs labeled A, B, C')
  })

  it('stacks pictograph panels with one shared key', () => {
    const s = graphChoices({ kind: 'picto', categories: ['Red', 'Blue'], options: [[4, 8], [8, 16]], icon: 'robot', perPicture: 2, unit: ['robot', 'robots'] })
    assertPhoneFriendly(s)
    expect(count(s, /Key:/g)).toBe(1)
    expect(texts(s)).toContain('= 2 robots')
  })

  it('validates input', () => {
    expect(() => graphChoices({ kind: 'bar', categories: ['A', 'B'], options: [[1, 2]] })).toThrow(RangeError)
    expect(() => graphChoices({ kind: 'picto', categories: ['A', 'B'], options: [[1, 2], [2, 4]], perPicture: 2 })).toThrow(RangeError)
  })
})

describe('savingsJars', () => {
  it('draws one jar per week, five to a row', () => {
    const s = savingsJars({ jars: 7, amount: '$2', caption: 'Week' })
    assertPhoneFriendly(s)
    expect(count(s, />\$2</g)).toBe(7)
    expect(texts(s)).toContain('Week 7')
    expect(Number(s.match(/height="([\d.]+)"/)?.[1])).toBeGreaterThan(150)
  })

  it('validates input', () => {
    expect(() => savingsJars({ jars: 0, amount: '$2', caption: 'Week' })).toThrow(RangeError)
    expect(() => savingsJars({ jars: 11, amount: '$2', caption: 'Week' })).toThrow(RangeError)
  })
})
