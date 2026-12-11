/**
 * Grade 2 data figures (TEKS 2.10, plus a savings picture for 2.11A):
 * - pictograph with a key (each picture = 1 or 2), up to 4 rows
 * - bar graph, vertical or horizontal, with a scale of 1, 2, or 5
 * - tally chart
 * - "which graph matches?" answer panels labeled A, B, C, D
 * - savings jars (one jar per week, each with the same amount on it)
 * Conventions match src/utils/svg.ts: role="img" + aria-label, currentColor lines and text, --figure-fill
 * shading, no <title>, RangeError on bad input, 360px wide, text 12px or more. Default aria-labels name the
 * categories but never the values, so they can't give an answer away.
 */
import { FILL, check, ln, r, svgDoc, txt } from './svg-fractions'
import { escapeXml } from './svg'

const W = 360
const LETTERS = ['A', 'B', 'C', 'D']
const MAX_LABEL = 10

export type PictoIcon = 'smile' | 'gear' | 'star' | 'robot'

/** [singular, plural], e.g. ['kid', 'kids']. */
export type UnitWords = readonly [string, string]

const unitWord = (n: number, unit: UnitWords) => `${n} ${n === 1 ? unit[0] : unit[1]}`

// ---------------------------------------------------------------------------
// Icons (drawn in an s-by-s box with its top-left corner at x, y)
// ---------------------------------------------------------------------------

function polygon(points: [number, number][]): string {
  return `<polygon points="${points.map(([px, py]) => `${r(px)},${r(py)}`).join(' ')}" style="${FILL}" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>`
}

export function pictoIcon(kind: PictoIcon, x: number, y: number, s: number): string {
  const cx = x + s / 2
  const cy = y + s / 2
  switch (kind) {
    case 'smile': {
      const eye = (dx: number) => `<circle cx="${r(cx + dx)}" cy="${r(cy - s * 0.1)}" r="${r(s * 0.07)}" fill="currentColor"/>`
      return (
        `<circle cx="${r(cx)}" cy="${r(cy)}" r="${r(s / 2 - 1)}" style="${FILL}" stroke="currentColor" stroke-width="1.5"/>` +
        eye(-s * 0.17) + eye(s * 0.17) +
        `<path d="M${r(cx - s * 0.22)} ${r(cy + s * 0.08)} Q${r(cx)} ${r(cy + s * 0.34)} ${r(cx + s * 0.22)} ${r(cy + s * 0.08)}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`
      )
    }
    case 'gear': {
      const ro = s / 2 - 0.5
      const ri = ro * 0.72
      const pts: [number, number][] = []
      for (let i = 0; i < 32; i++) {
        const rad = i % 4 < 2 ? ro : ri
        const a = ((i + 0.5) * Math.PI * 2) / 32
        pts.push([cx + rad * Math.cos(a), cy + rad * Math.sin(a)])
      }
      return polygon(pts) + `<circle cx="${r(cx)}" cy="${r(cy)}" r="${r(s * 0.14)}" fill="none" stroke="currentColor" stroke-width="1.5"/>`
    }
    case 'star': {
      const ro = s / 2
      const ri = ro * 0.45
      const pts: [number, number][] = []
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? ro : ri
        const a = -Math.PI / 2 + (i * Math.PI) / 5
        pts.push([cx + rad * Math.cos(a), cy + 1 + rad * Math.sin(a)])
      }
      return polygon(pts)
    }
    case 'robot': {
      const top = y + s * 0.3
      const eye = (dx: number) => `<circle cx="${r(cx + dx)}" cy="${r(top + s * 0.27)}" r="${r(s * 0.08)}" fill="currentColor"/>`
      return (
        ln(cx, top, cx, y + s * 0.1, 1.5) +
        `<circle cx="${r(cx)}" cy="${r(y + s * 0.08)}" r="${r(s * 0.07)}" fill="currentColor"/>` +
        `<rect x="${r(x + s * 0.1)}" y="${r(top)}" width="${r(s * 0.8)}" height="${r(s * 0.64)}" rx="2" style="${FILL}" stroke="currentColor" stroke-width="1.5"/>` +
        eye(-s * 0.18) + eye(s * 0.18) +
        ln(cx - s * 0.16, top + s * 0.48, cx + s * 0.16, top + s * 0.48, 1.5)
      )
    }
  }
}

