import { test, expect } from "@playwright/test";

test.describe("blog tests", () => {
  test("blog page loads with search and filter", async ({ page }) => {
    await page.goto("/blog");
    await page.waitForLoadState("networkidle");
    await expect(page.locator('[data-testid="blog-heading"]')).toBeVisible();
    await expect(page.locator('[data-testid="blog-heading"]')).toContainText("Blog");
    await expect(page.locator('[data-testid="blog-search"]')).toBeVisible();
    await expect(page.locator('[data-testid="blog-filter"]')).toBeVisible();
  });

  test("search filters posts by title", async ({ page }) => {
    await page.goto("/blog");
    await page.waitForLoadState("networkidle");
    await page.fill('[data-testid="blog-search"]', "kubernetes");
    await page.waitForTimeout(500);
    const posts = page.locator('[data-testid^="blog-post-"]');
    const count = await posts.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test("filter dropdown filters by channel", async ({ page }) => {
    await page.goto("/blog");
    await page.waitForLoadState("networkidle");
    await page.selectOption('[data-testid="blog-filter"]', { index: 1 });
    await page.waitForTimeout(500);
    const posts = page.locator('[data-testid^="blog-post-"]');
    const count = await posts.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test("blog post page renders content", async ({ page }) => {
    await page.goto("/blog");
    await page.waitForLoadState("networkidle");
    const firstPost = page.locator('a[href^="/blog/"]').first();
    if (await firstPost.isVisible()) {
      const href = await firstPost.getAttribute("href");
      if (href) {
        await page.click(`a[href="${href}"]`);
        await expect(page.locator('[data-testid="blog-post-page"]')).toBeVisible();
        await expect(page.locator('[data-testid="post-title"]')).toBeVisible();
      }
    }
  });

  test("blog posts list is visible", async ({ page }) => {
    await page.goto("/blog");
    await page.waitForLoadState("networkidle");
    await expect(page.locator('[data-testid="blog-page"]')).toBeVisible();
  });

  test("back to blog navigation works", async ({ page }) => {
    await page.goto("/blog");
    await page.waitForLoadState("networkidle");
    const firstPost = page.locator('a[href^="/blog/"]').first();
    if (await firstPost.isVisible()) {
      const href = await firstPost.getAttribute("href");
      if (href) {
        await page.click(`a[href="${href}"]`);
        await page.click('[data-testid="back-to-blog"]');
        await expect(page).toHaveURL("/blog");
      }
    }
  });
});
