/**
 * Post the status of a whole feature run as ONE comment on the FEATURE work item.
 *
 *   npx tsx src/post-feature-status.ts -- --feature 3618008 [--include-closed] [--dry-run]
 *
 * NOTHING is stored per feature (person's decision, 2026-11-18): the story list comes live from ADO
 * (src/feature-stories.ts) and each story's verdict from runs/<story>/verdict.json — story-wise data
 * only. Idempotent per table state: runs/feature-status-posted.json (one map for every feature) records
 * the posted table's hash; an unchanged table is not posted twice.
 */
import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';

import { ADO_ORG, ADO_PROJECT } from '../../form-lifecycle-check/src/tools/ado';
import { listTestingStories } from './feature-stories';

const ROOT = path.join(__dirname, '..');
const DRY_RUN = process.argv.includes('--dry-run');

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

interface Row {
  story: string;
  title: string;
  verdict: string;
  when: string;
  note: string;
}

const VERDICT_ICON: Record<string, string> = {
  VERIFIED: '✅',
  REVIEW: '⚠️',
  FAILED: '❌',
  NOT_VERIFIED: '❌',
  ENV_MISMATCH: '❌',
  'NEEDS-INPUT': '⚠️',
  DEFERRED: '⏸️',
  '(not run)': '⬜',
};

async function main(): Promise<void> {
  const feature = Number(arg('feature'));
  if (!Number.isInteger(feature) || feature <= 0) {
    console.error('usage: --feature <id> [--include-closed] [--dry-run]');
    process.exit(1);
  }

  // Story-wise data only: the list from ADO, the verdict from each story's own runs\<story>\verdict.json.
  const stories = await listTestingStories({ feature, includeClosed: process.argv.includes('--include-closed') });
  if (!stories.length) {
    console.error(`feature ${feature} has no testing stories`);
    process.exit(1);
  }
  const rows: Row[] = stories.map((s) => {
    const verdictPath = path.join(ROOT, 'runs', String(s.story), 'verdict.json');
    if (!fs.existsSync(verdictPath)) {
      return { story: String(s.story), title: s.title.replace(/^Unfinished:\s*/i, ''), verdict: '(not run)', when: '', note: '' };
    }
    let verdict = '(verdict.json unreadable)';
    let note = '';
    try {
      const v = JSON.parse(fs.readFileSync(verdictPath, 'utf8')) as { verdict?: string; blockers?: string[]; reviews?: { text: string }[] };
      verdict = v.verdict ?? verdict;
      note = (v.blockers?.[0] ?? v.reviews?.[0]?.text ?? '').replace(/\s+/g, ' ');
      if (note.length > 140) note = `${note.slice(0, 139)}…`;
    } catch {
      /* unreadable verdict — reported as such */
    }
    const when = fs.statSync(verdictPath).mtime.toISOString().slice(0, 16).replace('T', ' ');
    return { story: String(s.story), title: s.title.replace(/^Unfinished:\s*/i, ''), verdict, when, note };
  });

  const counts = new Map<string, number>();
  for (const r of rows) counts.set(r.verdict, (counts.get(r.verdict) ?? 0) + 1);
  const summary = [...counts.entries()].map(([v, n]) => `${n} ${v}`).join(' · ');
  const body =
    `<h3>Readiness status — feature ${feature}</h3>` +
    `<p>${esc(summary)} (${rows.length} testing stor${rows.length === 1 ? 'y' : 'ies'}; VERIFIED = ready to be whitelisted; local CRM, classic + SKY UX)</p>` +
    `<table><tr><th>Story</th><th>Component</th><th>Verdict</th><th>Last run</th><th>Note</th></tr>` +
    rows
      .map(
        (r) =>
          `<tr><td>${r.story}</td><td>${esc(r.title)}</td>` +
          `<td>${VERDICT_ICON[r.verdict] ?? ''} ${esc(r.verdict)}</td><td>${esc(r.when)}</td><td>${esc(r.note)}</td></tr>`,
      )
      .join('') +
    `</table>` +
    `<p><small><i>This comment was generated and posted by the allowlist-readiness verification agent.</i></small></p>`;

  const hash = crypto.createHash('sha256').update(body).digest('hex');
  const postedPath = path.join(ROOT, 'runs', 'feature-status-posted.json');
  type Gate = Record<string, { hash?: string; commentUrl?: string; postedAt?: string }>;
  let gate: Gate = {};
  if (fs.existsSync(postedPath)) {
    try {
      gate = JSON.parse(fs.readFileSync(postedPath, 'utf8')) as Gate;
    } catch {
      /* unreadable gate — repost */
    }
  }
  if (gate[feature]?.hash === hash) {
    console.log(`already posted: ${gate[feature].commentUrl ?? 'a status comment'} with this exact table — nothing to do`);
    return;
  }

  if (DRY_RUN) {
    console.log(body);
    console.error(`post-feature-status: dry run — nothing posted (feature ${feature}, ${rows.length} stories)`);
    return;
  }
  const pat = process.env.ADO_PAT;
  if (!pat) throw new Error('ADO_PAT environment variable is not set (needs Work Items: Read & Write).');
  const url = `https://dev.azure.com/${ADO_ORG}/${ADO_PROJECT}/_apis/wit/workItems/${feature}/comments?api-version=7.1-preview.4`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Basic ${Buffer.from(`:${pat}`).toString('base64')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: body }),
  });
  if (!res.ok) throw new Error(`comment post failed: ${res.status} ${res.statusText}`);
  const commentUrl = ((await res.json()) as { url: string }).url;
  gate[feature] = { hash, commentUrl, postedAt: new Date().toISOString() };
  fs.writeFileSync(postedPath, JSON.stringify(gate, null, 2));
  console.log(`posted: ${commentUrl}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