// ---------------------------------------------------------------------------
// Shared checks
// ---------------------------------------------------------------------------

function checkData(name: string, categories: readonly string[], values: readonly number[], maxValue: number): void {
  check(categories.length >= 2 && categories.length <= 4, `${name}: 2..4 categories`)
  check(categories.length === values.length, `${name}: categories and values must be the same length`)
  check(categories.every((c) => c.trim() !== '' && c.length <= MAX_LABEL), `${name}: category labels must be 1..${MAX_LABEL} characters`)
  check(values.every((v) => Number.isInteger(v) && v >= 0 && v <= maxValue), `${name}: values must be whole numbers 0..${maxValue}`)
}

function checkMissing(name: string, missing: number | undefined, n: number): void {
  check(missing === undefined || (Number.isInteger(missing) && missing >= 0 && missing < n), `${name}: missing must be a category index`)
}

// ---------------------------------------------------------------------------
// Pictograph
// ---------------------------------------------------------------------------

interface PictoPanel {
  categories: readonly string[]
  counts: readonly number[]
  per: number
  icon: PictoIcon
  x0: number
  width: number
  top: number
  rowH: number
  labelW: number
  /** Most pictures any row has to fit (keeps choice panels the same picture size). */
  maxPics: number
  missing?: number
}

function pictoIconSize(width: number, labelW: number, maxPics: number, rowH: number): number {
  const avail = width - labelW - 12
  return Math.min(rowH - 8, Math.floor(avail / Math.max(maxPics, 1)) - 4)
}

function pictoPanel(p: PictoPanel): { body: string; height: number; iconSize: number } {
  const s = pictoIconSize(p.width, p.labelW, p.maxPics, p.rowH)
  check(s >= 14, 'pictograph: too many pictures in one row')
  let body = ''
  p.categories.forEach((cat, i) => {
    const y = p.top + i * p.rowH
    body += `<rect x="${r(p.x0)}" y="${r(y)}" width="${r(p.labelW)}" height="${p.rowH}" fill="none" stroke="currentColor" stroke-width="1.5"/>`
    body += `<rect x="${r(p.x0 + p.labelW)}" y="${r(y)}" width="${r(p.width - p.labelW)}" height="${p.rowH}" fill="none" stroke="currentColor" stroke-width="1.5"/>`
    body += txt(p.x0 + p.labelW / 2, y + p.rowH / 2 + 5, cat, { size: 13, weight: 'bold' })
    const px0 = p.x0 + p.labelW + 8
    if (i === p.missing) {
      body += txt(px0 + 6, y + p.rowH / 2 + 6, '?', { size: 18, weight: 'bold', anchor: 'start' })
      return
    }
    const pics = p.counts[i] / p.per
    for (let k = 0; k < pics; k++) body += pictoIcon(p.icon, px0 + k * (s + 4), y + (p.rowH - s) / 2, s)
  })
  return { body, height: p.categories.length * p.rowH, iconSize: s }
}

function pictoKey(icon: PictoIcon, per: number, unit: UnitWords, x: number, y: number, s: number): string {
  return txt(x, y + s / 2 + 5, 'Key:', { size: 13, weight: 'bold', anchor: 'start' }) +
    pictoIcon(icon, x + 36, y, s) +
    txt(x + 36 + s + 6, y + s / 2 + 5, `= ${unitWord(per, unit)}`, { size: 13, anchor: 'start' })
}

function checkPicto(name: string, categories: readonly string[], counts: readonly number[], per: number): void {
  check(per === 1 || per === 2, `${name}: perPicture must be 1 or 2`)
  checkData(name, categories, counts, 12 * per)
  check(counts.every((c) => c % per === 0), `${name}: each count must be a multiple of perPicture (no half pictures)`)
}

