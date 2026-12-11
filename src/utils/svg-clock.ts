/**
 * Clock figures for TEKS 2.9G (tell time to the minute): an analog clock, a digital clock display,
 * and lettered analog clocks for "which clock shows ..." questions.
 * Same conventions as src/utils/svg.ts (role="img", aria-label, currentColor, --figure-fill, no <title>,
 * RangeError on bad input). Default aria-labels never state the time.
 *
 * Hands are drawn to the minute and the hour hand moves with the minutes: at 4:45 it sits three
 * fourths of the way from 4 to 5. The hour hand is short and thick, the minute hand long and thin.
 */
import { FIG_FILL, figAssert, rd, svgRoot, svgText } from './svg-geometry'

export interface ClockTime {
  /** 1..12 */
  hour: number
  /** 0..59 */
  minute: number
}

function checkTime({ hour, minute }: ClockTime, who: string): void {
  figAssert(Number.isInteger(hour) && hour >= 1 && hour <= 12, `${who}: hour must be 1..12 (got ${hour})`)
  figAssert(Number.isInteger(minute) && minute >= 0 && minute <= 59, `${who}: minute must be 0..59 (got ${minute})`)
}

/** Hand angles in degrees, clockwise from 12. */
export function handAngles({ hour, minute }: ClockTime): { hourDeg: number; minuteDeg: number } {
  return { hourDeg: ((hour % 12) + minute / 60) * 30, minuteDeg: minute * 6 }
}

function polar(cx: number, cy: number, radius: number, deg: number): [number, number] {
  const a = ((deg - 90) * Math.PI) / 180
  return [cx + radius * Math.cos(a), cy + radius * Math.sin(a)]
}

function hand(cx: number, cy: number, length: number, deg: number, width: number, cls: string): string {
  const [x, y] = polar(cx, cy, length, deg)
  const [bx, by] = polar(cx, cy, -length * 0.12, deg)
  return `<line class="${cls}" x1="${rd(bx)}" y1="${rd(by)}" x2="${rd(x)}" y2="${rd(y)}" stroke="currentColor" stroke-width="${width}" stroke-linecap="round"/>`
}

/** Clock face body (no <svg> wrapper) centered at (cx, cy) with radius R. */
export function clockBody(cx: number, cy: number, R: number, time: ClockTime): string {
  checkTime(time, 'clockBody')
  figAssert(R >= 50, 'clockBody: radius must be at least 50 so the numbers stay readable')
  const numSize = R >= 90 ? 17 : R >= 70 ? 14 : 12
  let body = `<circle cx="${rd(cx)}" cy="${rd(cy)}" r="${rd(R + 5)}" style="${FIG_FILL};fill-opacity:0.35" stroke="currentColor" stroke-width="3"/>`
  body += `<circle cx="${rd(cx)}" cy="${rd(cy)}" r="${rd(R)}" fill="none" stroke="currentColor" stroke-width="1.5"/>`
  for (let m = 0; m < 60; m++) {
    const five = m % 5 === 0
    const [x1, y1] = polar(cx, cy, R - (five ? 9 : 5), m * 6)
    const [x2, y2] = polar(cx, cy, R, m * 6)
    body += `<line x1="${rd(x1)}" y1="${rd(y1)}" x2="${rd(x2)}" y2="${rd(y2)}" stroke="currentColor" stroke-width="${five ? 2.2 : 1}" stroke-linecap="round"/>`
  }
  for (let h = 1; h <= 12; h++) {
    const [x, y] = polar(cx, cy, R - 9 - numSize * 0.85, h * 30)
    body += svgText(x, y, String(h), { size: numSize, weight: 'bold' })
  }
  const { hourDeg, minuteDeg } = handAngles(time)
  body += hand(cx, cy, R * 0.5, hourDeg, R >= 90 ? 7 : 5.5, 'hour-hand')
  body += hand(cx, cy, R * 0.82, minuteDeg, R >= 90 ? 3.5 : 2.6, 'minute-hand')
  body += `<circle cx="${rd(cx)}" cy="${rd(cy)}" r="${R >= 90 ? 5 : 4}" fill="currentColor"/>`
  return body
}

