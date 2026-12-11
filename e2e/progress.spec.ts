import {
  test,
  expect,
  go,
  answer,
  clearStorageOnLoad,
  expectNoHorizontalOverflow,
  nextButton,
  TOTAL_REPS,
} from './fixtures'
import type { Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await clearStorageOnLoad(page)
})

/** Play a build, getting the parts in `wrong` (1-based) wrong. */
async function playSet(page: Page, route: string, wrong: number[]) {
  await go(page, route)
  for (let rep = 1; rep <= TOTAL_REPS; rep++) {
    await answer(page, !wrong.includes(rep))
    await nextButton(page).click()
  }
  await expect(page.getByRole('heading', { name: 'Build complete!' })).toBeVisible()
}

test('build log, fix-it, landing, and workbench badges populate after a build and survive reload', async ({ page }) => {
  // Missing parts 1-4 is 4 misses of 10 on 2.4C: a 6/10 build.
  await playSet(page, '/practice/2.4C?d=easy', [1, 2, 3, 4])
  await expect(page.getByText('6/10', { exact: true })).toBeVisible()
  await expectNoHorizontalOverflow(page, 'on session complete')

  const nav = page.getByRole('navigation', { name: 'Main' }).filter({ visible: true })
  await nav.getByRole('link', { name: /^(Build )?Log$/ }).click()
  const row = page.getByRole('row').filter({ hasText: '2.4C' })
  await expect(row).toHaveCount(1)
  await expect(row).toContainText('Story problems to 1,000')
  await expect(row).toContainText('6/10')
  await expect(row).toContainText('Tinker')
  await expectNoHorizontalOverflow(page, 'on build log')

  await nav.getByRole('link', { name: 'Fix-It' }).click()
  const spot = page.getByRole('listitem').filter({ hasText: '2.4C' })
  await expect(spot).toContainText('Missed 4 of 10')
  await expect(spot.getByRole('link', { name: 'Fix it' })).toHaveAttribute('href', '#/practice/2.4C')
  await expect(page.locator('main').getByRole('listitem')).toHaveCount(1) // the phone tab bar is a list too
  await expectNoHorizontalOverflow(page, 'on fix-it')

  await page.reload()
  await expect(page.getByRole('listitem').filter({ hasText: '2.4C' })).toContainText('Missed 4 of 10')

  await nav.getByRole('link', { name: 'Workshop' }).click()
  await expect(page.getByText('1 build done')).toBeVisible()
  await expect(page.getByText(/1-day streak/)).toBeVisible()
  const keepGoing = page.getByRole('link', { name: /Keep building: Story problems to 1,000/ })
  await expect(keepGoing).toHaveAttribute('href', '#/practice/2.4C?d=easy')
  await expect(page.getByText('1 of 18 parts tried')).toBeVisible()

  await go(page, '/strand/1')
  await expect(page.locator('a[href="#/practice/2.4C"]')).toContainText('60%')

  // A second, better build: the log lists newest first and the best build updates.
  await playSet(page, '/practice/2.4C?d=easy', [])
  await expect(page.getByText('New best build!')).toBeVisible()
  await go(page, '/history')
  await expect(page.getByRole('row').filter({ hasText: '2.4C' }).first()).toContainText('10/10')
  await expect(page.getByRole('row').filter({ hasText: '2.4C' })).toHaveCount(2)
})

test('a build below the best shows the best instead of a new one', async ({ page }) => {
  await playSet(page, '/practice/2.4C?d=easy', [])
  await page.getByRole('button', { name: 'Build again' }).click()
  for (let rep = 1; rep <= TOTAL_REPS; rep++) {
    await answer(page, rep > 3)
    await nextButton(page).click()
  }
  await expect(page.getByText('7/10', { exact: true })).toBeVisible()
  await expect(page.getByText('New best build!')).toHaveCount(0)
  await expect(page.getByText('Your best build: 10/10')).toBeVisible()
})

test('corrupt storage does not crash the app', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('wrw-sessions', '{not json')
    localStorage.setItem('wrw-progress', 'null')
  })
  await go(page, '/')
  await expect(page.getByRole('heading', { name: 'Pick a workbench' })).toBeVisible()
  await go(page, '/history')
  await expect(page.getByText('No builds yet.')).toBeVisible()
  await go(page, '/weak-spots')
  await expect(page.getByText('Nothing to fix yet!')).toBeVisible()
  await go(page, '/strand/1')
  await expect(page.locator('main li')).toHaveCount(18)
})

test.describe('print worksheet', () => {
  test('multiple-choice worksheet lists choices and a lettered answer key', async ({ page }) => {
    await page.addInitScript(() => {
      window.print = () => document.body.setAttribute('data-printed', '1')
    })
    await go(page, '/print/2.2D?d=medium')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('TEKS 2.2D: Compare numbers')
    await expect(page.getByText("Witt's Robo Works, Gear Up, 20 problems")).toBeVisible()
    const problems = page.locator('.space-y-6 > div')
    await expect(problems).toHaveCount(20)
    for (const p of await problems.all()) {
      expect(await p.locator('ol li').count()).toBeGreaterThanOrEqual(2)
    }
    await expect(page.getByRole('heading', { name: 'Answer Key' })).toBeVisible()
    await expectNoHorizontalOverflow(page, 'on print')
    const key = page.locator('h2:has-text("Answer Key") + div > div')
    await expect(key).toHaveCount(20)
    for (const k of await key.all()) await expect(k).toHaveText(/^\d+\.[A-E](\) .+)?$/)

    await page.getByRole('button', { name: 'Print' }).click()
    await expect(page.locator('body')).toHaveAttribute('data-printed', '1')
    await page.getByRole('link', { name: 'Back to practice' }).click()
    await expect(page).toHaveURL(/#\/practice\/2\.2D\?d=medium$/)
    await expect(page.getByRole('button', { name: 'Gear Up' })).toHaveAttribute('aria-pressed', 'true')
  })

  test('typed worksheet has answer space and a plain answer key', async ({ page }) => {
    await go(page, '/print/2.4C?d=hard&n=5')
    await expect(page.locator('.space-y-6 > div')).toHaveCount(5)
    await expect(page.getByText('5 problems')).toBeVisible()
    const key = page.locator('h2:has-text("Answer Key") + div > div')
    await expect(key).toHaveCount(5)
    for (const k of await key.all()) await expect(k).toHaveText(/^\d+\.[\d,]+$/)
  })

  test('bad ?n= and ?d= fall back to defaults', async ({ page }) => {
    await go(page, '/print/2.4C?d=nope&n=abc')
    await expect(page.getByText("Witt's Robo Works, Tinker, 20 problems")).toBeVisible()
    await expect(page.locator('.space-y-6 > div')).toHaveCount(20)
    await go(page, '/print/2.4C?n=100000')
    await expect(page.getByText('50 problems')).toBeVisible()
  })

  test('figures on the worksheet fit the page', async ({ page }) => {
    await go(page, '/print/2.9D?d=easy')
    await expect(page.locator('.space-y-6 > div')).toHaveCount(20)
    const figs = page.locator('.problem-figure svg')
    const vw = page.viewportSize()!.width
    for (const f of await figs.all()) {
      const box = (await f.boundingBox())!
      expect(box.x + box.width).toBeLessThanOrEqual(vw + 0.5)
    }
    const sw = await page.evaluate(() => document.documentElement.scrollWidth)
    expect(sw).toBeLessThanOrEqual(vw)
  })

  test('unknown code shows a message', async ({ page }) => {
    await go(page, '/print/9.9Z')
    await expect(page.getByText('No problems for 9.9Z yet.')).toBeVisible()
  })
})
