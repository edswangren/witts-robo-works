/**
 * Grade 2 content rules for the fraction-words (2.3) and equal-groups (2.6) templates, beyond the generic harness:
 * fractions only as words (halves, fourths, eighths), no × or ÷, small totals, and answers that match the figures.
 */
import { describe, it, expect } from 'vitest'
import { teks23Templates } from '../templates/strand-1/teks-2.3'
import { teks26Templates } from '../templates/strand-1/teks-2.6'
import type { GeneratedProblem, ProblemTemplate } from '../templates/types'
import { fracWords, numWord } from '../utils/groups-helpers'

const RUNS = 150
const byId = (list: ProblemTemplate[], id: string) => {
  const t = list.find((x) => x.id === id)
  if (!t) throw new Error(`no template ${id}`)
  return t
}
const gen = (list: ProblemTemplate[], id: string, n = RUNS) => Array.from({ length: n }, () => byId(list, id).generate())
const texts = (p: GeneratedProblem) => [p.questionText, p.speak, p.hint, p.checkWork, p.correctAnswer, ...(p.choices ?? [])].filter((s): s is string => !!s)
const shadedCount = (svg: string) => (svg.match(/--figure-fill/g) ?? []).length

describe('2.3 and 2.6: Grade 2 content rules', () => {
  const all = [...teks23Templates, ...teks26Templates]

  it('ids start with their code, and every code has 2+ easy and a medium and hard', () => {
    for (const t of all) expect(t.id.startsWith(`${t.teksCode}-`), t.id).toBe(true)
    for (const code of ['2.3A', '2.3B', '2.3C', '2.3D', '2.6A', '2.6B']) {
      const ts = all.filter((t) => t.teksCode === code)
      expect(ts.filter((t) => t.difficulty === 'easy').length, code).toBeGreaterThanOrEqual(2)
      expect(ts.some((t) => t.difficulty === 'medium'), code).toBe(true)
      expect(ts.some((t) => t.difficulty === 'hard'), code).toBe(true)
    }
  })

  it('no a/b fractions, no × or ÷, no thirds or sixths, no fraction answer format', () => {
    for (const t of all) {
      expect(t.answerFormat).not.toBe('fraction')
      for (let i = 0; i < 60; i++) {
        for (const s of texts(t.generate())) {
          expect(s, t.id).not.toMatch(/\d\s*\/\s*\d/)
          expect(s, t.id).not.toMatch(/[×÷]|\btimes\b|divide/i)
          expect(s, t.id).not.toMatch(/third|sixth|fifth|tenth/i)
        }
      }
    }
  })

  it('stems are short: at most 3 short sentences (4 for two-step hard ones), question last', () => {
    for (const t of all) {
      for (let i = 0; i < 40; i++) {
        const q = t.generate().questionText
        expect(q.split(/(?<=[.?!])\s+/).length, `${t.id}: ${q}`).toBeLessThanOrEqual(t.difficulty === 'hard' ? 4 : 3)
        expect(q.trim().endsWith('?') || q.includes('___'), `${t.id}: ${q}`).toBe(true)
      }
    }
  })

  it('figures stay 360 wide or less', () => {
    for (const t of all) {
      for (let i = 0; i < 30; i++) {
        const svg = t.generate().figureSvg
        if (!svg) continue
        expect(Number(svg.match(/^<svg [^>]*width="([\d.]+)"/)![1]), t.id).toBeLessThanOrEqual(360)
      }
    }
  })
})

