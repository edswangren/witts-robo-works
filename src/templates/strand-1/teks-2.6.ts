import type { ProblemTemplate } from '../types'
import { randInt } from '../../utils/math'
import { groupPanels, groupsDrawing, groupsFigure, shareFigure, type GroupContainer, type GroupItem } from '../../utils/svg-parts'
import { mc, pick, pickNames, plural, repeatedSum, shuffle, skipCount, tpl, type ProblemParts } from '../../utils/groups-helpers'

// 2.6 Equal groups (multiplication and division concepts): 2.6A–2.6B, both key skills.
// Grade 2 has no × or ÷: joining equal groups is repeated addition, and sharing is making equal groups.

// ---------------------------------------------------------------------------
// Contexts
// ---------------------------------------------------------------------------

interface Ctx {
  /** "bolt" / "bolts" */
  one: string
  many: string
  /** "box" / "boxes" */
  gOne: string
  gMany: string
  item: GroupItem
  container: GroupContainer
}

/** Contexts that have a picture. Robots carry wheels (2..6 each); the others hold up to 10. */
const PICTURED: Ctx[] = [
  { one: 'bolt', many: 'bolts', gOne: 'box', gMany: 'boxes', item: 'bolt', container: 'box' },
  { one: 'gear', many: 'gears', gOne: 'bag', gMany: 'bags', item: 'gear', container: 'ring' },
  { one: 'battery', many: 'batteries', gOne: 'pack', gMany: 'packs', item: 'battery', container: 'box' },
  { one: 'marble', many: 'marbles', gOne: 'cup', gMany: 'cups', item: 'dot', container: 'ring' },
]
const ROBOTS: Ctx = { one: 'wheel', many: 'wheels', gOne: 'robot', gMany: 'robots', item: 'wheel', container: 'robot' }

/** Word-problem contexts (no picture). `prep` is how things go in a group ("into 3 boxes", "onto 3 plates"); max = most per group. */
interface Story {
  one: string
  many: string
  gOne: string
  gMany: string
  prep: 'into' | 'onto'
  max: number
}
const STORIES: Story[] = [
  { one: 'bolt', many: 'bolts', gOne: 'box', gMany: 'boxes', prep: 'into', max: 10 },
  { one: 'wheel', many: 'wheels', gOne: 'robot', gMany: 'robots', prep: 'onto', max: 6 },
  { one: 'leg', many: 'legs', gOne: 'robot', gMany: 'robots', prep: 'onto', max: 6 },
  { one: 'button', many: 'buttons', gOne: 'robot', gMany: 'robots', prep: 'onto', max: 10 },
  { one: 'battery', many: 'batteries', gOne: 'pack', gMany: 'packs', prep: 'into', max: 8 },
  { one: 'brick', many: 'bricks', gOne: 'bag', gMany: 'bags', prep: 'into', max: 10 },
  { one: 'crayon', many: 'crayons', gOne: 'box', gMany: 'boxes', prep: 'into', max: 8 },
  { one: 'cracker', many: 'crackers', gOne: 'plate', gMany: 'plates', prep: 'onto', max: 10 },
  { one: 'sticker', many: 'stickers', gOne: 'page', gMany: 'pages', prep: 'onto', max: 10 },
  { one: 'wire', many: 'wires', gOne: 'bundle', gMany: 'bundles', prep: 'into', max: 10 },
]
/** Contexts where "shares N things equally into G groups" makes sense (not robots). */
const SHARE_STORIES = STORIES.filter((x) => x.gOne !== 'robot')

const pictured = () => pick(PICTURED)

/** "Each box has 4 bolts." / "Each robot has 4 wheels." */
const eachHas = (c: { one: string; many: string; gOne: string }, e: number) => `Each ${c.gOne} has ${plural(e, c.one, c.many)}.`

// ---------------------------------------------------------------------------
// 2.6A Join equal groups (key skill)
// ---------------------------------------------------------------------------

