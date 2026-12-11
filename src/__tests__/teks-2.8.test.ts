import { describe, expect, it } from 'vitest'
import { COMPOSITES, DECOMPS, teks28Templates } from '../templates/strand-3/teks-2.8'
import { readablePolygon } from '../utils/svg-shapes'

const RUNS = 300
const byId = (id: string) => {
  const t = teks28Templates.find((x) => x.id === id)
  if (!t) throw new Error(`no template ${id}`)
  return t
}
const widthOf = (svg: string) => Number(svg.match(/<svg[^>]*\swidth="([\d.]+)"/)![1])
/** Number of corners of each <polygon> in a figure, in order. */
const polygonSizes = (svg: string) => [...svg.matchAll(/<polygon points="([^"]+)"/g)].map((m) => m[1].trim().split(/\s+/).length)
const SIDES: Record<string, number> = { triangles: 3, quadrilaterals: 4, pentagons: 5, hexagons: 6, octagons: 8 }

describe('2.8 templates: Grade 2 rules', () => {
  it('every code 2.8A–2.8E has 2+ easy and 1+ medium and hard; 2.8C (key skill) has 2+ of each', () => {
    for (const code of ['2.8A', '2.8B', '2.8C', '2.8D', '2.8E']) {
      const ts = teks28Templates.filter((t) => t.teksCode === code)
      const n = (d: string) => ts.filter((t) => t.difficulty === d).length
      expect(n('easy'), code).toBeGreaterThanOrEqual(2)
      expect(n('medium'), code).toBeGreaterThanOrEqual(code === '2.8C' ? 2 : 1)
      expect(n('hard'), code).toBeGreaterThanOrEqual(code === '2.8C' ? 2 : 1)
      for (const t of ts) expect(t.id.startsWith(`${code}-`)).toBe(true)
    }
  })

  it('stems end with a question, use no a/b fractions or × ÷, and figures fit a phone and never name the answer', () => {
    for (const t of teks28Templates) {
      for (let i = 0; i < 60; i++) {
        const p = t.generate()
        expect(p.questionText.trim().endsWith('?'), `${t.id}: ${p.questionText}`).toBe(true)
        for (const s of [p.questionText, p.hint, p.checkWork, p.speak, ...(p.choices ?? [])]) {
          if (s) expect(s, t.id).not.toMatch(/\d\s*\/\s*\d|[×÷]/)
        }
        if (p.choices) expect(p.choices.length, t.id).toBeLessThanOrEqual(4)
        if (p.figureSvg) {
          expect(widthOf(p.figureSvg), t.id).toBeLessThanOrEqual(360)
          const fontSizes = [...p.figureSvg.matchAll(/font-size="([\d.]+)"/g)].map((m) => Number(m[1]))
          for (const f of fontSizes) expect(f, t.id).toBeGreaterThanOrEqual(12)
          // the figure's label and text never say the answer word (letters A–D are panel labels, numbers are fine)
          if (p.answerFormat === 'multiple-choice' && !/^[A-D]$/.test(p.correctAnswer)) {
            const label = p.figureSvg.match(/aria-label="([^"]*)"/)![1].toLowerCase()
            const texts = [...p.figureSvg.matchAll(/<text[^>]*>([^<]*)</g)].map((m) => m[1].toLowerCase()).join(' ')
            const word = p.correctAnswer.toLowerCase().replace(/s$/, '')
            expect(label, t.id).not.toContain(word)
            expect(texts, t.id).not.toContain(word)
          }
        }
        if (p.answerFormat === 'integer') {
          const v = Number(p.correctAnswer)
          expect(Number.isInteger(v) && v >= 1 && v <= 30, `${t.id}: ${p.correctAnswer}`).toBe(true)
        }
      }
    }
  })
})

