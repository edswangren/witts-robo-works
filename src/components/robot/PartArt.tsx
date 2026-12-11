import type { ReactNode } from 'react'
import type { ArtId } from '../../data/robot-parts'

/**
 * Robot part drawings, in Sprocket's style: cardboard, bent wire, bottle caps, bolts, and springs, plus
 * a pile of made-up gadgets. Each one is drawn centered on (0, 0) in canvas units, inside the w × h box
 * from ART in src/data/robot-parts.ts. Arms reach right from a shoulder at their left edge; the build area
 * mirrors them for the left side. Colors are tokens (--mascot-*, --part-*, --strand-*), never hex.
 * The wrapper <g> sets the ink outline; shapes that shouldn't be outlined say stroke="none".
 */

const LINE = 'var(--mascot-line)'
const BOX = 'var(--mascot-box)'
const BOX_SHADE = 'var(--mascot-box-shade)'
const BOX_LIGHT = 'var(--mascot-box-light)'
const TAPE = 'var(--mascot-tape)'
const RED = 'var(--mascot-cap)'
const BLUE = 'var(--mascot-cap-2)'
const GREEN = 'var(--mascot-button-2)'
const WHITE = 'var(--mascot-eye)'
const METAL = 'var(--mascot-metal)'
const METAL_DARK = 'var(--mascot-metal-dark)'
const BULB = 'var(--mascot-bulb)'
const GOLD = 'var(--part-gold)'
const GOLD_SHADE = 'var(--part-gold-shade)'
const ORANGE = 'var(--brand-primary)'
const HAZARD = 'var(--brand-accent)'
const LEDS = ['var(--strand-2)', 'var(--strand-4)', 'var(--strand-5)', 'var(--strand-1)', 'var(--strand-3)']
const c = (name: string) => `var(--part-${name})`

/** A metal bolt head. */
function Bolt({ x, y, r = 2.6 }: { x: number; y: number; r?: number }) {
  return <circle cx={x} cy={y} r={r} fill={METAL} strokeWidth="1.6" />
}

/** A round tube: a thick ink stroke with a colored stroke inside it. */
function Tube({ d, w = 12, fill = METAL }: { d: string; w?: number; fill?: string }) {
  return (
    <>
      <path d={d} fill="none" strokeWidth={w} />
      <path d={d} fill="none" stroke={fill} strokeWidth={w - 5.5} />
    </>
  )
}

/** Shoulder joint plus a metal upper arm from the left edge to `to`. */
function UpperArm({ from, to, w = 12, fill = METAL }: { from: number; to: number; w?: number; fill?: string }) {
  return (
    <>
      <Tube d={`M${from + 6} 0 H${to}`} w={w} fill={fill} />
      <circle cx={from + 6} cy={0} r={7.5} fill={METAL_DARK} />
      <Bolt x={from + 6} y={0} />
    </>
  )
}

/** Spring coils along y = 0 from x0 to x1. */
function Coils({ x0, x1, ry = 9, step = 6 }: { x0: number; x1: number; ry?: number; step?: number }) {
  const xs: number[] = []
  for (let x = x0; x <= x1; x += step) xs.push(x)
  return (
    <>
      {xs.map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={0} rx={3.2} ry={ry} fill="none" strokeWidth="5.5" />
          <ellipse cx={x} cy={0} rx={3.2} ry={ry} fill="none" stroke={METAL} strokeWidth="2.4" />
        </g>
      ))}
    </>
  )
}

