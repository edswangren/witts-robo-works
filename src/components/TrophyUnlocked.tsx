import { Link } from 'react-router-dom'
import type { Trophy } from '../data/trophies'
import { artOf, type Part } from '../data/robot-parts'
import { brand } from '../config/brand'
import TrophyIcon from './TrophyIcon'
import { trophyName } from './trophy-text'
import { PartIcon } from './robot/PartArt'
import { partName } from './robot/robot-text'

/** What a finished build won: trophies, the robot parts they unlocked, and the next part medals will bring. */
export interface Unlocks {
  trophies: Trophy[]
  parts: Part[]
  next?: { part: Part; more: number }
}

/** Finish screen: new robot parts first (the fun part), then the trophies that earned them. */
export default function TrophyUnlocked({ trophies, parts, next }: Unlocks) {
  const R = brand.robot
  const wonMedal = trophies.some((t) => t.kind === 'medal')
  return (
    <section className="anim-pop-in mt-6 rounded-2xl border-2 border-brand-accent bg-brand-accent/15 p-4 text-left">
      {parts.length > 0 && (
        <div className="mb-4 pb-4 border-b-2 border-brand-accent/40">
          <h2 className="text-2xl text-center">{R.unlockedTitle(parts.length)}</h2>
          <ul className="mt-3 flex flex-wrap justify-center gap-2">
            {parts.map((p) => {
              const art = artOf(p)
              return (
                <li key={p.id} className="w-[5.5rem] sm:w-28 flex flex-col items-center text-center rounded-xl bg-surface-card border-2 border-surface-muted p-1.5">
                  <PartIcon art={p.art} w={art.w} h={art.h} className="w-14 h-14 sm:w-20 sm:h-20" />
                  <span className="text-sm font-bold leading-tight">{partName(p.id)}</span>
                </li>
              )
            })}
          </ul>
          <p className="mt-3 text-center">
            <Link
              to="/robot"
              className="btn-chunky inline-flex items-center justify-center min-h-12 px-5 rounded-xl bg-brand-primary text-brand-on-primary font-bold text-lg hover:bg-brand-primary-hover"
            >
              {parts.length === 1 ? R.goBuild : R.goBuildMany}
            </Link>
          </p>
        </div>
      )}
      <h2 className={parts.length > 0 ? 'text-xl text-center' : 'text-2xl text-center'}>{brand.trophies.unlockedTitle(trophies.length)}</h2>
      <ul className="mt-3 grid gap-2">
        {trophies.map((t) => (
          <li key={t.id} className="flex items-center gap-3">
            <TrophyIcon trophy={t} earned className="w-12 h-12" />
            <span className="font-bold leading-snug">{trophyName(t)}</span>
          </li>
        ))}
      </ul>
      {wonMedal && next && (
        <p className="mt-3 flex items-center gap-2 font-bold">
          <PartIcon art={next.part.art} w={artOf(next.part).w} h={artOf(next.part).h} className="w-10 h-10 shrink-0" dim />
          {R.nextPart(next.more, partName(next.part.id))}
        </p>
      )}
      <p className="mt-2 text-center">
        <Link to="/trophies" className="inline-flex items-center min-h-11 px-2 text-brand-primary font-bold underline underline-offset-4">
          {brand.trophies.seeCase}
        </Link>
      </p>
    </section>
  )
}
