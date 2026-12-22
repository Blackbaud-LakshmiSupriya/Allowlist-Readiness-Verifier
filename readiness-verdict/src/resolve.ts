/**
 * Story id → runs/<id>/resolve.json: the ids, kind and URLs every later step works from.
 *
 *   tsx src/resolve.ts --story 4017421 [--records records.json] [--out runs]
 *
 * Sources, in order of trust: the ADO story (GUID, Data Form ID / Record Operation ID, ComponentType hint),
 * the Infinity MCP index (where the GUID sits: page / tab / section), the page spec XML on disk when the
 * Infinity checkout exists (the action's execution element decides add / edit / delete — the index's
 * action_configs row is the fallback), records.json (the local test record) and local-crm.json (hosts).
 * Nothing is written anywhere but the run folder; ADO is only read.
 *
 * Exit codes: 0 resolved · 1 error · 3 no record for the page (add it to records.json) · 4 unsupported story.
 */
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';

import { guidsInScript, legacyVisibility, parseActionContext, parsePageActionContext, readRecordOperationPrompt, SPEC_ROOT, subTabLegacyOnly, type ActionContext } from '../../form-lifecycle-check/src/tools/spec-index';
import { fetchChildIds, fetchWorkItems, parseStory, type ParsedStory, type WorkItem } from './ado';
import { McpIndex, type SpecNodeRow } from './mcp-index';

// ── output shape (CONTRACT.md "resolve.json") ───────────────────────────────

/** 'legacy-only': visible only on the old page / outside the webshell — deferred, nothing to verify in SKY UX. */
export type Kind = 'add' | 'edit' | 'delete' | 'action' | 'section' | 'tab' | 'unsupported' | 'legacy-only';

export interface ResolveResult {
  storyId: number;
  title: string;
  kind: Kind;
  kindReason: string;
  guid: string | null;
  dataFormId: string | null;
  recordOperationId: string | null;
  page: { id: string; caption: string | null; specFile: string } | null;
  tab: { id: string; caption: string | null } | null;
  section: { id: string; caption: string | null; kind: 'data-list' | 'list-builder' | 'data-form' | null; dataListId: string | null } | null;
  action: { id: string; caption: string | null; execution: string | null; targetId: string | null } | null;
  form: { id: string; specFile: string | null; formHeader: string | null } | null;
  record: { id: string; label: string } | null;
  urls: { classic: string; sky: string } | null;
  siblings: { add: number | null; edit: number | null; delete: number | null };
  index: { dir: string; lastIndexed: string | null; repoId: string | null } | null;
  warnings: string[];
}

const ROOT = path.join(__dirname, '..');
const GUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EXIT_NEEDS_RECORD = 3;
const EXIT_UNSUPPORTED = 4;
const EXIT_LEGACY = 6;

/**
 * The legacy flags shared with the readiness evidence poster (its config.json, else config.template.json →
 * legacy.conditions): a component whose Visible= (or an ancestor's) carries one is visible only on the old page.
 */
function legacyConditions(warnings: string[]): string[] {
  const dir = path.join(ROOT, '..', 'readiness-evidence-poster');
  for (const name of ['config.json', 'config.template.json']) {
    const file = path.join(dir, name);
    if (!fs.existsSync(file)) continue;
    try {
      const raw = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, '')) as { legacy?: { conditions?: unknown } };
      const list = Array.isArray(raw.legacy?.conditions) ? raw.legacy!.conditions!.filter((c): c is string => typeof c === 'string') : [];
      if (list.length) return list;
    } catch (err) {
      warnings.push(`${name}: could not read legacy.conditions (${(err as Error).message})`);
    }
  }
  warnings.push('no legacy.conditions found in readiness-evidence-poster/config*.json — the legacy-only check was skipped');
  return [];
}
/** Only a record operation captioned Delete / Remove is the "delete" of a lifecycle; Confirm, Reject, Clear status are not. */
const DELETE_CAPTION = /\b(delete|remove)\b/i;

const lc = (g: string | null | undefined): string | null => (g ? g.toLowerCase() : null);
const same = (a: string | null | undefined, b: string | null | undefined): boolean => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

// ── story ───────────────────────────────────────────────────────────────────

type StoryKind = 'tab' | 'section' | 'action' | 'other';

/** `type: ComponentType.X` in the description is authoritative; otherwise the title prefix (Tab - / Section - / Action - …). */
function storyKind(item: WorkItem, parsed: ParsedStory): StoryKind {
  const hint = /ComponentType\.(\w+)/.exec(String(item.fields['System.Description'] ?? ''))?.[1] ?? parsed.componentKind.replace(/\s+/g, '');
  const k = hint.toLowerCase();
  if (k === 'tab') return 'tab';
  if (k === 'section') return 'section';
  if (k.includes('action')) return 'action';
  return 'other';
}

/** The "(Tab: X > Section: Y)" suffix of a story title — the parent context, used to pick among placements. */
function titleContext(title: string): { tab?: string; section?: string } {
  const m = title.match(/\(Tab:\s*(.+?)\s*(?:>\s*Section:\s*(.+?)\s*)?\)\s*$/i);
  return m ? { tab: m[1], section: m[2] } : {};
}

/**
 * What an action story is about, without its verb: "Add > Email address" / "Edit email address" /
 * "Delete email address" all give "email address", so sibling stories pair up by subject rather than by
 * their position under the parent feature. Null when the title carries no "Action - …" part.
 */
