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

  // Advance through all cards by revealing and rating each
  for (let i = 0; i < total; i++) {
    // Reveal answer
    await page.click('[data-testid="reveal-answer-btn"]')
    await page.waitForTimeout(200)

    // Rate as "Good" (testid recall-good)
    const goodBtn = page.locator('button[data-testid="recall-good"]')
    await goodBtn.first().click()
    await page.waitForTimeout(300)
  }

  // After the last card, verify session completed:
  // Either we see "practice-complete" (done state)
  // Or the session container is gone (returned to mode select)
  const complete = await page.locator('[data-testid="practice-complete"]').count()
  const sessionGone = await page.locator('[data-testid="practice-session-container"]').count()
  expect(complete > 0 || sessionGone === 0).toBeTruthy()
})
