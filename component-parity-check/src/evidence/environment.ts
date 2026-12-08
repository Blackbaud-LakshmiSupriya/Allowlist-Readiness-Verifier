import * as fs from 'node:fs';
import * as path from 'node:path';

import type { Checklist } from '../checklist';
import type { UiDriver } from '../drivers/driver';
import { env, isLocalClassic } from '../env';
import { outPath } from '../out-dir';

/** Per-process token so a results.json (and the ADO comment built from it) can be tied to one run. */
const RUN_TOKEN = { ts: Date.now().toString(36).slice(-6) };

/**
 * An unexpected error that happened while the UI itself was unusable (ng serve's "Compiled with problems"
 * overlay, the webshell splash) is an environment failure: return it prefixed "ENVIRONMENT:" so the verifier
 * says ENV (re-run) instead of FAILED. Otherwise the error is returned as it was.
 */
/**
 * Open a nested tab. When the parent tab renders no nested strip at all, the platform is showing the content of
 * the single sub-tab that is visible for this database directly under the parent (the others are hidden by their
 * sections' rules, e.g. the Enterprise product): nothing to click, so the caller goes on and the section / action
 * checks decide whether THIS sub-tab's content is what shows. Returns false in that case. A sub-tab that is in the
 * strip but will not open stays an ordinary failure.
 */
export async function openSubTab(driver: UiDriver, parentCaption: string, caption: string): Promise<boolean> {
  try {
    await driver.activateSubTab(caption);
    return true;
  } catch (err) {
    const strip = await driver.subTabCaptions().catch(() => [] as string[]);
    if (!strip.length) return false;
    throw err;
  }
}

export async function environmentOr(driver: UiDriver, err: unknown): Promise<unknown> {
  const problem = await driver.environmentProblem().catch(() => null);
  if (!problem) return err;
  const original = err instanceof Error ? err.message : String(err);
  return new Error(`ENVIRONMENT: ${problem} (the run then failed with: ${original.split('\n')[0].slice(0, 160)})`);
}

/**
 * Where this run actually executed — recorded once per test so a verifier never has to infer it from
 * URLs in check names. The SKY dev-mode switch lives in localStorage; its presence proves the local
 * bundle is in use.
 */
/**
 * Evidence that the run was really there: saved as results-<suffix>/screens/<storyId>-<ui>-<what>.png so the
 * readiness-verdict finds it by name (what = section | tab | action). Never throws — a missing picture is a
 * verifier blocker, not a test crash.
 */
export function saveEvidenceScreenshot(storyId: number | undefined, ui: string, what: string, png: Buffer | undefined): string | null {
  if (!storyId || !png) return null;
  const dir = path.join(outPath('results'), 'screens');
  const file = path.join(dir, `${storyId}-${ui}-${what}.png`);
  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file, png);
    return path.resolve(file);
  } catch {
    return null;
  }
}

export async function recordEnvironment(cl: Checklist, driver: UiDriver): Promise<void> {
  const skyDevMode =
    driver.kind === 'new-ui'
      ? await driver.page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('skyux-rm-dev-local:'))).catch(() => false)
      : undefined;
  const localClassic = isLocalClassic();
  const devText = skyDevMode === undefined ? '' : skyDevMode ? ' · SKY dev mode ON (local bundle)' : ' · SKY dev mode OFF (deployed bundle)';
  cl.info(
    'Environment',
    `classic ${env.classicBaseUrl} (${env.classicDatabaseName})${localClassic ? ' [local]' : ''} · new UI ${env.newUiBaseUrl} envid=${env.envId}${devText} · page ${driver.page.url().split('?')[0]} · run ${RUN_TOKEN.ts}`,
    {
      ui: driver.kind,
      classicBaseUrl: env.classicBaseUrl,
      classicDatabase: env.classicDatabaseName,
      localClassic,
      newUiBaseUrl: env.newUiBaseUrl,
      envId: env.envId,
      svcId: env.svcId,
      skyDevMode,
      pageUrl: driver.page.url(),
      runToken: RUN_TOKEN.ts,
    },
  );
}
