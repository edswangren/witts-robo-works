/**
 * Robot parts: what Witt builds his robot from. Every part is unlocked by a trophy (src/data/trophies.ts),
 * so parts are derived from the build log like trophies are. Nothing earned is stored; src/store/robot.ts
 * keeps only which parts Witt has seen and where he put them. Pure: no clock, no storage, no JSX.
 * Names live in brand.robot.parts; art lives in src/components/robot/PartArt.tsx.
 *
 * - First Bolt (the first build) unlocks a starter kit, so the robot is never empty.
 * - Every other effort trophy and every workbench Boss unlocks one part.
 * - Medals unlock parts by count: the 1st medal, the 2nd, ... up to all of them (MEDAL_MILESTONES).
 * - Things that come in pairs (arms, legs, eyes, wheels) unlock one at a time, so Witt can mix and match.
 *   Some come again later as a second copy (`arm-claw-2`), so he can make a matching pair too.
 *
 * Never rename a shipped part id: the saved layout and the seen list are keyed by it.
 */
import type { HasLevel } from './trophies'
import { earnedTrophyIds } from './trophies'
import type { Session } from '../store/sessions'

/** The build area, in SVG units. Positions are stored as 0..1 of these, so a robot looks the same on any screen. */
export const CANVAS_W = 320
export const CANVAS_H = 400

/** Where a part goes on a robot. Decides its default spot and its stacking layer. */
export type Slot = 'back' | 'leg' | 'arm' | 'body' | 'head' | 'face' | 'chest' | 'shoulder' | 'top'

/**
 * Stacking, back to front: wings, legs, the body, arms, then the head and its face.
 * Arms sit in front of the body so a blaster dropped on the chest stays in view (the bolt
 * on each arm's shoulder end reads as "attached").
 */
export const SLOT_LAYER: Record<Slot, number> = {
  back: 0,
  leg: 1,
  body: 2,
  arm: 3,
  head: 4,
  face: 5,
  chest: 5,
  shoulder: 6,
  top: 6,
}

/** One drawing. Several parts can share art (a second claw arm). Sizes and spots are in canvas units. */
export interface PartArtSpec {
  slot: Slot
  /** Bounding box, centered on the part's position. */
  w: number
  h: number
  /** Default center when Witt taps it in the parts box. */
  home: [number, number]
  /** Comes in pairs: home is the robot's right-hand side (viewer's right), mirrored for the second one. */
  pair?: boolean
}

