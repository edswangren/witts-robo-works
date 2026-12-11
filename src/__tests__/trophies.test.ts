import { describe, it, expect, beforeEach } from 'vitest'
import {
  allTrophies,
  earnedTrophyIds,
  newTrophies,
  medalId,
  effortId,
  championId,
  medalTiers,
  EFFORT_IDS,
  type HasLevel,
} from '../data/trophies'
import type { Session } from '../store/sessions'
import type { Difficulty } from '../templates/types'
import { strands, getStrand, getStandardByCode } from '../data/teks-catalog'
import { brand, storageKey } from '../config/brand'
import { trophyName, trophyClue } from '../components/trophy-text'

/** A finished set. `day` is days after Dec 1, 2026 (local noon). */
function set(teksCode: string, difficulty: Difficulty, correct: number, opts: { day?: number; hints?: boolean[] | null } = {}): Session {
  const { day = 0, hints = Array(10).fill(false) } = opts
  return {
    id: `${teksCode}-${Math.random()}`,
    date: new Date(2026, 11, 1 + day, 12).toISOString(),
    teksCode,
    difficulty,
    totalProblems: 10,
    correct,
    mistakes: [],
    ...(hints ? { hintsUsed: hints } : {}),
  }
}

/**
 * A fake registry where every catalog code has all three levels, so these tests do not depend on which
 * templates exist yet.
 */
const hasLevel: HasLevel = (code) => !!getStandardByCode(code)
const earned = (sessions: Session[]) => earnedTrophyIds(sessions, hasLevel)
const strand5 = getStrand(5)!.standards.map((s) => s.code)

describe('allTrophies', () => {
  const all = allTrophies(hasLevel)

  it('has unique ids', () => {
    expect(new Set(all.map((t) => t.id)).size).toBe(all.length)
  })

  it('has every effort trophy and a champion for each of the 5 stations', () => {
    for (const e of EFFORT_IDS) expect(all.some((t) => t.id === effortId(e))).toBe(true)
    expect(strands.map((s) => s.id)).toEqual([1, 2, 3, 4, 5])
    for (const { id } of strands) expect(all.some((t) => t.id === championId(id))).toBe(true)
    expect(all.filter((t) => t.kind === 'champion')).toHaveLength(5)
  })

  it('has only medals, effort trophies, and champions', () => {
    expect(new Set(all.map((t) => t.kind))).toEqual(new Set(['medal', 'effort', 'champion']))
  })

  it('has a medal slot only for levels with templates', () => {
    for (const t of all.filter((t) => t.kind === 'medal')) {
      if (t.kind !== 'medal') continue
      expect(medalTiers(t.code, hasLevel)).toContain(t.tier)
    }
    // Every catalog code gets three medal slots when it has all three levels.
    for (const s of strands) {
      for (const { code } of s.standards) {
        for (const tier of ['bronze', 'silver', 'gold'] as const) expect(all.some((t) => t.id === medalId(code, tier))).toBe(true)
      }
    }
  })

  it('skips levels and codes a registry lacks', () => {
    const only: HasLevel = (c, d) => c === '2.11A' && d === 'easy'
    const ids = allTrophies(only).map((t) => t.id)
    expect(ids).toContain(medalId('2.11A', 'bronze'))
    expect(ids).not.toContain(medalId('2.11A', 'silver'))
    expect(ids).not.toContain(medalId('2.2A', 'bronze'))
    expect(ids).toContain(championId(5))
    expect(ids).not.toContain(championId(1))
  })

  it('has no medals or champions with an empty registry, but every effort trophy', () => {
    const none = allTrophies(() => false)
    expect(none.map((t) => t.kind)).toEqual(EFFORT_IDS.map(() => 'effort'))
  })
})

