/**
 * Phase 1 — resolve a story (or raw GUID) to its spec and create a THROWAWAY temp
 * run folder (never inside the repo). Deleted automatically after the ADO comment
 * is posted.
 *
 *   npx tsx src/resolve.ts -- --story 4042041
 *   npx tsx src/resolve.ts -- --guid <spec-guid> --spec-type form --name "Contact Information"
 *
 * Writes <TEMP>\classic-skyux-allowlist\<story>-<slug>\manifest.json and prints RUN_FOLDER=<path>.
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { fetchWorkItems } from '../../form-lifecycle-check/src/tools/ado';
import { resolveAdoPat } from './ado-auth';
import type { Manifest, SpecType } from './templates';

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);

const DEFAULT_SKIP_TAGS = ['NoEnterpriseProduct', 'Will Not Address', 'Deferred'];

/** config.json → skip.tags (case-insensitive, whole tag); defaults when the section is missing. */
function skipTagList(): string[] {
  const configPath = path.join(__dirname, '..', 'config.json');
  const tags = fs.existsSync(configPath) ? JSON.parse(fs.readFileSync(configPath, 'utf8')).skip?.tags : undefined;
  return Array.isArray(tags) && tags.length ? tags : DEFAULT_SKIP_TAGS;
}

function matchTags(item: { id: number; fields: Record<string, unknown> }, source: string, skipTags: string[]) {
  const have = String(item.fields['System.Tags'] ?? '').split(';').map((t) => t.trim()).filter(Boolean);
  return skipTags
    .filter((s) => have.some((h) => h.toLowerCase() === s.toLowerCase()))
    .map((tag) => ({ tag, source, id: item.id, title: String(item.fields['System.Title'] ?? '') }));
}

/** Map the component kind in a story title (Action Group Item, Tab, …) to a spec type. */
function toSpecType(kind: string): SpecType {
  const k = kind.toLowerCase();
  if (k.includes('tab')) return 'tab';
  if (k.includes('section')) return 'section';
  if (k.includes('action')) return 'action';
  return 'form';
}

async function main(): Promise<void> {
  const storyId = arg('story') ? Number(arg('story')) : undefined;
  let guid = arg('guid');
  let specType = arg('spec-type') as SpecType | undefined;
  let name = arg('name');
  let skip: Manifest['skip'];

  if (storyId) {
    resolveAdoPat(); // fetchWorkItems reads process.env.ADO_PAT
    const [item] = await fetchWorkItems([storyId]);
    if (!item) throw new Error(`story ${storyId} not found`);
    const title = String(item.fields['System.Title'] ?? '');
    const description = String(item.fields['System.Description'] ?? '');
    name ??= title;

    // Tag gate — FIRST, before anything else: a story (or its parent feature) tagged with one
    // of config.json → skip.tags is not tested at all; the agent posts a "not testing" comment.
    const skipTags = skipTagList();
    const parentId = typeof item.fields['System.Parent'] === 'number' ? (item.fields['System.Parent'] as number) : undefined;
    const [parent] = parentId ? await fetchWorkItems([parentId]) : [];
    const tagHits = [
      ...matchTags(item, 'story', skipTags),
      ...(parent ? matchTags(parent, String(parent.fields['System.WorkItemType'] ?? 'parent').toLowerCase(), skipTags) : []),
    ];
    if (tagHits.length) skip = { tags: [...new Set(tagHits.map((h) => h.tag))], matches: tagHits };

    // Component kind: the allowlist block's `type: ComponentType.X` is authoritative; otherwise
    // only the leading kind in the title counts ("Unfinished: Section - X (Tab: Y)" — the
    // trailing "(Tab: …)" is the parent context, not the component kind).
    const componentType = /ComponentType\.(\w+)/.exec(description)?.[1];
    const titleKind = title.replace(/^\s*unfinished:\s*/i, '').split(/\s+-\s+/)[0];
    specType ??= toSpecType(componentType ?? titleKind);
    guid ??= /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.exec(description)?.[0];
  }

  if (!specType && skip) specType = 'section'; // tag-skipped stories never reach a phase that needs the kind
  if (!specType || !name) throw new Error('could not determine --spec-type / --name — pass them explicitly');

  // Temp only — nothing is ever written inside the repo except the gitignored plan cache.
  const folder = path.join(os.tmpdir(), 'classic-skyux-allowlist', `${storyId ?? 'guid'}-${slug(name)}`);
  fs.mkdirSync(folder, { recursive: true });

  // Seed nav-plan.json from the plan cache (plans/<guid>.json, gitignored) when a
  // previous run proved a path for this spec. The agent still re-verifies record
  // ids and skyMigrated after the Phase 2 data check — captions go stale.
  const planCache = path.join(__dirname, '..', 'plans', `${(guid ?? String(storyId)).toLowerCase()}.json`);
  if (fs.existsSync(planCache)) {
    fs.copyFileSync(planCache, path.join(folder, 'nav-plan.json'));
    console.log(`nav-plan   : seeded from cache (${path.relative(path.join(__dirname, '..'), planCache)}) — re-verify record ids before -Capture`);
  }

  const manifest: Manifest = {
    story: storyId,
    specType,
    name,
    guid,
    record: null,   // filled by the agent from test-data-forge output (Phase 2)
    navClassic: [],
    navSkyux: [],
    ...(skip ? { skip } : {}),
  };
  fs.writeFileSync(path.join(folder, 'manifest.json'), JSON.stringify(manifest, null, 2));

  if (skip) {
    for (const m of skip.matches) console.log(`skip tag  : "${m.tag}" on ${m.source} #${m.id} (${m.title})`);
    console.log(`SKIP=${skip.tags.join(', ')} — not tested. Post the reason: .\\Run-EvidencePoster.ps1 -NotTested -RunFolder "${folder}" -NotTestedStory ${storyId}`);
    console.log(`RUN_FOLDER=${folder}`);
    return;
  }

  console.log(`spec type : ${specType}`);
  console.log(`name      : ${name}`);
  console.log(`guid      : ${guid ?? '(unresolved — pass to test-data-forge or set manually)'}`);
  console.log(`RUN_FOLDER=${folder}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
