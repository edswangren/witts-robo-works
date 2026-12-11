import { strands } from '../src/data/teks-catalog'
import { test, expect, go, clearStorageOnLoad, expectNoHorizontalOverflow } from './fixtures'

test.beforeEach(async ({ page }) => {
  await clearStorageOnLoad(page)
})

test('landing renders with workbenches and no console errors', async ({ page }) => {
  await go(page, '/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Pick a workbench' })).toBeVisible()
  for (const name of ['Number Factory', 'Pattern Circuits', 'Shape Shop', 'Sensor Lab', 'Coin Bank']) {
    await expect(page.getByRole('link', { name: new RegExp(name) })).toBeVisible()
  }
  await expectNoHorizontalOverflow(page, 'on landing')
})

test('class-now card on 2026-12-11 shows Big numbers to 1,200, up next Shapes, parts & time', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 11, 10, 0, 0))
  await go(page, '/')
  const card = page.getByRole('region', { name: 'Big numbers to 1,200' })
  await expect(card).toBeVisible()
  await expect(card.getByText('This week in class')).toBeVisible()
  await expect(card.getByText('Unit 4')).toBeVisible()
  await expect(card.getByText('Wrapping up')).toHaveCount(0) // Unit 4 ends Jan 20
  await expect(card.getByText(/Up next:\s*Shapes, parts & time/)).toBeVisible()
  await expect(card.getByText('Estimated from the Leander ISD calendar')).toBeVisible()

  // Quick starts: 3 shown, the rest behind "Show N more" (Unit 4 has 8 standards).
  const quick = card.locator('#class-now-list').getByRole('link')
  await expect(quick).toHaveCount(3)
  await card.getByRole('button', { name: 'Show 5 more' }).click()
  await expect(quick).toHaveCount(8)
  await expect(card.getByRole('button', { name: 'Show fewer' })).toHaveAttribute('aria-expanded', 'true')

  await quick.first().click()
  await expect(page).toHaveURL(/#\/practice\/2\.2A$/)
})

test('class-now card is wrapping up on 2027-01-19', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2027, 0, 19, 10, 0, 0))
  await go(page, '/')
  await expect(page.getByRole('region', { name: 'Big numbers to 1,200' }).getByText('Wrapping up')).toBeVisible()
})

test('class-now card keeps Unit 4 over winter break (2026-12-22)', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 22, 10, 0, 0))
  await go(page, '/')
  const card = page.getByRole('region', { name: 'Big numbers to 1,200' })
  await expect(card).toBeVisible()
  await expect(card.getByText('After winter break')).toBeVisible()
})

test('class-now card shows the year-end review (2027-05-10)', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2027, 4, 10, 10, 0, 0))
  await go(page, '/')
  const card = page.getByRole('region', { name: 'Power part tune-up' })
  await expect(card).toBeVisible()
  await expect(card.getByText('Tune-up', { exact: true })).toBeVisible()
  await expect(card.getByText(/Unit \d/)).toHaveCount(0)
  await expect(card.getByText('Up next:')).toHaveCount(0) // last module
  await expectNoHorizontalOverflow(page, 'review card')
})

test('nav reaches Build Log and Fix-It (empty states)', async ({ page }) => {
  await go(page, '/')
  const nav = page.getByRole('navigation', { name: 'Main' }).filter({ visible: true })
  await nav.getByRole('link', { name: /^(Build )?Log$/ }).click()
  await expect(page.getByRole('heading', { name: 'Build Log' })).toBeVisible()
  await expect(page.getByText('No builds yet.')).toBeVisible()
  await nav.getByRole('link', { name: 'Fix-It' }).click()
  await expect(page.getByRole('heading', { name: 'Fix-It' })).toBeVisible()
  await expect(page.getByText('Nothing to fix yet!')).toBeVisible()
  await nav.getByRole('link', { name: 'Workshop' }).click()
  await expect(page.getByRole('heading', { name: 'Pick a workbench' })).toBeVisible()
})

test('unknown workbench shows a friendly not-found message', async ({ page }) => {
  await go(page, '/strand/99')
  await expect(page.getByText('Hmm. That workbench isn’t here.')).toBeVisible()
})

test('unknown TEKS code shows coming soon', async ({ page }) => {
  await go(page, '/practice/2.99Z')
  await expect(page.getByText('Sprocket is still making this one. Check back soon!')).toBeVisible()
})

test('every workbench lists all its standards, and rows open practice', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 9, 10, 0, 0))
  await go(page, '/')
  for (const strand of strands) {
    await page.getByRole('navigation', { name: 'Main' }).filter({ visible: true }).getByRole('link', { name: 'Workshop' }).click()
    await page.locator(`a[href="#/strand/${strand.id}"]`).click()
    await expect(page).toHaveURL(new RegExp(`#/strand/${strand.id}$`))
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    for (const std of strand.standards) {
      const row = page.locator(`a[href="#/practice/${std.code}"]`)
      await expect(row, std.code).toBeVisible()
      await expect(row).toContainText(std.title)
    }
    await expect(page.locator('main li')).toHaveCount(strand.standards.length)
    await expectNoHorizontalOverflow(page, `on strand ${strand.id}`)
  }

  // Rows are fully clickable (still on the last workbench).
  const row = strands[strands.length - 1].standards[0]
  await page.locator(`a[href="#/practice/${row.code}"]`).click()
  await expect(page).toHaveURL(new RegExp(`#/practice/${row.code.replace('.', '\\.')}$`))
  await expect(page.getByText('Part 1 of 10')).toBeVisible()
})

test('pacing badges on 2026-12-11', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 11, 10, 0, 0))
  await go(page, '/strand/1')
  await expect(page.locator('a[href="#/practice/2.2A"]')).toContainText('In class now')
  await expect(page.locator('a[href="#/practice/2.3A"]')).toContainText('Coming up')
  await expect(page.locator('a[href="#/practice/2.3A"]')).not.toContainText('In class now')
})
