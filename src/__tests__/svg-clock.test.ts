import { describe, it, expect } from 'vitest'
import { analogClock, clockPanels, clockText, digitalClock, handAngles } from '../utils/svg-clock'
import { assertValidFigureSvg } from './helpers/xml'

describe('handAngles', () => {
  it('moves the hour hand with the minutes', () => {
    expect(handAngles({ hour: 3, minute: 0 })).toEqual({ hourDeg: 90, minuteDeg: 0 })
    expect(handAngles({ hour: 4, minute: 45 })).toEqual({ hourDeg: 142.5, minuteDeg: 270 })
    expect(handAngles({ hour: 12, minute: 30 })).toEqual({ hourDeg: 15, minuteDeg: 180 })
  })
})

describe('analogClock', () => {
  it('draws a face with 12 numbers and two hands, without stating the time', () => {
    const s = analogClock({ hour: 7, minute: 23 })
    assertValidFigureSvg(s)
    expect(s).toContain('width="360"')
    expect(s.match(/class="hour-hand"/g)?.length).toBe(1)
    expect(s.match(/class="minute-hand"/g)?.length).toBe(1)
    expect(s.match(/<text /g)?.length).toBe(12)
    expect(s).not.toContain('7:23')
    expect(s).toContain('aria-label="An analog clock"')
  })

  it('points the minute hand straight down at :30', () => {
    const s = analogClock({ hour: 6, minute: 30 })
    const m = s.match(/class="minute-hand" x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"/)!
    expect(Number(m[3])).toBeCloseTo(180, 1)
    expect(Number(m[4])).toBeGreaterThan(Number(m[2]))
  })

  it('rejects bad times', () => {
    expect(() => analogClock({ hour: 0, minute: 5 })).toThrow(RangeError)
    expect(() => analogClock({ hour: 13, minute: 5 })).toThrow(RangeError)
    expect(() => analogClock({ hour: 3, minute: 60 })).toThrow(RangeError)
    expect(() => analogClock({ hour: 3, minute: 1.5 })).toThrow(RangeError)
  })
})

describe('digitalClock', () => {
  it('shows the time with an optional a.m./p.m. and caption', () => {
    expect(clockText({ hour: 3, minute: 5 })).toBe('3:05')
    const s = digitalClock({ hour: 3, minute: 5, suffix: 'p.m.', caption: 'Bedtime' })
    assertValidFigureSvg(s)
    expect(s).toContain('>3:05<')
    expect(s).toContain('>p.m.<')
    expect(s).toContain('>Bedtime<')
  })
})

describe('clockPanels', () => {
  it('letters 2 to 4 clocks', () => {
    const s = clockPanels({ times: [{ hour: 1, minute: 0 }, { hour: 2, minute: 10 }, { hour: 3, minute: 20 }, { hour: 4, minute: 59 }] })
    assertValidFigureSvg(s)
    expect(s).toContain('viewBox="0 0 360 360"')
    expect(s.match(/class="hour-hand"/g)?.length).toBe(4)
    for (const l of ['A', 'B', 'C', 'D']) expect(s).toContain(`>${l}<`)
    assertValidFigureSvg(clockPanels({ times: [{ hour: 1, minute: 0 }, { hour: 2, minute: 0 }] }))
    expect(() => clockPanels({ times: [{ hour: 1, minute: 0 }] })).toThrow(RangeError)
  })
})
