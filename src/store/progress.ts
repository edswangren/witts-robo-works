import type { Difficulty } from '../templates/types'
import { storageKey } from '../config/brand'

interface DifficultyStats {
  attempted: number
  correct: number
}

interface TeksProgress {
  attempted: number
  correct: number
  lastPracticed: string
  bestStreak: number
  byDifficulty: Partial<Record<Difficulty, DifficultyStats>>
}

interface ProgressStore {
  version: 1
  byTeks: Record<string, TeksProgress>
}

const STORAGE_KEY = storageKey('progress') // 'wrw-progress'

function load(): ProgressStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    // Ignore anything that is not the shape we wrote (hand-edited or corrupt storage).
    if (parsed && typeof parsed.byTeks === 'object' && parsed.byTeks !== null && !Array.isArray(parsed.byTeks)) {
      return parsed as ProgressStore
    }
  } catch { /* ignore */ }
  return { version: 1, byTeks: {} }
}

function save(store: ProgressStore) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
  } catch {
    // Storage full or blocked: keep the app running; this set just is not saved.
  }
}

export function getProgress(teksCode: string): TeksProgress | undefined {
  return load().byTeks[teksCode]
}

export function getAllProgress(): Record<string, TeksProgress> {
  return load().byTeks
}

function update(
  teksCode: string,
  difficulty: Difficulty,
  attempted: number,
  correct: number,
  setScore: number,
) {
  const store = load()
  const existing = store.byTeks[teksCode] ?? {
    attempted: 0,
    correct: 0,
    lastPracticed: '',
    bestStreak: 0,
    byDifficulty: {},
  }

  existing.attempted += attempted
  existing.correct += correct
  existing.lastPracticed = new Date().toISOString()
  if (setScore > existing.bestStreak) existing.bestStreak = setScore

  const diffStats = existing.byDifficulty[difficulty] ?? { attempted: 0, correct: 0 }
  diffStats.attempted += attempted
  diffStats.correct += correct
  existing.byDifficulty[difficulty] = diffStats

  store.byTeks[teksCode] = existing
  save(store)
}

/**
 * Record a finished build (set) on a code. `setScore` is the build's score out of 10, which is what the
 * best build (`bestStreak`) tracks; it defaults to `correct`.
 */
export function recordSession(
  teksCode: string,
  difficulty: Difficulty,
  attempted: number,
  correct: number,
  setScore = correct,
) {
  update(teksCode, difficulty, attempted, correct, setScore)
}

export function getAccuracy(teksCode: string): number | null {
  const p = getProgress(teksCode)
  if (!p || p.attempted === 0) return null
  return Math.round((p.correct / p.attempted) * 100)
}
