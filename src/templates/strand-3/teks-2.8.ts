import type { ProblemTemplate } from '../types'
import { randInt } from '../../utils/math'
import { type ProblemParts, makeTemplate, multipleChoice, panelChoice, pick, sample, shuffle } from '../../utils/strand3-helpers'
import { type Drawing, panels } from '../../utils/svg-geometry'
import { type SP, drawingFigure, regularPolygon, shapeDrawing, shapeFigure, shapeGrid } from '../../utils/svg-shapes'
import {
  type NetKind,
  type RobotParts,
  type SolidKind,
  cubeStackDrawing,
  netDrawing,
  robotCounts,
  robotFigure,
  solidDrawing,
  solidFigure,
  solidsRow,
} from '../../utils/svg-solids'
import { NAMED_SIDES, NAMES, anyPolygon, plural, polyName, randomConvex, randomNonPolygon, randomQuad, withArticle } from '../../utils/shape-helpers'

// 2.8A — make 2-D shapes from attributes (sides, vertices), examples and non-examples
// 2.8B — sort 3-D solids (sphere, cone, cylinder, rectangular prism, cube, triangular prism) by attributes
// 2.8C — classify and sort polygons with 12 or fewer sides by sides and vertices (key skill)
// 2.8D — compose 2-D shapes and 3-D solids
// 2.8E — decompose 2-D shapes and name the parts

const T = makeTemplate
const who = () => pick(NAMES)
const LETTERS = ['A', 'B', 'C', 'D'] as const
const S3 = Math.sqrt(3)

/** "1, 2, 3, 4, 5" */
const countUp = (n: number) => Array.from({ length: n }, (_, i) => i + 1).join(', ')

// ---------------------------------------------------------------------------
// Figure helpers
// ---------------------------------------------------------------------------

/** One big shape. */
function bigShape(pts: readonly SP[], ariaLabel = 'A shape', dots = false): string {
  return shapeFigure({ polys: [pts], dots: dots ? pts : undefined, maxW: 300, maxH: 170, maxUnit: 85, ariaLabel })
}

/** A shape sized for a lettered panel (A–D). */
function cell(pts: readonly SP[]): Drawing {
  return shapeDrawing({ polys: [pts], maxW: 150, maxH: 116, maxUnit: 60 })
}

/** A shape sized for a 3-across grid. */
function small(pts: readonly SP[]): Drawing {
  return shapeDrawing({ polys: [pts], maxW: 104, maxH: 92, maxUnit: 46, margin: 6 })
}

const fourPanels = (ds: Drawing[], label = 'Four shapes labeled A, B, C, and D') => panels(ds, label)

/** "Shape A has 5, shape C has 3, and shape D has 6." for the panels that aren't the answer. */
function othersText(letter: string, counts: readonly number[], what: string): string {
  const parts = LETTERS.filter((l) => l !== letter).map((l, i) => `shape ${l} has ${counts[i]}`)
  const s = `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]} ${what}.`
  return s[0].toUpperCase() + s.slice(1)
}

/** Put the correct drawing at a random letter; returns the figure and the letter. */
function placeCorrect(correct: Drawing, others: Drawing[], label?: string): { figureSvg: string; letter: string } {
  const slot = randInt(0, others.length)
  const ds = [...others]
  ds.splice(slot, 0, correct)
  return { figureSvg: fourPanels(ds, label), letter: LETTERS[slot] }
}

/** n-sided polygon; easy ones stay convex. */
const polyFor = (n: number, concave: boolean) => (n === 4 && !concave ? randomQuad() : anyPolygon(n, concave))

/** Other side counts close to n, for distractor shapes. */
function nearCounts(n: number, k: number, lo = 3, hi = 8): number[] {
  const keyed = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)
    .filter((m) => m !== n)
    .map((m) => ({ m, key: Math.abs(m - n) + Math.random() * 2.5 }))
  return keyed.sort((a, b) => a.key - b.key).slice(0, k).map((x) => x.m)
}

// ===========================================================================
// 2.8A — sides and vertices
// ===========================================================================

function aPickShape(): ProblemParts {
  const n = pick([3, 4, 5, 6])
  const others = nearCounts(n, 3, 3, 8)
  const { figureSvg, letter } = placeCorrect(cell(polyFor(n, false)), others.map((m) => cell(polyFor(m, false))))
  return {
    ...panelChoice(`Which shape has ${n} sides and ${n} vertices?`, letter),
    figureSvg,
    hint: 'Count the straight sides of each shape. Each corner is a vertex.',
    checkWork: `Shape ${letter} has ${n} sides and ${n} vertices. ${othersText(letter, others, 'sides')}`,
  }
}

function aSidesToVertices(): ProblemParts {
  const n = randInt(3, 10)
  const name = who()
  const askVertices = Math.random() < 0.5
  const [given, asked] = askVertices ? ['sides', 'vertices'] : ['vertices', 'sides']
  return {
    questionText: `${name} draws a shape with ${n} ${given}. How many ${asked} does it have?`,
    correctAnswer: String(n),
    hint: 'Draw it! Each side meets the next side at a vertex, a corner. Count both.',
    checkWork: `Every side ends at a corner, and every corner joins 2 sides. So a shape has the same number of sides and vertices. ${n} ${given} means ${n} ${asked}.`,
  }
}

function aNameFromAttributes(): ProblemParts {
  const n = pick(NAMED_SIDES)
  const name = who()
  const others = NAMED_SIDES.filter((m) => m !== n)
  const distractors = sample(others, 3).map(polyName)
  return {
    ...multipleChoice(`${name}'s shape has ${n} sides and ${n} vertices. What shape is it?`, polyName(n), distractors),
    hint: 'Tri means 3. Quad means 4. Penta means 5. Hexa means 6. Octa means 8.',
    checkWork: `A shape with ${n} sides and ${n} vertices is ${withArticle(polyName(n))}.`,
  }
}

function aNotExample(): ProblemParts {
  const n = pick([3, 4, 4, 5, 6])
  const m = n === 3 ? 4 : pick([n - 1, n + 1])
  const good = [0, 1, 2].map(() => cell(polyFor(n, n >= 5)))
  const { figureSvg, letter } = placeCorrect(cell(polyFor(m, false)), good)
  const word = pick(['sides', 'vertices'])
  return {
    ...panelChoice(`Three of these shapes have ${n} ${word}. Which shape does not?`, letter),
    figureSvg,
    hint: `Count the ${word} on each shape. Find the one that is not ${n}.`,
    checkWork: `Shape ${letter} has ${m} ${word}. The other shapes each have ${n}.`,
  }
}

function aConnectDots(): ProblemParts {
  const n = randInt(5, 9)
  const pts = randomConvex(n)
  const name = who()
  return {
    questionText: `${name} draws a straight line from dot to dot, all the way around. How many sides will the shape have?`,
    correctAnswer: String(n),
    figureSvg: shapeFigure({ dots: pts, maxW: 300, maxH: 180, maxUnit: 90, ariaLabel: 'Dots to connect' }),
    hint: 'Each dot will be a vertex. Each line between two dots will be a side.',
    checkWork: `There are ${n} dots. ${n} vertices make ${n} sides.`,
  }
}

function aFinishShape(): ProblemParts {
  const n = randInt(5, 8)
  const k = randInt(Math.max(2, n - 4), n - 1)
  const pts = randomConvex(n)
  const drawn = pts.slice(0, k + 1)
  const name = who()
  const want = pick(['vertices', 'sides', 'name'] as const)
  const goal = want === 'name' && n !== 7 ? withArticle(polyName(n)) : `a shape with ${n} ${want === 'name' ? 'sides' : want}`
  const more = n - k
  return {
    questionText: `${name} wants to draw ${goal}. These are the sides so far. How many more sides does ${name} need?`,
    correctAnswer: String(more),
    figureSvg: shapeFigure({ paths: [drawn], dots: drawn, maxW: 300, maxH: 180, maxUnit: 90, ariaLabel: 'Some sides of a shape that is not finished' }),
    hint: want === 'sides' ? `Count the sides already drawn. How many more make ${n}?` : `First, how many sides does ${goal} need? Then count the sides already drawn.`,
    checkWork: `${want === 'sides' ? `${name} needs ${n} sides in all` : `${goal[0].toUpperCase()}${goal.slice(1)} has ${n} sides`}. ${k} sides are drawn. ${n} − ${k} = ${more} more ${more === 1 ? 'side' : 'sides'}.`,
  }
}

