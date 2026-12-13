import { describe, it, expect, beforeEach } from 'vitest'
import {
  ART,
  CANVAS_H,
  CANVAS_W,
  PARTS,
  SLOT_LAYER,
  artOf,
  homePlacement,
  newParts,
  nextMedalParts,
  ownedParts,
  partsFromTrophies,
  type PlacedPart,
} from '../data/robot-parts'
import { allTrophies, championId, effortId, EFFORT_IDS, medalId, type HasLevel } from '../data/trophies'
import { getStandardByCode, strands } from '../data/teks-catalog'
import { hasLevel as realHasLevel } from '../templates/registry'
import type { Session } from '../store/sessions'
import type { Difficulty } from '../templates/types'
import { brand } from '../config/brand'
import { partClue, partName } from '../components/robot/robot-text'
import { getLayout, getSeenParts, markPartsSeen, parseRobot, saveLayout } from '../store/robot'

/** Every catalog code has all three levels, so these tests don't depend on which templates exist. */
const hasLevel: HasLevel = (code) => !!getStandardByCode(code)
const codes = strands.flatMap((s) => s.standards.map((st) => st.code))

function set(teksCode: string, difficulty: Difficulty, correct: number, day = 0): Session {
  return {
    id: `${teksCode}-${Math.random()}`,
    date: new Date(2026, 11, 1 + day, 12).toISOString(),
    teksCode,
    difficulty,
    totalProblems: 10,
    correct,
    mistakes: [],
    hintsUsed: Array(10).fill(false),
  }
}

describe('parts catalog', () => {
  it('stacks arms in front of the body but behind the head', () => {
    expect(SLOT_LAYER.arm).toBeGreaterThan(SLOT_LAYER.body)
    expect(SLOT_LAYER.arm).toBeLessThan(SLOT_LAYER.head)
    expect(SLOT_LAYER.leg).toBeLessThan(SLOT_LAYER.body)
  })

  it('has unique ids, real art, and a name for every part', () => {
    expect(new Set(PARTS.map((p) => p.id)).size).toBe(PARTS.length)
    for (const p of PARTS) {
      expect(ART[p.art], p.id).toBeDefined()
      expect(brand.robot.parts[p.id], p.id).toBeTruthy()
      expect(partName(p.id)).toBe(brand.robot.parts[p.id])
    }
    // No stray names for parts that don't exist.
    for (const id of Object.keys(brand.robot.parts)) expect(PARTS.some((p) => p.id === id), id).toBe(true)
  })

  it('unlocks every part with a real trophy or a medal count that can be reached', () => {
    const real = allTrophies(realHasLevel)
    const ids = new Set(real.map((t) => t.id))
    const medals = real.filter((t) => t.kind === 'medal').length
    for (const p of PARTS) {
      if ('trophy' in p.unlock) expect(ids.has(p.unlock.trophy), p.id).toBe(true)
      else expect(p.unlock.medals, p.id).toBeLessThanOrEqual(medals)
    }
  })

  it('gives every effort trophy and every workbench Boss a part', () => {
    const byTrophy = new Set(PARTS.flatMap((p) => ('trophy' in p.unlock ? [p.unlock.trophy] : [])))
    for (const e of EFFORT_IDS) expect(byTrophy.has(effortId(e)), e).toBe(true)
    for (const s of strands) expect(byTrophy.has(championId(s.id)), `champion ${s.id}`).toBe(true)
  })

  it('keeps medal steps close together, up to three parts each, done by 40 medals', () => {
    const counts = PARTS.flatMap((p) => ('medals' in p.unlock ? [p.unlock.medals] : []))
    expect(counts[0]).toBe(1)
    expect(counts[counts.length - 1]).toBe(40)
    for (let i = 1; i < counts.length; i++) {
      expect(counts[i]).toBeGreaterThanOrEqual(counts[i - 1])
      expect(counts[i] - counts[i - 1]).toBeLessThanOrEqual(4)
    }
    for (const n of counts) expect(counts.filter((c) => c === n).length, `${n} medals`).toBeLessThanOrEqual(3)
  })

  it('keeps every part and its home spot inside the build area', () => {
    for (const [id, a] of Object.entries(ART)) {
      expect(a.w, id).toBeLessThanOrEqual(CANVAS_W)
      expect(a.h, id).toBeLessThanOrEqual(CANVAS_H)
      const [x, y] = a.home
      expect(x, id).toBeGreaterThan(0)
      expect(x, id).toBeLessThan(CANVAS_W)
      expect(y, id).toBeGreaterThan(0)
      expect(y, id).toBeLessThan(CANVAS_H)
    }
  })

  it('unlocks paired parts one at a time', () => {
    const pairs = PARTS.filter((p) => artOf(p).pair)
    expect(pairs.some((p) => artOf(p).slot === 'arm')).toBe(true)
    for (const p of pairs) {
      const sameUnlock = PARTS.filter((q) => q.art === p.art && JSON.stringify(q.unlock) === JSON.stringify(p.unlock))
      // The starter kit's two legs are the one exception: a robot needs to stand.
      if (p.art !== 'leg-tube') expect(sameUnlock, p.id).toHaveLength(1)
    }
  })

  it('has a clue for every locked part', () => {
    for (const p of PARTS) expect(partClue(p, 3), p.id).toBeTruthy()
    expect(partClue(PARTS.find((p) => p.id === 'arm-claw-1')!, 0)).toBe('Win your first medal.')
    expect(partClue(PARTS.find((p) => p.id === 'arm-saw-1')!, 4)).toBe('Win 8 medals. You have 4.')
    expect(partClue(PARTS.find((p) => p.id === 'leg-treads')!, 0)).toContain('Shape Shop')
  })
})

