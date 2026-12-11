/**
 * All kid-facing branding and copy lives here.
 * A theming pass should only need to edit this file (copy) and src/index.css (colors).
 *
 * Concept: a robot WORKSHOP. A problem is a "part", a 10-problem set is a "build", strands are
 * "workbenches" (stations), and a best score is a "best build". Mascot: Sprocket, an original robot built
 * from a cardboard box (src/components/Mascot.tsx). The reader is 7, so lines are short, words are
 * simple, and nothing ever shames a miss. Robot sounds (Beep boop! Bzzt!) are welcome.
 */
import type { AnswerFormat, Difficulty } from '../templates/types'
import type { BreakId } from '../data/pacing'
import type { EffortId } from '../data/trophies'

export const brand = {
  kidName: 'Witten',
  kidNickname: 'Witt',
  siteName: "Witt's Robo Works",
  gradeLabel: 'Grade 2 TEKS',
  tagline: 'Pick a workbench. Build with numbers. Beep boop!',

  mascot: {
    name: 'Sprocket',
    /** Alt text for the mascot illustration. */
    alt: 'Sprocket, a friendly robot made from a cardboard box, with bottle-cap eyes, a wire antenna, a spring arm, and a claw',
  },

  school: {
    name: 'River Place Elementary',
  },

  /** Prefix for every localStorage key so this app never collides with sibling apps on the same origin. */
  storagePrefix: 'wrw-',

  /** Landing page headline; one is picked at random per visit. */
  greetings: [
    'Beep boop! Hi, Witt!',
    'Witt is in the workshop!',
    'Ready to build, Witt?',
    'Gears on. Let’s go!',
    'Sprocket saved you a seat, Witt.',
    'Grab a box. Grab a number. Build!',
    'Power up, Witt!',
    'Today we build big!',
    'Bzzt! Robot brain: ON.',
    'Hi, Witt! Sprocket missed you.',
    'Let’s make some number robots.',
    'Tools out, Witt!',
    'The workshop is open!',
    'Boop! Time to tinker.',
    'Witt, the master builder!',
    'New parts are in. Let’s build!',
    'Gears turning. Brain turning!',
    'Welcome back, robot maker!',
    'Witt + numbers = robots!',
    'Charge up, Witt. Let’s build!',
  ],

  /** Shown in the feedback banner after a correct answer. */
  correctMessages: [
    'Beep boop! Yes!',
    'You got it, Witt!',
    'Bolted on tight!',
    'Gears turning! Nice!',
    'Ding! Right!',
    'Zap! That part fits!',
    'Robot high five!',
    'Click! Perfect fit.',
    'Super build, Witt!',
    'Boop boop! Correct!',
    'That part works!',
    'Power up!',
    'Whirr! You did it!',
    'Snap! It fits.',
    'Great building!',
    'Sprocket is dancing!',
    'Lights on! Right!',
    'Yes! Nice and tight.',
    'You fixed it fast!',
    'Woo-hoo! Right part!',
  ],

  /** Shown in the feedback banner after a wrong answer. Always kind. */
  wrongMessages: [
    'Bzzt! Not quite.',
    'Oops! Let’s look.',
    'Almost, Witt!',
    'That’s okay. Robots wobble too.',
    'Good try! Let’s see.',
    'Hmm. Let’s fix it.',
    'Wobbly part. You’ll get the next one!',
    'Beep? Let’s check.',
    'Nice try, builder!',
    'Close! Take a peek.',
    'Every robot needs a fix.',
    'Oops! Sprocket does that too.',
    'Not this time. Keep building!',
    'Mistakes help us build.',
    'No worries, Witt!',
  ],

  /** End-of-build messages by score band. */
  sessionComplete: {
    perfect: [
      'Perfect build! 10 for 10!',
      'Every part fits! Beep boop!',
      'Wow, Witt! A perfect robot!',
      'Sprocket’s lights are blinking for you!',
    ],
    good: [
      'Great build, Witt!',
      'Almost perfect! Gears turning!',
      'Strong robot! Nice work.',
      'Sprocket gives you a high five!',
    ],
    mid: [
      'Good build! Want to try again?',
      'Your robot is coming together!',
      'Nice work, Witt. Keep building!',
    ],
    rough: [
      'Tricky build! That’s how we learn.',
      'Every robot needs fixes. Try again?',
      'Good try, Witt. Let’s build more!',
      'Wobbly today. Stronger next time!',
    ],
  },

  difficultyLabels: {
    easy: 'Tinker',
    medium: 'Gear Up',
    hard: 'Turbo',
  } satisfies Record<Difficulty, string>,

  /** Workshop "workbench" names for each TEKS strand id. The official strand name shows underneath. */
  stations: {
    1: 'Number Factory',
    2: 'Pattern Circuits',
    3: 'Shape Shop',
    4: 'Sensor Lab',
    5: 'Coin Bank',
  } as Record<number, string>,

  /**
   * Hint shown above the answer box, by answer format. Money answers go through parseMoney
   * (src/templates/validator.ts), which takes "0.75" or "$0.75" but not "75¢".
   */
  answerFormatHints: {
    integer: 'Type a number.',
    money: 'Type money, like $0.75',
    'multiple-choice': 'Tap your answer. Then tap Check.',
  } as Partial<Record<AnswerFormat, string>>,

  ui: {
    navHome: 'Workshop',
    navHistory: 'Build Log',
    /** Phone tab bar: four tabs share the width, so the short label. */
    navHistoryShort: 'Log',
    navWeakSpots: 'Fix-It',
    navLabel: 'Main',
    homeLinkLabel: "Witt's Robo Works home",
    allStrands: 'All workbenches',
    stationsTitle: 'Pick a workbench',
    strandNotFound: 'Hmm. That workbench isn’t here.',
    teksLabel: 'TEKS',
    topicCount: (practiced: number, total: number) => `${practiced} of ${total} parts tried`,
    stationSoon: 'Sprocket is still building this bench.',
    topicGo: 'Go',
    topicSoon: 'Soon',
    answerPlaceholder: 'Your answer',
    answerAriaLabel: 'Your answer',
    submitLabel: 'Check',
    choicesGroupLabel: 'Answer choices',
    /** Keyboard tip under the answer buttons (shown only with a mouse/keyboard), e.g. "A, B, C, or D". */
    choiceKeysTip: (letters: string) => `Tip: press ${letters} on your keyboard.`,
    hintButton: 'Ask Sprocket',
    hintTitle: 'Sprocket says:',
    nextLabel: 'Next part',
    finishLabel: 'Finish build',
    restartLabel: 'Build again',
    backToStation: 'Back to workbench',
    repProgress: (n: number, total: number) => `Part ${n} of ${total}`,
    onFire: (n: number) => `${n} in a row! Full power! ⚡`,
    youSaid: 'You said',
    answerWas: 'Answer:',
    sessionCompleteTitle: 'Build complete!',
    newPr: 'New best build!',
    prLabel: (best: number, total: number) => `Your best build: ${best}/${total}`,
    checkWorkTitle: 'How it works',
    comingSoon: 'Sprocket is still making this one. Check back soon!',
    noProblemsAtDifficulty: 'No parts at this level yet. Try another one.',
    difficultyGroupLabel: 'Pick a level',
    heroWorkouts: (n: number) => (n === 1 ? '1 build done' : `${n} builds done`),
    heroStreak: (n: number) => `${n}-day streak ⚡`,
    heroContinue: 'Keep building:',
    historyTitle: 'Build Log',
    historyEmpty: 'No builds yet.',
    historyEmptyCta: 'Start building!',
    historyCols: { date: 'Date', topic: 'Part', level: 'Level', score: 'Score', accuracy: 'Right' },
    weakSpotsTitle: 'Fix-It',
    weakSpotsIntro: 'These parts need a fix. A few more tries will tighten them up.',
    weakSpotsEmpty: 'Nothing to fix yet!',
    weakSpotsEmptySub: 'Do a few builds. Tricky parts will show up here.',
    weakSpotsCta: 'Fix it',
    weakSpotsStats: (errors: number, seen: number) => `Missed ${errors} of ${seen}`,
    printLabel: 'Print',
    printWorksheetLabel: 'Print a worksheet',
    printNotAvailable: (code: string) => `No problems for ${code} yet.`,
    printName: 'Name:',
    printDate: 'Date:',
    printProblems: (n: number) => `${n} problems`,
    answerKeyTitle: 'Answer Key',
    backToPractice: 'Back to practice',
    footer: 'Built for Witt at River Place.',
  },

  /** "Read it to me" buttons (src/components/SpeakButton.tsx). */
  speak: {
    label: 'Read it to me',
    stopLabel: 'Stop reading',
    /** Names for the icon-only speaker buttons, so each says what it reads. */
    aria: {
      hint: 'Read Sprocket’s hint to me',
      solution: 'Read how it works to me',
    },
  },

  /** "What we're doing in class" copy. Module data and dates live in src/data/pacing.ts. */
  pacing: {
    eyebrow: 'This week in class',
    eyebrowBeforeYear: 'First up in 2nd grade',
    eyebrowBreak: {
      fall: 'After fall break',
      winter: 'After winter break',
      spring: 'After spring break',
    } satisfies Record<BreakId, string>,
    moduleLabel: (n: number) => `Unit ${n}`,
    /** Label for a review block (a module with `review: true`) in place of "Unit N". */
    reviewLabel: 'Tune-up',
    wrappingUp: 'Wrapping up',
    /** One short line per module id (Amplify Desmos Math Texas, Grade 2; 8 is the review block). */
    moduleBlurbs: {
      1: 'Graphs, adding and taking away, and saving money.',
      2: 'Coins, plus adding and taking away up to 100.',
      3: 'Measure things in inches, feet, and centimeters.',
      4: 'Big numbers up to 1,200. Which one is more?',
      5: 'Shapes, halves and fourths, and telling time.',
      6: 'Add and take away up to 1,000.',
      7: 'Odd and even, equal groups, and counting squares.',
      8: 'All the power parts, one more time!',
    } as Record<number, string>,
    quickStartLabel: 'Build what your class is building:',
    showMore: (n: number) => `Show ${n} more`,
    showFewer: 'Show fewer',
    upNext: 'Up next:',
    startsAround: (date: Date) =>
      `around ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`,
    footnote: 'Estimated from the Leander ISD calendar',
    badgeNow: 'In class now',
    badgeNext: 'Coming up',
  },

  /** Topic badge for key skills (`readiness: true`: the ones next year's math is built on). */
  keySkill: {
    badge: '★ Power part',
    label: 'Power part: a big one for next year',
  },

  /** End-of-build "next move" card: a plain level ladder. */
  nextMove: {
    title: 'Next build',
    up: (level: string) => `Level up to ${level}`,
    upSub: 'Beep boop! You built that fast. Try bigger parts!',
    down: (level: string) => `Try ${level}`,
    downSub: 'Smaller parts first. Then build back up!',
  },

  /** Trophy Case (src/data/trophies.ts). Nothing here can be lost, so no copy talks about losing. */
  trophies: {
    nav: 'Trophies',
    navNew: (n: number) => `${n} new`,
    title: 'Trophy Shelf',
    intro: 'Every build can win something. Collect them all!',
    count: (earned: number, total: number) => `${earned} of ${total} trophies`,
    heroChip: (n: number) => (n === 1 ? '🏆 1 trophy' : `🏆 ${n} trophies`),
    newTag: 'New!',
    earned: 'earned',
    notYet: 'not yet',
    bigWinsTitle: 'Big wins',
    medalsTitle: 'Medals',
    medalsIntro: 'Get 8 or more right in a build to win a medal.',
    tierNames: { bronze: 'Bronze', silver: 'Silver', gold: 'Gold' },
    /** Legend, by tier: the level that earns it. */
    tierRule: (level: string) => `8+ on ${level}`,
    stationCount: (earned: number, total: number) => `${earned} of ${total}`,
    medalName: (tier: string, title: string) => `${tier} medal: ${title}`,
    championName: (station: string) => `${station} Boss`,
    championClue: (station: string) => `Win a bronze on every part in ${station}.`,
    effort: {
      'first-set': { name: 'First Bolt', clue: 'Finish your first build.' },
      'sets-10': { name: 'Busy Builder', clue: 'Finish 10 builds.' },
      'sets-25': { name: 'Gear Head', clue: 'Finish 25 builds.' },
      'sets-50': { name: 'Robot Pro', clue: 'Finish 50 builds.' },
      'sets-100': { name: 'Mega Machine', clue: 'Finish 100 builds.' },
      perfect: { name: 'Perfect Robot', clue: 'Get 10 out of 10 in a build.' },
      'perfect-solo': { name: 'Solo Builder', clue: 'Get 10 out of 10 without asking Sprocket.' },
      'beast-try': { name: 'Turbo Charged', clue: 'Finish a Turbo build. Any score counts!' },
      comeback: { name: 'Fixed It!', clue: 'Get 8 or more on a part where you once got 5 or less.' },
      'week-3': { name: 'Three-Day Tinkerer', clue: 'Build on 3 different days in one week.' },
      'week-5': { name: 'Five-Day Factory', clue: 'Build on 5 different days in one week.' },
      explorer: { name: 'Workshop Explorer', clue: 'Finish a build at all 5 workbenches.' },
    } satisfies Record<EffortId, { name: string; clue: string }>,
    /** Finish screen. */
    unlockedTitle: (n: number) => (n === 1 ? 'Trophy unlocked!' : `${n} trophies unlocked!`),
    seeCase: 'See your Trophy Shelf',
  },
}

export type Brand = typeof brand

/** Pick a random item from a message array. */
export function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

/** Namespaced localStorage key, e.g. storageKey('progress') -> 'wrw-progress'. */
export function storageKey(name: string): string {
  return `${brand.storagePrefix}${name}`
}