function aMoreSides(): ProblemParts {
  const bases = [
    { word: 'triangle', n: 3 },
    { word: 'square', n: 4 },
    { word: 'rectangle', n: 4 },
    { word: 'pentagon', n: 5 },
    { word: 'hexagon', n: 6 },
    { word: 'octagon', n: 8 },
  ]
  const b = pick(bases)
  const diff = pick([1, 2, 2, 3])
  const fewer = b.n - diff >= 3 && Math.random() < 0.4
  const ans = fewer ? b.n - diff : b.n + diff
  const name = who()
  const askV = Math.random() < 0.6
  return {
    questionText: `${name}'s shape has ${diff} ${fewer ? 'fewer' : 'more'} ${diff === 1 ? 'side' : 'sides'} than ${withArticle(b.word)}. How many ${askV ? 'vertices' : 'sides'} does it have?`,
    correctAnswer: String(ans),
    hint: `How many sides does ${withArticle(b.word)} have? Then count ${fewer ? 'back' : 'on'} ${diff}.`,
    checkWork: `${withArticle(b.word)[0].toUpperCase()}${withArticle(b.word).slice(1)} has ${b.n} sides. ${b.n} ${fewer ? '−' : '+'} ${diff} = ${ans}. The shape has ${ans} sides${askV ? `, so it has ${ans} vertices` : ''}.`,
  }
}

// ===========================================================================
// 2.8B — 3-D solids
// ===========================================================================

const ROLLERS: SolidKind[] = ['sphere', 'cone', 'cylinder']
const FLATS: SolidKind[] = ['cube', 'rectangular prism', 'triangular prism']
const PRISMS: SolidKind[] = ['cube', 'rectangular prism', 'triangular prism']

const SOLID_FACTS: Record<SolidKind, { faces: number; edges: number; vertices: number; about: string }> = {
  sphere: { faces: 0, edges: 0, vertices: 0, about: 'It is round all over, like a ball. It is a sphere.' },
  cone: { faces: 1, edges: 0, vertices: 0, about: 'It has 1 flat circle face and a curved side that comes to a point. It is a cone.' },
  cylinder: { faces: 2, edges: 0, vertices: 0, about: 'It has 2 flat circle faces and a curved side, like a can. It is a cylinder.' },
  cube: { faces: 6, edges: 12, vertices: 8, about: 'It has 6 faces, and every face is a square. It is a cube.' },
  'rectangular prism': { faces: 6, edges: 12, vertices: 8, about: 'It has 6 rectangle faces, like a box. It is a rectangular prism.' },
  'triangular prism': { faces: 5, edges: 9, vertices: 6, about: 'It has 2 triangle faces and 3 rectangle faces. It is a triangular prism.' },
}

/** Rectangular prism sizes that never look like a cube. */
function boxSize() {
  return pick([
    { w: 120, h: 62, d: 70 },
    { w: 70, h: 110, d: 60 },
    { w: 130, h: 50, d: 90 },
    { w: 60, h: 60, d: 130 },
    { w: 110, h: 80, d: 40 },
  ])
}

function solidDraw(kind: SolidKind): Drawing {
  return solidDrawing(kind, kind === 'rectangular prism' ? { size: boxSize() } : {})
}

function solidFig(kind: SolidKind): string {
  return solidFigure(kind, 'A 3-D solid', kind === 'rectangular prism' ? { size: boxSize() } : {})
}

/** Solids that would also be a right answer when `kind` is the answer. */
const alsoTrue = (kind: SolidKind): SolidKind[] => (kind === 'cube' ? ['rectangular prism'] : [])

function bNameSolid(): ProblemParts {
  const kind = pick(['sphere', 'cone', 'cylinder', 'cube', 'rectangular prism', 'triangular prism', 'rectangular prism', 'triangular prism'] as SolidKind[])
  const near: Record<SolidKind, SolidKind[]> = {
    sphere: ['cylinder', 'cone', 'cube'],
    cone: ['cylinder', 'triangular prism', 'sphere'],
    cylinder: ['cone', 'sphere', 'rectangular prism'],
    cube: ['triangular prism', 'cylinder', 'sphere', 'cone'],
    'rectangular prism': ['cube', 'triangular prism', 'cylinder'],
    'triangular prism': ['rectangular prism', 'cone', 'cube'],
  }
  const distractors = sample(near[kind].filter((k) => !alsoTrue(kind).includes(k)), 3)
  return {
    ...multipleChoice('What is the name of this solid?', kind, distractors),
    figureSvg: solidFig(kind),
    hint: 'Look at the faces. Are they flat or curved? What shape is each flat face?',
    checkWork: SOLID_FACTS[kind].about,
  }
}

function bCanRoll(): ProblemParts {
  const roll = Math.random() < 0.6
  const odd = roll ? pick(ROLLERS) : pick(FLATS)
  const rest = roll ? sample(FLATS, 3) : sample(ROLLERS, 3)
  const { figureSvg, letter } = placeCorrect(solidDraw(odd), rest.map(solidDraw), 'Four solids labeled A, B, C, and D')
  return {
    ...panelChoice(roll ? 'Which solid can roll?' : 'Which solid can NOT roll?', letter),
    speak: roll ? 'Which solid can roll?' : 'Which solid can not roll?',
    figureSvg,
    hint: 'A solid with a curved side can roll. A solid with only flat faces slides instead.',
    checkWork: roll
      ? `Solid ${letter} has a curved side, so it can roll. The others have only flat faces.`
      : `Solid ${letter} has only flat faces, so it can not roll. The others have curved sides.`,
  }
}

function bCountFaces(): ProblemParts {
  const kind = pick(PRISMS)
  const f = SOLID_FACTS[kind].faces
  return {
    questionText: 'How many faces does this solid have?',
    correctAnswer: String(f),
    figureSvg: solidFig(kind),
    hint: 'Count the faces you can see. The dashed lines show faces on the back and bottom. Count those too.',
    checkWork:
      kind === 'triangular prism'
        ? 'It has 2 triangle faces, one in front and one in back, and 3 rectangle faces. 2 + 3 = 5 faces.'
        : 'Front and back is 2. Top and bottom is 2 more. Left and right is 2 more. 2 + 2 + 2 = 6 faces.',
  }
}

function bVerticesEdges(): ProblemParts {
  const kind = pick(PRISMS)
  const what = pick(['vertices', 'edges', 'edges', 'vertices'] as const)
  const f = SOLID_FACTS[kind]
  const ans = f[what]
  const work =
    what === 'vertices'
      ? kind === 'triangular prism'
        ? 'Each triangle face has 3 vertices. 3 in front + 3 in back = 6 vertices.'
        : 'There are 4 vertices in front and 4 in back. 4 + 4 = 8 vertices.'
      : kind === 'triangular prism'
        ? 'The front triangle has 3 edges. The back triangle has 3. 3 more edges join them. 3 + 3 + 3 = 9 edges.'
        : 'The front has 4 edges. The back has 4. 4 more edges join them. 4 + 4 + 4 = 12 edges.'
  return {
    questionText: `How many ${what} does this solid have?`,
    correctAnswer: String(ans),
    figureSvg: solidFig(kind),
    hint: what === 'vertices' ? 'A vertex is a corner where edges meet. Dashed lines show the hidden part. Count the hidden corner too.' : 'An edge is where two faces meet. Count the dashed edges too.',
    checkWork: work,
  }
}

function bAttribute(): ProblemParts {
  const items: { text: string; kind: SolidKind; not: SolidKind[] }[] = [
    { text: 'has 2 flat faces that are circles', kind: 'cylinder', not: [] },
    { text: 'has just 1 flat face, and it is a circle', kind: 'cone', not: [] },
    { text: 'has no flat faces at all', kind: 'sphere', not: [] },
    { text: 'has 6 faces that are all squares', kind: 'cube', not: ['rectangular prism'] },
    { text: 'has 2 faces that are triangles', kind: 'triangular prism', not: [] },
    { text: 'has a curved side and a point at the top', kind: 'cone', not: [] },
  ]
  const it = pick(items)
  const pool = (['sphere', 'cone', 'cylinder', 'cube', 'rectangular prism', 'triangular prism'] as SolidKind[]).filter((k) => k !== it.kind && !it.not.includes(k))
  return {
    ...multipleChoice(`Which solid ${it.text}?`, it.kind, sample(pool, 3)),
    hint: 'Picture each solid. Think about its flat faces and curved sides.',
    checkWork: SOLID_FACTS[it.kind].about,
  }
}