/** Every drawing, by art id. Arms are drawn reaching right from a shoulder at their left edge. */
export const ART = {
  // heads
  'head-box': { slot: 'head', w: 104, h: 84, home: [160, 104] },
  'head-gold': { slot: 'head', w: 104, h: 84, home: [160, 104] },
  'head-dome': { slot: 'head', w: 100, h: 92, home: [160, 100] },
  'head-tv': { slot: 'head', w: 112, h: 92, home: [160, 100] },
  'head-dino': { slot: 'head', w: 120, h: 92, home: [164, 102] },
  'head-disco': { slot: 'head', w: 96, h: 100, home: [160, 98] },
  // bodies (each has a neck on top)
  'body-box': { slot: 'body', w: 124, h: 120, home: [160, 206] },
  'body-can': { slot: 'body', w: 112, h: 120, home: [160, 206] },
  'body-gumball': { slot: 'body', w: 124, h: 124, home: [160, 206] },
  // arms and arm weapons
  'arm-spring': { slot: 'arm', w: 92, h: 44, home: [262, 196], pair: true },
  'arm-claw': { slot: 'arm', w: 96, h: 56, home: [264, 196], pair: true },
  'arm-wrench': { slot: 'arm', w: 100, h: 44, home: [266, 196], pair: true },
  'arm-laser': { slot: 'arm', w: 104, h: 56, home: [268, 196], pair: true },
  'arm-boing': { slot: 'arm', w: 100, h: 52, home: [266, 196], pair: true },
  'arm-saw': { slot: 'arm', w: 100, h: 64, home: [266, 196], pair: true },
  'arm-freeze': { slot: 'arm', w: 104, h: 60, home: [268, 196], pair: true },
  'arm-tickle': { slot: 'arm', w: 104, h: 52, home: [268, 196], pair: true },
  'arm-banana': { slot: 'arm', w: 100, h: 56, home: [266, 196], pair: true },
  'arm-octo': { slot: 'arm', w: 96, h: 72, home: [264, 204], pair: true },
  'arm-zap': { slot: 'arm', w: 100, h: 72, home: [266, 196], pair: true },
  'arm-chomp': { slot: 'arm', w: 104, h: 64, home: [268, 196], pair: true },
  'arm-sword': { slot: 'arm', w: 112, h: 44, home: [272, 196], pair: true },
  'arm-bubble': { slot: 'arm', w: 104, h: 64, home: [268, 196], pair: true },
  'arm-lava': { slot: 'arm', w: 100, h: 64, home: [266, 196], pair: true },
  'arm-pizza': { slot: 'arm', w: 104, h: 60, home: [268, 196], pair: true },
  'arm-hammer': { slot: 'arm', w: 100, h: 76, home: [266, 196], pair: true },
  'arm-megaclaw': { slot: 'arm', w: 112, h: 84, home: [272, 192], pair: true },
  // legs and wheels
  'leg-tube': { slot: 'leg', w: 40, h: 84, home: [188, 300], pair: true },
  'leg-spring': { slot: 'leg', w: 44, h: 88, home: [190, 302], pair: true },
  wheel: { slot: 'leg', w: 64, h: 64, home: [196, 304], pair: true },
  'leg-treads': { slot: 'leg', w: 164, h: 64, home: [160, 304] },
  // face
  'eye-cap-red': { slot: 'face', w: 36, h: 36, home: [182, 96], pair: true },
  'eye-cap-blue': { slot: 'face', w: 36, h: 36, home: [182, 96], pair: true },
  'eye-goggle': { slot: 'face', w: 44, h: 44, home: [184, 96], pair: true },
  'mouth-smile': { slot: 'face', w: 40, h: 20, home: [160, 126] },
  'mouth-teeth': { slot: 'face', w: 48, h: 24, home: [160, 128] },
  mustache: { slot: 'face', w: 60, h: 22, home: [160, 120] },
  // chest
  'chest-gear': { slot: 'chest', w: 44, h: 44, home: [138, 216] },
  'chest-star': { slot: 'chest', w: 40, h: 40, home: [182, 200] },
  'chest-flames': { slot: 'chest', w: 64, h: 44, home: [160, 238] },
  'chest-lights': { slot: 'chest', w: 72, h: 32, home: [160, 196] },
  'chest-coins': { slot: 'chest', w: 44, h: 44, home: [184, 222] },
  // shoulder
  'shoulder-rockets': { slot: 'shoulder', w: 60, h: 52, home: [238, 146], pair: true },
  // top of the head
  'top-antenna': { slot: 'top', w: 36, h: 52, home: [172, 40] },
  'top-propeller': { slot: 'top', w: 76, h: 44, home: [160, 50] },
  'top-bulb': { slot: 'top', w: 36, h: 52, home: [160, 40] },
  'top-crown': { slot: 'top', w: 68, h: 44, home: [160, 54] },
  'top-unicorn': { slot: 'top', w: 40, h: 64, home: [160, 36] },
  'top-radar': { slot: 'top', w: 64, h: 60, home: [138, 42] },
  // back
  'back-jetpack': { slot: 'back', w: 156, h: 108, home: [160, 216] },
  'back-wings': { slot: 'back', w: 300, h: 132, home: [160, 192] },
  'back-cape': { slot: 'back', w: 150, h: 156, home: [160, 232] },
  'back-booster': { slot: 'back', w: 72, h: 124, home: [104, 228] },
  'back-tail': { slot: 'back', w: 108, h: 76, home: [238, 278] },
  'back-volcano': { slot: 'back', w: 96, h: 140, home: [240, 172] },
} as const satisfies Record<string, PartArtSpec>

export type ArtId = keyof typeof ART

/** What unlocks a part: one trophy id, or a number of medals of any kind. */
export type Unlock = { trophy: string } | { medals: number }

export interface Part {
  id: string
  art: ArtId
  unlock: Unlock
}

const trophy = (id: string): Unlock => ({ trophy: id })
const medals = (n: number): Unlock => ({ medals: n })

/**
 * Medal counts that unlock parts. Something at every medal at first, then two or three parts together
 * every 2 to 4 medals, done at 40: about one Tinker medal per topic, so no part needs Turbo or all 129
 * medal slots. Keep the counts in order; parts that share a count unlock together.
 */
