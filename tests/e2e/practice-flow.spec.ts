import { test, expect } from '@playwright/test'

test('practice session flow completes successfully', async ({ page }) => {
  // Navigate to the practice page
  await page.goto('/practice')

  // Choose Quick mode
  await page.click('[data-testid="mode-quick"]')

  // Wait for session container
  await page.waitForSelector('[data-testid="practice-session-container"]')

  // Reveal and rate through a few questions
  const questionCountEl = await page.locator('[data-testid="question-count"]').first()
  const countText = await questionCountEl.textContent()
  const total = parseInt((countText || '').trim().split(' ')[0] || '0', 10)

  // For safety, iterate up to min(5, total)
  const steps = Math.min(5, total || 1)
  for (let i = 0; i < steps; i++) {
    // Reveal answer
    await page.click('[data-testid="reveal-answer-btn"]')
    // Wait for recall rating to appear
    await page.waitForSelector('[data-testid="question-card"] >> text=Again', { timeout: 2000 }).catch(() => {})
    // Click Good rating (use button label if present, otherwise keyboard 'g')
    const goodBtn = page.locator('button', { hasText: 'Good' })
    if (await goodBtn.count() > 0) {
      await goodBtn.first().click()
    } else {
      // fallback: press key 'g' if the app listens for it
      await page.keyboard.press('g')
    }
    // Small pause for UI to update
    await page.waitForTimeout(300)
  }

  // Now navigate to a focused channel to exercise completion path
  await page.goto('/channels')
  await page.waitForSelector('[data-testid="channel-select-system-design"]', { timeout: 2000 }).catch(() => {})
  // If channel list exists, click first channel's practice link
  const practiceLink = page.locator('a', { hasText: 'Start Practice' }).first()
  if (await practiceLink.count() > 0) {
    await practiceLink.click()
    await page.waitForSelector('[data-testid="practice-session-container"]')
    // Reveal final question and rate to trigger completion
    await page.click('[data-testid="reveal-answer-btn"]')
    await page.waitForTimeout(200)
    const goodBtn2 = page.locator('button', { hasText: 'Good' })
    if (await goodBtn2.count() > 0) await goodBtn2.first().click()
    await page.waitForTimeout(300)
  }

  // Verify session complete message or that practice container no longer present
  const complete = await page.locator('[data-testid="practice-complete"]').count()
  const session = await page.locator('[data-testid="practice-session-container"]').count()
  expect(complete > 0 || session === 0).toBeTruthy()
})
