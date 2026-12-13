import type { Locator, Page } from '@playwright/test'
import {
  test,
  expect,
  go,
  answer,
  clearStorageOnLoad,
  nextButton,
  expectNoHorizontalOverflow,
  settle,
  TOTAL_REPS,
} from './fixtures'

test.beforeEach(async ({ page }) => {
  await clearStorageOnLoad(page)
  await page.clock.setFixedTime(new Date(2026, 11, 9, 10, 0, 0))
})

function nav(page: Page) {
  return page.getByRole('navigation', { name: 'Main' }).filter({ visible: true })
}

const canvas = (page: Page) => page.getByTestId('robot-canvas')
const onRobot = (page: Page, id: string) => canvas(page).locator(`[data-part="${id}"]`)
const inBox = (page: Page, id: string) => page.locator(`[data-box-part="${id}"]`)

/** A placed part's translate(x y) and the rest of its transform. */
async function placement(part: Locator) {
  const t = (await part.getAttribute('transform'))!
  const m = t.match(/translate\(([-\d.]+) ([-\d.]+)\) rotate\(([-\d.]+)\)/)!
  const flipped = (await part.locator(':scope > g').first().getAttribute('transform')) === 'scale(-1 1)'
  return { x: Number(m[1]), y: Number(m[2]), rot: Number(m[3]), flipped }
}

async function playSet(page: Page, route: string, wrong: number[] = []) {
  await go(page, route)
  for (let rep = 1; rep <= TOTAL_REPS; rep++) {
    await answer(page, !wrong.includes(rep))
    await nextButton(page).click()
  }
  await expect(page.getByRole('heading', { name: 'Build complete!' })).toBeVisible()
}

/** Builds already in the log: a clean 10/10 and a 9, so a starter kit, two medals, and a few extras. */
async function seedBuilds(page: Page) {
  await page.addInitScript(() => {
    if (localStorage.getItem('wrw-sessions')) return
    const at = (d: number) => new Date(2026, 11, d, 12).toISOString()
    const s = (teksCode: string, correct: number, d: number) => ({
      id: `${teksCode}-${d}`, date: at(d), teksCode, difficulty: 'easy', totalProblems: 10, correct, mistakes: [],
      hintsUsed: Array(10).fill(false),
    })
    localStorage.setItem('wrw-sessions', JSON.stringify({ version: 1, sessions: [s('2.4C', 10, 1), s('2.4A', 9, 2)] }))
  })
}

test('an empty robot bay says how to get parts', async ({ page }) => {
  await go(page, '/robot')
  await expect(page.getByRole('heading', { name: "Witt's Robot", level: 1 })).toBeVisible()
  await expect(page.getByText(/^0 of \d+ parts$/)).toBeVisible()
  await expect(page.getByText('Finish a build to get your first robot parts!')).toBeVisible()
  await expect(page.locator('[data-locked-part="arm-claw-1"]')).toContainText('Win your first medal.')
  await expect(page.locator('[data-locked-part="head-box"]')).toContainText('Finish your first build.')
  await expect(page.getByTestId('robot-dot')).toHaveCount(0)
  await expectNoHorizontalOverflow(page, 'on empty robot bay')
})

test('a build unlocks parts, lights the tab, and Witt adds them to his robot', async ({ page }) => {
  // 10/10 with no hints: First Bolt (starter kit), Perfect Robot, Solo Builder, and a first medal.
  await playSet(page, '/practice/2.4C?d=easy')
  const card = page.locator('section').filter({ hasText: 'new robot parts!' })
  await expect(card.getByRole('heading', { name: '11 new robot parts!' })).toBeVisible()
  for (const name of ['Box Head', 'Claw Arm', 'Gold Star', 'Idea Bulb']) await expect(card.getByText(name, { exact: true })).toBeVisible()
  await expect(card.getByText('1 more medal and you get the Bulb Antenna!')).toBeVisible()
  await expectNoHorizontalOverflow(page, 'on finish screen with new parts')

  // Leaving the build lights the robot tab.
  await nav(page).getByRole('link', { name: 'Workshop' }).click()
  await expect(nav(page).getByTestId('robot-dot')).toBeVisible()
  await expect(nav(page).getByRole('link', { name: 'My Robot 11 new' }).or(nav(page).getByRole('link', { name: 'Robot 11 new' }))).toBeVisible()
  await page.getByRole('link', { name: '🤖 11 robot parts' }).click()

  await expect(page.getByText(/^11 of \d+ parts$/)).toBeVisible()
  await expect(page.getByTestId('robot-dot')).toHaveCount(0)
  await expect(inBox(page, 'arm-claw-1')).toContainText('New!')

  // Tap to add: each part lands on its spot, and two arms make a mirrored pair.
  for (const id of ['body-box', 'head-box', 'arm-claw-1', 'arm-spring-1']) await inBox(page, id).click()
  await expect(onRobot(page, 'body-box')).toBeVisible()
  await expect(inBox(page, 'body-box')).toHaveCount(0)
  const claw = await placement(onRobot(page, 'arm-claw-1'))
  const spring = await placement(onRobot(page, 'arm-spring-1'))
  expect(claw.x).toBeGreaterThan(160)
  expect(claw.flipped).toBe(false)
  expect(spring.x).toBeLessThan(160)
  expect(spring.flipped).toBe(true)
  await expectNoHorizontalOverflow(page, 'on robot bay with a robot')

  // Seen now: the tags are gone after a reload, and the robot is still built.
  await page.reload()
  await expect(page.getByText('New!')).toHaveCount(0)
  expect(await placement(onRobot(page, 'arm-claw-1'))).toEqual(claw)
  await expect(onRobot(page, 'head-box')).toBeVisible()
})

