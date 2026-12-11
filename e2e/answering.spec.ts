import {
  test,
  expect,
  go,
  answer,
  answerBox,
  checkButton,
  choiceButtons,
  choiceTexts,
  clearStorageOnLoad,
  currentProblem,
  feedbackStatus,
  nextButton,
  repLabel,
  TOTAL_REPS,
} from './fixtures'

// 2.2D Tinker is all multiple choice (>, <, = first); 2.4C Tinker is all typed whole numbers;
// 2.5B Turbo deals money, multiple choice, money (round-robin in the test build).
const MC = '/practice/2.2D?d=easy'
const TYPED = '/practice/2.4C?d=easy'
const MONEY = '/practice/2.5B?d=hard'

test.beforeEach(async ({ page }) => {
  await clearStorageOnLoad(page)
})

test('multiple choice: wrong answer reveals the right choice, right answer celebrates', async ({ page }) => {
  await go(page, MC)
  await expect(repLabel(page)).toHaveText('Part 1 of 10')
  await expect(checkButton(page)).toBeDisabled()

  const p = await answer(page, false)
  const texts = await choiceTexts(page)
  const right = texts.indexOf(p.answer)
  const fb = feedbackStatus(page)
  await expect(fb).toContainText('You said')
  await expect(fb).toContainText(`Answer: ${String.fromCharCode(65 + right)}) ${p.answer}`)
  // Buttons lock after Check; Check disappears.
  for (const b of await choiceButtons(page).all()) await expect(b).toBeDisabled()
  await expect(checkButton(page)).toHaveCount(0)

  await nextButton(page).click()
  await expect(repLabel(page)).toHaveText('Part 2 of 10')
  await answer(page, true)
  await expect(feedbackStatus(page)).not.toContainText('You said')
  await expect(page.locator('ol li.bg-wrong')).toHaveCount(1)
  await expect(page.locator('ol li.bg-correct')).toHaveCount(1)
})

test('typed numeric: right and wrong answers', async ({ page }) => {
  await go(page, TYPED)
  const box = answerBox(page)
  await expect(box).toBeFocused()
  await expect(box).toHaveAttribute('inputmode', 'decimal')
  await expect(checkButton(page)).toBeDisabled()
  await box.fill('   ')
  await expect(checkButton(page)).toBeDisabled()

  await answer(page, true)
  await expect(feedbackStatus(page)).not.toContainText('You said')
  await nextButton(page).click()

  const p = await answer(page, false)
  await expect(feedbackStatus(page)).toContainText(`You said 987654. Answer: ${p.answer}`)
  // The input is gone once answered, so it cannot be resubmitted.
  await expect(answerBox(page)).toHaveCount(0)
})

test('typed answers ignore commas and spaces the way a kid writes them', async ({ page }) => {
  await go(page, TYPED)
  const p = await currentProblem(page)
  const withCommas = Number(p.answer.replace(/,/g, '')).toLocaleString('en-US')
  await answerBox(page).fill(` ${withCommas} `)
  await checkButton(page).click()
  await expect(feedbackStatus(page)).toBeVisible()
  await expect(feedbackStatus(page)).not.toContainText('You said')
})

test('money: typing the number without "$" is accepted, and wrong echoes "$"', async ({ page }) => {
  await go(page, MONEY)
  expect((await currentProblem(page)).format).toBe('money')
  await expect(page.getByText('$', { exact: true })).toBeVisible()
  await expect(page.getByText('Type money, like $0.75')).toBeVisible()
  await answer(page, true)
  await expect(feedbackStatus(page)).not.toContainText('You said')
  await nextButton(page).click()
  // Part 2 is multiple choice; part 3 is money again.
  await answer(page, true)
  await nextButton(page).click()
  expect((await currentProblem(page)).format).toBe('money')
  await answer(page, false)
  await expect(feedbackStatus(page)).toContainText('You said $987654')
})