function inAllProblem(c: Ctx, g: number, e: number): ProblemParts {
  const total = g * e
  const name = pickNames(1)[0]
  return {
    questionText: `${name} has ${g} ${c.gMany}. ${eachHas(c, e)} How many ${c.many} in all?`,
    correctAnswer: String(total),
    figureSvg: groupsFigure({
      counts: Array(g).fill(e), item: c.item, container: c.container,
      ariaLabel: `${g} ${c.gMany}, each with ${plural(e, c.one, c.many)}`,
    }),
    hint: `Add ${e} for each ${c.gOne}.`,
    checkWork: `${repeatedSum(g, e)} = ${total}. There are ${total} ${c.many} in all.`,
  }
}

function boxesInAllEasy(): ProblemParts {
  return inAllProblem(pictured(), randInt(2, 4), randInt(2, 5))
}

function robotWheelsEasy(): ProblemParts {
  return inAllProblem(ROBOTS, randInt(2, 4), pick([2, 3, 4, 4]))
}

function whichSumMedium(): ProblemParts {
  const c = pictured()
  const g = randInt(3, 5)
  const e = randInt(2, 6)
  const correct = repeatedSum(g, e)
  const cands = [
    `${g} + ${e}`, // added the number of groups and the group size
    repeatedSum(g - 1, e), // missed a group
    repeatedSum(g + 1, e), // counted a group twice
    repeatedSum(g, e + 1), // miscounted one group
  ]
  const wrong = shuffle([...new Set(cands)].filter((x) => x !== correct && x !== repeatedSum(e, g))).slice(0, 3)
  return {
    questionText: `Which shows how to find all the ${c.many}?`,
    ...mc(correct, wrong),
    figureSvg: groupsFigure({
      counts: Array(g).fill(e), item: c.item, container: c.container,
      ariaLabel: `${g} ${c.gMany}, each with ${plural(e, c.one, c.many)}`,
    }),
    hint: `Count the ${c.gMany}. Count the ${c.many} in one ${c.gOne}.`,
    checkWork: `There are ${g} ${c.gMany} with ${e} in each. Add ${e} for each ${c.gOne}: ${correct} = ${g * e}.`,
  }
}

function storyMedium(): ProblemParts {
  const s = pick(STORIES)
  const g = randInt(3, 5)
  const e = randInt(2, Math.min(s.max, Math.floor(50 / g)))
  const name = pickNames(1)[0]
  const total = g * e
  return {
    questionText: `${name} has ${g} ${s.gMany}. ${eachHas(s, e)} How many ${s.many} in all?`,
    correctAnswer: String(total),
    hint: `Add ${e} again for each ${s.gOne}. Count on: ${e}, ${2 * e}, and keep going.`,
    checkWork: `${repeatedSum(g, e)} = ${total}. ${name} has ${total} ${s.many}.`,
  }
}

/** Panels: which picture shows g groups of e? Distractors: e groups of g, unequal groups, wrong group size. */
function groupsOfMedium(): ProblemParts {
  const g = randInt(2, 4)
  let e = randInt(2, 5)
  if (g === e) e = e === 5 ? 4 : e + 1
  const c = pick(PICTURED)
  const unequal = Array(g).fill(e)
  unequal[0] = e + 1
  unequal[g - 1] = e - 1
  const draw = (counts: number[]) => groupsDrawing({ counts, item: c.item, container: c.container, perRow: counts.length > 4 ? 3 : 2 })
  const wrong = [
    Array(e).fill(g), // swapped: e groups of g
    unequal, // right number of groups, not equal
    Array(g).fill(e === 2 ? 3 : e - 1), // right number of groups, wrong size
  ]
  const items = shuffle([{ counts: Array(g).fill(e) as number[], ok: true }, ...wrong.map((counts) => ({ counts, ok: false }))])
  const letter = 'ABCD'[items.findIndex((x) => x.ok)]
  return {
    questionText: `Which picture shows ${g} groups of ${e}?`,
    correctAnswer: letter,
    choices: ['A', 'B', 'C', 'D'],
    figureSvg: groupPanels(items.map((x) => draw(x.counts)), `Four pictures of ${c.many} in ${c.gMany}, labeled A to D`),
    hint: `Look for ${g} ${c.gMany}. Each one needs exactly ${e} ${c.many}.`,
    checkWork: `Picture ${letter} has ${g} ${c.gMany} with ${e} in each. That is ${g} groups of ${e}: ${repeatedSum(g, e)} = ${g * e}.`,
  }
}

