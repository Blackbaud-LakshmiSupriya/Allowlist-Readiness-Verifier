import fs from 'node:fs';
import path from 'node:path';

import { test as setup, type Page } from '@playwright/test';

import { allFeatures, selectedFeatures } from '../config/registry';
import { isSignInUrl } from '../drivers/sign-in';
import { AUTH_STATE_PATH, classicHomeUrl, env, newUiRecordUrl } from '../env';

function safeSelectedFeatures() {
  try { return process.env.FEATURE ? selectedFeatures() : []; } catch { return []; }
}

/**
 * Auth setup project — runs before `classic` / `new-ui` (unless SKIP_AUTH=1).
 *
 * 1. Reuses .auth/state.json when it still yields signed-in sessions for BOTH UIs.
 * 2. If a UI redirects to Blackbaud ID, clicks the remembered account ("…@blackbaud.me") — completes
 *    silently when the browser profile remembers the account.
 * 3. Otherwise, in headed mode (`npm run auth`) it waits up to 4 minutes for you to sign in manually;
 *    in headless mode it fails with instructions.
 * 4. Saves the refreshed storageState for the test projects.
 */
setup('authenticate classic + new UI', async ({ browser }, testInfo) => {
  const headless = (testInfo.project.use as { headless?: boolean }).headless !== false;
  const hasState = fs.existsSync(AUTH_STATE_PATH);
  // Reuse the saved cookies, but never a saved SKY dev-mode pointer: it names the ng-serve URL of an earlier
  // run, and if that port now serves another SPA (or nothing) the hosted shell never renders and the sign-in
  // probe times out. Dev mode is switched on again below from the current CRM_SKY_DEV_URL.
  const savedState = hasState ? (JSON.parse(fs.readFileSync(AUTH_STATE_PATH, 'utf8')) as { cookies: unknown[]; origins: { origin: string; localStorage: { name: string; value: string }[] }[] }) : undefined;
  if (savedState) {
    for (const o of savedState.origins ?? []) o.localStorage = (o.localStorage ?? []).filter((e) => !e.name.startsWith('skyux-rm-dev-local:'));
  }
  const context = await browser.newContext(savedState ? { storageState: savedState as never } : {});
  const page = await context.newPage();

  const classicReady = async (p: Page): Promise<boolean> =>
    /webshellpage\.aspx/i.test(p.url()) &&
    // Functional-area bar ("Home", "Constituents", …) renders on every webshell page; the header link is in an iframe.
    ((await p.getByRole('button', { name: 'Home', exact: true }).count()) > 0 ||
      (await p.locator('.bbui-pages-tabpanel, .bbui-pages-section-container').count()) > 0);
  const newUiReady = async (p: Page): Promise<boolean> =>
    /app\.blackbaud\.com\/infinity/i.test(p.url()) && (await p.getByRole('heading', { level: 1 }).count()) > 0;

  await ensureSignedIn(page, 'classic UI', classicHomeUrl(), classicReady, headless);
  // The new UI gets its own tab: a classic landing page (e.g. Batch Entry) can hold an unload guard that
  // silently cancels a navigation away from it, which left the probe stuck on the classic page for 30 min.
  const skyPage = await context.newPage();
  // Use a real record page — the SPA has no stable landing route. Prefer the feature selected for
  // this run (FEATURE=…): its record exists in the target environment, unlike other features'.
  const probe = safeSelectedFeatures()[0] ?? allFeatures[0];
  const probeUrl = newUiRecordUrl(probe.page.id, probe.records.positive.id);
  // Sign in ON the dev-mode URL when there is one: for a local environment id the hosted (deployed) SPA never
  // renders — only the local bundle does — so a hosted probe would spin forever. Loading the dev-mode URL
  // also stores the `skyux-rm-dev-local:*` pointer for the current ng-serve URL.
  const devUrl = process.env.CRM_SKY_DEV_URL?.trim();
  const devProbeUrl = devUrl
    ? (() => {
        const u = new URL(devUrl);
        if (env.envId && !u.searchParams.has('envid')) u.searchParams.set('envid', env.envId);
        return u.toString();
      })()
    : undefined;
  await ensureSignedIn(skyPage, 'new UI', devProbeUrl ?? probeUrl, newUiReady, headless);

  // SKY "Dev Mode: local": opening the ng-serve host URL once stores `skyux-rm-dev-local:*` in
  // localStorage, which storageState persists — every test then loads the LOCAL bundle (local CRM)
  // instead of the deployed SPA (cloud BFF proxy).
  if (devProbeUrl) {
    await skyPage.goto(devProbeUrl, { waitUntil: 'domcontentloaded' });
    const on = await skyPage
      .waitForFunction(() => Object.keys(localStorage).some((k) => k.startsWith('skyux-rm-dev-local:')), undefined, { timeout: 30_000 })
      .then(() => true)
      .catch(() => false);
    console.log(on ? '[auth] new UI: SKY dev mode (local) on' : '[auth] new UI: SKY dev mode did NOT turn on — is ng serve running and CRM_SKY_DEV_URL current?');
    await skyPage.goto(probeUrl, { waitUntil: 'domcontentloaded' });
    // In dev mode the local bundle talks to the backend named in the SPA's skyuxconfig.serve.json
    // (serviceClients.inf-uxbff, e.g. https://localhost:5237). If that service is down every page shows
    // "The specified page could not be loaded." — fail here, with the reason, instead of running every
    // lifecycle into the same wall.
    if (on) {
      // A local dev bundle can take well over a minute on its first page (ng serve recompiles, cold BFF).
      const h1 = skyPage.getByRole('heading', { level: 1 }).first();
      const seen = await h1
        .waitFor({ state: 'visible', timeout: 120_000 })
        .then(() => h1.innerText())
        .catch(() => '(no page heading within 120 s)');
      if (/could not be loaded|no page heading/i.test(seen)) {
        throw new Error(
          `[auth] new UI: dev mode is on but the record page did not render (saw: "${seen.trim().slice(0, 80)}"). ` +
            'The local bundle sends CRM calls to the BFF named in skyux-spa-infinity/skyuxconfig.serve.json (serviceClients.inf-uxbff, usually https://localhost:5237) — check that inf-uxbff-svc answers, then re-run.',
        );
      }
      console.log(`[auth] new UI: dev-mode page renders against the local backend ("${seen.trim().slice(0, 60)}")`);
    }
  }

  fs.mkdirSync(path.dirname(AUTH_STATE_PATH), { recursive: true });
  await context.storageState({ path: AUTH_STATE_PATH });
  await context.close();
  console.log(`[auth] storage state saved → ${AUTH_STATE_PATH}`);
});