describe('owned parts', () => {
  it('starts empty, and the first build brings the starter kit', () => {
    expect(ownedParts([], hasLevel, new Set())).toEqual(new Set())
    const owned = ownedParts([set('2.2A', 'easy', 3)], hasLevel, new Set())
    expect(owned).toEqual(new Set(PARTS.filter((p) => 'trophy' in p.unlock && p.unlock.trophy === 'effort:first-set').map((p) => p.id)))
    expect(owned.has('head-box') && owned.has('body-box') && owned.has('arm-spring-1')).toBe(true)
  })

  it('unlocks medal parts by how many medals are won, any code or level', () => {
    const earned = (n: number) => new Set(codes.slice(0, n).map((c) => medalId(c, 'bronze')))
    expect(partsFromTrophies(earned(0))).not.toContain('arm-claw-1')
    expect(partsFromTrophies(earned(1))).toContain('arm-claw-1')
    expect(partsFromTrophies(earned(2))).toContain('top-antenna')
    expect(partsFromTrophies(earned(7))).toContain('body-can')
    expect(partsFromTrophies(earned(7))).not.toContain('arm-saw-1')
    // Some counts bring a few parts at once.
    expect(partsFromTrophies(earned(8))).toEqual(expect.arrayContaining(['arm-saw-1', 'head-dome']))
    // Silver and gold count too.
    expect(partsFromTrophies(new Set([medalId('2.2A', 'silver'), medalId('2.2A', 'gold')]))).toContain('top-antenna')
  })

  it('unlocks every part once every trophy is won', () => {
    const everything = new Set(allTrophies(realHasLevel).map((t) => t.id))
    expect(partsFromTrophies(everything)).toEqual(PARTS.map((p) => p.id))
  })

  it('keeps parts Witt has seen, even if the log no longer earns them', () => {
    const owned = ownedParts([], hasLevel, new Set(['arm-laser-1', 'not-a-part']))
    expect(owned).toEqual(new Set(['arm-laser-1']))
  })

  it('reports what the latest build unlocked', () => {
    const first = [set('2.4C', 'easy', 10)]
    const parts = newParts(first, hasLevel, new Set()).map((p) => p.id)
    // First Bolt (starter kit), a bronze (1 medal), Perfect Robot, and Solo Builder.
    expect(parts).toContain('head-box')
    expect(parts).toContain('arm-claw-1')
    expect(parts).toContain('chest-star')
    expect(parts).toContain('top-bulb')
    // A second medal: just the antenna.
    expect(newParts([...first, set('2.4A', 'easy', 8, 1)], hasLevel, new Set()).map((p) => p.id)).toEqual(['top-antenna'])
    // Nothing new on a repeat.
    expect(newParts([...first, set('2.4C', 'easy', 10, 1)], hasLevel, new Set())).toEqual([])
    // A part already seen isn't new again.
    expect(newParts([...first, set('2.4A', 'easy', 8, 1)], hasLevel, new Set(['top-antenna']))).toEqual([])
  })

  it('says which parts the next medal step brings, and how many more medals it takes', () => {
    const next = (n: number) => {
      const r = nextMedalParts(codes.slice(0, n).map((c, i) => set(c, 'easy', 9, i)), hasLevel)
      return r && { ids: r.parts.map((p) => p.id), more: r.more }
    }
    expect(next(0)).toEqual({ ids: ['arm-claw-1'], more: 1 })
    expect(next(2)).toEqual({ ids: ['arm-laser-1'], more: 1 })
    expect(next(6)).toEqual({ ids: ['arm-saw-1', 'head-dome'], more: 2 })
    expect(next(40)).toBeUndefined()
  })

  it('reads the next-parts line naturally for one, two, or three parts', () => {
    expect(brand.robot.nextParts(1, 'Claw Arm')).toBe('1 more medal and you get the Claw Arm!')
    expect(brand.robot.nextParts(2, 'Buzz Saw', 'Fishbowl Head')).toBe('2 more medals and you get the Buzz Saw and the Fishbowl Head!')
    expect(brand.robot.nextParts(2, 'A', 'B', 'C')).toBe('2 more medals and you get the A, the B, and the C!')
  })
})