function twoStepHard(): ProblemParts {
  const s = pick(SHARE_STORIES)
  const g = randInt(3, 5)
  const e = randInt(3, Math.min(s.max, Math.floor(40 / g)))
  const total = g * e
  const name = pickNames(1)[0]
  if (Math.random() < 0.5) {
    const more = randInt(2, 9)
    return {
      questionText: `${name} has ${g} ${s.gMany}. ${eachHas(s, e)} Then ${name} gets ${more} more ${s.many}. How many ${s.many} now?`,
      correctAnswer: String(total + more),
      hint: `First find all the ${s.many} in the ${s.gMany}. Then add ${more}.`,
      checkWork: `${repeatedSum(g, e)} = ${total}. ${total} + ${more} = ${total + more}.`,
    }
  }
  const used = randInt(2, Math.min(9, total - 2))
  return {
    questionText: `${name} has ${g} ${s.gMany}. ${eachHas(s, e)} ${name} uses ${used} ${s.many}. How many ${s.many} are left?`,
    correctAnswer: String(total - used),
    hint: `First find all the ${s.many}. Then take away ${used}.`,
    checkWork: `${repeatedSum(g, e)} = ${total}. ${total} − ${used} = ${total - used}.`,
  }
}

function skipCountHard(): ProblemParts {
  const [g, each] = pick<[number, number]>([
    [randInt(5, 9), 5], [randInt(4, 5), 10], [randInt(6, 9), 2], [randInt(5, 6), 4], [randInt(5, 7), 3],
  ])
  const s = pick(STORIES.filter((x) => x.max >= each))
  const total = g * each
  const name = pickNames(1)[0]
  return {
    questionText: `${name} has ${g} ${s.gMany}. ${eachHas(s, each)} How many ${s.many} in all?`,
    correctAnswer: String(total),
    hint: `Count by ${each}s, one count for each ${s.gOne}: ${each}, ${2 * each}, and keep going.`,
    checkWork: `Count by ${each}s, once for each ${s.gOne}: ${skipCount(g, each)}. There are ${total} ${s.many}.`,
  }
}

// ---------------------------------------------------------------------------
// 2.6B Share into equal groups (key skill)
// ---------------------------------------------------------------------------

function shareBoxesEasy(): ProblemParts {
  const c = pick(PICTURED.filter((x) => x.container === 'box'))
  const g = randInt(2, 3)
  const e = randInt(2, 5)
  const total = g * e
  const name = pickNames(1)[0]
  return {
    questionText: `${name} shares ${total} ${c.many} into ${g} ${c.gMany}. Each ${c.gOne} gets the same. How many in each ${c.gOne}?`,
    correctAnswer: String(e),
    figureSvg: shareFigure({ total, item: c.item, boxes: g, ariaLabel: `${total} ${c.many} and ${g} empty ${c.gMany}` }),
    hint: `Put 1 in each ${c.gOne}. Keep going until all the ${c.many} are used.`,
    checkWork: `${repeatedSum(g, e)} = ${total}. Each ${c.gOne} gets ${e} ${c.many}.`,
  }
}

function howManyGroupsEasy(): ProblemParts {
  const robots = Math.random() < 0.5
  const e = robots ? pick([2, 3, 4]) : pick([2, 3, 4, 5])
  const g = randInt(2, robots ? 4 : Math.min(5, Math.floor(20 / e)))
  const total = g * e
  const name = pickNames(1)[0]
  if (robots) {
    return {
      questionText: `${name} has ${total} wheels. Each robot needs ${e} wheels. How many robots can ${name} build?`,
      correctAnswer: String(g),
      figureSvg: shareFigure({ total, item: 'wheel', ariaLabel: `${total} wheels` }),
      hint: `Make groups of ${e} wheels. Count the groups.`,
      checkWork: `${repeatedSum(g, e)} = ${total}. That is ${g} groups of ${e}, so ${g} robots.`,
    }
  }
  const c = pick(PICTURED)
  return {
    questionText: `${name} puts ${total} ${c.many} into ${c.gMany}. ${eachHas(c, e).replace('has', 'gets')} How many ${c.gMany} does ${name} fill?`,
    correctAnswer: String(g),
    figureSvg: shareFigure({ total, item: c.item, ariaLabel: `${total} ${c.many}` }),
    hint: `Make groups of ${e}. Count the groups.`,
    checkWork: `${repeatedSum(g, e)} = ${total}. That is ${g} groups of ${e}, so ${g} ${c.gMany}.`,
  }
}

