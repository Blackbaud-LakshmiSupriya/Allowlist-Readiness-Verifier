import type { Locator, Page } from '@playwright/test';

import type { FeatureConfig, FillValue, RecordRef, RowMatch, SectionConfig, TabConfig, UiKind } from '../config/types';

export interface FocusInfo {
  tag: string;
  type: string | null;
  role: string | null;
  name: string;
  /** Resolved field label (same resolution as dialogControls), '' when none. */
  label: string;
  id: string;
  insideDialog: boolean;
  isFormControl: boolean;
}

export interface ControlInfo {
  index: number;
  /** Normalised label ('' when the control has no accessible name — an a11y defect). */
  label: string;
  /** True when the only "label" is a placeholder (announced inconsistently by screen readers). */
  placeholderOnly?: boolean;
  tag: string;
  /** text | textarea | checkbox | radio | combobox | date | select | password … */
  type: string;
  required: boolean;
  id: string;
  value: string;
}

export interface ValidationState {
  /** Raw messages shown (message boxes, banners, inline errors). */
  messages: string[];
  /** Labels of fields flagged invalid/required. */
  fields: string[];
}

export interface ConfirmInfo {
  text: string;
  buttons: string[];
  focusedButton: string | null;
}

/** What a grid section shows: visible columns in display order and the visible data rows. */
export interface GridSnapshot {
  /** Visible column captions in display order (utility columns without a caption are dropped). */
  columns: string[];
  /** Visible data rows, each cell aligned to `columns`. Group header rows are excluded. */
  rows: string[][];
  /** Group header captions (grouped view), in display order. */
  groups: string[];
}

export interface FieldPair {
  label: string;
  value: string;
}

export interface RenderedSection {
  caption: string;
  placeholder: boolean;
}

/** Toolbar captions that are UI chrome rather than catalog actions (never compared across UIs). */
export const UTILITY_CAPTION = /^(filters?|refresh|more|more options|expand all|collapse all|apply|clear|clear all|reset|help|go|columns?|choose columns|export|print|\d+)$/i;
/** Toolbar dropdowns whose items are overflow actions; their items are listed without a prefix. */
export const OVERFLOW_CAPTION = /^(more|more options)$/i;

/**
 * Abstraction over the two CRM front-ends. Generic specs only talk to this interface; each
 * implementation encapsulates the DOM knowledge (ExtJS webshell vs SKY UX / AG Grid).
 */
export interface UiDriver {
  readonly kind: UiKind;
  readonly page: Page;

  /**
   * Navigate to the page/record, complete remembered-account SSO if prompted, wait until the section
   * renders. The feature's tab is opened directly via the URL tab id (deterministic even for tabs with
   * dynamic captions).
   */
  openRecordPage(feature: FeatureConfig, record: RecordRef): Promise<void>;
  /**
   * Navigate and wait only for the page shell (used for negative tab tests where the section is absent).
   * `tabId` opens that tab directly; omit to land on the page's default tab.
   */
  openRecordPageShell(feature: Pick<FeatureConfig, 'page'>, record: RecordRef, tabId?: string): Promise<void>;
  pageTitle(): Promise<string>;
  /**
   * A problem of the environment that makes the UI unusable right now (the Angular dev server's
   * "Compiled with problems" overlay, the webshell stuck on "Connecting to server…"), or null. The specs ask this
   * when an unexpected error ends a run so the verdict can say ENV (re-run) rather than FAILED.
   */
  environmentProblem(): Promise<string | null>;

  tabs(): Locator;
  tab(cfg: TabConfig): Locator;
  isTabSelected(cfg: TabConfig): Promise<boolean>;
  /** Caption of the page's selected tab (null when the page has no tab strip). */
  selectedTabCaption(): Promise<string | null>;
  activateTab(cfg: TabConfig): Promise<void>;
  /** Move keyboard focus onto the tab's focusable element (classic tabs wrap an anchor in an <li>). */
  focusTab(cfg: TabConfig): Promise<void>;
  urlHasTab(cfg: TabConfig): boolean;

