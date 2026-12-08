/**
 * Phase 5 — render the spec-type-specific comment (src/templates.ts), upload the two
 * UI snips as ADO attachments, post the comment on the story, then DELETE the temp
 * run folder. Nothing is kept locally.
 *
 *   npx tsx src/post-comment.ts -- --run-folder <temp-path> --story 4042041 [--keep] [--dry-run]
 *
 * --dry-run prints the rendered comment instead of uploading / posting, and keeps the run folder.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { ADO_ORG, ADO_PROJECT } from '../../form-lifecycle-check/src/tools/ado';
import { resolveAdoPat } from './ado-auth';
import { renderBlockedComment, renderComment, type Manifest } from './templates';

const DRY_RUN = process.argv.includes('--dry-run');

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function authHeader(): string {
  const pat = resolveAdoPat(); // Work Items: Read & Write
  return `Basic ${Buffer.from(`:${pat}`).toString('base64')}`;
}

async function uploadAttachment(file: string): Promise<string> {
  if (DRY_RUN) return `(dry-run:${path.basename(file)})`;
  const url = `https://dev.azure.com/${ADO_ORG}/${ADO_PROJECT}/_apis/wit/attachments?fileName=${encodeURIComponent(path.basename(file))}&api-version=7.1`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: authHeader(), 'Content-Type': 'application/octet-stream' },
    body: fs.readFileSync(file),
  });
  if (!res.ok) throw new Error(`attachment upload failed: ${res.status} ${res.statusText}`);
  return ((await res.json()) as { url: string }).url;
}

async function postComment(story: number, text: string): Promise<string> {
  if (DRY_RUN) {
    console.log(`--- DRY RUN: comment for story ${story} (not posted) ---\n${text}\n--- end ---`);
    return '(dry run — not posted)';
  }
  const url = `https://dev.azure.com/${ADO_ORG}/${ADO_PROJECT}/_apis/wit/workItems/${story}/comments?api-version=7.1-preview.4`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: authHeader(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) throw new Error(`comment post failed: ${res.status} ${res.statusText}`);
  return ((await res.json()) as { url: string }).url;
}

async function main(): Promise<void> {
  const runFolder = arg('run-folder');
  const story = Number(arg('story'));
  if (!runFolder || !story) throw new Error('--run-folder and --story are required');

  const manifest = JSON.parse(
    fs.readFileSync(path.join(runFolder, 'manifest.json'), 'utf8'),
  ) as Manifest;
  const planPath = path.join(runFolder, 'nav-plan.json');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const plan: any = fs.existsSync(planPath) ? JSON.parse(fs.readFileSync(planPath, 'utf8')) : null;

  // Collect everything that prevents a full report; a non-empty list posts a
  // BLOCKED comment on the story instead of silently failing. Only ROOT causes are
  // listed — e.g. a data failure stops the run before capture, so "snip missing" /
  // "no testResults" are consequences and are summarised, not listed as blockers.
  const blockers: string[] = [];
  const notRun: string[] = [];
  let failureScreenshot: string | null = null;
  let headline = '';

  const dataBlocked = !!plan?.data?.status && plan.data.status !== 'ok';
  if (dataBlocked) {
    const detail = plan.data.error?.message ?? plan.data.error ?? '';
    headline = `Test data is not available (${plan.data.status})`;
    // The error itself is rendered once, under the status explanation.
    blockers.push(`test data: ${plan.data.status}${detail ? '' : ' (no error detail recorded)'}`);
    notRun.push('UI capture (classic + SKY UX)', 'spec-type checklist');
  } else {
    const failedSides: string[] = [];
    const targetIndex = plan?.steps?.[0]?.kind === 'page' || plan?.steps?.[0]?.kind === 'functionalArea'
      ? plan?.steps?.length
      : (plan?.steps?.length ?? 0) + 1;
    for (const ui of ['classic', 'sky'] as const) {
      const r = plan?.navResult?.[ui];
      const label = ui === 'sky' ? 'SKY UX' : 'classic';
      if (plan?.steps?.length && !r) {
        failedSides.push(label);
        blockers.push(`${label} capture did not complete (no navigation result recorded — the browser or service stopped mid-run)`);
        continue;
      }
      // Only the TARGET is missing in this UI and the snip shows the page around it: that is a parity
      // finding (component not rendered), not a capture failure — post the evidence with the finding.
      const snipFile = r?.error?.screenshot ?? `${ui}-ui.png`;
      if (r && r.status !== 'ok' && r.error?.code === 'element-not-found' && r.failedStep?.index === targetIndex
        && fs.existsSync(path.join(runFolder, snipFile))) {
        const caption = r.failedStep?.caption ?? manifest.name;
        manifest.findings = [
          ...(manifest.findings ?? []),
          {
            severity: 'major',
            area: `"${caption}" ${r.failedStep?.kind ?? 'component'}`,
            classic: ui === 'classic' ? 'Not rendered — not found on the page' : 'Rendered',
            skyux: ui === 'sky' ? 'Not rendered — not found on the page (see the SKY UX snip)' : 'Rendered',
          },
        ];
        continue;
      }
      if (r && r.status !== 'ok') {
        failedSides.push(label);
        const step = r.failedStep
          ? ` at step ${r.failedStep.index} (${r.failedStep.kind} "${r.failedStep.caption ?? ''}")`
          : '';
        blockers.push(`${label} navigation failed${step}: ${r.error?.code ?? 'unknown'}${r.error?.message ? ` — ${r.error.message}` : ''}`);
        if (r.error?.screenshot && fs.existsSync(path.join(runFolder, r.error.screenshot))) {
          failureScreenshot ??= path.join(runFolder, r.error.screenshot);
        }
      }
    }
    if (failedSides.length) headline = `Could not reach the component in ${failedSides.join(' and ')}`;
    for (const f of ['classic-ui.png', 'sky-ui.png']) {
      if (!fs.existsSync(path.join(runFolder, f))) blockers.push(`evidence incomplete: ${f} missing (capture not run?)`);
    }
    if (manifest.specType === 'form' && !manifest.toc?.length) {
      blockers.push('form spec without a table of contents in manifest.json');
    }
    if (!manifest.testResults?.checks?.length) {
      const skipped = manifest.skippedPhases?.find((s) => s.phase === 4);
      if (failedSides.length) notRun.push('spec-type checklist (depends on navigation)');
      // A deliberately skipped checklist does not block the evidence comment — resultsBlock notes it.
      else if (!skipped) blockers.push('no testResults — spec-type checklist (-Test) not run or results not copied');
    }
    headline ||= blockers[0] ?? '';
  }

  if (blockers.length) {
    const screenshotUrl = failureScreenshot ? await uploadAttachment(failureScreenshot) : null;
    const text = renderBlockedComment(manifest, {
      headline,
      blockers,
      notRun,
      data: dataBlocked ? { status: plan.data.status, error: plan.data.error?.message ?? plan.data.error ?? null } : null,
      preconditions: plan?.preconditions,
      screenshotUrl,
      manualSteps: plan?.manualSteps,
    });
    console.log(`posted BLOCKED report: ${await postComment(story, text)}`);
    // Keep the run folder and skip the plan cache — the plan is not proven.
    console.log(`blockers (${blockers.length}):\n - ${blockers.join('\n - ')}`);
    console.log('run folder kept — fix the blockers and re-run -Post for the full report');
    return;
  }

  const classicUrl = await uploadAttachment(path.join(runFolder, 'classic-ui.png'));
  const skyuxUrl = await uploadAttachment(path.join(runFolder, 'sky-ui.png'));
  console.log(`posted: ${await postComment(story, renderComment(manifest, classicUrl, skyuxUrl))}`);
  if (DRY_RUN) return; // no cache write, no cleanup

  // Keep the proven nav-plan in the gitignored repo cache before wiping the run.
  if (plan) {
    const key = (manifest.guid ?? String(manifest.story)).toLowerCase();
    const plansDir = path.join(__dirname, '..', 'plans');
    fs.mkdirSync(plansDir, { recursive: true });
    // Cache only the navigation itself — run-specific results go stale.
    const { navResult, testResults, environment, ...cached } = plan;
    fs.writeFileSync(path.join(plansDir, `${key}.json`), JSON.stringify(cached, null, 2));
    console.log(`nav-plan cached: plans/${key}.json`);
  }

  // Evidence lives in ADO now — remove every local trace unless asked to keep it.
  if (!process.argv.includes('--keep')) {
    fs.rmSync(runFolder, { recursive: true, force: true });
    console.log('temp run folder deleted');
  }
}

main().catch((err) => {
  // Node's fetch hides the network reason in err.cause ("fetch failed" alone is useless).
  const cause = err?.cause ? ` (cause: ${err.cause.code ?? ''} ${err.cause.message ?? err.cause})` : '';
  console.error((err instanceof Error ? err.message : err) + cause);
  process.exit(1);
});
