import { test, expect } from '@playwright/test';

const BASE = 'http://localhost:5173';

test('HTML has <link rel=manifest> pointing to /manifest.json', async ({ page }) => {
  await page.goto(BASE);
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(href).toBe('/manifest.json');
});

test('/manifest.json returns 200 and valid JSON', async ({ page }) => {
  const res = await page.request.get(`${BASE}/manifest.json`);
  expect(res.status()).toBe(200);
  const json = await res.json(); // throws if invalid JSON
  expect(json).toBeTruthy();
});

test('manifest.json has name field', async ({ page }) => {
  const res = await page.request.get(`${BASE}/manifest.json`);
  const json = await res.json();
  expect(typeof json.name).toBe('string');
  expect(json.name.length).toBeGreaterThan(0);
});

test('manifest.json has icons array', async ({ page }) => {
  const res = await page.request.get(`${BASE}/manifest.json`);
  const json = await res.json();
  expect(Array.isArray(json.icons)).toBe(true);
  expect(json.icons.length).toBeGreaterThan(0);
});

test('manifest.json has start_url field', async ({ page }) => {
  const res = await page.request.get(`${BASE}/manifest.json`);
  const json = await res.json();
  expect(typeof json.start_url).toBe('string');
});

test('manifest.json has display field', async ({ page }) => {
  const res = await page.request.get(`${BASE}/manifest.json`);
  const json = await res.json();
  expect(typeof json.display).toBe('string');
});

test('/sw.js returns 200', async ({ page }) => {
  const res = await page.request.get(`${BASE}/sw.js`);
  expect(res.status()).toBe(200);
});

test('sw.js contains cache or fetch logic', async ({ page }) => {
  const res = await page.request.get(`${BASE}/sw.js`);
  const text = await res.text();
  expect(text).toMatch(/cache|fetch/i);
});

test('HTML has meta theme-color tag', async ({ page }) => {
  await page.goto(BASE);
  const content = await page.locator('meta[name="theme-color"]').getAttribute('content');
  expect(content).toBeTruthy();
});

test('app title matches manifest name', async ({ page }) => {
  await page.goto(BASE);
  const title = await page.title();
  const res = await page.request.get(`${BASE}/manifest.json`);
  const { name } = await res.json();
  expect(title).toContain(name);
});
