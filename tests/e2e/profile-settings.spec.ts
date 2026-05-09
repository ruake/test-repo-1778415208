import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/profile');
});

test('profile page loads with h1=Profile', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1, name: 'Profile' })).toBeVisible();
});

test('XP, level are displayed', async ({ page }) => {
  await expect(page.getByText(/xp/i)).toBeVisible();
  await expect(page.getByText(/level/i)).toBeVisible();
});

test('DailyGoalRing is visible', async ({ page }) => {
  await expect(page.locator('[data-testid="daily-goal-ring"], .daily-goal-ring, svg circle').first()).toBeVisible();
});

test('theme select has dark and light options', async ({ page }) => {
  const select = page.getByRole('combobox', { name: /theme/i });
  await expect(select).toBeVisible();
  await expect(select.locator('option[value="dark"]')).toHaveCount(1);
  await expect(select.locator('option[value="light"]')).toHaveCount(1);
});

test('changing theme select to light updates the select value', async ({ page }) => {
  const select = page.getByRole('combobox', { name: /theme/i });
  await select.selectOption('light');
  await expect(select).toHaveValue('light');
});

test('daily goal input is a number input', async ({ page }) => {
  const input = page.getByRole('spinbutton');
  await expect(input).toBeVisible();
  await expect(input).toHaveAttribute('type', 'number');
});

test('changing daily goal input value updates it', async ({ page }) => {
  const input = page.getByRole('spinbutton');
  await input.fill('15');
  await expect(input).toHaveValue('15');
});

test('settings section heading is visible', async ({ page }) => {
  await expect(page.getByRole('heading', { name: /settings/i })).toBeVisible();
});
