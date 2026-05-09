import { test, expect } from '@playwright/test'

test.describe('mobile tests - iPhone 14', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
  })

  test('bottom tab bar visible and functional', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('[data-testid="mobile-nav-home"]')).toBeVisible()
    await expect(page.locator('[data-testid="mobile-nav-practice"]')).toBeVisible()
    await expect(page.locator('[data-testid="mobile-nav-channels"]')).toBeVisible()
    await expect(page.locator('[data-testid="mobile-nav-learn"]')).toBeVisible()
    await expect(page.locator('[data-testid="mobile-nav-profile"]')).toBeVisible()
  })

  test('bottom nav tap navigates correctly', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await page.click('[data-testid="mobile-nav-practice"]')
    await expect(page).toHaveURL(/practice/)

    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await page.click('[data-testid="mobile-nav-channels"]')
    await expect(page).toHaveURL(/channels/)
  })

  test('touch targets minimum 44x44px', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')

    const navItems = [
      '[data-testid="mobile-nav-home"]',
      '[data-testid="mobile-nav-practice"]',
      '[data-testid="mobile-nav-channels"]',
      '[data-testid="mobile-nav-learn"]',
      '[data-testid="mobile-nav-profile"]',
    ]

    for (const selector of navItems) {
      const boundingBox = await page.locator(selector).first().boundingBox()
      expect(boundingBox).not.toBeNull()
      if (boundingBox) {
        expect(boundingBox.height).toBeGreaterThanOrEqual(44)
        expect(boundingBox.width).toBeGreaterThanOrEqual(44)
      }
    }
  })

  test('practice page loads on mobile', async ({ page }) => {
    await page.goto('/practice')
    await expect(page.locator('body')).toBeVisible()
  })
})

test.describe('mobile tests - Pixel 7', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 915 })
  })

  test('homepage loads on Android', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('body')).toBeVisible()
  })

  test('bottom nav visible on Android', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('[data-testid="mobile-nav-home"]')).toBeVisible()
    await expect(page.locator('[data-testid="mobile-nav-practice"]')).toBeVisible()
  })

  test('navigation works on Android', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await page.click('[data-testid="mobile-nav-learn"]')
    await expect(page).toHaveURL(/learn/)
  })

  test('touch targets minimum 44x44px on Android', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    const navItem = page.locator('[data-testid="mobile-nav-home"]').first()
    const boundingBox = await navItem.boundingBox()
    expect(boundingBox).not.toBeNull()
    if (boundingBox) {
      expect(boundingBox.height).toBeGreaterThanOrEqual(44)
      expect(boundingBox.width).toBeGreaterThanOrEqual(44)
    }
  })
})
