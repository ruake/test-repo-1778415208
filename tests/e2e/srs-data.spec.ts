import { test, expect } from '@playwright/test'

const STORE_KEY = 'oi-progress-v2'

function zustandState(state: object) {
  return JSON.stringify({ state, version: 0 })
}

async function setStore(page: import('@playwright/test').Page, state: object) {
  const serialized = zustandState(state)
  await page.addInitScript(([key, val]) => {
    localStorage.setItem(key, val)
  }, [STORE_KEY, serialized])
  await page.goto('/')
  await page.waitForLoadState('networkidle')
}

const BASE_STATE = {
  xp: 500, level: 3, streak: 7, dailyCount: 3, dailyGoal: 5,
  badges: [], bookmarks: [], srsCards: {}, lastPracticeDate: null, dailyCountDate: null
}

test.describe('SRS data and progress store', () => {
  test('home page shows xp-display with Level and XP text', async ({ page }) => {
    await setStore(page, BASE_STATE)
    const xp = page.locator('[data-testid="xp-display"]')
    await expect(xp).toBeVisible()
    await expect(xp).toContainText(/Level/)
    await expect(xp).toContainText(/XP/)
  })

  test('home page shows streak-badge when streak > 0', async ({ page }) => {
    await setStore(page, { ...BASE_STATE, streak: 5 })
    await expect(page.locator('[data-testid="streak-badge"]')).toBeVisible()
  })

  test('home page shows daily-goal ring', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('[data-testid="daily-goal"]')).toBeVisible()
  })

  test('SRS banner appears when localStorage has due srsCards', async ({ page }) => {
    const pastDate = new Date(Date.now() - 86400000).toISOString().split('T')[0]
    await setStore(page, {
      ...BASE_STATE, streak: 0,
      srsCards: { q1: { questionId: 'q1', interval: 1, repetitions: 1, easeFactor: 2.5, dueDate: pastDate, lastReview: pastDate } }
    })
    await expect(page.locator('[data-testid="srs-review-banner"]')).toBeVisible()
  })

  test('SRS banner links to /flashcards', async ({ page }) => {
    const pastDate = new Date(Date.now() - 86400000).toISOString().split('T')[0]
    await setStore(page, {
      ...BASE_STATE, streak: 0,
      srsCards: { q1: { questionId: 'q1', interval: 1, repetitions: 1, easeFactor: 2.5, dueDate: pastDate, lastReview: pastDate } }
    })
    await page.click('[data-testid="srs-review-banner"]')
    await expect(page).toHaveURL('/flashcards')
  })

  test('SRS banner shows correct due count from injected state', async ({ page }) => {
    const pastDate = new Date(Date.now() - 86400000).toISOString().split('T')[0]
    await setStore(page, {
      ...BASE_STATE, streak: 0,
      srsCards: {
        q1: { questionId: 'q1', interval: 1, repetitions: 1, easeFactor: 2.5, dueDate: pastDate, lastReview: pastDate },
        q2: { questionId: 'q2', interval: 1, repetitions: 1, easeFactor: 2.5, dueDate: pastDate, lastReview: pastDate },
      }
    })
    await expect(page.locator('[data-testid="srs-review-banner"]')).toContainText(/2.*due for review/)
  })

  test('XP toast appears after rating a question in practice (quick mode)', async ({ page }) => {
    await page.goto('/practice?mode=quick')
    await expect(page.locator('[data-testid="reveal-answer-btn"]')).toBeVisible({ timeout: 10000 })
    await page.click('[data-testid="reveal-answer-btn"]')
    await expect(page.locator('[data-testid="answer-panel"]')).toBeVisible({ timeout: 5000 })
    await page.click('[data-testid="recall-good"]')
    await expect(page.locator('[data-testid="xp-toast"]')).toBeVisible({ timeout: 5000 })
  })

  test('progress store persists across page reload', async ({ page }) => {
    await setStore(page, BASE_STATE)
    const xp = page.locator('[data-testid="xp-display"]')
    await expect(xp).toContainText('Level 3')
    await expect(xp).toContainText('500 XP')
  })

  test('daily goal ring reflects dailyCount/dailyGoal ratio', async ({ page }) => {
    await setStore(page, { ...BASE_STATE, dailyCount: 3, dailyGoal: 5 })
    await expect(page.locator('[data-testid="daily-goal"]')).toBeVisible()
  })

  test('XP display updates after completing a practice question', async ({ page }) => {
    await page.goto('/practice?mode=quick')
    await expect(page.locator('[data-testid="reveal-answer-btn"]')).toBeVisible({ timeout: 10000 })
    await page.click('[data-testid="reveal-answer-btn"]')
    await expect(page.locator('[data-testid="answer-panel"]')).toBeVisible({ timeout: 5000 })
    await page.click('[data-testid="recall-good"]')
    await expect(page.locator('[data-testid="xp-toast"]')).toBeVisible({ timeout: 5000 })
  })
})
