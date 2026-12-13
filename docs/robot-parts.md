# Robot parts

Status: **built.** Trophies unlock robot parts, and Witt arranges them into his own robot in the Robot Bay (`#/robot`, the "My Robot" tab). The Trophy Shelf (`#/trophies`) is still there, linked from the bay and the finish screen, as the full list of what's left to earn.

## Decisions (parent, Dec 2026)

- **Pairs unlock one piece at a time.** Arms, legs, eyes, wheels, and shoulder rockets are single pieces, so Witt can mix and match (a claw on one side, a laser on the other). A flip button mirrors any part. Some come again later as a second copy (`arm-claw-2`, `eye-goggle-2`) so he can make a matching pair. The starter kit's two tube legs are the one exception: a robot needs to stand. (This replaces the earlier plan, where silver medals unlocked a part's "mate".)
- **Cool and silly beats realistic.** Made-up gadgets a 7-year-old loves: Rainbow Laser, Tickle Ray, Banana Blaster, Freeze Ray, Lava Fist, Dino Chomper, Octo-Arm, Pizza Launcher, Unicorn Laser Horn, Volcano Pack, Dragon Wings. Cartoon, never realistic weapons.
- **Keep it simple.** One robot, one of each part, free placement (no snap sockets), no robot name, no grand-build reveal.
- **Locked parts show as dark silhouettes** with their name and how to get them, so there's always something to chase.

## How it works

- **Catalog:** `src/data/robot-parts.ts` (pure: no clock, storage, or JSX). `ART` holds each drawing's box size, default ("home") spot, slot, and whether it pairs. `PARTS` lists every part with its art and unlock. Names are in `brand.robot.parts`; drawings are in `src/components/robot/PartArt.tsx`.
- **Unlocks:** First Bolt (the first build, any score) brings an 8-part starter kit. Every other effort trophy and every workbench Boss unlocks one part. Medals unlock parts by **count**, because 129 hand-drawn parts would be too many. The first few medals each bring something, then two or three parts unlock together every 2 to 4 medals, and the last (the Golden Head) comes at 40. That's about one Tinker medal per topic: weeks of practice, not an hour, and not the whole year. (It used to run one part at a time to all 129 medals; the parent found that too long for a 7-year-old.)
- **Derived, not stored:** `ownedParts(sessions, hasLevel, seen)` comes from `earnedTrophyIds` plus the seen list. `newParts` diffs the log with and without the latest build for the finish screen, and `nextMedalParts` drives "2 more medals and you get the Rainbow Laser!".
- **Saved:** `src/store/robot.ts`, key `wrw-robot`, `{ version: 1, seen, placed }`. `placed` is `{ part, x, y, rot, flip }`, with x and y as the part's center from 0 to 1 of the 320 × 400 build area, so a robot looks the same on any screen. The seen list drives "New!" tags and the tab dot, and works as a ratchet: a seen part stays owned even if a rule changes. `parseRobot` validates (it drops bad entries, clamps positions, snaps turns to 45°, and keeps one of each part). Placed parts with ids this version doesn't know are kept in storage, not drawn.
- **Layering** is by slot, not by hand: back (wings, jetpack, cape) behind legs, behind the body, then arms, then the head, then face and chest parts, then shoulder and top parts. Within a slot, the last part touched is in front. Arms sit in front of the body so a weapon dropped on the chest stays in view; their shoulder ends are bolts, so that reads as bolted on. While a part is being dragged it draws on top of everything, then drops back to its slot's layer. There's no Front/Back button on purpose; add one only if a real case needs it.
- **Clear** (next to the parts count) takes every part off after a "Clear your robot?" dialog. Single parts still go back with Put back.

## Interaction

- Tap a part in the parts box: it lands on its home spot (a paired part goes on whichever side has fewer of its slot, mirrored on the left) and is selected. On a phone the build area scrolls back into view.
- Drag a placed part with any pointer (pointer events + `setPointerCapture`; `touch-action: none` on the build area only). The layout saves on drop, never on every move. A part's center can't leave the build area.
- The selected part gets a toolbar: Flip, Turn (45°), Put back. Keyboard: Tab to a part, arrow keys move it (Shift for bigger steps), F flips, R turns, Delete or Backspace puts it back, Escape deselects.
- Small parts get an invisible grab box of at least 46 canvas units (about 49px on a phone). Back and body parts are grabbed by their drawing only, so a big pair of wings doesn't swallow taps on empty space.
- Animations (blinking LEDs, spinning saw and gear, propeller, flicker on flames, the drop-in when a part is added) are CSS in `index.css` and stop under `prefers-reduced-motion`.

## Adding a part

1. Draw it in `PartArt.tsx`, centered on (0, 0) in canvas units, using tokens (`--mascot-*`, `--part-*`, `--strand-*`). Arms reach right from a shoulder at their left edge.
2. Add its box, slot, and home spot to `ART`, and a `PARTS` entry with an unlock. Medal parts stay in order of count, at most three to a count, and no higher than 40; `robot-parts.test.ts` checks this.
3. Name it in `brand.robot.parts`.
4. Look at it in the parts box and on a robot at 375px and desktop width.

Never rename or remove a shipped part id: the saved layout and seen list are keyed by it. If one must change, map old to new in `parseRobot` and bump the store version.
