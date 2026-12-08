/**
 * Configuration schema for checklist testing.
 *
 * A FeatureConfig describes ONE page + record and the components under test on it.
 * Adding a new batch of stories should only require a new file in ./features — no spec code.
 */

export type UiKind = 'classic' | 'new-ui';

export interface RecordRef {
  /** Record GUID used in the page URL (page context record). */
  id: string;
  /** Human-readable label for reports, e.g. "Payment rev-10001863 (Julie M. Bach)". */
  label: string;
}

export interface TabConfig {
  /** Tab GUID from the PageDefinitionSpec. Appears in the URL once activated. */
  id: string;
  /**
   * Caption as rendered. Omit when the caption is dynamic (e.g. a constituent name) — the tab is then
   * located by `index` (position in the spec's Tabs collection) and activated via the URL tab id.
   */
  caption?: string | RegExp;
  /** 0-based position in the tab strip; used only when `caption` is omitted (defaults to 0). */
  index?: number;
  /** ADO story verifying the tab itself. When set, tab tests are generated. */
  storyId?: number;
  /** Tab is expected to be ABSENT on the negative record (Visible= expression). */
  hiddenOnNegative?: boolean;
}

export interface SectionConfig {
  /** Section GUID from the PageDefinitionSpec. */
  id: string;
  /** Caption as rendered (new UI appends a "(count)" suffix — a prefix match is used). */
  caption: string;
  /** Data-list and list-builder sections render rows; data-form sections render field/value pairs. */
  kind: 'data-list' | 'list-builder' | 'data-form';
  /** DataListSpec ID (data-list sections) — used for network evidence. */
  dataListId?: string;
  /** QueryViewSpec ID (list-builder sections) — used for network evidence (WebShellListBuilderService). */
  queryViewId?: string;
  /**
   * 'prefix' when the rendered caption carries a dynamic suffix — list builders append totals and counts
   * ("Philanthropic gifts - Total identified: … (1)"); the caption then only has to START with `caption`.
   */
  captionMatch?: 'exact' | 'prefix';
  /** View DataFormInstanceID (data-form sections) — used for network evidence. */
  viewFormId?: string;
  /** ADO story verifying the section itself. When set, section tests are generated. */
  storyId?: number;
  /** Column headers (data-list) or field labels (data-form) expected to render. */
  expectedFields?: string[];
}

/** How to find the row whose actions are under test (data-list sections). */
export interface RowMatch {
  /** Exact text of a cell in the row, e.g. the "Contact type" column value "Address". */
  cellText?: string;
  /** Use the first data row (when the action applies to every row, or the row type is not yet known). */
  first?: boolean;
}

export function describeRow(m: RowMatch): string {
  return m.cellText ? `"${m.cellText}"` : 'first';
}

export type Placement =
  /** Item inside a dropdown menu in the section toolbar (e.g. Add ▾ → Address). */
  | { type: 'add-menu'; menuCaption?: string }
  /** Per-row action (classic: row expander toolbar; new UI: row context menu). */
  | { type: 'row'; rowMatch: RowMatch }
  /** Button in a data-form section header (e.g. Edit). */
  | { type: 'section-header' };

export type ActionKind =
  /** ShowAddDataForm — opens an Add form; test cancels without saving. */
  | 'add-form'
  /** ShowDataForm — opens an Edit form; test cancels without saving. */
  | 'edit-form'
  /** ExecuteRecordOperation / ExecuteCLRAction with a confirmation prompt; test DECLINES. */
  | 'delete-confirm';

export interface ActionExpectations {
  /** Exact dialog title (FormHeader in the form spec). Forms only. */
  dialogTitle?: string;
  /** DataFormInstanceID of the form the action opens. Forms only (network evidence). */
  dataFormInstanceId?: string;
  /** Minimum number of visible form controls expected in the dialog. */
  minFields?: number;
  /** Field labels that must be present in BOTH UIs (parity subset). Matched as prefix, case-insensitive. */
  fieldLabels?: string[];
  /** Exact confirmation prompt text. delete-confirm only. */
  promptText?: string;
  /** RecordOperation GUID (network evidence for recordOperationGetPrompt). delete-confirm only. */
  recordOperationId?: string;
  /** Substring of the CLR script remote-module URL, e.g. "addressdeleteaction". */
  clrScript?: string;
}

export interface ActionConfig {
  /** ADO story verifying this action. */
  storyId: number;
  /** Display name for reports, e.g. "Add > Address". */
  name: string;
  /** Action GUID from the PageDefinitionSpec (appears in getPageDataListSectionAction calls). */
  id: string;
  /** Caption as rendered on the menu item / button. */
  caption: string;
  kind: ActionKind;
  placement: Placement;
  expect: ActionExpectations;
  /**
   * Explanation of the spec Visible=/Enabled= condition, for the report.
   * e.g. "=Fields!CONTACTTYPECODE = 0 (Address rows only)"
   */
  condition?: string;
}

export interface FeatureConfig {
  /** Short key used in FEATURE env var and report file names, e.g. "contact-information". */
  key: string;
  /** Human title for reports. */
  title: string;
  /** ADO feature work item, if any. */
  adoFeatureId?: number;
  /** Spec file (for the report / traceability). */
  specFile?: string;
  page: { id: string; name: string };
  records: { positive: RecordRef; negative?: RecordRef };
  tab: TabConfig;
  section: SectionConfig;
  actions: ActionConfig[];
  /** Deep (data-writing) lifecycles — run only with DEEP=1. */
  lifecycles?: LifecycleConfig[];
}

// ── Deep mode ───────────────────────────────────────────────────────────────

/**
 * A value to enter into a form field. Strings are typed; `true`/`false` toggles a checkbox;
 * `{ option }` picks an entry from a combobox/lookup. Placeholders: `{ts}` → run token (base36),
 * `{digits}` → 6-digit run token (for phone numbers).
 */
export type FillValue = string | boolean | { option: string };

export interface LifecycleStep {
  storyId: number;
  /** Action GUID — must match an entry in FeatureConfig.actions. */
  actionId: string;
}

/**
 * Add → Edit → Delete on a row the test itself creates. Nothing pre-existing is touched: the row is
 * always located by its unique marker, and the final row count must equal the baseline.
 */
export interface LifecycleConfig {
  key: string;
  title: string;
  /** "Contact type" cell text of the rows this lifecycle creates (e.g. "Email"). */
  rowType: string;
  add: LifecycleStep;
  edit: LifecycleStep;
  delete: LifecycleStep;
  /** Minimal valid values (must include the marker in a field that renders in the data list). */
  fill: Record<string, FillValue>;
  /** Substring (after placeholder substitution) that identifies the created row; compared alphanumerically. */
  marker: string;
  /** Changes applied on Edit — must move the visible row text from `marker` to `editMarker`. */
  editFill: Record<string, FillValue>;
  editMarker: string;
  /** Values the form must reject on save; empty when every field is free text (the probe is then recorded as not applicable). */
  invalid: Record<string, FillValue>;
  /** Field labels expected to be flagged when saving an empty form (both UIs). */
  requiredFields: string[];
  /**
   * Used only when the UI does not mark `requiredFields` as required in the DOM: a marker value for a
   * harmless field so that a wrongly accepted "empty" save still produces a traceable (cleanable) row.
   */
  emptySaveSeed?: Record<string, FillValue>;
}

export function isRowPlacement(p: Placement): p is { type: 'row'; rowMatch: RowMatch } {
  return p.type === 'row';
}
