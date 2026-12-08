import * as fs from 'node:fs';
import * as path from 'node:path';

import { expect } from '@playwright/test';

import type { Checklist } from '../checklist';
import { outPath } from '../out-dir';
import { NetworkRecorder, type RecordedCall } from './network';

/**
 * Generic network-evidence check shared by the specs.
 *
 * - `required` (new UI): a missing call is a FAIL.
 * - not required (classic): a missing call is N/A with `naReason`.
 * - Whenever a matching call IS observed in either UI, it must not have been blocked by the safety
 *   route and must have completed with HTTP 200 (the status is awaited before asserting).
 */
export async function networkEvidence(
  cl: Checklist,
  net: NetworkRecorder,
  name: string,
  predicate: (c: RecordedCall) => boolean,
  since: number,
  { required, naReason, timeoutMs }: { required: boolean; naReason: string; timeoutMs?: number },
): Promise<void> {
  const hit = await net.waitFor(predicate, { since, timeoutMs: timeoutMs ?? (required ? 15_000 : 3_000) });
  if (!hit) {
    if (required) cl.record(name, 'FAIL', 'call not observed');
    else cl.na(name, naReason);
    return;
  }
  await cl.check(name, async () => {
    if (hit.blocked) throw new Error('request was aborted by the safety route');
    await expect.poll(() => hit.status, { timeout: 10_000, message: 'response received' }).toBeDefined();
    expect(hit.status).toBe(200);
    return `${hit.params['action'] ?? ''} HTTP ${hit.status}`.trim();
  });
}

/** "action HTTP 200, action (BLOCKED)" — for SAFETY failure details. */
export function describeCalls(calls: RecordedCall[]): string {
  return calls.map((c) => `${c.params['action'] ?? c.url}${c.blocked ? ' (BLOCKED)' : ` HTTP ${c.status ?? '?'}`}`).join(', ');
}

const HTMLFORMS_FILE = /htmlforms\/([^?#]+)/i;
const REMOTE_MODULE = /remote-modules\/container-aliases/i;

interface CustomJsRecord {
  file?: string;
  files: string[];
  inlineBlocks: number;
}

/** Classic J1 evidence persisted for the new-UI run of the same story — inside Playwright's outputDir (git-ignored, wiped per run). */
function customJsScratch(storyId: number): string {
  return path.join(outPath('test-results'), `customjs-${storyId}.json`);
}

/**
 * J1 — custom JS of an OPENED form, from the network tab only (file-existence / load-success, never behaviour).
 * `since` scopes to the form-open moment so the page's own templates are not counted.
 * - classic: the form's HTML resource is scanned for <script> tags — that is "the script along with the form".
 *   The result is persisted so the new-UI run of the same story knows whether custom JS exists.
 * - new UI: when classic has custom JS, SKY UX must ALSO call the script (htmlforms resource or its form
 *   remote module) and get it successfully — a failed load, or no call at all, is a FAIL.
 */
export function customJsEvidence(cl: Checklist, net: NetworkRecorder, since: number): void {
  const calls = net.since(since);
  const nameOf = (c: RecordedCall) => c.url.match(HTMLFORMS_FILE)?.[1] ?? NetworkRecorder.summarize(c).action ?? c.url;
  if (cl.meta.ui === 'classic') {
    const html = calls.filter(NetworkRecorder.isHtmlForm()).pop();
    const js = html?.body ? NetworkRecorder.customJs(html.body) : { files: [], inlineBlocks: 0 };
    const file = html ? (html.url.match(HTMLFORMS_FILE)?.[1] ?? html.url) : undefined;
    const record: CustomJsRecord = { file, ...js };
    try {
      fs.mkdirSync(path.dirname(customJsScratch(cl.meta.storyId)), { recursive: true });
      fs.writeFileSync(customJsScratch(cl.meta.storyId), JSON.stringify(record));
    } catch {
      /* scratch is best-effort — the new-UI row falls back to WARN wording */
    }
    const exists = js.files.length > 0 || js.inlineBlocks > 0;
    cl.record(
      'J1 Custom JS (script with the form)',
      'PASS',
      exists
        ? `${file}: ${[...js.files, ...(js.inlineBlocks ? [`${js.inlineBlocks} inline block(s)`] : [])].join(', ')}`
        : html
          ? `none — ${file} has no <script> tags`
          : 'no form HTML fetched — metadata-only form',
    );
    return;
  }

  const name = 'J1 Custom JS (script with the form)';
  let record: CustomJsRecord | undefined;
  try {
    record = JSON.parse(fs.readFileSync(customJsScratch(cl.meta.storyId), 'utf8')) as CustomJsRecord;
  } catch {
    record = undefined;
  }
  const classicHasJs = record ? record.files.length > 0 || record.inlineBlocks > 0 : undefined;
  if (classicHasJs === false) {
    cl.record(name, 'PASS', 'classic has no custom script with this form — nothing to call');
    return;
  }
  const fetched = calls.filter((c) => NetworkRecorder.isHtmlForm()(c) || HTMLFORMS_FILE.test(c.url) || REMOTE_MODULE.test(c.url));
  const failed = fetched.filter((c) => c.blocked || c.status !== 200);
  if (fetched.length && !failed.length) {
    cl.record(name, 'PASS', `called successfully: ${[...new Set(fetched.map(nameOf))].join(', ')} (HTTP 200)`);
    return;
  }
  if (failed.length) {
    cl.record(name, 'FAIL', `script/module did not load: ${failed.map((c) => `${nameOf(c)} (${c.blocked ? 'BLOCKED' : `HTTP ${c.status ?? '?'}`})`).join(', ')}`);
    return;
  }
  if (classicHasJs) {
    const what = record!.files.length ? record!.files.join(', ') : `${record!.inlineBlocks} inline script block(s) in ${record!.file}`;
    cl.record(name, 'FAIL', `classic loads ${what} with this form — SKY UX never called a script or form module`);
  } else {
    cl.record(name, 'WARN', 'no script/module call observed and no classic J1 record for this run — check the classic J1 row');
  }
}