function bCubeIsPrism(): ProblemParts {
  if (Math.random() < 0.5) {
    return {
      ...multipleChoice('A cube is a special kind of which solid?', 'rectangular prism', ['triangular prism', 'cylinder', 'cone']),
      figureSvg: solidFig('cube'),
      hint: 'Look at the faces of a cube. Which other solid has 6 faces, 12 edges, and 8 vertices?',
      checkWork: 'A cube has 6 faces, 12 edges, and 8 vertices, just like a rectangular prism. All of its faces are squares, so it is a special rectangular prism.',
    }
  }
  const wrong = sample(['It can roll.', 'It has 5 faces.', 'It has a curved side.', 'It has 6 vertices.'], 3)
  return {
    ...multipleChoice('Which is true about a cube?', 'It is a rectangular prism.', wrong),
    figureSvg: solidFig('cube'),
    hint: 'Count the faces and vertices. Check each sentence.',
    checkWork: 'A cube has 6 square faces and 8 vertices. It can not roll. It is a special rectangular prism.',
  }
}

/** "1 solid has" / "3 solids have" */
const solids = (n: number) => (n === 1 ? '1 solid has' : `${n} solids have`)

function bSortGrid(): ProblemParts {
  const total = pick([5, 6])
  const nRoll = randInt(1, total - 1)
  const kinds = shuffle([...Array.from({ length: nRoll }, () => pick(ROLLERS)), ...Array.from({ length: total - nRoll }, () => pick(FLATS))])
  const askRoll = Math.random() < 0.5
  const ans = askRoll ? nRoll : total - nRoll
  const name = who()
  return {
    questionText: askRoll
      ? `${name} sorts these solids. How many of them can roll?`
      : `${name} sorts these solids. How many have only flat faces?`,
    correctAnswer: String(ans),
    figureSvg: shapeGrid(kinds.map(solidDraw), `${total} solids`, { cols: 3, cellW: 120, cellH: 112 }),
    hint: askRoll ? 'A solid with a curved side can roll. Count those.' : 'Look for solids with no curved sides. Count those.',
    checkWork: askRoll
      ? `${solids(nRoll)} a curved side, so ${nRoll} can roll. ${total - nRoll === 1 ? 'The other 1 has' : `The other ${total - nRoll} have`} only flat faces.`
      : `${solids(total - nRoll)} only flat faces. ${nRoll === 1 ? 'The other 1 has' : `The other ${nRoll} have`} a curved side.`,
  }
}

function robotParts(): RobotParts {
  return {
    head: pick(['cube', 'sphere', 'cylinder'] as const),
    hat: pick(['cone', 'cone', 'cylinder', 'none'] as const),
    arms: pick(['cylinder', 'rectangular prism'] as const),
    hands: pick(['sphere', 'none'] as const),
    legs: pick(['cylinder', 'cube'] as const),
  }
}

function bRobotCount(): ProblemParts {
  let p = robotParts()
  let c = robotCounts(p)
  const askable = (): SolidKind[] => (['cylinder', 'sphere', 'cube', 'cone'] as SolidKind[]).filter((k) => c[k] > 0)
  // prefer a question whose answer is more than 1
  for (let i = 0; i < 6 && !askable().some((k) => c[k] > 1); i++) {
    p = robotParts()
    c = robotCounts(p)
  }
  const options = askable()
  const kind = pick(options.some((k) => c[k] > 1) && Math.random() < 0.8 ? options.filter((k) => c[k] > 1) : options)
  const name = pick(NAMES.filter((x) => x !== 'Sprocket'))
  const where: string[] = []
  if (p.head === kind) where.push('head 1')
  if (p.hat === kind) where.push('hat 1')
  if (p.arms === kind) where.push('arms 2')
  if (p.hands === kind) where.push('hands 2')
  if (p.legs === kind) where.push('legs 2')
  const n = c[kind]
  const parts = where.map((w) => w.split(' '))
  const sum = parts.length > 1 ? `${parts.map(([, k]) => k).join(' + ')} = ${n}` : `${n}`
  return {
    questionText: `${name} built this robot from solids. How many ${plural(kind)} did ${name} use?`,
    correctAnswer: String(n),
    figureSvg: robotFigure(p, 'A robot built from 3-D solids'),
    hint: `Look at each part: head, hat, arms, hands, legs, and body. Which parts are ${plural(kind)}?`,
    checkWork: `${parts.map(([part, k]) => `The ${part}: ${k}.`).join(' ')} ${sum} ${n === 1 ? kind : plural(kind)}.`,
  }
}

function bRiddle(): ProblemParts {
  const riddles: { text: string; kind: SolidKind; wrong: SolidKind[] }[] = [
    { text: 'I have 6 faces, 12 edges, and 8 vertices. All my faces are squares.', kind: 'cube', wrong: ['triangular prism', 'cylinder', 'sphere'] },
    { text: 'I have 6 faces, 12 edges, and 8 vertices. Only 2 of my faces are squares.', kind: 'rectangular prism', wrong: ['cube', 'triangular prism', 'cylinder'] },
    { text: 'I have 5 faces, 9 edges, and 6 vertices.', kind: 'triangular prism', wrong: ['cube', 'rectangular prism', 'cone'] },
    { text: 'I have 2 flat faces that are circles. I can roll.', kind: 'cylinder', wrong: ['cone', 'sphere', 'rectangular prism'] },
    { text: 'I have 1 flat face that is a circle. I can roll.', kind: 'cone', wrong: ['cylinder', 'sphere', 'triangular prism'] },
    { text: 'I have no faces, no edges, and no vertices. I can roll any way.', kind: 'sphere', wrong: ['cylinder', 'cone', 'cube'] },
  ]
  const r = pick(riddles)
  return {
    ...multipleChoice(`${r.text} What solid am I?`, r.kind, r.wrong),
    hint: 'Check each clue. Picture each solid and count its faces, edges, and vertices.',
    checkWork: SOLID_FACTS[r.kind].about,
  }
}

function bTwoSolidsTotal(): ProblemParts {
  const [a, b] = sample(PRISMS, 2)
  const what = pick(['vertices', 'faces', 'edges'] as const)
  const fa = SOLID_FACTS[a][what]
  const fb = SOLID_FACTS[b][what]
  const sizes = [a, b].map((k) => (k === 'rectangular prism' ? { w: 100, h: 56, d: 60 } : k === 'cube' ? { w: 78 } : { w: 84, h: 72, d: 80 }))
  return {
    questionText: `How many ${what} do these 2 solids have in all?`,
    correctAnswer: String(fa + fb),
    figureSvg: solidsRow([a, b], 'Two 3-D solids', sizes),
    hint: `Count the ${what} on one solid. Then count the other. Add.`,
    checkWork: `The ${a} has ${fa} ${what}. The ${b} has ${fb} ${what}. ${fa} + ${fb} = ${fa + fb}.`,
  }
}

// ===========================================================================
// 2.8C — classify polygons (key skill)
// ===========================================================================

function cCountEasy(what: 'sides' | 'vertices'): ProblemParts {
  const n = randInt(3, 8)
  const pts = polyFor(n, false)
  return {
    questionText: `How many ${what} does this shape have?`,
    correctAnswer: String(n),
    figureSvg: bigShape(pts),
    hint: what === 'sides' ? 'Put your finger on one side. Count each straight side as you go around.' : 'A vertex is a corner where two sides meet. Count the corners.',
    checkWork: `Count around the shape: ${countUp(n)}. It has ${n} ${what}.`,
  }
}

function cNamePolygon(): ProblemParts {
  const n = pick(NAMED_SIDES)
  const distractors = sample(NAMED_SIDES.filter((m) => m !== n), 3).map(polyName)
  return {
    ...multipleChoice('What is the name of this shape?', polyName(n), distractors),
    figureSvg: bigShape(polyFor(n, false)),
    hint: 'Count the sides. Tri means 3, quad means 4, penta means 5, hexa means 6, octa means 8.',
    checkWork: `It has ${n} sides and ${n} vertices. A shape with ${n} sides is ${withArticle(polyName(n))}.`,
  }
}

function cFindNamed(): ProblemParts {
  const n = pick(NAMED_SIDES)
  const others = sample(NAMED_SIDES.filter((m) => m !== n), 3)
  const { figureSvg, letter } = placeCorrect(cell(polyFor(n, false)), others.map((m) => cell(polyFor(m, false))))
  return {
    ...panelChoice(`Which shape is ${withArticle(polyName(n))}?`, letter),
    figureSvg,
    hint: `${withArticle(polyName(n))[0].toUpperCase()}${withArticle(polyName(n)).slice(1)} has ${n} sides. Count the sides of each shape.`,
    checkWork: `Shape ${letter} has ${n} sides, so it is ${withArticle(polyName(n))}.`,
  }
}