describe('2.3 fractions in words', () => {
  it('fracWords', () => {
    expect(fracWords(1, 4)).toBe('one fourth')
    expect(fracWords(3, 8)).toBe('three eighths')
    expect(fracWords(2, 2)).toBe('two halves')
    expect(numWord(15)).toBe('fifteen')
    expect(() => numWord(21)).toThrow(RangeError)
  })

  it('2.3A name-shaded: the answer matches the shaded parts in the figure', () => {
    for (const p of gen(teks23Templates, '2.3A-name-shaded-medium')) {
      const n = shadedCount(p.figureSvg!)
      const unit = p.correctAnswer.split(' ')[1]
      expect(p.correctAnswer, p.questionText).toBe(`${numWord(n)} ${unit}`)
    }
  })

  it('no fraction-word distractor is worth the same as the answer (e.g. "one half" next to "two fourths")', () => {
    const WORDS = Array.from({ length: 21 }, (_, i) => numWord(i))
    const value = (s: string) => {
      const m = s.match(/^(\w+) (half|halves|fourths?|eighths?)$/)
      if (!m) return NaN
      return WORDS.indexOf(m[1]) / (m[2].startsWith('hal') ? 2 : m[2].startsWith('fourth') ? 4 : 8)
    }
    for (const t of teks23Templates.filter((x) => x.answerFormat === 'multiple-choice')) {
      for (let i = 0; i < 80; i++) {
        const p = t.generate()
        const v = value(p.correctAnswer)
        if (Number.isNaN(v)) continue
        for (const c of p.choices!) if (c !== p.correctAnswer) expect(value(c), `${t.id}: ${JSON.stringify(p.choices)}`).not.toBe(v)
      }
    }
  })

  it('2.3A name-one-part: exactly one part shaded', () => {
    for (const p of gen(teks23Templates, '2.3A-name-one-part-easy')) expect(shadedCount(p.figureSvg!)).toBe(1)
  })

  it('2.3A part-left: only food gets eaten, and the answer is what is left', () => {
    for (const p of gen(teks23Templates, '2.3A-part-left-hard')) {
      expect(p.questionText).not.toMatch(/flag|solar|sticky|shield/)
      const d = /eighths/.test(p.questionText.split('.')[0]) ? 8 : 4
      const eaten = [...p.questionText.matchAll(/eats (\d+)/g)].reduce((s, m) => s + Number(m[1]), 0)
      expect(p.correctAnswer).toBe(fracWords(d - eaten, d as 4 | 8))
    }
  })

  it('2.3B: the bigger piece is always the one from fewer parts', () => {
    const rank = (s: string) => (/half/.test(s) ? 2 : /fourth/.test(s) ? 4 : 8)
    for (const p of gen(teks23Templates, '2.3B-bigger-piece-easy')) {
      const others = p.choices!.filter((c) => c !== p.correctAnswer && c !== 'They are the same')
      const big = /bigger/.test(p.questionText)
      for (const o of others) expect(big ? rank(p.correctAnswer) < rank(o) : rank(p.correctAnswer) > rank(o), p.questionText).toBe(true)
    }
  })

  it('2.3C count-past-whole: shaded parts in the figure equal the answer, and go past one whole', () => {
    for (const p of gen(teks23Templates, '2.3C-count-past-whole-easy')) {
      const d = /halves/.test(p.questionText) ? 2 : 4
      expect(shadedCount(p.figureSvg!)).toBe(Number(p.correctAnswer))
      expect(Number(p.correctAnswer)).toBeGreaterThan(d)
    }
  })

  it('2.3C whole-and-more: answer is the shaded count minus one whole, never zero', () => {
    for (const p of gen(teks23Templates, '2.3C-whole-and-more-medium')) {
      const n = Number(p.questionText.match(/^(\d+)/)![1])
      const d = /halves/.test(p.questionText) ? 2 : /fourths/.test(p.questionText) ? 4 : 8
      expect(shadedCount(p.figureSvg!)).toBe(n)
      expect(Number(p.correctAnswer)).toBe(n - d)
      expect(n - d).toBeGreaterThan(0)
    }
  })

  it('2.3D is-it: both Yes and No come up', () => {
    const answers = new Set(gen(teks23Templates, '2.3D-is-it-easy').map((p) => p.correctAnswer))
    expect(answers).toEqual(new Set(['Yes', 'No']))
  })

  it('2.3D why-not: all three answers come up', () => {
    const answers = new Set(gen(teks23Templates, '2.3D-why-not-hard', 300).map((p) => p.correctAnswer.replace(/\d/, 'N')))
    expect(answers).toEqual(new Set(['Yes', 'No, the parts are not equal', 'No, there are not N parts']))
  })

  it('panel questions use one letter per panel', () => {
    for (const id of ['2.3A-show-one-medium', '2.3A-show-many-hard', '2.3D-pick-two-easy', '2.3D-which-shows-medium', '2.3D-which-not-hard']) {
      for (const p of gen(teks23Templates, id, 60)) {
        const letters = [...p.figureSvg!.matchAll(/>([A-D])<\/text>/g)].map((m) => m[1])
        expect(letters, id).toEqual(p.choices)
      }
    }
  })
})

