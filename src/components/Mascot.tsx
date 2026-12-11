import { brand } from '../config/brand'

interface Props {
  /** 'full' is the whole robot; 'head' crops to the box head for small spots like the header. */
  variant?: 'full' | 'head'
  /** 'lift' waves the claw (and blinks the antenna) once on mount; 'cheer' does a happy bob; 'still' never moves. */
  motion?: 'lift' | 'cheer' | 'still'
  className?: string
  /** Decorative by default (hidden from screen readers). Pass a label to make it meaningful. */
  title?: string
}

const LINE = 'var(--mascot-line)'
const BOX = 'var(--mascot-box)'
const BOX_SHADE = 'var(--mascot-box-shade)'
const BOX_LIGHT = 'var(--mascot-box-light)'
const TAPE = 'var(--mascot-tape)'
const CAP = 'var(--mascot-cap)'
const CAP_2 = 'var(--mascot-cap-2)'
const EYE = 'var(--mascot-eye)'
const METAL = 'var(--mascot-metal)'
const METAL_DARK = 'var(--mascot-metal-dark)'
const BULB = 'var(--mascot-bulb)'
const CHEEK = 'var(--mascot-cheek)'

/** One bottle-cap eye: a crimped cap rim, white eye, pupil looking up and right, and a glint. */
function CapEye({ cx, cy, cap }: { cx: number; cy: number; cap: string }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r="12.5" fill={cap} />
      <circle cx={cx} cy={cy} r="10.3" fill="none" strokeWidth="1.6" strokeDasharray="2.2 2.4" opacity="0.45" />
      <circle cx={cx} cy={cy} r="7.6" fill={EYE} strokeWidth="2" />
      <circle cx={cx + 1.4} cy={cy + 0.6} r="4" fill={LINE} stroke="none" />
      <circle cx={cx + 2.8} cy={cy - 0.9} r="1.4" fill={EYE} stroke="none" />
    </g>
  )
}

/** A metal bolt head. */
function Bolt({ cx, cy }: { cx: number; cy: number }) {
  return <circle cx={cx} cy={cy} r="2.6" fill={METAL} strokeWidth="1.6" />
}

/** The spring arm's coils: ellipses stepped along the arm, crosswise to it. */
const COILS = [0, 1, 2, 3, 4].map((i) => ({ x: 39.5 - i * 4.6, y: 103 + i * 5.4 }))

/**
 * Sprocket: Witt's original robot buddy, built from a cardboard box. Open box flaps, a strip of masking
 * tape, a bent-wire antenna with a bulb, mismatched bottle-cap eyes, a spring arm and a claw arm, and a
 * box body with a dial, buttons, and bolts.
 * Colors come from the --mascot-* tokens in index.css. public/favicon.svg is a hand-copied
 * head-only version with hardcoded colors; keep them in sync.
 */
