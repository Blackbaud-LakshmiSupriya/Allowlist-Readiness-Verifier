/**
 * readiness-verdict — post the verified ADO comment for one story.
 *
 *   tsx src/post.ts --story <id> [--verdict <verdict.json>] [--results <results.json>] [--screens <dir>] [--dry-run] [--force-preview]
 *   tsx src/post.ts --story <id> --data-blocked [--dry-run]
 *
 * --verdict defaults to runs/<id>/verdict.json (what verify.ts writes) and --results to that verdict's
 * resultsFile, so Verify-Readiness.ps1 / CONTRACT.md can call `post.ts --story <id> [--dry-run]`.
 *
 * ONE comment format for every runner: the comment is rendered by the readiness-evidence-poster template
 * (readiness-evidence-poster/src/templates.ts — "<kind> evidence — <story>": summary, classic vs SKY UX
 * snips, how to get there, test results, parity findings). This file only builds that template's Manifest
 * from verdict.json + results.json + resolve.json, uploads the two screenshots, and posts.
 *   --dry-run        print the HTML; no network at all (no upload, no post, no idempotency GET)
 *   --force-preview  (dry-run only) render even when the verdict is not postable, behind a PREVIEW banner
 * Refuses with exit 1 and no network when the verdict belongs to another story, is not postable
 * (VERIFIED posts as evidence; FAILED / NOT_VERIFIED post with a blockers banner; REVIEW posts with a
 * review banner — person's go of 2026-11-18/19; only ENV_MISMATCH never posts), lacks manual screenshot review, or an
 * input the comment depends on (screenshots, run token, results hash) is missing or inconsistent.
 * --data-blocked posts a separate, explicitly not-tested status from a recorded data-forge check. It
 * does not create a verdict or relax the screenshot-review gate for evidence comments.
 * Every final run posts (2026-12-08, person's instruction): existing comments on the story are never read,
 * compared against or deleted — this file only checks and ADDS a comment. runs\<id>\posted.json records
 * the latest post (run identity, attachments); it never gates (2026-11-16: the footer-token comment
 * search stays removed — the comment carries no footer).
 */
import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';

import { renderComment, renderSnips, type Manifest } from '../../readiness-evidence-poster/src/templates';
import type { CheckResult } from '../../form-lifecycle-check/src/checklist';
import type { UiKind } from '../../form-lifecycle-check/src/config/types';
import { compareUis } from '../../form-lifecycle-check/src/report/compare';
import type { StoryResults } from '../../form-lifecycle-check/src/report/results-reporter';
import { ADO_ORG, ADO_PROJECT } from '../../form-lifecycle-check/src/tools/ado';
import { renderDataBlockedComment, type DataBlockedReport } from './blocked-comment';

const ROOT = path.join(__dirname, '..');
const DRY_RUN = process.argv.includes('--dry-run');
const FORCE_PREVIEW = process.argv.includes('--force-preview');
const UI_ORDER: UiKind[] = ['classic', 'new-ui'];
const UI_LABEL: Record<UiKind, string> = { classic: 'Classic', 'new-ui': 'SKY UX' };
const DETAIL_MAX = 160;

// ── contract shapes (CONTRACT.md) ───────────────────────────────────────────

type VerdictValue = 'VERIFIED' | 'REVIEW' | 'FAILED' | 'NOT_VERIFIED' | 'ENV_MISMATCH';

interface Verdict {
  storyId: number;
  kind?: string;
  verdict: VerdictValue;
  resultsFile?: string;
  resultsSha256?: string;
  blockers?: string[];
  warnings?: string[];
  reviews?: { aspect: string; text: string }[];
  diffs?: { aspect: string; status: string; detail: string; blocking?: boolean }[];
  screenshots?: Partial<Record<UiKind, string | null>>;
  environment?: { classicBaseUrl?: string; local?: boolean; skyDevMode?: boolean };
}

interface ResultsEnvironment {
  classicBaseUrl?: string;
  classicDatabase?: string;
  newUiBaseUrl?: string;
  envId?: string;
  skyDevMode?: boolean;
  runToken?: string;
  generatedAt?: string;
}

interface ResultsFile {
  generatedAt?: string;
  startedAt?: string;
  environment?: ResultsEnvironment;
  stories?: StoryResults[];
}

