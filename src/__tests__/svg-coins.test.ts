import { describe, it, expect } from 'vitest'
import { COIN_VALUE, coinGroups, coinList, coinSet, coinTotal, coinsFromCounts, countCoins, type CoinKind } from '../utils/svg-coins'
import { assertValidFigureSvg } from './helpers/xml'

const count = (s: string, re: RegExp) => (s.match(re) ?? []).length
const width = (s: string) => Number(s.match(/^<svg[^>]*\swidth="([\d.]+)"/)![1])
const fontSizes = (s: string) => [...s.matchAll(/font-size="([\d.]+)"/g)].map((m) => Number(m[1]))
const texts = (s: string) => [...s.matchAll(/<text[^>]*>([^<]*)</g)].map((m) => m[1])
/** Outer coin circles only (ridge rings are dashed). */
const coinCircles = (s: string) => count(s, /<circle (?![^>]*stroke-dasharray)/g)

describe('coin helpers', () => {
  it('values and totals', () => {
    expect(COIN_VALUE).toEqual({ penny: 1, nickel: 5, dime: 10, quarter: 25 })
    expect(coinTotal(['quarter', 'quarter', 'quarter', 'quarter'])).toBe(100)
    expect(coinTotal(['dime', 'nickel', 'penny', 'penny'])).toBe(17)
  })

  it('counts, lists, and expands coins biggest first', () => {
    expect(countCoins(['penny', 'dime', 'dime'])).toEqual({ penny: 1, dime: 2 })
    expect(coinList({ dime: 2, penny: 1 })).toBe('2 dimes and 1 penny')
    expect(coinList({ quarter: 1, nickel: 3, penny: 2 })).toBe('1 quarter, 3 nickels, and 2 pennies')
    expect(coinList({ dime: 1 })).toBe('1 dime')
    expect(coinsFromCounts({ penny: 2, quarter: 1, dime: 1 })).toEqual(['quarter', 'dime', 'penny', 'penny'])
  })
})

describe('coinSet', () => {
  it('draws one coin per entry with value labels and no total', () => {
    const coins: CoinKind[] = ['quarter', 'dime', 'nickel', 'penny']
    const s = coinSet({ coins })
    assertValidFigureSvg(s)
    expect(coinCircles(s)).toBe(4)
    expect(texts(s)).toEqual(['25¢', '10¢', '5¢', '1¢'])
    expect(s).toContain('aria-label="Coins: 1 quarter, 1 dime, 1 nickel, and 1 penny"')
    expect(s).not.toContain('41')
  })

  it('draws coins in size order dime < penny < nickel < quarter', () => {
    const s = coinSet({ coins: ['dime', 'penny', 'nickel', 'quarter'] })
    const radii = [...s.matchAll(/<circle (?![^>]*stroke-dasharray)[^>]*\sr="([\d.]+)"/g)].map((m) => Number(m[1]))
    expect(radii).toEqual([...radii].sort((a, b) => a - b))
    expect(new Set(radii).size).toBe(4)
  })

  it('letter mode shows letters and a key naming only the coins shown', () => {
    const s = coinSet({ coins: ['quarter', 'quarter', 'dime', 'penny'], label: 'letter' })
    assertValidFigureSvg(s)
    const t = texts(s)
    expect(t.slice(0, 4)).toEqual(['Q', 'Q', 'D', 'P'])
    expect(t).toContain('Q = quarter')
    expect(t).toContain('P = penny')
    expect(t).not.toContain('N = nickel')
    expect(t.join(' ')).not.toMatch(/¢/)
  })

  it('wraps long collections and stays phone-sized with readable text', () => {
    const many: CoinKind[] = [...Array<CoinKind>(8).fill('quarter'), ...Array<CoinKind>(8).fill('penny')]
    for (const label of ['value', 'letter'] as const) {
      const s = coinSet({ coins: many, label })
      assertValidFigureSvg(s)
      expect(width(s)).toBeLessThanOrEqual(360)
      for (const f of fontSizes(s)) expect(f).toBeGreaterThanOrEqual(12)
      const xs = [...s.matchAll(/<circle [^>]*cx="([\d.]+)"[^>]*r="([\d.]+)"/g)].map((m) => Number(m[1]) + Number(m[2]))
      for (const x of xs) expect(x).toBeLessThanOrEqual(width(s))
    }
  })

  it('uses currentColor and the figure fill only', () => {
    const s = coinSet({ coins: ['penny', 'nickel'] })
    expect(s).toContain('var(--figure-fill')
    expect(s).not.toMatch(/#[0-9a-f]{3,6}"/i)
    expect(s).not.toMatch(/<title/)
  })

  it('rejects empty or huge collections', () => {
    expect(() => coinSet({ coins: [] })).toThrow(RangeError)
    expect(() => coinSet({ coins: Array<CoinKind>(17).fill('penny') })).toThrow(RangeError)
  })
})

describe('coinGroups', () => {
  it('labels rows A, B, C and describes each group without totals', () => {
    const s = coinGroups({ groups: [['quarter', 'dime'], ['dime', 'nickel', 'nickel'], ['quarter', 'quarter', 'dime', 'dime', 'nickel', 'nickel']] })
    assertValidFigureSvg(s)
    expect(width(s)).toBeLessThanOrEqual(360)
    const t = texts(s)
    expect(t.slice(0, 3).length).toBe(3)
    for (const l of ['A', 'B', 'C']) expect(t).toContain(l)
    expect(coinCircles(s)).toBe(11)
    expect(s).toContain('Group A: 1 quarter and 1 dime.')
    expect([...texts(s), s.match(/aria-label="([^"]*)"/)![1]].join(' ')).not.toMatch(/35|70|¢/)
    for (const f of fontSizes(s)) expect(f).toBeGreaterThanOrEqual(12)
  })

  it('keeps six quarters inside the figure', () => {
    const s = coinGroups({ groups: [Array<CoinKind>(6).fill('quarter'), ['penny']] })
    const rights = [...s.matchAll(/<circle [^>]*cx="([\d.]+)"[^>]*r="([\d.]+)"/g)].map((m) => Number(m[1]) + Number(m[2]))
    for (const x of rights) expect(x).toBeLessThanOrEqual(360)
  })

  it('rejects bad groups', () => {
    expect(() => coinGroups({ groups: [['dime']] })).toThrow(RangeError)
    expect(() => coinGroups({ groups: [['dime'], []] })).toThrow(RangeError)
    expect(() => coinGroups({ groups: [['dime'], Array<CoinKind>(7).fill('dime')] })).toThrow(RangeError)
  })
})
