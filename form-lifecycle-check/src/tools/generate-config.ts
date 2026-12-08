/**
 * Config generator — turns ADO verification stories + the Infinity spec catalogs into a feature
 * config file, so a new form batch needs no hand-written TypeScript.
 *
 *   npx tsx src/tools/generate-config.ts --stories 4042040,4042041 --record <guid> --key contact-information
 *   npx tsx src/tools/generate-config.ts --feature 4041987 --record <guid> [--record-label "…"] [--negative <guid>] [--force]
 *
 * Derived automatically: page / tab / section ids + captions, section kind (data list vs data form),
 * action placement (Add ▾ menu item · row action · section-header button), action kind, dialog title
 * (form spec FormHeader), DataFormInstanceID, record-operation id + prompt text (also for CLR deletes,
 * via the deployed script), CLR script name, spec visibility conditions, required fields.
 * Needs input: the positive test record id (page context record) — printed with the page's context
 * record type. Deep-mode lifecycles are emitted as skeletons with TODO values.
 */
import fs from 'node:fs';
import path from 'node:path';

import { fetchChildIds, fetchWorkItems, parseStory, type ParsedStory } from './ado';
import {
  SpecIndex,
  guidsInScript,
  listColumnCaptions,
  parseActionContext,
  readFormDetails,
  readRecordOperationPrompt,
  resolveRowTypeText,
  type ActionContext,
  type FormDetails,
  type FormFieldInfo,
} from './spec-index';

interface Args {
  stories: number[];
  feature?: number;
  /** Page to use when the actions' GUIDs sit on several pages (the resolver's choice). */
  page?: string;
  record?: string;
  recordLabel?: string;
  negative?: string;
  negativeLabel?: string;
  key?: string;
  title?: string;
  force: boolean;
  dryRun: boolean;
}

function parseArgs(argv: string[]): Args {
  const a: Args = { stories: [], force: false, dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    const v = argv[i + 1];
    switch (k) {
      case '--stories':
        // PowerShell expands `a,b` into "a b" — accept commas, spaces and repeats.
        a.stories.push(...v.split(/[\s,;]+/).map((s) => Number(s.trim())).filter(Number.isFinite));
        i++;
        break;
      case '--feature':
        a.feature = Number(v);
        i++;
        break;
      case '--page':
        a.page = v;
        i++;
        break;
      case '--record':
        a.record = v;
        i++;
        break;
      case '--record-label':
        a.recordLabel = v;
        i++;
        break;
      case '--negative':
        a.negative = v;
        i++;
        break;
      case '--negative-label':
        a.negativeLabel = v;
        i++;
        break;
      case '--key':
        a.key = v;
        i++;
        break;
      case '--title':
        a.title = v;
        i++;
        break;
      case '--force':
        a.force = true;
        break;
      case '--dry-run':
        a.dryRun = true;
        break;
      default:
        if (k.startsWith('--')) throw new Error(`unknown option ${k}`);
    }
  }
  if (!a.stories.length && !a.feature) throw new Error('give --stories <ids> and/or --feature <id>');
  return a;
}

interface GeneratedAction {
  story: ParsedStory;
  ctx: ActionContext;
  kind: 'add-form' | 'edit-form' | 'delete-confirm';
  placement: string;
  /** Row-type display text resolved from the data list SQL (row placements only). */
  rowType?: string;
  form?: FormDetails;
  dialogTitle?: string;
  dataFormInstanceId?: string;
  recordOperationId?: string;
  promptText?: string;
  clrScript?: string;
  warnings: string[];
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const log = (s: string): void => console.log(s);

  // 1. Stories
  const ids = [...args.stories];
  if (args.feature) ids.push(...(await fetchChildIds(args.feature)));
  const items = await fetchWorkItems([...new Set(ids)]);
  const stories = items.map(parseStory);
  log(`Fetched ${stories.length} work item(s)`);

  // 2. Spec index
  const t0 = Date.now();
  const index = SpecIndex.build();
  log(`Indexed ${index.byId.size} specs in ${index.catalogs.length} catalogs (${index.pages.length} page specs) in ${Date.now() - t0} ms`);

  const actionStories = dedupe(stories.filter((s) => /^Action/i.test(s.componentKind) && s.guid));
  // Tab / Section stories carry the GUID of the container the actions live in; they become the
  // `tab.storyId` / `section.storyId` of the matching config (exercised by tab.spec / section.spec).
  const containerStories = stories.filter((s) => /^(Tab|Section)/i.test(s.componentKind) && s.guid);
  const skipped = stories.filter((s) => !actionStories.includes(s) && !containerStories.includes(s));
  for (const s of skipped) log(`  skip #${s.id} (${s.componentKind}${s.guid ? ', duplicate GUID' : ', no GUID'}): ${s.title}`);