export interface PictographOptions {
  title: string
  categories: string[]
  /** The real amounts (not picture counts). Each must be a multiple of perPicture; at most 12 pictures a row. */
  counts: number[]
  icon: PictoIcon
  /** What one picture stands for. Default 1. */
  perPicture?: 1 | 2
  /** What is counted, for the key: ['kid', 'kids']. */
  unit: UnitWords
  /** Row index drawn with a "?" instead of pictures. */
  missing?: number
  ariaLabel?: string
}

export function pictograph({ title, categories, counts, icon, perPicture = 1, unit, missing, ariaLabel }: PictographOptions): string {
  checkPicto('pictograph', categories, counts, perPicture)
  checkMissing('pictograph', missing, categories.length)
  const top = 36
  const x0 = 10
  const panel = pictoPanel({
    categories, counts, per: perPicture, icon, x0, width: W - 2 * x0, top, rowH: 36, labelW: 92,
    maxPics: Math.max(...counts.map((c, i) => (i === missing ? 0 : c / perPicture))), missing,
  })
  let body = txt(W / 2, 22, title, { size: 15, weight: 'bold' }) + panel.body
  const keyY = top + panel.height + 12
  const ks = Math.min(panel.iconSize, 22)
  body += pictoKey(icon, perPicture, unit, x0, keyY, ks)
  const H = keyY + ks + 10
  const desc = `Pictograph titled ${title} with rows for ${categories.join(', ')}. Key: each picture is ${unitWord(perPicture, unit)}.`
  return svgDoc(W, H, ariaLabel ?? desc, body)
}

// ---------------------------------------------------------------------------
// Bar graph
// ---------------------------------------------------------------------------

/** Smallest multiple of step that is at least `max` (and at least one step). */
function axisTop(max: number, step: number): number {
  return Math.max(step, Math.ceil(max / step) * step)
}

/** Every how many gridlines to print a number so labels never crowd (px = pixels between gridlines). */
function labelEvery(px: number, minGap: number): number {
  return Math.max(1, Math.ceil(minGap / px))
}

interface BarScale {
  step: number
  axisMax: number
}

function barScale(name: string, values: readonly number[], step: number, axisMax: number | undefined): BarScale {
  check(step === 1 || step === 2 || step === 5, `${name}: step must be 1, 2, or 5`)
  const top = axisMax ?? axisTop(Math.max(...values, 1), step)
  check(Number.isInteger(top) && top % step === 0 && top >= Math.max(...values) && top / step <= 20, `${name}: axisMax must be a multiple of step, at least every value, and at most 20 steps`)
  return { step, axisMax: top }
}

interface HBarPanel {
  categories: readonly string[]
  values: readonly number[]
  scale: BarScale
  x0: number
  width: number
  top: number
  rowH: number
  barH: number
  labelW: number
  labelSize: number
  missing?: number
}

/** Horizontal bars with the category names on the left and the number scale along the bottom. */
function hBarPanel(p: HBarPanel): { body: string; height: number } {
  const left = p.x0 + p.labelW
  const right = p.x0 + p.width - 10
  const bottom = p.top + p.categories.length * p.rowH + 4
  const toX = (v: number) => left + (v / p.scale.axisMax) * (right - left)
  const steps = p.scale.axisMax / p.scale.step
  const every = labelEvery((right - left) / steps, 22)
  let body = ''
  for (let k = 0; k <= steps; k++) {
    const v = k * p.scale.step
    const x = toX(v)
    body += `<line x1="${r(x)}" y1="${r(p.top)}" x2="${r(x)}" y2="${r(bottom)}" stroke="currentColor" stroke-opacity="0.25" stroke-width="1"/>`
    if (k % every === 0) body += txt(x, bottom + 16, String(v), { size: 12 })
  }
  p.categories.forEach((cat, i) => {
    const y = p.top + i * p.rowH + (p.rowH - p.barH) / 2 + 2
    body += txt(left - 8, y + p.barH / 2 + p.labelSize * 0.36, cat, { size: p.labelSize, anchor: 'end', weight: 'bold' })
    if (i === p.missing) {
      body += txt(left + 8, y + p.barH / 2 + 6, '?', { size: 18, weight: 'bold', anchor: 'start' })
    } else if (p.values[i] > 0) {
      body += `<rect x="${r(left)}" y="${r(y)}" width="${r(toX(p.values[i]) - left)}" height="${p.barH}" style="${FILL}" stroke="currentColor" stroke-width="1.5"/>`
    }
  })
  body += ln(left, p.top, left, bottom) + ln(left, bottom, right, bottom)
  return { body, height: bottom - p.top + 22 }
}

