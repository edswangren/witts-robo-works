/**
 * Edge cases for the 2.2 (place value) and 2.7 (even/odd, 10 or 100 more or less, missing numbers) templates
 * that the generic harness can't see: Grade 2 number limits, the math behind each answer, and the
 * distractors never also being right.
 */
import { describe, it, expect } from 'vitest'
import { getTemplatesForTeks } from '../templates/registry'
import { teks22Templates } from '../templates/strand-1/teks-2.2'
import { teks27Templates } from '../templates/strand-2/teks-2.7'
import type { GeneratedProblem, ProblemTemplate } from '../templates/types'
import { expanded, kids, letterChoices, mc, numberWords, partsText, pickWrong, placesOf, tpl, valueOf } from '../utils/number-helpers'

const RUNS = 150

function byId(id: string): ProblemTemplate {
  const t = [...teks22Templates, ...teks27Templates].find((x) => x.id === id)
  if (!t) throw new Error(`no template ${id}`)
  return t
}

function runs(id: string, f: (p: GeneratedProblem) => void): void {
  const t = byId(id)
  for (let i = 0; i < RUNS; i++) f(t.generate())
}

/** Every whole number written in the text ("1,050", "347"). */
function numbersIn(s: string): number[] {
  return [...s.matchAll(/\d{1,3}(?:,\d{3})+|\d+/g)].map((m) => Number(m[0].replace(/,/g, '')))
}

const num = (s: string) => Number(s.replace(/,/g, ''))

/** "2 hundreds, 13 tens, 5 ones" -> 365. */
function partsValue(s: string): number {
  let v = 0
  for (const m of s.matchAll(/(\d+) (thousand|hundred|ten|one)s?/g)) {
    v += Number(m[1]) * { thousand: 1000, hundred: 100, ten: 10, one: 1 }[m[2] as 'thousand' | 'hundred' | 'ten' | 'one']
  }
  return v
}

/** Solve "a + ___ = c" style sentences for the blank (NaN when the blank would be negative or missing). */
function solveBlank(sentence: string): number {
  const s = sentence.replace(/−/g, '-').replace(/,/g, '').replace(/\s+/g, '')
  const m = s.match(/^(\d+|___)([+-])(\d+|___)=(\d+|___)$/)
  if (!m) return NaN
  const [, a, op, b, c] = m
  let x: number
  if (c === '___') x = op === '+' ? Number(a) + Number(b) : Number(a) - Number(b)
  else if (a === '___') x = op === '+' ? Number(c) - Number(b) : Number(c) + Number(b)
  else x = op === '+' ? Number(c) - Number(a) : Number(a) - Number(c)
  return x >= 0 ? x : NaN
}