export const PARTS: readonly Part[] = [
  // Starter kit: First Bolt (the first build, any score).
  { id: 'head-box', art: 'head-box', unlock: trophy('effort:first-set') },
  { id: 'body-box', art: 'body-box', unlock: trophy('effort:first-set') },
  { id: 'eye-cap-red', art: 'eye-cap-red', unlock: trophy('effort:first-set') },
  { id: 'eye-cap-blue', art: 'eye-cap-blue', unlock: trophy('effort:first-set') },
  { id: 'mouth-smile', art: 'mouth-smile', unlock: trophy('effort:first-set') },
  { id: 'arm-spring-1', art: 'arm-spring', unlock: trophy('effort:first-set') },
  { id: 'leg-tube-1', art: 'leg-tube', unlock: trophy('effort:first-set') },
  { id: 'leg-tube-2', art: 'leg-tube', unlock: trophy('effort:first-set') },

  // Medals, by how many Witt has won.
  { id: 'arm-claw-1', art: 'arm-claw', unlock: medals(1) },
  { id: 'top-antenna', art: 'top-antenna', unlock: medals(2) },
  { id: 'arm-laser-1', art: 'arm-laser', unlock: medals(3) },
  { id: 'wheel-1', art: 'wheel', unlock: medals(4) },
  { id: 'eye-goggle-1', art: 'eye-goggle', unlock: medals(4) },
  { id: 'arm-boing-1', art: 'arm-boing', unlock: medals(5) },
  { id: 'mouth-teeth', art: 'mouth-teeth', unlock: medals(6) },
  { id: 'body-can', art: 'body-can', unlock: medals(6) },
  { id: 'arm-saw-1', art: 'arm-saw', unlock: medals(8) },
  { id: 'head-dome', art: 'head-dome', unlock: medals(8) },
  { id: 'leg-spring-1', art: 'leg-spring', unlock: medals(10) },
  { id: 'arm-freeze', art: 'arm-freeze', unlock: medals(10) },
  { id: 'shoulder-rockets', art: 'shoulder-rockets', unlock: medals(10) },
  { id: 'eye-goggle-2', art: 'eye-goggle', unlock: medals(12) },
  { id: 'arm-tickle', art: 'arm-tickle', unlock: medals(12) },
  { id: 'wheel-2', art: 'wheel', unlock: medals(14) },
  { id: 'arm-banana', art: 'arm-banana', unlock: medals(14) },
  { id: 'head-tv', art: 'head-tv', unlock: medals(16) },
  { id: 'arm-octo', art: 'arm-octo', unlock: medals(16) },
  { id: 'mustache', art: 'mustache', unlock: medals(18) },
  { id: 'arm-zap', art: 'arm-zap', unlock: medals(18) },
  { id: 'back-wings', art: 'back-wings', unlock: medals(20) },
  { id: 'arm-chomp', art: 'arm-chomp', unlock: medals(20) },
  { id: 'leg-spring-2', art: 'leg-spring', unlock: medals(20) },
  { id: 'arm-sword', art: 'arm-sword', unlock: medals(23) },
  { id: 'top-unicorn', art: 'top-unicorn', unlock: medals(23) },
  { id: 'arm-bubble', art: 'arm-bubble', unlock: medals(26) },
  { id: 'head-dino', art: 'head-dino', unlock: medals(26) },
  { id: 'arm-lava', art: 'arm-lava', unlock: medals(29) },
  { id: 'back-volcano', art: 'back-volcano', unlock: medals(29) },
  { id: 'arm-pizza', art: 'arm-pizza', unlock: medals(32) },
  { id: 'body-gumball', art: 'body-gumball', unlock: medals(32) },
  { id: 'arm-claw-2', art: 'arm-claw', unlock: medals(36) },
  { id: 'head-disco', art: 'head-disco', unlock: medals(36) },
  { id: 'arm-laser-2', art: 'arm-laser', unlock: medals(36) },
  { id: 'arm-hammer', art: 'arm-hammer', unlock: medals(40) },
  { id: 'head-gold', art: 'head-gold', unlock: medals(40) },

  // Effort trophies: showing up.
  { id: 'chest-gear', art: 'chest-gear', unlock: trophy('effort:sets-10') },
  { id: 'back-jetpack', art: 'back-jetpack', unlock: trophy('effort:sets-25') },
  { id: 'back-tail', art: 'back-tail', unlock: trophy('effort:sets-50') },
  { id: 'top-crown', art: 'top-crown', unlock: trophy('effort:sets-100') },
  { id: 'chest-star', art: 'chest-star', unlock: trophy('effort:perfect') },
  { id: 'top-bulb', art: 'top-bulb', unlock: trophy('effort:perfect-solo') },
  { id: 'back-booster', art: 'back-booster', unlock: trophy('effort:beast-try') },
  { id: 'arm-wrench', art: 'arm-wrench', unlock: trophy('effort:comeback') },
  { id: 'chest-flames', art: 'chest-flames', unlock: trophy('effort:week-3') },
  { id: 'back-cape', art: 'back-cape', unlock: trophy('effort:week-5') },
  { id: 'top-propeller', art: 'top-propeller', unlock: trophy('effort:explorer') },

  // Workbench Boss trophies: a bronze on every part at a workbench.
  { id: 'arm-megaclaw', art: 'arm-megaclaw', unlock: trophy('champion:1') },
  { id: 'chest-lights', art: 'chest-lights', unlock: trophy('champion:2') },
  { id: 'leg-treads', art: 'leg-treads', unlock: trophy('champion:3') },
  { id: 'top-radar', art: 'top-radar', unlock: trophy('champion:4') },
  { id: 'chest-coins', art: 'chest-coins', unlock: trophy('champion:5') },
]

