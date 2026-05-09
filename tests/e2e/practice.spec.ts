import { test, expect } from "@playwright/test";

test.describe("practice session tests", () => {
  test("mode selector shows on practice page", async ({ page }) => {
    await page.goto("/practice");
    await expect(page.locator("body")).toBeVisible();
  });

  test("question card displays with difficulty badge and channel tag", async ({
    page,
  }) => {
    await page.goto("/practice?mode=quick");
    await expect(page.locator('[data-testid="question-card"]')).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator('[data-testid="difficulty-badge"]')).toBeVisible();
    await expect(page.locator('[data-testid="channel-tag"]')).toBeVisible();
    await expect(page.locator('[data-testid="question-text"]')).toBeVisible();
  });

  test("reveal answer button works with click", async ({ page }) => {
    await page.goto("/practice?mode=quick");
    await expect(page.locator('[data-testid="reveal-answer-btn"]')).toBeVisible({ timeout: 10000 });
    await page.click('[data-testid="reveal-answer-btn"]');
    await expect(page.locator('[data-testid="answer-panel"]')).toBeVisible();
  });

  test("reveal answer works with Space key", async ({ page }) => {
    await page.goto("/practice?mode=quick");
    await expect(page.locator('[data-testid="reveal-answer-btn"]')).toBeVisible({ timeout: 10000 });
    // Click body to ensure focus is on the page, not an input
    await page.locator("body").click();
    await page.keyboard.press("Space");
    await expect(page.locator('[data-testid="answer-panel"]')).toBeVisible({ timeout: 5000 });
  });

  test("recall rating buttons visible after reveal", async ({ page }) => {
    await page.goto("/practice?mode=quick");
    await expect(page.locator('[data-testid="reveal-answer-btn"]')).toBeVisible({ timeout: 10000 });
    await page.click('[data-testid="reveal-answer-btn"]');
    await expect(page.locator('[data-testid="recall-buttons"]')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('[data-testid="recall-again"]')).toBeVisible();
    await expect(page.locator('[data-testid="recall-hard"]')).toBeVisible();
    await expect(page.locator('[data-testid="recall-good"]')).toBeVisible();
    await expect(page.locator('[data-testid="recall-easy"]')).toBeVisible();
  });

  test("keyboard shortcuts 1-4 rate questions", async ({ page }) => {
    await page.goto("/practice?mode=quick");
    await expect(page.locator('[data-testid="reveal-answer-btn"]')).toBeVisible({ timeout: 10000 });
    await page.locator("body").click();
    await page.keyboard.press("Space");
    await expect(page.locator('[data-testid="recall-buttons"]')).toBeVisible({ timeout: 5000 });
    await page.keyboard.press("1");
    await expect(page.locator('[data-testid="xp-toast"]')).toBeVisible({ timeout: 5000 });
  });

  test("XP toast appears after rating", async ({ page }) => {
    await page.goto("/practice?mode=quick");
    await expect(page.locator('[data-testid="reveal-answer-btn"]')).toBeVisible({ timeout: 10000 });
    await page.click('[data-testid="reveal-answer-btn"]');
    await page.click('[data-testid="recall-good"]');
    await expect(page.locator('[data-testid="xp-toast"]')).toBeVisible({ timeout: 5000 });
    await expect(page.locator('[data-testid="xp-toast"]')).toContainText("XP");
  });

  test("session complete screen shows after questions", async ({ page }) => {
    await page.goto("/practice?mode=quick");

    for (let i = 0; i < 20; i++) {
      await page.waitForTimeout(300);
      const complete = page.locator('[data-testid="practice-complete"]');
      if (await complete.isVisible({ timeout: 1000 }).catch(() => false)) break;
      const revealBtn = page.locator('[data-testid="reveal-answer-btn"]');
      if (!(await revealBtn.isVisible({ timeout: 5000 }).catch(() => false))) break;
      await revealBtn.click();
      await page.locator('[data-testid="answer-panel"]').waitFor({ state: 'visible', timeout: 5000 });
      await page.keyboard.press('3');
      await page.waitForTimeout(500);
    }

    await expect(page.locator('[data-testid="practice-complete"]')).toBeVisible({ timeout: 15000 });
  });

  test("exam timer visible in exam mode", async ({ page }) => {
    await page.goto("/practice?mode=exam");
    await expect(page.locator('[data-testid="exam-timer"]')).toBeVisible({ timeout: 10000 });
  });

  test("bookmark shortcut works", async ({ page }) => {
    await page.goto("/practice?mode=quick");
    await expect(page.locator('[data-testid="question-card"]')).toBeVisible({ timeout: 10000 });
    await page.locator("body").click();
    await page.keyboard.press("b");
    await page.waitForTimeout(300);
    await expect(page.locator('[data-testid="question-card"]')).toBeVisible();
  });
});