function cCountBig(): ProblemParts {
  const n = randInt(7, 12)
  const what = pick(['sides', 'vertices'] as const)
  return {
    questionText: `How many ${what} does this shape have?`,
    correctAnswer: String(n),
    figureSvg: bigShape(anyPolygon(n, true)),
    hint: `Pick a starting ${what === 'sides' ? 'side' : 'corner'} and remember it. Count all the way around until you get back.`,
    checkWork: `Count around the shape: ${countUp(n)}. It has ${n} ${what}.`,
  }
}

function cOddOneOut(): ProblemParts {
  const n = randInt(4, 8)
  const m = pick([n - 1, n + 1])
  const same = [polyFor(n, false), anyPolygon(n, n >= 5), anyPolygon(n, true)].map(cell)
  const { figureSvg, letter } = placeCorrect(cell(polyFor(m, m >= 5 && Math.random() < 0.5)), shuffle(same))
  return {
    ...panelChoice('Three of these shapes have the same number of sides. Which shape is different?', letter),
    figureSvg,
    hint: 'Count the sides of every shape. Shapes can look different and still have the same number of sides.',
    checkWork: `Shape ${letter} has ${m} sides. The other three each have ${n} sides.`,
  }
}

function cHowManyAre(): ProblemParts {
  const n = pick(NAMED_SIDES)
  const k = randInt(1, 4)
  const pool = NAMED_SIDES.filter((m) => m !== n)
  const counts = shuffle([...Array.from({ length: k }, () => n), ...Array.from({ length: 6 - k }, () => pick(pool))])
  const ds = counts.map((m) => small(polyFor(m, m >= 5 && Math.random() < 0.4)))
  return {
    questionText: `How many of these shapes are ${plural(polyName(n))}?`,
    correctAnswer: String(k),
    figureSvg: shapeGrid(ds, 'Six shapes', { cols: 3, cellW: 120, cellH: 104 }),
    hint: `${withArticle(polyName(n))[0].toUpperCase()}${withArticle(polyName(n)).slice(1)} has ${n} sides. Count the sides of each shape.`,
    checkWork: `The shapes have ${counts.join(', ')} sides. ${k} of them ${k === 1 ? 'has' : 'have'} ${n} sides, so ${k} ${k === 1 ? 'is' : 'are'} ${k === 1 ? withArticle(polyName(n)) : plural(polyName(n))}.`,
  }
}

function cNotPolygon(): ProblemParts {
  const np = randomNonPolygon()
  const odd = shapeDrawing({ polys: np.polys, paths: np.paths, maxW: 150, maxH: 116, maxUnit: 60 })
  const polys = sample([3, 4, 5, 6, 7, 8], 3).map((m) => cell(polyFor(m, m >= 5)))
  const { figureSvg, letter } = placeCorrect(odd, polys)
  return {
    ...panelChoice('Which shape is NOT a polygon?', letter),
    speak: 'Which shape is not a polygon?',
    figureSvg,
    hint: 'A polygon is closed all the way around, and all of its sides are straight.',
    checkWork: `Shape ${letter}. ${np.why} The other shapes are closed and have only straight sides.`,
  }
}

function cSortRule(): ProblemParts {
  const rules = [
    { text: 'have more than 5 sides', test: (m: number) => m > 5, lo: 3, hi: 10 },
    { text: 'have fewer than 5 vertices', test: (m: number) => m < 5, lo: 3, hi: 9 },
    { text: 'have more than 6 vertices', test: (m: number) => m > 6, lo: 3, hi: 10 },
    { text: 'have exactly 4 sides', test: (m: number) => m === 4, lo: 3, hi: 8 },
  ]
  const r = pick(rules)
  const yes = Array.from({ length: r.hi - r.lo + 1 }, (_, i) => r.lo + i).filter(r.test)
  const no = Array.from({ length: r.hi - r.lo + 1 }, (_, i) => r.lo + i).filter((m) => !r.test(m))
  const k = randInt(1, 4)
  const counts = shuffle([...Array.from({ length: k }, () => pick(yes)), ...Array.from({ length: 6 - k }, () => pick(no))])
  const ds = counts.map((m) => small(anyPolygon(m, m >= 5)))
  return {
    questionText: `How many of these shapes ${r.text}?`,
    correctAnswer: String(k),
    figureSvg: shapeGrid(ds, 'Six shapes', { cols: 3, cellW: 120, cellH: 104 }),
    hint: 'Count the sides of each shape first. Then check each one against the rule.',
    checkWork: `The shapes have ${counts.join(', ')} sides. ${k} of them ${r.text}.`,
  }
}

function cCompareTwo(): ProblemParts {
  const b = randInt(3, 8)
  const a = randInt(b + 1, Math.min(12, b + 5))
  const draws = [a, b].map((m) => shapeDrawing({ polys: [anyPolygon(m, m >= 5)], maxW: 150, maxH: 130, maxUnit: 65, margin: 8 }))
  const swap = Math.random() < 0.5
  const [first, second] = swap ? ['B', 'A'] : ['A', 'B']
  const ds = swap ? [draws[1], draws[0]] : draws
  return {
    questionText: `How many more sides does shape ${first} have than shape ${second}?`,
    correctAnswer: String(a - b),
    figureSvg: shapeGrid(ds, 'Shape A and shape B', { cols: 2, cellW: 170, cellH: 160, captions: ['Shape A', 'Shape B'] }),
    hint: 'Count the sides of each shape. Then subtract the smaller number from the bigger one.',
    checkWork: `Shape ${first} has ${a} sides. Shape ${second} has ${b} sides. ${a} − ${b} = ${a - b}.`,
  }
}

function cTotalVertices(): ProblemParts {
  const shapes = [
    { word: 'triangle', n: 3 },
    { word: 'square', n: 4 },
    { word: 'rectangle', n: 4 },
    { word: 'pentagon', n: 5 },
    { word: 'hexagon', n: 6 },
    { word: 'octagon', n: 8 },
  ]
  const three = Math.random() < 0.35
  const picks = sample(shapes, three ? 3 : 2)
  const total = picks.reduce((s, p) => s + p.n, 0)
  const name = who()
  const list = picks.map((p) => withArticle(p.word))
  const listText = list.length === 2 ? `${list[0]} and ${list[1]}` : `${list[0]}, ${list[1]}, and ${list[2]}`
  const what = pick(['vertices', 'sides'] as const)
  return {
    questionText: `${name} draws ${listText}. How many ${what} is that in all?`,
    correctAnswer: String(total),
    hint: `How many ${what} does each shape have? Add them up.`,
    checkWork: `${picks.map((p) => `${withArticle(p.word)[0].toUpperCase()}${withArticle(p.word).slice(1)} has ${p.n}.`).join(' ')} ${picks.map((p) => p.n).join(' + ')} = ${total} ${what}.`,
  }
}

function cGroupName(): ProblemParts {
  const n = pick([4, 5, 6, 8])
  const group = [polyFor(n, false), anyPolygon(n, true), anyPolygon(n, n >= 5)].map(small)
  const distractors = sample(NAMED_SIDES.filter((m) => m !== n), 3).map((m) => plural(polyName(m)))
  return {
    ...multipleChoice(`${who()} sorted these shapes into one group. What are they all?`, plural(polyName(n)), distractors),
    figureSvg: shapeGrid(group, 'Three shapes in a group', { cols: 3, cellW: 120, cellH: 104, boxes: false }),
    hint: 'The shapes look different. Count the sides of each one.',
    checkWork: `Each shape has ${n} sides and ${n} vertices, so they are all ${plural(polyName(n))}.`,
  }
}

// ===========================================================================
// 2.8D — put shapes together
// ===========================================================================

interface Composite {
  id: string
  outline: SP[]
  joins: [SP, SP][]
  /** "2 triangles" */
  pieces: string
  /** Name of the new shape, when Grade 2 has one. */
  makes?: 'rectangle' | 'square' | 'triangle' | 'rhombus' | 'hexagon' | 'pentagon'
  /** Piece kind and count, for "how many triangles?" */
  kind: string
  count: number
}

const HEX = regularPolygon(6, 2, 0)
const O: SP = [0, 0]

