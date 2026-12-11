import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { getSessions } from '../store/sessions'
import { getLayout, getSeenParts, markPartsSeen, saveLayout } from '../store/robot'
import {
  CANVAS_H,
  CANVAS_W,
  PARTS,
  SLOT_LAYER,
  TURN_STEP,
  artOf,
  getPart,
  homePlacement,
  ownedParts,
  type PlacedPart,
} from '../data/robot-parts'
import { earnedTrophyIds } from '../data/trophies'
import { hasLevel } from '../templates/registry'
import { brand } from '../config/brand'
import PartArt, { PartIcon } from './robot/PartArt'
import { partClue, partName } from './robot/robot-text'

const R = brand.robot
/** Keep a part's center this far inside the edges, so it can't be lost off the build area. */
const EDGE = 0.03
/** Smallest grab box for a part, in canvas units (about 44px on a phone). */
const MIN_HIT = 46

const clamp = (n: number) => Math.min(1 - EDGE, Math.max(EDGE, n))
const layerOf = (p: PlacedPart) => {
  const part = getPart(p.part)
  return part ? SLOT_LAYER[artOf(part).slot] : 0
}

function NewTag() {
  return (
    <span className="inline-block rounded-full bg-brand-accent text-brand-on-accent text-sm font-bold px-2 py-0.5 leading-tight">
      {R.newTag}
    </span>
  )
}

function FlipIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6 shrink-0" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v18" strokeDasharray="2 3" />
      <path d="M9 7 3 17h6z" fill="currentColor" fillOpacity="0.3" />
      <path d="M15 7l6 10h-6z" />
    </svg>
  )
}

function TurnIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6 shrink-0" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 12a8 8 0 1 1-2.6-5.9" />
      <path d="M20 4v5h-5" />
    </svg>
  )
}

function BoxIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6 shrink-0" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9h18v11H3z" fill="currentColor" fillOpacity="0.15" />
      <path d="M3 9l3-5h12l3 5M12 12v5M9.5 14.5 12 17l2.5-2.5" />
    </svg>
  )
}

/**
 * Robot Bay: Witt's robot and his parts box. Trophies unlock parts (src/data/robot-parts.ts); he taps a
 * part to add it, drags it anywhere, and can flip it, turn it, or put it back. The layout saves to
 * localStorage on every drop (src/store/robot.ts), never on every pointer move.
 */
