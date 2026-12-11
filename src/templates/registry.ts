import type { ProblemTemplate, Difficulty } from './types'
import { teks22Templates } from './strand-1/teks-2.2'
import { teks23Templates } from './strand-1/teks-2.3'
import { teks24Templates } from './strand-1/teks-2.4'
import { teks25Templates } from './strand-1/teks-2.5'
import { teks26Templates } from './strand-1/teks-2.6'
import { teks27Templates } from './strand-2/teks-2.7'
import { teks28Templates } from './strand-3/teks-2.8'
import { teks29Templates } from './strand-3/teks-2.9'
import { teks210Templates } from './strand-4/teks-2.10'
import { teks211Templates } from './strand-5/teks-2.11'

// All Grade 2 template files are wired here. Content agents fill the arrays; this file should not need edits.
const allTemplates: ProblemTemplate[] = [
  ...teks22Templates,
  ...teks23Templates,
  ...teks24Templates,
  ...teks25Templates,
  ...teks26Templates,
  ...teks27Templates,
  ...teks28Templates,
  ...teks29Templates,
  ...teks210Templates,
  ...teks211Templates,
]

const byTeks = new Map<string, ProblemTemplate[]>()
for (const t of allTemplates) {
  const existing = byTeks.get(t.teksCode) ?? []
  existing.push(t)
  byTeks.set(t.teksCode, existing)
}

export function getTemplatesForTeks(teksCode: string, difficulty?: Difficulty): ProblemTemplate[] {
  const templates = byTeks.get(teksCode) ?? []
  if (difficulty) return templates.filter((t) => t.difficulty === difficulty)
  return templates
}

export function hasTemplates(teksCode: string): boolean {
  return (byTeks.get(teksCode)?.length ?? 0) > 0
}

export function getAllTeksCodes(): string[] {
  return [...byTeks.keys()]
}

export function getAllTemplates(): ProblemTemplate[] {
  return allTemplates
}

/** True if a code has templates at this level (some codes lack a Turbo level). */
export function hasLevel(teksCode: string, difficulty: Difficulty): boolean {
  return getTemplatesForTeks(teksCode, difficulty).length > 0
}
