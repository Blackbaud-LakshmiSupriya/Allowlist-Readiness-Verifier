import fs from 'node:fs';

import type { Locator, Page } from '@playwright/test';

import { AUTH_STATE_PATH } from '../env';

/** Blackbaud ID / STS / Entra sign-in hosts seen during CRM SSO round-trips. */
export function isSignInUrl(url: string): boolean {
  return /app\.blackbaud\.com\/signin|signin\.blackbaud\.com|sts\.sky\.blackbaud\.com|login\.microsoftonline\.com|id\.blackbaud\.com/i.test(
    url,
  );
}

/**
 * After navigating to a CRM page, wait until EITHER the page proves it is rendered (`ready` visible)
 * OR the browser is redirected to Blackbaud ID. In the latter case click the remembered-account
 * button ("<user>@blackbaud.me"), which completes SSO without credentials, wait to land back on a URL
 * matching `backTo`, and persist the refreshed cookies so later tests skip the round-trip.
 *
 * @returns true when a sign-in round-trip happened (callers may need to re-navigate: the classic
 *          webshell drops the hash route during the WS-Federation redirect).
 */
export async function completeRememberedSignIn(
  page: Page,
  backTo: RegExp,
  ready: Locator,
  { settleMs = 12_000, timeoutMs = 60_000 }: { settleMs?: number; timeoutMs?: number } = {},
): Promise<boolean> {
  const deadline = Date.now() + settleMs;
  while (Date.now() < deadline) {
    if (isSignInUrl(page.url())) break;
    if (await ready.isVisible().catch(() => false)) return false;
    await page.waitForTimeout(250);
  }
  if (!isSignInUrl(page.url())) return false;

  const remembered = page.getByRole('button', { name: /@blackbaud\.me$|@blackbaud\.com$/i }).first();
  try {
    await remembered.waitFor({ state: 'visible', timeout: 15_000 });
  } catch {
    return false; // no remembered account → manual sign-in required (auth setup handles it)
  }
  await remembered.click();
  await page.waitForURL((u) => backTo.test(u.toString()) && !isSignInUrl(u.toString()), { timeout: timeoutMs });
  // Persist the refreshed session for the remaining tests (best effort, atomic: parallel workers may race).
  try {
    const tmp = `${AUTH_STATE_PATH}.${process.pid}.tmp`;
    await page.context().storageState({ path: tmp });
    fs.renameSync(tmp, AUTH_STATE_PATH);
  } catch {
    /* ignore */
  }
  return true;
}
