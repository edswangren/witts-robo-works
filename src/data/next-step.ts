/**
 * The "next move" suggested after a build: up or down one level on the same code
 * (Tinker → Gear Up → Turbo). Pure: callers pass the level lookup.
 */
import type { Difficulty } from '../templates/types'

export interface NextStep {
  difficulty: Difficulty
  direction: 'up' | 'down'
}

export interface NextStepArgs {
  code: string
  difficulty: Difficulty
  score: number
  total: number
  hasLevel: (code: string, difficulty: Difficulty) => boolean
}

const UP: Partial<Record<Difficulty, Difficulty>> = { easy: 'medium', medium: 'hard' }
const DOWN: Partial<Record<Difficulty, Difficulty>> = { medium: 'easy', hard: 'medium' }

/** 8+ of 10 steps up a level; 5 or fewer steps down. Null when there is no level to go to (or the score is in between). */
export function nextStep({ code, difficulty, score, total, hasLevel }: NextStepArgs): NextStep | null {
  if (score >= total * 0.8) {
    const up = UP[difficulty]
    return up && hasLevel(code, up) ? { difficulty: up, direction: 'up' } : null
  }
  if (score <= total * 0.5) {
    const down = DOWN[difficulty]
    return down && hasLevel(code, down) ? { difficulty: down, direction: 'down' } : null
  }
  return null
}