test('drag a part, and it stays where Witt dropped it', async ({ page }) => {
  await seedBuilds(page)
  await go(page, '/robot')
  await inBox(page, 'head-box').click()
  const head = onRobot(page, 'head-box')
  await settle(page)
  const before = await placement(head)
  const box = (await head.boundingBox())!
  const svg = (await canvas(page).boundingBox())!
  const scale = svg.width / 320
  const cx = box.x + box.width / 2
  const cy = box.y + box.height / 2
  await page.mouse.move(cx, cy)
  await page.mouse.down()
  await page.mouse.move(cx + 30 * scale, cy + 50 * scale, { steps: 6 })
  await page.mouse.move(cx + 60 * scale, cy + 100 * scale, { steps: 6 })
  await page.mouse.up()
  const after = await placement(head)
  // Within a canvas unit or two: the mouse moves in whole pixels.
  expect(Math.abs(after.x - (before.x + 60))).toBeLessThan(2)
  expect(Math.abs(after.y - (before.y + 100))).toBeLessThan(2)
  await expect(head).toHaveAttribute('aria-pressed', 'true')

  await page.reload()
  const saved = await placement(onRobot(page, 'head-box'))
  expect(saved.x).toBeCloseTo(after.x, 1)
  expect(saved.y).toBeCloseTo(after.y, 1)

  // A part can't be dragged off the build area.
  const b2 = (await onRobot(page, 'head-box').boundingBox())!
  await page.mouse.move(b2.x + b2.width / 2, b2.y + b2.height / 2)
  await page.mouse.down()
  await page.mouse.move(svg.x - 200, svg.y - 200, { steps: 4 })
  await page.mouse.up()
  const edge = await placement(onRobot(page, 'head-box'))
  expect(edge.x).toBeGreaterThanOrEqual(0)
  expect(edge.y).toBeGreaterThanOrEqual(0)
})

test('flip, turn, and put back, all saved', async ({ page }) => {
  await seedBuilds(page)
  await go(page, '/robot')
  await inBox(page, 'arm-claw-1').click()
  const arm = onRobot(page, 'arm-claw-1')
  await expect(page.getByText('Claw Arm', { exact: true }).first()).toBeVisible()
  await page.getByRole('button', { name: 'Flip' }).click()
  await page.getByRole('button', { name: 'Turn' }).click()
  await page.getByRole('button', { name: 'Turn' }).click()
  expect(await placement(arm)).toMatchObject({ rot: 90, flipped: true })

  await page.reload()
  expect(await placement(onRobot(page, 'arm-claw-1'))).toMatchObject({ rot: 90, flipped: true })
  await expect(page.getByRole('button', { name: 'Flip' })).toHaveCount(0)

  // Tap it on the robot to pick it, then put it back in the box.
  await onRobot(page, 'arm-claw-1').click()
  await page.getByRole('button', { name: 'Put back' }).click()
  await expect(onRobot(page, 'arm-claw-1')).toHaveCount(0)
  await expect(inBox(page, 'arm-claw-1')).toBeVisible()
  await page.reload()
  await expect(onRobot(page, 'arm-claw-1')).toHaveCount(0)
  await expect(inBox(page, 'arm-claw-1')).toBeVisible()
})

/** Placed part ids in draw order, back to front. */
const drawOrder = (page: Page) => canvas(page).locator('[data-part]').evaluateAll((els) => els.map((e) => e.getAttribute('data-part')))

