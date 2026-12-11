import { brand } from '../config/brand'
import type { Trophy } from '../data/trophies'
import { TIER_LEVEL } from '../data/trophies'
import { getStandardByCode } from '../data/teks-catalog'

/** Station name for a strand id. */
export function stationName(strandId: number): string {
  return brand.stations[strandId] ?? ''
}

export function trophyName(t: Trophy): string {
  const T = brand.trophies
  switch (t.kind) {
    case 'medal':
      return T.medalName(T.tierNames[t.tier], getStandardByCode(t.code)?.title ?? t.code)
    case 'effort':
      return T.effort[t.effort].name
    case 'champion':
      return T.championName(stationName(t.strandId))
  }
}

/** How to earn it, in one short sentence. */
export function trophyClue(t: Trophy): string {
  const T = brand.trophies
  switch (t.kind) {
    case 'medal':
      return T.tierRule(brand.difficultyLabels[TIER_LEVEL[t.tier]])
    case 'effort':
      return T.effort[t.effort].clue
    case 'champion':
      return T.championClue(stationName(t.strandId))
  }
}
