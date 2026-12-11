import { Link } from 'react-router-dom'
import { brand } from '../config/brand'
import type { NextStep } from '../data/next-step'

/** End-of-build suggestion: up or down one level on the same code. */
export default function NextStepCard({ step, teksCode }: { step: NextStep; teksCode: string }) {
  const m = brand.nextMove
  const level = brand.difficultyLabels[step.difficulty]
  const up = step.direction === 'up'
  const label = up ? m.up(level) : m.down(level)
  const sub = up ? m.upSub : m.downSub

  return (
    <div className="mt-5 text-left">
      <p className="text-sm font-bold text-ink-muted mb-1.5">{m.title}</p>
      <Link
        to={`/practice/${teksCode}?d=${step.difficulty}`}
        className="group flex items-center gap-3 min-h-12 rounded-2xl border-2 border-brand-primary/40 bg-brand-primary/5 px-4 py-3 transition-[border-color,transform] duration-150 hover:border-brand-primary active:scale-[0.98]"
      >
        <span className="flex-1 min-w-0">
          <span className="block font-bold text-lg leading-snug text-brand-primary">{label}</span>
          <span className="block text-sm text-ink-muted">{sub}</span>
        </span>
        <svg viewBox="0 0 24 24" className="w-6 h-6 text-brand-primary shrink-0" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 5l7 7-7 7" />
        </svg>
      </Link>
    </div>
  )
}
