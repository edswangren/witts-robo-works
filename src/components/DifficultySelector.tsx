import type { Difficulty } from '../templates/types'
import { brand } from '../config/brand'

interface Props {
  value: Difficulty
  onChange: (d: Difficulty) => void
}

/** How many power bars light up for each level. */
const levels: { key: Difficulty; bars: number }[] = [
  { key: 'easy', bars: 1 },
  { key: 'medium', bars: 2 },
  { key: 'hard', bars: 3 },
]

function PowerIcon({ count }: { count: number }) {
  return (
    <svg viewBox="0 0 20 16" className="w-5 h-4 shrink-0" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <rect
          key={i}
          x={2 + i * 6}
          y={4 - i * 2}
          width="4"
          height={8 + i * 4}
          rx="1.2"
          fill="currentColor"
          opacity={i < count ? 1 : 0.25}
        />
      ))}
    </svg>
  )
}

export default function DifficultySelector({ value, onChange }: Props) {
  return (
    <div
      role="group"
      aria-label={brand.ui.difficultyGroupLabel}
      className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-surface-muted w-full sm:w-auto"
    >
      {levels.map((l) => {
        const active = value === l.key
        return (
          <button
            key={l.key}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(l.key)}
            className={`min-h-11 px-3 rounded-xl inline-flex items-center justify-center gap-1.5 text-sm font-bold whitespace-nowrap transition-colors ${
              active
                ? 'bg-brand-primary text-brand-on-primary shadow-[0_2px_0_rgb(35_39_46/0.3)]'
                : 'text-ink-muted hover:text-ink hover:bg-surface-card/60'
            }`}
          >
            <PowerIcon count={l.bars} />
            {brand.difficultyLabels[l.key]}
          </button>
        )
      })}
    </div>
  )
}
