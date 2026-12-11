/**
 * Helpers for the Grade 2 measurement templates (TEKS 2.9): names, time text and read-aloud,
 * clock-reading mistakes for distractors, a.m./p.m. activities, and length estimates.
 */
import { randInt } from './math'
import { pick } from './strand3-helpers'
import type { ClockTime } from './svg-clock'

export const NAMES = ['Witt', 'Ana', 'Mateo', 'Priya', 'Jayden', 'Sofia', 'Eli', 'Zoe', 'Diego', 'Kai', 'Lena', 'Omar'] as const

/** "3:05" */
export function fmtTime({ hour, minute }: ClockTime): string {
  return `${hour}:${String(minute).padStart(2, '0')}`
}

/** How a person says it: "3 o'clock", "3 oh 5", "3 47". */
export function sayTime({ hour, minute }: ClockTime): string {
  if (minute === 0) return `${hour} o'clock`
  if (minute < 10) return `${hour} oh ${minute}`
  return `${hour} ${minute}`
}

/** Replaces every "h:mm" in a sentence with its spoken form, and a.m./p.m. with "A M"/"P M". */
export function speakTimes(text: string): string {
  return text
    .replace(/\b(\d{1,2}):(\d{2})\b/g, (_, h: string, m: string) => sayTime({ hour: Number(h), minute: Number(m) }))
    .replace(/\ba\.m\./g, 'A M')
    .replace(/\bp\.m\./g, 'P M')
}

const wrapHour = (h: number) => ((((h - 1) % 12) + 12) % 12) + 1

export const sameTime = (a: ClockTime, b: ClockTime) => a.hour === b.hour && a.minute === b.minute

/** Random time. `fives`: minute is a multiple of 5. Otherwise the minute is never a multiple of 5. */
export function randomTime(fives: boolean, minuteRange: [number, number] = [0, 59]): ClockTime {
  const hour = randInt(1, 12)
  if (fives) {
    const minute = 5 * randInt(Math.ceil(minuteRange[0] / 5), Math.floor(minuteRange[1] / 5))
    return { hour, minute }
  }
  let minute = randInt(minuteRange[0], minuteRange[1])
  if (minute % 5 === 0) minute = minute === minuteRange[1] ? minute - 1 : minute + 1
  return { hour, minute }
}

export interface TimeMistake {
  time: ClockTime
  why: string
}

/**
 * Wrong readings of an analog clock, most likely first:
 * - hour off by one (the hour hand is close to the next number after the half hour, or the kid read the number it just left);
 * - hands swapped (read the short hand as minutes and the long hand as the hour);
 * - read the number the minute hand points to as the minutes (3:40 read as 3:08);
 * - counted one five too many or too few.
 */
export function timeMistakes(t: ClockTime): TimeMistake[] {
  const { hour, minute } = t
  const out: TimeMistake[] = []
  const add = (time: ClockTime, why: string) => {
    if (time.minute < 0 || time.minute > 59 || time.hour < 1 || time.hour > 12) return
    if (sameTime(time, t) || out.some((o) => sameTime(o.time, time))) return
    out.push({ time, why })
  }
  if (minute >= 30) add({ hour: wrapHour(hour + 1), minute }, 'used the next hour, but the hour hand has not reached it yet')
  else if (minute > 0) add({ hour: wrapHour(hour - 1), minute }, 'used the hour before')
  const minuteNumber = Math.floor(minute / 5) || 12
  add({ hour: minuteNumber, minute: (hour % 12) * 5 }, 'mixed up the short hand and the long hand')
  if (minute % 5 === 0 && minute >= 10 && minute / 5 <= 9) add({ hour, minute: minute / 5 }, 'read the number the long hand points to as the minutes')
  add({ hour, minute: minute + 5 }, 'counted one five too many')
  add({ hour, minute: minute - 5 }, 'counted one five too few')
  if (minute < 30) add({ hour: wrapHour(hour + 1), minute }, 'used the next hour')
  add({ hour: wrapHour(hour + 1), minute: minute + 5 }, 'used the next hour')
  add({ hour: wrapHour(hour - 1), minute: minute + 5 }, 'used the hour before')
  add({ hour: wrapHour(hour - 1), minute }, 'used the hour before')
  add({ hour: wrapHour(hour + 1), minute: minute - 5 }, 'used the next hour')
  return out
}

