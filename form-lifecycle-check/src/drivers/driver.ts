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
  openRecordPageShell(feature: FeatureConfig, record: RecordRef, tabId?: string): Promise<void>;
  pageTitle(): Promise<string>;

  tabs(): Locator;
  tab(cfg: TabConfig): Locator;
  isTabSelected(cfg: TabConfig): Promise<boolean>;
  activateTab(cfg: TabConfig): Promise<void>;
  /** Move keyboard focus onto the tab's focusable element (classic tabs wrap an anchor in an <li>). */
  focusTab(cfg: TabConfig): Promise<void>;
  urlHasTab(cfg: TabConfig): boolean;

  sectionRoot(cfg: SectionConfig): Locator;
  sectionHeading(cfg: SectionConfig): Locator;
  /** Column headers (data-list) or field labels (data-form) currently rendered in the section. */
  sectionFieldLabels(cfg: SectionConfig): Promise<string[]>;

  dataRows(section: Locator): Locator;
  findRow(section: Locator, match: RowMatch): Locator;

  openMenu(section: Locator, menuCaption: string): Promise<void>;
  /** A visible item in the currently open menu. */
  menuItem(caption: string): Locator;
  closeMenus(): Promise<void>;

  openRowActions(row: Locator): Promise<void>;
  rowActionItem(row: Locator, caption: string): Locator;

  sectionHeaderAction(section: Locator, caption: string): Locator;

  dialog(): Locator;
  /** An element that is visible iff the dialog is open (dialog roots can be box-less wrappers). */
  dialogAnchor(): Locator;
  /**
   * What to photograph as the open form: classic → the dialog window; new UI → undefined, meaning the
   * full page (SKY modals clip when captured as an element).
   */
  screenshotTarget(): Locator | undefined;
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

/** Escape a string for use inside a RegExp. */
export function rx(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** ^caption$ with tolerant whitespace, case-sensitive. */
export function exact(caption: string): RegExp {
  return new RegExp(`^\\s*${rx(caption)}\\s*$`);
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
 */
export function fieldLabelsIn(root: Element): string[] {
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
