import { defineConfig, devices } from '@playwright/test';

import { AUTH_STATE_PATH, isLocalClassic } from './src/env';
import { outPath } from './src/out-dir';
import type { UiKind } from './src/config/types';

/**
 * Two runtime projects share the same generic specs; the `ui` option selects the driver.
 *   npx playwright test --project=classic
 *   npx playwright test --project=new-ui
 *   FEATURE=contact-information npx playwright test           (default: all registered features)
 *   FEATURE=lockbox STORY=3968679 npx playwright test          (single story)
 */
/** OUT_DIR=<abs dir> → one folder (results/, test-results/, playwright-report/ inside it); else OUT_SUFFIX=lockbox → test-results-lockbox/, playwright-report-lockbox/, results-lockbox/ (parallel runs). */

export default defineConfig<{ ui: UiKind }>({
  testDir: './tests',
  // Lifecycles write to the same record — they must never run concurrently, and a data-writing flow is
  // never blindly retried. (The parallel cancel-only mode lives on branch `backlog/safe-mode`.)
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 10 * 60_000,
  expect: { timeout: 15_000 },
  forbidOnly: !!process.env.CI,
  outputDir: outPath('test-results'),
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: outPath('playwright-report') }],
    ['./src/report/results-reporter.ts', { outputDir: outPath('results') }],
  ],
  use: {
    ...devices['Desktop Chrome'],
    // Corporate network blocks the Chromium CDN — use the locally installed Google Chrome.
    // Override with PW_CHANNEL=msedge / chromium if needed.
    channel: process.env.PW_CHANNEL ?? 'chrome',
    // Chrome/Edge 156+ relaunch themselves de-elevated when started from an admin shell, which
    // drops Playwright's pipe ("browser has been closed"). This switch keeps the launched process.
    launchOptions: { args: ['--do-not-de-elevate'] },
    // A local classic webshell (https://localhost/...) usually runs on a self-signed IIS certificate.
    ignoreHTTPSErrors: isLocalClassic(),
    viewport: { width: 1600, height: 1000 },
    storageState: AUTH_STATE_PATH,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    actionTimeout: 20_000,
    navigationTimeout: 60_000,
  },
  projects: [
    // Setup project — omitted entirely when SKIP_AUTH=1 (the saved state is trusted as-is).
    ...(process.env.SKIP_AUTH
      ? []
      : [
          {
            name: 'auth',
            testDir: './src/auth',
            testMatch: /auth\.setup\.ts/,
            // AUTH_HEADED_TIMEOUT_MS (see auth.setup.ts) may ask a person to sign in for longer than 5 min.
            timeout: Math.max(5 * 60_000, (Number(process.env.AUTH_HEADED_TIMEOUT_MS) || 0) + 2 * 60_000),
            retries: 0,
            // An explicit empty state — `undefined` would inherit the file path above, and on a fresh
            // clone (no .auth/state.json yet) browser.newContext() then fails with ENOENT.
            use: { storageState: { cookies: [], origins: [] } },
          },
        ]),
    {
      name: 'classic',
      dependencies: process.env.SKIP_AUTH ? [] : ['auth'],
      use: { ui: 'classic' as UiKind },
    },
    {
      name: 'new-ui',
      dependencies: process.env.SKIP_AUTH ? [] : ['auth'],
      use: { ui: 'new-ui' as UiKind },
    },
  ],
});
