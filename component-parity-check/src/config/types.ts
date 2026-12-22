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

/** A section declared on a tab in the PageDefinitionSpec. */
export interface TabSectionSpec {
  id: string;
  caption: string;
  /** Section content element: DataList, ListBuilder, DataForm, UIWidget, Report, Calendar, … */
  type: string;
  /** True for the four types SKY UX renders; any other type shows its "Under construction" placeholder. */
  supported: boolean;
  /** The section's own Visible= expression, if any. */
  visible?: string;
}

/** One tab under test: the page it lives on, the records to use and the sections the spec declares on it. */
export interface TabTestConfig {
  key: string;
  title: string;
  specFile?: string;
  page: { id: string; name: string };
  /** `negative`: a record for which the tab's Visible= condition is false — the tab must be absent. */
  records: { positive: RecordRef; negative?: RecordRef };
  /** Set when the tab under test is a sub-tab: the top-level tab that hosts it. */
  parentTab?: TabConfig;
  tab: TabConfig & { storyId: number; caption: string; visible?: string };
  sections: TabSectionSpec[];
  /** Sub-tabs of the tab under test, each with its own sections. */
  subTabs?: { id: string; caption: string; sections: TabSectionSpec[] }[];
}

/**
 * Where the action is rendered:
 *   section-toolbar      button in a section's toolbar / header (Add, Edit on a view form)
 *   section-group        item of a section toolbar dropdown (Add ▾ → Address, More ▾ → …) — `groupCaption`
 *   row                  per-row action (SKY row context menu; classic row expander toolbar)
 *   page-action          page action group (SKY page-header dropdown `groupCaption`; classic task panel)
 *   summary-section      linked actions in the summary / explorer profile (classic may reveal them on hover)
 *   functional-area-task task on a functional area page
 */
/** 'row-link': an action with LinkFieldID — rendered as the link in that column of the row, not as a row-menu item. */
export type ActionPlacementKind = 'section-toolbar' | 'section-group' | 'row' | 'row-link' | 'form-link' | 'page-action' | 'summary-section' | 'functional-area-task';

/** The spec's execution element of an action (what it does). */
export type ActionExecution =
  | 'ShowAddDataForm'
  | 'ShowDataForm'
  | 'ExecuteRecordOperation'
  | 'ExecuteCLRAction'
  | 'ShowPage'
  | 'ShowReport'
  | 'StartBusinessProcess'
  | 'RunBusinessProcess'
  | 'BrowseQueryResults'
  | 'StartTaskWizard'
  | 'ExecuteCustomSectionMethod'
  | 'InvokeSectionModelAction'
  | 'ActionGroup';

