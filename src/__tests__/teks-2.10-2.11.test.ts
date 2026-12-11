import { describe, it, expect } from 'vitest'
import { getAllTemplates } from '../templates/registry'
import type { GeneratedProblem, ProblemTemplate } from '../templates/types'

const RUNS = 150
const mine = getAllTemplates().filter((t) => /^2\.1[01][A-F]$/.test(t.teksCode))
const byId = (id: string): ProblemTemplate => {
  const t = mine.find((x) => x.id === id)
  if (!t) throw new Error(`no template ${id}`)
  return t
}
const many = (id: string): GeneratedProblem[] => Array.from({ length: RUNS }, () => byId(id).generate())
const ariaLabel = (s: string) => s.match(/aria-label="([^"]*)"/)?.[1] ?? ''

describe('2.10 and 2.11 coverage', () => {
  it('has 2+ easy and 1+ medium and hard for every code, and 2+ per level for the 2.10B key skill', () => {
    const codes = ['2.10A', '2.10B', '2.10C', '2.10D', '2.11A', '2.11B', '2.11C', '2.11D', '2.11E', '2.11F']
    for (const code of codes) {
      const ts = mine.filter((t) => t.teksCode === code)
      expect(ts.filter((t) => t.difficulty === 'easy').length, code).toBeGreaterThanOrEqual(2)
      expect(ts.filter((t) => t.difficulty === 'medium').length, code).toBeGreaterThanOrEqual(1)
      expect(ts.filter((t) => t.difficulty === 'hard').length, code).toBeGreaterThanOrEqual(1)
    }
    for (const level of ['easy', 'medium', 'hard']) {
      expect(mine.filter((t) => t.teksCode === '2.10B' && t.difficulty === level).length, level).toBeGreaterThanOrEqual(2)
    }
  })

  it('ids start with their code', () => {
    for (const t of mine) expect(t.id.startsWith(`${t.teksCode}-`), t.id).toBe(true)
  })
})

describe('2.10 and 2.11 problems (every template)', () => {
  for (const t of mine) {
    it(`${t.id}: Grade 2 text, question last, figure fits a phone`, () => {
      for (let i = 0; i < 40; i++) {
        const p = t.generate()
        expect(p.questionText.trim().endsWith('?'), p.questionText).toBe(true)
        for (const s of [p.questionText, p.hint ?? '', p.checkWork ?? '', ...(p.choices ?? [])]) {
          expect(s, s).not.toMatch(/[×÷]|\b\d+\/\d+\b/)
        }
        // Numbers in text never go past a small Grade 2 range here.
        for (const m of p.questionText.matchAll(/\d+/g)) expect(Number(m[0])).toBeLessThanOrEqual(100)
        if (p.answerFormat === 'integer') {
          const n = Number(p.correctAnswer)
          expect(Number.isInteger(n) && n >= 0 && n <= 100, p.correctAnswer).toBe(true)
          expect(p.checkWork, `${p.questionText} -> ${p.correctAnswer}`).toMatch(new RegExp(`\\b${p.correctAnswer}\\b`))
        }
        if (p.figureSvg) {
          expect(Number(p.figureSvg.match(/^<svg [^>]*?width="([\d.]+)"/)?.[1])).toBeLessThanOrEqual(360)
          for (const m of p.figureSvg.matchAll(/font-size="([\d.]+)"/g)) expect(Number(m[1])).toBeGreaterThanOrEqual(12)
        }
      }
    })
  }

  it('2.10 figure aria-labels never state a value (only the pictograph key)', () => {
    for (const t of mine.filter((x) => x.teksCode.startsWith('2.10'))) {
      for (let i = 0; i < 30; i++) {
        const p = t.generate()
        if (!p.figureSvg) continue
        const label = ariaLabel(p.figureSvg).replace(/picture (is|stands for) [12]\b/g, '').replace(/\d (bar graphs|pictographs) labeled/g, '')
        expect(label, t.id).not.toMatch(/\d/)
      }
    }
  })
})