// ---------------------------------------------------------------------------
// a.m. and p.m.
// ---------------------------------------------------------------------------

export interface DayEvent {
  /** "eats breakfast" (after a name) */
  does: string
  /** "in the morning" */
  when: string
  ampm: 'a.m.' | 'p.m.'
  /** Earliest and latest time on a 12-hour clock, as [hour, minute]. */
  from: [number, number]
  to: [number, number]
}

export const DAY_EVENTS: DayEvent[] = [
  { does: 'wakes up', when: 'in the morning', ampm: 'a.m.', from: [6, 0], to: [7, 30] },
  { does: 'eats breakfast', when: 'in the morning', ampm: 'a.m.', from: [6, 30], to: [8, 0] },
  { does: 'gets on the bus', when: 'in the morning', ampm: 'a.m.', from: [7, 0], to: [7, 50] },
  { does: 'gets to school', when: 'in the morning', ampm: 'a.m.', from: [7, 30], to: [8, 15] },
  { does: 'has a spelling test', when: 'in the morning', ampm: 'a.m.', from: [9, 0], to: [10, 50] },
  { does: 'goes to lunch', when: 'in the morning', ampm: 'a.m.', from: [10, 45], to: [11, 50] },
  { does: 'goes to recess', when: 'in the afternoon', ampm: 'p.m.', from: [1, 0], to: [2, 30] },
  { does: 'rides the bus home', when: 'in the afternoon', ampm: 'p.m.', from: [2, 45], to: [3, 50] },
  { does: 'builds a robot after school', when: 'in the afternoon', ampm: 'p.m.', from: [3, 30], to: [5, 30] },
  { does: 'eats dinner', when: 'in the evening', ampm: 'p.m.', from: [5, 30], to: [7, 0] },
  { does: 'takes a bath', when: 'in the evening', ampm: 'p.m.', from: [6, 30], to: [8, 0] },
  { does: 'goes to bed', when: 'in the evening', ampm: 'p.m.', from: [7, 30], to: [9, 0] },
]

/** A random time inside the event's window. `fives`: minutes are a multiple of 5. */
export function eventTime(e: DayEvent, fives: boolean): ClockTime {
  const a = e.from[0] * 60 + e.from[1]
  const b = e.to[0] * 60 + e.to[1]
  let t = randInt(a, b)
  if (fives) t = Math.min(b, Math.round(t / 5) * 5)
  else if (t % 5 === 0) t = t === b ? t - 1 : t + 1
  return { hour: Math.floor(t / 60), minute: t % 60 }
}

// ---------------------------------------------------------------------------
// Length
// ---------------------------------------------------------------------------

export type LengthUnit = 'inches' | 'feet' | 'yards' | 'centimeters' | 'meters'

export const CUSTOMARY: LengthUnit[] = ['inches', 'feet', 'yards']
export const METRIC: LengthUnit[] = ['centimeters', 'meters']

/** Singular for 1 ("1 inch"), else plural. */
export function unitText(n: number, unit: LengthUnit): string {
  const one: Record<LengthUnit, string> = { inches: 'inch', feet: 'foot', yards: 'yard', centimeters: 'centimeter', meters: 'meter' }
  return `${n} ${n === 1 ? one[unit] : unit}`
}

export interface LengthEstimate {
  /** "A new pencil is about" (the number and unit follow) */
  stem: string
  /** "a new pencil" for "About how long is ...?" */
  thing: string
  /** "long" or "tall" */
  dim: 'long' | 'tall'
  value: number
  unit: LengthUnit
  /** Two wrong estimates in the same unit (too small or too big). */
  wrong: [number, number]
  why: string
}

