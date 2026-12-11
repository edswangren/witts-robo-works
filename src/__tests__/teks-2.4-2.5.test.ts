import { describe, it, expect } from 'vitest'
import { getTemplatesForTeks } from '../templates/registry'
import { dollars } from '../templates/strand-1/teks-2.5'
import { addRegroups, distractors, subRegroups, tenFrames, verticalMath } from '../utils/addsub-helpers'
import { COIN_VALUE, type CoinKind } from '../utils/svg-coins'
import { parseMoney } from '../templates/validator'
import { assertValidFigureSvg } from './helpers/xml'
import type { GeneratedProblem, ProblemTemplate } from '../templates/types'

const N = 200
const nums = (s: string) => [...s.replace(/(\d),(\d{3})/g, '$1$2').matchAll(/\d+/g)].map((m) => Number(m[0]))
const byId = (code: string, id: string): ProblemTemplate => {
  const t = getTemplatesForTeks(code).find((x) => x.id === id)
  if (!t) throw new Error(`missing ${id}`)
  return t
}
function each(code: string, fn: (p: GeneratedProblem, t: ProblemTemplate) => void) {
  for (const t of getTemplatesForTeks(code)) for (let i = 0; i < N; i++) fn(t.generate(), t)
}
const ALL_CODES = ['2.4A', '2.4B', '2.4C', '2.4D', '2.5A', '2.5B']

describe('coverage', () => {
  it('key skills 2.4A–C have 2+ templates per level; 2.4D, 2.5A, 2.5B have 2 easy and 1+ medium and hard', () => {
    for (const code of ['2.4A', '2.4B', '2.4C']) {
      for (const d of ['easy', 'medium', 'hard'] as const) expect(getTemplatesForTeks(code, d).length, `${code} ${d}`).toBeGreaterThanOrEqual(2)
    }
    for (const code of ['2.4D', '2.5A', '2.5B']) {
      expect(getTemplatesForTeks(code, 'easy').length).toBeGreaterThanOrEqual(2)
      expect(getTemplatesForTeks(code, 'medium').length).toBeGreaterThanOrEqual(1)
      expect(getTemplatesForTeks(code, 'hard').length).toBeGreaterThanOrEqual(1)
    }
  })

  it('ids start with the code', () => {
    for (const code of ALL_CODES) for (const t of getTemplatesForTeks(code)) expect(t.id.startsWith(`${code}-`)).toBe(true)
  })
})

describe('Grade 2 limits and figures', () => {
  it('no ×, ÷, fractions, or numbers past 1,000; figures fit a phone', () => {
    for (const code of ALL_CODES) {
      each(code, (p, t) => {
        const all = [p.questionText, p.hint ?? '', p.checkWork ?? '', p.speak ?? '', ...(p.choices ?? [])].join(' ')
        expect(all, t.id).not.toMatch(/[×÷]|\d\/\d/)
        for (const n of nums(p.questionText)) expect(n, `${t.id}: ${p.questionText}`).toBeLessThanOrEqual(1000)
        if (p.figureSvg) {
          const w = Number(p.figureSvg.match(/^<svg[^>]*\swidth="([\d.]+)"/)![1])
          expect(w, t.id).toBeLessThanOrEqual(360)
          for (const m of p.figureSvg.matchAll(/font-size="([\d.]+)"/g)) expect(Number(m[1]), t.id).toBeGreaterThanOrEqual(12)
        }
      })
    }
  })

  it('a figure never shows the answer', () => {
    for (const code of ALL_CODES) {
      each(code, (p, t) => {
        if (!p.figureSvg || p.answerFormat === 'multiple-choice') return
        const shown = [...p.figureSvg.matchAll(/<text[^>]*>([^<]*)</g)].map((m) => m[1])
        const label = p.figureSvg.match(/aria-label="([^"]*)"/)![1]
        // aria-labels list the givens (operands, coins), so only the drawn text is checked here
        if (!label.includes('in a column')) expect(shown, t.id).not.toContain(p.correctAnswer) // column digits are drawn one by one
      })
    }
  })

  it('speak never says the answer when the answer is a number', () => {
    for (const code of ALL_CODES) {
      each(code, (p, t) => {
        if (!p.speak || p.answerFormat === 'multiple-choice') return
        if (/\b(makes?|equals?|plus|minus|same)\b/.test(p.speak)) return // fact stems repeat their own numbers
        const ans = Number(p.correctAnswer.replace(/[$,.]/g, ''))
        if (!nums(p.questionText).includes(ans)) expect(nums(p.speak), `${t.id}: ${p.speak}`).not.toContain(ans)
      })
    }
  })
})

