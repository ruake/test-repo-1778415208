import { test, expect } from '@playwright/test';

const BASE = 'http://localhost:5173';

test('main nav has role=navigation or nav element', async ({ page }) => {
  await page.goto(BASE);
  const nav = page.locator('nav, [role="navigation"]').first();
  await expect(nav).toBeVisible();
});

test('active nav item has aria-current=page', async ({ page }) => {
  await page.goto(BASE);
  const active = page.locator('[aria-current="page"]').first();
  await expect(active).toBeVisible();
});

test('home page h1 is present and non-empty', async ({ page }) => {
  await page.goto(BASE);
  const h1 = page.locator('h1').first();
  await expect(h1).toBeVisible();
  const text = await h1.textContent();
  expect(text?.trim().length).toBeGreaterThan(0);
});

test('practice page has at least one button with accessible text', async ({ page }) => {
  await page.goto(`${BASE}/practice`);
  const buttons = page.locator('button[aria-label], button:not([aria-label=""])');
  const count = await buttons.count();
  expect(count).toBeGreaterThan(0);
  // verify at least one has non-empty accessible text
  const first = buttons.first();
  const label = await first.getAttribute('aria-label') ?? await first.textContent();
  expect(label?.trim().length).toBeGreaterThan(0);
});

test('search modal opens with Ctrl+K and has role=dialog', async ({ page }) => {
  await page.goto(BASE);
  await page.waitForLoadState('networkidle');
  await page.keyboard.press('Control+k');
  const dialog = page.locator('[role="dialog"]').first();
  await expect(dialog).toBeVisible({ timeout: 5000 });
});

test('search modal closes with Escape key', async ({ page }) => {
  await page.goto(BASE);
  await page.waitForLoadState('networkidle');
  await page.keyboard.press('Control+k');
  const dialog = page.locator('[role="dialog"]').first();
  await expect(dialog).toBeVisible({ timeout: 5000 });
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
});

test('all images on home page have alt attributes', async ({ page }) => {
  await page.goto(BASE);
  const images = page.locator('img');
  const count = await images.count();
  for (let i = 0; i < count; i++) {
    const alt = await images.nth(i).getAttribute('alt');
    expect(alt).not.toBeNull();
  }
});

test('skip to main content link or main landmark exists', async ({ page }) => {
  await page.goto(BASE);
  const main = page.locator('main, [role="main"], a[href="#main"], a[href="#content"]').first();
  await expect(main).toBeAttached();
});

test('channel cards are keyboard focusable', async ({ page }) => {
  await page.goto(`${BASE}/channels`);
  // cards should be anchors or have tabIndex
  const focusable = page.locator('[data-testid="question-card"], a, [tabindex]').first();
  await expect(focusable).toBeAttached();
  await focusable.focus();
  await expect(focusable).toBeFocused();
});

test('blog post page has h1', async ({ page }) => {
  await page.goto(`${BASE}/learn`);
  const h1 = page.locator('h1').first();
  await expect(h1).toBeVisible();
});