export const COMPOSITES: readonly Composite[] = [
  { id: 'tri-rect', outline: [[0, 0], [4, 0], [4, 2.4], [0, 2.4]], joins: [[[0, 0], [4, 2.4]]], pieces: '2 triangles', makes: 'rectangle', kind: 'triangle', count: 2 },
  { id: 'tri-square', outline: [[0, 0], [3, 0], [3, 3], [0, 3]], joins: [[[0, 3], [3, 0]]], pieces: '2 triangles', makes: 'square', kind: 'triangle', count: 2 },
  { id: 'tri-tri', outline: [[0, 0], [4, 0], [2, 3.2]], joins: [[[2, 0], [2, 3.2]]], pieces: '2 triangles', makes: 'triangle', kind: 'triangle', count: 2 },
  { id: 'sq-rect', outline: [[0, 0], [4, 0], [4, 2], [0, 2]], joins: [[[2, 0], [2, 2]]], pieces: '2 squares', makes: 'rectangle', kind: 'square', count: 2 },
  { id: 'tri-rhombus', outline: [[0, 0], [2, 0], [3, S3], [1, S3]], joins: [[[2, 0], [1, S3]]], pieces: '2 triangles', makes: 'rhombus', kind: 'triangle', count: 2 },
  { id: 'tri-hex', outline: HEX, joins: [[HEX[0], HEX[3]], [HEX[1], HEX[4]], [HEX[2], HEX[5]]], pieces: '6 triangles', makes: 'hexagon', kind: 'triangle', count: 6 },
  { id: 'rhombus-hex', outline: HEX, joins: [[O, HEX[0]], [O, HEX[2]], [O, HEX[4]]], pieces: '3 rhombuses', makes: 'hexagon', kind: 'rhombus', count: 3 },
  { id: 'house', outline: [[0, 0], [3, 0], [3, 3], [1.5, 5], [0, 3]], joins: [[[0, 3], [3, 3]]], pieces: 'a square and a triangle', makes: 'pentagon', kind: 'square', count: 1 },
  { id: 'sq4', outline: [[0, 0], [4, 0], [4, 4], [0, 4]], joins: [[[2, 0], [2, 4]], [[0, 2], [4, 2]]], pieces: '4 squares', makes: 'square', kind: 'square', count: 4 },
  { id: 'sq3-rect', outline: [[0, 0], [6, 0], [6, 2], [0, 2]], joins: [[[2, 0], [2, 2]], [[4, 0], [4, 2]]], pieces: '3 squares', makes: 'rectangle', kind: 'square', count: 3 },
  { id: 'rect-2tri-hex', outline: [[0, 0], [3.6, 0], [4.8, 1.5], [3.6, 3], [0, 3], [-1.2, 1.5]], joins: [[[0, 0], [0, 3]], [[3.6, 0], [3.6, 3]]], pieces: 'a rectangle and 2 triangles', makes: 'hexagon', kind: 'triangle', count: 2 },
  { id: 'rect-tri-pent', outline: [[0, 0], [4, 0], [5.6, 1.25], [4, 2.5], [0, 2.5]], joins: [[[4, 0], [4, 2.5]]], pieces: 'a rectangle and a triangle', makes: 'pentagon', kind: 'triangle', count: 1 },
  { id: 'tri4-big', outline: [[0, 0], [4, 0], [2, 2 * S3]], joins: [[[1, S3], [3, S3]], [[1, S3], [2, 0]], [[3, S3], [2, 0]]], pieces: '4 triangles', makes: 'triangle', kind: 'triangle', count: 4 },
  { id: 'sq-x', outline: [[0, 0], [3, 0], [3, 3], [0, 3]], joins: [[[0, 0], [3, 3]], [[0, 3], [3, 0]]], pieces: '4 triangles', makes: 'square', kind: 'triangle', count: 4 },
  { id: 'L3', outline: [[0, 0], [4, 0], [4, 2], [2, 2], [2, 4], [0, 4]], joins: [[[2, 0], [2, 2]], [[0, 2], [2, 2]]], pieces: '3 squares', kind: 'square', count: 3 },
  { id: 'T2', outline: [[1.5, 0], [3, 0], [3, 3], [4.5, 3], [4.5, 4.5], [0, 4.5], [0, 3], [1.5, 3]], joins: [[[1.5, 3], [3, 3]]], pieces: '2 rectangles', kind: 'rectangle', count: 2 },
  { id: 'sq-4tri-star', outline: [[0, 0], [1, -1.9], [2, 0], [3.9, 1], [2, 2], [1, 3.9], [0, 2], [-1.9, 1]], joins: [[[0, 0], [2, 0]], [[2, 0], [2, 2]], [[2, 2], [0, 2]], [[0, 2], [0, 0]]], pieces: 'a square and 4 triangles', kind: 'triangle', count: 4 },
  { id: 'step2', outline: [[0, 0], [4, 0], [4, 2], [6, 2], [6, 4], [2, 4], [2, 2], [0, 2]], joins: [[[2, 2], [4, 2]]], pieces: '2 rectangles', kind: 'rectangle', count: 2 },
]

function compositeFig(c: Composite, ariaLabel = 'A shape made of smaller pieces. Dashed lines show where the pieces meet.'): string {
  return shapeFigure({ polys: [c.outline], dashed: c.joins, maxW: 300, maxH: 180, maxUnit: 50, ariaLabel })
}

function dName(): ProblemParts {
  const c = pick(COMPOSITES.filter((x) => x.makes))
  const name = who()
  const conflicts: Record<string, string[]> = { square: ['rectangle', 'rhombus'], rectangle: [], rhombus: [], triangle: [], hexagon: [], pentagon: [] }
  const pool = ['triangle', 'square', 'rectangle', 'rhombus', 'pentagon', 'hexagon', 'octagon'].filter((s) => s !== c.makes && !conflicts[c.makes!].includes(s))
  const sides = c.outline.length
  return {
    ...multipleChoice(`${name} puts ${c.pieces} together like this. What new shape does ${name} make?`, c.makes!, sample(pool, 3)),
    figureSvg: compositeFig(c),
    hint: 'Trace only the outside of the new shape. Count its sides and look at its corners.',
    checkWork: `The outside has ${sides} sides. The new shape is ${withArticle(c.makes!)}.`,
  }
}

function dHowManyPieces(): ProblemParts {
  const c = pick(COMPOSITES.filter((x) => x.count >= 2 && ['triangle', 'square', 'rhombus'].includes(x.kind) && x.pieces.startsWith(String(x.count))))
  const name = who()
  return {
    questionText: `${name} made this shape from ${plural(c.kind)}. How many ${plural(c.kind)} did ${name} use?`,
    correctAnswer: String(c.count),
    figureSvg: compositeFig(c),
    hint: 'The dashed lines show where the pieces meet. Count the pieces one at a time.',
    checkWork: `Count the pieces: ${countUp(c.count)}. ${name} used ${c.pieces}.`,
  }
}

const NETS: { net: NetKind; kind: SolidKind }[] = [
  { net: 'cube', kind: 'cube' },
  { net: 'cube-t', kind: 'cube' },
  { net: 'cube-steps', kind: 'cube' },
  { net: 'rectangular prism', kind: 'rectangular prism' },
  { net: 'triangular prism', kind: 'triangular prism' },
  { net: 'triangular prism', kind: 'triangular prism' },
  { net: 'cylinder', kind: 'cylinder' },
  { net: 'cone', kind: 'cone' },
]

function dNet(): ProblemParts {
  const n = pick(NETS)
  const name = who()
  const pool = (['cube', 'rectangular prism', 'triangular prism', 'cylinder', 'cone', 'sphere'] as SolidKind[]).filter((k) => k !== n.kind && !alsoTrue(n.kind).includes(k))
  const work: Record<SolidKind, string> = {
    cube: 'There are 6 squares. They fold into a cube.',
    'rectangular prism': 'There are 6 rectangles. They fold into a box shape, a rectangular prism.',
    'triangular prism': 'There are 2 triangles and 3 rectangles. They fold into a triangular prism.',
    cylinder: 'The rectangle rolls into a tube. The 2 circles close the ends. It makes a cylinder.',
    cone: 'The fan shape rolls into a point. The circle closes the bottom. It makes a cone.',
    sphere: '',
  }
  return {
    ...multipleChoice(`${name} cuts out this paper and folds it. What solid does it make?`, n.kind, sample(pool, 3)),
    figureSvg: drawingFigure(netDrawing(n.net, 300, 190), 'A flat paper pattern to fold'),
    hint: 'Count the pieces and look at their shapes. Picture folding them up.',
    checkWork: work[n.kind],
  }
}

function dFacesBuild(): ProblemParts {
  const items: { have: string; kind: SolidKind; not: SolidKind[] }[] = [
    { have: '6 squares', kind: 'cube', not: ['rectangular prism'] },
    { have: '2 triangles and 3 rectangles', kind: 'triangular prism', not: [] },
    { have: '2 squares and 4 rectangles', kind: 'rectangular prism', not: [] },
    { have: '2 circles and a rectangle to roll into a tube', kind: 'cylinder', not: [] },
    { have: '1 circle and a fan shape to roll into a point', kind: 'cone', not: [] },
  ]
  const it = pick(items)
  const name = who()
  const pool = (['cube', 'rectangular prism', 'triangular prism', 'cylinder', 'cone', 'sphere'] as SolidKind[]).filter((k) => k !== it.kind && !it.not.includes(k))
  return {
    ...multipleChoice(`${name} has ${it.have}. ${name} tapes them together. What solid does ${name} make?`, it.kind, sample(pool, 3)),
    hint: 'Each flat piece becomes a face. Which solid has those faces?',
    checkWork: SOLID_FACTS[it.kind].about,
  }
}

