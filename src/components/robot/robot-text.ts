import { brand } from '../../config/brand'
import type { Part } from '../../data/robot-parts'
import { EFFORT_IDS, type EffortId } from '../../data/trophies'
import { stationName } from '../trophy-text'

export function partName(id: string): string {
  return brand.robot.parts[id] ?? id
}

/** How to unlock a part, in one short sentence. `medals` is how many medals Witt has now. */
export function partClue(part: Part, medals: number): string {
  const u = part.unlock
  if ('medals' in u) return brand.robot.medalClue(u.medals, medals)
  const [kind, rest] = u.trophy.split(':')
  if (kind === 'effort' && (EFFORT_IDS as readonly string[]).includes(rest)) {
    return brand.trophies.effort[rest as EffortId].clue
  }
  if (kind === 'champion') return brand.trophies.championClue(stationName(Number(rest)))
  return ''
}
