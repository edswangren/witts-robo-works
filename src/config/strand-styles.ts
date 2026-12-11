/**
 * Tailwind class names per strand "station", backed by the --strand-N tokens in src/index.css.
 * Stations are colored like LEDs on a circuit board: `plate` is the solid fill with its text color on top,
 * `text` is the LED color as text on white (amber is deepened so it still reads).
 * Class names must be literal strings so Tailwind can detect them; change colors in index.css, not here.
 */
export interface StrandStyle {
  /** Text color on white: the LED color itself (deepened for the amber station). */
  text: string
  /** Soft border in the station color. */
  border: string
  /** Thick bottom edge in the full LED color, for cards that belong to a station. */
  edge: string
  /** Solid fill for progress bars. */
  bar: string
  /** Solid plate fill plus the matching text color on top of it. */
  plate: string
  /** Faint tint for backgrounds. */
  tint: string
  /** currentColor = gear fill, for SVG art (e.g. the Gear component). */
  fill: string
}

const styles: Record<number, StrandStyle> = {
  1: { text: 'text-strand-1-ink', border: 'border-strand-1/40', edge: 'border-b-strand-1', bar: 'bg-strand-1', plate: 'bg-strand-1 text-strand-1-on', fill: 'text-strand-1', tint: 'bg-strand-1/10' },
  2: { text: 'text-strand-2-ink', border: 'border-strand-2/40', edge: 'border-b-strand-2', bar: 'bg-strand-2', plate: 'bg-strand-2 text-strand-2-on', fill: 'text-strand-2', tint: 'bg-strand-2/10' },
  3: { text: 'text-strand-3-ink', border: 'border-strand-3/40', edge: 'border-b-strand-3', bar: 'bg-strand-3', plate: 'bg-strand-3 text-strand-3-on', fill: 'text-strand-3', tint: 'bg-strand-3/10' },
  4: { text: 'text-strand-4-ink', border: 'border-strand-4/60', edge: 'border-b-strand-4', bar: 'bg-strand-4', plate: 'bg-strand-4 text-strand-4-on', fill: 'text-strand-4', tint: 'bg-strand-4/15' },
  5: { text: 'text-strand-5-ink', border: 'border-strand-5/40', edge: 'border-b-strand-5', bar: 'bg-strand-5', plate: 'bg-strand-5 text-strand-5-on', fill: 'text-strand-5', tint: 'bg-strand-5/10' },
}

export function getStrandStyle(strandId: number): StrandStyle {
  return styles[strandId] ?? styles[1]
}