function dStackCubes(): ProblemParts {
  const shapes: [number, number, number, SolidKind][] = [
    [1, 2, 1, 'rectangular prism'],
    [2, 1, 1, 'rectangular prism'],
    [3, 1, 1, 'rectangular prism'],
    [2, 1, 2, 'rectangular prism'],
    [3, 2, 1, 'rectangular prism'],
    [1, 3, 1, 'rectangular prism'],
    [2, 2, 2, 'cube'],
    [3, 3, 3, 'cube'],
    [2, 2, 2, 'cube'],
  ]
  const [x, y, z, kind] = pick(shapes)
  const unit = Math.min(52, Math.floor(150 / Math.max(x, y, z)))
  const name = who()
  const pool = (['cube', 'rectangular prism', 'triangular prism', 'cylinder', 'sphere'] as SolidKind[]).filter((k) => k !== kind && !alsoTrue(kind).includes(k))
  return {
    ...multipleChoice(`${name} glues these cubes together. What solid do they make?`, kind, sample(pool, 3)),
    figureSvg: drawingFigure(cubeStackDrawing(x, y, z, unit), 'Small blocks glued into one solid'),
    hint: 'Look at the outside of the whole thing. Are all the faces squares, or are some longer?',
    checkWork:
      kind === 'cube'
        ? `It is ${x} cubes long, ${y} cubes tall, and ${z} cubes deep. Every face of the big solid is a square, so it is a cube.`
        : `The big solid has 6 flat faces, and some of them are not squares. It is a rectangular prism.`,
  }
}

function dCompositeSides(): ProblemParts {
  const c = pick(COMPOSITES.filter((x) => !['tri-hex', 'rhombus-hex', 'sq-x', 'tri4-big'].includes(x.id)))
  const n = c.outline.length
  const name = who()
  return {
    questionText: `${name} puts ${c.pieces} together. How many sides does the new shape have?`,
    correctAnswer: String(n),
    figureSvg: compositeFig(c),
    hint: 'The dashed lines are inside the new shape, so they are not sides. Count only the outside.',
    checkWork: `Count the sides on the outside: ${countUp(n)}. The new shape has ${n} sides.`,
  }
}

function dHowManyFit(): ProblemParts {
  const tri: SP[] = [[0, 0], [1, 0], [0.5, S3 / 2]]
  const sq: SP[] = [[0, 0], [1, 0], [1, 1], [0, 1]]
  const rh: SP[] = [[0, 0], [1, 0], [1.5, S3 / 2], [0.5, S3 / 2]]
  const cases: { piece: SP[]; kind: string; big: SP[]; n: number }[] = [
    { piece: tri, kind: 'triangle', big: [[0, 0], [1, 0], [1.5, S3 / 2], [0.5, S3 / 2]], n: 2 },
    { piece: tri, kind: 'triangle', big: regularPolygon(6, 1, 0), n: 6 },
    { piece: tri, kind: 'triangle', big: [[0, 0], [2, 0], [1, S3]], n: 4 },
    { piece: sq, kind: 'square', big: [[0, 0], [3, 0], [3, 1], [0, 1]], n: 3 },
    { piece: sq, kind: 'square', big: [[0, 0], [2, 0], [2, 2], [0, 2]], n: 4 },
    { piece: sq, kind: 'square', big: [[0, 0], [3, 0], [3, 2], [0, 2]], n: 6 },
    { piece: sq, kind: 'square', big: [[0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2]], n: 3 },
    { piece: rh, kind: 'rhombus', big: regularPolygon(6, 1, 0), n: 3 },
  ]
  const c = pick(cases)
  // piece on the left, big shape on the right, same scale
  const bx = Math.min(...c.big.map((p) => p[0]))
  const by = Math.min(...c.big.map((p) => p[1]))
  const pw = Math.max(...c.piece.map((p) => p[0]))
  const shift = pw + 1.1
  const big = c.big.map(([x, y]) => [x - bx + shift, y - by] as const)
  const bigW = Math.max(...big.map((p) => p[0])) - shift
  const name = who()
  return {
    questionText: `${name} has many ${plural(c.kind)} like the small one. How many does ${name} need to cover the big shape?`,
    correctAnswer: String(c.n),
    figureSvg: shapeFigure({
      polys: [c.piece, big],
      fills: [0.7, 0.2],
      labels: [{ at: [pw / 2, -0.38], text: 'piece', size: 13 }, { at: [shift + bigW / 2, -0.38], text: 'big shape', size: 13 }],
      maxW: 320,
      maxH: 190,
      maxUnit: 70,
      ariaLabel: 'A small piece and a big shape',
    }),
    hint: 'Picture the piece sliding into the big shape. Draw lines to split the big shape into pieces.',
    checkWork: `${c.n} ${plural(c.kind)} fit together with no gaps to make the big shape.`,
  }
}

// ===========================================================================
// 2.8E — take shapes apart
// ===========================================================================

interface Decomp {
  id: string
  outline: SP[]
  cuts: [SP, SP][]
  /** Piece counts by kind. */
  parts: { triangle?: number; square?: number; rectangle?: number }
  /** "1 square and 2 triangles" */
  list: string
  /** Lists that are wrong (none may also be true; a square is also a rectangle). */
  wrong: string[]
  /** A piece to shade for "what is left?", and the name of the rest. */
  remove?: { piece: SP[]; left: string; wrong: string[] }
}

export const DECOMPS: readonly Decomp[] = [
  {
    id: 'rect-diag', outline: [[0, 0], [4, 0], [4, 2.4], [0, 2.4]], cuts: [[[0, 0], [4, 2.4]]], parts: { triangle: 2 }, list: '2 triangles',
    wrong: ['2 rectangles', '1 triangle and 1 square', '3 triangles'],
    remove: { piece: [[0, 0], [4, 2.4], [0, 2.4]], left: 'triangle', wrong: ['rectangle', 'square', 'pentagon'] },
  },
  {
    id: 'sq-diag', outline: [[0, 0], [3, 0], [3, 3], [0, 3]], cuts: [[[0, 3], [3, 0]]], parts: { triangle: 2 }, list: '2 triangles',
    wrong: ['2 squares', '2 rectangles', '4 triangles'],
    remove: { piece: [[0, 3], [3, 0], [3, 3]], left: 'triangle', wrong: ['square', 'rectangle', 'hexagon'] },
  },
  { id: 'sq-x', outline: [[0, 0], [3, 0], [3, 3], [0, 3]], cuts: [[[0, 0], [3, 3]], [[0, 3], [3, 0]]], parts: { triangle: 4 }, list: '4 triangles', wrong: ['2 triangles', '4 squares', '3 triangles'] },
  { id: 'rect-x', outline: [[0, 0], [4, 0], [4, 2.4], [0, 2.4]], cuts: [[[0, 0], [4, 2.4]], [[0, 2.4], [4, 0]]], parts: { triangle: 4 }, list: '4 triangles', wrong: ['2 triangles', '4 rectangles', '5 triangles'] },
  {
    id: 'rect-sq-off', outline: [[0, 0], [5, 0], [5, 2], [0, 2]], cuts: [[[2, 0], [2, 2]]], parts: { square: 1, rectangle: 1 }, list: '1 square and 1 rectangle',
    wrong: ['2 squares', '2 triangles', '1 square and 1 triangle'],
    remove: { piece: [[0, 0], [2, 0], [2, 2], [0, 2]], left: 'rectangle', wrong: ['square', 'triangle', 'pentagon'] },
  },
  { id: 'sq-half', outline: [[0, 0], [3, 0], [3, 3], [0, 3]], cuts: [[[1.5, 0], [1.5, 3]]], parts: { rectangle: 2 }, list: '2 rectangles', wrong: ['2 squares', '2 triangles', '3 rectangles'] },
  { id: 'sq-4', outline: [[0, 0], [4, 0], [4, 4], [0, 4]], cuts: [[[2, 0], [2, 4]], [[0, 2], [4, 2]]], parts: { square: 4 }, list: '4 squares', wrong: ['2 squares', '4 triangles', '3 squares'] },
  { id: 'rect-3strips', outline: [[0, 0], [4.5, 0], [4.5, 2.4], [0, 2.4]], cuts: [[[1.5, 0], [1.5, 2.4]], [[3, 0], [3, 2.4]]], parts: { rectangle: 3 }, list: '3 rectangles', wrong: ['3 squares', '2 rectangles', '3 triangles'] },
  { id: 'hex-6', outline: HEX, cuts: [[HEX[0], HEX[3]], [HEX[1], HEX[4]], [HEX[2], HEX[5]]], parts: { triangle: 6 }, list: '6 triangles', wrong: ['5 triangles', '3 triangles', '6 squares'] },
  {
    id: 'hex-rect', outline: HEX, cuts: [[HEX[1], HEX[5]], [HEX[2], HEX[4]]], parts: { rectangle: 1, triangle: 2 }, list: '1 rectangle and 2 triangles',
    wrong: ['3 triangles', '1 square and 2 triangles', '2 rectangles and 1 triangle'],
  },
  {
    id: 'house-cut', outline: [[0, 0], [3, 0], [3, 3], [1.5, 5], [0, 3]], cuts: [[[0, 3], [3, 3]]], parts: { square: 1, triangle: 1 }, list: '1 square and 1 triangle',
    wrong: ['2 triangles', '2 squares', '1 square and 2 triangles'],
    remove: { piece: [[0, 3], [3, 3], [1.5, 5]], left: 'square', wrong: ['triangle', 'pentagon', 'hexagon'] },
  },
  {
    id: 'rect-sq-tri', outline: [[0, 0], [4, 0], [4, 2], [0, 2]], cuts: [[[2, 0], [2, 2]], [[2, 0], [4, 2]]], parts: { square: 1, triangle: 2 }, list: '1 square and 2 triangles',
    wrong: ['3 triangles', '2 squares and 1 triangle', '1 square and 1 triangle'],
  },
  { id: 'rect-3tri', outline: [[0, 0], [4, 0], [4, 2.4], [0, 2.4]], cuts: [[[0, 0], [2, 2.4]], [[2, 2.4], [4, 0]]], parts: { triangle: 3 }, list: '3 triangles', wrong: ['2 triangles', '4 triangles', '1 square and 2 triangles'] },
  { id: 'rect-2sq', outline: [[0, 0], [4, 0], [4, 2], [0, 2]], cuts: [[[2, 0], [2, 2]]], parts: { square: 2 }, list: '2 squares', wrong: ['2 triangles', '1 square and 1 triangle', '3 squares'] },
  {
    id: 'pent-cut', outline: [[0, 0], [4, 0], [5.6, 1.25], [4, 2.5], [0, 2.5]], cuts: [[[4, 0], [4, 2.5]]], parts: { rectangle: 1, triangle: 1 }, list: '1 rectangle and 1 triangle',
    wrong: ['2 triangles', '2 rectangles', '1 square and 1 triangle'],
    remove: { piece: [[4, 0], [5.6, 1.25], [4, 2.5]], left: 'rectangle', wrong: ['triangle', 'pentagon', 'square'] },
  },
]

