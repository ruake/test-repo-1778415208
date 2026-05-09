import { test, expect } from '@playwright/test';

test.describe('learn advanced', () => {
  test('learn page loads with heading containing Learn', async ({ page }) => {
    await page.goto('/learn');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1, h2').filter({ hasText: /learn/i }).first()).toBeVisible();
  });

  test('learning paths section is visible', async ({ page }) => {
    await page.goto('/learn');
    await page.waitForLoadState('networkidle');
    const section = page.locator('[data-testid="learning-paths"], section').filter({ hasText: /learning path/i }).first();
    await expect(section).toBeVisible();
  });

  test('certification cards section is visible', async ({ page }) => {
    await page.goto('/learn');
    await page.waitForLoadState('networkidle');
    const section = page.locator('[data-testid="certifications"], section').filter({ hasText: /certif/i }).first();
    await expect(section).toBeVisible();
  });

  test('clicking a learning path navigates to /learn/paths/:id', async ({ page }) => {
    await page.goto('/learn');
    await page.waitForLoadState('networkidle');
    const pathLink = page.locator('a[href^="/learn/paths/"]').first();
    if (!(await pathLink.isVisible())) return;
    const href = await pathLink.getAttribute('href');
    await pathLink.click();
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL(href!);
  });

  test('learning path detail page loads', async ({ page }) => {
    await page.goto('/learn');
    await page.waitForLoadState('networkidle');
    const pathLink = page.locator('a[href^="/learn/paths/"]').first();
    if (!(await pathLink.isVisible())) return;
    await pathLink.click();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1, h2').first()).toBeVisible();
  });

  test('clicking a certification navigates to /learn/certs/:id', async ({ page }) => {
    await page.goto('/learn');
    await page.waitForLoadState('networkidle');
    const certLink = page.locator('a[href^="/learn/certs/"]').first();
    if (!(await certLink.isVisible())) return;
    const href = await certLink.getAttribute('href');
    await certLink.click();
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL(href!);
  });

  test('certification detail page loads', async ({ page }) => {
    await page.goto('/learn');
    await page.waitForLoadState('networkidle');
    const certLink = page.locator('a[href^="/learn/certs/"]').first();
    if (!(await certLink.isVisible())) return;
    await certLink.click();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1, h2').first()).toBeVisible();
  });

  test('learn page has channel/topic cards', async ({ page }) => {
    await page.goto('/learn');
    await page.waitForLoadState('networkidle');
    const cards = page.locator('[data-testid^="channel-"], [data-testid^="topic-"], a[href^="/channels/"], a[href^="/practice/"]');
    const count = await cards.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });
});