export interface DataBarGraphOptions {
  title: string
  categories: string[]
  values: number[]
  /** Default 'vertical'. */
  orientation?: 'vertical' | 'horizontal'
  /** Distance between gridlines. Default 1. */
  step?: 1 | 2 | 5
  /** Top of the number scale (a multiple of step). Default: the smallest that fits every value. */
  axisMax?: number
  /** Axis title for the numbers, e.g. "Number of kids". */
  valueLabel?: string
  /** Category index drawn with a "?" instead of a bar. */
  missing?: number
  ariaLabel?: string
}

export function dataBarGraph({ title, categories, values, orientation = 'vertical', step = 1, axisMax, valueLabel, missing, ariaLabel }: DataBarGraphOptions): string {
  checkData('dataBarGraph', categories, values, 100)
  checkMissing('dataBarGraph', missing, categories.length)
  const scale = barScale('dataBarGraph', values, step, axisMax)
  const desc = `${orientation === 'vertical' ? 'Bar graph' : 'Bar graph with sideways bars'} titled ${title} with bars for ${categories.join(', ')}`
  let body = txt(W / 2, 22, title, { size: 15, weight: 'bold' })

  if (orientation === 'horizontal') {
    const panel = hBarPanel({ categories, values, scale, x0: 4, width: W - 4, top: 38, rowH: 40, barH: 24, labelW: 86, labelSize: 13, missing })
    body += panel.body
    let H = 38 + panel.height
    if (valueLabel) {
      body += txt(90 + (W - 100) / 2, H + 8, valueLabel, { size: 13, weight: 'bold' })
      H += 18
    }
    return svgDoc(W, H + 6, ariaLabel ?? desc, body)
  }

  const H = 280
  const top = 40
  const bottom = H - 36
  const left = valueLabel ? 56 : 40
  const right = W - 10
  const toY = (v: number) => bottom - (v / scale.axisMax) * (bottom - top)
  const steps = scale.axisMax / scale.step
  const every = labelEvery((bottom - top) / steps, 16)
  for (let k = 0; k <= steps; k++) {
    const v = k * scale.step
    const y = toY(v)
    body += `<line x1="${left}" y1="${r(y)}" x2="${right}" y2="${r(y)}" stroke="currentColor" stroke-opacity="0.25" stroke-width="1"/>`
    if (k % every === 0) body += txt(left - 6, y + 4, String(v), { size: 12, anchor: 'end' })
  }
  if (valueLabel) {
    const cy = (top + bottom) / 2
    body += `<text x="16" y="${r(cy)}" font-size="13" font-weight="bold" text-anchor="middle" fill="currentColor" font-family="system-ui, sans-serif" transform="rotate(-90 16 ${r(cy)})">${escapeXml(valueLabel)}</text>`
  }
  const slot = (right - left) / categories.length
  const barW = Math.min(slot * 0.56, 52)
  // Long names ("Wednesday") drop to 12px regular so neighbors never touch.
  const long = categories.some((c) => c.length * 9 > slot)
  const catStyle = long ? { size: 12 } : { size: 13, weight: 'bold' }
  categories.forEach((cat, i) => {
    const cx = left + slot * i + slot / 2
    if (i === missing) {
      body += txt(cx, bottom - 10, '?', { size: 20, weight: 'bold' })
    } else if (values[i] > 0) {
      const y = toY(values[i])
      body += `<rect x="${r(cx - barW / 2)}" y="${r(y)}" width="${r(barW)}" height="${r(bottom - y)}" style="${FILL}" stroke="currentColor" stroke-width="1.5"/>`
    }
    body += txt(cx, bottom + 20, cat, catStyle)
  })
  body += ln(left, top, left, bottom) + ln(left, bottom, right, bottom)
  return svgDoc(W, H, ariaLabel ?? desc, body)
}

