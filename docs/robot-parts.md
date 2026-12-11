# Robot parts: design for the achievements rework

Status: **planned, not built.** For a future session. Today the app has the Trophy Shelf (`src/data/trophies.ts`, `#/trophies`) with robot-flavored copy. This doc is the parent's direction plus a proposed design. Settle the open questions at the end with the parent before writing code (CLAUDE.md plan flow: research, design, implement, test).

## Goals

- Every achievement unlocks a different robot part, or a set of parts (e.g. a pair of arms).
- Witt drags his parts around a build area and arranges them into his own robot.
- The arrangement is saved in localStorage and restored when he comes back, on the same device.
- Eventually all the parts together build one big robot (the "grand build").
- Same spirit as the trophies: rewards showing up, nothing can ever be lost, never shames a score.
- Works for a 7-year-old on a phone: big targets, tap-to-place as well as drag, works at 375px, keyboard and screen-reader usable.

## How it fits the existing trophy derivation

Today, `earnedTrophyIds(sessions, hasLevel)` derives every trophy from the build log (`wrw-sessions`). Nothing earned is stored; `wrw-trophies` only holds the ids Witt has seen. `newTrophies()` diffs the log with and without the latest build for the finish screen.

Parts follow the same pattern:

- **Parts are derived, not stored.** A new pure module, `src/data/robot-parts.ts`, defines the catalog. Each part has `unlockedBy`: one trophy id (`medal:2.4C:bronze`, `effort:first-set`, `champion:3`) or `'grand'`. `ownedParts(earnedTrophyIds, seen)` is a lookup over the trophies that are already derived. No new earning rules, no clock, no storage.
- **New parts on the finish screen** come from `newTrophies()` mapped to parts, so the "New part!" moment needs no extra bookkeeping.
- **Only two things are persisted**, in one versioned store: which parts Witt has seen, and where he put them (the layout).
- **The seen set doubles as a ratchet.** Owned = derived ∪ seen. A trophy can stop deriving when templates change (adding a code's first easy template adds a bronze the workbench "Boss" trophy then needs), so a part he has seen stays his regardless.
- The Trophy Shelf can stay as the "what's left to earn" list, or be folded into the parts tray (open question).

## Parts catalog sketch

Part ids are stable, kebab-case, no grade or code in them except through `unlockedBy` (`arm-spring`, `treads-tank`). Never rename a shipped id; see edge cases.

Categories: heads, bodies, arms, legs/wheels/treads, antennas, eyes, accessories, and colors/decals.

Each workbench feeds a part family, so a station's parts feel related:

| Workbench (codes) | Part family | Example parts |
|---|---|---|
| Number Factory (2.2–2.6, 18 codes) | bodies, arms, hands | box body, tall can body, spring arm pair, claw hand, magnet hand, drill hand |
| Pattern Circuits (2.7, 3 codes) | antennas, lights | bent-wire antenna with bulb, blinking LED strip, satellite dish |
| Shape Shop (2.8–2.9, 12 codes) | heads, legs, wheels | box head, round dome head, cone head, pogo-spring legs, wheels, clock-face chest dial (2.9G) |
| Sensor Lab (2.10, 4 codes) | eyes, sensors, screens | bottle-cap eyes, goggle eyes, chest screen with a bar graph |
| Coin Bank (2.11, 6 codes) | accessories | coin slot, piggy-bank belly, tool belt, jetpack |

Which achievement unlocks what:

- **Medals (per code and level).** Each code owns a three-part line, one per level it has templates for:
  - bronze (Tinker): the base part (a claw hand)
  - silver (Gear Up): its mate or add-on (a second claw, making a pair)
  - gold (Turbo): a shiny special (a chrome claw with a light)
  Medal slots only exist for levels with templates (`medalTiers`), so a level added later just adds a new part.
- **Effort trophies (12).** Colors, decals, and fun extras: paint cans that unlock a color (robot blue, safety orange, caution yellow), stickers (a lightning bolt, a star, "W" initial plate), a cape, a propeller hat. `first-set` (First Bolt) unlocks a starter kit (box body, box head, two stick arms, wheels) so the build area is never empty after the first build.
- **Workbench Boss trophies (5).** One big set piece each: tank treads (Shape Shop), jetpack (Coin Bank), a giant claw arm (Number Factory), a radar dish (Sensor Lab), a light-up circuit cape (Pattern Circuits).
- **Grand build.** When every part in the catalog is owned, the "Mega Robot" unlocks: a reveal that snaps every part into one big designed robot, plus a crown or trophy base. Witt can switch between his own robot and the Mega Robot. Store `grandAt` so it stays unlocked even if later templates add more parts.

If a medal slot has no designed art yet, it falls back to a generic part from its station's family (a colored gear or bolt sticker), so every trophy id maps to at least one part and a unit test can enforce it.

## Saved layout

One store, `storageKey('robot')` → `wrw-robot`, shaped like the other stores (`version`, `load()` that validates and migrates, `save()` that swallows quota errors):

```ts
interface RobotStore {
  version: 1
  /** Part ids Witt has been shown ("New!" tags, tab dot). Also a ratchet: a seen part stays owned. */
  seen: string[]
  /** Parts on the build area, any order; z decides stacking. */
  placed: PlacedPart[]
  /** ISO time the grand build first unlocked. */
  grandAt?: string
}

interface PlacedPart {
  /** Instance id (crypto.randomUUID()), so a part could be placed twice if that's allowed later. */
  iid: string
  /** Catalog part id, e.g. 'arm-spring'. */
  part: string
  /** Center of the part, 0..1 across the build area's width and height. */
  x: number
  y: number
  /** Stacking order, higher is in front. Renumbered 0..n-1 on save. */
  z: number
  rot?: 0 | 90 | 180 | 270
  flip?: boolean
  /** Socket id it is snapped to, when snap points exist. */
  snap?: string
}
```

- The build area has a fixed aspect ratio (3:4 portrait) and renders as one SVG with a fixed `viewBox`. Coordinates are normalized to it, so a robot built on the phone looks the same on the desktop.
- Each part's size is defined in build-area units in the catalog (e.g. `w: 0.3`), not pixels.
- `load()`: unknown shape → empty store. Clamp `x`/`y` to 0..1, drop entries with non-numbers, renumber `z`. Apply `PART_RENAMES` (old id → new id). Keep placed parts with unknown ids in storage but don't render them, so a later fix can bring them back. A shape change bumps `version` and migrates here, as the other stores do.
- Save on drop (pointerup, keyboard drop, rotate, flip, remove), never on every pointermove.
- Unplaced owned parts live in the tray; the tray is derived (owned − placed), never stored.

## Drag interaction

- Pointer events (`pointerdown`/`pointermove`/`pointerup` with `setPointerCapture`) so one code path handles touch, pen, and mouse. `touch-action: none` on the build area only; the tray and page still scroll.
- Tap-to-place is a first-class path: tap a tray part, and it lands in a sensible spot (its socket, or the center). Dragging from the tray also works.
- Tapping a placed part selects it and shows a small toolbar: rotate, flip, bring to front, back to tray. Each button is at least 44px, with copy in `brand`.
- Parts render at least 44px on their shortest side at 375px; small parts (eyes, decals) get an invisible padded hit area.
- Keyboard: each placed part is a focusable button. Enter or Space picks it up, arrow keys move it (small steps; Shift for big), R rotates, F flips, Delete or Backspace sends it back to the tray, Escape or Enter drops it. An `aria-live` region announces moves ("Spring arm moved up"), copy in `brand`.
- Optional snap points: bodies declare sockets (head, left arm, right arm, legs, top). A part dropped near a socket that fits it snaps in. Makes a tidy robot easy for a 7-year-old without blocking free building. Open question.
- Respect `prefers-reduced-motion`: no snap or wobble animation under reduce.
- Read-aloud: the tray can speak a part's name through `src/utils/speech.ts`.

## Art

- Original SVG parts in Sprocket's style: cardboard boxes with tape strips, bent wire, bottle caps, bolts, springs. Friendly, never scary.
- Colored by CSS tokens (a `--part-*` set, or the `--mascot-*` tokens), never hardcoded hex, so paint unlocks and dark/print modes work. Outlines use `currentColor`.
- Each part is a small component (or SVG string) in `src/components/robot-parts/` with its own `viewBox`, an anchor point, and sockets if it has any.
- Color unlocks either recolor a selected part or are placeable stickers (open question).

## "New part!" moment

- The finish screen (`TrophyUnlocked`) shows parts unlocked by the build: the part's art, its name, and a "Go build" button to the build screen. Copy in `brand` (e.g. "New part! Spring arms", "Beep boop! 2 new parts!").
- The tab bar dot and "New!" tags in the tray use `seen`, exactly like trophies today.

## Edge cases

- **Rule changes never take parts away.** Owned = derived ∪ seen; `grandAt` is kept once set.
- **Renamed part ids.** Avoid renaming. If unavoidable, add `PART_RENAMES` and map in `load()` for both `seen` and `placed`. A renamed id that isn't mapped shows as new again, like trophies.
- **Removed parts.** Keep the id in the catalog as hidden-but-owned, or map it to its replacement. Never silently drop a placed part.
- **Storage cleared.** Parts re-derive from the build log; only the layout is lost and everything shows as new. If `wrw-sessions` is cleared too, everything starts over, the same as today.
- **Corrupt or hand-edited storage.** `load()` validates; bad entries are dropped, the rest kept.
- **Quota full.** Save fails quietly; the layout for this visit still works.
- **Two tabs.** Last write wins. Acceptable.
- **A part with no owner trophy** (catalog typo) is caught by the unit test, not at runtime.

## Test plan

- Unit (`src/__tests__/robot-parts.test.ts`):
  - every trophy id from `allTrophies(hasLevel)` maps to at least one part; part ids are unique; every part's `unlockedBy` is a real trophy id or `'grand'`
  - `ownedParts` is pure and grows as the log grows; seen parts stay owned when a trophy stops deriving
  - `newParts` matches `newTrophies` for a sample log
  - grand build unlocks exactly when every part is owned, and stays with `grandAt`
- Unit (store): empty and garbage storage → empty store; coordinates clamped; `z` renumbered; unknown ids kept but not rendered; `PART_RENAMES` applied; a v1 → v2 migration once one exists.
- E2E (`e2e/robot.spec.ts`, both Playwright projects):
  - seed `wrw-sessions` with builds that earn known trophies; the tray shows the right parts with "New!" tags
  - drag a part from the tray onto the build area with pointer input, reload, and the part is back at the same normalized spot (within a small tolerance of the build area's box)
  - tap-to-place, rotate, flip, and back-to-tray, then reload and check
  - keyboard move on desktop only; no sideways scroll at 375px; add the screen to `a11y.spec.ts` and `tap-targets.spec.ts`
  - finish a build that unlocks a part and see "New part!" on the finish screen

## Open questions for the parent

1. One distinct part per medal is about 129 medal parts plus 17 more. Is a three-part line per code (base, mate, shiny) right, or should some medals share parts?
2. Free building, snap-to-sockets, or both?
3. One robot, or several saved robots Witt can switch between?
4. Can a part be used more than once (two of the same eyes)?
5. Does the Trophy Shelf stay alongside the parts, or go away?
6. Should unearned parts show as gray silhouettes (a goal to chase) or stay hidden (a surprise)?
7. Colors: paint that recolors parts, or stickers?
8. Can Witt name his robot? (The name stays in localStorage only.)
9. Save or print a picture of his robot?
10. What does the grand build look like: a designed Mega Robot reveal, or Witt arranges everything himself?