function shareStoryMedium(): ProblemParts {
  const partitive = Math.random() < 0.5
  const s = pick(partitive ? SHARE_STORIES : STORIES)
  const g = randInt(2, 5)
  const e = randInt(2, Math.min(s.max, Math.floor(40 / g)))
  const total = g * e
  const name = pickNames(1)[0]
  if (partitive) {
    return {
      questionText: `${name} shares ${total} ${s.many} equally ${s.prep} ${g} ${s.gMany}. How many ${s.many} go in each ${s.gOne}?`,
      correctAnswer: String(e),
      hint: `Give 1 to each ${s.gOne}, again and again, until none are left.`,
      checkWork: `${repeatedSum(g, e)} = ${total}. Each ${s.gOne} gets ${e}.`,
    }
  }
  return {
    questionText: `${name} has ${total} ${s.many}. ${name} puts ${e} ${s.prep === 'onto' ? 'on' : 'in'} each ${s.gOne}. How many ${s.gMany} does ${name} need?`,
    correctAnswer: String(g),
    hint: `Take away ${e} at a time. Count the groups.`,
    checkWork: `${repeatedSum(g, e)} = ${total}. That is ${g} groups of ${e}, so ${g} ${s.gMany}.`,
  }
}

/** "4, 4, 4" */
const list = (xs: number[]) => xs.join(', ')

function fairShareMedium(): ProblemParts {
  const s = pick(SHARE_STORIES)
  const g = randInt(2, 4)
  const e = randInt(2, 6)
  const total = g * e
  const name = pickNames(1)[0]
  const equal = Array(g).fill(e)
  const unequal = [...equal]
  unequal[0] = e + 1
  unequal[g - 1] = e - 1
  const cands = [
    list(unequal), // right total, not equal
    total % (g + 1) === 0 ? list(Array(g + 1).fill(total / (g + 1))) : list(Array(g + 1).fill(e)), // wrong number of groups
    list(Array(g).fill(e + 1)), // equal, but too many in all
  ]
  return {
    questionText: `${name} shares ${total} ${s.many} equally ${s.prep} ${g} ${s.gMany}. Which shows how many each ${s.gOne} gets?`,
    ...mc(list(equal), cands),
    hint: `You need ${g} numbers that are all the same and add to ${total}.`,
    checkWork: `${repeatedSum(g, e)} = ${total}, and each ${s.gOne} gets the same. So it is ${list(equal)}.`,
  }
}

function sharePictureHard(): ProblemParts {
  const c = pick(PICTURED)
  const g = randInt(2, 4)
  const e = randInt(2, 5)
  const total = g * e
  const unequal = Array(g).fill(e)
  unequal[0] = e + 1
  unequal[g - 1] = e - 1
  const wrongGroups = total % (g + 1) === 0 && total / (g + 1) >= 1 ? Array(g + 1).fill(total / (g + 1)) : Array(g + 1).fill(e)
  const wrong = [unequal, wrongGroups, Array(g).fill(e === 2 ? 3 : e - 1)]
  const items = shuffle([{ counts: Array(g).fill(e) as number[], ok: true }, ...wrong.map((counts) => ({ counts, ok: false }))])
  const letter = 'ABCD'[items.findIndex((x) => x.ok)]
  return {
    questionText: `Which picture shows ${total} ${c.many} shared equally into ${g} ${c.gMany}?`,
    correctAnswer: letter,
    choices: ['A', 'B', 'C', 'D'],
    figureSvg: groupPanels(
      items.map((x) => groupsDrawing({ counts: x.counts, item: c.item, container: c.container, perRow: x.counts.length > 4 ? 3 : 2 })),
      `Four pictures of ${c.many} in ${c.gMany}, labeled A to D`,
    ),
    hint: `Look for ${g} ${c.gMany} with the same number in each. Then check that there are ${total} in all.`,
    checkWork: `Picture ${letter} has ${g} ${c.gMany} with ${e} in each. ${repeatedSum(g, e)} = ${total}.`,
  }
}

