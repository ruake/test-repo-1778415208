import { test, expect } from '@playwright/test'

test.describe('history page', () => {
  test('history page loads with heading', async ({ page }) => {
    await page.goto('/history')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('h1')).toContainText('History')
  })

  test('history page shows answer count', async ({ page }) => {
    await page.goto('/history')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('p').first()).toContainText('answers recorded')
  })

  test('history is initially empty', async ({ page }) => {
    await page.goto('/history')
    await page.waitForLoadState('networkidle')
    const text = await page.locator('p').first().textContent()
    expect(text).toMatch(/0 answers recorded/)
  })
})

test.describe('bookmarks page', () => {
  test('bookmarks page loads with heading', async ({ page }) => {
    await page.goto('/bookmarks')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('h1')).toContainText('Bookmarks')
  })

  test('bookmarks page shows saved count', async ({ page }) => {
    await page.goto('/bookmarks')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('p').first()).toContainText('saved questions')
  })

  test('bookmarks page shows empty state when no bookmarks', async ({ page }) => {
    await page.goto('/bookmarks')
    await page.waitForLoadState('networkidle')
    const body = page.locator('body')
    await expect(body).toContainText('No bookmarks yet')
  })
})