export default function RobotBay() {
  const [sessions] = useState(() => getSessions())
  // Read before marking: what shows "New!" this visit.
  const [seenAtOpen] = useState(() => getSeenParts())
  const owned = useMemo(() => ownedParts(sessions, hasLevel, seenAtOpen), [sessions, seenAtOpen])
  const fresh = useMemo(() => new Set([...owned].filter((id) => !seenAtOpen.has(id))), [owned, seenAtOpen])
  useEffect(() => markPartsSeen(owned), [owned])
  const medals = useMemo(() => [...earnedTrophyIds(sessions, hasLevel)].filter((id) => id.startsWith('medal:')).length, [sessions])

  const [placed, setPlaced] = useState<PlacedPart[]>(() => getLayout().filter((p) => getPart(p.part)))
  const placedRef = useRef(placed)
  const [selected, setSelected] = useState<string | null>(null)
  const [justAdded, setJustAdded] = useState<string | null>(null)
  /** The part being dragged, once it has actually moved (a plain tap doesn't lift it). */
  const [lifted, setLifted] = useState<string | null>(null)
  const [said, setSaid] = useState('')
  const svgRef = useRef<SVGSVGElement>(null)
  const canvasBoxRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: string; dx: number; dy: number; pointerId: number; moved: boolean } | null>(null)

  /** Change the layout; save unless mid-drag. */
  function update(next: PlacedPart[], save = true) {
    placedRef.current = next
    setPlaced(next)
    if (save) saveLayout(next, (id) => !!getPart(id))
  }

  const placedIds = new Set(placed.map((p) => p.part))
  const box = PARTS.filter((p) => owned.has(p.id) && !placedIds.has(p.id)).sort(
    (a, b) => Number(fresh.has(b.id)) - Number(fresh.has(a.id)),
  )
  const locked = PARTS.filter((p) => !owned.has(p.id))

  function addPart(id: string) {
    const prev = placedRef.current
    update([...prev, homePlacement(id, prev)])
    setSelected(id)
    setJustAdded(id)
    setSaid(R.added(partName(id)))
    setScrollTick((n) => n + 1)
  }

  // On a phone the build area may be scrolled away above the parts box. Scroll after the
  // add has rendered: a layout change mid-scroll cancels a smooth scroll in Safari.
  const [scrollTick, setScrollTick] = useState(0)
  useEffect(() => {
    const el = canvasBoxRef.current
    if (!scrollTick || !el) return
    const r = el.getBoundingClientRect()
    if (r.top < 0 || r.bottom > window.innerHeight) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      el.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' })
    }
  }, [scrollTick])

  function change(id: string, fn: (p: PlacedPart) => PlacedPart, message: string) {
    update(placedRef.current.map((p) => (p.part === id ? fn(p) : p)))
    setSaid(message)
  }
  const flip = (id: string) => change(id, (p) => ({ ...p, flip: !p.flip }), R.flipped(partName(id)))
  const turn = (id: string) => change(id, (p) => ({ ...p, rot: (p.rot + TURN_STEP) % 360 }), R.turned(partName(id)))
  function remove(id: string) {
    update(placedRef.current.filter((p) => p.part !== id))
    setSelected(null)
    setSaid(R.removed(partName(id)))
  }

  const clearDialog = useRef<HTMLDialogElement>(null)
  function clearAll() {
    clearDialog.current?.close()
    update([])
    setSelected(null)
    setJustAdded(null)
    setSaid(R.cleared)
  }

  /** Pointer position in canvas units. */
  function toCanvas(e: PointerEvent): [number, number] {
    const svg = svgRef.current
    const m = svg?.getScreenCTM()
    if (!svg || !m) return [0, 0]
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    return [pt.x, pt.y]
  }

  function onPartPointerDown(e: PointerEvent<SVGGElement>, id: string) {
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    const cur = placedRef.current
    const p = cur.find((q) => q.part === id)
    if (!p) return
    // Picked-up parts come to the front of their layer.
    update([...cur.filter((q) => q.part !== id), p], false)
    setSelected(id)
    setJustAdded(null)
    const [cx, cy] = toCanvas(e)
    drag.current = { id, dx: p.x * CANVAS_W - cx, dy: p.y * CANVAS_H - cy, pointerId: e.pointerId, moved: false }
    svgRef.current?.setPointerCapture(e.pointerId)
  }

  function onPointerMove(e: PointerEvent<SVGSVGElement>) {
    const d = drag.current
    if (!d || d.pointerId !== e.pointerId) return
    const [cx, cy] = toCanvas(e)
    const x = clamp((cx + d.dx) / CANVAS_W)
    const y = clamp((cy + d.dy) / CANVAS_H)
    if (!d.moved) setLifted(d.id)
    d.moved = true
    update(placedRef.current.map((p) => (p.part === d.id ? { ...p, x, y } : p)), false)
  }

  function onPointerUp(e: PointerEvent<SVGSVGElement>) {
    const d = drag.current
    if (!d || d.pointerId !== e.pointerId) return
    drag.current = null
    setLifted(null)
    // Save the drop (and the bring-to-front, even on a plain tap).
    update(placedRef.current)
    if (d.moved) setSaid(R.moved(partName(d.id)))
  }

  function onPartKey(e: KeyboardEvent<SVGGElement>, id: string) {
    const step = e.shiftKey ? 0.08 : 0.02
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }
    const mv = moves[e.key]
    if (mv) {
      e.preventDefault()
      change(id, (p) => ({ ...p, x: clamp(p.x + mv[0]), y: clamp(p.y + mv[1]) }), R.moved(partName(id)))
    } else if (e.key === 'f' || e.key === 'F') {
      e.preventDefault()
      flip(id)
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault()
      turn(id)
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault()
      remove(id)
    } else if (e.key === 'Escape') {
      setSelected(null)
    }
  }

  // Back to front: by layer (wings, legs, body, arms, head...), then the order placed.
  // The part being dragged draws on top of everything so it never hides while you aim it.
  const drawn = placed
    .map((p, i) => ({ p, i }))
    .sort((a, b) => Number(a.p.part === lifted) - Number(b.p.part === lifted) || layerOf(a.p) - layerOf(b.p) || a.i - b.i)
    .map(({ p }) => p)
  const sel = selected ? placed.find((p) => p.part === selected) : undefined

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 mb-4">
        <h1 className="text-4xl">{R.title}</h1>
        <div className="flex items-center gap-3">
          <p className="font-bold text-ink-muted">{R.count(owned.size, PARTS.length)}</p>
          {/* Always laid out, hidden when empty, so adding the first part doesn't shift the page. */}
          {owned.size > 0 && (
            <button
              type="button"
              onClick={() => clearDialog.current?.showModal()}
              className={`${placed.length > 0 ? '' : 'invisible'} no-print inline-flex items-center justify-center gap-1.5 min-h-11 px-3 rounded-xl border-2 border-surface-muted bg-surface-card font-bold hover:bg-surface`}
            >
              <BoxIcon />
              {R.clear}
            </button>
          )}
        </div>
      </div>

      <dialog
        ref={clearDialog}
        aria-labelledby="clear-title"
        className="m-auto w-[min(22rem,calc(100%-2rem))] rounded-2xl border-2 border-b-[5px] border-surface-muted bg-surface-card p-5 text-ink backdrop:bg-plate-deep/70"
        onClick={(e) => {
          // A tap on the dimmed backdrop lands on the dialog itself: same as "Keep it".
          if (e.target === e.currentTarget) clearDialog.current?.close()
        }}
      >
        <h2 id="clear-title" className="text-2xl mb-1">{R.clearTitle}</h2>
        <p className="font-bold text-ink-muted mb-4">{R.clearBody}</p>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => clearDialog.current?.close()} className="min-h-12 px-3 rounded-xl border-2 border-surface-muted bg-surface-card font-bold hover:bg-surface">
            {R.clearNo}
          </button>
          <button type="button" onClick={clearAll} className="btn-chunky min-h-12 px-3 rounded-xl bg-brand-primary text-brand-on-primary font-bold hover:bg-brand-primary-hover">
            {R.clearYes}
          </button>
        </div>
      </dialog>

      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_15rem] items-start">
        <div>
          <div ref={canvasBoxRef} className="relative rounded-3xl overflow-hidden border-4 border-plate-deep bg-plate">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
              className="block w-full h-auto touch-none select-none"
              role="group"
              aria-label={R.canvasLabel}
              data-testid="robot-canvas"
              onPointerDown={() => setSelected(null)}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
            >
              <defs>
                <pattern id="robot-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M20 0H0V20" fill="none" stroke="var(--part-canvas-line)" strokeWidth="1" />
                </pattern>
              </defs>
              <rect width={CANVAS_W} height={CANVAS_H} fill="url(#robot-grid)" />
              {/* workshop floor */}
              <rect y={CANVAS_H - 44} width={CANVAS_W} height="44" fill="var(--plate-deep)" />
              <ellipse cx={CANVAS_W / 2} cy={CANVAS_H - 50} rx="96" ry="7" fill="black" opacity="0.25" />

              {drawn.map((p) => {
                const part = getPart(p.part)!
                const art = artOf(part)
                const isSel = selected === p.part
                const hit = art.slot !== 'back' && art.slot !== 'body'
                const hw = Math.max(art.w, MIN_HIT) / 2
                const hh = Math.max(art.h, MIN_HIT) / 2
                const name = partName(p.part)
                return (
                  <g
                    key={p.part}
                    transform={`translate(${p.x * CANVAS_W} ${p.y * CANVAS_H}) rotate(${p.rot})`}
                    tabIndex={0}
                    role="button"
                    aria-label={R.partOnRobot(name)}
                    aria-pressed={isSel}
                    data-part={p.part}
                    className="cursor-grab active:cursor-grabbing outline-none"
                    onPointerDown={(e) => onPartPointerDown(e, p.part)}
                    onKeyDown={(e) => onPartKey(e, p.part)}
                    onFocus={() => setSelected(p.part)}
                  >
                    <g transform={p.flip ? 'scale(-1 1)' : undefined}>
                      {hit && <rect x={-hw} y={-hh} width={hw * 2} height={hh * 2} fill="transparent" />}
                      <g className={justAdded === p.part ? 'part-drop' : undefined}>
                        <PartArt art={part.art} />
                      </g>
                    </g>
                    {isSel && (
                      <rect
                        x={-art.w / 2 - 5}
                        y={-art.h / 2 - 5}
                        width={art.w + 10}
                        height={art.h + 10}
                        rx="8"
                        fill="none"
                        stroke="var(--brand-accent)"
                        strokeWidth="3"
                        strokeDasharray="8 6"
                        pointerEvents="none"
                      />
                    )}
                  </g>
                )
              })}
            </svg>
            {owned.size === 0 && (
              <p className="absolute inset-x-6 top-1/3 text-center text-on-plate font-bold text-lg">{R.emptyCanvas}</p>
            )}
          </div>

          {/* What you can do with the part you tapped */}
          <div className="mt-3 min-h-12 no-print">
            {sel ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <p className="w-full sm:w-auto sm:flex-1 min-w-0 font-bold leading-tight">{partName(sel.part)}</p>
                <div className="grid grid-cols-3 gap-2 w-full sm:w-auto">
                  <button type="button" onClick={() => flip(sel.part)} className="btn-chunky inline-flex items-center justify-center gap-1.5 min-h-12 px-3 rounded-xl bg-brand-primary text-brand-on-primary font-bold hover:bg-brand-primary-hover">
                    <FlipIcon />
                    {R.flip}
                  </button>
                  <button type="button" onClick={() => turn(sel.part)} className="btn-chunky inline-flex items-center justify-center gap-1.5 min-h-12 px-3 rounded-xl bg-brand-primary text-brand-on-primary font-bold hover:bg-brand-primary-hover">
                    <TurnIcon />
                    {R.turn}
                  </button>
                  <button type="button" onClick={() => remove(sel.part)} className="inline-flex items-center justify-center gap-1.5 min-h-12 px-2 rounded-xl border-2 border-surface-muted bg-surface-card font-bold whitespace-nowrap hover:bg-surface">
                    <BoxIcon />
                    {R.remove}
                  </button>
                </div>
              </div>
            ) : (
              owned.size > 0 && <p className="text-ink-muted font-bold">{R.hint}</p>
            )}
          </div>
          <p className="sr-only" aria-live="polite">{said}</p>
        </div>

        <section aria-labelledby="parts-box-title" className="rounded-2xl border-2 border-b-[5px] border-surface-muted bg-surface-card p-3">
          <h2 id="parts-box-title" className="text-2xl mb-2">{R.boxTitle}</h2>
          {box.length === 0 ? (
            <p className="text-ink-muted font-bold py-2">{owned.size === 0 ? R.boxEmpty : R.boxAllUsed}</p>
          ) : (
            <ul className="grid grid-cols-3 sm:grid-cols-2 gap-2 sm:max-h-[30rem] sm:overflow-y-auto">
              {box.map((p) => {
                const art = artOf(p)
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => addPart(p.id)}
                      data-box-part={p.id}
                      className="relative w-full h-full min-h-24 flex flex-col items-center justify-start gap-1 rounded-xl border-2 border-surface-muted bg-surface p-1.5 pt-2 hover:border-brand-primary"
                    >
                      <PartIcon art={p.art} w={art.w} h={art.h} className="w-14 h-14" />
                      <span className="text-sm font-bold leading-tight text-center">
                        <span className="sr-only">{R.add} </span>
                        {partName(p.id)}
                      </span>
                      {fresh.has(p.id) && <span className="absolute -top-2 -right-1"><NewTag /></span>}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>

      {locked.length > 0 && (
        <section className="mt-8">
          <h2 className="text-2xl">{R.toFindTitle}</h2>
          <p className="text-ink-muted mb-3">{R.toFindIntro}</p>
          <ul className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {locked.map((p) => {
              const art = artOf(p)
              return (
                <li key={p.id} data-locked-part={p.id} className="flex items-center gap-2 rounded-xl border-2 border-dashed border-surface-muted p-2">
                  <PartIcon art={p.art} w={art.w} h={art.h} className="w-12 h-12 shrink-0" dim />
                  <span className="min-w-0">
                    <span className="block font-bold leading-tight">{partName(p.id)}</span>
                    <span className="block text-sm text-ink-muted leading-snug">{partClue(p, medals)}</span>
                  </span>
                </li>
              )
            })}
          </ul>
          <p className="mt-4">
            <Link to="/trophies" className="inline-flex items-center min-h-11 px-1 text-brand-primary font-bold underline underline-offset-4">
              {R.seeTrophies}
            </Link>
          </p>
        </section>
      )}
    </div>
  )
}
