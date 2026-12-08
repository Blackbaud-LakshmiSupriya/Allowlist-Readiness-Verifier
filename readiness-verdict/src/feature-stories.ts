/**
 * List the testing stories of an ADO feature (or every feature of an epic) for Verify-Feature.ps1.
 *
 *   tsx src/feature-stories.ts --feature <id> [--include-closed] [--out <file.tsv>]
 *   tsx src/feature-stories.ts --epic <id>    [--include-closed] [--out <file.tsv>]
 *
 * A "testing story" is one whose title names a component: Tab - …, Section - …, Action - …, Action Group - …,
 * Action Group Item - …, Summary Section - … (with or without the "Unfinished:" prefix). Backlog-creation, form
 * inventory, research and POC stories are listed under "other" and skipped. Removed stories are always skipped;
 * Closed ones only with --include-closed.
 *
 * Output: one line per story, tab separated: feature id, story id, state, kind, title. Nothing is typed by hand.
 */
import * as fs from 'node:fs';

import { fetchChildIds, fetchWorkItems } from '../../form-lifecycle-check/src/tools/ado';

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const KIND = /^(?:Unfinished:\s*)?(Tab|Section|Summary Section|Action Group Item|Action Group|Action)\s*-\s*/i;

function kindOf(title: string): string {
  const m = title.match(KIND);
  return m ? m[1].toLowerCase() : 'other';
}

export interface TestingStory {
  feature: number;
  story: number;
  state: string;
  kind: string;
  title: string;
}

/** The testing stories of a feature (or every feature of an epic), from ADO — never typed by hand. */
export async function listTestingStories(opts: { feature?: number; epic?: number; includeClosed?: boolean }): Promise<TestingStory[]> {
  const featureIds = opts.feature ? [opts.feature] : await fetchChildIds(opts.epic!);
  const features = await fetchWorkItems(featureIds);
  const out: TestingStory[] = [];
  let skippedOther = 0;
  let skippedState = 0;
  for (const f of features) {
    const fid = Number(f.fields['System.Id'] ?? f.id);
    const ftitle = String(f.fields['System.Title'] ?? '');
    const fstate = String(f.fields['System.State'] ?? '');
    if (fstate === 'Removed') {
      console.error(`feature ${fid} "${ftitle}" is Removed — skipped`);
      continue;
    }
    const ids = await fetchChildIds(fid);
    const stories = ids.length ? await fetchWorkItems(ids) : [];
    let kept = 0;
    for (const s of stories) {
      const id = Number(s.fields['System.Id'] ?? s.id);
      const title = String(s.fields['System.Title'] ?? '');
      const state = String(s.fields['System.State'] ?? '');
      const kind = kindOf(title);
      if (kind === 'other') {
        skippedOther++;
        continue;
      }
      if (state === 'Removed' || (state === 'Closed' && !opts.includeClosed)) {
        skippedState++;
        continue;
      }
      out.push({ feature: fid, story: id, state, kind, title });
      kept++;
    }
    console.error(`feature ${fid} "${ftitle}" (${fstate}): ${kept} testing stor${kept === 1 ? 'y' : 'ies'}`);
  }
  console.error(`skipped: ${skippedOther} non-testing, ${skippedState} Removed / Closed`);
  return out;
}

async function main(): Promise<number> {
  const feature = Number(arg('feature'));
  const epic = Number(arg('epic'));
  const includeClosed = process.argv.includes('--include-closed');
  const out = arg('out');
  if (!feature && !epic) {
    console.error('usage: --feature <id> | --epic <id> [--include-closed] [--out <file.tsv>]');
    return 2;
  }
  const stories = await listTestingStories({ feature: feature || undefined, epic: epic || undefined, includeClosed });
  const lines = stories.map((s) => [s.feature, s.story, s.state, s.kind, s.title].join('\t'));
  const text = lines.join('\n') + (lines.length ? '\n' : '');
  if (out) fs.writeFileSync(out, text);
  else process.stdout.write(text);
  return 0;
}

if (require.main === module) {
  main().then(
    (code) => process.exit(code),
    (err) => {
      console.error(err instanceof Error ? err.message : String(err));
      process.exit(1);
    },
  );
}
