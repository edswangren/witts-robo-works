import { describe, it, expect } from 'vitest'
import {
  pacingModules,
  schoolYear,
  expandTeks,
  getCurrentModule,
  getNextModule,
  getPacingStatus,
  getBreak,
  isBeforeSchoolYear,
  isModuleEndingSoon,
  toIsoDate,
  currentModuleIndex,
  type PacingModule,
} from '../data/pacing'
import { getStandardByCode, strands } from '../data/teks-catalog'

/** Local date (month is 1-based), mid-day by default to prove time of day doesn't matter. */
const d = (y: number, m: number, day: number, h = 12) => new Date(y, m - 1, day, h)
const cur = (date: Date) => getCurrentModule(date)?.id ?? null
const next = (date: Date) => getNextModule(date)?.id ?? null

describe('expandTeks', () => {
  it('expands ranges with en dash or hyphen', () => {
    expect(expandTeks('2.3A–D')).toEqual(['2.3A', '2.3B', '2.3C', '2.3D'])
    expect(expandTeks('2.10A-D')).toEqual(['2.10A', '2.10B', '2.10C', '2.10D'])
  })
  it('passes single codes through', () => {
    expect(expandTeks('2.4B')).toEqual(['2.4B'])
  })
  it('rejects junk and backwards ranges', () => {
    expect(() => expandTeks('2.4')).toThrow()
    expect(() => expandTeks('2.4D–A')).toThrow()
  })
})

/** LISD 2026–27 student holidays outside the three breaks (docs/curriculum.md). */
const HOLIDAYS = [
  '2026-09-07', '2026-09-21', '2026-10-09', '2026-10-12', '2026-10-13', '2026-11-02', '2026-11-03',
  '2027-01-18', '2027-02-12', '2027-02-15', '2027-02-16', '2027-03-26', '2027-03-29', '2027-04-26',
]

/** Every LISD school day of 2026–27, as 'YYYY-MM-DD'. */
function schoolDays(): string[] {
  const out: string[] = []
  for (const t = d(2026, 8, 12); toIsoDate(t) <= schoolYear.lastDay; t.setDate(t.getDate() + 1)) {
    const iso = toIsoDate(t)
    const weekend = t.getDay() === 0 || t.getDay() === 6
    if (!weekend && !getBreak(t) && !HOLIDAYS.includes(iso)) out.push(iso)
  }
  return out
}

