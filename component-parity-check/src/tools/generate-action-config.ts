/**
 * Action config generator — action GUID + story + test record(s) → src/config/actions/generated/<key>.ts
 * (git-ignored, loaded by src/config/actions/index.ts).
 *
 *   npx tsx src/tools/generate-action-config.ts --guid <action guid> --story 4012345 --record <guid> [--page <page guid>] [--record-label "…"]
 *                                          [--negative <guid> --negative-label "…"] [--key x] [--force]
 *
 * From the owning PageDefinitionSpec: the page; the tab (and parent tab) and section the action lives
 * in, or its page action group; the placement (section toolbar / toolbar dropdown / row / page action);
 * the execution type with its ids (form, record operation + ShowPrompt, target page, report, query,
 * business process, CLR script); Visible= / Enabled= / DefaultAction; AllowsMultiSelect; post-action
 * events.
 *
 * Functional area tasks are not in page specs — write those configs by hand (placement
 * 'functional-area-task' + functionalArea id). Exit codes: 0 written (or already present) · 1 bad input /
 * not found · 2 the action sits in a section type SKY UX does not render.
 */
import fs from 'node:fs';
import path from 'node:path';

import { inPageScope, readFormDetails, SpecIndex } from '../../../form-lifecycle-check/src/tools/spec-index';
import type { ActionExecution, ActionPlacementKind, ActionTestConfig, SectionKind } from '../config/types';

import { KIND_OF, ancestor, arg, byId, camel, childEl, esc, existingConfig, generatedDir, fail, findInPageSpecs, firstChildEl, guidArg, kebab, resolveCaption, type El } from './spec-files';

const ACTIONS_DIR = path.join(__dirname, '..', 'config', 'actions');
const EXECUTIONS: ActionExecution[] = [
  'ShowAddDataForm',
  'ShowDataForm',
  'ExecuteRecordOperation',
  'ExecuteCLRAction',
  'ShowPage',
  'ShowReport',
  'StartBusinessProcess',
  'RunBusinessProcess',
  'BrowseQueryResults',
  'StartTaskWizard',
  'ExecuteCustomSectionMethod',
  'InvokeSectionModelAction',
  'ActionGroup',
];

type Found = Omit<ActionTestConfig, 'key' | 'title' | 'records' | 'action'> & {
  file: string;
  page: { id: string; name: string };
  action: Omit<ActionTestConfig['action'], 'storyId'>;
};

const lower = (v: string | null | undefined): string | undefined => (v ? v.toLowerCase() : undefined);

/**
 * True when the action's context is taken from the selected row (<ActionContext><SectionField>…) — or when
 * the spec gives no context at all (record operations on rows usually name the row's ID field). A
 * <PageContextID/> context means the action acts on the page's record: a section-toolbar button.
 */
function actsOnRow(exec: El | undefined): boolean {
  const ctx = exec ? childEl(exec, 'ActionContext') : undefined;
  if (!ctx) return true;
  if (childEl(ctx, 'SectionField')) return true;
  if (childEl(ctx, 'PageContextID') || childEl(ctx, 'PageContext')) return false;
  return true;
}