describe('Grade 2 limits for 2.2 and 2.7', () => {
  const all = [...teks22Templates, ...teks27Templates]

  it('ids start with their code, and every code has easy, medium, and hard', () => {
    for (const t of all) expect(t.id.startsWith(`${t.teksCode}-`), t.id).toBe(true)
    for (const code of ['2.2A', '2.2B', '2.2C', '2.2D', '2.2E', '2.2F', '2.7A', '2.7B', '2.7C']) {
      for (const d of ['easy', 'medium', 'hard'] as const) {
        expect(getTemplatesForTeks(code, d).length, `${code} ${d}`).toBeGreaterThan(0)
      }
    }
  })

  it('key skills (2.2A, 2.2D, 2.7C) have at least 2 templates per level', () => {
    for (const code of ['2.2A', '2.2D', '2.7C']) {
      for (const d of ['easy', 'medium', 'hard'] as const) {
        expect(getTemplatesForTeks(code, d).length, `${code} ${d}`).toBeGreaterThanOrEqual(2)
      }
    }
  })

  it('no number above 1,200, no times or divide signs, no a/b fractions', () => {
    for (const t of all) {
      for (let i = 0; i < 60; i++) {
        const p = t.generate()
        const texts = [p.questionText, p.speak ?? '', p.correctAnswer, p.hint ?? '', p.checkWork ?? '', ...(p.choices ?? [])]
        for (const s of texts) {
          for (const n of numbersIn(s)) expect(n, `${t.id}: ${s}`).toBeLessThanOrEqual(1200)
          expect(s, t.id).not.toMatch(/[×÷]|\d\s*\/\s*\d/)
        }
        if (p.figureSvg) {
          for (const m of p.figureSvg.matchAll(/<text[^>]*>([^<]*)</g)) for (const n of numbersIn(m[1])) expect(n, t.id).toBeLessThanOrEqual(1200)
        }
      }
    }
  })

  it('2.7A numbers stay at 40 or less, 2.7C stories stay within 1,000', () => {
    for (const t of teks27Templates.filter((x) => x.teksCode === '2.7A')) {
      for (let i = 0; i < RUNS; i++) {
        const p = t.generate()
        for (const n of numbersIn(`${p.questionText} ${p.checkWork} ${(p.choices ?? []).join(' ')}`)) expect(n, t.id).toBeLessThanOrEqual(40)
      }
    }
    for (const t of teks27Templates.filter((x) => x.teksCode === '2.7C')) {
      for (let i = 0; i < RUNS; i++) {
        const p = t.generate()
        for (const n of numbersIn(`${p.questionText} ${p.correctAnswer}`)) expect(n, t.id).toBeLessThanOrEqual(1000)
      }
    }
  })

  it('hints never contain the answer as a number', () => {
    for (const t of all) {
      if (t.answerFormat !== 'integer') continue
      for (let i = 0; i < 60; i++) {
        const p = t.generate()
        // small answers collide with harmless wording like "1 ten and 7 ones"
        if (num(p.correctAnswer) < 10) continue
        expect(numbersIn(p.hint ?? ''), `${t.id}: ${p.questionText} / ${p.hint}`).not.toContain(num(p.correctAnswer))
      }
    }
  })
})

describe('2.2A build numbers', () => {
  it('block and parts answers match the parts in the work', () => {
    for (const id of ['2.2A-blocks-count-easy', '2.2A-parts-to-number-easy', '2.2A-bolt-boxes-easy', '2.2A-regrouped-blocks-medium', '2.2A-thousand-parts-medium', '2.2A-eleven-hundreds-hard']) {
      runs(id, (p) => {
        expect(numbersIn(p.checkWork!), `${id}: ${p.checkWork}`).toContain(num(p.correctAnswer))
      })
    }
  })

  it('"another way" choices: exactly one is worth the number', () => {
    runs('2.2A-another-way-medium', (p) => {
      const n = num(p.checkWork!.match(/The blocks show ([\d,]+)/)![1])
      expect(p.choices!.filter((c) => partsValue(c) === n)).toEqual([p.correctAnswer])
    })
    runs('2.2A-which-way-hard', (p) => {
      const n = num(p.questionText.match(/make ([\d,]+)\?/)![1])
      expect(p.choices!.filter((c) => partsValue(c) === n)).toEqual([p.correctAnswer])
      // the right answer is regrouped, not plain hundreds-tens-ones
      expect(p.correctAnswer).toMatch(/1\d tens|1\d ones/)
    })
  })

  it('bags of 10 needed always needs a trade and adds up', () => {
    runs('2.2A-bags-needed-hard', (p) => {
      const [need, boxes, loose] = numbersIn(p.questionText).filter((x) => x !== 100 && x !== 10)
      expect(boxes * 100 + loose + num(p.correctAnswer) * 10).toBe(need)
      expect(num(p.correctAnswer)).toBeGreaterThan(0)
    })
  })
})

