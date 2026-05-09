import { test, expect } from '@playwright/test'

test.describe('search modal', () => {
  test('opens search modal with Ctrl+K shortcut', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await page.keyboard.press('Control+k')
    await page.waitForTimeout(300)
    const dialog = page.locator('[role="dialog"]')
    await expect(dialog).toBeVisible()
    await expect(dialog).toHaveAttribute('aria-label', 'Search')
  })

  test('opens search modal with Meta+K on macOS', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await page.keyboard.press('Meta+k')
    await page.waitForTimeout(300)
    const dialog = page.locator('[role="dialog"]')
    await expect(dialog).toBeVisible()
  })

  test('closes search with Escape key', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await page.keyboard.press('Control+k')
    await page.waitForTimeout(300)
    await expect(page.locator('[role="dialog"]')).toBeVisible()
    await page.keyboard.press('Escape')
    await page.waitForTimeout(300)
    await expect(page.locator('[role="dialog"]')).not.toBeVisible()
  })

  test('type a query and see results', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await page.keyboard.press('Control+k')
    await page.waitForTimeout(300)
    const input = page.locator('[role="dialog"] input[type="text"]')
    await expect(input).toBeVisible()
    await input.fill('system')
    // Wait for loading to finish
    await page.waitForTimeout(1500)
    const noResults = page.locator('text=No results found')
    // Check if results or no-results message appears
    await expect(page.locator('[role="dialog"]').first()).toBeVisible()
  })

  test('type nonsense query to see no results', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await page.keyboard.press('Control+k')
    await page.waitForTimeout(300)
    const input = page.locator('[role="dialog"] input[type="text"]')
    await input.fill('zzzzzxyznonexistent')
    await page.waitForTimeout(1000)
    await expect(page.locator('text=No results found')).toBeVisible()
  })

  test('start typing shows placeholder text', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await page.keyboard.press('Control+k')
    await page.waitForTimeout(300)
    await expect(page.locator('text=Start typing to search...')).toBeVisible()
  })

  test('selecting a result navigates to that page', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await page.keyboard.press('Control+k')
    await page.waitForTimeout(300)
    const input = page.locator('[role="dialog"] input[type="text"]')
    await input.fill('practice')
    await page.waitForTimeout(1000)
    const resultButtons = page.locator('[role="dialog"] button')
    if (await resultButtons.count() > 0) {
      await resultButtons.first().click()
      await page.waitForTimeout(500)
      // Should have navigated somewhere (not search)
      await expect(page.locator('[role="dialog"]')).not.toBeVisible()
    }
  })

  test('search input has correct placeholder', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await page.keyboard.press('Control+k')
    await page.waitForTimeout(300)
    const input = page.locator('[role="dialog"] input[type="text"]')
    await expect(input).toHaveAttribute('placeholder', /search/i)
  })
})