  sectionRoot(cfg: SectionConfig): Locator;
  /**
   * Opens a collapsed section (many sections start collapsed; both UIs remember the state) so its grid or
   * fields render. A no-op for sections without an expand control.
   */
  ensureSectionExpanded(cfg: SectionConfig): Promise<void>;
  sectionHeading(cfg: SectionConfig): Locator;
  /** The heading as the person sees it, count included (classic splits caption and "(n)" into two elements). */
  sectionHeadingText(cfg: SectionConfig): Promise<string>;
  /** Column headers (grid sections) or field labels (form sections) currently rendered in the section. */
  sectionFieldLabels(cfg: SectionConfig): Promise<string[]>;

  // ── section parity ──────────────────────────────────────────────────────
  /** Visible columns, data rows and group headers of a grid section. */
  gridSnapshot(section: Locator): Promise<GridSnapshot>;
  /** Record count the UI advertises in the section caption, e.g. "Addresses (12)"; undefined when none. */
  sectionAdvertisedCount(cfg: SectionConfig): Promise<number | undefined>;
  /** True when the grid is paged (a pager control is visible). */
  hasPager(section: Locator): Promise<boolean>;
  /**
   * Catalog actions in the section toolbar, in order. A dropdown contributes "Caption > Item" per item;
   * the overflow ("More") dropdown contributes its items unprefixed. Utility buttons are excluded.
   */
  toolbarActionCaptions(section: Locator): Promise<string[]>;
  /** Captions of the row actions offered for `row` (opens and closes the row's action menu/toolbar). */
  rowActionCaptions(row: Locator): Promise<string[]>;
  /** Reveal the section's filter form; false when the section has no filter form. */
  openFilterForm(section: Locator): Promise<boolean>;
  /** Labels of the filter form fields (grid header filters excluded). */
  filterFieldLabels(section: Locator): Promise<string[]>;
  /** The first text field of the OPEN filter UI (classic renders its quick-search as the filter); 0 elements when none. */
  filterTextField(section: Locator): Locator;
  /** Apply the open filter UI (Apply button, or Enter in the field). */
  applyFilter(section: Locator): Promise<void>;
  /** Clear every filter the run applied ("Clear all filters", or emptying the field). */
  clearFilters(section: Locator): Promise<void>;
  /** Label → displayed value pairs of a form section (view data form / UI widget), in display order. */
  viewFormPairs(cfg: SectionConfig): Promise<FieldPair[]>;

  // ── tab parity ──────────────────────────────────────────────────────────
  /** Captions of the visible top-level tabs, in display order. */
  visibleTabCaptions(): Promise<string[]>;
  /** Captions of the sub-tabs rendered inside the active tab (empty when the tab has no nested strip). */
  subTabCaptions(): Promise<string[]>;
  /** Activate a sub-tab (a tab nested inside the active tab) by caption. */
  activateSubTab(caption: string): Promise<void>;
  /**
   * Sections currently rendered in the active tab, in display order: caption (any "(n)" count removed)
   * and whether the section shows the SKY UX "Under construction" placeholder instead of content.
   */
  renderedSections(): Promise<RenderedSection[]>;

  // ── action parity ───────────────────────────────────────────────────────
  /** Navigate to a functional area page (complete remembered-account SSO if prompted). */
  openFunctionalArea(faId: string): Promise<void>;
  /** A task on the open functional area page. */
  functionalAreaTask(caption: Caption): Locator;
  /**
   * A page-level action (page action group). SKY UX lists them in a page-header dropdown named after
   * the group, which this opens; classic shows them as task links on the page.
   */
  pageAction(groupCaption: string | undefined, caption: Caption): Promise<Locator>;
  /** Captions of the actions in a page action group, in order (opens and closes its menu). */
  pageActionCaptions(groupCaption: string | undefined): Promise<string[]>;
  /** Locate the specific summary field action, revealing hover-only controls without choosing a caption twin. */
  summaryAction(caption: Caption, placement: { scopeId?: string; linkField?: string; fieldCaption?: string }): Promise<Locator>;
  /** Summary / explorer profile to keep in an action-offer snip, rather than the unrelated page content. */
  summaryRoot(scopeId?: string): Locator;
  /** False when the control is rendered disabled / greyed out. */
  isEnabled(control: Locator): Promise<boolean>;
  /** The icon rendered on/next to the control (classic: the ExtJS image file name; SKY UX: the icon name), null when none (tool gap #2). */
  actionIcon(control: Locator): Promise<string | null>;
  /** Wait for loading indicators to stay clear before landing evidence; throws if the page does not settle. */
  waitForPageSettled(timeoutMs?: number): Promise<void>;
  /** Page id in the current URL, if any (detects ShowPage / BrowseQueryResults navigation). */
  currentPageId(): string | undefined;