describe('medals', () => {
  it('needs 8 or more on that level', () => {
    expect(earned([set('2.2D', 'easy', 7)]).has(medalId('2.2D', 'bronze'))).toBe(false)
    const e = earned([set('2.2D', 'easy', 8)])
    expect(e.has(medalId('2.2D', 'bronze'))).toBe(true)
    expect(e.has(medalId('2.2D', 'silver'))).toBe(false)
  })

  it('maps medium to silver and hard to gold, each on its own', () => {
    const e = earned([set('2.2D', 'medium', 9), set('2.2D', 'hard', 10)])
    expect(e.has(medalId('2.2D', 'silver'))).toBe(true)
    expect(e.has(medalId('2.2D', 'gold'))).toBe(true)
    expect(e.has(medalId('2.2D', 'bronze'))).toBe(false)
  })

  it('earns nothing for codes outside the catalog', () => {
    const e = earned([set('9.9Z', 'easy', 10)])
    expect([...e].filter((id) => id.includes('9.9Z'))).toEqual([])
  })
})

describe('effort trophies', () => {
  const has = (sessions: Session[], e: (typeof EFFORT_IDS)[number]) => earned(sessions).has(effortId(e))

  it('counts finished sets, whatever the score', () => {
    expect(has([], 'first-set')).toBe(false)
    expect(has([set('2.4A', 'easy', 0)], 'first-set')).toBe(true)
    const nine = Array.from({ length: 9 }, () => set('2.4A', 'easy', 2))
    expect(has(nine, 'sets-10')).toBe(false)
    expect(has([...nine, set('2.4A', 'easy', 2)], 'sets-10')).toBe(true)
    expect(has(Array.from({ length: 25 }, () => set('2.4A', 'easy', 2)), 'sets-25')).toBe(true)
    expect(has(Array.from({ length: 49 }, () => set('2.4A', 'easy', 2)), 'sets-50')).toBe(false)
    expect(has(Array.from({ length: 100 }, () => set('2.4A', 'easy', 2)), 'sets-100')).toBe(true)
  })

  it('perfect needs 10/10; no-spotter also needs every hint unopened and recorded', () => {
    expect(has([set('2.4A', 'easy', 9)], 'perfect')).toBe(false)
    expect(has([set('2.4A', 'easy', 10)], 'perfect')).toBe(true)
    expect(has([set('2.4A', 'easy', 10)], 'perfect-solo')).toBe(true)
    const oneSpot = Array(10).fill(false)
    oneSpot[4] = true
    expect(has([set('2.4A', 'easy', 10, { hints: oneSpot })], 'perfect-solo')).toBe(false)
    expect(has([set('2.4A', 'easy', 10, { hints: null })], 'perfect-solo')).toBe(false)
  })

  it('beast-try is any hard (Turbo) set', () => {
    expect(has([set('2.4A', 'medium', 0)], 'beast-try')).toBe(false)
    expect(has([set('2.4A', 'hard', 0)], 'beast-try')).toBe(true)
  })

  it('comeback needs a 5-or-less set before an 8-or-more set on the same code and level', () => {
    expect(has([set('2.4A', 'easy', 5), set('2.4A', 'easy', 8)], 'comeback')).toBe(true)
    expect(has([set('2.4A', 'easy', 8), set('2.4A', 'easy', 5)], 'comeback')).toBe(false)
    expect(has([set('2.4A', 'easy', 6), set('2.4A', 'easy', 9)], 'comeback')).toBe(false)
    expect(has([set('2.4A', 'easy', 3), set('2.4B', 'easy', 9)], 'comeback')).toBe(false)
    expect(has([set('2.4A', 'easy', 3), set('2.4A', 'medium', 9)], 'comeback')).toBe(false)
  })

  it('week trophies count different days inside any 7-day window', () => {
    const on = (...days: number[]) => days.map((day) => set('2.4A', 'easy', 5, { day }))
    expect(has(on(0, 0, 0), 'week-3')).toBe(false)
    expect(has(on(0, 3, 6), 'week-3')).toBe(true)
    expect(has(on(0, 3, 7), 'week-3')).toBe(false)
    expect(has(on(0, 10, 12, 16), 'week-3')).toBe(true)
    expect(has(on(0, 1, 2, 3), 'week-5')).toBe(false)
    expect(has(on(0, 1, 2, 3, 6), 'week-5')).toBe(true)
  })

  it('explorer needs a set at all five stations', () => {
    const four = [set('2.2A', 'easy', 1), set('2.7A', 'easy', 1), set('2.8A', 'easy', 1), set('2.10A', 'easy', 1)]
    expect(has(four, 'explorer')).toBe(false)
    expect(has([...four, set('9.9Z', 'easy', 1)], 'explorer')).toBe(false)
    expect(has([...four, set('2.11A', 'easy', 1)], 'explorer')).toBe(true)
  })
})

