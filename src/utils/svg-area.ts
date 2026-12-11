/**
 * Area figures for TEKS 2.9F (area of a rectangle by counting square units): rectangles shaded on a
 * square grid, and a rectangle covered (or partly covered) by square tiles.
 * Same conventions as src/utils/svg.ts (role="img", aria-label, currentColor, --figure-fill, no <title>,
 * RangeError on bad input). Default aria-labels never state an area or a side length.
 */
import { FIG_FILL, figAssert, rd, svgRoot, svgText } from './svg-geometry'

export interface GridRect {
  /** Left column and top row of the rectangle on the grid (0-based). */
  col: number
  row: number
  cols: number
  rows: number
  /** Letter shown above the rectangle, e.g. "A". */
  label?: string
}

export interface AreaGridOptions {
  gridCols: number
  gridRows: number
  rects: GridRect[]
  ariaLabel?: string
}

const isWhole = (n: number) => Number.isInteger(n) && n >= 0

/** Rectangles shaded on a background grid of unit squares. At most 360 wide. */
export function areaGrid({ gridCols, gridRows, rects, ariaLabel }: AreaGridOptions): string {
  figAssert(Number.isInteger(gridCols) && gridCols >= 2 && gridCols <= 14, `areaGrid: gridCols must be 2..14 (got ${gridCols})`)
  figAssert(Number.isInteger(gridRows) && gridRows >= 2 && gridRows <= 10, `areaGrid: gridRows must be 2..10 (got ${gridRows})`)
  figAssert(rects.length >= 1 && rects.length <= 4, 'areaGrid: need 1..4 rectangles')
  for (const r of rects) {
    figAssert(isWhole(r.col) && isWhole(r.row) && r.cols >= 1 && r.rows >= 1 && Number.isInteger(r.cols) && Number.isInteger(r.rows), 'areaGrid: rectangle needs whole col, row, cols, rows')
    figAssert(r.col + r.cols <= gridCols && r.row + r.rows <= gridRows, `areaGrid: rectangle ${r.label ?? ''} runs off the grid`)
  }
  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i]
      const b = rects[j]
      const apart = a.col + a.cols <= b.col || b.col + b.cols <= a.col || a.row + a.rows <= b.row || b.row + b.rows <= a.row
      figAssert(apart, 'areaGrid: rectangles overlap')
    }
  }
  const labeled = rects.some((r) => r.label)
  const s = Math.min(34, Math.floor(336 / gridCols), Math.floor(260 / gridRows))
  const W = Math.min(360, gridCols * s + 24)
  const x0 = (W - gridCols * s) / 2
  const y0 = labeled ? 26 : 10
  const H = y0 + gridRows * s + 10
  let body = ''
  for (const r of rects) {
    body += `<rect x="${rd(x0 + r.col * s)}" y="${rd(y0 + r.row * s)}" width="${r.cols * s}" height="${r.rows * s}" style="${FIG_FILL};fill-opacity:0.8"/>`
  }
  for (let c = 0; c <= gridCols; c++) {
    body += `<line x1="${rd(x0 + c * s)}" y1="${y0}" x2="${rd(x0 + c * s)}" y2="${y0 + gridRows * s}" stroke="currentColor" stroke-opacity="0.45" stroke-width="1"/>`
  }
  for (let r = 0; r <= gridRows; r++) {
    body += `<line x1="${rd(x0)}" y1="${y0 + r * s}" x2="${rd(x0 + gridCols * s)}" y2="${y0 + r * s}" stroke="currentColor" stroke-opacity="0.45" stroke-width="1"/>`
  }
  for (const r of rects) {
    body += `<rect x="${rd(x0 + r.col * s)}" y="${rd(y0 + r.row * s)}" width="${r.cols * s}" height="${r.rows * s}" fill="none" stroke="currentColor" stroke-width="3"/>`
    if (r.label) {
      const lx = x0 + (r.col + r.cols / 2) * s
      const ly = r.row === 0 ? y0 - 12 : y0 + r.row * s - 12
      body += svgText(lx, ly, r.label, { size: 16, weight: 'bold' })
    }
  }
  const desc = rects.length === 1 ? 'A shaded rectangle on a grid of squares' : `${rects.length} shaded rectangles on a grid of squares${labeled ? `, labeled ${rects.map((r) => r.label).join(', ')}` : ''}`
  return svgRoot(W, H, ariaLabel ?? desc, body)
}

export interface TiledRectOptions {
  cols: number
  rows: number
  /** 'all' = every tile drawn; 'row-col' = only the top row and left column are tiled. */
  show: 'all' | 'row-col'
  ariaLabel?: string
}

/** A rectangle covered by square tiles (or only along two edges). At most 360 wide. */
export function tiledRect({ cols, rows, show, ariaLabel }: TiledRectOptions): string {
  figAssert(Number.isInteger(cols) && cols >= 1 && cols <= 10, `tiledRect: cols must be 1..10 (got ${cols})`)
  figAssert(Number.isInteger(rows) && rows >= 1 && rows <= 8, `tiledRect: rows must be 1..8 (got ${rows})`)
  const s = Math.min(42, Math.floor(320 / cols), Math.floor(250 / rows))
  const W = Math.min(360, cols * s + 40)
  const x0 = (W - cols * s) / 2
  const y0 = 12
  const H = y0 + rows * s + 12
  let body = ''
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (show === 'row-col' && r > 0 && c > 0) continue
      body += `<rect x="${rd(x0 + c * s + 2)}" y="${rd(y0 + r * s + 2)}" width="${s - 4}" height="${s - 4}" rx="3" style="${FIG_FILL};fill-opacity:0.8" stroke="currentColor" stroke-width="1.5"/>`
    }
  }
  body += `<rect x="${rd(x0)}" y="${y0}" width="${cols * s}" height="${rows * s}" fill="none" stroke="currentColor" stroke-width="3"/>`
  const desc = show === 'all' ? 'A rectangle covered with square tiles' : 'A rectangle with square tiles along the top row and the left side'
  return svgRoot(W, H, ariaLabel ?? desc, body)
}

