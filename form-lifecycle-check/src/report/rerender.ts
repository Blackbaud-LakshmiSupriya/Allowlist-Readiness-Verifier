import fs from 'node:fs';
import path from 'node:path';

import { renderSummary, type StoryResults } from './results-reporter';

/**
 * Render the summary markdown of an existing results.json to STDOUT — summary.md is not stored
 * (consolidation, 2026-11-18); this also lets you tune the comparison rules (src/report/compare.ts)
 * without re-running the suite. (The ADO comment is readiness-verdict's post.ts.)
 *
 *   npx tsx src/report/rerender.ts results-deep
 */
const dir = process.argv[2] ?? 'results';
const file = path.join(dir, 'results.json');
if (!fs.existsSync(file)) {
  console.error(`no ${file}`);
  process.exit(1);
}
const data = JSON.parse(fs.readFileSync(file, 'utf8')) as { startedAt: string; stories: StoryResults[] };
const startedAt = new Date(data.startedAt);
process.stdout.write(renderSummary(data.stories, startedAt));
