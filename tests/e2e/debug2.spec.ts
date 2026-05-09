import { test, expect } from "@playwright/test";

test("debug store state via console", async ({ page }) => {
  const storeLogs: string[] = [];
  page.on("console", (msg) => {
    if (msg.text().startsWith("STORE:")) storeLogs.push(msg.text());
  });

  await page.goto("/practice?mode=quick");
  await expect(page.locator('[data-testid="question-card"]')).toBeVisible({ timeout: 10000 });

  for (let i = 0; i < 3; i++) {
    await page.locator('[data-testid="reveal-answer-btn"]').click();
    await page.locator('[data-testid="answer-panel"]').waitFor({ state: "visible", timeout: 5000 });
    await page.keyboard.press("3");
    await page.waitForTimeout(1000);
    const complete = page.locator('[data-testid="practice-complete"]');
    if (await complete.isVisible({ timeout: 1000 }).catch(() => false)) {
      console.log("FOUND complete after iteration", i);
      break;
    }
  }

  console.log("STORE LOGS:", storeLogs.join(" | "));
  await expect(page.locator('[data-testid="practice-complete"]')).toBeVisible({ timeout: 3000 });
});
