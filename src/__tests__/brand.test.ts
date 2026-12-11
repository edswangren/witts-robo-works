import { describe, it, expect } from 'vitest'
import { brand, pick, storageKey } from '../config/brand'

/** Every string in brand, including what the copy functions return for sample arguments. */
function allCopy(value: unknown): string[] {
  if (typeof value === 'string') return [value]
  if (typeof value === 'function') {
    const fn = value as (...a: unknown[]) => unknown
    return allCopy(fn.length === 1 && fn.toString().includes('toLocaleDateString') ? fn(new Date(2026, 8, 1)) : fn(3, 10))
  }
  if (Array.isArray(value)) return value.flatMap(allCopy)
  if (value && typeof value === 'object') return Object.values(value).flatMap(allCopy)
  return []
}

describe('brand config', () => {
  it('storage keys are namespaced with wrw-', () => {
    expect(storageKey('progress')).toBe('wrw-progress')
    expect(storageKey('sessions')).toBe('wrw-sessions')
  })

  it('message arrays are non-empty', () => {
    for (const arr of [brand.greetings, brand.correctMessages, brand.wrongMessages, ...Object.values(brand.sessionComplete)]) {
      expect(arr.length).toBeGreaterThan(0)
      expect(arr).toContain(pick(arr))
    }
  })

  it('uses the workshop difficulty labels and workbench names', () => {
    expect(brand.difficultyLabels).toEqual({ easy: 'Tinker', medium: 'Gear Up', hard: 'Turbo' })
    expect(Object.keys(brand.stations)).toEqual(['1', '2', '3', '4', '5'])
    expect(brand.trophies.effort['beast-try'].clue).toContain(brand.difficultyLabels.hard)
  })

  it('has a blurb for every pacing module, including the review block', () => {
    for (let id = 1; id <= 8; id++) expect(brand.pacing.moduleBlurbs[id], `module ${id}`).toBeTruthy()
  })

  it('keeps Beck’s app and the state test out of the kid copy', () => {
    const copy = allCopy(brand).join('\n')
    for (const word of ['Beck', 'Titans', 'Volt', 'STAAR', 'navy']) expect(copy, word).not.toContain(word)
  })
})