/** runs/<id>/resolve.json — captions, ids, record and URLs the comment is written from. */
interface ResolveInfo {
  storyId?: number;
  title?: string;
  kind?: string;
  kindReason?: string;
  guid?: string | null;
  dataFormId?: string | null;
  recordOperationId?: string | null;
  page?: { id?: string; caption?: string } | null;
  tab?: { id?: string; caption?: string | null } | null;
  section?: { id?: string; caption?: string | null; kind?: string | null } | null;
  action?: { id?: string; caption?: string | null; execution?: string; targetId?: string | null } | null;
  form?: { id?: string; formHeader?: string | null } | null;
  record?: { id: string; label: string } | null;
  urls?: { classic?: string; sky?: string };
  /** Written by the data-forge step (when it ran): generic steps describing the test data it created. */
  dataSetup?: string[];
}

// ── CLI plumbing ────────────────────────────────────────────────────────────

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function refuse(message: string): never {
  console.error(`post: ${message}`);
  process.exit(1);
}

function readJson<T>(file: string, what: string): T {
  if (!fs.existsSync(file)) refuse(`${what} not found: ${file}`);
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
  } catch (err) {
    return refuse(`${what} is not valid JSON (${file}): ${(err as Error).message}`);
  }
}

function oneLine(s: string): string {
  return s.replace(/\s+/g, ' ').trim();
}

/**
 * The comment is for people: strip ANSI colour codes (Playwright's expect() messages carry them) and
 * fold raw assertion dumps ("expect(locator).toBeVisible() failed Locator: …") into plain words.
 * results.json / verdict.json keep the full technical text.
 */