// ---------------------------------------------------------------------------
// Tally chart
// ---------------------------------------------------------------------------

/** Tally marks in groups of five (four strokes and a slash), starting at x, in a row whose top is y. */
export function tallyMarks(count: number, x: number, y: number): string {
  check(Number.isInteger(count) && count >= 0 && count <= 25, 'tallyMarks: count must be 0..25')
  let out = ''
  for (let g = 0; g * 5 < count; g++) {
    const gx = x + g * 36
    const inGroup = Math.min(5, count - g * 5)
    for (let k = 0; k < Math.min(4, inGroup); k++) out += ln(gx + k * 7, y + 6, gx + k * 7, y + 24, 2)
    if (inGroup === 5) out += ln(gx - 4, y + 21, gx + 25, y + 9, 2)
  }
  return out
}

export interface TallyChartOptions {
  title?: string
  /** Column headers, e.g. ["Snack", "Tally"]. */
  header: [string, string]
  categories: string[]
  counts: number[]
  ariaLabel?: string
}

export function tallyChart({ title, header, categories, counts, ariaLabel }: TallyChartOptions): string {
  checkData('tallyChart', categories, counts, 25)
  const x0 = 10
  const c1 = 120
  const c2 = W - 2 * x0 - c1
  const rowH = 32
  const top = title ? 34 : 6
  let body = title ? txt(W / 2, 22, title, { size: 15, weight: 'bold' }) : ''
  const rows: [string, number | null][] = [[header[0], null], ...categories.map((c, i): [string, number] => [c, counts[i]])]
  rows.forEach(([label, n], i) => {
    const y = top + i * rowH
    const style = i === 0 ? FILL : 'fill:none'
    body += `<rect x="${x0}" y="${y}" width="${c1}" height="${rowH}" style="${style}" stroke="currentColor" stroke-width="1.5"/>`
    body += `<rect x="${x0 + c1}" y="${y}" width="${c2}" height="${rowH}" style="${style}" stroke="currentColor" stroke-width="1.5"/>`
    body += txt(x0 + c1 / 2, y + 21, label, { size: 13, weight: 'bold' })
    if (n === null) body += txt(x0 + c1 + c2 / 2, y + 21, header[1], { size: 13, weight: 'bold' })
    else body += tallyMarks(n, x0 + c1 + 16, y + 1)
  })
  const H = top + rows.length * rowH + 6
  return svgDoc(W, H, ariaLabel ?? `Tally chart${title ? ` titled ${title}` : ''} with rows for ${categories.join(', ')}`, body)
}

// ---------------------------------------------------------------------------
// "Which graph matches?" choice panels
// ---------------------------------------------------------------------------

export interface GraphChoicesOptions {
  kind: 'bar' | 'picto'
  categories: string[]
  /** One list of amounts per panel, in display order (A, B, C, D). */
  options: number[][]
  /** Bar panels: gridline step (default 1). One shared scale for every panel. */
  step?: 1 | 2 | 5
  /** Picture panels: the icon, what one picture stands for, and the unit for the shared key. */
  icon?: PictoIcon
  perPicture?: 1 | 2
  unit?: UnitWords
  ariaLabel?: string
}