function describe(doc: Document, file: string, guid: string): Found | undefined {
  const scopeId = guidArg(process.argv.slice(2), 'scope');
  const matches = (Array.from(doc.getElementsByTagName('*')) as unknown as El[]).filter(
    (el) => el.localName === 'Action' && lower(el.getAttribute('ID')) === guid && inPageScope(el, scopeId),
  );
  if (matches.length > 1) {
    const pageId = guidArg(process.argv.slice(2), 'page');
    if (pageId && lower(doc.documentElement.getAttribute('ID')) !== pageId) return undefined;
    fail(`action ${guid} has several placements in ${file} — pass --scope <section guid>`);
  }
  const action = matches[0];
  if (!action) return undefined;
  const root = doc.documentElement as unknown as El;

  const exec = Array.from(action.childNodes).find((n) => n.nodeType === 1 && EXECUTIONS.includes((n as El).localName as ActionExecution)) as El | undefined;
  const execution = (exec?.localName ?? 'ActionGroup') as ActionExecution;
  const script = exec ? childEl(exec, 'ScriptIdentifier') : undefined;
  const postEvents = exec ? childEl(exec, 'PostActionEvent') : undefined;
  const multi = exec ? childEl(exec, 'AllowsMultiSelect') : undefined;

  const groupAction = ancestor(action, 'Action'); // item of an action group (Add ▾ → Address)
  const pageGroup = ancestor(action, 'PageActionGroup');
  const section = ancestor(action, 'Section');
  const summary = ancestor(action, 'SummarySection') ?? ancestor(action, 'ExplorerBarSection');
  const owner = section ?? summary;
  const onSummary = !section && !!summary;
  const tab = ancestor(action, 'Tab');
  const parentTab = tab ? ancestor(tab, 'Tab') : undefined;

  let sectionInfo: ActionTestConfig['section'];
  if (section) {
    const contentName = Object.keys(KIND_OF).find((k) => childEl(section, k));
    if (!contentName) fail(`action ${guid} is in a ${firstChildEl(section)?.localName ?? 'unknown'} section — SKY UX does not render that section type; nothing to test`, 2);
    const resolved = resolveCaption(section.getAttribute('Caption') ?? '', file);
    sectionInfo = {
      id: lower(section.getAttribute('ID'))!,
      caption: resolved.caption,
      ...(resolved.dynamic ? { captionMatch: 'prefix' as const } : {}),
      ...(section.getAttribute('Visible') ? { visible: section.getAttribute('Visible')! } : {}),
      kind: KIND_OF[contentName].kind as SectionKind,
    };
  }

  let kind: ActionPlacementKind;
  let groupCaption: string | undefined;
  if (onSummary) {
    kind = 'summary-section';
  } else if (pageGroup && !section) {
    kind = 'page-action';
    groupCaption = pageGroup.getAttribute('Caption') ?? undefined;
  } else if (groupAction) {
    kind = 'section-group';
    groupCaption = groupAction.getAttribute('Caption') ?? undefined;
  } else if (sectionInfo && (sectionInfo.kind === 'data-list' || sectionInfo.kind === 'list-builder') && action.getAttribute('LinkFieldID')) {
    // LinkFieldID: the action IS the link in that column of the row (e.g. "Go to fundraiser" on the Name cell).
    kind = 'row-link';
  } else if (sectionInfo && sectionInfo.kind === 'data-form' && action.getAttribute('LinkFieldID')) {
    // "LINKED ACTIONS" of a view form: the action is the link rendered on that form field (its label, e.g.
    // "Nonprofit affiliations:" on the Affiliations summary), not a toolbar button.
    kind = 'form-link';
  } else if (sectionInfo && (sectionInfo.kind === 'data-list' || sectionInfo.kind === 'list-builder') && execution !== 'ShowAddDataForm' && actsOnRow(exec)) {
    // In a grid section an action whose context comes from the selected row (<ActionContext><SectionField>)
    // is a row action (SKY: row context menu); one that takes the page context (<PageContextID/>) is a
    // section-toolbar button even though it sits in a grid section ("Edit prospect manager").
    kind = 'row';
  } else {
    kind = 'section-toolbar';
  }

  const tabRef = (t: El | undefined): ActionTestConfig['tab'] => (t ? { id: lower(t.getAttribute('ID'))!, caption: t.getAttribute('Caption') ?? '' } : undefined);
  // An expression caption ("=String.Format(Globals.GetResourceString("View_all"), count)") renders as the resource
  // text with its placeholders filled in; the static part before the first placeholder is matched as a prefix.
  const rawCaption = resolveCaption(action.getAttribute('Caption') ?? '', file);
  const captionText = { caption: rawCaption.caption.replace(/\s*\{\d+\}.*$/, '').trim(), dynamic: rawCaption.dynamic };
  // ShowPage with a TabID lands on that tab; on the SAME page that is a tab switch, which the spec must observe.
  const targetTabId = exec?.getAttribute('TabID');
  const targetTabEl = targetTabId ? byId(doc, 'Tab', targetTabId) : undefined;
  const targetTabCaption = targetTabEl ? resolveCaption(targetTabEl.getAttribute('Caption') ?? '', file) : undefined;
  const targetTab = targetTabId
    ? { id: targetTabId.toLowerCase(), caption: targetTabCaption?.caption ?? '', ...(targetTabCaption?.dynamic ? { captionMatch: 'prefix' as const } : {}) }
    : undefined;
  // ShowPage with a SectionID (view-form "linked actions"): on the same page and tab the only visible effect is
  // that section being shown, so the spec checks it instead of expecting a navigation.
  const targetSectionId = exec?.getAttribute('SectionID');
  const targetSectionEl = targetSectionId ? byId(doc, 'Section', targetSectionId) : undefined;
  const targetSectionCaption = targetSectionEl ? resolveCaption(targetSectionEl.getAttribute('Caption') ?? '', file) : undefined;
  const targetSection = targetSectionId
    ? { id: targetSectionId.toLowerCase(), caption: targetSectionCaption?.caption ?? '', ...(targetSectionCaption?.dynamic ? { captionMatch: 'prefix' as const } : {}) }
    : undefined;
  const linkField = action.getAttribute('LinkFieldID') ?? undefined;
  let fieldCaption: string | undefined;
  if (onSummary && linkField) {
    let catalog = path.dirname(file);
    while (!/\.Catalog$/i.test(catalog) && path.dirname(catalog) !== catalog) catalog = path.dirname(catalog);
    const formId = lower(childEl(summary!, 'DataForm')?.getAttribute('ID'));
    if (formId && /\.Catalog$/i.test(catalog)) {
      const head = SpecIndex.build(path.dirname(catalog)).byFormId.get(formId);
      if (head) fieldCaption = readFormDetails(head).fieldInfo.find((field) => field.fieldId.toLowerCase() === linkField.toLowerCase())?.caption;
    }
  }
  return {
    file,
    page: { id: lower(root.getAttribute('ID'))!, name: root.getAttribute('Name') ?? path.basename(file, '.Page.xml') },
    parentTab: tabRef(parentTab),
    tab: tabRef(tab),
    section: sectionInfo,
    placement: {
      kind,
      groupCaption,
      ...(owner ? { scopeId: lower(owner.getAttribute('ID')) } : {}),
      ...(kind === 'row-link' || kind === 'form-link' || onSummary ? { linkField } : {}),
      ...(fieldCaption ? { fieldCaption } : {}),
    },
    action: {
      id: guid,
      caption: captionText.caption,
      ...(captionText.dynamic ? { captionMatch: 'prefix' as const } : {}),
      execution,
      ...(targetTab ? { targetTab } : {}),
      ...(targetSection ? { targetSection } : {}),
      dataFormId: lower(exec?.getAttribute('DataFormID')),
      recordOperationId: lower(exec?.getAttribute('RecordOperationID')),
      showPrompt: execution === 'ExecuteRecordOperation' ? !/^false$/i.test(exec?.getAttribute('ShowPrompt') ?? 'true') : undefined,
      targetPageId: lower(exec?.getAttribute('PageID')),
      reportId: lower(exec?.getAttribute('ReportID')),
      queryId: lower(exec?.getAttribute('QueryID')),
      businessProcessId: lower(exec?.getAttribute('BusinessProcessID')),
      clrScript: script?.getAttribute('Url') ?? script?.getAttribute('ObjectName') ?? undefined,
      visible: action.getAttribute('Visible') ?? undefined,
      enabled: action.getAttribute('Enabled') ?? undefined,
      defaultAction: action.getAttribute('DefaultAction') ?? undefined,
      multiSelect: multi ? !/^false$/i.test((multi.textContent ?? '').trim() || 'true') : undefined,
      postActionEvents: postEvents ? Array.from(postEvents.childNodes).filter((n) => n.nodeType === 1).map((n) => (n as El).localName ?? '') : undefined,
    },
  };
}