test.describe('keyboard', () => {
  test.skip(({ isMobile }) => isMobile, 'no hardware keyboard on the phone project')

  test('keyboard: A-D picks a choice, Enter checks, Enter again goes to the next part', async ({ page }) => {
    await go(page, MC)
    const p = await currentProblem(page)
    const texts = await choiceTexts(page)
    const right = texts.indexOf(p.answer)
    const letter = String.fromCharCode(65 + right)

    // A letter past the last choice does nothing.
    await page.keyboard.press(String.fromCharCode(65 + texts.length).toLowerCase())
    await expect(choiceButtons(page).and(page.locator('[aria-pressed="true"]'))).toHaveCount(0)
    await expect(checkButton(page)).toBeDisabled()

    await page.keyboard.press(letter.toLowerCase())
    await expect(choiceButtons(page).nth(right)).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press('Enter')
    await expect(feedbackStatus(page)).toBeVisible()
    await expect(feedbackStatus(page)).not.toContainText('You said')
    await expect(nextButton(page)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(repLabel(page)).toHaveText('Part 2 of 10')
    // Exactly one part was recorded (Enter did not double-submit).
    await expect(page.locator('ol li.bg-correct')).toHaveCount(1)
  })

  test('keyboard: Enter submits a typed answer', async ({ page }) => {
    await go(page, TYPED)
    const p = await currentProblem(page)
    await answerBox(page).pressSequentially(p.answer)
    await page.keyboard.press('Enter')
    await expect(feedbackStatus(page)).not.toContainText('You said')
    await page.keyboard.press('Enter')
    await expect(repLabel(page)).toHaveText('Part 2 of 10')
    await expect(answerBox(page)).toBeFocused()
  })
})

test('full 10-part build to build complete, with a hint on part 1, then another build', async ({ page }) => {
  await go(page, TYPED)
  const hintBtn = page.getByRole('button', { name: 'Ask Sprocket' })
  await hintBtn.click()
  await expect(page.getByText('Sprocket says:')).toBeVisible()
  await expect(hintBtn).toHaveCount(0)
  for (let rep = 1; rep <= TOTAL_REPS; rep++) {
    await expect(repLabel(page)).toHaveText(`Part ${rep} of 10`)
    // The hint closes again on the next part.
    if (rep > 1) await expect(page.getByText('Sprocket says:')).toHaveCount(0)
    await answer(page, rep % 2 === 0)
    await expect(nextButton(page)).toHaveText(rep === TOTAL_REPS ? 'Finish build' : 'Next part')
    await nextButton(page).click()
  }
  await expect(page.getByRole('heading', { name: 'Build complete!' })).toBeVisible()
  await expect(page.getByText('5/10', { exact: true })).toBeVisible()
  await expect(page.getByText('New best build!')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Print a worksheet' })).toHaveAttribute('href', '#/print/2.4C?d=easy')
  // The hint is recorded on the saved build.
  const hints = await page.evaluate(() => JSON.parse(localStorage.getItem('wrw-sessions')!).sessions[0].hintsUsed)
  expect(hints).toEqual([true, false, false, false, false, false, false, false, false, false])

  await page.getByRole('button', { name: 'Build again' }).click()
  await expect(repLabel(page)).toHaveText('Part 1 of 10')
  await expect(page.locator('ol li.bg-correct, ol li.bg-wrong')).toHaveCount(0)
})

test('changing only the TEKS code in the URL starts a fresh build (and the streak badge)', async ({ page }) => {
  await go(page, TYPED)
  await answer(page, true)
  await nextButton(page).click()
  await answer(page, false)
  await nextButton(page).click()
  await expect(repLabel(page)).toHaveText('Part 3 of 10')

  await page.evaluate(() => (location.hash = '#/practice/2.4A?d=easy'))
  await expect(page.getByRole('heading', { level: 1 })).toContainText('2.4A')
  await expect(repLabel(page)).toHaveText('Part 1 of 10')
  await expect(page.locator('ol li.bg-correct, ol li.bg-wrong')).toHaveCount(0)

  // Finishing the new build records 2.4A only, with its own score. 3 right in a row shows the streak badge.
  for (let rep = 1; rep <= TOTAL_REPS; rep++) {
    await answer(page, true)
    await nextButton(page).click()
    if (rep === 3) await expect(page.getByText('3 in a row! Full power! ⚡')).toBeVisible()
  }
  await expect(page.getByText('10/10', { exact: true })).toBeVisible()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('wrw-sessions')!).sessions)
  expect(saved).toHaveLength(1)
  expect(saved[0]).toMatchObject({ teksCode: '2.4A', difficulty: 'easy', correct: 10, mistakes: [] })
})

test('changing ?d= in the URL starts a fresh build at that level', async ({ page }) => {
  await go(page, TYPED)
  await answer(page, true)
  await nextButton(page).click()
  await page.evaluate(() => (location.hash = '#/practice/2.4C?d=hard'))
  await expect(page.getByRole('button', { name: 'Turbo' })).toHaveAttribute('aria-pressed', 'true')
  await expect(repLabel(page)).toHaveText('Part 1 of 10')
})

test('difficulty buttons reset the build and survive a reload', async ({ page }) => {
  await go(page, TYPED)
  await answer(page, true)
  await nextButton(page).click()
  await page.getByRole('button', { name: 'Gear Up' }).click()
  await expect(page.getByRole('button', { name: 'Gear Up' })).toHaveAttribute('aria-pressed', 'true')
  await expect(repLabel(page)).toHaveText('Part 1 of 10')
  await expect(page).toHaveURL(/#\/practice\/2\.4C\?d=medium$/)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Gear Up' })).toHaveAttribute('aria-pressed', 'true')
  // Back goes to the workbench, not through each difficulty change.
  await page.getByRole('link', { name: 'Back to workbench' }).click()
  await expect(page).toHaveURL(/#\/strand\/1$/)
})

test('an unknown ?d= falls back to Tinker', async ({ page }) => {
  await go(page, '/practice/2.4C?d=extreme')
  await expect(page.getByRole('button', { name: 'Tinker' })).toHaveAttribute('aria-pressed', 'true')
  await expect(repLabel(page)).toHaveText('Part 1 of 10')
})

test('after Next part the new question starts in view (tall problems on a phone)', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone layout only')
  // 2.10D Turbo has tall graphs and long sentence choices.
  await go(page, '/practice/2.10D?d=hard')
  for (let rep = 1; rep <= 4; rep++) {
    await answer(page, false)
    await nextButton(page).click()
    await expect(repLabel(page)).toHaveText(`Part ${rep + 1} of 10`)
    const top = await repLabel(page).evaluate((el) => el.getBoundingClientRect().top)
    expect(top, `part ${rep + 1} label is on screen`).toBeGreaterThanOrEqual(0)
  }
})
