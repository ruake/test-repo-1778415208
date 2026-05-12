import { execSync } from 'child_process'
import { existsSync } from 'fs'

export default async function globalSetup() {
  const execPath = process.env.REPLIT_PLAYWRIGHT_CHROMIUM_EXECUTABLE
  if (execPath) {
    if (!existsSync(execPath)) {
      console.warn(`[playwright] REPLIT_PLAYWRIGHT_CHROMIUM_EXECUTABLE set but not found: ${execPath}`)
    } else {
      console.log(`[playwright] Using chromium: ${execPath}`)
    }
    return
  }

  // Try to install chromium deps if not in a known-good environment
  try {
    execSync('npx playwright install-deps chromium 2>/dev/null', { stdio: 'ignore' })
  } catch {
    // Non-fatal — may already be installed
  }
}