  // 3. Locate actions in page specs — the same GUID is often reused on several pages, so the page is
  //    chosen JOINTLY for the batch: spec Visible/Enabled conditions quoted in the stories pin it down.
  const pageHits = index.findPagesContaining(actionStories.map((s) => s.guid!));
  const candidates = new Map<number, ActionContext[]>();
  for (const s of actionStories) {
    const files = pageHits.get(s.guid!.toLowerCase()) ?? [];
    const ctxs = files.map((f) => parseActionContext(f, s.guid!)).filter((c): c is ActionContext => !!c);
    if (!files.length) log(`  ✗ #${s.id} ${s.name}: action ${s.guid} not found in any *.Page.xml`);
    else if (!ctxs.length) log(`  ✗ #${s.id} ${s.name}: action is not inside a tab/section (page task or page action group) — not supported`);
    else candidates.set(s.id, ctxs);
  }
  const featureTitle = args.feature ? String((await fetchWorkItems([args.feature]))[0]?.fields['System.Title'] ?? '') : '';
  const chosenPage = args.page ? args.page.toLowerCase() : choosePage(actionStories, candidates, featureTitle);
  const generated: GeneratedAction[] = [];
  for (const s of actionStories) {
    const ctxs = candidates.get(s.id);
    if (!ctxs) continue;
    const warnings: string[] = [];
    const ctx = ctxs.find((c) => c.pageId.toLowerCase() === chosenPage) ?? ctxs[0];
    if (ctxs.length > 1) warnings.push(`GUID appears on ${ctxs.length} pages (${ctxs.map((c) => c.pageName).join(', ')}) — using ${ctx.pageName}`);
    const before = warnings.length;
    const g = buildAction(s, ctx, index, warnings);
    if (g) generated.push(g);
    else {
      const why = warnings.length > before ? warnings[warnings.length - 1] : `unsupported action type (${ctx.execution?.kind ?? 'action group / no execution'}) — only form / confirmed-delete actions are generated`;
      log(`  ✗ #${s.id} ${s.name}: ${why}`);
    }
  }
  if (!generated.length) throw new Error('nothing to generate');

  // 4. One config per (page, tab, section) — a feature may cover several sections of one page.
  const pages = [...new Set(generated.map((g) => g.ctx.pageId.toLowerCase()))];
  if (pages.length > 1) throw new Error(`stories span ${pages.length} pages (${pages.join(', ')}) — generate one feature per page`);
  const groups = new Map<string, GeneratedAction[]>();
  for (const g of generated) {
    const k = `${g.ctx.tab.id}|${g.ctx.section.id}`.toLowerCase();
    groups.set(k, [...(groups.get(k) ?? []), g]);
  }
  const featureId = args.feature ?? generated[0].story.parent;
  const record = args.record ?? 'TODO-record-guid';
  if (!args.record) console.warn(`! no --record given — the page context record type is "${generated[0].ctx.contextRecordType ?? 'unknown'}"; fill records.positive.id before running`);

