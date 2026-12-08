import { defineConfig, devices } from '@playwright/test';

import { AUTH_STATE_PATH, isLocalClassic } from './src/env';
import { outPath } from './src/out-dir';
import type { UiKind } from './src/config/types';

/**
 * Two runtime projects run the same section parity spec; the `ui` option selects the driver.
 *   npx playwright test --project=classic
 *   npx playwright test --project=new-ui
 *   FEATURE=wealth-and-ratings-page-model-scores-and-ratings npx playwright test
 *   STORY=4017420 npx playwright test              (single section story)
 */
/** OUT_DIR=<abs dir> → one folder (results/, test-results/, playwright-report/ inside it); else OUT_SUFFIX=x → test-results-x/, playwright-report-x/, results-x/ (parallel runs). */

export default defineConfig<{ ui: UiKind }>({
  testDir: './tests',
  // Read-only, but both UIs share one signed-in profile and one local CRM — keep it serial and simple.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 5 * 60_000,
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
    channel: process.env.PW_CHANNEL ?? 'chrome',
    // Chrome/Edge 156+ relaunch de-elevated from an admin shell, which drops Playwright's pipe.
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
    ...(process.env.SKIP_AUTH
      ? []
      : [
          {
            name: 'auth',
            testDir: './src/auth',
            testMatch: /auth\.setup\.ts/,
            // Must outlast the headed sign-in wait (AUTH_HEADED_TIMEOUT_MS, set by readiness-verdict's Verify-Readiness.ps1).
            timeout: Math.max(5 * 60_000, (Number(process.env.AUTH_HEADED_TIMEOUT_MS) || 0) + 2 * 60_000),
            retries: 0,
            use: { storageState: { cookies: [], origins: [] } },
          },
        ]),
    { name: 'classic', dependencies: process.env.SKIP_AUTH ? [] : ['auth'], use: { ui: 'classic' as UiKind } },
    { name: 'new-ui', dependencies: process.env.SKIP_AUTH ? [] : ['auth'], use: { ui: 'new-ui' as UiKind } },
  ],
});
