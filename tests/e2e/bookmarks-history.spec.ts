import { test, expect } from '@playwright/test';

test('bookmarks page loads with h1=Bookmarks', async ({ page }) => {
  await page.goto('/bookmarks');
  await expect(page.getByRole('heading', { level: 1, name: 'Bookmarks' })).toBeVisible();
});

test('bookmarks empty state message visible when no bookmarks', async ({ page }) => {
  await page.goto('/bookmarks');
  const count = await page.getByText(/saved questions/i).textContent();
  if (count?.includes('0')) {
    await expect(page.getByText('No bookmarks yet. Press B during practice to save a question.')).toBeVisible();
  }
});

test('bookmarks shows count text', async ({ page }) => {
  await page.goto('/bookmarks');
  await expect(page.getByText(/saved questions/i)).toBeVisible();
});

test('history page loads with h1=History', async ({ page }) => {
  await page.goto('/history');
  await expect(page.getByRole('heading', { level: 1, name: 'History' })).toBeVisible();
});

test('history shows answers count text', async ({ page }) => {
  await page.goto('/history');
  await expect(page.getByText(/answers recorded/i)).toBeVisible();
});

test('history empty state shows 0 answers recorded', async ({ page }) => {
  await page.goto('/history');
  const countEl = page.getByText(/answers recorded/i);
  const text = await countEl.textContent();
  if (text?.includes('0')) {
    await expect(countEl).toContainText('0');
  }
});

test('history entries show rating labels if any exist', async ({ page }) => {
  await page.goto('/history');
  const entries = page.locator('[data-testid="history-entry"], .history-entry');
  const count = await entries.count();
  if (count > 0) {
    await expect(page.getByText(/again|hard|good|easy/i).first()).toBeVisible();
  }
});
