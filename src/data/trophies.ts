/**
 * Trophy Case: every trophy is derived from the build log (src/store/sessions.ts), so nothing new is stored
 * except which trophies Witt has already been shown (src/store/trophies.ts). Pure: no clock, no storage.
 * Copy lives in brand.trophies.
 *
 * - Medals: one per code per level it has templates for. 8+ on a set earns it.
 *   Bronze = Tinker (easy), silver = Gear Up (medium), gold = Turbo (hard).
 * - Effort trophies: showing up, not accuracy. None can be lost.
 * - Champions: every bronze in a station.
 */
import type { Difficulty } from '../templates/types'
import type { Session } from '../store/sessions'
import { strands, getStrandForCode } from './teks-catalog'

/** Set score (out of 10) that earns a medal. */
export const MEDAL_SCORE = 8

export type Tier = 'bronze' | 'silver' | 'gold'
export const TIERS: readonly Tier[] = ['bronze', 'silver', 'gold']
export const TIER_LEVEL: Record<Tier, Difficulty> = { bronze: 'easy', silver: 'medium', gold: 'hard' }

export const EFFORT_IDS = [
  'first-set',
  'sets-10',
  'sets-25',
  'sets-50',
  'sets-100',
  'perfect',
  'perfect-solo',
  'beast-try',
  'comeback',
  'week-3',
  'week-5',
  'explorer',
] as const
export type EffortId = (typeof EFFORT_IDS)[number]

export type Trophy =
  | { id: string; kind: 'medal'; code: string; tier: Tier }
  | { id: string; kind: 'effort'; effort: EffortId }
  | { id: string; kind: 'champion'; strandId: number }

export type HasLevel = (code: string, d: Difficulty) => boolean

export const medalId = (code: string, tier: Tier) => `medal:${code}:${tier}`
export const effortId = (e: EffortId) => `effort:${e}`
export const championId = (strandId: number) => `champion:${strandId}`

/** Medal slots for a code: only the levels it has templates for. */
export function medalTiers(code: string, hasLevel: HasLevel): Tier[] {
  return TIERS.filter((t) => hasLevel(code, TIER_LEVEL[t]))
}

/** Codes in a station that can earn a bronze, which is what its champion trophy needs. */
function championCodes(strandId: number, hasLevel: HasLevel): string[] {
  const strand = strands.find((s) => s.id === strandId)
  return strand ? strand.standards.map((s) => s.code).filter((c) => hasLevel(c, 'easy')) : []
}

/** Every trophy there is to collect, in display order: effort, champions, then medals. */
export function allTrophies(hasLevel: HasLevel): Trophy[] {
  const out: Trophy[] = EFFORT_IDS.map((e) => ({ id: effortId(e), kind: 'effort' as const, effort: e }))
  for (const { id } of strands) {
    if (championCodes(id, hasLevel).length > 0) out.push({ id: championId(id), kind: 'champion', strandId: id })
  }
  for (const s of strands) {
    for (const st of s.standards) {
      for (const tier of medalTiers(st.code, hasLevel)) {
        out.push({ id: medalId(st.code, tier), kind: 'medal', code: st.code, tier })
      }
    }
  }
  return out
}

/** Local calendar day number of an ISO timestamp, so "days apart" is plain subtraction. */
function dayNumber(iso: string): number {
  const d = new Date(iso)
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000)
}

/** Most distinct workout days inside any 7-day window. */
function bestWeek(sessions: Session[]): number {
  const days = [...new Set(sessions.map((s) => dayNumber(s.date)))].sort((a, b) => a - b)
  let best = 0
  for (let i = 0, j = 0; i < days.length; i++) {
    while (days[i] - days[j] > 6) j++
    best = Math.max(best, i - j + 1)
  }
  return best
}

/** A code and level where a set of 5 or less was later followed by a set of 8 or more. */
function hasComeback(sessions: Session[]): boolean {
  const struggled = new Set<string>()
  for (const s of sessions) {
    const key = `${s.teksCode}|${s.difficulty}`
    if (s.correct >= MEDAL_SCORE && struggled.has(key)) return true
    if (s.correct <= 5) struggled.add(key)
  }
  return false
}

function effortEarned(e: EffortId, sessions: Session[]): boolean {
  const perfect = (s: Session) => s.totalProblems > 0 && s.correct >= s.totalProblems
  switch (e) {
    case 'first-set': return sessions.length >= 1
    case 'sets-10': return sessions.length >= 10
    case 'sets-25': return sessions.length >= 25
    case 'sets-50': return sessions.length >= 50
    case 'sets-100': return sessions.length >= 100
    case 'perfect': return sessions.some(perfect)
    // Older sessions did not record hint use, so they can't prove "no spots".
    case 'perfect-solo': return sessions.some((s) => perfect(s) && !!s.hintsUsed && s.hintsUsed.every((h) => !h))
    case 'beast-try': return sessions.some((s) => s.difficulty === 'hard')
    case 'comeback': return hasComeback(sessions)
    case 'week-3': return bestWeek(sessions) >= 3
    case 'week-5': return bestWeek(sessions) >= 5
    case 'explorer': {
      const visited = new Set(sessions.map((s) => getStrandForCode(s.teksCode)?.id).filter((id) => id !== undefined))
      return strands.every((s) => visited.has(s.id))
    }
  }
}

/** Ids of every trophy the workout log has earned. Chronological session order matters only for "comeback". */
export function earnedTrophyIds(sessions: Session[], hasLevel: HasLevel): Set<string> {
  const earned = new Set<string>()
  // Best set score per code+level.
  const bestAt = new Map<string, number>()
  for (const s of sessions) {
    const k = `${s.teksCode}|${s.difficulty}`
    bestAt.set(k, Math.max(bestAt.get(k) ?? 0, s.correct))
  }

  for (const t of allTrophies(hasLevel)) {
    switch (t.kind) {
      case 'medal':
        if ((bestAt.get(`${t.code}|${TIER_LEVEL[t.tier]}`) ?? 0) >= MEDAL_SCORE) earned.add(t.id)
        break
      case 'effort':
        if (effortEarned(t.effort, sessions)) earned.add(t.id)
        break
      case 'champion':
        break // below, once every medal is in
    }
  }
  for (const t of allTrophies(hasLevel)) {
    if (t.kind !== 'champion') continue
    const need = championCodes(t.strandId, hasLevel).map((c) => medalId(c, 'bronze'))
    if (need.every((id) => earned.has(id))) earned.add(t.id)
  }
  return earned
}

/** Trophies the latest set earned: those earned with it that were not earned without it. */
export function newTrophies(sessions: Session[], hasLevel: HasLevel): Trophy[] {
  if (sessions.length === 0) return []
  const before = earnedTrophyIds(sessions.slice(0, -1), hasLevel)
  const after = earnedTrophyIds(sessions, hasLevel)
  return allTrophies(hasLevel).filter((t) => after.has(t.id) && !before.has(t.id))
}