describe('home placement', () => {
  const at = (id: string, x: number): PlacedPart => ({ part: id, x, y: 0.5, rot: 0, flip: false })

  it('puts a part on its home spot', () => {
    const p = homePlacement('head-box', [])
    expect(p).toEqual({ part: 'head-box', x: ART['head-box'].home[0] / CANVAS_W, y: ART['head-box'].home[1] / CANVAS_H, rot: 0, flip: false })
  })

  it('makes a pair: the second arm goes on the other side, mirrored', () => {
    const first = homePlacement('arm-claw-1', [])
    expect(first.x).toBeGreaterThan(0.5)
    expect(first.flip).toBe(false)
    const second = homePlacement('arm-laser-1', [first])
    expect(second.x).toBeLessThan(0.5)
    expect(second.flip).toBe(true)
    expect(second.x).toBeCloseTo(1 - ART['arm-laser'].home[0] / CANVAS_W)
    // Eyes and legs don't count against arms.
    expect(homePlacement('arm-saw-1', [at('eye-cap-red', 0.6), at('leg-tube-1', 0.6)]).flip).toBe(false)
  })

  it('treats an unknown part kindly', () => {
    expect(homePlacement('nope', [])).toEqual({ part: 'nope', x: 0.5, y: 0.5, rot: 0, flip: false })
  })
})

describe('robot store', () => {
  class MemoryStorage {
    m = new Map<string, string>()
    getItem(k: string) { return this.m.get(k) ?? null }
    setItem(k: string, v: string) { this.m.set(k, v) }
    removeItem(k: string) { this.m.delete(k) }
  }
  beforeEach(() => {
    ;(globalThis as { localStorage?: unknown }).localStorage = new MemoryStorage()
  })

  it('reads empty, garbage, or the wrong shape as an empty robot', () => {
    for (const raw of [null, '', 'not json', '42', '[]', '{"seen": "x", "placed": {}}']) {
      expect(parseRobot(raw)).toEqual({ version: 1, seen: [], placed: [] })
    }
  })

  it('drops bad entries, clamps positions, snaps turns, and keeps one of each part', () => {
    const raw = JSON.stringify({
      version: 1,
      seen: ['a', 'a', 3, 'b'],
      placed: [
        { part: 'head-box', x: 0.5, y: 0.2, rot: 0, flip: false },
        { part: 'arm-claw-1', x: 2, y: -1, rot: 100, flip: 'yes' },
        { part: 'body-box', x: 'left', y: 0.5 },
        { part: 'wheel-1', x: Number.NaN, y: 0.5 },
        null,
        { part: 'head-box', x: 0.4, y: 0.3, rot: -45, flip: true },
      ],
    })
    const r = parseRobot(raw)
    expect(r.seen).toEqual(['a', 'b'])
    expect(r.placed).toEqual([
      { part: 'arm-claw-1', x: 1, y: 0, rot: 90, flip: false },
      { part: 'head-box', x: 0.4, y: 0.3, rot: 315, flip: true },
    ])
  })

  it('round-trips the layout and the seen list through wrw-robot', () => {
    markPartsSeen(['head-box', 'body-box'])
    markPartsSeen(['head-box'])
    expect(getSeenParts()).toEqual(new Set(['head-box', 'body-box']))
    const layout: PlacedPart[] = [
      { part: 'body-box', x: 0.5, y: 0.5, rot: 0, flip: false },
      { part: 'arm-claw-1', x: 0.2, y: 0.45, rot: 45, flip: true },
    ]
    saveLayout(layout, () => true)
    expect(getLayout()).toEqual(layout)
    expect(JSON.parse(localStorage.getItem('wrw-robot')!).version).toBe(1)
    expect(getSeenParts()).toEqual(new Set(['head-box', 'body-box']))
  })

  it('keeps placed parts it cannot draw, so a later fix brings them back', () => {
    localStorage.setItem('wrw-robot', JSON.stringify({ version: 1, seen: [], placed: [{ part: 'future-part', x: 0.1, y: 0.1, rot: 0, flip: false }] }))
    saveLayout([{ part: 'body-box', x: 0.5, y: 0.5, rot: 0, flip: false }], (id) => id !== 'future-part')
    expect(getLayout().map((p) => p.part)).toEqual(['future-part', 'body-box'])
  })
})
