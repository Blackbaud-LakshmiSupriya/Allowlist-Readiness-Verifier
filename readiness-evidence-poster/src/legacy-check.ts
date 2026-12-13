/**
 * Phase 1 (last step) — the legacy-only visibility check, shared with readiness-verdict's resolver:
 * the component's Visible= expression (and every ancestor's) is EVALUATED in the SKY UX context
 * (spec-index.ts → evaluateVisibleInSkyUx), not just matched for containment. Only an expression that can
 * never be true in SKY UX is legacy-only; each match carries the reason the condition fails there.
 *
 *   npx tsx src/legacy-check.ts -- --page-file <page spec xml> --element-id <guid> --config <config.json>
 *
 * Prints one JSON object on stdout: { legacyOnly, visibleConditions, matches, notes }.
 */
import * as fs from 'node:fs';
import { countElementsById, legacyVisibility } from '../../form-lifecycle-check/src/tools/spec-index';

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function main(): void {
  const pageFile = arg('page-file');
  const elementId = arg('element-id');
  const configFile = arg('config');
  if (!pageFile || !elementId || !configFile) throw new Error('--page-file, --element-id and --config are required');

  const config = JSON.parse(fs.readFileSync(configFile, 'utf8').replace(/^\uFEFF/, '')) as { legacy?: { conditions?: unknown } };
  const conditions = Array.isArray(config.legacy?.conditions) ? config.legacy!.conditions!.filter((c): c is string => typeof c === 'string') : [];
  if (!conditions.length) throw new Error(`${configFile} has no legacy.conditions — copy the legacy section from config.template.json`);

  const count = countElementsById(pageFile, elementId);
  if (count !== 1) throw new Error(`element ${elementId} found ${count} times in ${pageFile} (expected exactly 1)`);

  const legacy = legacyVisibility(pageFile, elementId, conditions);
  if (!legacy) throw new Error(`element ${elementId} not found in ${pageFile}`);
  console.log(JSON.stringify({ legacyOnly: legacy.hits.length > 0, visibleConditions: legacy.scopes, matches: legacy.hits, notes: legacy.notes }));
}

try {
  main();
} catch (err) {
  console.error((err as Error).message);
  process.exit(1);
}
