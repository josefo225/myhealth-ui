import { defineConfig, devices } from '@playwright/test'

/**
 * Browser checks against the locally running gatekeeper (see README, Browser checks). Always
 * Playwright's own Chromium with no profile, never the owner's browser.
 */
export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5175',
    // The texts of these checks are in English, whatever the computer's language is.
    locale: 'en-US',
    // No traces: they would record the typed password. No screenshots either: they would show the account.
    trace: 'off',
    launchOptions: {
      // Nothing leaves the machine: every host but localhost fails to resolve.
      args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost'],
    },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5175',
    reuseExistingServer: true,
  },
})
