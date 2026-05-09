import { test, expect } from '@playwright/test';

test.describe('blog advanced', () => {
  test('blog page loads with h1 containing Blog', async ({ page }) => {
    await page.goto('/blog');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1')).toContainText('Blog');
  });

  test('blog post cards are visible (at least 1)', async ({ page }) => {
    await page.goto('/blog');
    await page.waitForLoadState('networkidle');
    const cards = page.locator('a[href^="/blog/"]');
    const count = await cards.count();
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test('each post card has a link to /blog/:slug', async ({ page }) => {
    await page.goto('/blog');
    await page.waitForLoadState('networkidle');
    const links = page.locator('a[href^="/blog/"]');
    const count = await links.count();
    if (count === 0) return;
    for (let i = 0; i < count; i++) {
      const href = await links.nth(i).getAttribute('href');
      expect(href).toMatch(/^\/blog\/.+/);
    }
  });

  test('clicking a post card navigates to the post page', async ({ page }) => {
    await page.goto('/blog');
    await page.waitForLoadState('networkidle');
    const firstLink = page.locator('a[href^="/blog/"]').first();
    if (!(await firstLink.isVisible())) return;
    const href = await firstLink.getAttribute('href');
    await firstLink.click();
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL(href!);
  });

  test('blog post page has a back link', async ({ page }) => {
    await page.goto('/blog');
    await page.waitForLoadState('networkidle');
    const firstLink = page.locator('a[href^="/blog/"]').first();
    if (!(await firstLink.isVisible())) return;
    await firstLink.click();
    await page.waitForLoadState('networkidle');
    const backLink = page.locator('a[href="/blog"], a:has-text("Back")');
    await expect(backLink.first()).toBeVisible();
  });

  test('blog post page shows reading time text', async ({ page }) => {
    await page.goto('/blog');
    await page.waitForLoadState('networkidle');
    const firstLink = page.locator('a[href^="/blog/"]').first();
    if (!(await firstLink.isVisible())) return;
    await firstLink.click();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('body')).toContainText(/min(ute)?s? read|\d+ min/i);
  });

  test('blog post page renders markdown content', async ({ page }) => {
    await page.goto('/blog');
    await page.waitForLoadState('networkidle');
    const firstLink = page.locator('a[href^="/blog/"]').first();
    if (!(await firstLink.isVisible())) return;
    await firstLink.click();
    await page.waitForLoadState('networkidle');
    const content = page.locator('p, h2, h3, h4');
    const count = await content.count();
    expect(count).toBeGreaterThanOrEqual(1);
  });

  test('blog post page title is visible', async ({ page }) => {
    await page.goto('/blog');
    await page.waitForLoadState('networkidle');
    const firstLink = page.locator('a[href^="/blog/"]').first();
    if (!(await firstLink.isVisible())) return;
    await firstLink.click();
    await page.waitForLoadState('networkidle');
    const title = page.locator('[data-testid="post-title"], h1').first();
    await expect(title).toBeVisible();
  });
});