export default function Mascot({ variant = 'full', motion = 'still', className = '', title }: Props) {
  const viewBox = variant === 'head' ? '27 -20 106 106' : '0 -20 160 190'
  const a11y = title
    ? { role: 'img' as const, 'aria-label': title }
    : { 'aria-hidden': true as const }

  return (
    <svg viewBox={viewBox} className={className} {...a11y} focusable="false">
      <title>{title ?? brand.mascot.alt}</title>
      <g
        className={motion === 'cheer' ? 'mascot-cheer' : undefined}
        stroke={LINE}
        strokeWidth="3"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {variant === 'full' && (
          <>
            {/* floor shadow */}
            <ellipse cx="80" cy="164" rx="42" ry="4.5" fill={LINE} stroke="none" opacity="0.16" />
            {/* tube legs + feet */}
            <rect x="56" y="138" width="14" height="18" fill={BOX_LIGHT} />
            <rect x="90" y="138" width="14" height="18" fill={BOX_LIGHT} />
            <rect x="49" y="153" width="26" height="10" rx="5" fill={METAL_DARK} />
            <rect x="85" y="153" width="26" height="10" rx="5" fill={METAL_DARK} />
            {/* spring arm, hanging down at his side */}
            {COILS.map((c, i) => (
              <g key={i} transform={`rotate(40 ${c.x} ${c.y})`}>
                <ellipse cx={c.x} cy={c.y} rx="8" ry="3.4" fill="none" strokeWidth="5.5" />
                <ellipse cx={c.x} cy={c.y} rx="8" ry="3.4" fill="none" stroke={METAL} strokeWidth="2.4" />
              </g>
            ))}
            <circle cx="17" cy="130" r="7.5" fill={METAL} />
            <Bolt cx={17} cy={130} />
            {/* box body */}
            <rect x="38" y="88" width="84" height="54" rx="4" fill={BOX} />
            <path d="M108 89.5 H118.5 Q120.5 89.5 120.5 92 V138 Q120.5 140.5 118 140.5 H108 Z" fill={BOX_SHADE} stroke="none" />
            <rect x="38" y="88" width="84" height="54" rx="4" fill="none" />
            {/* dial */}
            <circle cx="61" cy="113" r="13" fill="var(--mascot-dial)" />
            <circle cx="61" cy="113" r="8.5" fill={EYE} strokeWidth="2" />
            <path d="M61 113 L66 107" strokeWidth="2.6" />
            <circle cx="61" cy="113" r="1.8" fill={LINE} stroke="none" />
            {/* buttons + vent */}
            <circle cx="86" cy="104" r="5" fill="var(--mascot-button-1)" />
            <circle cx="100" cy="104" r="5" fill="var(--mascot-button-2)" />
            <path d="M82 120 H104 M82 127 H104 M82 134 H96" strokeWidth="2.6" />
            <Bolt cx={44} cy={94} />
            <Bolt cx={115} cy={94} />
            <Bolt cx={44} cy={136} />
            <Bolt cx={115} cy={136} />
            {/* neck */}
            <rect x="71" y="79" width="18" height="10" rx="2" fill={METAL_DARK} />
          </>
        )}
        {/* box flaps, open on top */}
        <path d="M47 31 L29 21 L49 13 L64 31 Z" fill={BOX_LIGHT} />
        <path d="M100 31 L113 13 L132 21 L113 31 Z" fill={BOX_LIGHT} />
        {/* antenna: a bent wire with a bulb */}
        <path d="M92 28 V17 L100 9 L96 1" fill="none" strokeWidth="6" />
        <path d="M92 28 V17 L100 9 L96 1" fill="none" stroke={METAL} strokeWidth="2.4" />
        {/* light rays around the bulb */}
        <g className={motion === 'lift' ? 'mascot-blink' : undefined} stroke={BULB} strokeWidth="2.6">
          <path d="M85 -7 H81 M107 -7 H111 M88 -14 L85.5 -16.5 M104 -14 L106.5 -16.5" />
        </g>
        <circle cx="96" cy="-4" r="6" fill={BULB} />
        <circle cx="94" cy="-6" r="1.6" fill={EYE} stroke="none" />
        {/* box head */}
        <rect x="44" y="30" width="72" height="51" rx="5" fill={BOX} />
        <path d="M103 31.5 H112.5 Q114.5 31.5 114.5 34 V76 Q114.5 79.5 111 79.5 H103 Z" fill={BOX_SHADE} stroke="none" />
        <rect x="44" y="30" width="72" height="51" rx="5" fill="none" />
        <rect x="86" y="26" width="12" height="5" rx="1.5" fill={METAL_DARK} strokeWidth="2" />
        {/* masking tape across the forehead, torn ends */}
        <path
          d="M50 28.5 L77 25.5 L75.8 28.2 L78 30.6 L76.2 33 L78.4 35.4 L51.6 38.4 L52.6 35.8 L50.4 33.4 L52.2 31 Z"
          fill={TAPE}
          strokeWidth="2"
        />
        {/* bottle-cap eyes: found parts, so they don't match */}
        <CapEye cx={65} cy={55} cap={CAP} />
        <CapEye cx={95} cy={55} cap={CAP_2} />
        {/* smile + cheeks */}
        <path d="M72 69.5 Q80 76.5 88 69.5" fill="none" strokeWidth="3" />
        <circle cx="54" cy="70" r="3.8" fill={CHEEK} stroke="none" opacity="0.85" />
        <circle cx="106" cy="70" r="3.8" fill={CHEEK} stroke="none" opacity="0.85" />
        {/* claw arm, raised in a wave */}
        {variant === 'full' && (
          <g className={motion === 'lift' ? 'mascot-lift' : undefined}>
            <path d="M118 100 L138 90 L143 68" fill="none" strokeWidth="11" />
            <path d="M118 100 L138 90 L143 68" fill="none" stroke={METAL} strokeWidth="5.5" />
            <path d="M138 67 Q127 58 133 45" fill="none" strokeWidth="8.5" />
            <path d="M138 67 Q127 58 133 45" fill="none" stroke={METAL} strokeWidth="3.5" />
            <path d="M148 67 Q158 58 151 45" fill="none" strokeWidth="8.5" />
            <path d="M148 67 Q158 58 151 45" fill="none" stroke={METAL} strokeWidth="3.5" />
            <rect x="135" y="64" width="16" height="9" rx="3" fill={METAL_DARK} />
            <Bolt cx={138} cy={90} />
            <circle cx="119" cy="100" r="5" fill={METAL_DARK} />
          </g>
        )}
      </g>
    </svg>
  )
}