/** Small graphs stacked top to bottom, each in a box with a big letter on the left. */
export function graphChoices({ kind, categories, options, step = 1, icon = 'smile', perPicture = 1, unit = ['thing', 'things'], ariaLabel }: GraphChoicesOptions): string {
  check(options.length >= 2 && options.length <= 4, 'graphChoices: 2..4 options')
  const name = 'graphChoices'
  if (kind === 'picto') options.forEach((o) => checkPicto(name, categories, o, perPicture))
  else options.forEach((o) => checkData(name, categories, o, 100))
  const scale = kind === 'bar' ? barScale(name, options.flat(), step, undefined) : undefined
  const maxPics = Math.max(...options.flat()) / perPicture
  const boxX = 34
  const boxW = W - boxX - 4
  let y = 4
  let body = ''
  let iconSize = 16
  options.forEach((o, i) => {
    let panel: { body: string; height: number }
    if (kind === 'bar') {
      panel = hBarPanel({ categories, values: o, scale: scale!, x0: boxX + 2, width: boxW - 2, top: y + 6, rowH: 24, barH: 16, labelW: 76, labelSize: 12 })
    } else {
      const pp = pictoPanel({ categories, counts: o, per: perPicture, icon, x0: boxX + 6, width: boxW - 12, top: y + 6, rowH: 26, labelW: 76, maxPics })
      iconSize = pp.iconSize
      panel = { body: pp.body, height: pp.height + 6 }
    }
    const boxH = panel.height + 8
    body += `<rect x="${boxX}" y="${r(y)}" width="${boxW}" height="${r(boxH)}" rx="8" fill="none" stroke="currentColor" stroke-opacity="0.45" stroke-width="1.5"/>`
    body += txt(16, y + boxH / 2 + 7, LETTERS[i], { size: 20, weight: 'bold' })
    body += panel.body
    y += boxH + 8
  })
  if (kind === 'picto') {
    const ks = Math.min(iconSize, 20)
    body += pictoKey(icon, perPicture, unit, boxX, y + 2, ks)
    y += ks + 10
  }
  const what = kind === 'bar' ? 'bar graphs' : 'pictographs'
  return svgDoc(W, y, ariaLabel ?? `${options.length} ${what} labeled ${LETTERS.slice(0, options.length).join(', ')}`, body)
}

// ---------------------------------------------------------------------------
// Savings jars (2.11A)
// ---------------------------------------------------------------------------

export interface SavingsJarsOptions {
  /** Number of jars (weeks or days), 1..10. Five to a row. */
  jars: number
  /** Text on every jar, e.g. "$2" or "10¢". */
  amount: string
  /** Caption word under each jar: "Week" gives "Week 1", "Week 2", ... */
  caption: string
  ariaLabel?: string
}

export function savingsJars({ jars, amount, caption, ariaLabel }: SavingsJarsOptions): string {
  check(Number.isInteger(jars) && jars >= 1 && jars <= 10, 'savingsJars: 1..10 jars')
  check(amount.trim() !== '' && amount.length <= 5, 'savingsJars: amount must be 1..5 characters')
  check(caption.trim() !== '' && caption.length <= 6, 'savingsJars: caption must be 1..6 characters')
  const perRow = Math.min(jars, 5)
  const slot = W / 5
  const rowH = 92
  const rows = Math.ceil(jars / 5)
  let body = ''
  for (let i = 0; i < jars; i++) {
    const row = Math.floor(i / 5)
    const col = i % 5
    const cx = (W - perRow * slot) / 2 + slot * col + slot / 2
    const y = 6 + row * rowH
    body += `<rect x="${r(cx - 18)}" y="${y}" width="36" height="8" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/>`
    body += `<rect x="${r(cx - 24)}" y="${y + 8}" width="48" height="52" rx="10" style="${FILL}" stroke="currentColor" stroke-width="1.5"/>`
    body += txt(cx, y + 40, amount, { size: 15, weight: 'bold' })
    body += txt(cx, y + 78, `${caption} ${i + 1}`, { size: 12 })
  }
  return svgDoc(W, 6 + rows * rowH, ariaLabel ?? `${jars} jars, each with ${amount}`, body)
}
