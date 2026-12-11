/**
 * Markup smoke: no serious or critical axe violations (WCAG 2.x A/AA) on the main pages.
 * Color contrast is off: accessibility isn't a requirement for this app, and the theme picks colors for
 * the look (see .claude/rules/ui-and-copy.md). The other rules stay on to catch missing labels and broken roles.
 */
import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { test, expect, go, answer, clearStorageOnLoad, nextButton, settle, TOTAL_REPS } from './fixtures'

async function expectNoSeriousViolations(page: Page, label: string) {
  await settle(page) // let pop-in animations finish first
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .disableRules(['color-contrast'])
    .analyze()
  const bad = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  const summary = bad.map((v) => `${v.id} (${v.impact}): ${v.help}\n  ${v.nodes.map((n) => n.target.join(' ')).slice(0, 5).join('\n  ')}`)
  expect(summary, `axe violations on ${label}`).toEqual([])
}

test.beforeEach(async ({ page }) => {
  await clearStorageOnLoad(page)
  await page.clock.setFixedTime(new Date(2026, 11, 9, 10, 0, 0))
})

test('landing', async ({ page }) => {
  await go(page, '/')
  await expect(page.getByRole('heading', { name: 'Pick a workbench' })).toBeVisible()
  await expectNoSeriousViolations(page, 'landing')
})

for (const id of [1, 2, 3, 4, 5]) {
  test(`strand ${id}`, async ({ page }) => {
    await go(page, `/strand/${id}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expectNoSeriousViolations(page, `strand ${id}`)
  })
}

test('practice: multiple choice with a figure, hint, and read-aloud, then feedback', async ({ page }) => {
  await go(page, '/practice/2.3A?d=easy')
  await expect(page.getByText('Part 1 of 10')).toBeVisible()
  await expectNoSeriousViolations(page, 'practice MC')
  await page.getByRole('button', { name: 'Ask Sprocket' }).click()
  await page.getByRole('group', { name: 'Answer choices' }).getByRole('button').first().click()
  await expectNoSeriousViolations(page, 'practice MC selected + hint')
  await answer(page, false)
  await expectNoSeriousViolations(page, 'practice MC wrong feedback')
})

test('practice: tiny choices', async ({ page }) => {
  await go(page, '/practice/2.2D?d=easy')
  await expect(page.getByText('Part 1 of 10')).toBeVisible()
  await expectNoSeriousViolations(page, 'practice tiny MC')
  await answer(page, true)
  await expectNoSeriousViolations(page, 'practice tiny MC right feedback')
})

test('practice: typed with figure, feedback, and build complete', async ({ page }) => {
  await go(page, '/practice/2.2F?d=easy')
  await expect(page.getByText('Part 1 of 10')).toBeVisible()
  await expectNoSeriousViolations(page, 'practice typed')
  for (let rep = 1; rep <= TOTAL_REPS; rep++) {
    await answer(page, rep !== 2)
    if (rep === 2) await expectNoSeriousViolations(page, 'practice typed wrong feedback')
    await nextButton(page).click()
  }
  await expect(page.getByRole('heading', { name: 'Build complete!' })).toBeVisible()
  await expectNoSeriousViolations(page, 'build complete')

  await go(page, '/history')
  await expectNoSeriousViolations(page, 'build log')
  await go(page, '/weak-spots')
  await expectNoSeriousViolations(page, 'fix-it')
  await go(page, '/trophies')
  await expect(page.getByText('New!').first()).toBeVisible()
  await expectNoSeriousViolations(page, 'trophy shelf with new trophies')
  await go(page, '/robot')
  await expect(page.getByText('New!').first()).toBeVisible()
  await expectNoSeriousViolations(page, 'robot bay with new parts')
  await page.locator('[data-box-part="body-box"]').click()
  await page.locator('[data-box-part="head-box"]').click()
  await expect(page.getByRole('button', { name: 'Flip' })).toBeVisible()
  await expectNoSeriousViolations(page, 'robot bay with a part picked')
})

test('print worksheet', async ({ page }) => {
  await go(page, '/print/2.5A?d=easy')
  await expect(page.getByRole('heading', { name: 'Answer Key' })).toBeVisible()
  await expectNoSeriousViolations(page, 'print')
})

test('empty states', async ({ page }) => {
  await go(page, '/history')
  await expectNoSeriousViolations(page, 'empty log')
  await go(page, '/weak-spots')
  await expectNoSeriousViolations(page, 'empty fix-it')
  await go(page, '/trophies')
  await expectNoSeriousViolations(page, 'empty trophy shelf')
  await go(page, '/robot')
  await expectNoSeriousViolations(page, 'empty robot bay')
})