describe('2.4A fast facts', () => {
  it('stays within 20; easy addition sums to 10 or less', () => {
    each('2.4A', (p, t) => {
      for (const n of nums(p.questionText)) expect(n, t.id).toBeLessThanOrEqual(20)
      if (p.answerFormat === 'integer') expect(Number(p.correctAnswer)).toBeLessThanOrEqual(20)
    })
    const t = byId('2.4A', '2.4A-facts-add-easy')
    for (let i = 0; i < N; i++) expect(Number(t.generate().correctAnswer)).toBeLessThanOrEqual(10)
  })

  it('make-ten adds cross 10, and teen subtraction crosses back below 10', () => {
    for (let i = 0; i < N; i++) {
      const add = byId('2.4A', '2.4A-facts-make-ten-add-medium').generate()
      const [a, b] = nums(add.questionText)
      expect(a + b).toBeGreaterThan(10)
      expect(add.hint).toContain(`${Math.max(a, b)} needs ${10 - Math.max(a, b)} more`)
      const sub = byId('2.4A', '2.4A-facts-sub-teens-medium').generate()
      expect(Number(sub.correctAnswer)).toBeLessThan(10)
    }
  })

  it('fact family: exactly one choice uses the same three numbers', () => {
    for (let i = 0; i < N; i++) {
      const p = byId('2.4A', '2.4A-fact-family-medium').generate()
      const fam = nums(p.questionText).slice(0, 3).sort((x, y) => x - y).join()
      const matches = p.choices!.filter((c) => nums(c).sort((x, y) => x - y).join() === fam)
      expect(matches).toEqual([p.correctAnswer])
      for (const c of p.choices!) {
        const [x, op, y, , z] = c.split(' ')
        expect(op === '+' ? +x + +y : +x - +y, c).toBe(+z) // every choice is a true fact
      }
    }
  })

  it('balance: both sides really match', () => {
    for (let i = 0; i < N; i++) {
      const p = byId('2.4A', '2.4A-facts-balance-hard').generate()
      const [a, b, c] = nums(p.questionText)
      expect(a + b).toBe(Number(p.correctAnswer) + c)
      expect(Number(p.correctAnswer)).toBeGreaterThan(0)
    }
  })
})

describe('2.4B two-digit add and subtract', () => {
  it('operands are 2-digit numbers and differences are positive', () => {
    each('2.4B', (p, t) => {
      const ops = nums(p.speak ?? p.questionText).filter((n) => n >= 10)
      for (const n of ops.slice(0, 4)) expect(n, t.id).toBeLessThanOrEqual(99)
      if (p.answerFormat === 'integer') expect(Number(p.correctAnswer), t.id).toBeGreaterThan(0)
    })
  })

  it('easy never regroups; regroup templates always do', () => {
    for (let i = 0; i < N; i++) {
      const add = nums(byId('2.4B', '2.4B-add-two-easy').generate().questionText)
      expect(addRegroups(add)).toBe(false)
      const sub = nums(byId('2.4B', '2.4B-sub-two-easy').generate().questionText)
      expect(subRegroups(sub[0], sub[1])).toBe(false)
      const three = nums(byId('2.4B', '2.4B-add-three-easy').generate().speak!)
      expect(addRegroups(three)).toBe(false)
      const ra = nums(byId('2.4B', '2.4B-add-regroup-medium').generate().questionText)
      expect(addRegroups(ra)).toBe(true)
      const sr = byId('2.4B', '2.4B-sub-regroup-medium').generate()
      const rs = nums(sr.speak ?? sr.questionText)
      expect(subRegroups(rs[0], rs[1])).toBe(true)
      const four = nums(byId('2.4B', '2.4B-add-four-hard').generate().speak!)
      expect(four.length).toBe(4)
    }
  })

  it("fix-mistake: Sprocket's wrong answer is the no-trade mistake and never a choice", () => {
    for (let i = 0; i < N; i++) {
      const p = byId('2.4B', '2.4B-fix-mistake-hard').generate()
      const [a, b, wrong] = nums(p.questionText)
      expect(Number(p.correctAnswer)).toBe(a - b)
      expect(wrong).not.toBe(a - b)
      expect(p.choices).not.toContain(String(wrong))
    }
  })
})