const totalPieces = (d: Decomp) => (d.parts.triangle ?? 0) + (d.parts.square ?? 0) + (d.parts.rectangle ?? 0)

function decompFig(d: Decomp, ariaLabel = 'A shape with dashed cut lines'): string {
  return shapeFigure({ polys: [d.outline], dashed: d.cuts, maxW: 300, maxH: 180, maxUnit: 50, ariaLabel })
}

function eOneCut(): ProblemParts {
  const d = pick(DECOMPS.filter((x) => x.cuts.length === 1))
  const name = who()
  return {
    ...multipleChoice(`${name} cuts on the dashed line. What 2 pieces does ${name} get?`, d.list, sample(d.wrong, 3)),
    figureSvg: decompFig(d),
    hint: 'Look at each side of the dashed line. Count the sides of each piece.',
    checkWork: `One cut makes 2 pieces: ${d.list}.`,
  }
}

function eCountPieces(): ProblemParts {
  const d = pick(DECOMPS.filter((x) => x.cuts.length >= 2))
  const n = totalPieces(d)
  const name = who()
  return {
    questionText: `${name} cuts this shape on the dashed lines. How many pieces does ${name} get?`,
    correctAnswer: String(n),
    figureSvg: decompFig(d),
    hint: 'Touch each piece once as you count.',
    checkWork: `Count the pieces: ${countUp(n)}. ${name} gets ${d.list}.`,
  }
}

function eWhatIsLeft(): ProblemParts {
  const d = pick(DECOMPS.filter((x) => x.remove))
  const r = d.remove!
  const name = who()
  return {
    ...multipleChoice(`${name} cuts off the dark piece. What shape is left?`, r.left, r.wrong),
    figureSvg: shapeFigure({ polys: [d.outline], fills: [0.12], shaded: [r.piece], dashed: d.cuts, maxW: 300, maxH: 180, maxUnit: 50, ariaLabel: 'A shape with a dark piece to cut off' }),
    hint: 'Cover the dark piece with your hand. Count the sides of the light part.',
    checkWork: `The light part has ${r.left === 'triangle' ? '3 sides' : r.left === 'square' ? '4 sides, all the same length, and square corners' : '4 sides and square corners'}. It is ${withArticle(r.left)}.`,
  }
}

function eCountKind(): ProblemParts {
  const d = pick(DECOMPS.filter((x) => Object.keys(x.parts).length >= 2 || x.cuts.length >= 2))
  const kinds = (Object.keys(d.parts) as ('triangle' | 'square' | 'rectangle')[]).filter((k) => !(k === 'rectangle' && d.parts.square))
  const kind = pick(kinds)
  const n = d.parts[kind]!
  const name = who()
  return {
    questionText: `${name} cuts on the dashed lines. How many of the pieces are ${plural(kind)}?`,
    correctAnswer: String(n),
    figureSvg: decompFig(d),
    hint: `Look at each piece. Count the sides. Which ones are ${plural(kind)}?`,
    checkWork: `The pieces are ${d.list}. So ${n} ${n === 1 ? `piece is ${withArticle(kind)}` : `pieces are ${plural(kind)}`}.`,
  }
}

function eNameAll(): ProblemParts {
  const d = pick(DECOMPS.filter((x) => x.cuts.length >= 2))
  const name = who()
  return {
    ...multipleChoice(`${name} cuts on the dashed lines. Which list names all the pieces?`, d.list, sample(d.wrong, 3)),
    figureSvg: decompFig(d),
    hint: 'Count the pieces first. Then name each piece by counting its sides.',
    checkWork: `There are ${totalPieces(d)} pieces: ${d.list}.`,
  }
}

type Cut = [SP, SP]

function eHalves(): ProblemParts {
  const base = pick(['rectangle', 'square', 'circle', 'hexagon'] as const)
  let outline: SP[]
  let equal: Cut[]
  let unequal: Cut[]
  if (base === 'rectangle') {
    outline = [[0, 0], [4, 0], [4, 2.4], [0, 2.4]]
    equal = [[[2, 0], [2, 2.4]], [[0, 1.2], [4, 1.2]], [[0, 0], [4, 2.4]]]
    unequal = [[[1.1, 0], [1.1, 2.4]], [[3, 0], [3, 2.4]], [[0, 0.6], [4, 0.6]], [[0, 1.9], [4, 1.9]], [[0, 0], [4, 1.1]], [[1, 0], [4, 2.4]]]
  } else if (base === 'square') {
    outline = [[0, 0], [3, 0], [3, 3], [0, 3]]
    equal = [[[1.5, 0], [1.5, 3]], [[0, 1.5], [3, 1.5]], [[0, 0], [3, 3]], [[0, 3], [3, 0]]]
    unequal = [[[0.8, 0], [0.8, 3]], [[2.2, 0], [2.2, 3]], [[0, 0.8], [3, 0.8]], [[0, 0], [3, 1.6]], [[0, 2.2], [3, 2.2]]]
  } else if (base === 'circle') {
    outline = Array.from({ length: 60 }, (_, k) => [1.5 * Math.cos((2 * Math.PI * k) / 60), 1.5 * Math.sin((2 * Math.PI * k) / 60)] as const)
    equal = [[[-1.5, 0], [1.5, 0]], [[0, -1.5], [0, 1.5]]]
    const chord = (x: number): Cut => [[x, -Math.sqrt(2.25 - x * x)], [x, Math.sqrt(2.25 - x * x)]]
    const hchord = (y: number): Cut => [[-Math.sqrt(2.25 - y * y), y], [Math.sqrt(2.25 - y * y), y]]
    unequal = [chord(0.7), chord(-0.7), hchord(0.75), hchord(-0.7)]
  } else {
    outline = HEX
    equal = [[HEX[0], HEX[3]], [HEX[1], HEX[4]], [[0, -S3], [0, S3]]]
    unequal = [[HEX[1], HEX[5]], [HEX[2], HEX[4]], [HEX[0], HEX[2]], [HEX[1], HEX[3]]]
  }
  const draw = (cut: Cut) => shapeDrawing({ polys: [outline], dashed: [cut], maxW: 150, maxH: 116, maxUnit: 50 })
  const { figureSvg, letter } = placeCorrect(draw(pick(equal)), sample(unequal, 3).map(draw), 'Four shapes, each with a dashed line, labeled A, B, C, and D')
  return {
    ...panelChoice('Which shape is cut into halves?', letter),
    figureSvg,
    hint: 'Halves are 2 parts that are exactly the same size. Would the 2 parts match if you put one on the other?',
    checkWork: `In shape ${letter}, the 2 parts are the same size. They are halves. In the others, one part is bigger.`,
  }
}