describe('2.2B number forms', () => {
  it('expanded form choice is the only one worth the number', () => {
    runs('2.2B-expanded-mc-medium', (p) => {
      const n = num(p.questionText.match(/Which is ([\d,]+)/)![1])
      const sum = (c: string) => c.split(' + ').reduce((a, x) => a + num(x), 0)
      expect(p.correctAnswer).toBe(expanded(n))
      expect(p.choices!.filter((c) => c !== p.correctAnswer && c.includes(' + ') && sum(c) === n && c.split(' + ').every((x) => /^[1-9]0*$/.test(x.replace(/,/g, ''))))).toEqual([])
    })
  })

  it('word form choices name different numbers', () => {
    runs('2.2B-word-form-mc-medium', (p) => {
      const n = num(p.questionText.match(/name ([\d,]+)\?/)![1])
      expect(p.correctAnswer).toBe(numberWords(n))
      expect(new Set(p.choices).size).toBe(p.choices!.length)
    })
  })

  it('missing part fills the expanded form', () => {
    runs('2.2B-missing-part-hard', (p) => {
      const [lhs, rhs] = p.questionText.split('.')[0].split(' = ')
      const parts = lhs.split(' + ').map((x) => (x === '___' ? num(p.correctAnswer) : num(x)))
      expect(parts.reduce((a, b) => a + b, 0)).toBe(num(rhs))
    })
  })
})

describe('2.2C greater or less', () => {
  it('only the answer fits the rule', () => {
    for (const id of ['2.2C-greater-less-easy', '2.2C-near-hundred-medium', '2.2C-story-more-easy']) {
      runs(id, (p) => {
        const n = numbersIn(p.questionText)[0]
        const greater = /greater|more/.test(p.questionText)
        for (const c of p.choices!) {
          const v = num(c)
          expect(greater ? v > n : v < n, `${id}: ${p.questionText} ${c}`).toBe(c === p.correctAnswer)
        }
      })
    }
    runs('2.2C-between-hard', (p) => {
      const [lo, hi] = numbersIn(p.questionText)
      for (const c of p.choices!) expect(num(c) > lo && num(c) < hi).toBe(c === p.correctAnswer)
    })
  })
})

describe('2.2D compare and order', () => {
  it('compare signs are right', () => {
    runs('2.2D-compare-symbol-easy', (p) => {
      const [a, b] = numbersIn(p.questionText)
      expect(p.correctAnswer).toBe(a > b ? '>' : a < b ? '<' : '=')
    })
    runs('2.2D-compare-words-medium', (p) => {
      const [a, b] = numbersIn(p.questionText)
      expect(p.correctAnswer).toBe(a > b ? 'greater than' : a < b ? 'less than' : 'equal to')
    })
  })

  it('exactly one "Which is true?" statement is true', () => {
    runs('2.2D-true-statement-hard', (p) => {
      const isTrue = (c: string) => {
        const [a, sym, b] = c.split(' ')
        return sym === '>' ? num(a) > num(b) : sym === '<' ? num(a) < num(b) : num(a) === num(b)
      }
      expect(p.choices!.filter(isTrue)).toEqual([p.correctAnswer])
    })
  })

  it('order lists: only the answer is sorted the asked way', () => {
    runs('2.2D-order-medium', (p) => {
      const asc = p.questionText.includes('least to greatest')
      const sorted = (c: string) => {
        const v = c.split(', ').map(num)
        return v.every((x, i) => i === 0 || (asc ? x > v[i - 1] : x < v[i - 1]))
      }
      expect(p.choices!.filter(sorted)).toEqual([p.correctAnswer])
    })
  })

  it('near 1,000 greatest/least always mixes 3- and 4-digit numbers', () => {
    runs('2.2D-greatest-least-big-hard', (p) => {
      const vals = p.choices!.map(num)
      expect(vals.filter((v) => v < 1000).length).toBe(2)
      expect(p.correctAnswer).toBe(String(p.questionText.includes('greatest') ? Math.max(...vals) : Math.min(...vals)).replace(/\B(?=(\d{3})+(?!\d))/g, ','))
    })
  })
})

