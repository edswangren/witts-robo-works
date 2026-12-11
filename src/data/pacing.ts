/**
 * Leander ISD 2026–27 pacing for Grade 2 math (Amplify Desmos Math Texas, Texas edition; LISD adopted it
 * June 4, 2026). Source and caveats: docs/curriculum.md (keep the two in sync). Dates are estimates: the unit
 * order, lesson counts, and TEKS are Amplify's; the dates are paced from lesson counts, and a teacher may move on
 * a few days early or late.
 *
 * How the dates were set: Amplify's day counts are login-only, so each unit gets 1 school day per lesson + 1
 * pre-unit check + 1 quiz per sub-unit + 1 end-of-unit assessment. Units run back to back from the first day of
 * school, counted over the LISD 2026–27 school days in docs/curriculum.md (172 days). The school days left
 * after Unit 7 are a review block (id 8) on the key skills (catalog `readiness: true`).
 *
 *   Unit  Lessons  Sub-units  Days  Dates
 *   1     18       4          24    Aug 12 – Sep 15, 2026
 *   2     25       4          31    Sep 16 – Nov 5
 *   3     12       3          17    Nov 6 – Dec 7 (spans fall break)
 *   4     15       3          20    Dec 8 – Jan 20, 2027 (spans winter break)
 *   5     18       3          23    Jan 21 – Feb 25
 *   6     21       2          25    Feb 26 – Apr 12 (spans spring break)
 *   7     11       3          16    Apr 13 – May 5
 *   8     review   —          16    May 6 – May 27
 *
 * Every function here is pure and takes `today`; nothing reads the clock.
 * Dates are compared as local calendar days ('YYYY-MM-DD'), so time of day and time zone never matter.
 *
 * Which module is "current" (getCurrentModule):
 *   1. Before the first day of school: the first module.
 *   2. After the last day of school: null.
 *   3. If today falls inside one or more modules' date ranges, the one that started most recently.
 *      If neighboring modules share a day at their edges, the NEW module wins on that day, because that is
 *      when new material shows up in class. A break inside a module (fall break inside Unit 3, winter break
 *      inside Unit 4, spring break inside Unit 6) keeps that module current: it resumes next.
 *   4. Otherwise today is in a gap between modules (this year's units run back to back, so only a weekend or
 *      holiday could fall between two): the next module to start. If no module starts later, the last module
 *      stays current.
 *
 * Status of one standard (getPacingStatus), first match wins:
 *   'now'   it is in the current module
 *   'next'  it is in the module after the current one
 *   'done'  it was in an earlier module (or the year is over)
 *   'later' everything else
 * Standards repeat across modules (2.4B is in every unit), which is why the order above matters.
 */

/** A local calendar day, 'YYYY-MM-DD'. */
export type IsoDate = string

export interface PacingModule {
  /** Amplify unit number, 1–7, then 8 for the year-end review. (The app calls each a "module"; the kid-facing label is "Unit N".) */
  id: number
  /** Official unit title. */
  title: string
  /** Short, kid-friendly name shown on the class-now card. */
  kidTitle: string
  /** A review block, not a curriculum unit: labeled `brand.pacing.reviewLabel` instead of "Unit N". */
  review?: boolean
  start: IsoDate
  end: IsoDate
  /** TEKS student-expectation codes, expanded (e.g. '2.10A', '2.10B', ...). */
  teks: string[]
}

export type BreakId = 'fall' | 'winter' | 'spring'

export interface SchoolBreak {
  id: BreakId
  /** First day off. */
  start: IsoDate
  /** Last day off (school resumes the next school day). */
  end: IsoDate
}

export type PacingStatus = 'now' | 'next' | 'done' | 'later'

/**
 * Expand compact TEKS notation into student-expectation codes.
 *   expandTeks('2.10A–D') -> ['2.10A', '2.10B', '2.10C', '2.10D']
 *   expandTeks('2.4A')    -> ['2.4A']
 * Accepts an en dash or a hyphen.
 */
export function expandTeks(spec: string): string[] {
  const m = spec.trim().match(/^(\d+\.\d+)([A-Z])(?:\s*[–-]\s*([A-Z]))?$/)
  if (!m) throw new Error(`Bad TEKS spec: "${spec}"`)
  const [, stem, from, to = from] = m
  const a = from.charCodeAt(0)
  const b = to.charCodeAt(0)
  if (b < a) throw new Error(`Backwards TEKS range: "${spec}"`)
  return Array.from({ length: b - a + 1 }, (_, i) => `${stem}${String.fromCharCode(a + i)}`)
}

function teks(...specs: string[]): string[] {
  return specs.flatMap(expandTeks)
}

export const schoolYear: { label: string; firstDay: IsoDate; lastDay: IsoDate; breaks: SchoolBreak[] } = {
  label: '2026–27',
  firstDay: '2026-08-12',
  lastDay: '2027-05-27',
  breaks: [
    { id: 'fall', start: '2026-11-23', end: '2026-11-27' },
    // Dec 21 – Jan 1 off; Jan 4 is a staff day. School resumes Tue Jan 5.
    { id: 'winter', start: '2026-12-21', end: '2027-01-04' },
    { id: 'spring', start: '2027-03-15', end: '2027-03-19' },
  ],
}

