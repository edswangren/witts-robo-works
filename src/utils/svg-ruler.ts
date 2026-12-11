/**
 * Length figures for TEKS 2.9A–2.9E: an object above a ruler (inches or centimeters), objects measured
 * with paper clips, cubes, or sticks laid end to end, and a number line with jumps (distances).
 * Same conventions as src/utils/svg.ts (role="img", aria-label, currentColor, --figure-fill, no <title>,
 * RangeError on bad input). Default aria-labels never state a length.
 */
import { FIG_FILL, arrowHead, figAssert, rd, svgLine, svgRoot, svgText } from './svg-geometry'

export type LengthObject = 'pencil' | 'crayon' | 'bolt' | 'wire' | 'straw' | 'stick'

export const OBJECT_NAMES: Record<LengthObject, string> = {
  pencil: 'pencil',
  crayon: 'crayon',
  bolt: 'bolt',
  wire: 'wire',
  straw: 'straw',
  stick: 'craft stick',
}

const fill = (opacity = 0.8) => `style="${FIG_FILL};fill-opacity:${opacity}"`
const stroke = 'stroke="currentColor" stroke-width="2" stroke-linejoin="round"'

/** An object drawn from x0 to x1 (exact ends), vertically centered on cy. */
export function objectShape(kind: LengthObject, x0: number, x1: number, cy: number): string {
  const len = x1 - x0
  figAssert(len >= 12, `objectShape: object too short (${rd(len)}px)`)
  switch (kind) {
    case 'pencil': {
      const h = 22
      const top = cy - h / 2
      const eraser = Math.min(12, len * 0.15)
      const tip = Math.min(22, len * 0.25)
      let s = `<rect x="${rd(x0)}" y="${rd(top)}" width="${rd(eraser)}" height="${h}" rx="3" style="${FIG_FILL};fill-opacity:0.35" ${stroke}/>`
      s += `<path d="M${rd(x0 + eraser)} ${rd(top)} L${rd(x1 - tip)} ${rd(top)} L${rd(x1)} ${rd(cy)} L${rd(x1 - tip)} ${rd(top + h)} L${rd(x0 + eraser)} ${rd(top + h)} Z" ${fill()} ${stroke}/>`
      s += svgLine(x0 + eraser, cy, x1 - tip, cy, { width: 1, opacity: 0.5 })
      // sharpened wood and the graphite point
      s += `<path d="M${rd(x1 - tip)} ${rd(top)} L${rd(x1)} ${rd(cy)} L${rd(x1 - tip)} ${rd(top + h)} Z" fill="none" ${stroke}/>`
      s += `<path d="M${rd(x1 - tip * 0.35)} ${rd(cy - h * 0.18)} L${rd(x1)} ${rd(cy)} L${rd(x1 - tip * 0.35)} ${rd(cy + h * 0.18)} Z" fill="currentColor"/>`
      return s
    }
    case 'crayon': {
      const h = 22
      const top = cy - h / 2
      const tip = Math.min(14, len * 0.2)
      let s = `<path d="M${rd(x0)} ${rd(top + 3)} Q${rd(x0)} ${rd(top)} ${rd(x0 + 3)} ${rd(top)} L${rd(x1 - tip)} ${rd(top)} L${rd(x1 - tip * 0.25)} ${rd(cy - 4)} L${rd(x1)} ${rd(cy - 3)} L${rd(x1)} ${rd(cy + 3)} L${rd(x1 - tip * 0.25)} ${rd(cy + 4)} L${rd(x1 - tip)} ${rd(top + h)} L${rd(x0 + 3)} ${rd(top + h)} Q${rd(x0)} ${rd(top + h)} ${rd(x0)} ${rd(top + h - 3)} Z" ${fill()} ${stroke}/>`
      // paper wrapper bands
      const a = x0 + (len - tip) * 0.2
      const b = x0 + (len - tip) * 0.8
      s += svgLine(a, top, a, top + h, { width: 1.5 }) + svgLine(b, top, b, top + h, { width: 1.5 })
      return s
    }
    case 'bolt': {
      const head = Math.min(16, len * 0.22)
      let s = `<rect x="${rd(x0)}" y="${rd(cy - 15)}" width="${rd(head)}" height="30" rx="2" ${fill(0.9)} ${stroke}/>`
      s += svgLine(x0, cy - 5, x0 + head, cy - 5, { width: 1 }) + svgLine(x0, cy + 5, x0 + head, cy + 5, { width: 1 })
      s += `<rect x="${rd(x0 + head)}" y="${rd(cy - 7)}" width="${rd(len - head)}" height="14" ${fill(0.5)} ${stroke}/>`
      for (let x = x0 + head + 5; x < x1 - 4; x += 6) s += svgLine(x, cy - 7, x + 3, cy + 7, { width: 1.2 })
      return s
    }
    case 'wire': {
      const plug = Math.min(14, len * 0.18)
      let s = `<rect x="${rd(x0)}" y="${rd(cy - 8)}" width="${rd(plug)}" height="16" rx="3" ${fill(0.9)} ${stroke}/>`
      s += `<rect x="${rd(x1 - plug)}" y="${rd(cy - 8)}" width="${rd(plug)}" height="16" rx="3" ${fill(0.9)} ${stroke}/>`
      s += `<line x1="${rd(x0 + plug)}" y1="${rd(cy)}" x2="${rd(x1 - plug)}" y2="${rd(cy)}" stroke="currentColor" stroke-width="5"/>`
      return s
    }
    case 'straw': {
      const h = 14
      let s = `<rect x="${rd(x0)}" y="${rd(cy - h / 2)}" width="${rd(len)}" height="${h}" rx="3" ${fill(0.35)} ${stroke}/>`
      for (let x = x0 + 8; x < x1 - 6; x += 12) s += svgLine(x, cy + h / 2, x + 6, cy - h / 2, { width: 1.5, opacity: 0.7 })
      return s
    }
    case 'stick': {
      const h = 18
      return `<rect x="${rd(x0)}" y="${rd(cy - h / 2)}" width="${rd(len)}" height="${h}" rx="${h / 2}" ${fill(0.6)} ${stroke}/>`
    }
  }
}