async function ensureSignedIn(
  page: Page,
  label: string,
  url: string,
  ready: (p: Page) => Promise<boolean>,
  headless: boolean,
): Promise<void> {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  // AUTH_HEADED_TIMEOUT_MS lets an interactive sign-in wait longer than the 4-minute default (e.g. a batch run
  // started before the person is at the keyboard); headless runs keep the short deadline.
  const headedTimeoutMs = Number(process.env.AUTH_HEADED_TIMEOUT_MS) || 4 * 60_000;
  const deadline = Date.now() + (headless ? 90_000 : headedTimeoutMs);
  let clickedRemembered = false;
  let clickedAt = 0;
  let warnedManual = false;

  while (Date.now() < deadline) {
    if (!isSignInUrl(page.url()) && (await ready(page))) {
      console.log(`[auth] ${label}: signed in (${page.url().split('?')[0]})`);
      return;
    }
    if (isSignInUrl(page.url())) {
      const remembered = page.getByRole('button', { name: /@blackbaud\.me$|@blackbaud\.com$/i }).first();
      if (!clickedRemembered && (await remembered.isVisible().catch(() => false))) {
        console.log(`[auth] ${label}: clicking remembered account…`);
        await remembered.click();
        clickedRemembered = true;
        clickedAt = Date.now();
        await page.waitForTimeout(3_000);
        continue;
      }
      // Give the SSO hand-off ~20s before concluding that real credentials are being asked for.
      const settled = !clickedRemembered || Date.now() - clickedAt > 20_000;
      // Blackbaud ID shows a provider picker ("Sign in or sign up") when no account is remembered —
      // no textbox on that page, but it still needs a human.
      const needsCredentials =
        settled &&
        ((await page.locator('input[type="password"]').count()) > 0 ||
          (await page.getByRole('textbox').count()) > 0 ||
          (await page.getByText(/sign in or sign up/i).count()) > 0);
      if (needsCredentials) {
        if (headless) {
          throw new Error(
            `[auth] ${label}: sign-in requires credentials and the run is headless.\n` +
              `Run "npm run auth" once (headed) to sign in interactively; the session is then saved to ${AUTH_STATE_PATH}.`,
          );
        }
        if (!warnedManual) {
          console.log(`[auth] ${label}: please complete sign-in in the browser window (waiting up to ${Math.round(headedTimeoutMs / 60_000)} min)…`);
          warnedManual = true;
        }
      }
    }
    await page.waitForTimeout(1_000);
  }
  throw new Error(`[auth] ${label}: timed out waiting for a signed-in session (last URL: ${page.url()})`);
}