// Units are Amplify Desmos Math Texas, Grade 2 (Texas edition): 7 units, 120 lessons, TEKS per lesson from
// Amplify's IMRA scope and sequence. Dates: see the table at the top of this file.
export const pacingModules: PacingModule[] = [
  {
    id: 1,
    title: 'Working With Data and Developing Financial Literacy',
    kidTitle: 'Graphs & money smarts',
    start: '2026-08-12',
    end: '2026-09-15',
    teks: teks('2.4A', '2.4B', '2.7C', '2.10A–D', '2.11A–F'),
  },
  {
    id: 2,
    title: 'Adding and Subtracting Within 100',
    kidTitle: 'Add & subtract to 100',
    start: '2026-09-16',
    end: '2026-11-05',
    teks: teks('2.4A–C', '2.5A–B', '2.7B', '2.7C'),
  },
  {
    id: 3,
    title: 'Measuring and Solving Problems Using Length',
    kidTitle: 'Measure it!',
    start: '2026-11-06',
    end: '2026-12-07',
    teks: teks('2.4B', '2.4C', '2.7C', '2.9A–E'),
  },
  {
    id: 4,
    title: 'Numbers to 1,200',
    kidTitle: 'Big numbers to 1,200',
    start: '2026-12-08',
    end: '2027-01-20',
    teks: teks('2.2A–F', '2.4B', '2.9C'),
  },
  {
    id: 5,
    title: 'Geometry and Time',
    kidTitle: 'Shapes, parts & time',
    start: '2027-01-21',
    end: '2027-02-25',
    teks: teks('2.3A–D', '2.4B', '2.8A–E', '2.9D', '2.9G'),
  },
  {
    id: 6,
    title: 'Adding and Subtracting Within 1,000',
    kidTitle: 'Add & subtract to 1,000',
    start: '2027-02-26',
    end: '2027-04-12',
    teks: teks('2.4B–D', '2.7B'),
  },
  {
    id: 7,
    title: 'Equal Groups and Area',
    kidTitle: 'Equal groups & area',
    start: '2027-04-13',
    end: '2027-05-05',
    teks: teks('2.4A', '2.4B', '2.6A', '2.6B', '2.7A', '2.9F'),
  },
  {
    // Not an Amplify unit: the school days left after Unit 7. Key skills (readiness: true) only.
    id: 8,
    title: 'Year-End Review',
    kidTitle: 'Power part tune-up',
    review: true,
    start: '2027-05-06',
    end: '2027-05-27',
    teks: teks('2.2A', '2.2D', '2.3A–B', '2.4A–C', '2.6A–B', '2.7C', '2.8C', '2.9F', '2.10B'),
  },
]

/** `today` as a local 'YYYY-MM-DD'. */
export function toIsoDate(today: Date): IsoDate {
  const y = today.getFullYear()
  const m = String(today.getMonth() + 1).padStart(2, '0')
  const d = String(today.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** Index of the current module in `modules` (-1 after the year). Exported so tests can check the rules on made-up calendars. */
export function currentModuleIndex(today: Date, modules: PacingModule[] = pacingModules): number {
  const t = toIsoDate(today)
  if (modules.length === 0 || t > schoolYear.lastDay) return -1
  if (t < schoolYear.firstDay) return 0

  // Rule 3: inside a module's range; the most recently started one wins on shared days.
  let inside = -1
  modules.forEach((m, i) => {
    if (m.start <= t && t <= m.end && (inside < 0 || m.start >= modules[inside].start)) inside = i
  })
  if (inside >= 0) return inside

  // Rule 4: in a gap, the next module to start; after the last module ends, the last module.
  const upcoming = modules.findIndex((m) => m.start > t)
  return upcoming >= 0 ? upcoming : modules.length - 1
}

/** The module being taught on `today`. See the rules at the top of this file. */
export function getCurrentModule(today: Date): PacingModule | null {
  return pacingModules[currentModuleIndex(today)] ?? null
}

/** The module after the current one, or null if the current one is the last (or the year is over). */
export function getNextModule(today: Date): PacingModule | null {
  const i = currentModuleIndex(today)
  return i < 0 ? null : (pacingModules[i + 1] ?? null)
}

/** Where a TEKS code sits relative to class on `today`. */
export function getPacingStatus(code: string, today: Date): PacingStatus {
  const i = currentModuleIndex(today)
  if (i < 0) {
    // The year is over: everything taught this year is done.
    return pacingModules.some((m) => m.teks.includes(code)) ? 'done' : 'later'
  }
  if (pacingModules[i].teks.includes(code)) return 'now'
  if (pacingModules[i + 1]?.teks.includes(code)) return 'next'
  if (pacingModules.slice(0, i).some((m) => m.teks.includes(code))) return 'done'
  return 'later'
}

/** The break `today` falls in, if any. */
export function getBreak(today: Date): SchoolBreak | null {
  const t = toIsoDate(today)
  return schoolYear.breaks.find((b) => b.start <= t && t <= b.end) ?? null
}

/** True before the first day of school. */
export function isBeforeSchoolYear(today: Date): boolean {
  return toIsoDate(today) < schoolYear.firstDay
}

/**
 * True when the current module ends within `days` calendar days (inclusive) and another module follows.
 * Drives the "wrapping up" hint on the Landing card.
 */
export function isModuleEndingSoon(today: Date, days = 4): boolean {
  const mod = getCurrentModule(today)
  if (!mod || !getNextModule(today) || isBeforeSchoolYear(today)) return false
  const t = toIsoDate(today)
  if (t > mod.end) return false
  return daysBetween(t, mod.end) <= days
}

/** Whole days from a to b ('YYYY-MM-DD'), computed in UTC so DST never shifts the count. */
function daysBetween(a: IsoDate, b: IsoDate): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5)
}

/** Parse an IsoDate into a local Date at midnight (for formatting). */
export function fromIsoDate(iso: IsoDate): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}