describe('pacing data', () => {
  it('every module TEKS code exists in the catalog', () => {
    const missing = pacingModules.flatMap((m) => m.teks.filter((c) => !getStandardByCode(c)))
    expect(missing).toEqual([])
  })

  it('modules have no duplicate codes and match docs/curriculum.md', () => {
    for (const m of pacingModules) expect(new Set(m.teks).size).toBe(m.teks.length)
    expect(pacingModules.find((m) => m.id === 1)!.teks).toEqual([
      '2.4A', '2.4B', '2.7C', '2.10A', '2.10B', '2.10C', '2.10D',
      '2.11A', '2.11B', '2.11C', '2.11D', '2.11E', '2.11F',
    ])
    expect(pacingModules.find((m) => m.id === 4)!.teks).toEqual(['2.2A', '2.2B', '2.2C', '2.2D', '2.2E', '2.2F', '2.4B', '2.9C'])
    expect(pacingModules.find((m) => m.id === 5)!.teks).toEqual([
      '2.3A', '2.3B', '2.3C', '2.3D', '2.4B', '2.8A', '2.8B', '2.8C', '2.8D', '2.8E', '2.9D', '2.9G',
    ])
    expect(pacingModules.find((m) => m.id === 7)!.teks).toEqual(['2.4A', '2.4B', '2.6A', '2.6B', '2.7A', '2.9F'])
  })

  it('modules are ordered, well-formed, and inside the school year', () => {
    expect(pacingModules.map((m) => m.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    for (const [i, m] of pacingModules.entries()) {
      expect(m.start <= m.end).toBe(true)
      expect(m.start >= schoolYear.firstDay && m.end <= schoolYear.lastDay).toBe(true)
      if (i > 0) expect(m.start > pacingModules[i - 1].end).toBe(true) // no overlaps in this calendar
      expect(m.title.length).toBeGreaterThan(0)
      expect(m.kidTitle.length).toBeGreaterThan(0)
    }
    expect(schoolYear.firstDay).toBe('2026-08-12')
    expect(schoolYear.lastDay).toBe('2027-05-27')
  })

  it('dates follow the day-count rule: lessons + pre-unit check + sub-unit quizzes + unit test, back to back', () => {
    const days = schoolDays()
    expect(days).toHaveLength(172)
    // [lessons, sub-units] per Amplify Grade 2 unit.
    const units: [number, number][] = [[18, 4], [25, 4], [12, 3], [15, 3], [18, 3], [21, 2], [11, 3]]
    let i = 0
    for (const [k, [lessons, subs]] of units.entries()) {
      const n = lessons + 1 + subs + 1
      const m = pacingModules[k]
      expect([m.start, m.end], `Unit ${m.id}`).toEqual([days[i], days[i + n - 1]])
      i += n
    }
    const review = pacingModules[7]
    expect([review.start, review.end]).toEqual([days[i], days.at(-1)])
    expect(days.length - i).toBe(16)
  })

  it('every catalog standard is taught in an Amplify unit', () => {
    // Not required by the app, but a gap here would usually mean a typo in the table.
    const taught = new Set(pacingModules.filter((m) => !m.review).flatMap((m) => m.teks))
    const catalog = strands.flatMap((s) => s.standards.map((st) => st.code))
    expect(catalog.filter((c) => !taught.has(c))).toEqual([])
  })

  it('only the last module is review, and it holds exactly the key skills', () => {
    expect(pacingModules.filter((m) => m.review).map((m) => m.id)).toEqual([8])
    const keySkills = strands.flatMap((s) => s.standards.filter((st) => st.readiness).map((st) => st.code))
    expect([...pacingModules.find((m) => m.review)!.teks].sort()).toEqual([...keySkills].sort())
  })
})

describe('toIsoDate', () => {
  it('uses the local calendar day, not UTC', () => {
    expect(toIsoDate(d(2026, 12, 11, 0))).toBe('2026-12-11')
    expect(toIsoDate(d(2026, 12, 11, 23))).toBe('2026-12-11')
  })
})

describe('getCurrentModule / getNextModule', () => {
  it('Dec 11, 2026: Unit 4, Unit 5 next', () => {
    const t = d(2026, 12, 11)
    expect(cur(t)).toBe(4)
    expect(getCurrentModule(t)!.kidTitle).toBe('Big numbers to 1,200')
    expect(next(t)).toBe(5)
    expect(getNextModule(t)!.kidTitle).toBe('Shapes, parts & time')
    expect(isModuleEndingSoon(t)).toBe(false) // ends Jan 20
  })

  it('unit boundaries (units run back to back this year)', () => {
    expect(cur(d(2026, 9, 15))).toBe(1)
    expect(cur(d(2026, 9, 16))).toBe(2)
    expect(cur(d(2026, 11, 5))).toBe(2)
    expect(cur(d(2026, 11, 6))).toBe(3)
    expect(cur(d(2026, 11, 7))).toBe(3) // Saturday inside Unit 3
    expect(cur(d(2026, 12, 7))).toBe(3)
    expect(cur(d(2026, 12, 8))).toBe(4)
    expect(cur(d(2027, 1, 20))).toBe(4)
    expect(cur(d(2027, 1, 21))).toBe(5)
    expect(cur(d(2027, 2, 25))).toBe(5)
    expect(cur(d(2027, 2, 26))).toBe(6)
    expect(cur(d(2027, 4, 12))).toBe(6)
    expect(cur(d(2027, 4, 13))).toBe(7)
    expect(next(d(2027, 4, 13))).toBe(8)
    expect(cur(d(2027, 5, 5))).toBe(7)
  })

  it('shared boundary days go to the new module (made-up calendar)', () => {
    const mod = (id: number, start: string, end: string): PacingModule => ({ id, title: '', kidTitle: '', start, end, teks: [] })
    const mods = [mod(1, '2026-09-01', '2026-09-18'), mod(2, '2026-09-18', '2026-09-30'), mod(3, '2026-09-28', '2026-10-30')]
    expect(currentModuleIndex(d(2026, 9, 17), mods)).toBe(0)
    expect(currentModuleIndex(d(2026, 9, 18), mods)).toBe(1)
    expect(currentModuleIndex(d(2026, 9, 28), mods)).toBe(2) // overlaps M2, which started earlier
    expect(currentModuleIndex(d(2026, 9, 30), mods)).toBe(2)
  })

  it('a gap between modules returns the next one to start (made-up calendar)', () => {
    const mod = (id: number, start: string, end: string): PacingModule => ({ id, title: '', kidTitle: '', start, end, teks: [] })
    const mods = [mod(1, '2026-09-01', '2026-09-18'), mod(2, '2026-09-21', '2026-10-30')]
    expect(currentModuleIndex(d(2026, 9, 19), mods)).toBe(1) // Saturday
    expect(currentModuleIndex(d(2026, 9, 20), mods)).toBe(1)
  })

  it('first and last module days', () => {
    expect(cur(d(2026, 8, 12))).toBe(1)
    expect(next(d(2026, 8, 12))).toBe(2)
    expect(cur(d(2027, 5, 6))).toBe(8)
    expect(next(d(2027, 5, 6))).toBe(null)
    expect(getCurrentModule(d(2027, 5, 6))!.review).toBe(true)
    expect(cur(d(2027, 5, 27))).toBe(8)
    expect(isModuleEndingSoon(d(2027, 5, 24))).toBe(false) // nothing follows
  })

  it('fall break sits inside Unit 3', () => {
    for (const t of [d(2026, 11, 23), d(2026, 11, 27)]) {
      expect(cur(t)).toBe(3)
      expect(next(t)).toBe(4)
      expect(getBreak(t)?.id).toBe('fall')
    }
    expect(getBreak(d(2026, 11, 20))).toBe(null)
    expect(getBreak(d(2026, 11, 30))).toBe(null)
  })

  it('winter break sits inside Unit 4', () => {
    expect(cur(d(2026, 12, 18))).toBe(4)
    for (const t of [d(2026, 12, 21), d(2026, 12, 25), d(2027, 1, 1), d(2027, 1, 4)]) {
      expect(cur(t)).toBe(4)
      expect(next(t)).toBe(5)
      expect(getBreak(t)?.id).toBe('winter')
    }
    expect(getBreak(d(2026, 12, 18))).toBe(null)
    expect(getBreak(d(2027, 1, 5))).toBe(null)
  })

  it('spring break sits inside Unit 6', () => {
    for (const t of [d(2027, 3, 13), d(2027, 3, 15), d(2027, 3, 19), d(2027, 3, 21)]) {
      expect(cur(t)).toBe(6)
      expect(next(t)).toBe(7)
    }
    expect(getBreak(d(2027, 3, 17))?.id).toBe('spring')
    expect(getBreak(d(2027, 3, 13))).toBe(null)
  })

  it('before Aug 12, 2026: the first module', () => {
    for (const t of [d(2026, 8, 11), d(2026, 6, 1), d(2025, 12, 1)]) {
      expect(cur(t)).toBe(1)
      expect(next(t)).toBe(2)
      expect(isBeforeSchoolYear(t)).toBe(true)
      expect(isModuleEndingSoon(t)).toBe(false)
    }
    expect(isBeforeSchoolYear(d(2026, 8, 12))).toBe(false)
  })

  it('after the last module ends, it stays current (made-up calendar)', () => {
    const mod = (id: number, start: string, end: string): PacingModule => ({ id, title: '', kidTitle: '', start, end, teks: [] })
    const mods = [mod(1, '2026-09-01', '2026-09-18'), mod(2, '2026-09-21', '2027-04-16')]
    expect(currentModuleIndex(d(2027, 4, 30), mods)).toBe(1)
    expect(currentModuleIndex(d(2027, 5, 27), mods)).toBe(1)
  })

  it('after May 27, 2027: null', () => {
    for (const t of [d(2027, 5, 28), d(2027, 7, 4), d(2028, 1, 1)]) {
      expect(getCurrentModule(t)).toBe(null)
      expect(getNextModule(t)).toBe(null)
    }
  })

  it('ending-soon window', () => {
    expect(isModuleEndingSoon(d(2026, 12, 21))).toBe(false) // winter break, Unit 4 ends Jan 20
    expect(isModuleEndingSoon(d(2027, 1, 15))).toBe(false) // 5 days out
    expect(isModuleEndingSoon(d(2027, 1, 16))).toBe(true) // 4 days out
    expect(isModuleEndingSoon(d(2027, 1, 20))).toBe(true)
    expect(isModuleEndingSoon(d(2027, 1, 21))).toBe(false) // Unit 5 just started
    expect(isModuleEndingSoon(d(2027, 5, 3))).toBe(true) // Unit 7 ends May 5; review follows
  })
})

describe('getPacingStatus', () => {
  it('Dec 11, 2026', () => {
    const t = d(2026, 12, 11)
    expect(getPacingStatus('2.2A', t)).toBe('now') // numbers to 1,200 is Unit 4
    expect(getPacingStatus('2.2F', t)).toBe('now')
    expect(getPacingStatus('2.9C', t)).toBe('now') // also in Unit 3
    expect(getPacingStatus('2.3A', t)).toBe('next') // Unit 5
    expect(getPacingStatus('2.9G', t)).toBe('next')
    expect(getPacingStatus('2.10A', t)).toBe('done') // Unit 1
    expect(getPacingStatus('2.5A', t)).toBe('done') // Unit 2
    expect(getPacingStatus('2.9A', t)).toBe('done') // Unit 3
    expect(getPacingStatus('2.6A', t)).toBe('later') // Unit 7
    expect(getPacingStatus('2.4D', t)).toBe('later') // Unit 6
  })

  it('now beats next beats done for repeated standards', () => {
    // 2.4B is in every unit.
    expect(getPacingStatus('2.4B', d(2026, 12, 11))).toBe('now')
    // 2.7C is in Units 1–3; on Oct 1 Unit 2 is current.
    expect(getPacingStatus('2.7C', d(2026, 10, 1))).toBe('now')
    // 2.9D was done in Unit 3 and is in Unit 5 (next) on Dec 11.
    expect(getPacingStatus('2.9D', d(2026, 12, 11))).toBe('next')
    // 2.2D was done in Unit 4 and is in the review (next) on May 1.
    expect(getPacingStatus('2.2D', d(2027, 5, 1))).toBe('next')
  })

  it('before the year: module 1 now, module 2 next, nothing done', () => {
    const t = d(2026, 8, 1)
    expect(getPacingStatus('2.10A', t)).toBe('now')
    expect(getPacingStatus('2.5A', t)).toBe('next')
    expect(getPacingStatus('2.8A', t)).toBe('later')
  })

  it('after the year: everything taught in a unit is done', () => {
    const t = d(2027, 6, 1)
    expect(getPacingStatus('2.8A', t)).toBe('done')
    expect(getPacingStatus('2.11F', t)).toBe('done')
    expect(getPacingStatus('9.9Z', t)).toBe('later')
  })

  it('a unit that just ended counts as done', () => {
    expect(getPacingStatus('2.9A', d(2026, 12, 8))).toBe('done')
    expect(getPacingStatus('2.2A', d(2026, 12, 8))).toBe('now')
  })
})
