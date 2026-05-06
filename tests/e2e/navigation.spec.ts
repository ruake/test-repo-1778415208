import { test, expect } from "@playwright/test";

test.describe("navigation tests", () => {
  test("sidebar nav items have correct data-nav attributes", async ({
    page,
  }) => {
    await page.goto("/");

    const navItems = ["home", "practice", "learn", "channels", "profile"];
    for (const item of navItems) {
      const navElement = page.locator(`[data-nav="${item}"]`);
      await expect(navElement).toBeAttached();
    }
  });

  test("active nav item is highlighted", async ({ page }) => {
    await page.goto("/");

    const homeNav = page.locator('[data-nav="home"]');
    await expect(homeNav).toHaveAttribute("aria-current", "page");

    await page.click('[data-testid="sidebar-nav-practice"]');
    await expect(page).toHaveURL("/practice");

    const practiceNav = page.locator('[data-nav="practice"]');
    await expect(practiceNav).toHaveAttribute("aria-current", "page");
  });

  test("mobile bottom nav is visible and functional", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/");

    await expect(page.locator('[data-testid="mobile-nav-home"]')).toBeVisible();
    await expect(
      page.locator('[data-testid="mobile-nav-practice"]'),
    ).toBeVisible();
    await expect(
      page.locator('[data-testid="mobile-nav-channels"]'),
    ).toBeVisible();
    await expect(
      page.locator('[data-testid="mobile-nav-learn"]'),
    ).toBeVisible();
    await expect(
      page.locator('[data-testid="mobile-nav-profile"]'),
    ).toBeVisible();

    await page.click('[data-testid="mobile-nav-practice"]');
    await expect(page).toHaveURL("/practice");
  });

  test("keyboard shortcut g+h navigates home", async ({ page }) => {
    await page.goto("/practice");
    await page.keyboard.press("g");
    await page.keyboard.press("h");
    await expect(page).toHaveURL("/");
  });

  test("keyboard shortcut g+p navigates to practice", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("g");
    await page.keyboard.press("p");
    await expect(page).toHaveURL("/practice");
  });

  test("keyboard shortcut g+l navigates to learn", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("g");
    await page.keyboard.press("l");
    await expect(page).toHaveURL("/learn");
  });

  test("404 page shows for unknown routes", async ({ page }) => {
    await page.goto("/this-does-not-exist");
    await expect(page.locator("h1")).toContainText("404");
  });

  test("navigation works from home page", async ({ page }) => {
    await page.goto("/");

    await page.click('[data-testid="sidebar-nav-practice"]');
    await expect(page).toHaveURL("/practice");

    await page.click('[data-testid="sidebar-nav-channels"]');
    await expect(page).toHaveURL("/channels");

    await page.click('[data-testid="sidebar-nav-learn"]');
    await expect(page).toHaveURL("/learn");
  });
});
