import { getStrandStyle } from '../config/strand-styles'

interface Props {
  strandId: number
  className?: string
}

/** Outline of an 8-tooth gear centered at (32, 32), as an SVG path. */
function gearPath(teeth = 8, outer = 30, inner = 23.5): string {
  const step = (Math.PI * 2) / teeth
  const pts: string[] = []
  for (let i = 0; i < teeth; i++) {
    const a = i * step - Math.PI / 2
    // Each tooth: rise from the root circle to a flat top, then back down.
    for (const [da, r] of [[-0.3, inner], [-0.17, outer], [0.17, outer], [0.3, inner]] as const) {
      const t = a + da * step * 1.6
      pts.push(`${(32 + r * Math.cos(t)).toFixed(2)} ${(32 + r * Math.sin(t)).toFixed(2)}`)
    }
  }
  return `M${pts.join('L')}Z`
}

const GEAR = gearPath()

/** A workbench gear in the strand's wire color. Decorative. */
export default function Gear({ strandId, className = '' }: Props) {
  const style = getStrandStyle(strandId)
  return (
    <svg viewBox="0 0 64 64" className={`${style.fill} shrink-0 ${className}`} aria-hidden="true" focusable="false">
      <path d={GEAR} fill="currentColor" stroke="var(--ink)" strokeOpacity="0.25" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="32" cy="32" r="15" fill="none" stroke="var(--surface-card)" strokeOpacity="0.35" strokeWidth="2" />
      <circle cx="32" cy="32" r="8" fill="var(--surface-muted)" stroke="var(--ink)" strokeOpacity="0.3" strokeWidth="2" />
      <circle cx="32" cy="32" r="3.5" fill="var(--surface)" stroke="var(--ink)" strokeOpacity="0.3" strokeWidth="1.5" />
    </svg>
  )
}
