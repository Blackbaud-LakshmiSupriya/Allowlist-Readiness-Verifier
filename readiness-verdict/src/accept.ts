/**
 * Record a person's confirmation of the differences a verdict parked for review, then re-verify.
 *
 *   tsx src/accept.ts --story <id> [--by <name>] [--note <text>]
 *
 * Reads runs/<id>/verdict.json. Every "Field set" review item (same number of fields, different names) is
 * appended to verify-policy.json → allowFieldLabelChanges, with who accepted it, when and for which story,
 * so the acceptance is explicit, reviewable in git and applies to any later run that shows exactly the same
 * two lists of names. Nothing is accepted automatically: this runs only when someone asks for it
 * (Verify-Readiness.ps1 -Accept). Exit 0 when something was recorded, 3 when the verdict had nothing to review.
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

const ROOT = path.join(__dirname, '..');

interface ReviewItem {
  aspect: string;
  detail: string;
  classic: string[];
  newUi: string[];
  text: string;
}
interface VerdictJson {
  storyId: number;
  verdict: string;
  reviews?: ReviewItem[];
}
interface PolicyFile {
  allowFieldLabelChanges?: { classic: string[]; newUi: string[]; note?: string }[];
  acceptedHiddenActions?: { story: number; note?: string }[];
  [k: string]: unknown;
}

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function main(): number {
  const story = Number(arg('story'));
  if (!Number.isFinite(story) || story <= 0) {
    console.error('usage: accept.ts --story <id> [--by <name>] [--note <text>]');
    return 2;
  }
  const verdictFile = path.join(ROOT, 'runs', String(story), 'verdict.json');
  if (!fs.existsSync(verdictFile)) {
    console.error(`accept: ${verdictFile} not found — run the story first`);
    return 2;
  }
  const verdict = JSON.parse(fs.readFileSync(verdictFile, 'utf8')) as VerdictJson;
  if (verdict.storyId !== story) {
    console.error(`accept: ${verdictFile} is for story ${verdict.storyId}, not ${story}`);
    return 2;
  }
  if (verdict.verdict !== 'REVIEW') {
    console.error(`accept: the verdict of story ${story} is ${verdict.verdict}, not REVIEW — an acceptance can only confirm a verdict that is waiting for one`);
    return 2;
  }
  const reviews = (verdict.reviews ?? []).filter((r) => /(^|\]\s)field set$/i.test(r.aspect));
  const hidden = (verdict.reviews ?? []).filter((r) => /^action visibility$/i.test(r.aspect));
  if (!reviews.length && !hidden.length) {
    console.log(`accept: verdict ${verdict.verdict} for story ${story} has nothing waiting for review — nothing recorded`);
    return 3;
  }

  const policyFile = path.join(ROOT, 'verify-policy.json');
  const policy = JSON.parse(fs.readFileSync(policyFile, 'utf8')) as PolicyFile;
  const list = policy.allowFieldLabelChanges ?? [];
  const by = arg('by') ?? os.userInfo().username;
  const date = new Date().toISOString().slice(0, 10);
  const note = arg('note');
  if (hidden.length) {
    // An action hidden in both UIs for every local record: the person confirms that no local record can
    // satisfy its Visible= condition. Recorded per story, so the next run of that story verifies.
    const accepted = policy.acceptedHiddenActions ?? [];
    if (accepted.some((a) => a.story === story)) console.log(`accept: already recorded — story ${story} action hidden in both UIs`);
    else {
      accepted.push({ story, note: `${note ? `${note} — ` : ''}hidden in both UIs for every local record; accepted by ${by} on ${date}` });
      console.log(`accept: recorded — story ${story}: the action is hidden in both UIs and cannot be exercised on the local CRM`);
    }
    policy.acceptedHiddenActions = accepted;
    if (!reviews.length) {
      fs.writeFileSync(policyFile, `${JSON.stringify(policy, null, 2)}\n`);
      console.log(`accept: written to ${policyFile} — re-verify to get the new verdict`);
      return 0;
    }
  }
  const norm = (xs: string[]): string => xs.map((x) => x.trim().toLowerCase()).sort().join('|');
  let added = 0;
  for (const r of reviews) {
    const dup = list.some((e) => norm(e.classic) === norm(r.classic) && norm(e.newUi) === norm(r.newUi));
    if (dup) {
      console.log(`accept: already recorded — classic ${r.classic.join(', ') || '—'} ⇄ SKY UX ${r.newUi.join(', ') || '—'}`);
      continue;
    }
    list.push({
      classic: r.classic,
      newUi: r.newUi,
      note: `${note ? `${note} — ` : ''}same inputs under different names; accepted by ${by} on ${date} while verifying story ${story}`,
    });
    added++;
    console.log(`accept: recorded — classic ${r.classic.join(', ') || '—'} ⇄ SKY UX ${r.newUi.join(', ') || '—'}`);
  }
  policy.allowFieldLabelChanges = list;
  fs.writeFileSync(policyFile, `${JSON.stringify(policy, null, 2)}\n`);
  console.log(`accept: ${added} new acceptance(s) written to ${policyFile} — re-verify to get the new verdict`);
  return 0;
}

process.exitCode = main();
