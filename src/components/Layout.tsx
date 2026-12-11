import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { brand } from '../config/brand'
import { getSessions } from '../store/sessions'
import { getSeenParts } from '../store/robot'
import { ownedParts } from '../data/robot-parts'
import { hasLevel } from '../templates/registry'
import Mascot from './Mascot'

function WrenchIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14.7 6.3a4 4 0 0 0 5.2 5.2l-8.6 8.6a2.1 2.1 0 0 1-3-3l8.6-8.6a4 4 0 0 1-2.2-2.2Z" />
      <path d="M14.7 6.3 17 4a4 4 0 0 1 3 3l-2.3 2.3" />
    </svg>
  )
}

function ClipboardIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="4.5" width="14" height="17" rx="2" />
      <path d="M9 3h6v3H9z" fill="currentColor" />
      <path d="M8.5 11.5l1.5 1.5 3-3M8.5 17h7" />
    </svg>
  )
}

function SpotIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="12" cy="12" r="1" fill="currentColor" />
    </svg>
  )
}

function RobotNavIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4.5" y="7" width="15" height="12" rx="2.5" fill="currentColor" fillOpacity="0.25" />
      <path d="M12 7V4M10.5 3h3M2.5 12v3M21.5 12v3" />
      <circle cx="9" cy="12" r="1.4" fill="currentColor" />
      <circle cx="15" cy="12" r="1.4" fill="currentColor" />
      <path d="M9.5 16h5" />
    </svg>
  )
}

const navItems = [
  { to: '/', label: brand.ui.navHome, icon: <WrenchIcon />, end: true },
  { to: '/history', label: brand.ui.navHistory, short: brand.ui.navHistoryShort, icon: <ClipboardIcon />, end: false },
  { to: '/weak-spots', label: brand.ui.navWeakSpots, icon: <SpotIcon />, end: false },
  { to: '/robot', label: brand.robot.nav, short: brand.robot.navShort, icon: <RobotNavIcon />, end: false },
]

/** Robot parts Witt hasn't opened the Robot Bay to see yet. */
function unseenParts(): number {
  const seen = getSeenParts()
  let n = 0
  for (const id of ownedParts(getSessions(), hasLevel, seen)) if (!seen.has(id)) n++
  return n
}

/** Gold dot on the robot tab when there is a new part. */
function NewDot({ n }: { n: number }) {
  if (n === 0) return null
  return <span className="absolute -top-1 -right-2 w-3 h-3 rounded-full bg-brand-accent ring-2 ring-ink" aria-hidden="true" data-testid="robot-dot" />
}

/** The same news for screen readers, read after the tab's label. */
function NewCount({ n }: { n: number }) {
  return n > 0 ? <span className="sr-only">{brand.robot.navNew(n)}</span> : null
}

export default function Layout() {
  const { pathname } = useLocation()
  // Recomputed on every page change (Layout re-renders with the location), so a build's new parts light the dot.
  // The Robot Bay marks them seen once it opens, so hide the dot there.
  const unseen = pathname === '/robot' ? 0 : unseenParts()

  // Hash routing keeps scroll position between pages; start each page at the top.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="min-h-screen flex flex-col">
      <header className="no-print on-primary brushed bg-plate-deep text-on-plate">
        <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 h-16 flex items-center gap-4">
          <Link to="/" aria-label={brand.ui.homeLinkLabel} className="flex items-center gap-2.5 rounded-lg min-h-11 -ml-1 pl-1 pr-2">
            <span className="w-11 h-11 rounded-full bg-surface-card grid place-items-center shrink-0 overflow-hidden">
              <Mascot variant="head" className="w-10 h-10 translate-x-0.5" />
            </span>
            <span className="font-display text-2xl leading-none tracking-wide whitespace-nowrap">{brand.siteName}</span>
          </Link>
          <nav aria-label={brand.ui.navLabel} className="hidden md:flex ml-auto gap-1">
            {navItems.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  `min-h-11 px-3 rounded-lg inline-flex items-center gap-2 font-bold transition-colors ${
                    isActive ? 'bg-brand-accent text-brand-on-accent' : 'hover:bg-white/15'
                  }`
                }
              >
                {/* Labels only: with icons, four tabs and the logo overflow the content-width bar. */}
                <span className="relative whitespace-nowrap">
                  {n.label}
                  {n.to === '/robot' && <NewDot n={unseen} />}
                </span>
                {n.to === '/robot' && <NewCount n={unseen} />}
              </NavLink>
            ))}
          </nav>
        </div>
        {/* caution tape along the bottom of the bar */}
        <div className="hazard h-1.5" aria-hidden="true" />
      </header>

      <main className="flex-1 px-4 sm:px-6 pt-5 pb-10 max-w-3xl mx-auto w-full">
        <Outlet />
      </main>

      <footer className="no-print text-center text-sm text-ink-muted px-4 pb-28 md:pb-8">
        {brand.ui.footer}
      </footer>

      {/* Thumb-friendly tab bar on phones and small tablets */}
      <nav
        aria-label={brand.ui.navLabel}
        className="no-print md:hidden fixed bottom-0 inset-x-0 z-20 bg-surface-card border-t-2 border-surface-muted pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="grid grid-cols-4">
          {navItems.map((n) => (
            <li key={n.to}>
              <NavLink
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  `relative flex flex-col items-center justify-center gap-0.5 min-h-16 text-sm font-bold transition-colors ${
                    isActive ? 'text-brand-primary' : 'text-ink-muted hover:text-ink'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && <span className="absolute top-0 inset-x-6 h-1 rounded-b-full bg-brand-accent" aria-hidden="true" />}
                    <span className="relative">
                      {n.icon}
                      {n.to === '/robot' && <NewDot n={unseen} />}
                    </span>
                    <span className="leading-tight text-center">{n.short ?? n.label}</span>
                    {n.to === '/robot' && <NewCount n={unseen} />}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