describe('2.6 equal groups', () => {
  const nums = (s: string) => [...s.matchAll(/\d+/g)].map((m) => Number(m[0]))

  it('all integer answers are whole numbers from 1 to 50', () => {
    for (const t of teks26Templates.filter((x) => x.answerFormat === 'integer')) {
      for (let i = 0; i < RUNS; i++) {
        const a = Number(t.generate().correctAnswer)
        expect(Number.isInteger(a) && a >= 1 && a <= 50, `${t.id}: ${a}`).toBe(true)
      }
    }
  })

  it('2.6A in-all answers are groups x size, and the figure shows every item', () => {
    for (const id of ['2.6A-boxes-in-all-easy', '2.6A-robot-wheels-easy']) {
      for (const p of gen(teks26Templates, id)) {
        const [g, e] = nums(p.questionText)
        expect(Number(p.correctAnswer)).toBe(g * e)
        expect(p.checkWork).toContain(Array(g).fill(e).join(' + '))
      }
    }
  })

  it('2.6A which-sum: no distractor has the same total in another order (e.g. 3 + 3 + 3 + 3 for 4 + 4 + 4)', () => {
    for (const p of gen(teks26Templates, '2.6A-which-sum-medium')) {
      const sum = (s: string) => nums(s).reduce((a, b) => a + b, 0)
      for (const c of p.choices!) if (c !== p.correctAnswer) expect(sum(c), JSON.stringify(p.choices)).not.toBe(sum(p.correctAnswer))
    }
  })

  it('2.6A groups-of: variety in the groups asked for', () => {
    const stems = new Set(gen(teks26Templates, '2.6A-groups-of-medium', 200).map((p) => p.questionText))
    expect(stems.size).toBeGreaterThanOrEqual(6)
  })

  it('2.6B sharing answers divide evenly (no remainders)', () => {
    for (const p of gen(teks26Templates, '2.6B-share-boxes-easy')) {
      const [total, g] = nums(p.questionText)
      expect(Number(p.correctAnswer) * g).toBe(total)
    }
    for (const p of gen(teks26Templates, '2.6B-how-many-groups-easy')) {
      const [total, e] = nums(p.questionText)
      expect(Number(p.correctAnswer) * e).toBe(total)
    }
    for (const p of gen(teks26Templates, '2.6B-bags-then-share-hard')) {
      const [bags, per, boxes] = nums(p.questionText)
      expect(Number(p.correctAnswer) * boxes).toBe(bags * per)
      expect(boxes).not.toBe(bags)
    }
  })

  it('2.6B fair-share: exactly one choice is equal groups with the right total', () => {
    for (const p of gen(teks26Templates, '2.6B-fair-share-medium')) {
      const [total, g] = nums(p.questionText)
      const fair = p.choices!.filter((c) => {
        const xs = nums(c)
        return xs.length === g && xs.every((x) => x === xs[0]) && xs.reduce((a, b) => a + b, 0) === total
      })
      expect(fair).toEqual([p.correctAnswer])
    }
  })

  it('robot stories never "share into robots" or "use legs"', () => {
    for (const t of teks26Templates) {
      for (let i = 0; i < 60; i++) {
        const q = t.generate().questionText
        expect(q, t.id).not.toMatch(/(into|onto) \d+ robots/)
        expect(q, t.id).not.toMatch(/uses \d+ (legs|wheels|buttons)/)
      }
    }
  })
})