// ---------------------------------------------------------------------------
// Ruler with an object above it
// ---------------------------------------------------------------------------

export interface RulerFigureOptions {
  unit: 'in' | 'cm'
  /** Whole units on the ruler, 4..15 (inches up to 12). */
  length: number
  /** Object's left end, in units (a whole number). */
  start: number
  /** Object's right end, in units. May fall between marks (for "to the nearest unit"). */
  end: number
  object: LengthObject
  ariaLabel?: string
}

/** Only whole-unit marks, so "the nearest marked unit" is never ambiguous. 360 x 180. */
export function rulerFigure({ unit, length, start, end, object, ariaLabel }: RulerFigureOptions): string {
  figAssert(Number.isInteger(length) && length >= 4 && length <= (unit === 'in' ? 12 : 15), `rulerFigure: length must be 4..${unit === 'in' ? 12 : 15} (got ${length})`)
  figAssert(Number.isInteger(start) && start >= 0, `rulerFigure: start must be a whole number >= 0 (got ${start})`)
  figAssert(Number.isFinite(end) && end > start && end <= length, `rulerFigure: need start < end <= length (got ${start}, ${end})`)
  const W = 360
  const left = 26
  const right = W - 26
  const unitPx = (right - left) / length
  const X = (v: number) => left + v * unitPx
  const rulerTop = 92
  const rulerH = 52
  let body = `<rect x="${left - 14}" y="${rulerTop}" width="${right - left + 28}" height="${rulerH}" rx="5" ${fill(0.3)} stroke="currentColor" stroke-width="2"/>`
  for (let v = 0; v <= length; v++) {
    body += svgLine(X(v), rulerTop, X(v), rulerTop + 20, { width: 2 })
    body += svgText(X(v), rulerTop + 33, String(v), { size: 13, weight: 'bold' })
  }
  body += svgText(W / 2, rulerTop + rulerH + 16, unit === 'in' ? 'inches' : 'centimeters', { size: 13 })
  const cy = 48
  body += objectShape(object, X(start), X(end), cy)
  body += svgLine(X(start), cy + 15, X(start), rulerTop - 2, { width: 1.3, dash: '3 3' })
  body += svgLine(X(end), cy + 4, X(end), rulerTop - 2, { width: 1.3, dash: '3 3' })
  const ruler = unit === 'in' ? 'an inch ruler' : 'a centimeter ruler'
  return svgRoot(W, 180, ariaLabel ?? `A ${OBJECT_NAMES[object]} above ${ruler}`, body)
}