export interface AnalogClockOptions extends ClockTime {
  ariaLabel?: string
}

/** One analog clock, 360 x 240. */
export function analogClock({ hour, minute, ariaLabel }: AnalogClockOptions): string {
  checkTime({ hour, minute }, 'analogClock')
  return svgRoot(360, 240, ariaLabel ?? 'An analog clock', clockBody(180, 120, 106, { hour, minute }))
}

/** "3:05" (no leading zero on the hour). */
export function clockText({ hour, minute }: ClockTime): string {
  return `${hour}:${String(minute).padStart(2, '0')}`
}

export interface DigitalClockOptions extends ClockTime {
  /** Optional "a.m." or "p.m." shown after the time. */
  suffix?: 'a.m.' | 'p.m.'
  /** Small caption above the display, e.g. "Bedtime". */
  caption?: string
  ariaLabel?: string
}

/** A digital clock display, 360 x 130 (150 with a caption). Shows the time, so use it only when the time is given. */
export function digitalClock({ hour, minute, suffix, caption, ariaLabel }: DigitalClockOptions): string {
  checkTime({ hour, minute }, 'digitalClock')
  const top = caption ? 26 : 6
  const H = top + 124
  const boxW = suffix ? 250 : 210
  const x0 = (360 - boxW) / 2
  let body = caption ? svgText(180, 13, caption, { size: 15, weight: 'bold' }) : ''
  // case, screen, two little feet
  body += `<rect x="${x0}" y="${top + 6}" width="${boxW}" height="100" rx="14" fill="none" stroke="currentColor" stroke-width="3"/>`
  body += `<rect x="${x0 + 12}" y="${top + 18}" width="${boxW - 24}" height="76" rx="6" style="${FIG_FILL};fill-opacity:0.45" stroke="currentColor" stroke-width="1.5"/>`
  body += `<rect x="${x0 + 22}" y="${top + 106}" width="22" height="8" rx="2" fill="currentColor"/>`
  body += `<rect x="${x0 + boxW - 44}" y="${top + 106}" width="22" height="8" rx="2" fill="currentColor"/>`
  const timeX = suffix ? x0 + 12 + (boxW - 24) * 0.42 : 180
  body += svgText(timeX, top + 57, clockText({ hour, minute }), { size: 46, weight: 'bold' })
  if (suffix) body += svgText(x0 + boxW - 22, top + 70, suffix, { size: 18, weight: 'bold', anchor: 'end' })
  return svgRoot(360, H, ariaLabel ?? 'A digital clock', body)
}

export interface ClockPanelsOptions {
  times: ClockTime[]
  ariaLabel?: string
}

/** 2 to 4 analog clocks lettered A–D in a 2-column grid (180 x 180 cells). */
export function clockPanels({ times, ariaLabel }: ClockPanelsOptions): string {
  figAssert(times.length >= 2 && times.length <= 4, 'clockPanels: need 2..4 clocks')
  times.forEach((t) => checkTime(t, 'clockPanels'))
  const cell = 180
  const letters = ['A', 'B', 'C', 'D']
  let body = ''
  times.forEach((t, i) => {
    const x = (i % 2) * cell
    const y = Math.floor(i / 2) * cell
    body += `<rect x="${x + 3}" y="${y + 3}" width="${cell - 6}" height="${cell - 6}" rx="10" fill="none" stroke="currentColor" stroke-opacity="0.3" stroke-width="1.5"/>`
    body += svgText(x + 17, y + 19, letters[i], { size: 17, weight: 'bold' })
    body += clockBody(x + cell / 2 + 6, y + cell / 2 + 4, 68, t)
  })
  const rows = Math.ceil(times.length / 2)
  return svgRoot(360, rows * cell, ariaLabel ?? `${times.length} analog clocks labeled ${letters.slice(0, times.length).join(', ')}`, body)
}
