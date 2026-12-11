import { describe, it, expect } from 'vitest'
import { getTemplatesForTeks } from '../templates/registry'
import type { Difficulty } from '../templates/types'
import { DAY_EVENTS, eventTime, fmtTime, randomTime, sayTime, speakTimes, timeMistakes } from '../utils/measure-helpers'

const CODES = ['2.9A', '2.9B', '2.9C', '2.9D', '2.9E', '2.9F', '2.9G']
const N = 150

function gen(id: string, n = N) {
  const t = CODES.flatMap((c) => getTemplatesForTeks(c)).find((x) => x.id === id)
  if (!t) throw new Error(`no template ${id}`)
  return Array.from({ length: n }, () => t.generate())
}

/** Hand angles (degrees clockwise from 12) read back from an analog clock figure. */
function handsFromSvg(svg: string): { hourDeg: number; minuteDeg: number } {
  const angle = (cls: string) => {
    const m = svg.match(new RegExp(`class="${cls}" x1="([\\d.-]+)" y1="([\\d.-]+)" x2="([\\d.-]+)" y2="([\\d.-]+)"`))
    if (!m) throw new Error(`no ${cls}`)
    const [x1, y1, x2, y2] = m.slice(1).map(Number)
    return ((Math.atan2(x2 - x1, -(y2 - y1)) * 180) / Math.PI + 360) % 360
  }
  return { hourDeg: angle('hour-hand'), minuteDeg: angle('minute-hand') }
}

const angleDiff = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b))

describe('2.9 coverage', () => {
  it('every code has 2+ easy and 1+ medium and hard; 2.9F (key skill) and 2.9G have 2+ at every level', () => {
    for (const code of CODES) {
      const count = (d: Difficulty) => getTemplatesForTeks(code, d).length
      expect(count('easy'), code).toBeGreaterThanOrEqual(2)
      expect(count('medium'), code).toBeGreaterThanOrEqual(1)
      expect(count('hard'), code).toBeGreaterThanOrEqual(1)
      if (code === '2.9F' || code === '2.9G') for (const d of ['easy', 'medium', 'hard'] as const) expect(count(d), `${code} ${d}`).toBeGreaterThanOrEqual(2)
    }
  })

  it('stays inside Grade 2 limits: no ×/÷, a/b fractions, conversions, perimeter, or elapsed time', () => {
    for (const code of CODES) {
      for (const t of getTemplatesForTeks(code)) {
        for (const p of gen(t.id, 40)) {
          const text = [p.questionText, p.speak, p.hint, p.checkWork, ...(p.choices ?? [])].join(' ')
          expect(text, t.id).not.toMatch(/[×÷]|\d\s*times\s*\d|times as|\d\/\d|perimeter|elapsed|how long (did|does) it take/i)
          expect(text, t.id).not.toMatch(/\b(\d+) (inches|feet|centimeters) (is|are|equals?) (\d+)/)
        }
      }
    }
  })

  it('figures fit a phone: 360px wide or less, text 12px or more', () => {
    for (const code of CODES) {
      for (const t of getTemplatesForTeks(code)) {
        for (const p of gen(t.id, 20)) {
          if (!p.figureSvg) continue
          const w = Number(p.figureSvg.match(/^<svg[^>]*\swidth="([\d.]+)"/)![1])
          expect(w, t.id).toBeLessThanOrEqual(360)
          for (const m of p.figureSvg.matchAll(/font-size="([\d.]+)"/g)) expect(Number(m[1]), t.id).toBeGreaterThanOrEqual(12)
        }
      }
    }
  })
})

