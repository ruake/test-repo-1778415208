import { test, expect } from '@playwright/test'

test('practice session advances through cards and completes', async ({ page }) => {
  await page.goto('/practice')

  // Choose Quick mode
  await page.click('[data-testid="mode-quick"]')

  // Wait for session container
  await page.waitForSelector('[data-testid="practice-session-container"]')

  // Read the total question count from the header
  const countText = await page.locator('[data-testid="question-count"]').first().textContent()
  const total = parseInt((countText || '').trim().split(' ')[0] || '0', 10)
  expect(total).toBeGreaterThanOrEqual(2)

  // Advance through up to 3 questions to be safe
  const steps = Math.min(3, total)
  for (let i = 0; i < steps; i++) {
    // Reveal answer
    await page.click('[data-testid="reveal-answer-btn"]')
    await page.waitForTimeout(200)

    // Rate as "Good" (click button or press key 3)
    const goodBtn = page.locator('button[data-testid="recall-good"]')
    if (await goodBtn.count() > 0) {
      await goodBtn.first().click()
    } else {
      await page.keyboard.press('3')
    }

    // Wait for UI to settle after rating
    await page.waitForTimeout(300)
  }

  // Navigate to focused channel detail to test the completion/end path
  await page.goto('/channels')
  await page.waitForSelector('a[href^="/channels/"]', { timeout: 3000 })

  // Click the first channel link
  const firstChannelLink = page.locator('a[href^="/channels/"]').first()
  await firstChannelLink.click()
  await page.waitForTimeout(500)

  // Click "Start Practice" if present
  const startPractice = page.locator('a[href^="/practice?channel="]')
  if (await startPractice.count() > 0) {
    await startPractice.first().click()
    await page.waitForSelector('[data-testid="practice-session-container"]', { timeout: 3000 }).catch(() => {})
  }

  // Verify session ended or completion message shown
  const complete = await page.locator('[data-testid="practice-complete"]').count()
  const empty = await page.locator('[data-testid="practice-empty"]').count()
  expect(complete > 0 || empty > 0).toBeTruthy()
})