describe('2.2E and 2.2F number lines', () => {
  it('lettered point choices are A, B, C, D in order', () => {
    for (const id of ['2.2E-which-point-easy', '2.2E-open-line-medium', '2.2E-fives-medium', '2.2E-open-line-hard']) {
      runs(id, (p) => {
        expect(p.choices).toEqual(['A', 'B', 'C', 'D'])
        expect(p.figureSvg).toBeDefined()
      })
    }
  })

  it('the named point is never printed under the line', () => {
    for (const id of ['2.2F-tens-easy', '2.2F-hundreds-easy', '2.2F-fives-medium', '2.2F-two-labels-hard', '2.2F-twenties-hard']) {
      runs(id, (p) => {
        const labels = [...p.figureSvg!.matchAll(/<text[^>]*>([^<]*)</g)].map((m) => m[1])
        expect(labels, id).not.toContain(p.correctAnswer)
      })
    }
    runs('2.2E-which-point-easy', (p) => {
      const labels = [...p.figureSvg!.matchAll(/<text[^>]*>([^<]*)</g)].map((m) => m[1])
      expect(labels).not.toContain(p.questionText.match(/shows ([\d,]+)/)![1])
    })
  })
})

describe('2.7A even or odd', () => {
  it('answers match the number', () => {
    runs('2.7A-ones-digit-easy', (p) => {
      const n = numbersIn(p.questionText)[0]
      expect(p.correctAnswer).toBe(n % 2 === 0 ? 'even' : 'odd')
    })
    runs('2.7A-pairs-picture-easy', (p) => {
      const n = (p.figureSvg!.match(/<polygon /g) ?? []).length
      expect(p.correctAnswer).toBe(n % 2 === 0 ? 'even' : 'odd')
    })
    runs('2.7A-which-even-medium', (p) => {
      const even = p.questionText.includes('even')
      for (const c of p.choices!) expect((Number(c) % 2 === 0) === even).toBe(c === p.correctAnswer)
    })
  })
})

describe('2.7B 10 or 100 more or less', () => {
  it('computes the asked number', () => {
    for (const id of ['2.7B-ten-more-less-easy', '2.7B-hundred-more-less-easy', '2.7B-crossing-medium', '2.7B-which-mc-hard']) {
      runs(id, (p) => {
        const m = p.questionText.match(/(10|100) (more|less) than ([\d,]+)/)!
        const want = m[2] === 'more' ? num(m[3]) + Number(m[1]) : num(m[3]) - Number(m[1])
        expect(num(p.correctAnswer), `${id}: ${p.questionText}`).toBe(want)
      })
    }
  })

  it('easy ones change one digit; crossing ones change more than one', () => {
    const changed = (a: number, b: number) => {
      const x = String(a).padStart(4, '0')
      const y = String(b).padStart(4, '0')
      return [...x].filter((d, i) => d !== y[i]).length
    }
    for (const id of ['2.7B-ten-more-less-easy', '2.7B-hundred-more-less-easy']) {
      runs(id, (p) => expect(changed(numbersIn(p.questionText).at(-1)!, num(p.correctAnswer))).toBe(1))
    }
    runs('2.7B-crossing-medium', (p) => expect(changed(numbersIn(p.questionText).at(-1)!, num(p.correctAnswer))).toBeGreaterThan(1))
  })

  it('patterns keep the same step', () => {
    runs('2.7B-pattern-hard', (p) => {
      const v = [...numbersIn(p.questionText), num(p.correctAnswer)]
      expect(v.length).toBe(4)
      expect(new Set(v.slice(1).map((x, i) => x - v[i])).size).toBe(1)
      expect(Math.max(...v)).toBeLessThan(1000)
    })
  })
})

