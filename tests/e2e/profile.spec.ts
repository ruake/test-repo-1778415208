import { test, expect } from '@playwright/test'

test.describe('profile page', () => {
  test('profile page loads with heading', async ({ page }) => {
    await page.goto('/profile')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('h1')).toContainText('Profile')
  })

  test('displays level and XP', async ({ page }) => {
    await page.goto('/profile')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('text=Level')).toBeVisible()
    await expect(page.locator('text=XP total')).toBeVisible()
  })

  test('daily goal ring is visible', async ({ page }) => {
    await page.goto('/profile')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('svg').first()).toBeVisible()
  })

  test('settings section has theme select and daily goal input', async ({ page }) => {
    await page.goto('/profile')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('h2')).toContainText('Settings')
    await expect(page.locator('select')).toBeVisible()
    await expect(page.locator('input[type="number"]')).toBeVisible()
    await expect(page.locator('text=questions/day')).toBeVisible()
  })

  test('theme toggle switches to light and back to dark', async ({ page }) => {
    await page.goto('/profile')
    await page.waitForLoadState('networkidle')
    const themeSelect = page.locator('select')
    await themeSelect.selectOption('light')
    await page.waitForTimeout(300)
    const isLight = await page.evaluate(() => document.documentElement.classList.contains('light'))
    expect(isLight).toBe(true)

    await themeSelect.selectOption('dark')
    await page.waitForTimeout(300)
    const isDark = await page.evaluate(() => document.documentElement.classList.contains('dark'))
    expect(isDark).toBe(true)
  })

  test('daily goal input changes value', async ({ page }) => {
    await page.goto('/profile')
    await page.waitForLoadState('networkidle')
    const goalInput = page.locator('input[type="number"]')
    await goalInput.fill('15')
    await page.waitForTimeout(300)
    const value = await goalInput.inputValue()
    expect(value).toBe('15')
  })
})