function eSameTriangles(): ProblemParts {
  const outline: SP[] = [[0, 0], [4, 0], [4, 2.4], [0, 2.4]]
  const right: Cut[][] = [[[[0, 0], [4, 2.4]]], [[[0, 2.4], [4, 0]]]]
  const wrong: { cuts: Cut[] }[] = [
    { cuts: [[[2, 0], [2, 2.4]]] }, // 2 rectangles
    { cuts: [[[0, 0], [2, 2.4]]] }, // a triangle and a 4-sided piece
    { cuts: [[[0, 0], [2, 2.4]], [[2, 2.4], [4, 0]]] }, // 3 triangles
    { cuts: [[[0, 1.2], [4, 1.2]]] }, // 2 rectangles
    { cuts: [[[0, 0], [4, 1.2]]] }, // a triangle and a 4-sided piece
  ]
  const draw = (cuts: Cut[]) => shapeDrawing({ polys: [outline], dashed: cuts, maxW: 150, maxH: 116, maxUnit: 50 })
  const { figureSvg, letter } = placeCorrect(draw(pick(right)), sample(wrong, 3).map((w) => draw(w.cuts)), 'Four rectangles with dashed cut lines, labeled A, B, C, and D')
  return {
    ...panelChoice('Which cut makes 2 triangles that are the same size and shape?', letter),
    figureSvg,
    hint: 'Look at the 2 pieces each cut makes. Are both pieces triangles? Would they match if you put one on top of the other?',
    checkWork: `Shape ${letter} is cut from corner to corner. That makes 2 triangles that match.`,
  }
}

// ===========================================================================

export const teks28Templates: ProblemTemplate[] = [
  // 2.8A
  T('2.8A-pick-sides-vertices-easy', '2.8A', 'Find the shape with n sides and n vertices', 'easy', 'multiple-choice', aPickShape),
  T('2.8A-sides-to-vertices-easy', '2.8A', 'Same number of sides and vertices', 'easy', 'integer', aSidesToVertices),
  T('2.8A-name-from-attributes-easy', '2.8A', 'Name a shape from its sides and vertices', 'easy', 'multiple-choice', aNameFromAttributes),
  T('2.8A-not-example-medium', '2.8A', 'Which shape does not fit?', 'medium', 'multiple-choice', aNotExample),
  T('2.8A-connect-dots-medium', '2.8A', 'Connect the dots: how many sides?', 'medium', 'integer', aConnectDots),
  T('2.8A-finish-shape-hard', '2.8A', 'Finish the shape: how many more sides?', 'hard', 'integer', aFinishShape),
  T('2.8A-more-sides-hard', '2.8A', 'More or fewer sides than a known shape', 'hard', 'integer', aMoreSides),
  // 2.8B
  T('2.8B-name-solid-easy', '2.8B', 'Name the solid', 'easy', 'multiple-choice', bNameSolid),
  T('2.8B-can-roll-easy', '2.8B', 'Which solid can roll?', 'easy', 'multiple-choice', bCanRoll),
  T('2.8B-count-faces-easy', '2.8B', 'Count the faces', 'easy', 'integer', bCountFaces),
  T('2.8B-vertices-edges-medium', '2.8B', 'Count vertices or edges', 'medium', 'integer', bVerticesEdges),
  T('2.8B-attribute-medium', '2.8B', 'Which solid has this attribute?', 'medium', 'multiple-choice', bAttribute),
  T('2.8B-cube-is-prism-medium', '2.8B', 'A cube is a special rectangular prism', 'medium', 'multiple-choice', bCubeIsPrism),
  T('2.8B-sort-solids-medium', '2.8B', 'Sort solids: roll or flat faces', 'medium', 'integer', bSortGrid),
  T('2.8B-robot-count-medium', '2.8B', 'Count the solids in a robot', 'medium', 'integer', bRobotCount),
  T('2.8B-riddle-hard', '2.8B', 'Solid riddles', 'hard', 'multiple-choice', bRiddle),
  T('2.8B-two-solids-total-hard', '2.8B', 'Faces, edges, or vertices of two solids', 'hard', 'integer', bTwoSolidsTotal),
  // 2.8C
  T('2.8C-count-sides-easy', '2.8C', 'Count the sides', 'easy', 'integer', () => cCountEasy('sides')),
  T('2.8C-count-vertices-easy', '2.8C', 'Count the vertices', 'easy', 'integer', () => cCountEasy('vertices')),
  T('2.8C-name-polygon-easy', '2.8C', 'Name the polygon', 'easy', 'multiple-choice', cNamePolygon),
  T('2.8C-find-named-easy', '2.8C', 'Find the hexagon (or pentagon, octagon...)', 'easy', 'multiple-choice', cFindNamed),
  T('2.8C-count-big-medium', '2.8C', 'Count sides or vertices, up to 12', 'medium', 'integer', cCountBig),
  T('2.8C-odd-one-out-medium', '2.8C', 'Which shape has a different number of sides?', 'medium', 'multiple-choice', cOddOneOut),
  T('2.8C-how-many-are-medium', '2.8C', 'How many of these are pentagons?', 'medium', 'integer', cHowManyAre),
  T('2.8C-not-polygon-medium', '2.8C', 'Which shape is not a polygon?', 'medium', 'multiple-choice', cNotPolygon),
  T('2.8C-sort-rule-hard', '2.8C', 'Sort shapes by a rule', 'hard', 'integer', cSortRule),
  T('2.8C-compare-two-hard', '2.8C', 'How many more sides?', 'hard', 'integer', cCompareTwo),
  T('2.8C-total-vertices-hard', '2.8C', 'Vertices of shapes named in words', 'hard', 'integer', cTotalVertices),
  T('2.8C-group-name-hard', '2.8C', 'Name a group of different-looking shapes', 'hard', 'multiple-choice', cGroupName),
  // 2.8D
  T('2.8D-name-new-shape-easy', '2.8D', 'Put pieces together: name the new shape', 'easy', 'multiple-choice', dName),
  T('2.8D-how-many-pieces-easy', '2.8D', 'How many pieces make this shape?', 'easy', 'integer', dHowManyPieces),
  T('2.8D-net-medium', '2.8D', 'What solid does this paper fold into?', 'medium', 'multiple-choice', dNet),
  T('2.8D-faces-build-medium', '2.8D', 'Build a solid from flat faces', 'medium', 'multiple-choice', dFacesBuild),
  T('2.8D-stack-cubes-medium', '2.8D', 'Glue cubes together: what solid?', 'medium', 'multiple-choice', dStackCubes),
  T('2.8D-composite-sides-hard', '2.8D', 'Sides of a shape made from pieces', 'hard', 'integer', dCompositeSides),
  T('2.8D-how-many-fit-hard', '2.8D', 'How many pieces cover the big shape?', 'hard', 'integer', dHowManyFit),
  // 2.8E
  T('2.8E-one-cut-easy', '2.8E', 'One cut: name the 2 pieces', 'easy', 'multiple-choice', eOneCut),
  T('2.8E-count-pieces-easy', '2.8E', 'Cut on the lines: how many pieces?', 'easy', 'integer', eCountPieces),
  T('2.8E-what-is-left-easy', '2.8E', 'Cut a piece off: what is left?', 'easy', 'multiple-choice', eWhatIsLeft),
  T('2.8E-count-kind-medium', '2.8E', 'How many pieces are triangles?', 'medium', 'integer', eCountKind),
  T('2.8E-halves-medium', '2.8E', 'Which shape is cut into halves?', 'medium', 'multiple-choice', eHalves),
  T('2.8E-name-all-pieces-hard', '2.8E', 'Name all the pieces', 'hard', 'multiple-choice', eNameAll),
  T('2.8E-same-triangles-hard', '2.8E', 'Cut a rectangle into 2 matching triangles', 'hard', 'multiple-choice', eSameTriangles),
]