describe('2.4C story problems', () => {
  it('answers are whole numbers within 1,000', () => {
    each('2.4C', (p, t) => {
      const v = Number(p.correctAnswer.replace(/,/g, ''))
      expect(v, t.id).toBeGreaterThan(0)
      expect(v, t.id).toBeLessThanOrEqual(1000)
    })
  })

  it('regroup-hundreds always trades between tens and hundreds', () => {
    for (let i = 0; i < N; i++) {
      const p = byId('2.4C', '2.4C-regroup-hundreds-hard').generate()
      const [a, b] = nums(p.checkWork!)
      const isAdd = p.checkWork!.includes('+')
      const t = (n: number) => Math.floor(n / 10) % 10
      if (isAdd) expect(t(a) + t(b) + Math.floor(((a % 10) + (b % 10)) / 10)).toBeGreaterThanOrEqual(10)
      else expect(t(a) < t(b) || (t(a) === t(b) && a % 10 < b % 10)).toBe(true)
    }
  })

  it('medium and hard use numbers past 100 at least sometimes', () => {
    for (const id of ['2.4C-story-add-big-medium', '2.4C-story-sub-big-medium', '2.4C-regroup-hundreds-hard']) {
      const t = byId('2.4C', id)
      for (let i = 0; i < 50; i++) expect(Math.max(...nums(t.generate().questionText))).toBeGreaterThanOrEqual(100)
    }
  })
})

describe('2.4D matching stories and sentences', () => {
  it('the right story uses both numbers in order; story choices have the same setting', () => {
    for (const id of ['2.4D-which-story-easy', '2.4D-which-story-big-medium']) {
      for (let i = 0; i < N; i++) {
        const p = byId('2.4D', id).generate()
        const [a, b] = nums(p.questionText)
        expect(nums(p.correctAnswer)).toEqual([a, b])
        const firstWords = new Set(p.choices!.map((c) => c.split(' ').filter((w) => !/\d/.test(w)).slice(0, 2).join(' ')))
        expect(firstWords.size, JSON.stringify(p.choices)).toBe(1)
      }
    }
  })

  it('no subtraction choice takes away more than there is', () => {
    for (const code of ['2.4D']) {
      each(code, (p) => {
        for (const c of p.choices!) {
          const m = c.match(/^(\d+) − (\d+) = \?$/)
          if (m) expect(Number(m[1])).toBeGreaterThan(Number(m[2]))
        }
      })
    }
  })

  it('the solving sentence (now − change) never shows up as a wrong choice', () => {
    for (let i = 0; i < N; i++) {
      const p = byId('2.4D', '2.4D-unknown-sentence-hard').generate()
      expect(p.choices!.some((c) => /^\d+ − \d+ = \?$/.test(c))).toBe(false)
      expect(p.correctAnswer).toContain('?')
    }
  })
})

/** Coins named in a figure's aria-label ("Coins: 2 dimes and 1 penny", "Group A: ..."). */
function labelValue(text: string): number {
  const kinds: Record<string, CoinKind> = { penny: 'penny', pennies: 'penny', nickel: 'nickel', nickels: 'nickel', dime: 'dime', dimes: 'dime', quarter: 'quarter', quarters: 'quarter' }
  let total = 0
  for (const m of text.matchAll(/(\d+) (pennies|penny|nickels?|dimes?|quarters?)/g)) total += Number(m[1]) * COIN_VALUE[kinds[m[2]]]
  return total
}