  dataRows(section: Locator): Locator;
  findRow(section: Locator, match: RowMatch): Locator;
  /** The section's quick-search box (list builders / data lists); resolves to 0 elements when absent. */
  sectionSearchBox(section: Locator): Locator;

  openMenu(section: Locator, menuCaption: string): Promise<void>;
  /** A visible item in the currently open menu. */
  menuItem(caption: Caption): Locator;
  closeMenus(): Promise<void>;

  openRowActions(row: Locator): Promise<void>;
  rowActionItem(row: Locator, caption: Caption): Locator;
  /** The link a LinkFieldID action renders inside the row (its text is the cell value, not the action caption). */
  rowLink(row: Locator, linkField?: string): Locator;
  /** The link a LinkFieldID action renders on a data-form section's field label (its text IS the action caption). */
  formLink(section: Locator, caption: Caption): Locator;

  sectionHeaderAction(section: Locator, caption: Caption): Locator;

  dialog(): Locator;
  /** An element that is visible iff the dialog is open (dialog roots can be box-less wrappers). */
  dialogAnchor(): Locator;
  /** What to photograph as the open form: a box-carrying element cropped like a hand-made evidence snip. */
  screenshotTarget(): Locator | undefined;
  /** What to photograph as the section evidence: a host that carries the heading AND the content (gap/4017398: SKY regions keep the heading outside). */
  sectionShotTarget(cfg: SectionConfig): Locator;
  /** Best-effort dismissal of overlays that bleed into evidence snips (SKY UX cookie consent); no-op in classic. */
  dismissConsentOverlay(): Promise<void>;
  dialogTitle(): Promise<string>;
  dialogFields(): Locator;
  dialogFieldLabels(): Promise<string[]>;
  dialogCancel(): Promise<void>;

  // ── deep mode (DEEP=1) ──────────────────────────────────────────────────
  /** Ordered inventory of the open dialog's visible controls (form-parity comparison across UIs). */
  dialogControls(): Promise<ControlInfo[]>;
  /** Captions of tabs inside the open dialog (e.g. Address / Details), in order. */
  dialogTabs(): Promise<string[]>;
  /** The control in the open dialog whose label matches (case-insensitive, prefix-tolerant). */
  dialogControl(label: string): Promise<Locator>;
  /** Enter a value with the pointer/programmatic path (used for the invalid-values pass and fallbacks). */
  fillField(label: string, value: FillValue): Promise<void>;
  /** Click Save in the open dialog. */
  saveDialog(): Promise<void>;
  /** Validation errors currently shown for the open dialog; dismisses any message box it consumed. */
  validationErrors(): Promise<ValidationState>;
  /** ACCEPT an open confirmation (Yes/Delete). Only the lifecycle spec calls this, on its own marker row. */
  confirmAccept(): Promise<void>;
  /** First data row whose visible text contains `text` (compared alphanumerically), or undefined. */
  rowContaining(section: Locator, text: string): Promise<Locator | undefined>;

  confirm(): Locator;
  /** An element that is visible iff the confirmation is open. */
  confirmAnchor(): Locator;
  confirmInfo(): Promise<ConfirmInfo>;
  /** Clicks ONLY a non-destructive button (No / Cancel). Throws if none is found. */
  confirmDecline(): Promise<void>;

  focusedElement(): Promise<FocusInfo>;
}