/** Totals with two different ways to make equal groups (bags x per bag, then boxes to share into). */
function bagsThenShareHard(): ProblemParts {
  const s = pick(SHARE_STORIES.filter((x) => x.gOne !== 'bag'))
  const options: [number, number, number][] = [] // [bags, per bag, boxes]
  for (let bags = 2; bags <= 4; bags++) {
    for (let per = 2; per <= 10; per++) {
      const total = bags * per
      if (total > 40) continue
      for (let boxes = 2; boxes <= 5; boxes++) if (boxes !== bags && total % boxes === 0 && total / boxes <= 10) options.push([bags, per, boxes])
    }
  }
  const [bags, per, boxes] = pick(options)
  const total = bags * per
  const each = total / boxes
  const name = pickNames(1)[0]
  return {
    questionText: `${name} has ${bags} bags with ${per} ${s.many} in each. ${name} shares all of them equally ${s.prep} ${boxes} ${s.gMany}. How many ${s.prep === 'onto' ? 'on' : 'in'} each ${s.gOne}?`,
    correctAnswer: String(each),
    hint: `First find how many ${s.many} in all. Then share them into ${boxes} equal groups.`,
    checkWork: `${repeatedSum(bags, per)} = ${total}. Share ${total} into ${boxes} equal groups: ${repeatedSum(boxes, each)} = ${total}. ${each} in each.`,
  }
}

function shareThenGiveHard(): ProblemParts {
  const s = pick(SHARE_STORIES)
  const g = randInt(3, 5)
  const e = randInt(2, Math.min(s.max, Math.floor(40 / g)))
  const total = g * e
  const name = pickNames(1)[0]
  return {
    questionText: `${name} shares ${total} ${s.many} equally ${s.prep} ${g} ${s.gMany}. ${name} gives away 1 ${s.gOne}. How many ${s.many} are left?`,
    correctAnswer: String(total - e),
    hint: `First find how many ${s.many} are in one ${s.gOne}.`,
    checkWork: `${repeatedSum(g, e)} = ${total}, so each ${s.gOne} has ${e}. ${total} − ${e} = ${total - e}.`,
  }
}

export const teks26Templates: ProblemTemplate[] = [
  tpl('2.6A-boxes-in-all-easy', '2.6A', 'Equal groups: how many in all?', 'easy', 'integer', boxesInAllEasy),
  tpl('2.6A-robot-wheels-easy', '2.6A', 'Robot wheels in all', 'easy', 'integer', robotWheelsEasy),
  tpl('2.6A-which-sum-medium', '2.6A', 'Which adding matches?', 'medium', 'multiple-choice', whichSumMedium),
  tpl('2.6A-story-medium', '2.6A', 'Equal groups story', 'medium', 'integer', storyMedium),
  tpl('2.6A-groups-of-medium', '2.6A', 'Find the groups picture', 'medium', 'multiple-choice', groupsOfMedium),
  tpl('2.6A-two-step-hard', '2.6A', 'Equal groups, then add or take away', 'hard', 'integer', twoStepHard),
  tpl('2.6A-skip-count-hard', '2.6A', 'Lots of equal groups', 'hard', 'integer', skipCountHard),

  tpl('2.6B-share-boxes-easy', '2.6B', 'Share into boxes', 'easy', 'integer', shareBoxesEasy),
  tpl('2.6B-how-many-groups-easy', '2.6B', 'How many groups?', 'easy', 'integer', howManyGroupsEasy),
  tpl('2.6B-share-story-medium', '2.6B', 'Sharing story', 'medium', 'integer', shareStoryMedium),
  tpl('2.6B-fair-share-medium', '2.6B', 'Which share is fair?', 'medium', 'multiple-choice', fairShareMedium),
  tpl('2.6B-share-picture-hard', '2.6B', 'Find the fair-share picture', 'hard', 'multiple-choice', sharePictureHard),
  tpl('2.6B-bags-then-share-hard', '2.6B', 'Put together, then share', 'hard', 'integer', bagsThenShareHard),
  tpl('2.6B-share-then-give-hard', '2.6B', 'Share, then give away', 'hard', 'integer', shareThenGiveHard),
]
