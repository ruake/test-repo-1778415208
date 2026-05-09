import { test, expect } from '@playwright/test'

test.describe('smoke tests', () => {
  test('home page loads with correct title', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle(/Open Interview/)
    await expect(page.locator('body')).toBeVisible()
  })

  test('all navigation links work', async ({ page }) => {
    await page.goto('/')

    const navItems = [
      { testId: 'sidebar-nav-home', path: '/' },
      { testId: 'sidebar-nav-practice', path: '/practice' },
      { testId: 'sidebar-nav-learn', path: '/learn' },
      { testId: 'sidebar-nav-channels', path: '/channels' },
      { testId: 'sidebar-nav-profile', path: '/profile' },
    ]

    for (const { testId, path } of navItems) {
      await page.click(`[data-testid="${testId}"]`)
      await expect(page).toHaveURL(path)
      await page.goBack()
    }
  })

  test('service worker is registered', async ({ page, browserName }) => {
    // Service workers may not register in dev mode or all browsers — treat as optional
    test.skip(browserName === 'firefox', 'Firefox SW support varies in dev mode')
    await page.goto('/')
    const swRegistered = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return false
      const reg = await navigator.serviceWorker.getRegistration()
      return !!reg
    })
    expect(swRegistered).toBeTruthy()
  })

  test('no console errors on load', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })

    await page.goto('/')
    await page.waitForLoadState('networkidle')

    const criticalErrors = errors.filter(
      (e) => !e.includes('favicon') && !e.includes('net::') && !e.includes('sw.js')
    )
    expect(criticalErrors).toHaveLength(0)
  })
})
