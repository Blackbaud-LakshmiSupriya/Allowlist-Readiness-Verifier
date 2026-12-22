/**
 * Per-spec-type ADO comment formats. Each template receives the manifest plus the
 * already-uploaded ADO attachment URLs and returns the comment HTML — nothing is
 * written to disk except inside the throwaway temp run folder.
 */

export type SpecType = 'action' | 'form' | 'section' | 'tab';

export interface Manifest {
  story?: number;
  specType: SpecType;
  name: string;
  guid?: string;
  record: { id: string; label: string } | null;
  navClassic: string[];
  navSkyux: string[];
  /** Forms only: tabs → sections → fields pulled from the spec XML. */
  toc?: { tab: string; section: string; fields: { caption: string; fieldId: string }[] }[];
  /** Actions only: what happens on invoke (confirmation form, direct save, …). */
  actionBehaviour?: string;
  /** Sections/tabs: parent page / tab context. */
  parentContext?: string;
  /** Manual classic ↔ SKY UX parity observations the automated checklist does not cover. */
  findings?: { area: string; classic: string; skyux: string; severity?: 'info' | 'minor' | 'major'; graphical?: boolean }[];
  /** Phases deliberately skipped this run, with the reason shown on the story. */
  skippedPhases?: { phase: number; reason: string }[];
  /** Tag gate: the story or its parent carries a config.json → skip.tags tag, so it is not tested. */
  skip?: { tags: string[]; matches: { tag: string; source: string; id: number; title: string }[] };
  /** Results of the spec-type checklist run (form-lifecycle-check), recorded before posting. */
  testResults?: {
    mode: 'safe' | 'deep';
    /** WARN / N/A come from readiness-verdict's runners (soft findings and checks that do not apply in one UI). */
    checks: { name: string; status: 'PASS' | 'FAIL' | 'BLOCKED' | 'WARN' | 'N/A'; ui: 'classic' | 'new-ui'; detail?: string }[];
  };
  /** Human captions of where the component lives — used for the Part 1 summary lines. */
  component?: { caption?: string; page?: string; tab?: string; section?: string };
  /** Part 1 for section / tab / action: up to 2 summary lines (overrides the generated ones). */
  intro?: string[];
  /** Part 1 for forms: the checklist table (rows supplied per form). */
  formChecklist?: { item: string; classic?: string; skyux?: string }[];
  /** Part 3: generic steps describing the test data created in Phase 2 (no ids). */
  dataSetup?: string[];
}

const steps = (nav: string[]) =>
  `<ol>${nav.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>`;

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const renderSnips = (classicUrl: string, skyuxUrl: string) =>
  `<table><tr><th>Classic webshell</th><th>SKY UX</th></tr>` +
  `<tr><td>${classicUrl ? `<img src="${classicUrl}" alt="classic" width="480" />` : 'Not captured'}</td>` +
  `<td>${skyuxUrl ? `<img src="${skyuxUrl}" alt="skyux" width="480" />` : 'Not captured'}</td></tr></table>`;

const header = (m: Manifest, kindLabel: string) =>
  `<h3>${kindLabel} evidence — ${esc(m.name)}</h3>`;

const GUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