  const written: string[] = [];
  for (const [, group] of groups) {
    const first = group[0];
    const baseKey = args.key ?? kebab(`${first.ctx.pageName}-${first.ctx.section.caption}`);
    const key = groups.size > 1 ? `${baseKey}-${kebab(hierarchyTab(first) ?? (first.ctx.tab.caption || first.ctx.section.caption))}` : baseKey;

    // 5. Report
    const sameGuid = (a: string, b?: string): boolean => !!b && a.toLowerCase() === b.toLowerCase();
    const tabStory = containerStories.find((s) => /^Tab/i.test(s.componentKind) && sameGuid(first.ctx.tab.id, s.guid));
    const sectionStory = containerStories.find((s) => /^Section/i.test(s.componentKind) && sameGuid(first.ctx.section.id, s.guid));
    log('');
    log(`Page     ${first.ctx.pageName} (${first.ctx.pageId}) — context record type: ${first.ctx.contextRecordType ?? '?'}`);
    log(`Tab      ${first.ctx.tab.dynamicCaption ? `(dynamic caption${hierarchyTab(first) ? `: "${hierarchyTab(first)}" per story` : ''})` : first.ctx.tab.caption} (${first.ctx.tab.id})${tabStory ? ` — story #${tabStory.id}` : ''}`);
    log(`Section  ${first.ctx.section.caption} (${first.ctx.section.id}) — ${first.ctx.section.kind}${sectionStory ? ` — story #${sectionStory.id}` : ''}`);
    log('');
    for (const g of group) {
      log(`  #${g.story.id}  ${displayName(g).padEnd(28)} ${g.kind.padEnd(14)} ${g.placement.padEnd(44)} ${g.dialogTitle ? `"${g.dialogTitle}"` : g.promptText ? `"${g.promptText}"` : ''}`);
      for (const w of g.warnings) log(`         ! ${w}`);
    }

    // 6. Emit
    const source = renderConfig({
      key,
      title: args.title,
      featureId,
      record,
      recordLabel: args.recordLabel,
      negative: args.negative,
      negativeLabel: args.negativeLabel,
      generated: group,
      tabStoryId: tabStory?.id,
      sectionStoryId: sectionStory?.id,
      listColumns: listColumnCaptions(
        group[0].ctx.section.queryViewId
          ? index.byId.get(group[0].ctx.section.queryViewId.toLowerCase())
          : group[0].ctx.section.dataListId
            ? index.byId.get(group[0].ctx.section.dataListId.toLowerCase())
            : undefined,
      ),
    });
    const outFile = path.join('src', 'config', 'features', `${key}.ts`);
    if (args.dryRun) {
      log(`\n--- ${outFile} (dry run) ---\n${source}`);
      continue;
    }
    if (fs.existsSync(outFile) && !args.force) {
      // Same page + tab + section as an earlier batch. Regenerating from the union of stories is the
      // safe "merge" — but it discards hand edits (lifecycle values), so make the person choose.
      const existing = [...fs.readFileSync(outFile, 'utf8').matchAll(/storyId:\s*(\d+)/g)].map((m) => Number(m[1]));
      const union = [...new Set([...existing, ...group.map((g) => g.story.id)])].sort((a, b) => a - b);
      throw new Error(
        `${outFile} already exists (stories ${existing.join(', ') || 'none'}).\n` +
          `  To add ${group.map((g) => `#${g.story.id}`).join(', ')} to it, regenerate from all of them (hand edits in the file are lost):\n` +
          `    .\\Run-FormLifecycle.ps1 -Stories ${union.join(',')} -Record <guid> -Force …\n` +
          `  To replace it with just this batch, pass -Force.`,
      );
    }
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, source);
    registerFeature(key);
    written.push(key);
    log(`\nWrote ${outFile} and registered "${key}" in src/config/registry.ts`);
    const todos = source.split('\n').filter((l) => l.includes('TODO'));
    if (todos.length) {
      log(`${todos.length} TODO(s) to review before a deep run:`);
      for (const t of todos) log(`  ${t.trim()}`);
    }
  }
  if (written.length) log(`\nKEY=${written.join(',')}`);
}

/** Tab name as written in the story hierarchy ("Tab - Constituent > …"), for pages with dynamic tab captions. */
function hierarchyTab(g: GeneratedAction): string | undefined {
  return g.story.hierarchy?.match(/Tab\s*-\s*([^>]+)/i)?.[1]?.trim() ?? g.story.title.match(/\(Tab:\s*([^>)]+)/i)?.[1]?.trim();
}

/** One story per action GUID (a feature may carry duplicate/superseded stories). */
function dedupe(stories: ParsedStory[]): ParsedStory[] {
  const byGuid = new Map<string, ParsedStory>();
  for (const s of stories) {
    const k = s.guid!.toLowerCase();
    const prev = byGuid.get(k);
    if (!prev || (/^Unfinished/i.test(s.title) && !/^Unfinished/i.test(prev.title))) byGuid.set(k, s);
  }
  return [...byGuid.values()];
}

/**
 * Score every candidate page across ALL stories and return the id of the best one.
 * Signals: spec Visible/Enabled condition equal to the one quoted in the story (strong), exact tab /
 * section caption from the story hierarchy, parent-feature title words in the page name (weak).
 */
function choosePage(stories: ParsedStory[], candidates: Map<number, ActionContext[]>, featureTitle: string): string {
  const scores = new Map<string, number>();
  const names = new Map<string, string>();
  const featureWords = featureTitle.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3);
  const norm = (s?: string): string => (s ?? '').replace(/\s+/g, '').toLowerCase();
  for (const s of stories) {
    for (const c of candidates.get(s.id) ?? []) {
      const page = c.pageId.toLowerCase();
      names.set(page, c.pageName);
      let score = 0.01; // presence
      if (s.visibleCondition && norm(s.visibleCondition) === norm(c.action.visible)) score += 5;
      if (s.enabledCondition && norm(s.enabledCondition) === norm(c.action.enabled)) score += 3;
      if (s.visibleCondition && !c.action.visible) score -= 2;
      const segs = (s.hierarchy ?? '').split('>').map((x) => x.trim().toLowerCase());
      if (segs.some((x) => x === `tab - ${c.tab.caption.toLowerCase()}`)) score += 3;
      if (segs.some((x) => x === `section - ${c.section.caption.toLowerCase()}`)) score += 2;
      if (featureWords.some((w) => c.pageName.toLowerCase().includes(w))) score += 1;
      scores.set(page, (scores.get(page) ?? 0) + score);
    }
  }
  const ranked = [...scores.entries()].sort((a, b) => b[1] - a[1]);
  if (ranked.length > 1) console.log(`Page candidates: ${ranked.map(([p, sc]) => `${names.get(p)} (${sc.toFixed(1)})`).join(' · ')}`);
  return ranked[0]?.[0] ?? '';
}