// ---------------------------------------------------------------------------
// Units laid end to end
// ---------------------------------------------------------------------------

export type UnitKind = 'clip' | 'cube' | 'stick'

export const UNIT_NAMES: Record<UnitKind, { one: string; many: string }> = {
  clip: { one: 'paper clip', many: 'paper clips' },
  cube: { one: 'cube', many: 'cubes' },
  stick: { one: 'craft stick', many: 'craft sticks' },
}

/** How units are placed: the right way (end to end), or a common mistake. */
export type UnitLayout = 'end-to-end' | 'gaps' | 'overlap' | 'offset'

export interface ObjectRow {
  type: 'object'
  object: LengthObject
  /** Length in px. */
  length: number
  /** Short label at the left, e.g. "A". */
  label?: string
}

export interface UnitsRow {
  type: 'units'
  unit: UnitKind
  count: number
  /** Width of one unit in px. */
  unitPx: number
  layout?: UnitLayout
  label?: string
}

export type EndToEndRow = ObjectRow | UnitsRow

function unitShape(kind: UnitKind, x: number, cy: number, w: number): string {
  switch (kind) {
    case 'clip': {
      const h = 14
      let s = `<rect x="${rd(x + 1)}" y="${rd(cy - h / 2)}" width="${rd(w - 2)}" height="${h}" rx="${h / 2}" fill="none" stroke="currentColor" stroke-width="2"/>`
      s += `<path d="M${rd(x + w - 5)} ${rd(cy + 3)} L${rd(x + 6)} ${rd(cy + 3)} A3 3 0 0 1 ${rd(x + 6)} ${rd(cy - 3)} L${rd(x + w * 0.7)} ${rd(cy - 3)}" fill="none" stroke="currentColor" stroke-width="1.5"/>`
      return s
    }
    case 'cube': {
      const h = Math.min(w, 26)
      return `<rect x="${rd(x)}" y="${rd(cy - h / 2)}" width="${rd(w)}" height="${rd(h)}" ${fill(0.7)} stroke="currentColor" stroke-width="2"/>`
    }
    case 'stick': {
      const h = 12
      return `<rect x="${rd(x + 0.5)}" y="${rd(cy - h / 2)}" width="${rd(w - 1)}" height="${h}" rx="${h / 2}" ${fill(0.45)} stroke="currentColor" stroke-width="2"/>`
    }
  }
}

const ROW_H: Record<EndToEndRow['type'], number> = { object: 40, units: 32 }

export interface EndToEndOptions {
  rows: EndToEndRow[]
  /** Extra space after these row indexes (to separate groups). */
  breaksAfter?: number[]
  ariaLabel?: string
}

/**
 * Rows stacked top to bottom, all starting at the same left edge: objects and rows of units.
 * Units placed 'end-to-end' touch with no gaps; the other layouts show the usual measuring mistakes.
 */
export function endToEnd({ rows, breaksAfter = [], ariaLabel }: EndToEndOptions): string {
  figAssert(rows.length >= 2 && rows.length <= 8, 'endToEnd: need 2..8 rows')
  const labeled = rows.some((r) => r.label)
  const x0 = labeled ? 44 : 20
  const maxX = 344
  let y = 8
  let body = ''
  rows.forEach((row, i) => {
    const h = ROW_H[row.type]
    const cy = y + h / 2
    if (row.label) body += svgText(18, cy, row.label, { size: 16, weight: 'bold' })
    if (row.type === 'object') {
      figAssert(row.length >= 12 && x0 + row.length <= maxX, `endToEnd: object length ${row.length} doesn't fit`)
      body += objectShape(row.object, x0, x0 + row.length, cy)
    } else {
      const { unit, count, unitPx, layout = 'end-to-end' } = row
      figAssert(Number.isInteger(count) && count >= 1 && count <= 20, `endToEnd: count must be 1..20 (got ${count})`)
      figAssert(unitPx >= 12, `endToEnd: unitPx must be >= 12 (got ${unitPx})`)
      const step = layout === 'gaps' ? unitPx * 1.4 : layout === 'overlap' ? unitPx * 0.65 : unitPx
      const start = layout === 'offset' ? x0 + unitPx * 0.6 : x0
      const end = start + step * (count - 1) + unitPx
      figAssert(end <= maxX + 0.01, `endToEnd: units run past the edge (${rd(end)}px)`)
      // overlapping units are staggered up and down so the overlap shows
      for (let k = 0; k < count; k++) body += unitShape(unit, start + step * k, layout === 'overlap' ? cy + (k % 2 ? 4 : -4) : cy, unitPx)
    }
    y += h + (breaksAfter.includes(i) ? 14 : 4)
  })
  // left edge guide
  body = svgLine(x0, 4, x0, y - 2, { width: 1.2, dash: '3 3', opacity: 0.6 }) + body
  return svgRoot(360, y + 4, ariaLabel ?? 'Objects measured with units laid in a row', body)
}