export interface ActionTestConfig {
  key: string;
  title: string;
  specFile?: string;
  /** The page hosting the action (absent for functional area tasks). */
  page?: { id: string; name: string };
  functionalArea?: { id: string; name: string };
  /** `negative`: a record for which the action's Visible= condition is false — the action must be absent. */
  records?: { positive: RecordRef; negative?: RecordRef };
  parentTab?: TabConfig;
  tab?: TabConfig;
  section?: { id: string; caption: string; captionMatch?: 'exact' | 'prefix'; visible?: string; kind: SectionKind };
  placement: {
    kind: ActionPlacementKind;
    /** Owning section, preserving the resolver's placement for reused action IDs. */
    scopeId?: string;
    /** Dropdown caption: the section toolbar group (Add, More) or the page action group. */
    groupCaption?: string;
    /** Row to act on (row / row-link placement); default the first data row. */
    rowMatch?: RowMatch;
    /**
     * row-link placement: the output field (LinkFieldID) whose cell carries the link. form-link placement (a
     * LinkFieldID action on a data-form section, e.g. "Nonprofit affiliations:" on the Affiliations summary): the
     * form field whose rendered label is the link; the link text is the action caption.
     */
    linkField?: string;
    /** Spec caption of the summary's linked field; also locates dynamically rendered description-list fields. */
    fieldCaption?: string;
    /** A row for which the action's Visible= condition is false — the action must be absent from its menu. */
    negativeRowMatch?: RowMatch;
  };
  action: {
    id: string;
    storyId: number;
    caption: string;
    /** 'prefix' when the spec caption is an expression with a dynamic part ("View all {0}" → "View all"). */
    captionMatch?: 'exact' | 'prefix';
    execution: ActionExecution;
    /** ShowPage with a TabID: the tab of the target page the action lands on (same page → a tab switch). */
    targetTab?: { id: string; caption: string; captionMatch?: 'exact' | 'prefix' };
    /** ShowPage with a SectionID: the section the action brings into view (same page and tab → that section is shown). */
    targetSection?: { id: string; caption: string; captionMatch?: 'exact' | 'prefix' };
    /** Form the action opens (ShowAddDataForm / ShowDataForm) — expected in createDataFormSession. */
    dataFormId?: string;
    /** Expected dialog title (FormHeader), when known. */
    dialogTitle?: string;
    recordOperationId?: string;
    /** ExecuteRecordOperation ShowPrompt (default true). */
    showPrompt?: boolean;
    /** ShowPage / BrowseQueryResults / ShowReport targets. */
    targetPageId?: string;
    reportId?: string;
    queryId?: string;
    businessProcessId?: string;
    /** ExecuteCLRAction script (remote module name / URL fragment). */
    clrScript?: string;
    visible?: string;
    enabled?: string;
    /** DefaultAction attribute: "true" or an expression — double-click / row link runs this action. */
    defaultAction?: string;
    multiSelect?: boolean;
    /** PostActionEvent children, e.g. RefreshSection, GoToPage, Toast. */
    postActionEvents?: string[];
  };
}

export interface SectionConfig {
  /** Section GUID from the PageDefinitionSpec. */
  id: string;
  /** Caption as rendered (new UI appends a "(count)" suffix — a prefix match is used). */
  caption: string;
  /**
   * 'prefix' when the rendered caption carries a dynamic suffix — list builders append totals and counts
   * ("Philanthropic gifts - Total identified: … (1)"); the caption then only has to START with `caption`.
   * Generators set it when the spec caption is an expression resolved through the page's .resx.
   */
  captionMatch?: 'exact' | 'prefix';
  /** The section's own Visible= expression from the spec, when it has one (recorded as evidence by the specs). */
  visible?: string;
  /**
   * The four section types SKY UX renders (page-section-content.component.html). Data list and list
   * builder sections render a grid; data form and UI widget sections render field/value pairs.
   */
  kind: SectionKind;
  /** DataListSpec ID (data-list sections) — used for network evidence. */
  dataListId?: string;
  /** View DataFormInstanceID (data-form sections) — used for network evidence. */
  viewFormId?: string;
  /** QueryViewID of the ListBuilder element (list-builder sections). */
  queryViewId?: string;
  /** UIWidget ID (ui-widget sections). */
  uiWidgetId?: string;
  /** ADO story verifying the section itself. When set, section tests are generated. */
  storyId?: number;
  /** Column headers (grid sections) or field labels (form sections) expected to render. */
  expectedFields?: string[];
  /** Filter form field labels expected in BOTH UIs (grid sections). */
  expectedFilterFields?: string[];
  /** Rows whose cell values are verified against the server response (default 10). */
  sampleRows?: number;
}

export type SectionKind = 'data-list' | 'list-builder' | 'data-form' | 'ui-widget';

/** Grid sections render rows and columns; the rest render field/value pairs. */
export function isGridSection(kind: SectionKind): boolean {
  return kind === 'data-list' || kind === 'list-builder';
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
  /** Set when `tab` is a sub-tab: the top-level tab that hosts it (opened first). */
  parentTab?: TabConfig;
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
  /** Values the form must reject on save. */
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