function buildAction(s: ParsedStory, ctx: ActionContext, index: SpecIndex, warnings: string[]): GeneratedAction | undefined {
  const exec = ctx.execution?.kind ?? '';
  let kind: GeneratedAction['kind'];
  if (exec === 'ShowAddDataForm') kind = 'add-form';
  else if (exec === 'ShowDataForm' || exec === 'ShowFlyoutDataForm') kind = 'edit-form';
  else if (exec === 'ExecuteRecordOperation' || exec === 'ExecuteCLRAction') kind = 'delete-confirm';
  else return undefined;

  const cond = ctx.action.visible ?? s.visibleCondition;
  // An Add (ShowAddDataForm) takes the page/section context, never a row — in both UIs it is a button
  // in the section header (or an item of the section's Add ▾ menu when grouped). Only Edit / Delete /
  // record operations act on a selected row.
  const rowAction = kind !== 'add-form';
  let rowType: string | undefined;
  if (rowAction && ctx.section.kind === 'data-list' && !ctx.group && cond) {
    rowType = resolveRowTypeText(ctx.section.dataListId ? index.byId.get(ctx.section.dataListId.toLowerCase()) : undefined, cond);
    if (!rowType) warnings.push(`row action is conditional (${cond}) — narrow rowMatch to the matching row type`);
  }
  const placement = ctx.group
    ? `{ type: 'add-menu', menuCaption: '${esc(ctx.group.caption)}' }`
    : rowAction && (ctx.section.kind === 'data-list' || ctx.section.kind === 'list-builder')
      ? rowType
        ? `{ type: 'row', rowMatch: { cellText: '${esc(rowType)}' } }`
        : `{ type: 'row', rowMatch: { first: true } }`
      : `{ type: 'section-header' }`;

  const g: GeneratedAction = { story: s, ctx, kind, placement, rowType, warnings };

  const formId = ctx.execution?.dataFormId ?? s.dataFormId;
  if (formId) {
    g.dataFormInstanceId = formId.toLowerCase();
    const head = index.byFormId.get(formId.toLowerCase());
    if (head) {
      g.form = readFormDetails(head);
      g.dialogTitle = g.form.formHeader;
      if (!g.dialogTitle || g.dialogTitle.startsWith('=')) warnings.push(`form ${head.name}: FormHeader is ${g.dialogTitle ? 'an expression' : 'missing'} — set dialogTitle manually`);
    } else warnings.push(`form ${formId} not found in spec catalogs`);
  }

  let recordOpId = ctx.execution?.recordOperationId ?? s.recordOperationId;
  if (exec === 'ExecuteCLRAction') {
    const obj = ctx.execution?.clrObject ?? s.clrObject;
    if (obj) {
      g.clrScript = (obj.split('.').pop() ?? obj).toLowerCase();
      const script = index.findScript(obj);
      if (script) {
        const opGuid = guidsInScript(script).find((guid) => index.byId.get(guid)?.specType === 'RecordOperationSpec');
        if (opGuid) recordOpId = opGuid;
        else warnings.push(`CLR script ${path.basename(script)} references no known RecordOperationSpec — set recordOperationId/promptText manually`);
      } else warnings.push(`CLR script for ${obj} not found under Blackbaud.AppFx.Server\\Deploy\\browser\\htmlforms`);
    }
  }
  if (recordOpId) {
    g.recordOperationId = recordOpId.toLowerCase();
    const head = index.byId.get(recordOpId.toLowerCase());
    if (head) g.promptText = readRecordOperationPrompt(head);
    else warnings.push(`record operation ${recordOpId} not found in spec catalogs`);
  }
  if (kind === 'delete-confirm' && !g.promptText) {
    // Executes on click without a confirmation (e.g. Geocode) — the checklist has no safe way to exercise it.
    warnings.push(`${exec} without a confirmation prompt${g.clrScript ? ` (${g.clrScript})` : ''} — not supported (would execute on click)`);
    return undefined;
  }
  return g;
}

