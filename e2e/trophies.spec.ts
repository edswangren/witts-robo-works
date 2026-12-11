import type { Page } from '@playwright/test'
import {
  test,
  expect,
  go,
  answer,
  clearStorageOnLoad,
  nextButton,
  expectNoHorizontalOverflow,
  TOTAL_REPS,
} from './fixtures'

test.beforeEach(async ({ page }) => {
  await clearStorageOnLoad(page)
  await page.clock.setFixedTime(new Date(2026, 11, 9, 10, 0, 0))
})

function nav(page: Page) {
  return page.getByRole('navigation', { name: 'Main' }).filter({ visible: true })
}

const totalLine = (page: Page) => page.getByText(/^\d+ of \d+ trophies$/)

async function playSet(page: Page, route: string, wrong: number[] = []) {
  await go(page, route)
  for (let rep = 1; rep <= TOTAL_REPS; rep++) {
    await answer(page, !wrong.includes(rep))
    await nextButton(page).click()
  }
  await expect(page.getByRole('heading', { name: 'Build complete!' })).toBeVisible()
}

test('an empty shelf shows every trophy as not yet, and no new dot', async ({ page }) => {
  await go(page, '/trophies')
  await expect(page.getByRole('heading', { name: 'Trophy Shelf', level: 1 })).toBeVisible()
  await expect(totalLine(page)).toHaveText(/^0 of \d+ trophies$/)
  await expect(page.getByText('New!')).toHaveCount(0)
  await expect(page.getByTestId('trophy-dot')).toHaveCount(0)
  await expect(page.getByRole('listitem').filter({ hasText: 'First Bolt' })).toContainText('not yet')
  await expectNoHorizontalOverflow(page, 'on empty trophy shelf')
})

test('a build unlocks trophies, lights the tab, and the shelf marks them seen', async ({ page }) => {
  // 2.4C is in Number Factory. A clean 10/10 with no hints: First Bolt, Perfect Robot, Solo Builder, bronze.
  await playSet(page, '/practice/2.4C?d=easy')
  const unlocked = page.locator('section').filter({ hasText: 'trophies unlocked!' })
  await expect(page.getByRole('heading', { name: '4 trophies unlocked!' })).toBeVisible()
  for (const name of ['First Bolt', 'Perfect Robot', 'Solo Builder', /Bronze medal: Story problems to 1,000/]) {
    await expect(unlocked.getByText(name)).toBeVisible()
  }
  await expectNoHorizontalOverflow(page, 'on finish screen with trophies')

  // Leaving the build lights the Trophies tab.
  await nav(page).getByRole('link', { name: 'Workshop' }).click()
  await expect(nav(page).getByTestId('trophy-dot')).toBeVisible()
  await expect(nav(page).getByRole('link', { name: 'Trophies 4 new' })).toBeVisible()
  await expect(page.getByRole('link', { name: '🏆 4 trophies' })).toBeVisible()

  await page.getByRole('link', { name: '🏆 4 trophies' }).click()
  await expect(totalLine(page)).toHaveText(/^4 of \d+ trophies$/)
  await expect(page.getByTestId('trophy-dot')).toHaveCount(0)
  const firstBolt = page.getByRole('listitem').filter({ hasText: 'First Bolt' })
  await expect(firstBolt).toContainText('New!')
  await expect(firstBolt).toContainText('earned')
  // The workbench with a new medal opens; the row links to the next level to win.
  const factory = page.locator('details').filter({ hasText: 'Number Factory' })
  await expect(factory).toHaveAttribute('open', '')
  const row = factory.getByRole('link', { name: /2\.4C/ })
  await expect(row).toContainText('Bronze: earned')
  await expect(row).toContainText('Silver: not yet')
  await expect(row).toHaveAttribute('href', '#/practice/2.4C?d=medium')
  await expect(page.locator('details').filter({ hasText: 'Pattern Circuits' })).not.toHaveAttribute('open', '')
  await expectNoHorizontalOverflow(page, 'on trophy shelf')

  // Seen now: a reload shows no New! tags and the dot stays off elsewhere.
  await page.reload()
  await expect(totalLine(page)).toHaveText(/^4 of \d+ trophies$/)
  await expect(page.getByText('New!')).toHaveCount(0)
  await nav(page).getByRole('link', { name: 'Workshop' }).click()
  await expect(page.getByTestId('trophy-dot')).toHaveCount(0)

  // Another clean build on the same part adds nothing new, so no unlock block.
  await playSet(page, '/practice/2.4C?d=easy')
  await expect(page.getByRole('heading', { name: /unlocked!/ })).toHaveCount(0)
})

test('a low score still earns effort trophies but no medal', async ({ page }) => {
  await playSet(page, '/practice/2.2A?d=easy', [1, 2, 3, 4, 5])
  await expect(page.getByRole('heading', { name: 'Trophy unlocked!' })).toBeVisible()
  await expect(page.getByText('First Bolt')).toBeVisible()
  await expect(page.getByText(/medal/)).toHaveCount(0)
})

test('history from before the Trophy Shelf counts', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('wrw-sessions')) return
    const at = (d: number) => new Date(2026, 11, d, 12).toISOString()
    const s = (teksCode: string, difficulty: string, correct: number, d: number) =>
      ({ id: `${teksCode}-${d}`, date: at(d), teksCode, difficulty, totalProblems: 10, correct, mistakes: [] })
    localStorage.setItem('wrw-sessions', JSON.stringify({
      version: 1,
      sessions: [s('2.4A', 'easy', 4, 1), s('2.4A', 'easy', 9, 2), s('2.4A', 'medium', 8, 3)],
    }))
  })
  await go(page, '/')
  // First Bolt, Fixed It!, Three-Day Tinkerer, bronze + silver on 2.4A.
  await expect(page.getByRole('link', { name: '🏆 5 trophies' })).toBeVisible()
  await expect(nav(page).getByTestId('trophy-dot')).toBeVisible()
  await nav(page).getByRole('link', { name: /Trophies/ }).click()
  await expect(totalLine(page)).toHaveText(/^5 of \d+ trophies$/)
  await expect(page.getByRole('listitem').filter({ hasText: 'Fixed It!' })).toContainText('earned')
  await expect(page.getByRole('listitem').filter({ hasText: 'Three-Day Tinkerer' })).toContainText('earned')
  // The workbench with the new medals opens on its own.
  const station = page.locator('details').filter({ has: page.locator('a[href*="/practice/2.4A"]') })
  await expect(station).toHaveAttribute('open', '')
  await expect(station.getByRole('link', { name: /Silver: earned/ })).toHaveCount(1)
})

test('workbench shelves open and close from the keyboard', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard test is desktop only')
  await go(page, '/trophies')
  const circuits = page.locator('details').filter({ hasText: 'Pattern Circuits' })
  await expect(circuits).not.toHaveAttribute('open', '')
  await circuits.locator('summary').focus()
  await page.keyboard.press('Enter')
  await expect(circuits).toHaveAttribute('open', '')
  await expect(circuits.getByRole('link').first()).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(circuits).not.toHaveAttribute('open', '')
})