test('arms draw in front of the body, and a part being dragged draws on top', async ({ page }) => {
  // Instant scroll back to the robot after each add, so the part is where we measure it.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await seedBuilds(page)
  await go(page, '/robot')
  for (const id of ['arm-claw-1', 'body-box', 'head-box']) await inBox(page, id).click()
  expect(await drawOrder(page)).toEqual(['body-box', 'arm-claw-1', 'head-box'])

  // Mid-drag, the claw is on top of everything; dropped, it goes back between body and head.
  const claw = (await onRobot(page, 'arm-claw-1').boundingBox())!
  const svg = (await canvas(page).boundingBox())!
  await page.mouse.move(claw.x + claw.width / 2, claw.y + claw.height / 2)
  await page.mouse.down()
  await page.mouse.move(svg.x + svg.width / 2, svg.y + svg.height * 0.3, { steps: 6 })
  expect(await drawOrder(page)).toEqual(['body-box', 'head-box', 'arm-claw-1'])
  await page.mouse.up()
  expect(await drawOrder(page)).toEqual(['body-box', 'arm-claw-1', 'head-box'])
})

test('Clear asks first, then puts every part back in the box', async ({ page }) => {
  await seedBuilds(page)
  await go(page, '/robot')
  await expect(page.getByRole('button', { name: 'Clear' })).toHaveCount(0)
  for (const id of ['body-box', 'head-box', 'arm-claw-1']) await inBox(page, id).click()

  // "Keep it" changes nothing.
  await page.getByRole('button', { name: 'Clear' }).click()
  const dialog = page.getByRole('dialog', { name: 'Clear your robot?' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Keep it' }).click()
  await expect(dialog).toBeHidden()
  await expect(canvas(page).locator('[data-part]')).toHaveCount(3)

  await page.getByRole('button', { name: 'Clear' }).click()
  await dialog.getByRole('button', { name: 'Yes, clear it' }).click()
  await expect(canvas(page).locator('[data-part]')).toHaveCount(0)
  await expect(inBox(page, 'arm-claw-1')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Clear' })).toHaveCount(0)
  await page.reload()
  await expect(canvas(page).locator('[data-part]')).toHaveCount(0)
})

test('parts move by keyboard', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard test is desktop only')
  await seedBuilds(page)
  await go(page, '/robot')
  await inBox(page, 'body-box').click()
  const body = onRobot(page, 'body-box')
  const start = await placement(body)
  await body.focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Shift+ArrowDown')
  await page.keyboard.press('f')
  await page.keyboard.press('r')
  const moved = await placement(body)
  expect(moved.x).toBeCloseTo(start.x + 0.02 * 320, 0)
  expect(moved.y).toBeCloseTo(start.y + 0.08 * 400, 0)
  expect(moved).toMatchObject({ rot: 45, flipped: true })
  await page.keyboard.press('Delete')
  await expect(body).toHaveCount(0)
  await expect(inBox(page, 'body-box')).toBeVisible()
})

test('a low score still gets the starter kit, and shows no medal hint', async ({ page }) => {
  await playSet(page, '/practice/2.2A?d=easy', [1, 2, 3, 4, 5])
  await expect(page.getByRole('heading', { name: '8 new robot parts!' })).toBeVisible()
  await expect(page.getByText(/more medal/)).toHaveCount(0)
  await page.getByRole('link', { name: 'Add them to your robot' }).click()
  await expect(page.getByRole('heading', { name: "Witt's Robot" })).toBeVisible()
  await expect(page.locator('[data-box-part]')).toHaveCount(8)
})

test('the finish screen unlocks parts together and shows the next ones coming', async ({ page }) => {
  // Seven medals in the log; the eighth brings two parts, and the next step is three.
  await page.addInitScript(() => {
    if (localStorage.getItem('wrw-sessions')) return
    const sessions = ['2.2A', '2.2B', '2.2C', '2.2D', '2.2E', '2.2F', '2.4A'].map((teksCode, i) => ({
      id: teksCode, date: new Date(2026, 11, 8, 12, i).toISOString(), teksCode, difficulty: 'easy', totalProblems: 10, correct: 10, mistakes: [],
      hintsUsed: Array(10).fill(false),
    }))
    localStorage.setItem('wrw-sessions', JSON.stringify({ version: 1, sessions }))
  })
  await playSet(page, '/practice/2.4C?d=easy')
  const card = page.locator('section').filter({ hasText: '2 new robot parts!' })
  await expect(card.getByRole('heading', { name: '2 new robot parts!' })).toBeVisible()
  for (const name of ['Buzz Saw', 'Fishbowl Head']) await expect(card.getByText(name, { exact: true })).toBeVisible()
  await expect(card.getByText('2 more medals and you get the Pogo Leg, the Freeze Ray, and the Shoulder Rockets!')).toBeVisible()
  await expectNoHorizontalOverflow(page, 'on finish screen with three parts coming')
  await settle(page)
})