describe('2.10 edge cases', () => {
  it('2.10C hard "how many more" always offers the added-instead-of-subtracted mistake', () => {
    for (const p of many('2.10C-compare-mc-hard')) {
      const [big, small] = [...p.checkWork!.matchAll(/is (\d+)\./g)].map((m) => Number(m[1]))
      expect(big).toBeGreaterThan(small)
      expect(p.correctAnswer).toBe(String(big - small))
      expect(p.choices).toContain(String(big + small))
      expect(big).toBeGreaterThanOrEqual(8)
    }
  })

  it('2.10A Turbo pictograph rows count by twos and have at least 3 pictures', () => {
    for (const p of many('2.10A-picto-key2-hard')) {
      const n = Number(p.correctAnswer)
      expect(n % 2).toBe(0)
      expect(n).toBeGreaterThanOrEqual(6)
    }
  })

  it('2.10B key-of-2 rows: the answer is half the tally', () => {
    for (const p of many('2.10B-picto-key2-rows-hard')) {
      const tally = Number(p.checkWork!.match(/shows (\d+)/)![1])
      expect(Number(p.correctAnswer) * 2).toBe(tally)
    }
  })

  it('2.10B "which graph" answers are panel letters, spread across the choices', () => {
    for (const id of ['2.10B-which-graph-easy', '2.10B-which-graph-medium', '2.10B-which-picto-key2-hard']) {
      const seen = new Set(many(id).map((p) => p.correctAnswer))
      const first = byId(id).generate()
      expect(first.choices!.every((c) => /^[A-D]$/.test(c))).toBe(true)
      expect(seen.size, id).toBe(first.choices!.length)
    }
  })

  it('2.10D most/fewest/predict answers are a category on the graph', () => {
    for (const id of ['2.10D-most-easy', '2.10D-fewest-easy', '2.10D-predict-medium', '2.10D-close-call-hard']) {
      for (const p of many(id)) expect(p.figureSvg).toContain(`>${p.correctAnswer}<`)
    }
  })
})

describe('2.11 edge cases', () => {
  it('2.11F cost to make is the sum of the part prices in the table, at most $1.00', () => {
    for (const [id, parts, min] of [['2.11F-cost-two-parts-easy', 2, 30], ['2.11F-cost-three-parts-medium', 3, 40], ['2.11F-cost-four-parts-hard', 4, 60]] as const) {
      for (const p of many(id)) {
        const prices = [...p.figureSvg!.matchAll(/>(\d+)¢</g)].map((m) => Number(m[1]))
        expect(prices.length).toBe(parts)
        const total = prices.reduce((s, x) => s + x, 0)
        expect(Number(p.correctAnswer)).toBe(total)
        expect(total).toBeGreaterThanOrEqual(min)
        expect(total).toBeLessThanOrEqual(100)
      }
    }
  })

  it('2.11A savings questions match repeated addition', () => {
    for (const p of many('2.11A-save-dollars-easy')) {
      const [per, weeks] = [Number(p.questionText.match(/\$(\d+) each week/)![1]), Number(p.questionText.match(/after (\d+) weeks/)![1])]
      expect(Number(p.correctAnswer)).toBe(per * weeks)
    }
    for (const p of many('2.11A-save-cents-easy')) {
      const per = Number(p.questionText.match(/\((\d+)¢\)/)![1])
      const days = Number(p.questionText.match(/after (\d+) days/)![1])
      expect(Number(p.correctAnswer)).toBe(per * days)
      expect(per * days).toBeLessThanOrEqual(100)
    }
  })

  it('2.11 money left over is never negative, and weeks questions come out even', () => {
    for (const id of ['2.11B-save-the-rest-medium', '2.11B-spend-two-save-rest-hard', '2.11C-balance-medium', '2.11C-two-steps-hard', '2.11E-still-owes-cents-medium', '2.11E-owes-after-weeks-hard']) {
      for (const p of many(id)) expect(Number(p.correctAnswer), id).toBeGreaterThan(0)
    }
    for (const p of many('2.11D-pay-back-hard')) {
      const owe = Number(p.questionText.match(/borrows \$(\d+)/)![1])
      const per = Number(p.questionText.match(/back \$(\d+) each week/)![1])
      expect(Number(p.correctAnswer) * per).toBe(owe)
    }
  })

  it('2.11A "who saved more" names the bigger saver', () => {
    for (const p of many('2.11A-who-saved-more-hard')) {
      const totals = [...p.checkWork!.matchAll(/(\w+): [\d +]+= \$(\d+)/g)].map((m) => [m[1], Number(m[2])] as const)
      expect(totals.length).toBe(2)
      const [[a, x], [b, y]] = totals
      expect(p.correctAnswer).toBe(x > y ? a : y > x ? b : 'They saved the same')
    }
  })
})