const BY_ID = new Map(PARTS.map((p) => [p.id, p]))

export function getPart(id: string): Part | undefined {
  return BY_ID.get(id)
}

export function artOf(part: Part): PartArtSpec {
  return ART[part.art]
}

function medalCount(earned: Set<string>): number {
  let n = 0
  for (const id of earned) if (id.startsWith('medal:')) n++
  return n
}

function unlocked(u: Unlock, earned: Set<string>, medals: number): boolean {
  return 'trophy' in u ? earned.has(u.trophy) : medals >= u.medals
}

/** Part ids the earned trophies unlock, in catalog order. */
export function partsFromTrophies(earned: Set<string>): string[] {
  const m = medalCount(earned)
  return PARTS.filter((p) => unlocked(p.unlock, earned, m)).map((p) => p.id)
}

/**
 * Parts Witt owns: what the build log unlocks, plus every part he has already seen. The seen list is a
 * ratchet, so a rule or template change never takes a part away.
 */
export function ownedParts(sessions: Session[], hasLevel: HasLevel, seen: Set<string>): Set<string> {
  const owned = new Set(partsFromTrophies(earnedTrophyIds(sessions, hasLevel)))
  for (const id of seen) if (BY_ID.has(id)) owned.add(id)
  return owned
}

/** Parts the latest build unlocked: owned with it, not owned (or seen) without it. Catalog order. */
export function newParts(sessions: Session[], hasLevel: HasLevel, seen: Set<string>): Part[] {
  if (sessions.length === 0) return []
  const before = ownedParts(sessions.slice(0, -1), hasLevel, seen)
  const after = ownedParts(sessions, hasLevel, seen)
  return PARTS.filter((p) => after.has(p.id) && !before.has(p.id))
}

/** The next parts medals will unlock (one or more together), and how many more medals it takes. */
export interface NextParts {
  parts: Part[]
  more: number
}

/** What the next medal step brings. Undefined once every medal part is won. */
export function nextMedalParts(sessions: Session[], hasLevel: HasLevel): NextParts | undefined {
  const m = medalCount(earnedTrophyIds(sessions, hasLevel))
  const at = PARTS.flatMap((p) => ('medals' in p.unlock && p.unlock.medals > m ? [p.unlock.medals] : []))
  if (at.length === 0) return undefined
  const step = Math.min(...at)
  return { parts: PARTS.filter((p) => 'medals' in p.unlock && p.unlock.medals === step), more: step - m }
}

/** A part on the build area. x and y are the part's center, 0..1 of the canvas. */
export interface PlacedPart {
  part: string
  x: number
  y: number
  /** Degrees clockwise, a multiple of TURN_STEP. */
  rot: number
  /** Mirrored left to right. */
  flip: boolean
}

export const TURN_STEP = 45

/**
 * Where a part lands when Witt taps it in the parts box: its home spot. A paired part (arm, leg, eye) goes
 * on whichever side has fewer parts of its slot, mirrored on the left, so two taps make a pair.
 */
export function homePlacement(partId: string, placed: PlacedPart[]): PlacedPart {
  const part = getPart(partId)
  if (!part) return { part: partId, x: 0.5, y: 0.5, rot: 0, flip: false }
  const art = artOf(part)
  const [hx, hy] = art.home
  let x = hx
  let flip = false
  if (art.pair) {
    const sameSlot = placed.filter((p) => {
      const other = getPart(p.part)
      return other && artOf(other).slot === art.slot
    })
    const right = sameSlot.filter((p) => p.x >= 0.5).length
    const left = sameSlot.length - right
    if (right > left) {
      x = CANVAS_W - hx
      flip = true
    }
  }
  return { part: partId, x: x / CANVAS_W, y: hy / CANVAS_H, rot: 0, flip }
}