describe('2.9G clocks', () => {
  it('sayTime and speakTimes read times aloud', () => {
    expect(sayTime({ hour: 3, minute: 0 })).toBe("3 o'clock")
    expect(sayTime({ hour: 3, minute: 5 })).toBe('3 oh 5')
    expect(sayTime({ hour: 3, minute: 47 })).toBe('3 47')
    expect(speakTimes('Bus at 7:05. Is that a.m. or p.m.?')).toBe('Bus at 7 oh 5. Is that A M or P M?')
  })

  it('timeMistakes gives 3+ valid wrong times for every time on the clock', () => {
    for (let hour = 1; hour <= 12; hour++) {
      for (let minute = 0; minute < 60; minute++) {
        const ms = timeMistakes({ hour, minute })
        expect(ms.length, `${hour}:${minute}`).toBeGreaterThanOrEqual(3)
        const texts = ms.map((m) => fmtTime(m.time))
        expect(new Set(texts).size).toBe(texts.length)
        expect(texts).not.toContain(fmtTime({ hour, minute }))
        for (const m of ms) {
          expect(m.time.hour).toBeGreaterThanOrEqual(1)
          expect(m.time.hour).toBeLessThanOrEqual(12)
          expect(m.time.minute).toBeGreaterThanOrEqual(0)
          expect(m.time.minute).toBeLessThanOrEqual(59)
        }
      }
    }
  })

  it('randomTime: fives are multiples of 5; to-the-minute never is', () => {
    for (let i = 0; i < 500; i++) {
      expect(randomTime(true).minute % 5).toBe(0)
      expect(randomTime(false).minute % 5).not.toBe(0)
      const t = randomTime(false, [41, 59])
      expect(t.minute).toBeGreaterThanOrEqual(41)
      expect(t.minute % 5).not.toBe(0)
    }
  })

  it('eventTime stays in the event window', () => {
    for (const e of DAY_EVENTS) {
      for (let i = 0; i < 100; i++) {
        for (const fives of [true, false]) {
          const t = eventTime(e, fives)
          const v = t.hour * 60 + t.minute
          expect(v).toBeGreaterThanOrEqual(e.from[0] * 60 + e.from[1])
          expect(v).toBeLessThanOrEqual(e.to[0] * 60 + e.to[1])
          expect(t.hour).toBeGreaterThanOrEqual(1)
          expect(t.hour).toBeLessThanOrEqual(12)
          if (fives) expect(t.minute % 5).toBe(0)
          else expect(t.minute % 5).not.toBe(0)
        }
      }
    }
  })

  it('the clock in the figure shows the answer, with the hour hand moved along by the minutes', () => {
    for (const id of ['2.9G-read-clock-fives-easy', '2.9G-read-clock-minute-medium', '2.9G-read-clock-tricky-hard']) {
      for (const p of gen(id)) {
        const [h, m] = p.correctAnswer.split(':').map(Number)
        const { hourDeg, minuteDeg } = handsFromSvg(p.figureSvg!)
        expect(angleDiff(minuteDeg, m * 6), `${id} ${p.correctAnswer}`).toBeLessThan(0.5)
        expect(angleDiff(hourDeg, ((h % 12) + m / 60) * 30), `${id} ${p.correctAnswer}`).toBeLessThan(0.5)
      }
    }
  })

  it('easy clocks use fives; medium and hard are to the minute; tricky ones are near the hour', () => {
    for (const p of gen('2.9G-read-clock-fives-easy')) expect(Number(p.correctAnswer.split(':')[1]) % 5).toBe(0)
    for (const p of gen('2.9G-read-clock-minute-medium')) expect(Number(p.correctAnswer.split(':')[1]) % 5).not.toBe(0)
    for (const p of gen('2.9G-read-clock-tricky-hard')) {
      const m = Number(p.correctAnswer.split(':')[1])
      expect(m % 5).not.toBe(0)
      expect(m < 10 || m > 40).toBe(true)
    }
    for (const p of gen('2.9G-minutes-after-easy')) expect(Number(p.correctAnswer) % 5).toBe(0)
  })

  it('which-clock panels: the lettered clock is the one asked for', () => {
    for (const id of ['2.9G-which-clock-medium', '2.9G-which-clock-hard']) {
      for (const p of gen(id)) {
        const [h, m] = p.questionText.match(/(\d+):(\d+)/)!.slice(1).map(Number)
        const idx = p.choices!.indexOf(p.correctAnswer)
        const hands = [...p.figureSvg!.matchAll(/class="(hour|minute)-hand" x1="([\d.-]+)" y1="([\d.-]+)" x2="([\d.-]+)" y2="([\d.-]+)"/g)]
        expect(hands.length).toBe(8)
        const ang = (k: number) => {
          const [x1, y1, x2, y2] = hands[k].slice(2).map(Number)
          return ((Math.atan2(x2 - x1, -(y2 - y1)) * 180) / Math.PI + 360) % 360
        }
        expect(angleDiff(ang(idx * 2), ((h % 12) + m / 60) * 30)).toBeLessThan(0.5)
        expect(angleDiff(ang(idx * 2 + 1), m * 6)).toBeLessThan(0.5)
        expect(p.speak).not.toContain(':')
      }
    }
  })

  it('a.m./p.m. answers match the activity and the question speaks the time', () => {
    for (const p of gen('2.9G-am-or-pm-easy')) {
      const e = DAY_EVENTS.find((x) => p.questionText.includes(` ${x.does} at `))!
      expect(p.correctAnswer).toBe(e.ampm)
      expect(p.speak).toMatch(/A M or P M\?$/)
    }
    for (const p of gen('2.9G-clock-am-pm-hard')) {
      const e = DAY_EVENTS.find((x) => p.questionText.includes(` ${x.does}.`))!
      expect(p.correctAnswer.endsWith(e.ampm)).toBe(true)
    }
  })
})