/** Points of a toothed ring (gears, saw blades, stars). */
function ring(n: number, rOut: number, rIn: number, cx = 0, cy = 0, twist = 0): string {
  const pts: string[] = []
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 === 0 ? rOut : rIn
    const a = (Math.PI * i) / n - Math.PI / 2 + twist
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`)
  }
  return pts.join(' ')
}

/** A gear: square-ish teeth from four points per tooth. */
function gearPath(n: number, rOut: number, rIn: number): string {
  const pts: string[] = []
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n
    const t = Math.PI / n / 2
    for (const [r, da] of [[rIn, -t * 1.4], [rOut, -t * 0.7], [rOut, t * 0.7], [rIn, t * 1.4]] as const) {
      pts.push(`${(r * Math.cos(a + da)).toFixed(1)},${(r * Math.sin(a + da)).toFixed(1)}`)
    }
  }
  return `M${pts.join(' L')}Z`
}

/** A little four-point sparkle. */
function Sparkle({ x, y, r = 6, fill = WHITE }: { x: number; y: number; r?: number; fill?: string }) {
  const k = r * 0.28
  return <path d={`M${x} ${y - r} L${x + k} ${y - k} L${x + r} ${y} L${x + k} ${y + k} L${x} ${y + r} L${x - k} ${y + k} L${x - r} ${y} L${x - k} ${y - k}Z`} fill={fill} strokeWidth="1.5" />
}

/** A flame pointing down from (x, y). */
function Flame({ x, y, w = 14, h = 24 }: { x: number; y: number; w?: number; h?: number }) {
  return (
    <g className="part-flicker">
      <path d={`M${x - w / 2} ${y} Q${x - w / 2} ${y + h * 0.6} ${x} ${y + h} Q${x + w / 2} ${y + h * 0.6} ${x + w / 2} ${y}Z`} fill={c('lava')} strokeWidth="2" />
      <path d={`M${x - w / 4} ${y} Q${x - w / 4} ${y + h * 0.4} ${x} ${y + h * 0.65} Q${x + w / 4} ${y + h * 0.4} ${x + w / 4} ${y}Z`} fill={c('lava-hot')} stroke="none" />
    </g>
  )
}

/** Cardboard box head; `gold` paints it gold for the Golden Head. */
function BoxHead({ gold }: { gold?: boolean }) {
  const fill = gold ? GOLD : BOX
  const shade = gold ? GOLD_SHADE : BOX_SHADE
  const flap = gold ? c('lava-hot') : BOX_LIGHT
  return (
    <>
      <path d="M-34 -32 L-50 -42 L-30 -42 L-18 -32Z" fill={flap} />
      <path d="M18 -32 L30 -42 L50 -42 L34 -32Z" fill={flap} />
      <rect x="-46" y="-32" width="92" height="72" rx="6" fill={fill} />
      <path d="M32 -30.5 H40 Q44.5 -30.5 44.5 -26 V34 Q44.5 38.5 40 38.5 H32Z" fill={shade} stroke="none" />
      <rect x="-46" y="-32" width="92" height="72" rx="6" fill="none" />
      {gold ? (
        <>
          <Sparkle x={-30} y={-16} r={7} />
          <Sparkle x={30} y={28} r={5} />
        </>
      ) : (
        <path d="M-40 -35 L-12 -38 L-13 -34.5 L-11 -31 L-39 -28 L-38 -31.5Z" fill={TAPE} strokeWidth="2" />
      )}
      <Bolt x={-38} y={32} />
      <Bolt x={38} y={32} />
    </>
  )
}

const ART: Record<ArtId, () => ReactNode> = {
  // ---- heads ----
  'head-box': () => <BoxHead />,
  'head-gold': () => <BoxHead gold />,
  'head-dome': () => (
    <>
      <circle cx="0" cy="-6" r="40" fill={c('glass')} />
      {/* goldfish */}
      <path d="M8 -26 Q20 -36 30 -26 Q20 -16 8 -26Z" fill={ORANGE} strokeWidth="2" />
      <path d="M8 -26 L1 -32 L2 -20Z" fill={ORANGE} strokeWidth="2" />
      <circle cx="24" cy="-27" r="1.6" fill={LINE} stroke="none" />
      <circle cx="34" cy="-36" r="2.4" fill={WHITE} strokeWidth="1.4" />
      <circle cx="30" cy="-41" r="1.6" fill={WHITE} strokeWidth="1.2" />
      {/* water line + shine */}
      <path d="M-36 -20 Q-18 -24 0 -20 Q18 -16 36 -20" fill="none" stroke="var(--part-ice-deep)" strokeWidth="2" opacity="0.6" />
      <path d="M-26 -30 Q-20 -40 -8 -42" fill="none" stroke={WHITE} strokeWidth="4" />
      <rect x="-42" y="28" width="84" height="16" rx="5" fill={METAL_DARK} />
      <Bolt x={-32} y={36} />
      <Bolt x={0} y={36} />
      <Bolt x={32} y={36} />
    </>
  ),
  'head-tv': () => (
    <>
      <path d="M-14 -30 L-30 -46 M14 -30 L30 -46" fill="none" strokeWidth="3" />
      <circle cx="-30" cy="-44" r="3.5" fill={RED} strokeWidth="2" />
      <circle cx="30" cy="-44" r="3.5" fill={RED} strokeWidth="2" />
      <rect x="-54" y="-32" width="108" height="76" rx="10" fill={BOX_SHADE} />
      <rect x="-46" y="-24" width="74" height="60" rx="12" fill={c('screen')} />
      <path d="M-40 -14 H22 M-42 -2 H24 M-42 10 H24 M-40 22 H22" stroke={c('screen-glow')} strokeWidth="1.6" opacity="0.35" />
      <path d="M-36 -16 Q-30 -20 -22 -20" fill="none" stroke={WHITE} strokeWidth="3" opacity="0.7" />
      <circle cx="42" cy="-12" r="5" fill={METAL} strokeWidth="2" />
      <circle cx="42" cy="4" r="5" fill={METAL} strokeWidth="2" />
      <path d="M37 18 H47 M37 24 H47 M37 30 H47" strokeWidth="2" />
    </>
  ),
  'head-dino': () => (
    <>
      {/* spikes down the back of the head */}
      <path d="M-40 -30 L-44 -44 L-30 -38 L-26 -50 L-14 -42 L-6 -52 L2 -42" fill={ORANGE} strokeWidth="2.5" />
      <path d="M-54 34 C-62 -10 -42 -44 -2 -44 C30 -44 54 -36 58 -14 C60 -2 56 6 48 8 L-8 12 C-14 26 -34 40 -54 34Z" fill={c('dino')} />
      <path d="M-8 12 L48 8 C54 16 50 26 34 28 L-20 32" fill={c('dino-shade')} />
      {/* teeth */}
      <path d="M2 11 L6 18 L10 11 M14 10.5 L18 17 L22 10.5 M26 10 L30 16.5 L34 10 M38 9.5 L42 15.5 L46 9" fill={WHITE} strokeWidth="2" />
      <circle cx="46" cy="-18" r="2.2" fill={LINE} stroke="none" />
      <circle cx="-34" cy="10" r="3" fill={c('dino-shade')} stroke="none" />
      <circle cx="-26" cy="20" r="2.4" fill={c('dino-shade')} stroke="none" />
      <circle cx="-40" cy="22" r="2" fill={c('dino-shade')} stroke="none" />
    </>
  ),
  'head-disco': () => {
    const lats = [-30, -15, 0, 15, 30]
    return (
      <>
        <path d="M0 -42 V-48" strokeWidth="3" />
        <circle cx="0" cy="-50" r="3" fill="none" strokeWidth="2.5" />
        <circle cx="0" cy="4" r="44" fill={METAL} />
        <rect x="-26" y="-22" width="12" height="11" fill={WHITE} stroke="none" opacity="0.9" />
        <rect x="14" y="20" width="12" height="11" fill="var(--strand-1)" stroke="none" opacity="0.7" />
        <rect x="-14" y="22" width="12" height="11" fill="var(--strand-3)" stroke="none" opacity="0.6" />
        <rect x="16" y="-26" width="11" height="10" fill="var(--strand-2)" stroke="none" opacity="0.6" />
        {lats.map((y) => {
          const hw = Math.sqrt(44 * 44 - y * y)
          return <path key={y} d={`M${-hw} ${y + 4} H${hw}`} strokeWidth="1.6" opacity="0.6" />
        })}
        <ellipse cx="0" cy="4" rx="15" ry="44" fill="none" strokeWidth="1.6" opacity="0.6" />
        <ellipse cx="0" cy="4" rx="31" ry="44" fill="none" strokeWidth="1.6" opacity="0.6" />
        <circle cx="0" cy="4" r="44" fill="none" />
        <Sparkle x={-34} y={-30} r={8} />
        <Sparkle x={38} y={36} r={6} fill={BULB} />
      </>
    )
  },

  // ---- bodies (neck on top, at y = -60) ----
  'body-box': () => (
    <>
      <rect x="-12" y="-60" width="24" height="18" rx="3" fill={METAL_DARK} />
      <rect x="-56" y="-46" width="112" height="104" rx="6" fill={BOX} />
      <path d="M42 -44.5 H50 Q54.5 -44.5 54.5 -40 V52 Q54.5 56.5 50 56.5 H42Z" fill={BOX_SHADE} stroke="none" />
      <rect x="-56" y="-46" width="112" height="104" rx="6" fill="none" />
      <circle cx="26" cy="-28" r="5" fill={RED} />
      <circle cx="40" cy="-28" r="5" fill={GREEN} />
      <path d="M-40 34 H-14 M-40 42 H-14 M-40 50 H-24" strokeWidth="2.6" />
      <Bolt x={-48} y={-38} />
      <Bolt x={48} y={-38} />
      <Bolt x={48} y={50} />
    </>
  ),
  'body-can': () => (
    <>
      <rect x="-12" y="-60" width="24" height="18" rx="3" fill={METAL_DARK} />
      <path d="M-50 -40 V50 A50 9 0 0 0 50 50 V-40" fill={METAL} />
      <ellipse cx="0" cy="-40" rx="50" ry="9" fill={METAL} />
      <ellipse cx="0" cy="-40" rx="42" ry="6" fill="none" strokeWidth="2" opacity="0.5" />
      <path d="M-50 -12 A50 9 0 0 0 50 -12 V24 A50 9 0 0 1 -50 24Z" fill={RED} />
      <path d="M-50 -3 A50 9 0 0 0 50 -3 M-50 15 A50 9 0 0 0 50 15" fill="none" stroke={WHITE} strokeWidth="3" />
      <path d="M32 -28 V-18 M32 36 V46" stroke={WHITE} strokeWidth="4" opacity="0.7" />
    </>
  ),
  'body-gumball': () => {
    const balls: [number, number, number][] = [
      [-24, 10, 0], [-8, 14, 1], [8, 12, 2], [24, 8, 3], [-30, -6, 4], [-14, -2, 2], [2, -4, 3], [18, -6, 0],
      [32, -10, 1], [-20, -18, 1], [-4, -18, 4], [12, -20, 2], [26, -24, 4], [-10, -32, 0], [6, -34, 3],
    ]
    return (
      <>
        <rect x="-12" y="-62" width="24" height="14" rx="3" fill={METAL_DARK} />
        <circle cx="0" cy="-10" r="44" fill={c('glass')} />
        {balls.map(([x, y, i], k) => (
          <circle key={k} cx={x} cy={y} r="7.5" fill={LEDS[i]} strokeWidth="2" />
        ))}
        <path d="M-28 -36 Q-20 -46 -8 -48" fill="none" stroke={WHITE} strokeWidth="4" />
        <path d="M-40 24 H40 L48 60 H-48Z" fill={RED} />
        <circle cx="0" cy="42" r="9" fill={METAL} />
        <path d="M-6 42 H6" strokeWidth="3" />
        <rect x="-26" y="34" width="10" height="16" rx="2" fill={LINE} stroke="none" />
      </>
    )
  },

  // ---- arms: shoulder at the left edge, reaching right ----
  'arm-spring': () => (
    <>
      <Coils x0={-38} x1={14} />
      <circle cx="-40" cy="0" r="7.5" fill={METAL_DARK} />
      <Bolt x={-40} y={0} />
      <ellipse cx="30" cy="2" rx="14" ry="13" fill={BOX_LIGHT} />
      <ellipse cx="25" cy="-12" rx="5" ry="7" fill={BOX_LIGHT} transform="rotate(-20 25 -12)" />
      <path d="M36 -6 V6 M30 -8 V8" strokeWidth="2" />
    </>
  ),
  'arm-claw': () => (
    <>
      <UpperArm from={-48} to={22} />
      <Bolt x={-12} y={0} />
      <Tube d="M26 -5 Q38 -26 48 -14" w={8.5} />
      <Tube d="M26 5 Q38 26 48 14" w={8.5} />
      <rect x="16" y="-9" width="14" height="18" rx="3" fill={METAL_DARK} />
    </>
  ),
  'arm-wrench': () => (
    <>
      <UpperArm from={-50} to={4} />
      <rect x="-2" y="-6" width="36" height="12" rx="4" fill={METAL} />
      <path d="M30 -8 L33 -16 Q42 -21 50 -14 L43 -6 L50 -2 V2 L43 6 L50 14 Q42 21 33 16 L30 8Z" fill={METAL} />
      <circle cx="10" cy="0" r="3" fill={METAL_DARK} strokeWidth="1.6" />
    </>
  ),
  'arm-laser': () => (
    <>
      <UpperArm from={-52} to={-8} />
      {/* rainbow beam */}
      {LEDS.map((col, i) => (
        <path key={i} d={`M38 ${-8 + i * 3.5} H52`} stroke={col} strokeWidth="3.4" />
      ))}
      <rect x="-14" y="-14" width="42" height="24" rx="8" fill="var(--strand-3)" />
      <rect x="26" y="-9" width="14" height="14" rx="3" fill={METAL} />
      <rect x="0" y="8" width="11" height="16" rx="3" fill={METAL_DARK} />
      <circle cx="6" cy="-2" r="5" fill={c('screen-glow')} strokeWidth="2" />
      <path d="M14 -8 H22" stroke={WHITE} strokeWidth="2.6" />
    </>
  ),
  'arm-boing': () => (
    <>
      <Coils x0={-42} x1={10} ry={8} step={6.5} />
      <circle cx="-44" cy="0" r="7" fill={METAL_DARK} />
      <rect x="10" y="-12" width="8" height="24" rx="2" fill={WHITE} />
      <path d="M18 -14 Q30 -24 42 -16 Q52 -8 48 6 Q44 22 26 20 Q18 18 18 10Z" fill={RED} />
      <path d="M20 -6 Q14 -22 26 -22 Q32 -20 30 -12" fill={RED} />
      <path d="M30 -8 Q38 -14 44 -8" fill="none" stroke={WHITE} strokeWidth="2.6" opacity="0.7" />
      <path d="M-10 -22 H2 M-14 22 H-2" strokeWidth="2.6" opacity="0.5" />
    </>
  ),
  'arm-saw': () => (
    <>
      <UpperArm from={-50} to={18} />
      <g className="part-spin">
        <polygon points={ring(14, 28, 22, 22, 0)} fill={METAL} strokeWidth="2.2" />
        <circle cx="22" cy="0" r="15" fill="none" strokeWidth="1.6" opacity="0.4" />
        <path d="M22 -15 V15 M7 0 H37" strokeWidth="1.6" opacity="0.4" />
      </g>
      <circle cx="22" cy="0" r="6" fill={METAL_DARK} />
    </>
  ),
  'arm-freeze': () => (
    <>
      <UpperArm from={-52} to={-14} />
      <ellipse cx="-4" cy="0" rx="16" ry="14" fill={c('ice-deep')} />
      <rect x="10" y="-9" width="6" height="18" rx="2" fill={c('ice')} />
      <rect x="18" y="-7" width="6" height="14" rx="2" fill={c('ice')} />
      <rect x="26" y="-5" width="6" height="10" rx="2" fill={c('ice')} />
      <circle cx="-8" cy="-4" r="4" fill={WHITE} stroke="none" opacity="0.8" />
      {/* snowflake */}
      <g stroke={c('ice-deep')} strokeWidth="2.6">
        <path d="M44 -12 V12 M33.6 -6 L54.4 6 M33.6 6 L54.4 -6" />
      </g>
      <path d="M-10 14 L-6 26 H2 L-2 12" fill={METAL_DARK} strokeWidth="2.5" />
    </>
  ),
  'arm-tickle': () => (
    <>
      <UpperArm from={-52} to={-12} />
      <rect x="-16" y="-10" width="34" height="20" rx="8" fill={c('pink')} />
      <rect x="16" y="-6" width="8" height="12" rx="2" fill={METAL} />
      <path d="M24 0 Q40 -20 52 -24 Q48 -4 24 0Z" fill={c('feather')} />
      <path d="M24 0 Q40 -12 50 -21" fill="none" strokeWidth="2" />
      <path d="M32 -4 L34 -10 M38 -7 L41 -13 M44 -11 L47 -16" strokeWidth="1.6" />
      <path d="M-4 10 L-2 22 H6 L4 10" fill={METAL_DARK} strokeWidth="2.5" />
      <circle cx="-4" cy="-2" r="3.5" fill={WHITE} stroke="none" />
    </>
  ),
  'arm-banana': () => (
    <>
      <UpperArm from={-50} to={-10} />
      <path d="M-14 6 Q14 26 44 -12 L47 -18 Q40 -12 34 -8 Q12 6 -12 -4Z" fill={c('banana')} />
      <path d="M-4 6 Q14 14 30 -2" fill="none" strokeWidth="2" opacity="0.5" />
      <circle cx="46" cy="-17" r="3" fill={c('banana-tip')} strokeWidth="1.6" />
      <circle cx="-13" cy="1" r="3" fill={c('banana-tip')} strokeWidth="1.6" />
      <path d="M4 12 L6 24 H14 L12 12" fill={METAL_DARK} strokeWidth="2.5" />
      <path d="M48 -2 H54 M46 6 H52" strokeWidth="2.4" opacity="0.6" />
    </>
  ),
  'arm-octo': () => (
    <>
      <path d="M-42 0 C-20 -12 -6 24 14 18 C32 12 34 -10 24 -16 C16 -21 10 -12 17 -7" fill="none" strokeWidth="17" />
      <path d="M-42 0 C-20 -12 -6 24 14 18 C32 12 34 -10 24 -16 C16 -21 10 -12 17 -7" fill="none" stroke={c('octo')} strokeWidth="11.5" />
      {[[-30, 3], [-18, 7], [-6, 13], [6, 19], [18, 17], [28, 6]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y + 3} r="2.6" fill={c('octo-light')} strokeWidth="1.4" />
      ))}
      <circle cx="-42" cy="0" r="7.5" fill={METAL_DARK} />
    </>
  ),
  'arm-zap': () => (
    <>
      <UpperArm from={-50} to={10} />
      <rect x="8" y="-8" width="20" height="16" rx="3" fill={METAL_DARK} />
      <path d="M12 -8 V8 M18 -8 V8 M24 -8 V8" stroke={c('lava')} strokeWidth="2" />
      <circle cx="36" cy="0" r="9" fill={BULB} />
      <path d="M40 -8 L46 -20 L42 -20 L48 -34" fill="none" stroke={BULB} strokeWidth="3.2" />
      <path d="M44 4 L50 10 L46 12 L50 24" fill="none" stroke={BULB} strokeWidth="3.2" />
      <path d="M30 -8 L26 -18 L30 -18 L24 -30" fill="none" stroke={BULB} strokeWidth="3.2" />
      <circle cx="33" cy="-3" r="2.5" fill={WHITE} stroke="none" />
    </>
  ),
  'arm-chomp': () => (
    <>
      <UpperArm from={-52} to={-4} fill={c('dino')} />
      <path d="M-6 -2 Q0 -28 28 -26 L50 -16 Q53 -8 46 -6 L4 -2Z" fill={c('dino')} />
      <path d="M-6 4 L44 8 Q50 14 42 20 Q16 26 -2 16Z" fill={c('dino-shade')} />
      <path d="M10 -3 L13 4 L16 -3 M22 -4 L25 3 L28 -4 M34 -5 L37 2 L40 -6" fill={WHITE} strokeWidth="1.8" />
      <path d="M14 8 L17 2 L20 8 M28 9 L31 3 L34 9" fill={WHITE} strokeWidth="1.8" />
      <circle cx="18" cy="-16" r="4.5" fill={WHITE} strokeWidth="2" />
      <circle cx="19" cy="-16" r="2.2" fill={LINE} stroke="none" />
      <path d="M2 -22 L-2 -30 L6 -26 L6 -34 L14 -26" fill={ORANGE} strokeWidth="2" />
    </>
  ),
  'arm-sword': () => (
    <>
      <UpperArm from={-56} to={-18} />
      <rect x="-12" y="-6" width="58" height="12" rx="6" fill={c('blade')} stroke={c('blade')} strokeWidth="10" opacity="0.35" />
      <rect x="-12" y="-6" width="64" height="12" rx="6" fill={c('blade')} />
      <path d="M-6 0 H46" stroke={WHITE} strokeWidth="3.5" />
      <rect x="-24" y="-6" width="14" height="12" rx="2" fill={METAL_DARK} />
      <rect x="-14" y="-16" width="7" height="32" rx="3" fill={GOLD} />
    </>
  ),
  'arm-bubble': () => (
    <>
      <UpperArm from={-52} to={-14} />
      <rect x="-18" y="-11" width="30" height="22" rx="8" fill={c('pink')} />
      <path d="M12 -7 L26 -14 V14 L12 7Z" fill={c('ice-deep')} />
      <path d="M-6 11 L-4 24 H4 L2 11" fill={METAL_DARK} strokeWidth="2.5" />
      {[[38, -16, 9], [46, 8, 6.5], [32, 18, 4.5], [50, -28, 4]].map(([x, y, r], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={r} fill={c('bubble')} strokeWidth="2" opacity="0.9" />
          <circle cx={x - r / 3} cy={y - r / 3} r={r / 4} fill={WHITE} stroke="none" />
        </g>
      ))}
    </>
  ),
  'arm-lava': () => (
    <>
      <Tube d="M-44 0 H10" w={15} fill={c('rock')} />
      <path d="M-34 -2 L-28 2 L-20 -2 M-6 -1 L0 2" stroke={c('lava')} strokeWidth="2" />
      <circle cx="-44" cy="0" r="7.5" fill={METAL_DARK} />
      <rect x="8" y="-20" width="38" height="38" rx="11" fill={c('rock')} />
      <path d="M16 -20 V-8 M26 -20 V-6 M36 -20 V-8" strokeWidth="2.4" />
      <path d="M14 0 L22 6 L30 -2 L40 8 M20 12 L28 10" fill="none" stroke={c('lava')} strokeWidth="3" />
      <path d="M18 18 Q20 26 22 18 M34 18 Q36 28 38 18" fill={c('lava')} strokeWidth="2" />
      <Flame x={27} y={-22} w={18} h={-12} />
    </>
  ),
  'arm-pizza': () => (
    <>
      <UpperArm from={-52} to={-14} />
      <rect x="-18" y="-12" width="36" height="24" rx="5" fill={ORANGE} />
      <path d="M-14 -12 L-8 12 M-4 -12 L2 12" stroke={HAZARD} strokeWidth="3" />
      <ellipse cx="18" cy="0" rx="4" ry="12" fill={LINE} />
      {/* flying slice */}
      <path d="M28 -22 L52 -4 L28 12Z" fill={c('cheese')} />
      <rect x="24" y="-24" width="8" height="38" rx="4" fill={c('crust')} />
      <circle cx="36" cy="-8" r="3.5" fill={RED} strokeWidth="1.5" />
      <circle cx="40" cy="2" r="3" fill={RED} strokeWidth="1.5" />
      <path d="M-4 12 L-2 24 H6 L4 12" fill={METAL_DARK} strokeWidth="2.5" />
    </>
  ),
  'arm-hammer': () => (
    <>
      <UpperArm from={-50} to={6} />
      <rect x="4" y="-5" width="28" height="10" rx="3" fill={c('wood')} />
      <rect x="26" y="-34" width="22" height="68" rx="6" fill={METAL_DARK} />
      <path d="M26 -20 H48 M26 -6 H48 M26 8 H48 M26 22 H48" stroke={HAZARD} strokeWidth="5" />
      <rect x="26" y="-34" width="22" height="68" rx="6" fill="none" />
      <Sparkle x={-14} y={-24} r={7} fill={HAZARD} />
    </>
  ),
  'arm-megaclaw': () => (
    <>
      <Tube d="M-50 0 H18" w={20} fill={ORANGE} />
      <path d="M-34 -5 L-28 5 M-20 -5 L-14 5 M-6 -5 L0 5 M8 -5 L14 5" stroke={LINE} strokeWidth="2.4" />
      <circle cx="-48" cy="0" r="10" fill={METAL_DARK} />
      <Bolt x={-48} y={0} r={3.2} />
      <rect x="14" y="-16" width="18" height="32" rx="4" fill={METAL_DARK} />
      <Tube d="M30 -12 Q50 -44 56 -14" w={11} />
      <Tube d="M30 12 Q50 44 56 14" w={11} />
      <Tube d="M32 0 Q48 -4 54 0" w={9} />
      <circle cx="22" cy="0" r="4" fill={HAZARD} strokeWidth="1.8" />
    </>
  ),

  // ---- legs and wheels ----
  'leg-tube': () => (
    <>
      <rect x="-9" y="-42" width="18" height="70" rx="3" fill={BOX_LIGHT} />
      <path d="M-9 -30 H9 M-9 -18 H9 M-9 -6 H9 M-9 6 H9 M-9 18 H9" strokeWidth="2" opacity="0.5" />
      <rect x="-20" y="24" width="40" height="16" rx="8" fill={METAL_DARK} />
    </>
  ),
  'leg-spring': () => (
    <>
      <rect x="-11" y="-44" width="22" height="12" rx="3" fill={METAL_DARK} />
      <g transform="rotate(90)">
        <Coils x0={-30} x1={24} ry={11} step={6} />
      </g>
      <rect x="-21" y="28" width="42" height="14" rx="7" fill={RED} />
    </>
  ),
  wheel: () => (
    <>
      <circle cx="0" cy="0" r="30" fill={c('tire')} />
      <circle cx="0" cy="0" r="25" fill="none" stroke={METAL_DARK} strokeWidth="3" strokeDasharray="4 5" />
      <circle cx="0" cy="0" r="15" fill={METAL} />
      {[0, 72, 144, 216, 288].map((a) => (
        <circle key={a} cx={9 * Math.cos((a * Math.PI) / 180)} cy={9 * Math.sin((a * Math.PI) / 180)} r="2" fill={METAL_DARK} stroke="none" />
      ))}
      <circle cx="0" cy="0" r="4.5" fill={GOLD} strokeWidth="2" />
    </>
  ),
  'leg-treads': () => (
    <>
      <rect x="-36" y="-32" width="72" height="12" rx="3" fill={METAL_DARK} />
      <rect x="-80" y="-24" width="160" height="54" rx="27" fill={c('tire')} />
      <rect x="-74" y="-18" width="148" height="42" rx="21" fill="none" stroke={METAL_DARK} strokeWidth="3" strokeDasharray="5 5" />
      {[-52, -18, 18, 52].map((x) => (
        <g key={x}>
          <circle cx={x} cy={3} r={13} fill={METAL} />
          <circle cx={x} cy={3} r={4} fill={HAZARD} strokeWidth="1.8" />
        </g>
      ))}
    </>
  ),

  // ---- face ----
  'eye-cap-red': () => <CapEye cap={RED} />,
  'eye-cap-blue': () => <CapEye cap={BLUE} />,
  'eye-goggle': () => (
    <>
      <circle cx="0" cy="0" r="20" fill={METAL_DARK} />
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <circle key={a} cx={16.5 * Math.cos((a * Math.PI) / 180)} cy={16.5 * Math.sin((a * Math.PI) / 180)} r="1.8" fill={METAL} stroke="none" />
      ))}
      <circle cx="0" cy="0" r="13" fill={c('glass')} />
      <circle cx="2" cy="1" r="6.5" fill={LINE} stroke="none" />
      <circle cx="4.5" cy="-2" r="2.4" fill={WHITE} stroke="none" />
    </>
  ),
  'mouth-smile': () => <path d="M-17 -5 Q0 13 17 -5" fill="none" strokeWidth="3.5" />,
  'mouth-teeth': () => (
    <>
      <rect x="-22" y="-10" width="44" height="20" rx="5" fill={WHITE} />
      <path d="M-22 0 H22 M-11 -10 V10 M0 -10 V10 M11 -10 V10" strokeWidth="2" />
    </>
  ),
  mustache: () => (
    <path
      d="M0 -3 C-5 -10 -16 -10 -22 -3 C-25 1 -28 2 -27 -4 C-33 4 -26 10 -14 6 C-8 4 -3 2 0 1 C3 2 8 4 14 6 C26 10 33 4 27 -4 C28 2 25 1 22 -3 C16 -10 5 -10 0 -3Z"
      fill={c('mustache')}
      strokeWidth="2"
    />
  ),

  // ---- chest ----
  'chest-gear': () => (
    <g className="part-spin" style={{ animationDuration: '6s' }}>
      <path d={gearPath(8, 21, 15)} fill={GOLD} strokeWidth="2.4" />
      <circle cx="0" cy="0" r="6" fill={METAL_DARK} />
    </g>
  ),
  'chest-star': () => (
    <>
      <polygon points={ring(5, 19, 8.5)} fill={GOLD} strokeWidth="2.6" />
      <path d="M-4 -8 L-1 -13" stroke={WHITE} strokeWidth="2.6" />
    </>
  ),
  'chest-flames': () => (
    <>
      <path d="M-30 20 C-32 2 -22 -4 -20 -20 C-12 -8 -10 0 -6 4 C-4 -8 2 -14 2 -24 C14 -10 14 2 12 8 C18 2 20 -4 24 -8 C32 4 32 14 26 20Z" fill={c('lava')} />
      <path d="M-22 20 C-22 8 -16 4 -16 -6 C-10 4 -6 10 -2 12 C0 2 4 -2 4 -10 C10 0 10 10 8 14 C12 10 16 6 18 4 C22 10 22 16 18 20Z" fill={c('lava-hot')} stroke="none" />
    </>
  ),
  'chest-lights': () => (
    <>
      <rect x="-34" y="-14" width="68" height="28" rx="5" fill="var(--plate)" />
      {LEDS.map((col, i) => (
        <circle key={i} className="part-blink" style={{ animationDelay: `${i * 0.24}s` }} cx={-24 + i * 12} cy={0} r="4.6" fill={col} strokeWidth="1.6" />
      ))}
    </>
  ),
  'chest-coins': () => (
    <>
      <rect x="-19" y="-19" width="38" height="38" rx="6" fill={METAL} />
      <circle cx="0" cy="-6" r="10" fill={GOLD} />
      <circle cx="0" cy="-6" r="6" fill="none" stroke={GOLD_SHADE} strokeWidth="2" />
      <rect x="-19" y="-2" width="38" height="21" rx="0" fill={METAL} stroke="none" />
      <rect x="-12" y="-3" width="24" height="5" rx="2" fill={LINE} stroke="none" />
      <path d="M-19 -2 V13 Q-19 19 -13 19 H13 Q19 19 19 13 V-2" fill="none" />
      <Bolt x={-12} y={12} />
      <Bolt x={12} y={12} />
    </>
  ),

  // ---- shoulder ----
  'shoulder-rockets': () => (
    <>
      <rect x="-6" y="8" width="10" height="18" rx="2" fill={METAL_DARK} />
      <g transform="rotate(-18)">
        <rect x="-26" y="-16" width="40" height="30" rx="5" fill={GREEN} />
        <path d="M-20 -16 L-26 -6 M-10 -16 L-24 6 M0 -16 L-16 14" stroke="var(--mascot-button-2)" strokeWidth="1" />
        {[-9, 0, 9].map((y) => (
          <path key={y} d={`M14 ${y - 4} H20 Q28 ${y} 20 ${y + 4} H14Z`} fill={RED} strokeWidth="2" />
        ))}
        <Bolt x={-20} y={-10} />
        <Bolt x={-20} y={8} />
      </g>
    </>
  ),

  // ---- top of the head ----
  'top-antenna': () => (
    <>
      <rect x="-12" y="20" width="14" height="6" rx="1.5" fill={METAL_DARK} strokeWidth="2" />
      <path d="M-5 22 V10 L5 0 L0 -10" fill="none" strokeWidth="6" />
      <path d="M-5 22 V10 L5 0 L0 -10" fill="none" stroke={METAL} strokeWidth="2.4" />
      <g className="part-blink" stroke={BULB} strokeWidth="2.6">
        <path d="M-11 -18 H-15 M11 -18 H15 M-8 -26 L-11 -29 M8 -26 L11 -29" />
      </g>
      <circle cx="0" cy="-17" r="6.5" fill={BULB} />
      <circle cx="-2" cy="-19" r="1.6" fill={WHITE} stroke="none" />
    </>
  ),
  'top-propeller': () => (
    <>
      <path d="M-28 20 A28 26 0 0 1 28 20Z" fill={BLUE} />
      <path d="M-10 -4 Q-14 8 -14 20 M10 -4 Q14 8 14 20" fill="none" stroke={HAZARD} strokeWidth="5" />
      <path d="M-28 20 A28 26 0 0 1 28 20Z" fill="none" />
      <rect x="-30" y="17" width="60" height="6" rx="3" fill={RED} />
      <path d="M0 -6 V-14" strokeWidth="3" />
      <g className="part-prop">
        <ellipse cx="-17" cy="-15" rx="16" ry="4.5" fill={RED} strokeWidth="2.2" />
        <ellipse cx="17" cy="-15" rx="16" ry="4.5" fill={HAZARD} strokeWidth="2.2" />
      </g>
      <circle cx="0" cy="-15" r="3.5" fill={METAL} strokeWidth="2" />
    </>
  ),
  'top-bulb': () => (
    <>
      <circle cx="0" cy="-10" r="20" fill={BULB} stroke="none" opacity="0.3" className="part-blink" />
      <circle cx="0" cy="-10" r="13" fill={BULB} />
      <path d="M-5 2 L-5 -8 L-2 -12 L1 -8 L4 -12 L5 -8 L5 2" fill="none" strokeWidth="1.8" />
      <rect x="-7" y="2" width="14" height="12" rx="2" fill={METAL} />
      <path d="M-7 6 H7 M-7 10 H7" strokeWidth="1.6" />
      <rect x="-10" y="14" width="20" height="10" rx="2" fill={METAL_DARK} />
      <circle cx="-5" cy="-15" r="3" fill={WHITE} stroke="none" />
    </>
  ),
  'top-crown': () => (
    <>
      <path d="M-30 18 L-32 -14 L-16 2 L0 -20 L16 2 L32 -14 L30 18Z" fill={GOLD} />
      <rect x="-31" y="10" width="62" height="10" rx="2" fill={GOLD_SHADE} />
      <circle cx="0" cy="15" r="3.5" fill={RED} strokeWidth="1.6" />
      <circle cx="-18" cy="15" r="3" fill={BLUE} strokeWidth="1.6" />
      <circle cx="18" cy="15" r="3" fill={GREEN} strokeWidth="1.6" />
      <circle cx="0" cy="-20" r="3.5" fill={RED} strokeWidth="1.6" />
      <circle cx="-32" cy="-14" r="3" fill={WHITE} strokeWidth="1.6" />
      <circle cx="32" cy="-14" r="3" fill={WHITE} strokeWidth="1.6" />
    </>
  ),
  'top-unicorn': () => (
    <>
      <path d="M-11 24 L0 -26 L11 24Z" fill={WHITE} />
      <path d="M-9 14 L8 6 M-7 2 L6 -4 M-4 -10 L3 -14" stroke="var(--strand-3)" strokeWidth="3" />
      <path d="M-10 19 L10 11 M-8 8 L7 1 M-5 -4 L4 -8" stroke="var(--strand-1)" strokeWidth="2.4" />
      <path d="M-11 24 L0 -26 L11 24Z" fill="none" />
      <rect x="-14" y="22" width="28" height="9" rx="3" fill={GOLD} />
      <Sparkle x={0} y={-26} r={6} fill={c('feather')} />
      <Sparkle x={-14} y={-14} r={4} fill={c('blade')} />
      <Sparkle x={14} y={-8} r={4} fill={BULB} />
    </>
  ),
  'top-radar': () => (
    <>
      <rect x="-10" y="22" width="20" height="8" rx="2" fill={METAL_DARK} />
      <path d="M-2 22 V6" strokeWidth="5" />
      <path d="M-2 22 V6" stroke={METAL} strokeWidth="2" />
      <path d="M-28 -12 Q-16 24 26 6Z" fill={METAL} />
      <path d="M-26 -10 Q-16 18 22 6" fill="none" stroke={WHITE} strokeWidth="2" opacity="0.6" />
      <path d="M-4 0 L10 -16" strokeWidth="2.6" />
      <circle cx="11" cy="-17" r="4" fill={RED} strokeWidth="2" />
      <g className="part-blink" fill="none" stroke="var(--strand-1)" strokeWidth="2.6">
        <path d="M18 -22 Q22 -18 20 -12" />
        <path d="M22 -28 Q30 -20 26 -8" />
      </g>
    </>
  ),

  // ---- back ----
  'back-jetpack': () => (
    <>
      <rect x="-58" y="-34" width="116" height="16" rx="4" fill={METAL_DARK} />
      {[-62, 62].map((x) => (
        <g key={x}>
          <Flame x={x} y={36} w={16} h={18} />
          <path d={`M${x - 9} 26 H${x + 9} L${x + 6} 38 H${x - 6}Z`} fill={METAL_DARK} />
          <rect x={x - 14} y={-34} width="28" height="62" rx="9" fill={RED} />
          <path d={`M${x - 14} -26 Q${x} -54 ${x + 14} -26Z`} fill={RED} />
          <path d={`M${x - 14} 14 H${x + 14}`} stroke={WHITE} strokeWidth="4" />
          <path d={`M${x - 7} -24 V8`} stroke={WHITE} strokeWidth="3" opacity="0.6" />
        </g>
      ))}
    </>
  ),
  'back-wings': () => {
    const wing = 'M18 -26 L146 -62 L140 -40 Q118 -42 114 -20 Q94 -28 86 -4 Q66 -14 58 12 Q42 2 28 24Z'
    const bones = 'M22 -20 L140 -40 M22 -14 L114 -20 M24 -8 L86 -4 M26 0 L58 12'
    return (
      <>
        {[1, -1].map((s) => (
          <g key={s} transform={`scale(${s} 1)`}>
            <path d={wing} fill={c('wing')} />
            <path d={bones} fill="none" stroke={c('wing-shade')} strokeWidth="3" />
            <path d={wing} fill="none" />
            <circle cx="146" cy="-62" r="3" fill={WHITE} strokeWidth="1.6" />
          </g>
        ))}
      </>
    )
  },
  'back-cape': () => (
    <>
      <path d="M-40 -74 L40 -74 Q60 0 72 70 Q36 58 0 76 Q-36 58 -72 70 Q-60 0 -40 -74Z" fill={c('cape')} />
      <path d="M-20 -60 Q-30 10 -40 60 M20 -60 Q30 10 40 60" fill="none" stroke={c('wing-shade')} strokeWidth="3" opacity="0.6" />
      <rect x="-44" y="-78" width="88" height="10" rx="5" fill={GOLD} />
    </>
  ),
  'back-booster': () => (
    <>
      <Flame x={0} y={36} w={22} h={26} />
      <path d="M-10 28 H10 L8 38 H-8Z" fill={METAL_DARK} />
      <path d="M-14 6 L-26 30 H-12Z M14 6 L26 30 H12Z" fill={RED} />
      <rect x="-14" y="-40" width="28" height="70" rx="6" fill={c('rocket')} />
      <path d="M-14 -38 Q0 -66 14 -38Z" fill={RED} />
      <circle cx="0" cy="-16" r="7" fill={c('glass')} strokeWidth="2.4" />
      <path d="M-14 12 H14" stroke={RED} strokeWidth="4" />
    </>
  ),
  'back-tail': () => (
    <>
      <path d="M-46 -26 L-40 -40 L-32 -26 L-24 -38 L-18 -22 L-8 -32 L-4 -16 L8 -22 L8 -6 L20 -8 L16 6 L30 6" fill={ORANGE} strokeWidth="2.4" />
      <path d="M-54 -28 Q-10 -30 20 0 Q38 18 54 34 Q28 28 8 16 Q-20 2 -54 6Z" fill={c('dino')} />
      <path d="M-40 -4 Q-14 -2 10 12" fill="none" stroke={c('dino-shade')} strokeWidth="3" />
    </>
  ),
  'back-volcano': () => (
    <>
      <circle cx="-16" cy="-52" r="8" fill={c('lava')} strokeWidth="2" />
      <circle cx="16" cy="-58" r="6" fill={c('lava-hot')} strokeWidth="2" />
      <circle cx="2" cy="-64" r="5" fill={c('lava')} strokeWidth="2" />
      <g className="part-flicker" style={{ transformOrigin: '50% 100%' }}>
        <path d="M-12 -30 Q-18 -46 -6 -50 Q0 -62 8 -50 Q20 -46 12 -30Z" fill={c('lava')} />
        <path d="M-6 -30 Q-8 -40 0 -44 Q8 -40 6 -30Z" fill={c('lava-hot')} stroke="none" />
      </g>
      <path d="M-44 58 L-14 -30 H14 L44 58Z" fill={c('rock')} />
      <path d="M-14 -30 H14 L12 -20 Q8 -12 4 -20 Q0 -6 -4 -20 Q-8 -14 -12 -22Z" fill={c('lava')} strokeWidth="2.4" />
      <path d="M-20 10 L-10 20 M18 0 L26 18 M-6 36 L4 44" stroke={c('lava')} strokeWidth="3" />
      <rect x="-40" y="16" width="80" height="10" rx="3" fill={METAL_DARK} />
    </>
  ),
}

/** One bottle-cap eye: a crimped cap rim, white eye, pupil, and a glint. Same as Sprocket's. */
function CapEye({ cap }: { cap: string }) {
  return (
    <>
      <circle cx="0" cy="0" r="15" fill={cap} />
      <circle cx="0" cy="0" r="12.4" fill="none" strokeWidth="1.8" strokeDasharray="2.6 2.8" opacity="0.45" />
      <circle cx="0" cy="0" r="9" fill={WHITE} strokeWidth="2.2" />
      <circle cx="1.6" cy="0.8" r="4.8" fill={LINE} stroke="none" />
      <circle cx="3.3" cy="-1" r="1.7" fill={WHITE} stroke="none" />
    </>
  )
}

/** A part's drawing, ready to put inside any SVG (the build area or a parts-box icon). */
export default function PartArt({ art }: { art: ArtId }) {
  return (
    <g stroke={LINE} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
      {ART[art]()}
    </g>
  )
}

/** A standalone icon of a part, sized by its box. */
export function PartIcon({ art, w, h, className = '', dim = false }: { art: ArtId; w: number; h: number; className?: string; dim?: boolean }) {
  const pad = 6
  const side = Math.max(w, h) + pad * 2
  return (
    <svg viewBox={`${-side / 2} ${-side / 2} ${side} ${side}`} className={className} aria-hidden="true" focusable="false">
      <g className={dim ? 'part-locked' : undefined}>
        <PartArt art={art} />
      </g>
    </svg>
  )
}