/** Part 3 must stay generic: no GUIDs, URLs or ?query strings — only what a person clicks. */
export function genericStep(s: string): string {
  return s
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\/pages\/\S+/gi, '')
    .replace(/\(\s*(page|record|tab|section|spec)?\s*id\s*[:=]?\s*[0-9a-f-]{36}\s*\)/gi, '')
    .replace(/\b(page|record|tab)?id\s*[:=]\s*[0-9a-f-]{36}/gi, '')
    .replace(GUID, '')
    .replace(/"?\b\d{1,3}-\d{6,}\b"?/g, '') // constituent / record lookup ids, e.g. 8-10000012
    .replace(/\(\s*\)/g, '')
    .replace(/\(\s*,\s*/g, '(')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.;:)])/g, '$1')
    .trim()
    .replace(/^[^A-Za-z0-9"]*$|^.*:\s*$/, ''); // nothing left, or only a dangling "label:" after stripping
}

/** PART 1 — section / tab / action: two plain-language lines; form: the checklist table. */
const introLines = (m: Manifest): string[] => {
  if (m.intro?.length) return m.intro.slice(0, 2);
  const c = m.component ?? {};
  const name = c.caption ? `"${c.caption}"` : 'This component';
  const where = [c.section && `the "${c.section}" section`, c.tab && `the "${c.tab}" tab`, c.page && `the ${c.page}`]
    .filter(Boolean)
    .join(' on ');
  const at = where ? ` on ${where}` : '';
  // "Verified" only when the automated checklist actually ran; otherwise these are side-by-side captures.
  const verified = !!m.testResults?.checks?.length;
  const behaviour = m.actionBehaviour ? m.actionBehaviour.replace(/\.$/, '') : 'Opens the expected form or confirmation';
  switch (m.specType) {
    case 'section':
      return [
        `${name} is a section${at}.`,
        verified
          ? 'Verified it renders with its caption and expected fields / columns in both classic and SKY UX, with its data request succeeding and no console errors.'
          : 'Captured in classic and SKY UX with the section loaded for a record that has data — compare the snips below.',
      ];
    case 'tab':
      return [
        `${name} is a tab${at}.`,
        verified
          ? 'Verified it is shown and can be opened in both classic and SKY UX, hosts its sections, and stays hidden where its visibility condition is not met.'
          : 'Captured in classic and SKY UX with the tab opened for a record where it is visible — compare the snips below.',
      ];
    case 'action':
      return [
        `${name} is an action${at}.`,
        verified
          ? `Verified in both classic and SKY UX (read-only, nothing saved): ${behaviour.replace(/^./, (x) => x.toLowerCase())}.`
          : `${behaviour}. Captured in classic and SKY UX (read-only, nothing saved) — compare the snips below.`,
      ];
    case 'form':
      return [
        `${name} opens a form${at}.`,
        verified
          ? `Verified as a form in both classic and SKY UX (read-only, nothing saved): ${behaviour.replace(/^./, (x) => x.toLowerCase())}; the open form's fields, submits and service calls were exercised.`
          : `${behaviour}. Captured in classic and SKY UX (read-only, nothing saved) — compare the snips below.`,
      ];
    default:
      return [];
  }
};

const part1 = (m: Manifest) => {
  // The lifecycle checklist table renders only when rows were supplied; an action that OPENS a form is
  // presented as a form but keeps the summary-line intro (it has no lifecycle checklist).
  if (m.specType === 'form' && m.formChecklist?.length) {
    const rows = m.formChecklist
      .map((r) => `<tr><td>${esc(r.item)}</td><td>${esc(r.classic ?? '')}</td><td>${esc(r.skyux ?? '')}</td></tr>`)
      .join('');
    return `<h4>Checklist</h4><table><tr><th>Check</th><th>Classic</th><th>SKY UX</th></tr>${rows}</table>`;
  }
  return `<h4>Summary</h4>${introLines(m).map((l) => `<p>${esc(l)}</p>`).join('')}`;
};

/** PART 2 — classic and SKY UX snips side by side. */
const part2 = (classicUrl: string, skyuxUrl: string) => `<h4>Classic vs SKY UX</h4>${renderSnips(classicUrl, skyuxUrl)}`;

/** PART 3 — generic navigation workflow for both UIs, plus how the test data was created (if it was). */
const part3 = (m: Manifest) => {
  const clean = (nav: string[]) => nav.map(genericStep).filter(Boolean);
  const classic = clean(m.navClassic);
  const skyux = clean(m.navSkyux);
  const same = classic.length === skyux.length && classic.every((s, i) => s === skyux[i]);
  return (
    `<h4>How to get there</h4>` +
    (m.dataSetup?.length
      ? `<p><b>Test data created for this check</b></p>${steps(m.dataSetup.map(genericStep).filter(Boolean))}`
      : '') +
    (same
      ? `<p><b>Classic and SKY UX</b></p>${steps(classic)}`
      : `<p><b>Classic</b></p>${steps(classic)}` + `<p><b>SKY UX</b></p>${steps(skyux)}`)
  );
};

/**
 * Testing methodology per spec type — mirrors what form-lifecycle-check actually verifies
 * (form-lifecycle-check form-lifecycle.spec.ts; component-parity-check section-parity.spec.ts and
 * tab-parity.spec.ts) so the
 * ADO comment tells the reviewer exactly how this component kind is validated.
 */
export const methodologies: Record<SpecType, string[]> = {
  tab: [
    'Read-only run (write blocker on); SKY UX run with the feature filter bypassed',
    'Visible= condition: tab is shown for the test record; absent for the negative record (when configured)',
    'Clicking the tab selects it; a direct link (URL tab id) opens it',
    'At least one section on the tab (and its sub-tabs) renders content — the SKY UX "Under construction" placeholder does not count',
    'Classic vs SKY UX compared: tab caption, position among visible tabs, sections on the tab (set + order), sections with content in SKY UX',
    'Console stays clean during activation',
  ],
  section: [
    'Read-only run (write blocker on); SKY UX run with the feature filter bypassed',
    'Section renders under its tab with its caption — not the SKY UX "Under construction" placeholder',
    'Section data load call → 200 and no load-error banner',
    'Grid sections: columns match the data list definition, hidden output fields stay hidden',
    'Grid sections: rendered row count and caption count match the server response; sampled cell values found in the server response',
    'Form sections (view form / UI widget): label → value pairs render',
    'Classic vs SKY UX compared: caption, columns + order, record count, row values, default order, groups, row actions, toolbar actions, filter form fields, form values',
    'Console stays clean while the section loads',
  ],
  action: [
    'Read-only run: write blocker on, forms cancelled, confirmations declined; SKY UX run with the feature filter bypassed',
    'Action found where the spec places it (section toolbar, toolbar dropdown, row menu, page action group, page summary, functional area task)',
    'Visible= / Enabled=: shown and enabled for the test record or row; absent for the negative record or row (when configured)',
    'Invoking it does what its type says: opens the form, asks for confirmation, navigates to the target page, opens the report, or issues the operation request (blocked)',
    'Form session / record operation request carries the expected form or operation id',
    'Cancel or No: dialog closes and no save or execute request is issued; DefaultAction: double-clicking the row does the same',
    'Classic vs SKY UX compared: actions alongside + order, enabled state, outcome, form title, ordered fields, default values, confirmation text + buttons, service calls with ids, custom JS vs SKY UX form module',
  ],
  form: [
    'SAFE mode: open → inspect → cancel only',
    'DEEP lifecycle: Add → Edit → Delete on a row the test creates itself',
    'Open: session calls + ordered field inventory (labels, types, required markers, tabs) + dialog a11y',
    'Empty save and invalid save must be rejected — messages + flagged fields captured',
    'Save: keyboard-only fill, Save via Enter, confirmFormSession response captured, new row visible',
    'Edit: pre-fill round-trip check, then keyboard fill + save',
    'Delete: confirmation accepted, row count back to baseline (guard)',
    'All structured evidence (calls, ids, responses, fields, messages) compared across classic and SKY UX',
  ],
};


/**
 * The team's testing checklist, in human words — each row names what is proven, fed by the matching
 * automated checks. `kinds` limits a row to the spec types it applies to; a story's comment shows only
 * its own kind's rows (plus the shared ones). First matching row wins, so order matters.
 */
const CHECKLIST_ITEMS: { item: string; kinds: SpecType[]; match: RegExp }[] = [
  // Shared
  { item: 'Page opens for the test record', kinds: ['action', 'form', 'section', 'tab'], match: /\bloads\b/i },
  { item: 'No new errors in the browser console', kinds: ['action', 'form', 'section', 'tab'], match: /console/i },
  { item: 'The action/operation sends the correct ID to the server', kinds: ['action', 'form'], match: /record operation|carries actionid/i },
  { item: 'The form opens with the correct form ID (DataFormInstanceId)', kinds: ['action', 'form'], match: /form session for form|createdataformsession carries/i },
  // Tab
  { item: 'Tab visibility conditions work — shown when the rule is true, hidden when it is false', kinds: ['tab'], match: /tab is shown for the record|tab is absent for/i },
  { item: 'Tab opens from a click and from a direct link, and the URL reflects it', kinds: ['tab'], match: /clicking the tab|direct link opens|url reflects/i },
  { item: 'Sub-tabs open correctly', kinds: ['tab'], match: /sub-tab/i },
  { item: 'Tab shows real content, not "Under construction" placeholders', kinds: ['tab'], match: /at least one section on the tab|placeholder/i },
  // Section
  { item: 'Section appears with the right caption and real content', kinds: ['section'], match: /renders with its caption|section content is rendered|hosting the section/i },
  { item: 'Section data loads without errors', kinds: ['section'], match: /section data load call|no section load error/i },
  { item: 'Section shows exactly the data the server returned (columns, rows, values)', kinds: ['section'], match: /columns|hidden output|rows match|cell values|repeater|count in the caption|fields render/i },
  { item: 'Empty section shows a friendly "no data" message', kinds: ['section'], match: /empty list|empty-state/i },
  { item: 'Filter form UI and functionality (fields present; filtering works)', kinds: ['section'], match: /filter form/i },
  { item: 'Toolbar and row actions are recorded and compared', kinds: ['section', 'action', 'form'], match: /toolbar action|row action|actions alongside/i },
  // Action
  { item: 'Action visibility conditions work — shown where the spec places it, hidden when the rule is false', kinds: ['action', 'form'], match: /action ".*" is shown|action is absent for|section ".*" is shown/i },
  { item: 'Action is enabled/disabled as the spec says', kinds: ['action', 'form'], match: /action is enabled|action is disabled/i },
  { item: 'Clicking the action does what it is supposed to', kinds: ['action', 'form'], match: /invoking the action/i },
  { item: 'Nothing is saved during testing (Cancel / No / blocked requests)', kinds: ['action', 'form'], match: /cancel closes|declining the confirmation|request was blocked/i },
  { item: 'Navigation lands on the right page, tab, section or report', kinds: ['action', 'form'], match: /lands on|opened window shows the report|shows the "/i },
  { item: 'Double-clicking the row runs the same default action', kinds: ['action', 'form'], match: /double-click/i },
  { item: 'The form opens with the expected title', kinds: ['action', 'form'], match: /form title is/i },
  // Form (the add → edit → delete lifecycle)
  { item: 'The form opens from its action with the expected title', kinds: ['form'], match: /opens "/i },
  { item: 'All fields appear with the right labels, types and required markers', kinds: ['form'], match: /form fields \(ordered\)|form tabs|: enter /i },
  { item: 'Saving the form without altering any values is rejected / blocked (nothing written)', kinds: ['action', 'form'], match: /empty save|without altering/i },
  { item: 'Saving invalid values is rejected', kinds: ['action', 'form'], match: /invalid/i },
  { item: 'Error handling and messaging flag the right fields', kinds: ['action', 'form'], match: /validation|flags the required|rejected — dialog stays open|error handling/i },
  { item: 'A valid save goes through and the new row appears', kinds: ['form'], match: /save closes the dialog|save post|post-save|appears; row count|probe form closed/i },
  { item: 'Edit shows the saved values and saves changes (round-trip)', kinds: ['form'], match: /pre-filled|row actions on the created/i },
  { item: 'Delete asks for confirmation and removes the row', kinds: ['form'], match: /prompt "|delete "/i },
  { item: 'After add → edit → delete the data is back to its baseline', kinds: ['form'], match: /integrity|baseline|leftover/i },
  // Shared API / custom JS / accessibility
  { item: 'Request payloads inspected and compared', kinds: ['action', 'form'], match: /request body|perform request|createdataformsession request|payload/i },
  { item: 'Number of API calls validated (no duplicates)', kinds: ['action', 'form', 'section', 'tab'], match: /duplicate service calls|service calls/i },
  { item: 'Server responses verified — WebShell', kinds: ['action', 'form', 'section', 'tab'], match: /webshell|data load call|action-metadata response|output definition/i },
  { item: 'Server responses verified — UIModelingService', kinds: ['action', 'form'], match: /uimodelingservice|createdataformsession response|response body|confirmformsession/i },
  { item: 'Custom script (customJS) exists in classic and loads in SKY UX', kinds: ['action', 'form', 'section'], match: /custom js/i },
  { item: 'Accessibility — WCAG audit (focus, labels, roles, contrast)', kinds: ['action', 'form', 'section', 'tab'], match: /accessib|a11y|wcag|keyboard/i },
];

/** Results of the actual form-lifecycle-check run — the comment is a report, not a promise. */
const resultsBlock = (m: Manifest) => {
  const r = m.testResults;
  // No checklist run (e.g. Phase 4 skipped): show nothing — the evidence speaks for itself.
  if (!r) return '';
  // The table below SUMMARISES the checks per checklist item, so a raw check count would not add up —
  // the heading carries only the overall outcome.
  const overall = r.checks.some((c) => c.status === 'FAIL')
    ? '❌ FAIL'
    : r.checks.some((c) => c.status === 'WARN' || c.status === 'BLOCKED')
      ? '✅ PASS (with warnings — see Comments)'
      : '✅ PASS';
  // Natural wording: the engineer-facing check codes (C1, T4, L11, …) stay in results.json / verdict.md.
  const natural = (name: string) => name.replace(/^[A-Z]{1,2}\d{0,2}\s+/, '');
  const icon = (s: string) => (s === 'PASS' ? '✅' : s === 'FAIL' ? '❌' : s === 'N/A' ? '➖' : '⚠️');
  type Cell = { status: string; detail?: string };
  type UiCells = Partial<Record<'classic' | 'new-ui', Cell>>;

  // Only this spec type's rows; assign every check to the first matching row, the rest keep their own rows below.
  const items = CHECKLIST_ITEMS.filter((i) => i.kinds.includes(m.specType));
  const itemChecks = new Map<string, { classic: Cell[]; 'new-ui': Cell[] }>(items.map(({ item }) => [item, { classic: [], 'new-ui': [] }]));
  const extraOrder: string[] = [];
  const extras = new Map<string, UiCells>();
  for (const c of r.checks) {
    const key = natural(c.name);
    const item = items.find((i) => i.match.test(key));
    if (item) {
      itemChecks.get(item.item)![c.ui].push({ status: c.status, detail: c.detail });
    } else {
      if (!extras.has(key)) {
        extras.set(key, {});
        extraOrder.push(key);
      }
      extras.get(key)![c.ui] = { status: c.status, detail: c.detail };
    }
  }

  // Worst status wins per item (FAIL > WARN > BLOCKED > PASS > N/A); first two distinct details shown.
  const aggregate = (cells: Cell[]): Cell | undefined => {
    if (!cells.length) return undefined;
    const status = ['FAIL', 'WARN', 'BLOCKED', 'PASS', 'N/A'].find((s) => cells.some((c) => c.status === s)) ?? cells[0].status;
    const details = [...new Set(cells.map((c) => c.detail?.trim()).filter((d): d is string => !!d))];
    return { status, detail: details.slice(0, 2).join(' · ') + (details.length > 2 ? ` (+${details.length - 2} more)` : '') };
  };
  const statusCell = (e?: Cell) => (e ? `${icon(e.status)} ${e.status}` : '—');
  const commentCell = (g: UiCells) => {
    const classic = g.classic?.detail?.trim();
    const skyux = g['new-ui']?.detail?.trim();
    if (classic && skyux) return classic === skyux ? classic : `Classic: ${classic} · SKY UX: ${skyux}`;
    return classic ?? skyux ?? '';
  };
  const row = (label: string, g: UiCells) =>
    `<tr><td>${esc(label)}</td><td>${statusCell(g.classic)}</td><td>${statusCell(g['new-ui'])}</td><td>${esc(commentCell(g))}</td></tr>`;

  // A row only appears when at least one UI actually exercised it — no "not exercised" noise.
  const itemRows = items
    .map(({ item }) => {
      const cells = itemChecks.get(item)!;
      const g: UiCells = { classic: aggregate(cells.classic), 'new-ui': aggregate(cells['new-ui']) };
      return !g.classic && !g['new-ui'] ? '' : row(item, g);
    })
    .join('');
  const extraRows = extraOrder.map((key) => row(key, extras.get(key)!)).join('');
  return (
    `<h4>Test results — ${r.mode === 'deep' ? 'DEEP' : 'SAFE'} mode · ${overall}</h4>` +
    `<table><tr><th>Checklist</th><th>Classic</th><th>SKY UX</th><th>Comments</th></tr>${itemRows}${extraRows}</table>`
  );
};

type Template = (m: Manifest, classicUrl: string, skyuxUrl: string, snipsAtEnd?: boolean) => string;

/** Visual / behavioural parity differences spotted by comparing the snips — not automated checks. */
const findingsBlock = (m: Manifest) => {
  if (!m.findings?.length) return '';
  const rows = m.findings
    .map((f) => `<tr><td>${esc(f.severity ?? 'info')}</td><td>${esc(f.area)}</td><td>${esc(f.classic)}</td><td>${esc(f.skyux)}</td></tr>`)
    .join('');
  return (
    `<h4>Parity findings (classic vs SKY UX) — ${m.findings.length}</h4>` +
    `<table><tr><th>Severity</th><th>Area</th><th>Classic</th><th>SKY UX</th></tr>${rows}</table>` +
    `<p><i>Classic and SKY UX differences, from screenshot review and automated comparison where available.</i></p>`
  );
};

/**
 * Every evidence comment has the same three parts, then the run results:
 *   Part 1 — spec-type specific: forms → checklist table; section / tab / action → 2 summary lines
 *   Part 2 — classic and SKY UX snips side by side
 *   Part 3 — generic navigation workflow for both UIs (no ids), plus test-data setup steps when Phase 2 created data
 * Followed by: form table of contents (forms), test results, parity findings.
 */
const threeParts = (m: Manifest, kind: string, c: string, s: string, snipsAtEnd = false) =>
  header(m, kind) + part1(m) + (snipsAtEnd ? '' : part2(c, s)) + part3(m);

const formToc = (m: Manifest) => {
  const rows = (m.toc ?? []).flatMap((t) => t.fields.map((f) => `<tr><td>${esc(t.tab)}</td><td>${esc(t.section)}</td><td>${esc(f.caption)}</td></tr>`)).join('');
  if (!rows) return '';
  return `<h4>Form table of contents</h4><table><tr><th>Tab</th><th>Section</th><th>Field</th></tr>${rows}</table>`;
};

const form: Template = (m, c, s, end) => threeParts(m, 'Form', c, s, end) + formToc(m) + resultsBlock(m);
const action: Template = (m, c, s, end) => threeParts(m, 'Action', c, s, end) + resultsBlock(m);
const section: Template = (m, c, s, end) => threeParts(m, 'Section', c, s, end) + resultsBlock(m);
const tab: Template = (m, c, s, end) => threeParts(m, 'Tab', c, s, end) + resultsBlock(m);

export const templates: Record<SpecType, Template> = { action, form, section, tab };

export function renderComment(m: Manifest, classicUrl: string, skyuxUrl: string, snipsAtEnd = false): string {
  return templates[m.specType](m, classicUrl, skyuxUrl, snipsAtEnd) + findingsBlock(m) + (snipsAtEnd ? part2(classicUrl, skyuxUrl) : '');
}

export interface BlockedInfo {
  /** One-line root cause shown first. */
  headline?: string;
  /** Root-cause blockers only (data failure, nav failure per UI, missing evidence, …). */
  blockers: string[];
  /** Phases skipped as a consequence of the blockers (listed, not counted as blockers). */
  notRun?: string[];
  /** Test-data failure from test-data-forge (`data.status` / `data.error` in nav-plan.json). */
  data?: { status: string; error: string | null } | null;
  /** Visibility conditions / products / allowlist entries the component depends on. */
  preconditions?: { kind: string; target?: string; name?: string; componentId?: string; expression?: string; note?: string; expected?: unknown; actual?: string }[];
  /** Uploaded ADO attachment URL of the failure screenshot, when one exists. */
  screenshotUrl?: string | null;
  /** Manual create + see-it steps from data-forge, when available. */
  manualSteps?: string[];
}

const dataStatusExplained: Record<string, string> = {
  'creation-failed':
    'test-data-forge tried to create the required test data in the local database. The transactional script failed and was rolled back, so nothing was partially created.',
  'not-found':
    'No usable record exists, and the data cannot be created automatically for this spec (it needs a procedure outside the safe write scope, a product that is not installed, or a business decision).',
  'db-not-local':
    'The target database could not be verified as a local development database, so the data check / creation was refused.',
};

const preconditionRow = (p: NonNullable<BlockedInfo['preconditions']>[number]) => {
  const what = p.target ?? p.name ?? p.componentId ?? '';
  const rule = p.expression ?? (p.expected !== undefined ? `expected: ${String(p.expected)}` : '');
  const note = [p.note, p.actual ? `actual: ${p.actual}` : ''].filter(Boolean).join(' · ');
  return `<tr><td>${esc(p.kind)}</td><td>${esc(what)}</td><td><code>${esc(rule)}</code></td><td>${esc(note)}</td></tr>`;
};

/** Posted instead of the full report when the run could not produce the complete pack. */
export function renderBlockedComment(m: Manifest, info: BlockedInfo): string {
  return (
    `<h3>⚠️ ${esc(m.specType)} evidence BLOCKED — ${esc(m.name)}</h3>` +
    `<p><b>Spec GUID:</b> ${m.guid ?? 'n/a'} · <b>Record:</b> ${esc(m.record?.label ?? 'n/a')}</p>` +
    `<h4>Blocked because</h4>` +
    (info.headline && !(info.blockers.length === 1 && info.blockers[0] === info.headline) ? `<p><b>${esc(info.headline)}</b></p>` : '') +
    `<ul>${info.blockers.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` +
    (info.data
      ? `<p>${esc(dataStatusExplained[info.data.status] ?? `Test data status: ${info.data.status}.`)}</p>` +
        (info.data.error ? `<p><b>Error:</b> <code>${esc(info.data.error)}</code></p>` : '')
      : '') +
    (info.notRun?.length ? `<p><i>Not run as a result: ${esc(info.notRun.join(', '))}.</i></p>` : '') +
    (info.screenshotUrl
      ? `<h4>Failure screenshot</h4><p><img src="${info.screenshotUrl}" alt="failure" width="480" /></p>`
      : '') +
    (info.preconditions?.length
      ? `<h4>Visibility conditions</h4><table><tr><th>Kind</th><th>Applies to</th><th>Rule</th><th>Note</th></tr>${info.preconditions.map(preconditionRow).join('')}</table>`
      : '') +
    (info.manualSteps?.length
      ? `<h4>Manual steps to create the data / unblock</h4>${steps(info.manualSteps)}`
      : '') +
    `<p><i>The full classic ↔ SKY UX evidence comment will follow once the blocker is resolved and the run is re-posted.</i></p>`
  );
}