// ---------------------------------------------------------------------------
// Number line with jumps (distances)
// ---------------------------------------------------------------------------

export interface Jump {
  from: number
  to: number
  /** Text above the jump, e.g. "?" (never the length being asked for). */
  label?: string
}

export interface DistanceLineOptions {
  min: number
  max: number
  /** Distance between tick marks. Default 1. */
  step?: number
  /** Number every this many units (a multiple of step). Default every tick. */
  labelEvery?: number
  jumps?: Jump[]
  points?: { value: number; label: string }[]
  ariaLabel?: string
}

/** 360 wide. Jumps are arcs above the line with an arrow at the end. */
export function distanceLine({ min, max, step = 1, labelEvery = step, jumps = [], points = [], ariaLabel }: DistanceLineOptions): string {
  figAssert(Number.isInteger(min) && Number.isInteger(max) && min >= 0 && max > min, `distanceLine: need whole 0 <= min < max (got ${min}, ${max})`)
  figAssert(Number.isInteger(step) && step > 0 && (max - min) % step === 0, 'distanceLine: step must divide max - min')
  const ticks = (max - min) / step
  figAssert(ticks <= 25, `distanceLine: at most 25 ticks (got ${ticks})`)
  figAssert(labelEvery % step === 0, 'distanceLine: labelEvery must be a multiple of step')
  const W = 360
  const left = 22
  const right = W - 22
  const X = (v: number) => left + ((v - min) / (max - min)) * (right - left)
  const hasArcs = jumps.length > 0
  const y = hasArcs ? 104 : 60
  const tickPx = (right - left) / ticks
  let body = svgLine(left - 12, y, right + 12, y, { width: 2 })
  body += `<path d="M${left - 16} ${y} l9 -5 v10 z M${right + 16} ${y} l-9 -5 v10 z" fill="currentColor"/>`
  for (let v = min; v <= max; v += step) {
    const labeled = (v - min) % labelEvery === 0
    body += svgLine(X(v), y - (labeled ? 9 : 6), X(v), y + (labeled ? 9 : 6), { width: labeled ? 2 : 1.4 })
    if (labeled) body += svgText(X(v), y + 24, String(v), { size: tickPx * (labelEvery / step) < 22 ? 12 : 13 })
  }
  for (const j of jumps) {
    figAssert(j.from >= min && j.to <= max && j.from !== j.to && j.to >= min && j.from <= max, `distanceLine: jump ${j.from}->${j.to} out of range`)
    const a = X(j.from)
    const b = X(j.to)
    const h = Math.min(70, 18 + Math.abs(b - a) * 0.35)
    const mid = (a + b) / 2
    body += `<path d="M${rd(a)} ${y - 3} Q${rd(mid)} ${rd(y - 3 - 2 * h)} ${rd(b)} ${y - 3}" fill="none" stroke="currentColor" stroke-width="2.2"/>`
    // arrow at the end, pointing along the curve's final direction
    body += arrowHead(b, y - 3, b - mid, 2 * h, 9)
    if (j.label) body += svgText(mid, y - 3 - h - 12, j.label, { size: 15, weight: 'bold' })
  }
  for (const p of points) {
    figAssert(p.value >= min && p.value <= max, `distanceLine: point ${p.value} out of range`)
    body += `<circle cx="${rd(X(p.value))}" cy="${y}" r="6" ${fill(1)} stroke="currentColor" stroke-width="2"/>`
    body += svgText(X(p.value), y - 18, p.label, { size: 14, weight: 'bold' })
  }
  return svgRoot(W, y + 40, ariaLabel ?? `A number line from ${min} to ${max}`, body)
}
