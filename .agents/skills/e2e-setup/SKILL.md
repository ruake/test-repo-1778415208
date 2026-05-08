---
name: e2e-setup
description: Fix and maintain Playwright e2e test configuration for the Open Interview monorepo. Use when e2e tests fail to run, the Playwright config is broken, mobile device emulation isn't working, or CI e2e jobs are failing with browser/dependency errors.
---

# E2E Setup

## Project Structure

- `playwright.config.ts` — root config for all e2e tests
- `tests/e2e/` — test files (smoke, navigation, practice, blog, mobile)
- `.github/workflows/ci.yml` — CI pipeline (includes `e2e` and `a11y` jobs)
- `client/` — the Vite dev app served on port 5173

## Common Issues & Fixes

### 1. Mobile device emulation uses wrong browser

`devices['iPhone 14']` and `devices['Pixel 7']` **must use Chromium** — Firefox does not support mobile device emulation.

```ts
// Correct
{ name: 'iPhone 14', use: { ...devices['iPhone 14'] } }
// Wrong — this silently fails emulation:
{ name: 'iPhone 14', use: { ...devices['iPhone 14'], browserName: 'firefox' } }
```

### 2. baseURL must respect PORT env var

Never hardcode the port. The CI may use a different port:

```ts
const PORT = process.env.PORT ? Number(process.env.PORT) : 5173
const BASE_URL = `http://localhost:${PORT}`
```

Also pass PORT to the webServer command:

```ts
webServer: {
  command: `PORT=${PORT} pnpm --filter client dev`,
  url: BASE_URL,
}
```

### 3. CI must install all browser types

The CI workflow must install every browser used in the config:

```yaml
- run: pnpm exec playwright install --with-deps chromium firefox
```

### 4. Replit Nix environment (local dev)

On Replit, `--with-deps` cannot run apt. Instead:
- The Nix store provides `REPLIT_PLAYWRIGHT_CHROMIUM_EXECUTABLE` — a Chromium with bundled shared libraries
- The Playwright config auto-detects this and sets `launchOptions.executablePath`
- Set `PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=true` in `.env` to suppress the missing-deps warning

### 5. Don't set stale env vars in CI

The `e2e` CI job previously set `PORT: '80'` and `BASE_URL: '/'` which were unused by the Playwright config. These cause confusion — remove them.

## Running Tests

```bash
# All projects (chromium, firefox, iPhone 14, Pixel 7)
pnpm test:e2e

# Single project
pnpm test:e2e --project=chromium
pnpm test:e2e --project=firefox

# Single test file
pnpm test:e2e tests/e2e/smoke.spec.ts

# With debug UI
pnpm test:e2e --debug
```

## Config Reference

| Setting | Value | Notes |
|---------|-------|-------|
| `testDir` | `./tests/e2e` | — |
| `timeout` | 30000 | — |
| `retries` | 2 (CI) / 1 (local) | — |
| `workers` | 1 (CI) / 2 (local) | — |
| `reporter` | `html` | — |
| `trace` | `on-first-retry` | — |
| `baseURL` | `http://localhost:$PORT` | Default 5173 |
| `webServer.command` | `pnpm --filter client dev` | Vite dev server |
