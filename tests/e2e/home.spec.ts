import { test, expect } from '@playwright/test'

test.describe('home page', () => {
  test('loads with correct title and heading', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle(/Open Interview/)
    await expect(page.locator('[data-testid="home-page"]')).toBeVisible()
    await expect(page.locator('h1')).toContainText('Open Interview')
  })

  test('stats row displays daily goal, streak, XP, and start practice button', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('[data-testid="stats-row"]')).toBeVisible()
    await expect(page.locator('[data-testid="daily-goal"]')).toBeVisible()
    // Streak badge may be hidden when streak=0
    await expect(page.locator('[data-testid="streak-badge"]')).toBeAttached()
    await expect(page.locator('[data-testid="xp-display"]')).toBeVisible()
    await expect(page.locator('[data-testid="start-practice-btn"]')).toBeVisible()
  })

  test('start practice button navigates to /practice', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await page.click('[data-testid="start-practice-btn"]')
    await expect(page).toHaveURL('/practice')
  })

  test('featured channels section shows channel cards', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    const section = page.locator('[data-testid="featured-channels"]')
    await expect(section).toBeVisible()
    await expect(section.locator('h2')).toContainText('Featured Channels')
    const cards = section.locator('a[href^="/channels/"]')
    const count = await cards.count()
    expect(count).toBeGreaterThanOrEqual(1)
  })

  test('recent articles section shows blog posts', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    const section = page.locator('[data-testid="recent-articles"]')
    await expect(section).toBeVisible()
    await expect(section.locator('h2')).toContainText('Recent Articles')
    const posts = section.locator('a[href^="/blog/"]')
    const count = await posts.count()
    expect(count).toBeGreaterThanOrEqual(1)
  })

  test('clicking a featured channel navigates to channel detail', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    const firstChannel = page.locator('[data-testid="featured-channels"] a[href^="/channels/"]').first()
    await expect(firstChannel).toBeVisible()
    const href = await firstChannel.getAttribute('href')
    await firstChannel.click()
    await expect(page).toHaveURL(href!)
  })

  test('SRS review banner links to flashcards when due', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    const banner = page.locator('[data-testid="srs-review-banner"]')
    if (await banner.isVisible()) {
      await expect(banner).toContainText('due for review')
      await banner.click()
      await expect(page).toHaveURL('/flashcards')
    }
  })
})
