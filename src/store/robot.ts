import { storageKey } from '../config/brand'
import { TURN_STEP, type PlacedPart } from '../data/robot-parts'

/**
 * Witt's robot: which parts he has seen and where he put them. Parts themselves are derived from the
 * build log (src/data/robot-parts.ts). The seen list drives the "New!" tags and the tab dot, and doubles as
 * a ratchet: a part he has seen stays his even if a rule changes. Losing this store loses only the layout;
 * the parts come back from the build log.
 */
interface RobotStore {
  version: 1
  seen: string[]
  /** Parts on the build area, back to front within each layer. One of each part id at most. */
  placed: PlacedPart[]
}

const STORAGE_KEY = storageKey('robot') // 'wrw-robot'

const clamp01 = (n: number) => Math.min(1, Math.max(0, n))

/** One saved placement, or null if it isn't one (hand-edited or corrupt storage). */
function readPlaced(raw: unknown): PlacedPart | null {
  if (!raw || typeof raw !== 'object') return null
  const p = raw as Record<string, unknown>
  if (typeof p.part !== 'string' || typeof p.x !== 'number' || typeof p.y !== 'number') return null
  if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return null
  const rot = typeof p.rot === 'number' && Number.isFinite(p.rot) ? p.rot : 0
  return {
    part: p.part,
    x: clamp01(p.x),
    y: clamp01(p.y),
    rot: (((Math.round(rot / TURN_STEP) * TURN_STEP) % 360) + 360) % 360,
    flip: p.flip === true,
  }
}

/** Validate what was stored. Bad entries are dropped, the rest kept. Unknown part ids are kept (not drawn). */
export function parseRobot(raw: string | null): RobotStore {
  const empty: RobotStore = { version: 1, seen: [], placed: [] }
  let parsed: unknown
  try {
    parsed = raw ? JSON.parse(raw) : null
  } catch {
    return empty
  }
  if (!parsed || typeof parsed !== 'object') return empty
  const o = parsed as Record<string, unknown>
  const seen = Array.isArray(o.seen) ? o.seen.filter((s): s is string => typeof s === 'string') : []
  const placed: PlacedPart[] = []
  if (Array.isArray(o.placed)) {
    for (const r of o.placed) {
      const p = readPlaced(r)
      if (!p) continue
      // One of each part: a later duplicate wins (it was in front).
      const i = placed.findIndex((q) => q.part === p.part)
      if (i >= 0) placed.splice(i, 1)
      placed.push(p)
    }
  }
  return { version: 1, seen: [...new Set(seen)], placed }
}

function load(): RobotStore {
  try {
    return parseRobot(localStorage.getItem(STORAGE_KEY))
  } catch {
    return parseRobot(null)
  }
}

function save(store: RobotStore) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
  } catch {
    // Storage full or blocked: the robot still works for this visit, it just isn't saved.
  }
}

export function getSeenParts(): Set<string> {
  return new Set(load().seen)
}

export function markPartsSeen(ids: Iterable<string>) {
  const store = load()
  const seen = new Set(store.seen)
  const before = seen.size
  for (const id of ids) seen.add(id)
  if (seen.size === before) return
  save({ ...store, seen: [...seen] })
}

export function getLayout(): PlacedPart[] {
  return load().placed
}

/** Save the layout. Keeps placed parts this version can't draw (unknown ids), so a later fix brings them back. */
export function saveLayout(placed: PlacedPart[], known: (id: string) => boolean) {
  const store = load()
  const hidden = store.placed.filter((p) => !known(p.part) && !placed.some((q) => q.part === p.part))
  save({ ...store, placed: [...hidden, ...placed] })
}
