import { test, expect } from '@playwright/test'

test('debug practice session advancing cards', async ({ page }) => {
  page.on('console', msg => console.log('PAGE LOG:', msg.text()))

  await page.goto('/practice')
  await page.click('[data-testid="mode-quick"]')
  await page.waitForSelector('[data-testid="practice-session-container"]')

  const getCardInfo = async () => {
    const card = page.locator('[data-testid="question-card"]').first()
    const id = await card.getAttribute('data-question-id').catch(() => null)
    const text = await card.locator('[data-testid="question-text"]').textContent().catch(() => '')
    return { id, text: (text || '').trim() }
  }

  const initial = await getCardInfo()
  console.log('initial card ->', initial)
  expect(initial.id).toBeTruthy()
  expect(initial.text.length).toBeGreaterThan(10)

  let advancedAtLeastOnce = false

  for (let i = 0; i < 12; i++) {
    await page.click('[data-testid="reveal-answer-btn"]')
    await page.waitForTimeout(150)
    const goodBtn = page.locator('button[data-testid="recall-good"]')
    await goodBtn.first().click()
    await page.waitForTimeout(250)

    // after rating, check if session still active
    const sessionActive = await page.locator('[data-testid="practice-session-container"]').count()
    if (sessionActive === 0) {
      console.log('Session container gone after iteration', i + 1)
      break
    }

    const info = await getCardInfo()
    console.log(`card after rate ${i + 1} ->`, info)
    expect(info.id).toBeTruthy()
    expect(info.text.length).toBeGreaterThan(5)
    advancedAtLeastOnce = true
  }

  expect(advancedAtLeastOnce).toBe(true)
})