function subjectOf(story: ParsedStory): string | null {
  // The action segment is the last one and may itself contain " > " ("Action - Add > Email address"),
  // so take everything after "Action - " rather than splitting the hierarchy on ">".
  const h = story.hierarchy ?? '';
  const at = h.search(/action\s*-\s*/i);
  const fromHierarchy = at >= 0 ? h.slice(at).replace(/^action\s*-\s*/i, '') : undefined;
  const fromTitle = story.title.match(/Action\s*-\s*(.+?)\s*(?:\(Tab:|$)/i)?.[1];
  const raw = (fromHierarchy ?? fromTitle ?? '').trim();
  if (!raw) return null;
  return raw.replace(/^(add|edit|delete|remove|new)\b\s*(>\s*)?/i, '').replace(/\s+/g, ' ').trim().toLowerCase() || null;
}

/** A feature config that already names this story (form-lifecycle-check or component-parity-check) fixes the page: it was reviewed by a person. */
function existingConfigPage(storyId: number): { pageId: string; file: string } | null {
  const dirs = [
    path.join(ROOT, '..', 'form-lifecycle-check', 'src', 'config', 'features'),
    path.join(ROOT, '..', 'component-parity-check', 'src', 'config', 'sections'),
    path.join(ROOT, '..', 'component-parity-check', 'src', 'config', 'tabs'),
    path.join(ROOT, '..', 'component-parity-check', 'src', 'config', 'actions'),
  ];
  const storyRe = new RegExp(`storyId:\\s*${storyId}\\b`);
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.ts') && x !== 'index.ts')) {
      const text = fs.readFileSync(path.join(dir, f), 'utf8');
      if (!storyRe.test(text)) continue;
      const pageId = text.match(/page:\s*\{\s*id:\s*'([0-9a-f-]{36})'/i)?.[1];
      if (pageId) return { pageId: pageId.toLowerCase(), file: path.relative(path.join(ROOT, '..'), path.join(dir, f)) };
    }
  }
  return null;
}

// ── placement (which page / tab / section the GUID sits in) ─────────────────

interface PlacementHints {
  /** Page id of a feature config that already names this story — decisive. */
  configPage: { pageId: string; file: string } | null;
  /** Title of the parent feature ("Update Contact Information"): its words tend to name the page. */
  featureTitle: string | null;
  pageNameOf: (n: SpecNodeRow) => string | null;
}

/**
 * A reused section (and its actions) can sit on several pages. Rank the placements by the evidence the
 * story and the repo give: a reviewed config (decisive), the story's quoted Visible= condition, the
 * "(Tab: X > Section: Y)" title context, the parent feature's words in the page name, the action caption.
 */