export async function waitForQuietPage(page: Page, isBusy: () => Promise<boolean>, timeoutMs: number): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  let quietSince: number | undefined;
  while (Date.now() < deadline) {
    if (await isBusy()) quietSince = undefined;
    else {
      quietSince ??= Date.now();
      // Navigation can raise another mask while the first unmasked frame is being painted.
      if (Date.now() - quietSince >= 500) return;
    }
    await page.waitForTimeout(Math.min(100, Math.max(0, deadline - Date.now())));
  }
  throw new Error(`Page did not finish loading within ${timeoutMs} ms`);
}

/** Escape a string for use inside a RegExp. */
export function rx(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** An action / item caption to match: the exact text, or a RegExp (e.g. a prefix when the caption carries a count). */
export type Caption = string | RegExp;

/** ^caption$ with tolerant whitespace, case-sensitive; a RegExp caption is used as given. */
export function exact(caption: Caption): RegExp {
  return caption instanceof RegExp ? caption : new RegExp(`^\\s*${rx(caption)}\\s*$`);
}

/** Normalise a label: trim, drop trailing colon / asterisk, collapse whitespace. */
export function normLabel(s: string): string {
  return s.replace(/\s+/g, ' ').replace(/[:*\s]+$/g, '').trim();
}

/** Alphanumeric-only, lower-case — used to match marker rows regardless of phone/address formatting. */
export function alnum(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Case-insensitive label match tolerant of trailing colons and a prefix relationship. */
export function labelMatches(have: string, want: string): boolean {
  const h = normLabel(have).toLowerCase();
  const w = normLabel(want).toLowerCase();
  return h === w || h.startsWith(w);
}

/**
 * In-page routine (self-contained): ordered inventory of the visible controls under `root`.
 * Required detection: classic marks required inputs with `x-form-text-required`; the new UI uses
 * aria-required / required.
 */
export function controlsIn(root: Element): ControlInfo[] {
  const isVisible = (el: Element): boolean => {
    const st = getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const labelOf = (el: Element): { text: string; placeholderOnly: boolean } => {
    let text = '';
    if (el.id) text = root.querySelector(`label[for="${CSS.escape(el.id)}"]`)?.textContent ?? '';
    if (!text) text = el.closest('label')?.textContent ?? '';
    if (!text) text = el.getAttribute('aria-label') ?? '';
    if (!text) {
      const by = el.getAttribute('aria-labelledby');
      if (by) text = by.split(/\s+/).map((id: string) => document.getElementById(id)?.textContent ?? '').join(' ');
    }
    let placeholderOnly = false;
    if (!text) {
      text = el.getAttribute('placeholder') ?? '';
      placeholderOnly = !!text;
    }
    return { text: text.replace(/\s+/g, ' ').replace(/[:*\s]+$/g, '').trim(), placeholderOnly };
  };
  const controls = Array.from(root.querySelectorAll('input, textarea, select'))
    .filter((el) => !(el.tagName === 'INPUT' && (el as HTMLInputElement).type === 'hidden'))
    .filter(isVisible) as (HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement)[];
  return controls.map((el, index) => {
    const role = el.getAttribute('role') ?? el.closest('[role="combobox"]')?.getAttribute('role') ?? '';
    const classicTrigger = el.closest('.x-form-field-wrap')?.querySelector('.x-form-trigger');
    const classicTriggerCls = classicTrigger?.className ?? '';
    const baseType = el.tagName === 'TEXTAREA' ? 'textarea' : el.tagName === 'SELECT' ? 'select' : (el as HTMLInputElement).type || 'text';
    let type = baseType;
    if (baseType === 'text' || baseType === 'textarea') {
      // Classic ExtJS: the trigger icon tells the control kind; new UI: the wrapping SKY component does.
      if (/date/i.test(classicTriggerCls) || el.closest('sky-datepicker, sky-date-range-picker')) type = 'date';
      else if (/arrow/i.test(classicTriggerCls) || role === 'combobox' || el.getAttribute('aria-autocomplete') || el.closest('sky-autocomplete, sky-country-field'))
        type = 'combobox';
      else if (classicTrigger || el.closest('sky-lookup')) type = 'lookup';
      else if (el.closest('sky-phone-field')) type = 'phone';
    }
    const lab = labelOf(el);
    return {
      index,
      label: lab.text,
      placeholderOnly: lab.placeholderOnly,
      tag: el.tagName,
      type,
      required:
        el.hasAttribute('required') ||
        el.getAttribute('aria-required') === 'true' ||
        el.classList.contains('x-form-text-required') ||
        !!el.closest('.x-form-item')?.querySelector('.bbui-forms-required, .x-form-required-marker'),
      id: el.id,
      value: baseType === 'checkbox' || baseType === 'radio' ? String((el as HTMLInputElement).checked) : (el as HTMLInputElement).value ?? '',
    };
  });
}

/**
 * In-page routine (serialised by Playwright — must stay self-contained): labels of the visible form
 * controls under `root`, resolved via <label for>, wrapping <label>, aria-label, aria-labelledby or
 * placeholder. Trailing colons/asterisks are stripped so classic ("Type:") and new UI ("Type") agree.
 * Controls inside an element matching `exclude` (e.g. a grid's header filters) are skipped.
 */
export function fieldLabelsIn(root: Element, exclude?: string): string[] {
  const isVisible = (el: Element): boolean => {
    const st = getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const controls = Array.from(
    root.querySelectorAll(
      'input, textarea, select, [role="combobox"], [role="textbox"], [role="checkbox"], [role="radio"]',
    ),
  )
    .filter((el) => !(el.tagName === 'INPUT' && (el as HTMLInputElement).type === 'hidden'))
    .filter((el) => !exclude || !el.closest(exclude))
    .filter(isVisible);
  const labels = new Set<string>();
  for (const el of controls) {
    let text = '';
    if (el.id) {
      const lab = root.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if (lab) text = lab.textContent ?? '';
    }
    if (!text) {
      const lab = el.closest('label');
      if (lab) text = lab.textContent ?? '';
    }
    if (!text) text = el.getAttribute('aria-label') ?? '';
    if (!text) {
      const by = el.getAttribute('aria-labelledby');
      if (by) {
        text = by
          .split(/\s+/)
          .map((id: string) => document.getElementById(id)?.textContent ?? '')
          .join(' ');
      }
    }
    if (!text) text = el.getAttribute('placeholder') ?? '';
    text = text.replace(/\s+/g, ' ').replace(/[:*\s]+$/g, '').trim();
    if (text) labels.add(text);
  }
  return [...labels];
}

/** In-page routine: describe document.activeElement (label resolved like controlsIn). */
export function describeActiveElement(): FocusInfo {
  const el = document.activeElement as HTMLElement | null;
  if (!el || el === document.body) {
    return { tag: 'BODY', type: null, role: null, name: '', label: '', id: '', insideDialog: false, isFormControl: false };
  }
  const isFormControl =
    /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) ||
    /^(combobox|textbox|checkbox|radio|listbox|spinbutton)$/.test(el.getAttribute('role') ?? '');
  const labelled =
    el.getAttribute('aria-label') ??
    (el.id ? document.querySelector(`label[for="${CSS.escape(el.id)}"]`)?.textContent : null) ??
    el.closest('label')?.textContent ??
    (el.getAttribute('aria-labelledby')
      ? el
          .getAttribute('aria-labelledby')!
          .split(/\s+/)
          .map((id: string) => document.getElementById(id)?.textContent ?? '')
          .join(' ')
      : null) ??
    null;
  // Only use text content as a name for controls/buttons/links — container text is noise.
  const name =
    labelled ?? (isFormControl || /^(BUTTON|A)$/.test(el.tagName) ? el.textContent ?? '' : `<${el.tagName.toLowerCase()}${el.getAttribute('role') ? ` role=${el.getAttribute('role')}` : ''}>`);
  return {
    tag: el.tagName,
    type: el.getAttribute('type'),
    role: el.getAttribute('role'),
    name: name.replace(/\s+/g, ' ').trim().slice(0, 60),
    label: (labelled ?? '').replace(/\s+/g, ' ').replace(/[:*\s]+$/g, '').trim().slice(0, 60),
    id: el.id,
    insideDialog: !!el.closest('.x-window, [role="dialog"], [role="alertdialog"], sky-modal'),
    isFormControl,
  };
}
