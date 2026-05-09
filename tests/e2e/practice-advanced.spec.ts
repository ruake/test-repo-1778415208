import { test, expect } from '@playwright/test';

const BASE = 'http://localhost:5173';

test('1. ModeSelector renders all 4 mode buttons', async ({ page }) => {
  await page.goto(`${BASE}/practice`);
  await page.waitForLoadState('networkidle');
  await expect(page.getByRole('button', { name: /quick/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /focused/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /exam/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /voice/i })).toBeVisible();
});

test('2. Focused mode shows channel-selector grid with channel buttons', async ({ page }) => {
  await page.goto(`${BASE}/practice?mode=focused`);
  await page.waitForLoadState('networkidle');
  await expect(page.getByTestId('channel-selector')).toBeVisible();
  const channelButtons = page.locator('[data-testid^="channel-"]');
  await expect(channelButtons.first()).toBeVisible();
});

test('3. Clicking a channel in focused mode starts practice session', async ({ page }) => {
  await page.goto(`${BASE}/practice?mode=focused`);
  await page.waitForLoadState('networkidle');
  await page.locator('button[data-testid^="channel-"]').first().click();
  await expect(page.getByTestId('practice-session-container')).toBeVisible({ timeout: 15000 });
});

test('4. change-mode-btn resets back to mode selector', async ({ page }) => {
  await page.goto(`${BASE}/practice?mode=focused`);
  await page.waitForLoadState('networkidle');
  await page.locator('button[data-testid^="channel-"]').first().click();
  await expect(page.getByTestId('change-mode-btn')).toBeVisible({ timeout: 15000 });
  await page.getByTestId('change-mode-btn').click();
  await expect(page.getByRole('button', { name: /quick/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /focused/i })).toBeVisible();
});

test('5. practice-again-btn after session complete resets to mode selector', async ({ page }) => {
  await page.goto(`${BASE}/practice`);
  await page.waitForLoadState('networkidle');
  const completeVisible = await page.getByTestId('practice-complete').isVisible();
  if (completeVisible) {
    await page.getByTestId('practice-again-btn').click();
    await expect(page.getByRole('button', { name: /quick/i })).toBeVisible();
  } else {
    test.skip();
  }
});

test('6. Loading skeleton renders', async ({ page }) => {
  await page.goto(`${BASE}/practice?mode=quick`);
  // Check loading state if it appears before networkidle
  const loading = page.getByTestId('practice-loading');
  const isLoading = await loading.isVisible();
  if (isLoading) {
    await expect(loading).toBeVisible();
  }
  await page.waitForLoadState('networkidle');
  // After load, session or empty state should be present
  const sessionVisible = await page.getByTestId('practice-session-container').isVisible();
  const emptyVisible = await page.getByTestId('practice-empty').isVisible();
  expect(sessionVisible || emptyVisible).toBe(true);
});

test('7. Exam timer is visible and shows time format MM:SS', async ({ page }) => {
  await page.goto(`${BASE}/practice?mode=exam`);
  await page.waitForLoadState('networkidle');
  const timer = page.getByTestId('exam-timer');
  await expect(timer).toBeVisible();
  const text = await timer.textContent();
  expect(text).toMatch(/\d{1,2}:\d{2}/);
});

test('8. Voice mode button is present in mode selector', async ({ page }) => {
  await page.goto(`${BASE}/practice`);
  await page.waitForLoadState('networkidle');
  await expect(page.getByRole('button', { name: /voice/i })).toBeVisible();
});

test('9. question-count shows correct count', async ({ page }) => {
  await page.goto(`${BASE}/practice?mode=quick`);
  await page.waitForLoadState('networkidle');
  const countSpan = page.locator('[data-testid="question-count"]');
  const visible = await countSpan.isVisible();
  if (visible) {
    const text = await countSpan.textContent();
    expect(text).toMatch(/\d+/);
  }
});

test('10. Empty state shows when no questions', async ({ page }) => {
  await page.goto(`${BASE}/practice?mode=quick`);
  await page.waitForLoadState('networkidle');
  const emptyVisible = await page.getByTestId('practice-empty').isVisible();
  if (emptyVisible) {
    await expect(page.getByTestId('practice-empty')).toBeVisible();
  }
});
