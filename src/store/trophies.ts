import { storageKey } from '../config/brand'

/**
 * Which trophies Witt has already seen in the Trophy Case. Trophies themselves are derived from the build
 * log (src/data/trophies.ts); this only drives the "New!" tags and the tab bar dot. Losing it just marks
 * everything new again, so it never costs Witt a trophy.
 */
interface TrophyStore {
  version: 1
  seen: string[]
}

const STORAGE_KEY = storageKey('trophies') // 'wrw-trophies'

function load(): TrophyStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    if (parsed && Array.isArray(parsed.seen)) return parsed as TrophyStore
  } catch { /* ignore */ }
  return { version: 1, seen: [] }
}

export function getSeenTrophies(): Set<string> {
  return new Set(load().seen)
}

/** Remember these trophies as seen (adds to what is already stored). */
export function markTrophiesSeen(ids: Iterable<string>) {
  const store = load()
  const seen = new Set(store.seen)
  const before = seen.size
  for (const id of ids) seen.add(id)
  if (seen.size === before) return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, seen: [...seen] } satisfies TrophyStore))
  } catch { /* storage full or blocked: the tags just show again next time */ }
}