function choosePlacement(nodes: SpecNodeRow[], story: ParsedStory, warnings: string[], hints: PlacementHints): SpecNodeRow {
  const want = titleContext(story.title);
  const squash = (s: string | null | undefined): string => (s ?? '').replace(/\s+/g, '').toLowerCase();
  const titleWords = (hints.featureTitle ?? '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 3 && w !== 'page');
  // A caption that is an expression renders its resource keys ("=String.Concat(GetResourceString("OtherAssets"),
  // GetResourceString("CaptionDivider_Sub"), …)"); the story carries the same keys humanised
  // ("Otherassets / Captiondivider Sub / …"), so compare letters and digits only.
  const letters = (s: string | null | undefined): string => (s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const captionMatches = (specCaption: string | null | undefined, wanted: string | null | undefined): boolean => {
    if (!wanted || !specCaption) return false;
    if (same(specCaption, wanted)) return true;
    if (!specCaption.trim().startsWith('=')) return false;
    const keys = [...specCaption.matchAll(/GetResourceString\(\s*(?:&quot;|")([^"&]+)(?:&quot;|")\s*\)/g)].map((m) => m[1]);
    return keys.length > 0 && letters(keys.join('')) === letters(wanted);
  };
  const score = (n: SpecNodeRow): number => {
    const pageName = (hints.pageNameOf(n) ?? n.pageCaption ?? '').toLowerCase();
    return (
      (hints.configPage && same(n.pageId, hints.configPage.pageId) ? 100 : 0) +
      (story.visibleCondition && squash(n.attributes['Visible']) === squash(story.visibleCondition) ? 5 : 0) +
      (captionMatches(n.tabCaption, want.tab) ? 2 : 0) +
      (captionMatches(n.sectionCaption, want.section) ? 2 : 0) +
      titleWords.filter((w) => pageName.includes(w)).length +
      // The story's own caption (a section's or tab's humanised resource keys) must beat a literal twin elsewhere.
      (captionMatches(n.elementCaption, story.caption) ? 2 : 0)
    );
  };
  // Stable sort: ties keep the newest-indexed placement first.
  const ranked = nodes.map((n, i) => ({ n, i, s: score(n) })).sort((a, b) => b.s - a.s || a.i - b.i);
  const pick = ranked[0].n;
  if (nodes.length > 1) {
    const describe = (r: { n: SpecNodeRow; s: number }): string =>
      `${r.n.specFile} (page ${lc(r.n.pageId)}, tab "${r.n.tabCaption ?? ''}", section "${r.n.sectionCaption ?? ''}", score ${r.s})`;
    const why = hints.configPage && same(pick.pageId, hints.configPage.pageId) ? ` — fixed by ${hints.configPage.file}` : '';
    warnings.push(`GUID sits in ${nodes.length} placements — picked ${describe(ranked[0])}${why}; others: ${ranked.slice(1).map(describe).join('; ')}`);
    if (!why && ranked[1] && ranked[1].s === ranked[0].s) warnings.push('placement is a tie — add the story to a feature config (page id) to pin it');
  }
  return pick;
}

/** Spec captions can be expressions (`=IIf(…)`); the story carries the rendered text in that case. */
function displayCaption(specCaption: string | null, fromStory: string | undefined, what: string, warnings: string[]): string | null {
  if (specCaption && !specCaption.trim().startsWith('=')) return specCaption;
  if (fromStory) {
    if (specCaption) warnings.push(`${what} caption is an expression in the spec — using "${fromStory}" from the story`);
    return fromStory;
  }
  return specCaption;
}

// ── action kind ─────────────────────────────────────────────────────────────

interface Classification {
  kind: Kind;
  reason: string;
  execution: string | null;
  targetId: string | null;
  dataFormId: string | null;
  recordOperationId: string | null;
  ctx?: ActionContext;
}

const unsupported = (reason: string, execution: string | null = null, targetId: string | null = null): Classification => ({
  kind: 'unsupported',
  reason,
  execution,
  targetId,
  dataFormId: null,
  recordOperationId: null,
});

/**
 * Anything that is not an add / edit / delete lifecycle — record operations such as Confirm / Reject, CLR
 * scripts, business processes, navigation, reports — goes to component-parity-check's read-only action parity: the
 * action is invoked in both UIs, its outcome recorded, writes blocked.
 */
const parityAction = (reason: string, execution: string | null = null, targetId: string | null = null, recordOperationId: string | null = null): Classification => ({
  kind: 'action',
  reason: `${reason} — read-only action parity (component-parity-check)`,
  execution,
  targetId,
  dataFormId: null,
  recordOperationId,
});

/** The confirmation text of a RecordOperationSpec (its StandardPrompt), read from the checkout. */
function recordOperationPrompt(index: McpIndex, specRoot: string, recordOpId: string): { prompt?: string; why?: string } {
  const spec = index.specById(recordOpId);
  if (!spec) return { why: `record operation ${lc(recordOpId)} is not in the index` };
  if (spec.specType !== 'RecordOperationSpec') return { why: `${lc(recordOpId)} is a ${spec.specType ?? 'spec'}, not a RecordOperationSpec` };
  const file = path.join(index.repoPath(spec.repoId) ?? specRoot, spec.filePath);
  if (!fs.existsSync(file)) return { why: `${spec.filePath} is not in the checkout` };
  const prompt = readRecordOperationPrompt({ file, specType: spec.specType });
  return prompt ? { prompt } : { why: `${path.basename(spec.filePath)} has no StandardPrompt` };
}

/** Classify from the page spec XML (checkout present): the <Action>'s execution child decides. */
function classifyFromDisk(index: McpIndex, story: ParsedStory, guid: string, pageFile: string, specRoot: string, warnings: string[], scopeId?: string): Classification {
  const ctx = parseActionContext(pageFile, guid, scopeId);
  if (!ctx) {
    // A page-level action (an item of a PageActionGroup: the page's own task buttons) has no section and so no
    // lifecycle; it is verified read-only by component-parity-check's page-action placement.
    const pageCtx = parsePageActionContext(pageFile, guid);
    if (!pageCtx) return unsupported(`action ${guid} is not inside a tab section or a page action group of ${path.basename(pageFile)}`);
    const pexec = pageCtx.execution?.kind ?? null;
    return {
      kind: 'action',
      reason: `${pexec ?? 'no execution element'} — page-level action (group "${pageCtx.group?.caption ?? ''}"): read-only action parity (component-parity-check)`,
      execution: pexec,
      targetId: lc(pageCtx.execution?.dataFormId ?? pageCtx.execution?.recordOperationId ?? pageCtx.execution?.pageId ?? null) ?? null,
      dataFormId: lc(pageCtx.execution?.dataFormId ?? null) ?? null,
      recordOperationId: lc(pageCtx.execution?.recordOperationId ?? null) ?? null,
    };
  }
  const exec = ctx.execution?.kind ?? null;
  const dataFormId = lc(ctx.execution?.dataFormId ?? story.dataFormId);
  switch (exec) {
    case 'ShowAddDataForm':
      return { kind: 'add', reason: exec, execution: exec, targetId: dataFormId, dataFormId, recordOperationId: null, ctx };
    case 'ShowDataForm':
    case 'ShowFlyoutDataForm':
      return { kind: 'edit', reason: exec, execution: exec, targetId: dataFormId, dataFormId, recordOperationId: null, ctx };
    case 'ExecuteRecordOperation': {
      const opId = lc(ctx.execution?.recordOperationId ?? story.recordOperationId);
      if (!opId) return unsupported(`${exec} without a RecordOperationID`, exec);
      const { prompt, why } = recordOperationPrompt(index, specRoot, opId);
      // No prompt = executes on click: never part of the data-writing lifecycle, but component-parity-check invokes it
      // with the write blocker on and records the blocked request as the outcome.
      if (!prompt) return { ...parityAction(`${exec} without a confirmation prompt (${why})`, exec, opId, opId), ctx };
      return { kind: 'delete', reason: exec, execution: exec, targetId: opId, dataFormId: null, recordOperationId: opId, ctx };
    }
    case 'ExecuteCLRAction': {
      // A CLR script that drives a prompting RecordOperationSpec can be the lifecycle's delete (same rule as
      // form-lifecycle-check's generator); any other CLR action is verified read-only by action parity.
      const url = ctx.execution?.clrUrl;
      const script = url ? path.join(specRoot, 'Blackbaud.AppFx.Server', 'Deploy', url) : undefined;
      if (!script || !fs.existsSync(script)) return { ...parityAction(`${exec} — script ${url ?? '(no ScriptIdentifier Url)'} not found under Blackbaud.AppFx.Server\\Deploy`, exec), ctx };
      const opId = guidsInScript(script).find((g) => index.specById(g)?.specType === 'RecordOperationSpec');
      if (!opId) return { ...parityAction(`${exec} — ${path.basename(script)} references no RecordOperationSpec`, exec), ctx };
      const { prompt, why } = recordOperationPrompt(index, specRoot, opId);
      if (!prompt) return { ...parityAction(`${exec} via ${path.basename(script)} without a confirmation prompt (${why})`, exec, opId, opId), ctx };
      warnings.push(`${exec}: record operation ${opId} taken from ${path.basename(script)}`);
      return { kind: 'delete', reason: `${exec} (${path.basename(script)})`, execution: exec, targetId: opId, dataFormId: null, recordOperationId: opId, ctx };
    }
    default: {
      // ShowPage, StartBusinessProcess, RunReport, ShowPopup … — component-parity-check knows these outcomes.
      const name = exec ?? index.actionConfig(guid, path.relative(specRoot, pageFile))?.descendants[0]?.elementName ?? 'no execution element';
      return { ...parityAction(`${name} — not an add / edit / delete action`, exec, lc(ctx.execution?.pageId)), ctx };
    }
  }
}

/** Classify from the index only (no checkout): action_configs keeps the execution element and its ids. */
function classifyFromIndex(index: McpIndex, story: ParsedStory, guid: string, node: SpecNodeRow, warnings: string[]): Classification {
  const cfg = index.actionConfig(guid, node.specFile);
  if (!cfg) return unsupported(`action ${guid} has no action_configs row in the index`);
  const first = cfg.descendants[0];
  const exec = first?.elementName ?? cfg.targetType ?? null;
  const attrs = first?.attributes ?? {};
  const dataFormId = lc(attrs.DataFormID ?? cfg.targetPrimaryId ?? story.dataFormId);
  switch (exec) {
    case 'ShowAddDataForm':
      return { kind: 'add', reason: exec, execution: exec, targetId: dataFormId, dataFormId, recordOperationId: null };
    case 'ShowDataForm':
    case 'ShowFlyoutDataForm':
      return { kind: 'edit', reason: exec, execution: exec, targetId: dataFormId, dataFormId, recordOperationId: null };
    case 'ExecuteRecordOperation': {
      const opId = lc(attrs.RecordOperationID ?? cfg.targetPrimaryId ?? story.recordOperationId);
      if (!opId) return unsupported(`${exec} without a RecordOperationID`, exec);
      if ((attrs.ShowPrompt ?? '').toLowerCase() !== 'true') return parityAction(`${exec} without ShowPrompt="true" (prompt cannot be verified without the Infinity checkout)`, exec, opId, opId);
      warnings.push('kind decided from the index (no Infinity checkout): the record operation prompt text was not verified');
      return { kind: 'delete', reason: exec, execution: exec, targetId: opId, dataFormId: null, recordOperationId: opId };
    }
    case 'ExecuteCLRAction':
      return parityAction(`${exec} — its record operation and prompt need the Infinity checkout (CRM_SPEC_ROOT)`, exec);
    default:
      return parityAction(`${exec ?? 'no execution element'} — not an add / edit / delete action`, exec, lc(cfg.targetPrimaryId));
  }
}

function classifyAction(index: McpIndex, story: ParsedStory, guid: string, node: SpecNodeRow, pageFile: string | undefined, specRoot: string | undefined, warnings: string[]): Classification {
  return pageFile && specRoot ? classifyFromDisk(index, story, guid, pageFile, specRoot, warnings, node.sectionId ?? undefined) : classifyFromIndex(index, story, guid, node, warnings);
}

// ── records.json / local-crm.json ───────────────────────────────────────────

type RecordRef = { id: string; label: string };
type Records = Record<string, RecordRef>;

/**
 * records.json has no entry for this page: pick one from the LOCAL database by the page's context record
 * type, write it into records.json (so the choice is visible and replaceable) and say so. Only record types
 * with a known query are picked; anything else still asks a person. Needs sqlcmd and Windows auth to the
 * local SQL Server named in local-crm.json.
 */
function autoPickRecord(contextType: string, pageId: string, pageCaption: string | null, recordsFile: string, warnings: string[]): RecordRef | null {
  const queries: Record<string, string> = {
    // An individual, active, with a name — the context nearly every converted page uses.
    constituent:
      "SELECT TOP 1 CAST(ID AS char(36)) + '|' + NAME FROM dbo.CONSTITUENT WHERE ISGROUP = 0 AND ISORGANIZATION = 0 AND ISINACTIVE = 0 AND LEN(NAME) > 0 ORDER BY DATEADDED DESC",
    individual:
      "SELECT TOP 1 CAST(ID AS char(36)) + '|' + NAME FROM dbo.CONSTITUENT WHERE ISGROUP = 0 AND ISORGANIZATION = 0 AND ISINACTIVE = 0 AND LEN(NAME) > 0 ORDER BY DATEADDED DESC",
    organization:
      "SELECT TOP 1 CAST(ID AS char(36)) + '|' + NAME FROM dbo.CONSTITUENT WHERE ISORGANIZATION = 1 AND ISINACTIVE = 0 AND LEN(NAME) > 0 ORDER BY DATEADDED DESC",
  };
  const query = queries[contextType.toLowerCase()];
  if (!query) {
    warnings.push(`no record for page ${pageId} and no automatic pick for context record type "${contextType}" — add it to records.json`);
    return null;
  }
  let db = 'BBInfinity';
  try {
    const crm = JSON.parse(fs.readFileSync(path.join(ROOT, 'local-crm.json'), 'utf8')) as { classic?: { databaseName?: string } };
    if (crm.classic?.databaseName) db = crm.classic.databaseName;
  } catch {
    /* defaults */
  }
  let line = '';
  try {
    line = execFileSync('sqlcmd', ['-S', 'localhost', '-d', db, '-E', '-h', '-1', '-W', '-Q', `SET NOCOUNT ON; ${query}`], { encoding: 'utf8', timeout: 30_000 })
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find((l) => GUID_RE.test(l.slice(0, 36)) && l[36] === '|') ?? '';
  } catch (err) {
    warnings.push(`automatic record pick failed (sqlcmd against localhost/${db}): ${(err as Error).message.split('\n')[0]} — add page ${pageId} to records.json by hand`);
    return null;
  }
  if (!line) {
    warnings.push(`no ${contextType} record found in localhost/${db} — add page ${pageId} to records.json by hand`);
    return null;
  }
  const record: RecordRef = {
    id: line.slice(0, 36).toLowerCase(),
    label: `${line.slice(37).trim()} (auto-picked ${contextType} from local ${db} on ${new Date().toISOString().slice(0, 10)} — replace if a better record exists)`,
  };
  try {
    const raw = fs.existsSync(recordsFile) ? (JSON.parse(fs.readFileSync(recordsFile, 'utf8')) as Record<string, unknown>) : {};
    raw[pageId] = { id: record.id, label: record.label, page: pageCaption ?? undefined };
    fs.writeFileSync(recordsFile, `${JSON.stringify(raw, null, 2)}\n`);
    warnings.push(`records.json had no entry for page ${pageId} (${pageCaption ?? '?'}) — auto-picked ${contextType} "${line.slice(37).trim()}" and wrote it there`);
  } catch (err) {
    warnings.push(`auto-picked a record but could not write ${recordsFile}: ${(err as Error).message}`);
  }
  return record;
}

function loadRecords(file: string, warnings: string[]): Records {
  if (!fs.existsSync(file)) {
    warnings.push(`${path.basename(file)} not found at ${file} — copy records.template.json`);
    return {};
  }
  const raw = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
  const out: Records = {};
  for (const [key, value] of Object.entries(raw)) {
    if (key.startsWith('$') || !value || typeof value !== 'object') continue;
    const { id, label } = value as { id?: unknown; label?: unknown };
    if (typeof id !== 'string' || !GUID_RE.test(id) || /^0{8}-/.test(id)) continue; // template placeholder
    out[key.toLowerCase()] = { id: id.toLowerCase(), label: typeof label === 'string' ? label : '' };
  }
  return out;
}

interface LocalCrm {
  classic: { baseUrl: string; databaseName: string };
  sky: { hostUrl: string; envId: string; svcId: string };
}

function loadLocalCrm(warnings: string[]): LocalCrm {
  const template = JSON.parse(fs.readFileSync(path.join(ROOT, 'local-crm.template.json'), 'utf8')) as LocalCrm;
  const file = path.join(ROOT, 'local-crm.json');
  if (!fs.existsSync(file)) {
    warnings.push('local-crm.json missing — urls built from local-crm.template.json (copy and adjust it before running against your CRM)');
    return template;
  }
  const own = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, '')) as Partial<LocalCrm>;
  return {
    classic: { ...template.classic, ...(own.classic ?? {}) },
    sky: { ...template.sky, ...(own.sky ?? {}) },
  };
}

function buildUrls(crm: LocalCrm, pageId: string, recordId: string | null, tabId: string | null): { classic: string; sky: string } {
  const classicBase = `${crm.classic.baseUrl.replace(/\/+$/, '')}/webui/webshellpage.aspx?databaseName=${encodeURIComponent(crm.classic.databaseName)}`;
  const hash = ['pageType=p', `pageId=${pageId}`, recordId ? `recordId=${recordId}` : '', tabId ? `tabId=${tabId}` : ''].filter(Boolean).join('&');
  const q = new URLSearchParams({ envid: crm.sky.envId, svcid: crm.sky.svcId });
  if (tabId) q.set(`${pageId}-active-tab`, tabId);
  const skyPath = recordId ? `/pages/${pageId}/records/${recordId}` : `/pages/${pageId}`;
  return {
    classic: `${classicBase}#${hash}`,
    sky: `${crm.sky.hostUrl.replace(/\/+$/, '')}${skyPath}?${q.toString()}`,
  };
}

// ── siblings (the other action stories of the same section under the parent feature) ──

async function resolveSiblings(
  index: McpIndex,
  story: ParsedStory,
  self: { kind: Kind },
  place: { pageId: string; sectionId: string | null; specFile: string },
  pageFile: string | undefined,
  specRoot: string | undefined,
  warnings: string[],
): Promise<ResolveResult['siblings']> {
  const siblings: ResolveResult['siblings'] = { add: null, edit: null, delete: null };
  const take = (kind: Kind, id: number, caption: string): void => {
    if (kind !== 'add' && kind !== 'edit' && kind !== 'delete') return;
    if (kind === 'delete' && !DELETE_CAPTION.test(caption)) {
      warnings.push(`record operation "${caption}" (story ${id}) is not a delete — not taken as the delete sibling`);
      return;
    }
    if (siblings[kind] === null) siblings[kind] = id;
    else if (siblings[kind] !== id) warnings.push(`sibling ${kind} is ambiguous: story ${siblings[kind]} and story ${id} ("${caption}") — kept the first`);
  };
  // Siblings share the subject ("email address"), not just the section: a section with address / email /
  // phone actions has three add / edit / delete trios.
  const subject = subjectOf(story);
  if (!subject) warnings.push('story title carries no "Action - …" subject — siblings matched by section only');
  take(self.kind, story.id, story.caption ?? story.name);
  if (!story.parent) {
    warnings.push('story has no parent feature — siblings not resolved');
    return siblings;
  }
  if (!place.sectionId) return siblings; // a tab story has no section to share
  const childIds = (await fetchChildIds(story.parent)).filter((id) => id !== story.id).sort((a, b) => a - b);
  const items = childIds.length ? await fetchWorkItems(childIds) : [];
  for (const item of items.sort((a, b) => a.id - b.id)) {
    if (String(item.fields['System.WorkItemType'] ?? '') !== 'User Story') continue;
    const sib = parseStory(item);
    if (storyKind(item, sib) !== 'action' || !sib.guid) continue;
    if (subject && subjectOf(sib) !== subject) continue;
    const node = index
      .elementById(sib.guid)
      .find((n) => n.elementName === 'Action' && same(n.sectionId, place.sectionId) && same(n.pageId, place.pageId) && same(n.specFile, place.specFile));
    if (!node) continue;
    const c = classifyAction(index, sib, sib.guid, node, pageFile, specRoot, []);
    take(c.kind, sib.id, sib.caption ?? sib.name);
  }
  return siblings;
}

// ── main ────────────────────────────────────────────────────────────────────

async function main(): Promise<number> {
  const storyId = Number(arg('story'));
  if (!Number.isInteger(storyId) || storyId <= 0) throw new Error('usage: resolve.ts --story <id> [--records <path>] [--out <dir>]');
  const recordsFile = path.resolve(arg('records') ?? path.join(ROOT, 'records.json'));
  const outDir = path.resolve(arg('out') ?? path.join(ROOT, 'runs'));
  const warnings: string[] = [];

  const [item] = await fetchWorkItems([storyId]);
  if (!item) throw new Error(`story ${storyId} not found in ADO`);
  const story = parseStory(item);
  const kindHint = storyKind(item, story);

  const result: ResolveResult = {
    storyId,
    title: story.title,
    kind: 'unsupported',
    kindReason: '',
    guid: lc(story.guid),
    dataFormId: lc(story.dataFormId),
    recordOperationId: lc(story.recordOperationId),
    page: null,
    tab: null,
    section: null,
    action: null,
    form: null,
    record: null,
    urls: null,
    siblings: { add: null, edit: null, delete: null },
    index: null,
    warnings,
  };

  const index = McpIndex.open();
  try {
    result.index = { dir: index.dir, lastIndexed: null, repoId: null };
    const specRoot = fs.existsSync(SPEC_ROOT) ? SPEC_ROOT : undefined;
    // Spec files are relative to the repo they were indexed from: prefer that repo's own checkout (the index's
    // repos table carries each source path, 2026-12-14 — e.g. infinity + products), fall back to CRM_SPEC_ROOT.
    const rootFor = (repoId: string | null | undefined): string | undefined => index.repoPath(repoId) ?? specRoot;
    if (!specRoot && index.repoRoots().size === 0) {
      warnings.push(`no spec checkout found: ${SPEC_ROOT} (CRM_SPEC_ROOT) is missing and the index names no existing repo path — kinds and section details come from the index only`);
    }

    if (!story.guid) {
      result.kindReason = 'the story description has no component ID (GUID)';
    } else if (kindHint === 'other') {
      result.kindReason = `story kind "${story.componentKind}" is not a tab, section or action`;
    } else {
      const expectedElement = kindHint === 'tab' ? 'Tab' : kindHint === 'section' ? 'Section' : 'Action';
      const nodes = index.elementById(story.guid).filter((n) => n.specType === 'PageDefinitionSpec' && n.pageId);
      const matching = nodes.filter((n) => n.elementName === expectedElement);
      const configPage = existingConfigPage(storyId);
      const [feature] = story.parent ? await fetchWorkItems([story.parent]) : [];
      const placementHints = {
        configPage,
        featureTitle: feature ? String(feature.fields['System.Title'] ?? '') : null,
        pageNameOf: (n: SpecNodeRow) => index.specByFile(n.specFile, n.repoId)?.name ?? null,
      };
      if (!matching.length) {
        result.kindReason = nodes.length
          ? `GUID ${story.guid} is a ${nodes.map((n) => n.elementName).join('/')} in the index, not a ${expectedElement}`
          : `GUID ${story.guid} is not in the index (${index.dbPath})`;
        // An element of a kind this verifier does not run (e.g. a SummarySection) may still be legacy-only: say
        // "deferred" rather than "unsupported" when its Visible= (or an ancestor's) carries a legacy flag.
        // The same GUID can sit on several pages: take the one the story is about (same scoring as below).
        const pageNode = nodes.length ? choosePlacement(nodes, story, warnings, placementHints) : undefined;
        const pageRoot = pageNode ? rootFor(pageNode.repoId) : undefined;
        const pageFile = pageNode && pageRoot ? path.join(pageRoot, pageNode.specFile) : undefined;
        if (pageNode && pageFile && fs.existsSync(pageFile)) {
          const legacy = legacyVisibility(pageFile, story.guid, legacyConditions(warnings));
          if (legacy?.notes.length) warnings.push(...legacy.notes);
          if (legacy?.hits.length) {
            const hit = legacy.hits[0];
            result.page = { id: lc(pageNode.pageId)!, caption: pageNode.pageCaption, specFile: pageNode.specFile };
            result.kind = 'legacy-only';
            result.kindReason = `legacy-only: '${hit.condition}' in the Visible= of ${hit.scope} — "${hit.expression}"${hit.reason ? ` — ${hit.reason}` : ''}`;
          }
        }
      } else {
        const conditions = legacyConditions(warnings);
        const legacyOnly = new Map<SpecNodeRow, boolean>();
        for (const candidate of matching) {
          const root = rootFor(candidate.repoId);
          const file = root ? path.join(root, candidate.specFile) : undefined;
          if (file && fs.existsSync(file)) {
            const check = legacyVisibility(file, story.guid, conditions, candidate.sectionId ?? undefined);
            if (check) legacyOnly.set(candidate, check.hits.length > 0);
          }
        }
        // A GUID reused by the old summary and current explorer section represents one webshell action.
        // Keep the live placement on THAT page; do not change the legacy expression evaluator.
        const currentPlacements = matching.filter((candidate) =>
          !legacyOnly.get(candidate) || !matching.some((other) =>
            candidate.repoId === other.repoId && same(candidate.pageId, other.pageId) && candidate.specFile === other.specFile && legacyOnly.get(other) === false,
          ),
        );
        if (currentPlacements.length < matching.length) warnings.push('reused component: selected the non-legacy placement on the same page instead of its legacy-only twin');
        const node = choosePlacement(currentPlacements, story, warnings, placementHints);
        const pageId = lc(node.pageId)!;
        const pageSpec = index.specByFile(node.specFile, node.repoId) ?? index.specById(pageId);
        result.index = { dir: index.dir, lastIndexed: node.lastIndexed, repoId: node.repoId };
        result.page = { id: pageId, caption: pageSpec?.name ?? node.pageCaption, specFile: node.specFile };

        const nodeRoot = rootFor(node.repoId);
        const pageFile = nodeRoot ? path.join(nodeRoot, node.specFile) : undefined;
        if (nodeRoot && pageFile && !fs.existsSync(pageFile)) warnings.push(`${node.specFile} is not in the checkout — kind decided from the index`);
        const diskFile = pageFile && fs.existsSync(pageFile) ? pageFile : undefined;
        const ctxTitle = titleContext(story.title);

        if (kindHint === 'tab') {
          result.kind = 'tab';
          result.kindReason = 'ComponentType.Tab';
          result.tab = { id: lc(node.elementId)!, caption: displayCaption(node.elementCaption, story.caption ?? story.name, 'tab', warnings) };
        } else {
          const tabId = lc(node.tabId);
          result.tab = tabId ? { id: tabId, caption: displayCaption(node.tabCaption, ctxTitle.tab, 'tab', warnings) } : null;
          if (!tabId) warnings.push('element is not inside a <Tab> (summary section?) — no tab id for the URLs');

          const sectionId = kindHint === 'section' ? lc(node.elementId)! : lc(node.sectionId);
          const sectionCaptionSpec = kindHint === 'section' ? node.elementCaption : node.sectionCaption;
          const sectionCaptionStory = kindHint === 'section' ? (story.caption ?? story.name) : ctxTitle.section;
          let classification: Classification | undefined;
          if (kindHint === 'action') {
            classification = classifyAction(index, story, story.guid, node, diskFile, nodeRoot, warnings);
            result.kind = classification.kind;
            result.kindReason = classification.reason;
            if (result.kind === 'delete') {
              const cap = classification.ctx?.action.caption || node.elementCaption || story.caption || story.name || '';
              if (!DELETE_CAPTION.test(cap)) {
                // Confirm / Reject / Clear status … prompt like a delete but are not one: read-only action parity.
                result.kind = 'action';
                result.kindReason = `record operation "${cap}" is not a delete — read-only action parity (component-parity-check)`;
              }
            }
            result.action = { id: lc(node.elementId)!, caption: classification.ctx?.action.caption || node.elementCaption || story.caption || null, execution: classification.execution, targetId: classification.targetId };
            result.dataFormId = classification.dataFormId ?? result.dataFormId;
            result.recordOperationId = classification.recordOperationId ?? result.recordOperationId;
          } else {
            result.kind = 'section';
            result.kindReason = 'ComponentType.Section';
          }

          if (sectionId) {
            const fromCtx = classification?.ctx?.section;
            const component = fromCtx ? { kind: fromCtx.kind, dataListId: lc(fromCtx.dataListId) } : index.sectionComponent(sectionId, node.specFile, node.repoId);
            result.section = {
              id: sectionId,
              caption: displayCaption(sectionCaptionSpec, sectionCaptionStory, 'section', warnings),
              kind: component?.kind ?? null,
              dataListId: component?.dataListId ? lc(component.dataListId) : null,
            };

          } else if (kindHint === 'action') {
            warnings.push('action is not inside a <Section>');
          }
        }

        if (result.dataFormId) {
          const spec = index.specById(result.dataFormId);
          result.form = { id: result.dataFormId, specFile: spec?.filePath ?? null, formHeader: spec?.rootAttributes.FormHeader ?? null };
          if (!spec) warnings.push(`data form ${result.dataFormId} is not in the index`);
        }
        if (result.recordOperationId && !index.specById(result.recordOperationId)) warnings.push(`record operation ${result.recordOperationId} is not in the index`);

        const records = loadRecords(recordsFile, warnings);
        // "story:<id>" entry (a story that needs a particular record, e.g. one with a prospect manager) → page
        // entry → "type:<context record type>" default → automatic pick from the local database.
        const contextType = (pageSpec?.rootAttributes.ContextRecordType ?? pageSpec?.rootAttributes.RecordType ?? '').trim();
        const storyRecord = records[`story:${storyId}`] ?? null;
        if (storyRecord) warnings.push(`record from the "story:${storyId}" entry of records.json (${storyRecord.label || storyRecord.id})`);
        result.record =
          storyRecord ??
          records[pageId] ??
          (contextType ? (records[`type:${contextType.toLowerCase()}`] ?? null) : null) ??
          (contextType ? autoPickRecord(contextType, pageId, result.page.caption, recordsFile, warnings) : null);
        if (!contextType && !result.record) {
          // An admin page (no ContextRecordType) opens WITHOUT a record: nothing to ask a person for (2026-12-14,
          // story 4207598 Attribute Categories). The empty id flows through the URLs and the parity generators.
          result.record = { id: '', label: 'no record — the page declares no ContextRecordType (opens without a record)' };
          warnings.push(`page ${pageId} declares no ContextRecordType — it opens without a record`);
        }
        result.urls = buildUrls(loadLocalCrm(warnings), pageId, result.record?.id ?? null, result.tab?.id ?? null);

        result.siblings = await resolveSiblings(index, story, result, { pageId, sectionId: result.section?.id ?? null, specFile: node.specFile }, diskFile, nodeRoot, warnings);
        // The lifecycle engine creates its own CHKTEST row with the section's Add and edits / deletes THAT row.
        // Without an Add in the same section (record-level edit forms such as "Edit prospect manager", or a
        // history list whose rows the product writes) there is nothing safe to write, so the story is verified
        // as read-only action parity: the form opens in both UIs and is cancelled / the prompt is declined.
        if ((result.kind === 'edit' || result.kind === 'delete') && result.siblings.add === null) {
          const was = result.kind;
          result.kind = 'action';
          result.kindReason = `${result.kindReason || was} — no Add action in this section, so the lifecycle cannot create its own row: read-only ${was} parity (form opened / prompt shown, then cancelled)`;
          warnings.push(`${was} without an Add sibling — verified read-only (component-parity-check); nothing is written`);
        } else if (result.kind === 'add' || result.kind === 'edit' || result.kind === 'delete') {
          // The lifecycle is add → edit → delete of one row: all three steps must exist as stories of the section
          // (an "Add" group of several constituency adds sharing one Delete and no Edit cannot run it).
          const missing = (['add', 'edit', 'delete'] as const).filter((k) => result.siblings[k] === null);
          if (missing.length) {
            const was = result.kind;
            result.kind = 'action';
            result.kindReason = `${result.kindReason || was} — the section has no ${missing.join(' / ')} action story, so the add → edit → delete lifecycle cannot run: read-only ${was} parity (form opened / prompt shown, then cancelled)`;
            warnings.push(`${was} without ${missing.join(' / ')} sibling(s) — verified read-only (component-parity-check); nothing is written`);
          }
        }
        // Legacy-only gate (same rule as the readiness evidence poster): a component whose Visible= (or an
        // ancestor's) can never be true in SKY UX — the expression is evaluated, not just matched (2026-12-13) —
        // has nothing to compare there: it is deferred, not verified.
        if (diskFile && story.guid) {
          const legacy = legacyVisibility(diskFile, story.guid, conditions, node.sectionId ?? undefined);
          if (legacy?.notes.length) warnings.push(...legacy.notes);
          if (legacy?.hits.length) {
            const hit = legacy.hits[0];
            result.kind = 'legacy-only';
            result.kindReason = `legacy-only: '${hit.condition}' in the Visible= of ${hit.scope} — "${hit.expression}"${hit.reason ? ` — ${hit.reason}` : ''}`;
          } else if (result.kind === 'tab') {
            // A sub-tab whose sections are all legacy-only shows nothing (the platform even drops the nested strip
            // when one sub-tab is left): deferred like its content, by the same team rule.
            const sub = subTabLegacyOnly(diskFile, story.guid, conditions);
            if (sub) {
              const hit = sub.hits[0];
              result.kind = 'legacy-only';
              result.kindReason = `legacy-only: every section of this sub-tab (${sub.sections}) is legacy — '${hit.condition}' in the Visible= of ${hit.scope} — "${hit.expression}"${hit.reason ? ` — ${hit.reason}` : ''}`;
            }
          }
        }
      }
    }
  } finally {
    index.close();
  }

  const runDir = path.join(outDir, String(storyId));
  fs.mkdirSync(runDir, { recursive: true });
  const outFile = path.join(runDir, 'resolve.json');
  fs.writeFileSync(outFile, `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify(result, null, 2));
  console.error(`wrote ${outFile}`);

  if (result.kind === 'unsupported') {
    console.error(`story ${storyId} is unsupported: ${result.kindReason}`);
    return EXIT_UNSUPPORTED;
  }
  if (result.kind === 'legacy-only') {
    console.error(`story ${storyId} is legacy-only (deferred): ${result.kindReason}`);
    return EXIT_LEGACY;
  }
  if (!result.record && result.page) {
    console.error(`add an entry for page ${result.page.id} (${result.page.caption ?? result.page.specFile}) to records.json`);
    return EXIT_NEEDS_RECORD;
  }
  return 0;
}

main()
  .then((code) => process.exit(code))
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