describe('2.8 answers match the pictures', () => {
  it('count sides/vertices: the answer is the number of corners drawn', () => {
    for (const id of ['2.8C-count-sides-easy', '2.8C-count-vertices-easy', '2.8C-count-big-medium']) {
      for (let i = 0; i < RUNS; i++) {
        const p = byId(id).generate()
        expect(polygonSizes(p.figureSvg!), id).toEqual([Number(p.correctAnswer)])
      }
    }
  })

  it('connect the dots: one side per dot', () => {
    for (let i = 0; i < RUNS; i++) {
      const p = byId('2.8A-connect-dots-medium').generate()
      expect((p.figureSvg!.match(/<circle /g) ?? []).length).toBe(Number(p.correctAnswer))
    }
  })

  it('finish the shape: drawn sides + answer = the sides asked for', () => {
    const names: Record<string, number> = { 'a pentagon': 5, 'a hexagon': 6, 'an octagon': 8 }
    for (let i = 0; i < RUNS; i++) {
      const p = byId('2.8A-finish-shape-hard').generate()
      const drawn = p.figureSvg!.match(/<polyline points="([^"]+)"/)![1].trim().split(/\s+/).length - 1
      const goal = Number(p.questionText.match(/with (\d+) (?:sides|vertices)/)?.[1] ?? names[p.questionText.match(/draw (an? \w+)\./)![1]])
      expect(drawn + Number(p.correctAnswer), p.questionText).toBe(goal)
    }
  })

  it('how many are pentagons (etc.): the answer counts the matching shapes', () => {
    for (let i = 0; i < RUNS; i++) {
      const p = byId('2.8C-how-many-are-medium').generate()
      const n = SIDES[p.questionText.match(/are (\w+)\?/)![1]]
      const sizes = polygonSizes(p.figureSvg!)
      expect(sizes).toHaveLength(6)
      expect(sizes.filter((s) => s === n).length).toBe(Number(p.correctAnswer))
    }
  })

  it('sort by a rule: the answer counts the shapes that pass', () => {
    const rules: [RegExp, (m: number) => boolean][] = [
      [/more than 5 sides/, (m) => m > 5],
      [/fewer than 5 vertices/, (m) => m < 5],
      [/more than 6 vertices/, (m) => m > 6],
      [/exactly 4 sides/, (m) => m === 4],
    ]
    for (let i = 0; i < RUNS; i++) {
      const p = byId('2.8C-sort-rule-hard').generate()
      const test = rules.find(([re]) => re.test(p.questionText))![1]
      expect(polygonSizes(p.figureSvg!).filter(test).length).toBe(Number(p.correctAnswer))
    }
  })

  it('compare two shapes: the answer is the difference in sides', () => {
    for (let i = 0; i < RUNS; i++) {
      const p = byId('2.8C-compare-two-hard').generate()
      const [a, b] = polygonSizes(p.figureSvg!)
      const first = p.questionText.match(/does shape ([AB])/)![1]
      expect(first === 'A' ? a - b : b - a).toBe(Number(p.correctAnswer))
      expect(Number(p.correctAnswer)).toBeGreaterThan(0)
    }
  })

  it('group name: all three shapes have the side count of the answer', () => {
    for (let i = 0; i < RUNS; i++) {
      const p = byId('2.8C-group-name-hard').generate()
      expect(polygonSizes(p.figureSvg!)).toEqual([1, 2, 3].map(() => SIDES[p.correctAnswer]))
    }
  })

  it('find the shape (panels): exactly one panel has the asked-for side count, and it is the answer', () => {
    for (const id of ['2.8A-pick-sides-vertices-easy', '2.8C-find-named-easy']) {
      for (let i = 0; i < RUNS; i++) {
        const p = byId(id).generate()
        const n = Number(p.questionText.match(/has (\d+) sides/)?.[1] ?? SIDES[`${p.questionText.match(/is an? (\w+)\?/)![1]}s`])
        const sizes = polygonSizes(p.figureSvg!)
        expect(sizes.filter((s) => s === n)).toHaveLength(1)
        expect('ABCD'[sizes.indexOf(n)]).toBe(p.correctAnswer)
      }
    }
  })

  it('odd one out and non-examples: the answer panel is the only one with a different count', () => {
    for (const id of ['2.8C-odd-one-out-medium', '2.8A-not-example-medium']) {
      for (let i = 0; i < RUNS; i++) {
        const p = byId(id).generate()
        const sizes = polygonSizes(p.figureSvg!)
        const k = 'ABCD'.indexOf(p.correctAnswer)
        const rest = sizes.filter((_, j) => j !== k)
        expect(new Set(rest).size, id).toBe(1)
        expect(sizes[k], id).not.toBe(rest[0])
      }
    }
  })

  it('not a polygon: the answer panel is the curved or open one', () => {
    for (let i = 0; i < RUNS; i++) {
      const p = byId('2.8C-not-polygon-medium').generate()
      const cells = p.figureSvg!.split('<g transform').slice(1)
      expect(cells).toHaveLength(4)
      const odd = cells.map((c) => c.includes('<polyline') || polygonSizes(c).some((s) => s >= 24))
      expect(odd.filter(Boolean)).toHaveLength(1)
      expect('ABCD'[odd.indexOf(true)]).toBe(p.correctAnswer)
    }
  })
})

describe('2.8D / 2.8E shape catalogs', () => {
  it('composite outlines are readable, so their side count is what a kid sees', () => {
    for (const c of COMPOSITES) {
      expect(readablePolygon(c.outline, 20, 0.08), c.id).toBe(true)
      expect(c.joins.length, c.id).toBeGreaterThan(0)
    }
  })

  it('decompositions: piece lists are right, no wrong list repeats the answer, and a square is never hidden in a "rectangle"', () => {
    for (const d of DECOMPS) {
      const total = (d.parts.triangle ?? 0) + (d.parts.square ?? 0) + (d.parts.rectangle ?? 0)
      expect(d.list, d.id).toMatch(new RegExp(`^${Object.values(d.parts).length === 1 ? total : '1'} `))
      expect(d.wrong, d.id).not.toContain(d.list)
      expect(new Set(d.wrong).size, d.id).toBe(d.wrong.length)
      // a list that says "rectangle" where the true list has a square would also be right
      if (d.parts.square) for (const w of d.wrong) expect(w.replace(/rectangles?/g, 'X').includes('X') && !w.includes('square'), `${d.id}: ${w}`).toBe(false)
      expect(readablePolygon(d.outline, 20, 0.08), d.id).toBe(true)
      if (d.remove) expect(d.remove.wrong, d.id).not.toContain(d.remove.left)
    }
  })

  it('pieces counted in 2.8E match the catalog', () => {
    for (let i = 0; i < RUNS; i++) {
      const p = byId('2.8E-count-pieces-easy').generate()
      const d = DECOMPS.find((x) => p.checkWork!.endsWith(`gets ${x.list}.`))!
      expect((d.parts.triangle ?? 0) + (d.parts.square ?? 0) + (d.parts.rectangle ?? 0)).toBe(Number(p.correctAnswer))
    }
  })
})