// ── rendering ───────────────────────────────────────────────────────────────

interface RenderInput {
  key: string;
  title?: string;
  featureId?: number;
  record: string;
  recordLabel?: string;
  negative?: string;
  negativeLabel?: string;
  generated: GeneratedAction[];
  tabStoryId?: number;
  sectionStoryId?: number;
  /** Captions of the columns the section's list renders (the lifecycle marker must land in one of them). */
  listColumns: string[];
}

function renderConfig(r: RenderInput): string {
  const f = r.generated[0].ctx;
  const camel = r.key.replace(/-(\w)/g, (_, c: string) => c.toUpperCase());
  const specFile = path.relative(process.env.CRM_SPEC_ROOT ?? 'C:\\Projects\\Infinity\\DEV\\MAIN', r.generated[0].ctx.file);
  const lines: string[] = [];
  lines.push(`import type { FeatureConfig } from '../types';`);
  lines.push('');
  lines.push(`/**`);
  lines.push(` * Generated by src/tools/generate-config.ts on ${new Date().toISOString().slice(0, 10)} from ADO stories`);
  lines.push(` * ${r.generated.map((g) => g.story.id).join(', ')}${r.featureId ? ` (feature ${r.featureId})` : ''} and ${specFile}.`);
  lines.push(` * Review every TODO before a deep run.`);
  lines.push(` */`);
  lines.push(`export const ${camel}: FeatureConfig = {`);
  lines.push(`  key: '${r.key}',`);
  lines.push(`  title: '${esc(r.title ?? `${f.pageName} — ${f.section.caption} actions`)}',`);
  if (r.featureId) lines.push(`  adoFeatureId: ${r.featureId},`);
  lines.push(`  specFile: '${esc(specFile)}',`);
  lines.push(`  page: { id: '${f.pageId.toLowerCase()}', name: '${esc(f.pageName)}' },`);
  lines.push(`  records: {`);
  lines.push(`    positive: { id: '${r.record}', label: '${esc(r.recordLabel ?? `${f.contextRecordType ?? 'record'} ${r.record}`)}' },${r.record.startsWith('TODO') ? ' // TODO: page context record (' + (f.contextRecordType ?? 'unknown type') + ')' : ''}`);
  if (r.negative) lines.push(`    negative: { id: '${r.negative}', label: '${esc(r.negativeLabel ?? `negative ${r.negative}`)}' },`);
  lines.push(`  },`);
  lines.push(`  tab: {`);
  lines.push(`    id: '${f.tab.id.toLowerCase()}',`);
  if (r.tabStoryId) lines.push(`    storyId: ${r.tabStoryId},`);
  if (f.tab.dynamicCaption) {
    lines.push(`    // Caption is dynamic (${esc(f.tab.caption)}) → located by position; opened via the URL tab id.`);
    lines.push(`    index: ${f.tab.index},`);
  } else lines.push(`    caption: '${esc(f.tab.caption)}',`);
  lines.push(`  },`);
  lines.push(`  section: {`);
  lines.push(`    id: '${f.section.id.toLowerCase()}',`);
  if (r.sectionStoryId) lines.push(`    storyId: ${r.sectionStoryId},`);
  lines.push(`    caption: '${esc(f.section.caption)}',`);
  lines.push(`    kind: '${f.section.kind}',`);
  if (f.section.dataListId) lines.push(`    dataListId: '${f.section.dataListId.toLowerCase()}',`);
  if (f.section.queryViewId) lines.push(`    queryViewId: '${f.section.queryViewId.toLowerCase()}',`);
  if (f.section.kind === 'list-builder' || f.section.dynamicCaption) lines.push(`    captionMatch: 'prefix', // the rendered caption carries a dynamic suffix (totals / counts) — match the start only`);
  if (f.section.viewFormId) lines.push(`    viewFormId: '${f.section.viewFormId.toLowerCase()}',`);
  lines.push(`  },`);
  lines.push(`  actions: [`);
  for (const g of r.generated) {
    const cond = g.ctx.action.visible ?? g.story.visibleCondition;
    lines.push(`    {`);
    lines.push(`      storyId: ${g.story.id},`);
    lines.push(`      name: '${esc(displayName(g))}',`);
    lines.push(`      id: '${g.ctx.action.id.toLowerCase()}',`);
    lines.push(`      caption: '${esc(g.ctx.action.caption || g.story.caption || g.story.name)}',`);
    lines.push(`      kind: '${g.kind}',`);
    lines.push(`      placement: ${g.placement},${g.placement.includes('first: true') && cond ? ` // TODO: narrow to the row type this action applies to (${esc(cond)})` : ''}`);
    if (cond) lines.push(`      condition: '${esc(cond)}',`);
    lines.push(`      expect: {`);
    if (g.kind !== 'delete-confirm') {
      lines.push(`        dialogTitle: '${esc(g.dialogTitle ?? 'TODO')}',${g.dialogTitle ? '' : ' // TODO: FormHeader not derivable'}`);
      if (g.dataFormInstanceId) lines.push(`        dataFormInstanceId: '${g.dataFormInstanceId}',`);
      lines.push(`        minFields: 1,`);
      // Spec Required="true" fields can be conditionally hidden in the UI (e.g. Site) — listed for reference,
      // not asserted; deep mode compares the full rendered field sets across UIs instead.
      if (g.form?.requiredFields.length) lines.push(`        // spec required: ${esc(g.form.requiredFields.join(', '))}`);
      if (g.form?.fields.length) lines.push(`        // spec fields: ${esc(g.form.fields.slice(0, 20).join(', '))}${g.form.fields.length > 20 ? ', …' : ''}`);
    } else {
      lines.push(`        promptText: '${esc(g.promptText ?? 'TODO')}',${g.promptText ? '' : ' // TODO: no StandardPrompt found'}`);
      if (g.recordOperationId) lines.push(`        recordOperationId: '${g.recordOperationId}',`);
      if (g.clrScript) lines.push(`        clrScript: '${g.clrScript}',`);
    }
    lines.push(`      },`);
    lines.push(`    },`);
  }
  lines.push(`  ],`);

  // Deep-mode lifecycle skeletons: pair add / edit / delete by subject.
  const adds = r.generated.filter((g) => g.kind === 'add-form');
  if (adds.length && (f.section.kind === 'data-list' || f.section.kind === 'list-builder')) {
    lines.push('');
    lines.push(`  // Deep mode (DEEP=1): one lifecycle per Add action — REVIEW the TODOs (values, marker, row type).`);
    lines.push(`  lifecycles: [`);
    // Newer story titles ("Action - Add (Tab: Assets > Section: Real estate / …)") carry no subject of their own:
    // every lifecycle of the section then shares the section's subject (its first caption segment).
    const sectionSubject = f.section.caption.split('/')[0].replace(/[^a-z0-9]+/gi, ' ').trim().toLowerCase() || 'row';
    const subj = (g: GeneratedAction): string => subjectOf(g) || sectionSubject;
    for (const add of adds) {
      const subject = subj(add);
      const edit = r.generated.find((g) => g.kind === 'edit-form' && subj(g) === subject);
      const del = r.generated.find((g) => g.kind === 'delete-confirm' && subj(g) === subject);
      if (!edit || !del) {
        lines.push(`    // ${esc(add.story.name)}: no matching ${!edit ? 'edit' : ''}${!edit && !del ? ' / ' : ''}${!del ? 'delete' : ''} action among the stories — lifecycle skipped`);
        continue;
      }
      const req = add.form?.requiredFields ?? [];
      const primary = pickPrimaryField(add.form, r.listColumns);
      const values = sampleValues(primary);
      // The marker is what finds the created row again (edit, delete, the cleanup sweep): it must be a column the
      // list shows, or the lifecycle leaves its CHKTEST row behind.
      const markerShown = !!primary && r.listColumns.some((c) => c.toLowerCase() === primary.caption.toLowerCase());
      const fillNote = markerShown
        ? ` // the marker renders in the list column "${esc(primary!.caption)}"`
        : ` // TODO: '${esc(primary?.caption ?? 'TODO-field')}' is not a column the list shows (${r.listColumns.length ? `columns: ${esc(r.listColumns.join(', '))}` : 'no column list found'}) — fill a field that is, or the created row cannot be found and removed`;
      const rowType = edit.rowType ?? del.rowType;
      // DataType is often omitted in specs — a date field is recognisable from its FieldID.
      // The invalid probe: every required field filled as for a real save, plus ONE value the form must reject — a
      // number field given text (both UIs label those alike), else a date field given 99/99/9999.
      const numberField = add.form?.fieldInfo.find((f) => /^(money|decimal|integer|int|smallint|tinyint)$/i.test(f.dataType) && !f.required)?.caption;
      const dateField = add.form?.fieldInfo.find((f) => (/date/i.test(f.dataType) || /DATE$/i.test(f.fieldId)) && !f.required && !/HISTORICAL/i.test(f.fieldId))?.caption;
      const invalidEntries = (...fixed: string[]): string => `{ ${[...fixedEntriesFor(add, primary), ...fixed].join(', ')} }`;
      const invalid = values.invalid
        ? invalidEntries(`'${esc(primary?.caption ?? 'TODO-field')}': '${values.invalid}'`)
        : numberField
          ? invalidEntries(markerFor(primary, values.fill), `'${esc(numberField)}': 'abc'`)
          : dateField
            ? invalidEntries(markerFor(primary, values.fill), `'${esc(dateField)}': '99/99/9999'`)
            : `{ '${esc(primary?.caption ?? 'TODO-field')}': 'TODO-invalid-value' }, // TODO: a value the form must reject`;
      lines.push(`    {`);
      lines.push(`      key: '${kebab(subject)}',`);
      lines.push(`      title: '${esc(add.ctx.action.caption || add.story.name)} — add / edit / delete lifecycle',`);
      // rowType only names the created row in a check caption; the row itself is always found by its marker.
      const rowCaption = rowType ?? (subject.charAt(0).toUpperCase() + subject.slice(1));
      lines.push(`      rowType: '${esc(rowCaption)}',${rowType ? '' : ' // the rows this lifecycle creates (caption only; the marker finds the row)'}`);
      lines.push(`      add: { storyId: ${add.story.id}, actionId: '${add.ctx.action.id.toLowerCase()}' },`);
      lines.push(`      edit: { storyId: ${edit.story.id}, actionId: '${edit.ctx.action.id.toLowerCase()}' },`);
      lines.push(`      delete: { storyId: ${del.story.id}, actionId: '${del.ctx.action.id.toLowerCase()}' },`);
      lines.push(`      requiredFields: [${req.map((x) => `'${esc(x)}'`).join(', ')}],${req.length ? '' : ' // no Required="true" fields in the spec'}`);
      if (!primary) lines.push(`      // TODO: no text field found in the form spec — set fill / marker / editFill / editMarker by hand`);
      // Every other required field must be filled too, or the save never happens: plain text ones get a CHKTEST
      // value; the rest (dates, codes, lookups) are named in a TODO for the person.
      const otherRequired = (add.form?.fieldInfo ?? []).filter((x) => x.required && x !== primary);
      const requiredOther = otherRequired.filter((x) => !isPlainText(x));
      const fixedEntries = fixedEntriesFor(add, primary);
      const markerEntry = (v: string): string => markerFor(primary, v);
      const requiredNote = requiredOther.length ? ` // TODO: also required, not plain text — set by hand: ${esc(requiredOther.map((x) => `${x.caption} (${x.dataType})`).join(', '))}` : '';
      lines.push(`      fill: { ${[...fixedEntries, markerEntry(values.fill)].join(', ')} },${fillNote}${requiredNote}`);
      lines.push(`      marker: '${values.marker}',`);
      lines.push(`      editFill: { ${[...fixedEntries, markerEntry(values.editFill)].join(', ')} },`);
      lines.push(`      editMarker: '${values.editMarker}',`);
      lines.push(`      invalid: ${invalid}${invalid.includes('TODO') ? '' : ','}`);
      lines.push(`    },`);
    }
    lines.push(`  ],`);
  }
  lines.push(`};`);
  lines.push('');
  return lines.join('\n');
}

function subjectOf(g: GeneratedAction): string {
  const n = (g.story.name || g.ctx.action.caption).toLowerCase();
  return n
    .replace(/^(add|edit|delete|remove|new)\b\s*(>|-|:)?\s*/i, '') // \b: "Address" must not lose its "Add"
    .replace(/\s*\(.*\)$/, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** "Add > Address" for action-group items, otherwise the story's own name. */
function displayName(g: GeneratedAction): string {
  if (g.ctx.group && !/>/.test(g.story.name)) return `${g.ctx.group.caption} > ${g.ctx.action.caption || g.story.name}`;
  return g.story.name;
}

/** The field a lifecycle should write its marker into: the first free-text field, preferring required ones. */
/** `'Caption': 'CHKTEST caption'` for every required plain-text field of the add form other than the marker field. */
function fixedEntriesFor(add: GeneratedAction, primary: FormFieldInfo | undefined): string[] {

  return (add.form?.fieldInfo ?? [])
    .filter((x) => x.required && isPlainText(x) && x.caption !== primary?.caption)
    .map((x) => `'${esc(x.caption)}': 'CHKTEST ${esc(x.caption.toLowerCase())}'`);
}

function markerFor(primary: FormFieldInfo | undefined, value: string): string {
  return `'${esc(primary?.caption ?? 'TODO-field')}': '${value}'`;
}

/** A plain text field: DataType is frequently omitted (defaults to String); lookups/codes/dates/flags are recognisable from the FieldID. */
function isPlainText(f: FormFieldInfo): boolean {
  return /^string$/i.test(f.dataType) && !/(CODEID|ID|DATE|CODE)$/i.test(f.fieldId) && !/^(IS|DO|HAS|UPDATE|COPY|OMIT|PRIMARY)/i.test(f.fieldId) && !/^(CART|LOT|DPC)$/i.test(f.fieldId);
}

function pickPrimaryField(form: FormDetails | undefined, listColumns: string[] = []): FormFieldInfo | undefined {
  if (!form) return undefined;
  const isText = isPlainText;
  // First choice: a text field the list shows as a column (the marker must be findable in the list); a required
  // one first. Then the old order (required text field, any text field).
  const shown = (f: FormFieldInfo): boolean => listColumns.some((c) => c.toLowerCase() === f.caption.toLowerCase());
  return (
    form.fieldInfo.find((f) => f.required && isText(f) && shown(f)) ??
    form.fieldInfo.find((f) => isText(f) && shown(f)) ??
    form.fieldInfo.find((f) => f.required && isText(f)) ??
    form.fieldInfo.find(isText)
  );
}

/** Plausible values by field semantics; `{ts}` / `{digits}` are substituted per run. */
function sampleValues(f: FormFieldInfo | undefined): { fill: string; marker: string; editFill: string; editMarker: string; invalid?: string } {
  const cap = (f?.caption ?? '').toLowerCase();
  const id = (f?.fieldId ?? '').toLowerCase();
  if (/e-?mail/.test(cap) || /email/.test(id)) {
    return { fill: 'chktest.{ts}@example.com', marker: 'chktest.{ts}@example.com', editFill: 'chktest.{ts}.edited@example.com', editMarker: 'chktest.{ts}.edited@example.com', invalid: 'chktest.{ts}.invalid-no-at-sign' };
  }
  if (/phone|number/.test(cap) || /phone|number/.test(id)) {
    return { fill: '8435{digits}', marker: '8435{digits}', editFill: '8436{digits}', editMarker: '8436{digits}' };
  }
  return { fill: 'CHKTEST {ts}', marker: 'CHKTEST {ts}', editFill: 'CHKTEST {ts} edited', editMarker: 'CHKTEST {ts} edited' };
}

function registerFeature(key: string): void {
  const file = path.join('src', 'config', 'registry.ts');
  let src = fs.readFileSync(file, 'utf8');
  const camel = key.replace(/-(\w)/g, (_, c: string) => c.toUpperCase());
  if (src.includes(`from './features/${key}'`)) return;
  const importLine = `import { ${camel} } from './features/${key}';`;
  const lastImport = [...src.matchAll(/^import .* from '\.\/features\/.*';$/gm)].pop();
  if (lastImport) src = src.slice(0, lastImport.index! + lastImport[0].length) + '\n' + importLine + src.slice(lastImport.index! + lastImport[0].length);
  else src = importLine + '\n' + src;
  src = src.replace(/(export const allFeatures: FeatureConfig\[\] = \[)([^\]]*)\]/, (_m, open: string, inner: string) => `${open}${inner.trim().replace(/,$/, '')}, ${camel}]`);
  fs.writeFileSync(file, src);
}

function kebab(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function esc(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

main().catch((err) => {
  console.error(`\n✗ ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
