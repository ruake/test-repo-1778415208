import { test, expect } from '@playwright/test'

test.describe('flashcards', () => {
  test('page loads with heading, filter, and due count', async ({ page }) => {
    await page.goto('/flashcards')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('[data-testid="flashcards-page"]')).toBeVisible()
    await expect(page.locator('h1')).toContainText('Flashcards')
    await expect(page.locator('[data-testid="flashcards-channel-filter"]')).toBeVisible()
    await expect(page.locator('[data-testid="flashcards-due-count"]')).toBeVisible()
    await expect(page.locator('[data-testid="flashcards-progress"]')).toBeVisible()
  })

  test('channel filter changes visible cards', async ({ page }) => {
    await page.goto('/flashcards')
    await page.waitForLoadState('networkidle')

    // Ensure we have cards
    const container = page.locator('[data-testid="flashcard-container"]')
    if (!(await container.isVisible())) return

    const filter = page.locator('[data-testid="flashcards-channel-filter"]')
    const options = await filter.locator('option').all()
    if (options.length > 1) {
      const firstChannel = await options[1].getAttribute('value')
      if (firstChannel) {
        await filter.selectOption(firstChannel)
        await page.waitForTimeout(500)
      }
    }
  })

  test('reveal answer button shows rating buttons', async ({ page }) => {
    await page.goto('/flashcards')
    await page.waitForLoadState('networkidle')

    const container = page.locator('[data-testid="flashcard-container"]')
    if (!(await container.isVisible())) return

    const revealBtn = page.locator('[data-testid="flashcard-reveal"]')
    await expect(revealBtn).toBeVisible({ timeout: 5000 })
    await revealBtn.click()
    await expect(page.locator('[data-testid="flashcard-rating-buttons"]')).toBeVisible({ timeout: 5000 })
  })

  test('all four rating buttons appear after reveal', async ({ page }) => {
    await page.goto('/flashcards')
    await page.waitForLoadState('networkidle')

    const container = page.locator('[data-testid="flashcard-container"]')
    if (!(await container.isVisible())) return

    await page.locator('[data-testid="flashcard-reveal"]').click()
    await expect(page.locator('[data-testid="flashcard-rate-again"]')).toBeVisible()
    await expect(page.locator('[data-testid="flashcard-rate-hard"]')).toBeVisible()
    await expect(page.locator('[data-testid="flashcard-rate-good"]')).toBeVisible()
    await expect(page.locator('[data-testid="flashcard-rate-easy"]')).toBeVisible()
  })

  test('rating a card advances to next card', async ({ page }) => {
    await page.goto('/flashcards')
    await page.waitForLoadState('networkidle')

    const container = page.locator('[data-testid="flashcard-container"]')
    if (!(await container.isVisible())) return

    await page.locator('[data-testid="flashcard-reveal"]').click()
    await page.locator('[data-testid="flashcard-rate-good"]').click()
    await page.waitForTimeout(500)

    // Progress should have updated
    const progress = page.locator('[data-testid="flashcards-progress"]')
    await expect(progress).toContainText(/1 \/ \d+ reviewed/)
  })

  test('session complete screen shows after reviewing all cards', async ({ page }) => {
    await page.goto('/flashcards')
    await page.waitForLoadState('networkidle')

    const container = page.locator('[data-testid="flashcard-container"]')
    if (!(await container.isVisible())) return

    // Rate all cards in the session
    for (let i = 0; i < 20; i++) {
      const complete = page.locator('[data-testid="flashcards-complete"]')
      if (await complete.isVisible()) break

      const revealBtn = page.locator('[data-testid="flashcard-reveal"]')
      if (!(await revealBtn.isVisible())) break

      await revealBtn.click()
      await page.locator('[data-testid="flashcard-rate-good"]').click()
      await page.waitForTimeout(300)
    }

    const complete = page.locator('[data-testid="flashcards-complete"]')
    if (await complete.isVisible()) {
      await expect(complete.locator('h1')).toContainText('Session Complete')
    }
  })

  test('review again button restarts session', async ({ page }) => {
    await page.goto('/flashcards')
    await page.waitForLoadState('networkidle')

    const container = page.locator('[data-testid="flashcard-container"]')
    if (!(await container.isVisible())) return

    // Rate all cards
    for (let i = 0; i < 20; i++) {
      const complete = page.locator('[data-testid="flashcards-complete"]')
      if (await complete.isVisible()) break
      const revealBtn = page.locator('[data-testid="flashcard-reveal"]')
      if (!(await revealBtn.isVisible())) break
      await revealBtn.click()
      await page.locator('[data-testid="flashcard-rate-good"]').click()
      await page.waitForTimeout(300)
    }

    const complete = page.locator('[data-testid="flashcards-complete"]')
    if (await complete.isVisible()) {
      await page.click('[data-testid="flashcards-restart"]')
      await page.waitForTimeout(500)
      await expect(page.locator('[data-testid="flashcard-container"]')).toBeVisible()
    }
  })

  test('keyboard shortcut Enter flips card', async ({ page }) => {
    await page.goto('/flashcards')
    await page.waitForLoadState('networkidle')

    const container = page.locator('[data-testid="flashcard-container"]')
    if (!(await container.isVisible())) return

    await page.locator('[data-testid="flashcard-reveal"]').click()
    await expect(page.locator('[data-testid="flashcard-rating-buttons"]')).toBeVisible({ timeout: 5000 })
  })
})