function humanize(s: string): string {
  let t = s.replace(/\u001b\[[0-9;]*m/g, '');
  t = t.replace(/expect\(\s*locator\s*\)\.(\w+)\(\)\s*failed\s*Locator:\s*.*$/is, (_m, assertion: string) =>
    assertion === 'toBeVisible' ? 'was NOT found on the page (expected visible)' : `did not satisfy ${assertion}`,
  );
  return t;
}

function trim(s: string, max = DETAIL_MAX): string {
  const t = oneLine(humanize(s));
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}

function short(id: string | undefined | null): string {
  return id ? `${id.slice(0, 8)}…` : '—';
}

// ── the manifest for the shared template ────────────────────────────────────

type SpecType = Manifest['specType'];
type Check = NonNullable<Manifest['testResults']>['checks'][number];

/** readiness-verdict kinds → the template's spec types (add / edit / delete are the form lifecycle). */
function specTypeOf(kind: string): SpecType {
  if (kind === 'tab' || kind === 'section' || kind === 'action') return kind;
  return 'form';
}

/** Every non-INFO row of every results entry for the story, per UI, in recorded order. */
function checksOf(entries: StoryResults[]): Check[] {
  const out: Check[] = [];
  const toStatus = (r: CheckResult): Check['status'] | null =>
    r.status === 'PASS' || r.status === 'FAIL' || r.status === 'BLOCKED' || r.status === 'WARN' || r.status === 'N/A' ? r.status : null;
  for (const ui of UI_ORDER) {
    for (const entry of entries) {
      const prefix = entries.length > 1 ? `${entry.storyName} — ` : '';
      for (const r of entry.byUi[ui]?.payload.results ?? []) {
        const status = toStatus(r);
        if (!status) continue;
        out.push({ name: prefix + r.name, status, ui, detail: r.detail ? trim(r.detail) : undefined });
      }
    }
  }
  return out;
}

/** The lifecycle's checks as the form checklist table (item → classic / SKY UX result). */
function formChecklistOf(entries: StoryResults[]): NonNullable<Manifest['formChecklist']> {
  const order: string[] = [];
  const cells = new Map<string, Partial<Record<UiKind, string>>>();
  for (const entry of entries) {
    const prefix = entries.length > 1 ? `${entry.storyName} — ` : '';
    for (const ui of UI_ORDER) {
      for (const r of entry.byUi[ui]?.payload.results ?? []) {
        if (r.status === 'INFO') continue;
        const name = prefix + r.name;
        if (!cells.has(name)) {
          cells.set(name, {});
          order.push(name);
        }
        cells.get(name)![ui] = `${r.status}${r.detail ? ` — ${trim(r.detail, 100)}` : ''}`;
      }
    }
  }
  return order.map((item) => ({ item, classic: cells.get(item)!.classic ?? '—', skyux: cells.get(item)!['new-ui'] ?? '—' }));
}

/** Cross-UI DIFFs → the template's parity findings (classic / SKY UX columns split from the comparison detail). */
function findingsOf(verdict: Verdict, entries: StoryResults[]): NonNullable<Manifest['findings']> {
  const diffs = Array.isArray(verdict.diffs)
    ? verdict.diffs.filter((d) => d.status === 'DIFF').map((d) => ({ aspect: d.aspect, detail: d.detail, blocking: d.blocking !== false }))
    : entries
        .flatMap((e) => compareUis(e.byUi.classic?.payload, e.byUi['new-ui']?.payload))
        .filter((r) => r.status === 'DIFF')
        .map((r) => ({ aspect: r.aspect, detail: r.detail, blocking: true }));
  return diffs.map((d) => {
    const detail = oneLine(d.detail);
    const classicOnly = detail.match(/classic-only(?: \(extra\))?:\s*([^·]+)/i)?.[1]?.trim();
    const newOnly = detail.match(/new-UI-only(?: \(extra\))?:\s*([^·]+)/i)?.[1]?.trim();
    const split = classicOnly !== undefined || newOnly !== undefined;
    return {
      area: d.aspect,
      classic: split ? (classicOnly && classicOnly !== '—' ? `has: ${classicOnly}` : 'nothing extra') : trim(detail),
      skyux: split ? (newOnly && newOnly !== '—' ? `has: ${newOnly}` : 'nothing extra') : 'see classic column — the comparison detail covers both UIs',
      // A DIFF the verify policy allows is informational; one that blocks the verdict is major.
      severity: d.blocking ? ('major' as const) : ('info' as const),
    };
  });
}

/** Generic navigation (no ids, no specific record — anyone can follow it); the same steps work in classic and SKY UX. */
function navOf(resolved: ResolveInfo | undefined, kind: string): string[] {
  const page = resolved?.page?.caption ?? 'the page';
  const what = resolved?.section?.caption ?? resolved?.tab?.caption ?? page;
  const steps: string[] = [`Constituents > search for an individual constituent who has "${what}" data > open the record`, `Open the "${page}" page (View as / More information)`];
  if (resolved?.tab?.caption) steps.push(`Open the "${resolved.tab.caption}" tab`);
  const section = resolved?.section?.caption;
  const action = resolved?.action?.caption;
  if (action) {
    // Edits / record operations act on a row; Add and other section-level actions are plain clicks.
    const onRow = /ShowDataForm|ExecuteRecordOperation/i.test(resolved?.action?.execution ?? '');
    steps.push(section ? `In the "${section}" section, ${onRow ? 'select the row to act on and ' : ''}click "${action}"` : `Click "${action}"`);
    if (resolved?.form?.formHeader) {
      steps.push(`The "${resolved.form.formHeader}" form opens${kind === 'action' ? ' — click Cancel (this check is read-only; nothing is saved)' : ''}`);
    } else if (kind === 'action' && /ExecuteRecordOperation/i.test(resolved?.action?.execution ?? '')) {
      steps.push('A confirmation prompt appears — click No (this check is read-only; nothing is executed)');
    }
  } else if (section) {
    steps.push(`Find the "${section}" section (expand it if it is collapsed)`);
  }
  return steps;
}

function actionBehaviourOf(resolved: ResolveInfo | undefined): string | undefined {
  const exec = resolved?.action?.execution;
  if (!exec) return undefined;
  if (/ShowAddDataForm|ShowDataForm/i.test(exec)) return `Opens the "${resolved?.form?.formHeader ?? 'expected'}" form; it is cancelled without saving`;
  if (/ExecuteRecordOperation/i.test(exec)) return 'Asks for confirmation (or issues the record operation request, which the runner blocks so nothing is written)';
  if (/ShowPage/i.test(exec)) return 'Navigates to the target page';
  if (/ShowReport/i.test(exec)) return 'Opens the report';
  if (/ExecuteCLRAction|ExecuteBusinessProcess|StartBusinessProcess/i.test(exec)) return 'Runs its script / business process (request blocked by the runner so nothing is written)';
  return undefined;
}

// ── ADO REST (same calls as readiness-evidence-poster/src/post-comment.ts) ─

function authHeader(): string {
  const pat = process.env.ADO_PAT; // Work Items: Read & Write
  if (!pat) throw new Error('ADO_PAT environment variable is not set (needs Work Items: Read & Write).');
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

// ── main ────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  const story = Number(arg('story'));
  const screensDir = arg('screens');
  if (!Number.isInteger(story) || story <= 0) {
    refuse('usage: --story <id> [--verdict <verdict.json>] [--results <results.json>] [--screens <dir>] [--dry-run] [--force-preview]');
  }
  if (FORCE_PREVIEW && !DRY_RUN) refuse('--force-preview only works together with --dry-run');

  if (process.argv.includes('--data-blocked')) {
    if (arg('verdict') || arg('results') || screensDir || FORCE_PREVIEW) {
      refuse('--data-blocked cannot be combined with verdict, results, screens or force-preview options');
    }
    const runDir = path.join(ROOT, 'runs', String(story));
    const resolvePath = path.join(runDir, 'resolve.json');
    const resolved = readJson<ResolveInfo>(resolvePath, 'resolve.json');
    const report = readJson<DataBlockedReport>(path.join(runDir, 'data-blocked.json'), 'data-blocked.json');
    const comment = renderDataBlockedComment(story, resolved, report);
    if (Date.parse(report.checkedAt) < fs.statSync(resolvePath).mtimeMs - 1000) {
      refuse('data-blocked check predates resolve.json; repeat the data check before posting');
    }
    if (DRY_RUN) {
      fs.writeFileSync(path.join(runDir, 'data-blocked-comment.html'),
        `<!doctype html><meta charset="utf-8"><title>Story ${story} — blocked status preview</title>${comment}`);
      console.log(comment);
      console.error(`post: data-blocked preview written to ${path.join(runDir, 'data-blocked-comment.html')}`);
      return;
    }
    const commentUrl = await postComment(story, comment);
    fs.writeFileSync(path.join(runDir, 'data-blocked-posted.json'),
      JSON.stringify({ storyId: story, checkedAt: report.checkedAt, postedAt: new Date().toISOString(), commentUrl }, null, 2));
    console.log(`posted: ${commentUrl}`);
    return;
  }

  const verdictPath = arg('verdict') ?? path.join(ROOT, 'runs', String(story), 'verdict.json');
  const verdict = readJson<Verdict>(verdictPath, 'verdict.json');
  if (verdict.storyId !== story) refuse(`verdict.json is for story ${verdict.storyId}, not ${story}`);
  const manualReviewBlocker = (verdict.blockers ?? []).find((blocker) => blocker.startsWith('manual screenshot parity review '));
  if (!DRY_RUN && manualReviewBlocker) {
    refuse('manual screenshot review is missing or invalid; inspect both screenshots, record findings, and re-run src/verify.ts before posting');
  }
  const resultsPath = arg('results') ?? verdict.resultsFile;
  if (!resultsPath) refuse(`${verdictPath} has no resultsFile — pass --results <results.json>`);
  // Every final reviewed verdict posts (person's go, 2026-11-18/19): VERIFIED as evidence, FAILED /
  // NOT_VERIFIED with a blockers banner, REVIEW with a review banner ("a person must decide"). Only
  // ENV_MISMATCH never posts — its results come from the wrong environment and prove nothing.
  const postable = verdict.verdict === 'VERIFIED' || verdict.verdict === 'FAILED' || verdict.verdict === 'NOT_VERIFIED' || verdict.verdict === 'REVIEW';
  const preview = !postable;
  if (preview && !(DRY_RUN && FORCE_PREVIEW)) {
    refuse(`verdict is ${verdict.verdict ?? 'missing'} — ENV_MISMATCH results prove nothing about the story (add --dry-run --force-preview to render anyway)`);
  }
  // In a forced preview a missing input degrades the rendering instead of stopping it; otherwise it refuses.
  const problem = (message: string): void => {
    if (preview) console.error(`post: preview — ${message}`);
    else refuse(message);
  };

  const results = readJson<ResultsFile>(resultsPath, 'results.json');
  const entries = (results.stories ?? []).filter((s) => s.storyId === story);
  if (!entries.length) refuse(`results.json has no entry for story ${story}`);
  const missingUi = UI_ORDER.filter((ui) => !entries.some((e) => e.byUi[ui]));
  if (missingUi.length) problem(`results.json has no ${missingUi.map((ui) => UI_LABEL[ui]).join(' / ')} run for story ${story}`);

  const sha256 = crypto.createHash('sha256').update(fs.readFileSync(resultsPath)).digest('hex');
  if (verdict.resultsSha256 && verdict.resultsSha256.toLowerCase() !== sha256) {
    problem(`verdict.resultsSha256 ${short(verdict.resultsSha256)} does not match ${resultsPath} (${short(sha256)}) — the verdict was computed over a different results file`);
  }

  const resolvePath = path.join(path.dirname(path.resolve(verdictPath)), 'resolve.json');
  const resolved = fs.existsSync(resolvePath) ? readJson<ResolveInfo>(resolvePath, 'resolve.json') : undefined;

  const screenshots: Partial<Record<UiKind, string>> = {};
  // Lifecycle stories screenshot the open form; section / tab / action stories screenshot the component.
  const kind = verdict.kind ?? resolved?.kind ?? entries[0].componentType.toLowerCase();
  const shotName = kind === 'section' || kind === 'tab' || kind === 'action' ? kind : 'form-open';
  for (const ui of UI_ORDER) {
    const name = `${story}-${ui}-${shotName}.png`;
    const fromVerdict = verdict.screenshots?.[ui];
    const candidates = [
      ...(screensDir ? [path.join(screensDir, name)] : []),
      ...(fromVerdict ? [path.resolve(fromVerdict), path.resolve(path.dirname(verdictPath), fromVerdict)] : []),
    ];
    const found = candidates.find((f) => fs.existsSync(f));
    if (found) screenshots[ui] = found;
    else problem(`${UI_LABEL[ui]} ${shotName} screenshot not found (verdict.screenshots["${ui}"] or --screens <dir>/${name})`);
  }

  const offerShots: Partial<Record<UiKind, string>> = {};
  for (const ui of UI_ORDER) {
    const recorded = entries.flatMap((entry) => entry.byUi[ui]?.payload.results ?? []).find((check) => {
      const data = check.data as { what?: string } | undefined;
      return data?.what === 'action-offer';
    });
    if (!recorded) continue;
    const data = recorded.data as { file?: string };
    const name = `${story}-${ui}-action-offer.png`;
    const candidates = [
      ...(screensDir ? [path.join(screensDir, name)] : []),
      ...(data.file ? [path.resolve(data.file), path.resolve(path.dirname(resultsPath), data.file)] : []),
    ];
    const found = candidates.find((file) => fs.existsSync(file));
    if (found) offerShots[ui] = found;
    else problem(`${UI_LABEL[ui]} recorded action-offer screenshot not found`);
  }

  // Optional navigation evidence (tool gap #1, 2026-12-14): a ShowPage action also saves the page it landed
  // on as <story>-<ui>-action-target.png — shown in the comment when present, never required.
  const targetShots: Partial<Record<UiKind, string>> = {};
  for (const ui of UI_ORDER) {
    const name = `${story}-${ui}-action-target.png`;
    const candidates = [
      ...(screensDir ? [path.join(screensDir, name)] : []),
      ...(screenshots[ui] ? [path.join(path.dirname(screenshots[ui]!), name)] : []),
    ];
    const found = candidates.find((f) => fs.existsSync(f));
    if (found) targetShots[ui] = found;
  }

  const env = results.environment;
  const runToken = env?.runToken;
  if (!runToken) problem('results.json has no environment.runToken — the run identity recorded in posted.json cannot be built');

  // Manual snip-comparison findings (not covered by the automated checks): optional runs\<id>\findings.json,
  // an array of { area, classic, skyux, severity? } recorded by the person; rendered ahead of automated DIFFs.
  const manualFindingsPath = path.join(path.dirname(path.resolve(verdictPath)), 'findings.json');
  const manualFindings = (fs.existsSync(manualFindingsPath) ? readJson<NonNullable<Manifest['findings']>>(manualFindingsPath, 'findings.json') : []).filter(
    (f) => f && typeof f.area === 'string' && typeof f.classic === 'string' && typeof f.skyux === 'string',
  );

  // Accessibility: when Run-Accessibility.ps1 left a draft WCAG report next to the verdict, feed one
  // checklist row — splitting its findings by scope. Findings caused by shared SKY UX building blocks
  // (modal shell, lookup/autocomplete, data-grid row menu) are APPLICATION-level: they reproduce on
  // every converted story (confirmed 2026-11-18 by comparing two different form specs — identical
  // findings), so they travel as a human-friendly attachment instead of noise in this story's table.
  // Anything else is SPEC-level and lands directly in the table row. Drafts never change the verdict.
  const runDir = path.dirname(path.resolve(verdictPath));
  const a11yPath = path.join(runDir, 'a11y', 'report-draft.md');
  type A11yFinding = { sc: string; severity: string; element: string; observation: string; recommendation: string };
  const APP_LEVEL = [
    /autocomplete|combobox/i, // the shared lookup control (Escape, popup role, live region, unnamed wrapper)
    /dialog (name|description|on open)/i, // the modal shell (name concatenation, initial focus, description)
    /close modal|close paths?:|whole page after closing/i, // modal close/focus-return and aria-hidden cleanup
    /show all search results|nested:/i, // the lookup's nested "Select …" dialog
    /context menu|row menu|column header\(s\): "?CONTEXT"?/i, // the data grid's row-action menu and its actions column
  ];
  const a11yFindings: A11yFinding[] = [];
  if (fs.existsSync(a11yPath)) {
    for (const line of fs.readFileSync(a11yPath, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\|\s*([\d.]+)\s*\|\s*(Critical|Serious|Moderate|Minor)\s*\|([^|]*)\|([^|]*)\|([^|]*)\|/);
      if (m) a11yFindings.push({ sc: m[1], severity: m[2], element: m[3].trim(), observation: m[4].trim(), recommendation: m[5].trim() });
    }
  }
  const appLevel = a11yFindings.filter((f) => APP_LEVEL.some((p) => p.test(`${f.element} ${f.observation}`)));
  const specLevel = a11yFindings.filter((f) => !appLevel.includes(f));
  const escHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  let a11yDoc: string | null = null;
  if (appLevel.length) {
    const sevOrder = ['Critical', 'Serious', 'Moderate', 'Minor'];
    const docRows = [...appLevel]
      .sort((a, b) => sevOrder.indexOf(a.severity) - sevOrder.indexOf(b.severity))
      .map((f) => `<tr><td><b>${escHtml(f.severity)}</b></td><td>${escHtml(f.element)}</td><td>${escHtml(f.observation)}</td><td>${escHtml(f.recommendation)}</td><td>WCAG ${escHtml(f.sc)}</td></tr>`)
      .join('\n');
    a11yDoc = path.join(runDir, 'a11y', `accessibility-findings-application-level-${story}.html`);
    fs.writeFileSync(
      a11yDoc,
      `<!doctype html><meta charset="utf-8"><title>Story ${story} — application-level accessibility findings (draft)</title>
<h2>Accessibility findings that are application-level — not caused by this story</h2>
<p><b>Story ${story}.</b> From a draft WCAG 2.2 AA audit of the SKY UX page on ${new Date().toISOString().slice(0, 10)}; each item still needs human verification.</p>
<p>Everything below comes from shared SKY UX building blocks — the modal dialog shell, the lookup / autocomplete control and the data grid's row menu.
The same behaviour appears on <b>every converted story</b> that uses these building blocks (verified by running the same audit on two different forms: the findings were identical).
Fixing the shared component once fixes every page; nothing here needs a change to this story's spec.</p>
<table border="1" cellspacing="0" cellpadding="6">
<tr><th>Severity</th><th>Where</th><th>What a user experiences</th><th>Suggested fix</th><th>WCAG</th></tr>
${docRows}
</table>
<p><small>Generated by the allowlist-readiness verification agent from runs\\${story}\\a11y\\report-draft.md (WCAG Accessibility Agent draft).</small></p>`,
    );
  }
  const a11yChecks: Check[] = fs.existsSync(a11yPath)
    ? [
        {
          name: 'Accessibility — WCAG audit (draft)',
          status: 'WARN',
          ui: 'new-ui',
          detail: [
            appLevel.length ? `${appLevel.length} application-level finding(s) in shared SKY UX components — not this story's spec; see the attached "accessibility-findings-application-level-${story}.html"` : '',
            specLevel.length ? `spec-level: ${specLevel.map((f) => `${f.severity} (WCAG ${f.sc}) — ${f.observation}`).join(' ‖ ')}` : '',
            !a11yFindings.length ? 'no candidate findings' : '',
            `draft — needs human verification (runs\\${story}\\a11y\\report-draft.md)`,
          ]
            .filter(Boolean)
            .join(' · '),
        },
      ]
    : [];

  const head = entries[0];
  const record = resolved?.record ?? (head.byUi.classic?.record || head.byUi['new-ui']?.record ? { id: '', label: head.byUi.classic?.record ?? head.byUi['new-ui']?.record ?? '' } : null);
  // An ACTION that opens a form is presented as a FORM (its evidence is the form: fields, submits, custom
  // JS) — but only real lifecycle kinds get the deep mode, the lifecycle checklist and the TOC.
  const isLifecycle = specTypeOf(kind) === 'form';
  const specType: SpecType = kind === 'action' && resolved?.form?.id ? 'form' : specTypeOf(kind);
  const manifest: Manifest = {
    story,
    specType,
    name: (resolved?.title ?? head.storyName).replace(/^Unfinished:\s*/i, ''),
    guid: resolved?.guid ?? head.componentId,
    record,
    navClassic: navOf(resolved, kind),
    navSkyux: navOf(resolved, kind),
    component: {
      caption: resolved?.action?.caption ?? resolved?.section?.caption ?? resolved?.tab?.caption ?? undefined,
      page: resolved?.page?.caption ?? undefined,
      tab: kind === 'tab' ? undefined : (resolved?.tab?.caption ?? undefined),
      section: kind === 'section' || kind === 'tab' ? undefined : (resolved?.section?.caption ?? undefined),
    },
    actionBehaviour: actionBehaviourOf(resolved),
    testResults: { mode: isLifecycle ? 'deep' : 'safe', checks: [...checksOf(entries), ...a11yChecks] },
    ...(isLifecycle ? { formChecklist: formChecklistOf(entries), toc: [] } : {}),
    findings: [...manualFindings, ...findingsOf(verdict, entries)],
    ...(resolved?.dataSetup?.length ? { dataSetup: resolved.dataSetup } : {}),
  };
  // runs\<id>\data-note.html — present only when the test-data-forge flow could NOT create the data the
  // component's rule needs; the note carries the reason and the manual creation steps (forge Phase 5).
  const dataNotePath = path.join(path.dirname(path.resolve(verdictPath)), 'data-note.html');
  const dataNote = fs.existsSync(dataNotePath) ? fs.readFileSync(dataNotePath, 'utf8').trim() : '';
  const graphicalBlockers = (verdict.blockers ?? []).filter((blocker) =>
    manualFindings.some((finding) => finding.graphical && blocker.startsWith(`graphical parity difference — ${finding.area}:`)),
  );
  const otherBlockers = (verdict.blockers ?? []).filter((blocker) => !graphicalBlockers.includes(blocker));
  const hasOfferShots = !!(offerShots.classic || offerShots['new-ui']);
  const render = (images: Partial<Record<UiKind, string>>, a11yHref?: string, targets: Partial<Record<UiKind, string>> = {}, offers: Partial<Record<UiKind, string>> = {}): string =>
    (verdict.verdict === 'VERIFIED'
      ? ''
      : verdict.verdict === 'REVIEW'
        ? `<p style="background:#fff3cd;padding:8px"><b>⚠️ Verdict: REVIEW — not yet decided; a person must look before this story is ready to be allowlisted.</b> Review items, quoted from the verdict:</p>` +
        `<ul>${(verdict.reviews ?? []).map((r) => `<li>${escHtml(humanize(`${r.aspect} — ${(r as { detail?: string }).detail ?? r.text}`))}</li>`).join('')}</ul>`
        : `<p style="background:#f8d7da;padding:8px"><b>⛔ Verdict: ${verdict.verdict} — NOT ready to be allowlisted.</b>${otherBlockers.length ? ' Blockers:' : ''}</p>` +
        (otherBlockers.length ? `<ul>${otherBlockers.map((b) => `<li>${escHtml(humanize(b))}</li>`).join('')}</ul>` : '')) +
    // Optional runs\<id>\data-note.html written by the test-data-forge flow when the LOCAL data could NOT
    // be created: why it is not creatable and the manual steps a person would follow (forge Phase 5).
    (dataNote ? `<p style="background:#e7f1ff;padding:8px"><b>🧰 Test data — why it could not be created locally, and the manual steps</b> (from the test-data-forge run):</p>${dataNote}` : '') +
    (a11yHref
      ? `<p>♿ <b>Accessibility (draft):</b> ${appLevel.length} application-level finding(s) from shared SKY UX components — human-friendly summary: <a href="${a11yHref}">accessibility-findings-application-level-${story}.html</a>. They are not caused by this story's spec and reproduce on every converted page using the same components.</p>`
      : '') +
    renderComment(
      manifest,
      (hasOfferShots ? offers.classic : images.classic) ?? '',
      (hasOfferShots ? offers['new-ui'] : images['new-ui']) ?? '',
      !hasOfferShots,
    ) +
    (hasOfferShots ? `<h4>After click</h4>${renderSnips(images.classic ?? '', images['new-ui'] ?? '')}` : '') +
    // For a ShowPage action the behaviour IS the navigation: show the landed page per UI (tool gap #1).
    (targets.classic || targets['new-ui']
      ? `<h4>Where the action landed (navigation target)</h4><table><tr><th>Classic webshell</th><th>SKY UX</th></tr><tr>` +
        `<td>${targets.classic ? `<img src="${targets.classic}" alt="classic target" width="480" />` : '—'}</td>` +
        `<td>${targets['new-ui'] ? `<img src="${targets['new-ui']}" alt="skyux target" width="480" />` : '—'}</td></tr></table>`
      : '') +
    `<p><small><i>This comment was generated and posted by the allowlist-readiness verification agent.</i></small></p>`;

  if (DRY_RUN) {
    if (preview) console.log(`PREVIEW — verdict ${verdict.verdict}, would not be posted`);
    console.error(`post: dry run — comment for story ${story} (nothing uploaded, nothing posted)`);
    const placeholders = Object.fromEntries(UI_ORDER.filter((ui) => screenshots[ui]).map((ui) => [ui, `(dry-run:${path.basename(screenshots[ui]!)})`])) as Partial<
      Record<UiKind, string>
    >;
    const targetPlaceholders = Object.fromEntries(UI_ORDER.filter((ui) => targetShots[ui]).map((ui) => [ui, `(dry-run:${path.basename(targetShots[ui]!)})`])) as Partial<
      Record<UiKind, string>
    >;
    const offerPlaceholders = Object.fromEntries(UI_ORDER.filter((ui) => offerShots[ui]).map((ui) => [ui, `(dry-run:${path.basename(offerShots[ui]!)})`])) as Partial<Record<UiKind, string>>;
    console.log(render(placeholders, undefined, targetPlaceholders, offerPlaceholders));
    // Keep a viewable copy next to the verdict: the same HTML, with the screenshots linked from disk so a
    // browser shows exactly what the ADO comment will look like (the real post uploads them as attachments).
    const local = Object.fromEntries(UI_ORDER.filter((ui) => screenshots[ui]).map((ui) => [ui, `file:///${path.resolve(screenshots[ui]!).replace(/\\/g, '/')}`])) as Partial<
      Record<UiKind, string>
    >;
    const targetLocal = Object.fromEntries(UI_ORDER.filter((ui) => targetShots[ui]).map((ui) => [ui, `file:///${path.resolve(targetShots[ui]!).replace(/\\/g, '/')}`])) as Partial<
      Record<UiKind, string>
    >;
    const offerLocal = Object.fromEntries(UI_ORDER.filter((ui) => offerShots[ui]).map((ui) => [ui, `file:///${path.resolve(offerShots[ui]!).replace(/\\/g, '/')}`])) as Partial<Record<UiKind, string>>;
    const previewFile = path.join(path.dirname(path.resolve(verdictPath)), 'comment.html');
    const banner = preview ? `<p style="background:#fff3cd;padding:8px"><b>PREVIEW</b> — verdict ${verdict.verdict}; this would NOT be posted.</p>` : '';
    const a11yLocal = a11yDoc ? `file:///${path.resolve(a11yDoc).replace(/\\/g, '/')}` : undefined;
    fs.writeFileSync(previewFile, `<!doctype html><meta charset="utf-8"><title>Story ${story} — ADO comment preview</title>${banner}${render(local, a11yLocal, targetLocal, offerLocal)}`);
    console.error(`post: preview written to ${previewFile}`);
    return;
  }

  // Every run posts (2026-12-08): no gate on posted.json or on comments already on the story,
  // and nothing is ever deleted — posted.json below only records the latest post.
  const postedPath = path.join(path.dirname(path.resolve(verdictPath)), 'posted.json');
  const images: Partial<Record<UiKind, string>> = {};
  for (const ui of UI_ORDER) images[ui] = await uploadAttachment(screenshots[ui]!);
  const targetImages: Partial<Record<UiKind, string>> = {};
  for (const ui of UI_ORDER) if (targetShots[ui]) targetImages[ui] = await uploadAttachment(targetShots[ui]!);
  const offerImages: Partial<Record<UiKind, string>> = {};
  for (const ui of UI_ORDER) if (offerShots[ui]) offerImages[ui] = await uploadAttachment(offerShots[ui]!);
  const a11yUrl = a11yDoc ? await uploadAttachment(a11yDoc) : undefined;
  const commentUrl = await postComment(story, render(images, a11yUrl, targetImages, offerImages));
  const posted = {
    storyId: story,
    postedAt: new Date().toISOString(),
    commentUrl,
    attachments: images,
    ...(Object.keys(offerImages).length ? { actionOfferAttachments: offerImages } : {}),
    ...(a11yUrl ? { a11yAttachment: a11yUrl } : {}),
    runToken,
    resultsSha256: verdict.resultsSha256 ?? sha256,
  };
  fs.writeFileSync(postedPath, JSON.stringify(posted, null, 2));
  console.log(`posted: ${commentUrl}`);
}

main().catch((err) => {
  // Node's fetch hides the network reason in err.cause ("fetch failed" alone is useless).
  const cause = err?.cause ? ` (cause: ${err.cause.code ?? ''} ${err.cause.message ?? err.cause})` : '';
  console.error((err instanceof Error ? err.message : String(err)) + cause);
  process.exit(1);
});