function main(): void {
  const argv = process.argv.slice(2);
  const guid = guidArg(argv, 'guid');
  const story = Number(arg(argv, 'story'));
  const record = guidArg(argv, 'record');
  const negative = guidArg(argv, 'negative');
  if (!guid) fail('--guid <action guid> is required');
  if (!Number.isFinite(story) || story <= 0) fail('--story <ADO story id> is required');
  const recordless = argv.includes('--recordless');
  if (!record && !recordless) fail('--record <test record guid> is required (the page context record), or --recordless for a page that opens without a record (no ContextRecordType)');
  const force = argv.includes('--force');

  const existing = existingConfig(ACTIONS_DIR, story);
  if (existing && !force) {
    console.log(`= story ${story} already configured in src/config/actions/${existing.file}`);
    console.log(`KEY=${existing.key}`);
    return;
  }

  const { found, files } = findInPageSpecs<Found>(guid!, (doc, file) => describe(doc, file, guid!));
  if (!found) {
    fail(`no PageDefinitionSpec defines an Action with ID ${guid} (${files} page file(s) only reference it). Functional area tasks: write src/config/actions/<key>.ts by hand (placement 'functional-area-task', functionalArea id).`);
  }
  const f = found!;
  const a = f.action;
  const isExpr = (s: string | undefined): boolean => !s || s.trim().startsWith('=');
  // Row-dependent only when the rule reads the ROW's fields (`Fields!X`); `Page.Fields!X` is the page record's
  // field and holds for every row, so no row has to be picked.
  const rowConditional = (f.placement.kind === 'row' || f.placement.kind === 'row-link') && /(^|[^.\w])Fields!/i.test(a.visible ?? '');
  // The common row rule `Fields!NAME="Household Mosaic"` names the row's cell text itself — no person needed.
  const rowValue = rowConditional ? (a.visible ?? '').match(/(?:^|[^.\w])Fields!\w+\s*=\s*(?:&quot;|")([^"&]+)(?:&quot;|")/i)?.[1] : undefined;

  const where = f.section ? f.section.caption : f.placement.groupCaption ?? 'page';
  // An expression caption gives no name: use the action's GUID prefix so two such actions in one section never
  // share a file.
  let key = arg(argv, 'key') ?? kebab(`${f.page.name}-${isExpr(where) ? `${guid!.slice(0, 8)}` : where}-${isExpr(a.caption) ? `action-${guid!.slice(0, 8)}` : a.caption}`);
  let file = path.join(generatedDir(ACTIONS_DIR), `${key}.ts`);
  // Several actions can share a caption outside any section ("Edit" on the page summary for Address, Phone, …):
  // a file that belongs to ANOTHER story gets out of the way by a GUID suffix on this one's key.
  if (fs.existsSync(file) && !arg(argv, 'key') && !new RegExp(`storyId:\\s*${story}\\b`).test(fs.readFileSync(file, 'utf8'))) {
    key = `${key}-${guid!.slice(0, 8)}`;
    file = path.join(generatedDir(ACTIONS_DIR), `${key}.ts`);
  }
  if (fs.existsSync(file) && !force) fail(`${path.relative(process.cwd(), file)} exists — pass --force to overwrite`);

  const ident = camel(key);
  const todo = (what: string): string => ` // TODO: ${what} is an expression or empty — set it as rendered on screen`;
  const opt = (name: string, v: string | boolean | undefined): string[] => (v === undefined || v === '' ? [] : [`    ${name}: ${typeof v === 'boolean' ? v : `'${esc(v)}'`},`]);
  const lines = [
    `import type { ActionTestConfig } from '../../types';`,
    ``,
    `/**`,
    ` * Generated by src/tools/generate-action-config.ts from ${path.basename(f.file)}.`,
    ` * Review the TODOs before the first run.`,
    ` */`,
    `export const ${ident}: ActionTestConfig = {`,
    `  key: '${esc(key)}',`,
    `  title: '${esc(`${f.page.name} — ${where} — ${a.caption}`)}',`,
    `  specFile: '${esc(path.basename(f.file))}',`,
    `  page: { id: '${f.page.id}', name: '${esc(f.page.name)}' },`,
    `  records: {`,
    `    positive: { id: '${record ?? ''}', label: '${esc(arg(argv, 'record-label') ?? record ?? 'no record (the page opens without one)')}' },`,
    ...(negative ? [`    negative: { id: '${negative}', label: '${esc(arg(argv, 'negative-label') ?? negative)}' },`] : []),
    `  },`,
    ...(f.parentTab ? [`  parentTab: { id: '${f.parentTab.id}', caption: '${esc(String(f.parentTab.caption))}' },${isExpr(String(f.parentTab.caption)) ? todo('the parent tab caption') : ''}`] : []),
    ...(f.tab ? [`  tab: { id: '${f.tab.id}', caption: '${esc(String(f.tab.caption))}' },${isExpr(String(f.tab.caption)) ? todo('the tab caption') : ''}`] : []),
    ...(f.section
      ? [
          `  section: { id: '${f.section.id}', caption: '${esc(f.section.caption)}',${f.section.captionMatch ? ` captionMatch: '${f.section.captionMatch}',` : ''}${f.section.visible ? ` visible: '${esc(f.section.visible)}',` : ''} kind: '${f.section.kind}' },${isExpr(f.section.caption) ? todo('the section caption') : ''}`,
        ]
      : []),
    `  placement: {`,
    `    kind: '${f.placement.kind}',`,
    ...opt('groupCaption', f.placement.groupCaption),
    ...opt('scopeId', f.placement.scopeId),
    ...(f.placement.kind === 'row' || f.placement.kind === 'row-link'
      ? [
          rowValue
            ? `    rowMatch: { cellText: '${esc(rowValue)}' }, // the row the Visible= rule names: ${esc(a.visible!)}`
            : `    rowMatch: { first: true },${rowConditional ? ` // TODO: Visible ${esc(a.visible!)} — pick a row where it is true (cellText)` : ''}`,
        ]
      : []),
    ...opt('linkField', f.placement.linkField),
    ...opt('fieldCaption', f.placement.fieldCaption),
    ...(rowConditional ? [`    // negativeRowMatch: { cellText: '…' }, // a row where it is false — the action must be absent`] : []),
    `  },`,
    `  action: {`,
    `    id: '${a.id}',`,
    `    storyId: ${story},`,
    // A row link / form link is found by its cell or label, never by its caption, so an expression caption there
    // (the cell value, "=Fields!ConstituentcyTypeCode") needs no one to fill it in.
    `    caption: '${esc(a.caption)}',${isExpr(a.caption) ? (f.placement.kind === 'row-link' || f.placement.kind === 'form-link' ? ' // the link text is the cell value; the link is located by its field, not by this caption' : todo('the action caption')) : ''}`,
    ...(a.captionMatch ? [`    captionMatch: '${a.captionMatch}', // the spec caption is an expression — the static part is matched as a prefix`] : []),
    `    execution: '${a.execution}',`,
    ...(a.targetTab ? [`    targetTab: { id: '${a.targetTab.id}', caption: '${esc(a.targetTab.caption)}'${a.targetTab.captionMatch ? `, captionMatch: 'prefix'` : ''} },`] : []),
    ...(a.targetSection ? [`    targetSection: { id: '${a.targetSection.id}', caption: '${esc(a.targetSection.caption)}'${a.targetSection.captionMatch ? `, captionMatch: 'prefix'` : ''} },`] : []),
    ...opt('dataFormId', a.dataFormId),
    ...opt('recordOperationId', a.recordOperationId),
    ...opt('showPrompt', a.showPrompt),
    ...opt('targetPageId', a.targetPageId),
    ...opt('reportId', a.reportId),
    ...opt('queryId', a.queryId),
    ...opt('businessProcessId', a.businessProcessId),
    ...opt('clrScript', a.clrScript),
    ...opt('visible', a.visible),
    ...opt('enabled', a.enabled),
    ...opt('defaultAction', a.defaultAction),
    ...opt('multiSelect', a.multiSelect),
    ...(a.postActionEvents?.length ? [`    postActionEvents: [${a.postActionEvents.map((e) => `'${e}'`).join(', ')}],`] : []),
    `  },`,
    `};`,
    ``,
  ];
  fs.writeFileSync(file, lines.join('\n'));

  const trail = [f.page.name, f.parentTab?.caption, f.tab?.caption, f.section?.caption, f.placement.kind === 'summary-section' ? 'page summary' : undefined, f.placement.groupCaption, a.caption];
  console.log(`✓ ${path.relative(process.cwd(), file)} — ${trail.filter((s) => s && String(s).trim()).join(' › ')}`);
  console.log(`  ${a.execution} · placement ${f.placement.kind}${a.visible ? ` · Visible ${a.visible}` : ''}${a.enabled ? ` · Enabled ${a.enabled}` : ''}`);
  if (rowConditional && !rowValue) console.log('! row-dependent Visible= — set rowMatch (and negativeRowMatch) to the row types before running');
  if (rowValue) console.log(`! row-dependent Visible= — rowMatch set to the row it names ("${rowValue}"); the action is reported hidden when no such row exists for the record`);
  if (a.visible && !rowConditional && !negative) console.log('! the action has a Visible= condition — pass --negative <record> (condition false) to test that it hides');
  if (['ExecuteCustomSectionMethod', 'InvokeSectionModelAction'].includes(a.execution)) console.log('! custom section code — the test checks it is shown and enabled but does not invoke it');
  if (f.placement.kind === 'summary-section') console.log('! summary / explorer action — located by its linked field; classic reveals hover controls only when needed');
  console.log(`KEY=${key}`);
}

main();