export const LENGTH_ESTIMATES: LengthEstimate[] = [
  { stem: 'A new pencil is about', thing: 'a new pencil', dim: 'long', value: 7, unit: 'inches', wrong: [1, 40], why: 'A pencil fits in your hand. That is about 7 inches.' },
  { stem: 'A crayon is about', thing: 'a crayon', dim: 'long', value: 4, unit: 'inches', wrong: [1, 30], why: 'A crayon is shorter than your hand, about 4 inches.' },
  { stem: 'A kid’s shoe is about', thing: 'a kid’s shoe', dim: 'long', value: 8, unit: 'inches', wrong: [2, 50], why: 'A shoe is about as long as a pencil and a bit more, about 8 inches.' },
  { stem: 'A door is about', thing: 'a door', dim: 'tall', value: 7, unit: 'feet', wrong: [2, 30], why: 'A door is taller than a grown-up. That is about 7 feet.' },
  { stem: 'A grown-up is about', thing: 'a grown-up', dim: 'tall', value: 6, unit: 'feet', wrong: [1, 25], why: 'Most grown-ups are about 6 feet tall.' },
  { stem: 'A bed is about', thing: 'a bed', dim: 'long', value: 6, unit: 'feet', wrong: [1, 30], why: 'A bed is a little longer than a grown-up, about 6 feet.' },
  { stem: 'A school bus is about', thing: 'a school bus', dim: 'long', value: 40, unit: 'feet', wrong: [4, 400], why: 'A school bus is as long as about 7 grown-ups lying down. That is about 40 feet.' },
  { stem: 'A football field is about', thing: 'a football field', dim: 'long', value: 100, unit: 'yards', wrong: [10, 900], why: 'A football field is 100 yards long.' },
  { stem: 'A swimming pool is about', thing: 'a swimming pool', dim: 'long', value: 25, unit: 'yards', wrong: [2, 300], why: 'Many swimming pools are 25 yards long.' },
  { stem: 'A paper clip is about', thing: 'a paper clip', dim: 'long', value: 3, unit: 'centimeters', wrong: [30, 90], why: 'A paper clip is tiny. It is about 3 centimeters long.' },
  { stem: 'A crayon is about', thing: 'a crayon', dim: 'long', value: 9, unit: 'centimeters', wrong: [1, 90], why: 'A crayon is about as long as your finger and a half, about 9 centimeters.' },
  { stem: 'An eraser is about', thing: 'an eraser', dim: 'long', value: 5, unit: 'centimeters', wrong: [1, 50], why: 'An eraser is about as long as your thumb, about 5 centimeters.' },
  { stem: 'A door is about', thing: 'a door', dim: 'tall', value: 2, unit: 'meters', wrong: [20, 50], why: 'A meter stick is about as tall as your waist. A door is about 2 meter sticks tall.' },
  { stem: 'A car is about', thing: 'a car', dim: 'long', value: 4, unit: 'meters', wrong: [1, 40], why: 'A car is about 4 meter sticks long.' },
  { stem: 'A classroom is about', thing: 'a classroom', dim: 'long', value: 10, unit: 'meters', wrong: [1, 100], why: 'A classroom is about 10 meter sticks long.' },
]

/**
 * Pairs of units for "bigger unit, fewer units", with things that make sense to measure in them and
 * realistic counts when the length is given in the big unit or the small unit.
 */
export interface UnitPair {
  small: string
  big: string
  things: string[]
  bigN: [number, number]
  smallN: [number, number]
}

export const UNIT_PAIRS: UnitPair[] = [
  { small: 'inches', big: 'feet', things: ['rug', 'table', 'couch', 'bed'], bigN: [3, 8], smallN: [30, 90] },
  { small: 'feet', big: 'yards', things: ['hallway', 'rope', 'driveway'], bigN: [5, 30], smallN: [20, 90] },
  { small: 'centimeters', big: 'meters', things: ['rug', 'table', 'whiteboard', 'door'], bigN: [2, 5], smallN: [100, 250] },
  { small: 'paper clips', big: 'pencils', things: ['desk', 'table', 'shelf'], bigN: [3, 9], smallN: [12, 40] },
  { small: 'cubes', big: 'craft sticks', things: ['desk', 'shelf', 'table'], bigN: [2, 9], smallN: [12, 40] },
  { small: 'paper clips', big: 'shoes', things: ['rug', 'mat', 'table'], bigN: [3, 9], smallN: [15, 40] },
]

/** A unit pair and something to measure with it. */
export function pickUnitPair(): UnitPair & { thing: string } {
  const p = pick(UNIT_PAIRS)
  return { ...p, thing: pick(p.things) }
}

/** "4 + 4 + 4" for 3 rows of 4. */
export function rowsSum(perRow: number, rows: number): string {
  return Array.from({ length: rows }, () => String(perRow)).join(' + ')
}