describe('2.5 money', () => {
  it('dollars() writes cents the way the class does', () => {
    expect(dollars(75)).toBe('$0.75')
    expect(dollars(5)).toBe('$0.05')
    expect(dollars(100)).toBe('$1.00')
    expect(parseMoney(dollars(40))).toBeCloseTo(0.4)
  })

  it('coin totals never pass $1.00, and figure answers match the coins drawn', () => {
    for (const code of ['2.5A', '2.5B']) {
      each(code, (p, t) => {
        if (p.answerFormat === 'integer') expect(Number(p.correctAnswer), t.id).toBeLessThanOrEqual(100)
        if (p.answerFormat === 'money') expect(parseMoney(p.correctAnswer), t.id).toBeLessThanOrEqual(1)
        if (!p.figureSvg || t.id.includes('which-group')) return
        const value = labelValue(p.figureSvg.match(/aria-label="([^"]*)"/)![1])
        expect(value, t.id).toBeLessThanOrEqual(100)
        if (p.answerFormat === 'integer') expect(Number(p.correctAnswer), t.id).toBe(value)
        if (p.answerFormat === 'money') expect(Math.round(parseMoney(p.correctAnswer) * 100), t.id).toBe(value)
        if (p.answerFormat === 'multiple-choice') expect(p.correctAnswer, t.id).toBe(`${value}¢`)
      })
    }
  })

  it('which-group: exactly the right group is worth the target', () => {
    for (let i = 0; i < N; i++) {
      const p = byId('2.5A', '2.5A-which-group-hard').generate()
      const target = nums(p.questionText)[0]
      const label = p.figureSvg!.match(/aria-label="([^"]*)"/)![1]
      const groups = label.split('Group ').slice(1)
      const hits = groups.filter((g) => labelValue(g) === target).map((g) => g[0])
      expect(hits).toEqual([p.correctAnswer])
    }
  })

  it('story coin counts match the answer', () => {
    for (let i = 0; i < N; i++) {
      const p = byId('2.5A', '2.5A-count-words-medium').generate()
      expect(Number(p.correctAnswer)).toBe(labelValue(p.questionText))
      const q = byId('2.5A', '2.5A-need-more-hard').generate()
      const price = q.questionText.includes('$1.00') ? 100 : Number(q.questionText.match(/(\d+)¢/)![1])
      expect(Number(q.correctAnswer)).toBe(price - labelValue(q.questionText))
      expect(Number(q.correctAnswer)).toBeGreaterThan(0)
    }
  })

  it('same-as: the answer matches the coins, and no distractor is worth the same', () => {
    for (let i = 0; i < N; i++) {
      const p = byId('2.5B', '2.5B-same-as-hard').generate()
      const value = labelValue(p.questionText)
      const cents = (c: string) => (c.endsWith('¢') && !c.includes('.') ? Number(c.slice(0, -1)) : c.startsWith('$') ? Math.round(parseMoney(c) * 100) : NaN)
      expect(cents(p.correctAnswer)).toBe(value)
      for (const c of p.choices!) if (c !== p.correctAnswer) expect(cents(c), c).not.toBe(value)
    }
  })

  it('hard coin writing includes small totals that need a 0 after the dot, and full dollars', () => {
    const seen = new Set<string>()
    const t = byId('2.5B', '2.5B-coins-to-dollars-hard')
    for (let i = 0; i < 400; i++) {
      const a = t.generate().correctAnswer
      if (/^\$0\.0\d$/.test(a)) seen.add('small')
      if (a === '$1.00') seen.add('dollar')
    }
    expect([...seen].sort()).toEqual(['dollar', 'small'])
  })
})

describe('addsub figures and helpers', () => {
  it('tenFrames draws solid and open counters and fits', () => {
    const s = tenFrames({ frames: [{ solid: 7, hollow: 2 }] })
    assertValidFigureSvg(s)
    expect((s.match(/<circle [^>]*fill="currentColor"/g) ?? []).length).toBe(7)
    expect((s.match(/<circle [^>]*fill="none"/g) ?? []).length).toBe(2)
    const two = tenFrames({ frames: [{ solid: 9 }, { solid: 6 }] })
    assertValidFigureSvg(two)
    expect(Number(two.match(/width="([\d.]+)"/)![1])).toBeLessThanOrEqual(360)
    expect(() => tenFrames({ frames: [{ solid: 8, hollow: 3 }] })).toThrow(RangeError)
    expect(() => tenFrames({ frames: [] })).toThrow(RangeError)
  })

  it('verticalMath lines up digits by place and never draws the answer', () => {
    const s = verticalMath({ numbers: [47, 38, 25, 19], op: '+' })
    assertValidFigureSvg(s)
    const t = [...s.matchAll(/<text[^>]*>([^<]*)</g)].map((m) => m[1])
    expect(t.filter((x) => /\d/.test(x)).join('')).toBe('47382519')
    expect(s).not.toContain('129')
    const ones = [...s.matchAll(/<text x="([\d.]+)"[^>]*>(7|8|5|9)</g)].map((m) => m[1])
    expect(new Set(ones).size).toBe(1)
    expect(() => verticalMath({ numbers: [30, 45], op: '−' })).toThrow(RangeError)
    expect(() => verticalMath({ numbers: [1, 2, 3], op: '−' })).toThrow(RangeError)
    expect(() => verticalMath({ numbers: [1], op: '+' })).toThrow(RangeError)
  })

  it('distractors skips the answer and repeats, best first', () => {
    expect(distractors('5', ['5', '6', '6', '7', '8'], 2)).toEqual(['6', '7'])
    expect(distractors('$0.50', ['$0.50 ', '50¢'], 3)).toEqual(['50¢'])
  })
})
