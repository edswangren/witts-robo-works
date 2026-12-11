export interface TeksStandard {
  code: string
  title: string
  description: string
  /** Key skill: feeds a Grade 3 readiness standard (docs/curriculum.md). Shown as a "★" badge. */
  readiness?: boolean
}

export interface TeksStrand {
  id: number
  name: string
  /** Knowledge-and-skills statements in this strand, e.g. ['2.2', '2.3']. */
  teks: string[]
  /** Student expectations, e.g. { code: '2.2A', ... }. Colors come from src/config/strand-styles.ts. */
  standards: TeksStandard[]
}

// Grade 2 TEKS student expectations (19 TAC §111.4). 2.1 process standards are not listed (not assessed alone).
// Grade 2 has no state test; `readiness` marks the "key skills" that feed the Grade 3 readiness standards
// (docs/curriculum.md).
export const strands: TeksStrand[] = [
  {
    id: 1,
    name: 'Number & Operations',
    teks: ['2.2', '2.3', '2.4', '2.5', '2.6'],
    standards: [
      { code: '2.2A', title: 'Build numbers', description: 'Compose and decompose numbers up to 1,200 as thousands, hundreds, tens, and ones in more than one way', readiness: true },
      { code: '2.2B', title: 'Number forms', description: 'Use standard, word, and expanded forms for numbers up to 1,200' },
      { code: '2.2C', title: 'More or less', description: 'Make a number that is greater than or less than a given number up to 1,200' },
      { code: '2.2D', title: 'Compare numbers', description: 'Compare and order numbers up to 1,200 using words and >, <, or =', readiness: true },
      { code: '2.2E', title: 'Place it on a number line', description: 'Find where a number goes on an open number line' },
      { code: '2.2F', title: 'Read a number line', description: 'Name the number at a point on a number line' },
      { code: '2.3A', title: 'Halves, fourths, eighths', description: 'Split shapes into equal parts and name the parts with words', readiness: true },
      { code: '2.3B', title: 'More parts, smaller parts', description: 'The more equal parts a whole is cut into, the smaller each part', readiness: true },
      { code: '2.3C', title: 'Count the parts', description: 'Count fractional parts past one whole and know how many parts make one whole' },
      { code: '2.3D', title: 'Equal or not?', description: 'Tell examples and non-examples of halves, fourths, and eighths' },
      { code: '2.4A', title: 'Fast facts', description: 'Add and subtract within 20 with automaticity', readiness: true },
      { code: '2.4B', title: 'Add & subtract 2-digit', description: 'Add up to four 2-digit numbers and subtract 2-digit numbers', readiness: true },
      { code: '2.4C', title: 'Story problems to 1,000', description: 'Solve one- and two-step addition and subtraction word problems within 1,000', readiness: true },
      { code: '2.4D', title: 'Match the story', description: 'Match a number sentence within 1,000 to a story problem' },
      { code: '2.5A', title: 'Count coins', description: 'Find the value of a group of coins up to one dollar' },
      { code: '2.5B', title: 'Write money', description: 'Use ¢, $, and a decimal point to write the value of coins' },
      { code: '2.6A', title: 'Equal groups', description: 'Join equal groups to find how many in all', readiness: true },
      { code: '2.6B', title: 'Share equally', description: 'Split a group into equal groups', readiness: true },
    ],
  },
  {
    id: 2,
    name: 'Algebraic Reasoning',
    teks: ['2.7'],
    standards: [
      { code: '2.7A', title: 'Even or odd', description: 'Decide if a number up to 40 is even or odd by making pairs' },
      { code: '2.7B', title: '10 or 100 more or less', description: 'Find 10 or 100 more or less than a number up to 1,200' },
      { code: '2.7C', title: 'Find the missing number', description: 'Solve addition and subtraction stories with the unknown in any spot', readiness: true },
    ],
  },
  {
    id: 3,
    name: 'Geometry & Measurement',
    teks: ['2.8', '2.9'],
    standards: [
      { code: '2.8A', title: 'Sides & vertices', description: 'Make 2-D shapes from attributes like number of sides and vertices' },
      { code: '2.8B', title: '3-D solids', description: 'Sort spheres, cones, cylinders, rectangular prisms, cubes, and triangular prisms by attributes' },
      { code: '2.8C', title: 'Sort polygons', description: 'Classify polygons with 12 or fewer sides by sides and vertices', readiness: true },
      { code: '2.8D', title: 'Put shapes together', description: 'Compose 2-D shapes and 3-D solids with given attributes' },
      { code: '2.8E', title: 'Take shapes apart', description: 'Decompose 2-D shapes and name the parts' },
      { code: '2.9A', title: 'Measure with units', description: 'Find length with same-size units laid end to end' },
      { code: '2.9B', title: 'Bigger unit, fewer units', description: 'The bigger the unit, the fewer units it takes to measure a length' },
      { code: '2.9C', title: 'Distance on a number line', description: 'Show whole numbers as distances on a number line' },
      { code: '2.9D', title: 'Use a ruler', description: 'Measure length to the nearest marked unit with a ruler' },
      { code: '2.9E', title: 'Length problems', description: 'Solve problems about length, including estimating' },
      { code: '2.9F', title: 'Area with squares', description: 'Find the area of a rectangle by counting square units', readiness: true },
      { code: '2.9G', title: 'Tell time', description: 'Read and write time to the minute on analog and digital clocks; a.m. and p.m.' },
    ],
  },
  {
    id: 4,
    name: 'Data Analysis',
    teks: ['2.10'],
    standards: [
      { code: '2.10A', title: 'What a graph shows', description: 'A bar length or number of pictures shows how many are in a category' },
      { code: '2.10B', title: 'Make a graph', description: 'Organize data with up to four categories in pictographs and bar graphs', readiness: true },
      { code: '2.10C', title: 'Graph story problems', description: 'Solve one-step addition and subtraction problems with pictographs and bar graphs' },
      { code: '2.10D', title: 'What the graph tells us', description: 'Draw conclusions and make predictions from a graph' },
    ],
  },
  {
    id: 5,
    name: 'Personal Financial Literacy',
    teks: ['2.11'],
    standards: [
      { code: '2.11A', title: 'Saving adds up', description: 'Find how money saved grows into a larger amount over time' },
      { code: '2.11B', title: 'Save or spend', description: 'Saving is a choice instead of spending' },
      { code: '2.11C', title: 'Deposit or withdrawal', description: 'Tell a deposit from a withdrawal' },
      { code: '2.11D', title: 'Borrowing', description: 'Examples of borrowing; responsible vs. irresponsible borrowing' },
      { code: '2.11E', title: 'Lending', description: 'Examples of lending, and the benefits and costs of a lending choice' },
      { code: '2.11F', title: 'Makers & buyers', description: 'Producers vs. consumers, and the cost to make a simple item' },
    ],
  },
]

export function getStrand(id: number): TeksStrand | undefined {
  return strands.find((s) => s.id === id)
}

/** A Grade 2 standard by code. */
export function getStandardByCode(code: string): TeksStandard | undefined {
  for (const s of strands) {
    const found = s.standards.find((st) => st.code === code)
    if (found) return found
  }
  return undefined
}

export function getStrandForCode(code: string): TeksStrand | undefined {
  return strands.find((s) => s.standards.some((st) => st.code === code))
}