describe('2.9F area', () => {
  it('tiled figures have exactly as many tiles as the answer', () => {
    for (const id of ['2.9F-count-tiles-easy', '2.9F-tiles-rows-medium']) {
      for (const p of gen(id)) expect((p.figureSvg!.match(/<rect [^>]*rx="3"/g) ?? []).length).toBe(Number(p.correctAnswer))
    }
  })

  it('the shaded rectangle covers as many grid squares as the answer', () => {
    for (const id of ['2.9F-grid-rect-easy', '2.9F-grid-rect-medium']) {
      for (const p of gen(id)) {
        const s = p.figureSvg!
        const lines = [...s.matchAll(/<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)"/g)]
        const cell = Number(lines[1][1]) - Number(lines[0][1])
        const r = s.match(/<rect x="[\d.]+" y="[\d.]+" width="([\d.]+)" height="([\d.]+)"/)!
        expect(Math.round(Number(r[1]) / cell) * Math.round(Number(r[2]) / cell)).toBe(Number(p.correctAnswer))
      }
    }
  })

  it('worked solutions add rows; they never multiply', () => {
    for (const t of getTemplatesForTeks('2.9F')) {
      for (const p of gen(t.id, 50)) expect(p.checkWork).not.toMatch(/[×*]|\btimes\b/)
    }
  })
})

describe('2.9D rulers', () => {
  it('nearest-mark answers are whole lengths on the ruler', () => {
    for (const id of ['2.9D-nearest-unit-medium', '2.9D-not-at-zero-nearest-hard']) {
      for (const p of gen(id)) {
        const n = Number(p.correctAnswer)
        expect(Number.isInteger(n) && n >= 1 && n <= 15).toBe(true)
      }
    }
  })

  it('not-at-zero choices include reading the end mark and counting the marks', () => {
    for (const p of gen('2.9D-not-at-zero-hard')) {
      const [, s, e] = p.checkWork!.match(/starts at (\d+) and ends at (\d+)/)!.map(Number)
      const nums = p.choices!.map((c) => Number(c.split(' ')[0]))
      expect(Number(p.correctAnswer.split(' ')[0])).toBe(e - s)
      expect(nums).toContain(e)
    }
  })
})

describe('2.9B units', () => {
  it('more-or-less: smaller units always give the bigger number', () => {
    for (const p of gen('2.9B-more-or-less-medium')) {
      expect(p.correctAnswer).toMatch(/^(more|less) than \d+$/)
      expect(p.choices).toContain(`exactly ${p.correctAnswer.split(' ').pop()}`)
    }
    for (const p of gen('2.9B-who-used-longest-hard')) {
      const counts = [...p.speak!.matchAll(/(\w+) counted (\d+)/g)].map((m) => ({ who: m[1], n: Number(m[2]) }))
      const pickBy = p.questionText.includes('longest') ? Math.min(...counts.map((c) => c.n)) : Math.max(...counts.map((c) => c.n))
      expect(counts.find((c) => c.n === pickBy)!.who).toBe(p.correctAnswer)
    }
  })
})
