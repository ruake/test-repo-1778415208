import { test, expect } from '@playwright/test'

test.describe('channels', () => {
  test('channels page loads with heading and description', async ({ page }) => {
    await page.goto('/channels')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('h1')).toContainText('Channels')
    await expect(page.locator('text=Browse all topic channels')).toBeVisible()
  })

  test('channel cards are rendered for each channel', async ({ page }) => {
    await page.goto('/channels')
    await page.waitForLoadState('networkidle')
    const cards = page.locator('a[href^="/channels/"]')
    const count = await cards.count()
    expect(count).toBeGreaterThanOrEqual(1)
  })

  test('clicking a channel card navigates to its detail page', async ({ page }) => {
    await page.goto('/channels')
    await page.waitForLoadState('networkidle')
    const firstCard = page.locator('a[href^="/channels/"]').first()
    await expect(firstCard).toBeVisible()
    const href = await firstCard.getAttribute('href')
    await firstCard.click()
    await expect(page).toHaveURL(href!)
  })

  test('channel detail page shows channel info, back link, and start practice', async ({ page }) => {
    await page.goto('/channels/system-design')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('a[href="/channels"]').first()).toContainText('Channels')
    await expect(page.locator('h1')).toContainText('system design')
    await expect(page.locator('a[href*="/practice?channel=system-design"]')).toContainText('Start Practice')
  })

  test('channel detail shows question count', async ({ page }) => {
    await page.goto('/channels/system-design')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('text=/\\d+ questions/')).toBeVisible()
  })

  test('start practice from channel detail navigates correctly', async ({ page }) => {
    await page.goto('/channels/kubernetes')
    await page.waitForLoadState('networkidle')
    await page.click('a[href*="/practice?channel=kubernetes"]')
    await expect(page).toHaveURL(/practice/)
    await expect(page).toHaveURL(/channel=kubernetes/)
  })

  test('back to channels link works', async ({ page }) => {
    await page.goto('/channels/aws')
    await page.waitForLoadState('networkidle')
    await page.click('a[href="/channels"]')
    await expect(page).toHaveURL('/channels')
  })

  test('channel detail shows question items', async ({ page }) => {
    await page.goto('/channels/algorithms')
    await page.waitForLoadState('networkidle')
    const questionItems = page.locator('[style*="border-radius: 8px"][style*="padding: 16px"] p')
    const count = await questionItems.count()
    expect(count).toBeGreaterThanOrEqual(1)
  })
})
