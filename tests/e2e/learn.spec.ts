import { test, expect } from '@playwright/test'

test.describe('learn page', () => {
  test('learn page loads with heading', async ({ page }) => {
    await page.goto('/learn')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('[data-testid="learn-page"]')).toBeVisible()
    await expect(page.locator('h1')).toContainText('Learn')
  })

  test('flashcards and practice links are visible', async ({ page }) => {
    await page.goto('/learn')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('[data-testid="flashcards-link"]')).toBeVisible()
    await expect(page.locator('[data-testid="practice-link"]')).toBeVisible()
  })

  test('flashcards link navigates to /flashcards', async ({ page }) => {
    await page.goto('/learn')
    await page.waitForLoadState('networkidle')
    await page.click('[data-testid="flashcards-link"]')
    await expect(page).toHaveURL('/flashcards')
  })

  test('practice link navigates to /practice', async ({ page }) => {
    await page.goto('/learn')
    await page.waitForLoadState('networkidle')
    await page.click('[data-testid="practice-link"]')
    await expect(page).toHaveURL('/practice')
  })

  test('learning paths section is present', async ({ page }) => {
    await page.goto('/learn')
    await page.waitForLoadState('networkidle')
    const section = page.locator('[data-testid="learning-paths"]')
    await expect(section).toBeVisible()
    await expect(section.locator('h2')).toContainText('Learning Paths')
  })

  test('certifications section is present', async ({ page }) => {
    await page.goto('/learn')
    await page.waitForLoadState('networkidle')
    const section = page.locator('[data-testid="certifications"]')
    await expect(section).toBeVisible()
    await expect(section.locator('h2')).toContainText('Certifications')
  })

  test('SRS review prompt links to flashcards when due', async ({ page }) => {
    await page.goto('/learn')
    await page.waitForLoadState('networkidle')
    const prompt = page.locator('[data-testid="srs-review-prompt"]')
    if (await prompt.isVisible()) {
      await expect(prompt).toContainText('due for review')
      await prompt.click()
      await expect(page).toHaveURL('/flashcards')
    }
  })
})