describe('2.7C missing numbers', () => {
  it('equations: the answer fills the blank', () => {
    for (const id of ['2.7C-missing-addend-easy', '2.7C-equation-medium', '2.7C-equation-hard']) {
      runs(id, (p) => {
        const sentence = p.questionText.split('. ')[0]
        expect(solveBlank(sentence), `${id}: ${sentence}`).toBe(num(p.correctAnswer))
      })
    }
  })

  it('which number sentence: only the right one fits the story', () => {
    runs('2.7C-which-sentence-hard', (p) => {
      const answer = Number(p.checkWork!.match(/missing number is (\d+)/)![1])
      expect(solveBlank(p.correctAnswer)).toBe(answer)
      for (const c of p.choices!) if (c !== p.correctAnswer) expect(solveBlank(c), c).not.toBe(answer)
    })
  })

  it('stories: the work ends at the answer and numbers stay whole and positive', () => {
    for (const t of teks27Templates.filter((x) => x.teksCode === '2.7C' && x.answerFormat === 'integer')) {
      for (let i = 0; i < RUNS; i++) {
        const p = t.generate()
        expect(num(p.correctAnswer), t.id).toBeGreaterThan(0)
        expect(p.checkWork, t.id).toContain(p.correctAnswer)
      }
    }
  })
})

describe('number-helpers', () => {
  it('placesOf, valueOf, and partsText agree', () => {
    expect(placesOf(1105)).toEqual({ th: 1, h: 1, t: 0, o: 5 })
    expect(valueOf({ h: 2, t: 13, o: 5 })).toBe(335)
    expect(partsText({ h: 2, t: 13, o: 1 })).toBe('2 hundreds, 13 tens, 1 one')
    expect(partsText({ th: 0, h: 1, t: 0, o: 4 })).toBe('1 hundred, 4 ones')
    expect(partsText({ h: 4, t: 0, o: 0 }, true)).toBe('4 hundreds, 0 tens, 0 ones')
    expect(() => partsText({ h: 0 })).toThrow(RangeError)
  })

  it('expanded and numberWords', () => {
    expect(expanded(608)).toBe('600 + 8')
    expect(expanded(1150)).toBe('1,000 + 100 + 50')
    expect(numberWords(1105)).toBe('one thousand, one hundred five')
    expect(() => numberWords(1201)).toThrow(RangeError)
  })

  it('mc picks 3 or 4 options and throws without 2 distractors', () => {
    expect(mc('Q?', 'a', ['b', 'c', 'd', 'e']).choices!.length).toBe(4)
    expect(mc('Q?', 'a', ['b', 'c', 'B']).choices!.length).toBe(3)
    expect(() => mc('Q?', 'a', ['b', 'a'])).toThrow(RangeError)
  })

  it('pickWrong skips the answer, repeats, and anything the filter rejects', () => {
    expect(pickWrong(5, [5, 6, 6, 7, 100, 8], 3, (x) => x < 50)).toEqual([6, 7, 8])
  })

  it('letterChoices keeps A, B, C, D in order', () => {
    expect(letterChoices(4, 2)).toEqual({ choices: ['A', 'B', 'C', 'D'], correctAnswer: 'C' })
    expect(() => letterChoices(4, 4)).toThrow(RangeError)
  })

  it('kids gives different names and Witt shows up often', () => {
    let witt = 0
    for (let i = 0; i < 400; i++) {
      const [a, b] = kids(2)
      expect(a).not.toBe(b)
      if (a === 'Witt') witt++
    }
    expect(witt).toBeGreaterThan(80)
  })

  it('tpl takes the strand from the catalog and stamps the answer format', () => {
    const t = tpl('2.7C-x', '2.7C', 'x', 'easy', 'integer', () => ({ questionText: 'q', correctAnswer: '1' }))
    expect(t.strand).toBe(2)
    expect(t.generate().answerFormat).toBe('integer')
    expect(() => tpl('9.9Z-x', '9.9Z', 'x', 'easy', 'integer', () => ({ questionText: 'q', correctAnswer: '1' }))).toThrow(RangeError)
  })
})
