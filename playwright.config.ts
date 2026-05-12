import { defineConfig, devices } from '@playwright/test'

const PORT = 22564
const BASE_URL = `http://localhost:${PORT}`

const chromiumOptions = process.env.REPLIT_PLAYWRIGHT_CHROMIUM_EXECUTABLE
  ? { executablePath: process.env.REPLIT_PLAYWRIGHT_CHROMIUM_EXECUTABLE }
  : {}

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 1,
  workers: process.env.CI ? 1 : 5,
  reporter: 'html',
  globalSetup: './tests/global-setup.ts',
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], ...chromiumOptions },
    },
    // Firefox and mobile only run locally
    ...(!process.env.CI ? [
      { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
      { name: 'iPhone 14', use: { ...devices['iPhone 14'] } },
      { name: 'Pixel 7', use: { ...devices['Pixel 7'] } },
    ] : []),
  ],
  webServer: {
    command: `PORT=${PORT} pnpm --filter @workspace/open-interview run dev`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 60000,
  },
})