describe('champions', () => {
  it('needs a bronze on every code in the station', () => {
    const sets = strand5.map((c) => set(c, 'easy', 8))
    expect(earned(sets.slice(1)).has(championId(5))).toBe(false)
    expect(earned(sets).has(championId(5))).toBe(true)
    // Silver or gold does not stand in for bronze.
    expect(earned([...sets.slice(1), set(strand5[0], 'hard', 10)]).has(championId(5))).toBe(false)
  })
})

describe('newTrophies', () => {
  it('is empty with no sets', () => {
    expect(newTrophies([], hasLevel)).toEqual([])
  })

  it('lists only what the last set added', () => {
    const first = newTrophies([set('2.4A', 'easy', 8)], hasLevel).map((t) => t.id)
    expect(first).toEqual(expect.arrayContaining([effortId('first-set'), medalId('2.4A', 'bronze')]))
    const again = newTrophies([set('2.4A', 'easy', 8), set('2.4A', 'easy', 9)], hasLevel)
    expect(again).toEqual([])
  })

  it('awards the champion trophy with the last bronze', () => {
    const sets = strand5.map((c) => set(c, 'easy', 8))
    const ids = newTrophies(sets, hasLevel).map((t) => t.id)
    expect(ids).toContain(championId(5))
    expect(ids).toContain(medalId(strand5.at(-1)!, 'bronze'))
  })
})

describe('trophy copy', () => {
  const all = allTrophies(hasLevel)

  it('every trophy has a clean name and clue', () => {
    for (const t of all) {
      for (const text of [trophyName(t), trophyClue(t)]) {
        expect(text.trim().length, t.id).toBeGreaterThan(3)
        expect(text, t.id).not.toMatch(/undefined|NaN|null/)
      }
    }
  })

  it('has copy for every effort trophy', () => {
    expect(Object.keys(brand.trophies.effort).sort()).toEqual([...EFFORT_IDS].sort())
  })
})

describe('trophy store', () => {
  class MemoryStorage {
    m = new Map<string, string>()
    getItem(k: string) { return this.m.get(k) ?? null }
    setItem(k: string, v: string) { this.m.set(k, v) }
    removeItem(k: string) { this.m.delete(k) }
  }
  let storage: MemoryStorage
  beforeEach(() => {
    storage = new MemoryStorage()
    ;(globalThis as { localStorage?: unknown }).localStorage = storage
  })

  it('remembers seen trophies under the trophies key, adding to what is there', async () => {
    const { getSeenTrophies, markTrophiesSeen } = await import('../store/trophies')
    expect(getSeenTrophies().size).toBe(0)
    markTrophiesSeen(['a', 'b'])
    markTrophiesSeen(['b', 'c'])
    expect([...getSeenTrophies()].sort()).toEqual(['a', 'b', 'c'])
    expect(JSON.parse(storage.getItem(storageKey('trophies'))!)).toEqual({ version: 1, seen: ['a', 'b', 'c'] })
  })

  it('treats corrupt storage as nothing seen', async () => {
    const { getSeenTrophies } = await import('../store/trophies')
    storage.setItem(storageKey('trophies'), '{not json')
    expect(getSeenTrophies().size).toBe(0)
    storage.setItem(storageKey('trophies'), '{"seen": 5}')
    expect(getSeenTrophies().size).toBe(0)
  })
})
