import { expect, type Locator, type Page } from '@playwright/test';

import type { FeatureConfig, FillValue, RecordRef, RowMatch, SectionConfig, TabConfig } from '../config/types';
import { newUiRecordUrl } from '../env';

import {
  alnum,
  controlsIn,
  describeActiveElement,
  exact,
  fieldLabelsIn,
  labelMatches,
  normLabel,
  rx,
  type ConfirmInfo,
  type ControlInfo,
  type FocusInfo,
  type UiDriver,
  type ValidationState,
} from './driver';
import { completeRememberedSignIn, isSignInUrl } from './sign-in';

function cssEscape(id: string): string {
  return id.replace(/([^a-zA-Z0-9_-])/g, '\\$1');
}

/**
 * New Blackbaud CRM UI (SKY UX / Angular, hosted at app.blackbaud.com/infinity/ecrm).
 *
 * DOM map (verified 2026-09-07):
 *   page      h1 = page name; role=tablist > role=tab (aria-selected)
 *   section   role=region containing h2 "<caption> (n)"; toolbar buttons: "Add" (aria-label "dropdown button"), Filter, More options
 *   grid      role=grid "<caption> data grid"; group rows have a "Collapse group" button; data rows start with button "Context menu"
 *   menus     role=menu (overlay) > role=menuitem > button "<caption>"
 *   dialogs   role=dialog (sky-modal) — h2 title, "Close modal" button, footer Save/Cancel
 *   confirm   role=alertdialog "<prompt>" — buttons e.g. "Delete" / "No"
 *   URL       …/pages/{pageId}/records/{recordId}?envid&svcid ; active tab appended as "…-active-tab={tabId}"
 */
export class NewUiDriver implements UiDriver {
  readonly kind = 'new-ui' as const;

  constructor(readonly page: Page) {}

  // ── navigation ──────────────────────────────────────────────────────────

  async openRecordPage(feature: FeatureConfig, record: RecordRef): Promise<void> {
    await this.openRecordPageShell(feature, record, feature.tab.id);
    // Opened via the URL tab id; the default (first) tab may keep a bare URL, so trust the selected state.
    if (!(await this.isTabSelected(feature.tab))) await this.activateTab(feature.tab);
    await expect.poll(() => this.isTabSelected(feature.tab), { timeout: 15_000, message: 'feature tab is selected' }).toBe(true);
    // Any grid section may start collapsed (the SKY shell remembers the state per user).
    if (feature.section.kind !== 'data-form') await this.ensureSectionExpanded(feature.section);
    await expect(this.sectionRoot(feature.section), `section "${feature.section.caption}" renders`).toBeVisible({
      timeout: 45_000,
    });
    if (feature.section.kind === 'data-form' && feature.section.expectedFields?.length) {
      await expect
        .poll(async () => {
          const have = (await this.sectionFieldLabels(feature.section)).map((label) => normLabel(label).toLowerCase());
          return feature.section.expectedFields!.every((want) =>
            have.some((label) => label === want.toLowerCase() || label.startsWith(want.toLowerCase())),
          );
        }, { timeout: 15_000, message: `data-form section "${feature.section.caption}" fields load` })
        .toBe(true);
    }
  }

  async openRecordPageShell(feature: FeatureConfig, record: RecordRef, tabId?: string): Promise<void> {
    const url = newUiRecordUrl(feature.page.id, record.id, tabId);
    await this.page.goto(url, { waitUntil: 'domcontentloaded' });
    await completeRememberedSignIn(this.page, /app\.blackbaud\.com\/infinity/i, this.page.getByRole('heading', { level: 1 }).first());
    if (isSignInUrl(this.page.url())) {
      throw new Error(`New UI redirected to sign-in and no remembered account was offered. Run: npm run auth`);
    }
    await expect(this.page.getByRole('heading', { level: 1 }).first(), 'page heading renders').toBeVisible({
      timeout: 45_000,
    });
  }

  pageTitle(): Promise<string> {
    return this.page.title();
  }

  // ── tabs ────────────────────────────────────────────────────────────────

  tabs(): Locator {
    // The page tabset exposes role=tab elements (the tablist container itself is not reliably
    // exposed). getByRole ignores aria-hidden subtrees, so while a modal is open this resolves to the
    // modal's tabs — tab queries therefore only run before any dialog is opened.
    return this.page.getByRole('tab');
  }

  tab(cfg: TabConfig): Locator {
    if (cfg.caption === undefined) return this.tabs().nth(cfg.index ?? 0);
    return this.tabs().filter({ hasText: cfg.caption instanceof RegExp ? cfg.caption : exact(cfg.caption) });
  }

  async isTabSelected(cfg: TabConfig): Promise<boolean> {
    return (await this.tab(cfg).getAttribute('aria-selected')) === 'true';
  }

  async activateTab(cfg: TabConfig): Promise<void> {
    await this.tab(cfg).click();
    await expect.poll(() => this.isTabSelected(cfg), { timeout: 15_000 }).toBe(true);
  }

  urlHasTab(cfg: TabConfig): boolean {
    return this.page.url().toLowerCase().includes(`active-tab=${cfg.id.toLowerCase()}`);
  }

  async focusTab(cfg: TabConfig): Promise<void> {
    await this.tab(cfg).focus();
  }

  // ── sections ────────────────────────────────────────────────────────────

  /** Exact heading (a "(count)" suffix allowed), or "starts with" for list builders whose heading carries totals / counts. */
  #headingPattern(cfg: SectionConfig): RegExp {
    return cfg.captionMatch === 'prefix' ? new RegExp(`^\\s*${rx(cfg.caption)}`) : new RegExp(`^\\s*${rx(cfg.caption)}\\s*(\\(\\d+\\))?\\s*$`);
  }

  sectionRoot(cfg: SectionConfig): Locator {
    // Only the active tab's panel is rendered/visible; same-caption sections on other tabs must never match.
    // Collapsible tiles (list builders) keep their heading OUTSIDE the region, so match the region by its
    // accessible name (labelled by that heading) rather than by a heading inside it.
    const regions = this.page.getByRole('region');
    const byContent = regions.filter({ has: this.page.getByRole('heading', { level: 2, name: this.#headingPattern(cfg) }) });
    const byName = this.page.getByRole('region', { name: this.#headingPattern(cfg) });
    return byContent.or(byName).filter({ visible: true }).first();
  }

  /** List-builder sections start collapsed; the toggle is named "Expand or collapse <heading>". */
  async ensureSectionExpanded(cfg: SectionConfig): Promise<void> {
    const toggle = this.page
      .getByRole('button', { name: new RegExp(`^Expand or collapse ${rx(cfg.caption)}`) })
      .filter({ visible: true })
      .first();
    // Not every section is collapsible; only act when the toggle exists.
    const hasToggle = await toggle.waitFor({ state: 'visible', timeout: 10_000 }).then(() => true).catch(() => false);
    if (hasToggle && (await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
  }

  sectionHeading(cfg: SectionConfig): Locator {
    return this.sectionRoot(cfg).getByRole('heading', { level: 2, name: this.#headingPattern(cfg) }).first();
  }

  async sectionFieldLabels(cfg: SectionConfig): Promise<string[]> {
    const root = this.sectionRoot(cfg);
    if (cfg.kind === 'data-list') {
      const headers = await root.getByRole('columnheader').allInnerTexts();
      return headers.map(normLabel).filter(Boolean);
    }
    // Data-form (view) sections render <dt>label</dt><dd>value</dd> description lists.
    const dts = await root.locator('dt, .sky-key-info-label, label').allInnerTexts();
    return [...new Set(dts.map(normLabel).filter(Boolean))];
  }

  // ── rows ────────────────────────────────────────────────────────────────

  dataRows(section: Locator): Locator {
    // Data rows carry a per-row context menu button; group header rows do not.
    return section.getByRole('row').filter({ has: this.page.getByRole('button', { name: /context menu/i }) });
  }

  findRow(section: Locator, match: RowMatch): Locator {
    if (!match.cellText) return this.dataRows(section).first();
    return this.dataRows(section)
      .filter({ has: this.page.getByRole('gridcell', { name: match.cellText, exact: true }) })
      .first();
  }

  // ── menus ───────────────────────────────────────────────────────────────

  async openMenu(section: Locator, menuCaption: string): Promise<void> {
    // The dropdown trigger's accessible name is "dropdown button"; its visible text is the caption.
    await section.getByRole('button').filter({ hasText: exact(menuCaption) }).first().click();
    await expect(this.#openMenu(), `menu "${menuCaption}" opens`).toBeVisible({ timeout: 10_000 });
  }

  #openMenu(): Locator {
    return this.page.getByRole('menu').filter({ visible: true }).last();
  }

  menuItem(caption: string): Locator {
    return this.#openMenu().getByRole('button', { name: caption, exact: true }).first();
  }

  async closeMenus(): Promise<void> {
    if (await this.#openMenu().count()) await this.page.keyboard.press('Escape');
  }

  async openRowActions(row: Locator): Promise<void> {
    await row.getByRole('button', { name: /context menu/i }).first().click();
    await expect(this.#openMenu(), 'row context menu opens').toBeVisible({ timeout: 10_000 });
  }

  rowActionItem(_row: Locator, caption: string): Locator {
    return this.menuItem(caption);
  }

  sectionHeaderAction(section: Locator, caption: string): Locator {
    return section.getByRole('button', { name: caption, exact: true }).first();
  }

  // ── dialogs ─────────────────────────────────────────────────────────────

  dialog(): Locator {
    // The sky-modal host carries role=dialog but has no box of its own — never assert visibility on it.
    return this.page.getByRole('dialog').last();
  }

  dialogAnchor(): Locator {
    return this.dialog().getByRole('heading', { level: 2 }).first();
  }

  screenshotTarget(): Locator | undefined {
    return undefined; // full page — the SKY modal element clips its own content when screenshotted
  }

  async dialogTitle(): Promise<string> {
    return (await this.dialog().getByRole('heading', { level: 2 }).first().innerText()).trim();
  }

  dialogFields(): Locator {
    return this.dialog()
      .locator('input:not([type="hidden"]), textarea, select')
      .filter({ visible: true });
  }

  async dialogFieldLabels(): Promise<string[]> {
    return this.dialog().evaluate(fieldLabelsIn);
  }

  async dialogCancel(): Promise<void> {
    await this.dialog().getByRole('button', { name: 'Cancel', exact: true }).first().click();
  }

  // ── deep mode ───────────────────────────────────────────────────────────

  async dialogControls(): Promise<ControlInfo[]> {
    return this.dialog().evaluate(controlsIn);
  }

  async dialogTabs(): Promise<string[]> {
    const tabs = await this.dialog().getByRole('tab').allInnerTexts();
    return tabs.map((t) => t.trim()).filter(Boolean);
  }

  dialogControl(label: string): Promise<Locator> {
    return this.#controlByLabel(label);
  }

  async #controlByLabel(label: string): Promise<Locator> {
    const controls = await this.dialogControls();
    const hit = controls.find((c) => labelMatches(c.label, label));
    if (!hit) throw new Error(`no control labelled "${label}" in dialog — have: ${controls.map((c) => c.label || '(unlabelled)').join(', ')}`);
    return hit.id ? this.page.locator(`#${cssEscape(hit.id)}`) : this.dialogFields().nth(hit.index);
  }

  async fillField(label: string, value: FillValue): Promise<void> {
    const control = await this.#controlByLabel(label);
    if (typeof value === 'boolean') {
      await control.setChecked(value, { force: true }); // sky-checkbox hides the native input
      return;
    }
    if (typeof value === 'object') {
      // sky-autocomplete / lookup: type, then pick the matching result.
      await control.click();
      await control.fill(value.option);
      const option = this.page
        .locator('[role="option"], .sky-autocomplete-result, .sky-lookup-result')
        .filter({ visible: true })
        .filter({ hasText: new RegExp(rx(value.option), 'i') })
        .first();
      await option.click({ timeout: 10_000 });
      return;
    }
    await control.click();
    await control.fill(value);
    await control.press('Tab'); // blur → Angular updateOn:'blur' validators run
  }

  async saveDialog(): Promise<void> {
    await this.dialog().getByRole('button', { name: 'Save', exact: true }).first().click();
  }

  async validationErrors(): Promise<ValidationState> {
    // SKY UX: a danger alert summarises, inline sky-form-error per field, aria-invalid on the control.
    const state = await this.dialog().evaluate((root) => {
      const vis = (el: Element): boolean => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      };
      const texts = Array.from(
        root.querySelectorAll('.sky-alert-danger, sky-form-error, .sky-form-error, .sky-status-indicator, [role="alert"]'),
      )
        .filter(vis)
        .map((el) => (el.textContent ?? '').replace(/\s+/g, ' ').replace(/^Error:\s*/i, '').trim())
        .filter(Boolean);
      const fields = Array.from(root.querySelectorAll('[aria-invalid="true"], .ng-invalid.ng-touched'))
        .filter((el) => /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && vis(el))
        .map((el) => {
          const lab = el.id ? root.querySelector(`label[for="${CSS.escape(el.id)}"]`)?.textContent ?? '' : '';
          return (lab || el.getAttribute('aria-label') || '').replace(/[:*\s]+$/g, '').trim();
        })
        .filter(Boolean);
      return { messages: Array.from(new Set(texts)), fields: Array.from(new Set(fields)) };
    });
    // Modal-level failure dialogs (e.g. server errors) render as alertdialogs — capture and dismiss.
    const alert = this.page.getByRole('alertdialog').last();
    if (await alert.count()) {
      const info = await this.confirmInfo();
      state.messages.push(info.text);
      const ok = alert.getByRole('button', { name: /^(OK|Close)$/ }).first();
      if (await ok.count()) await ok.click();
    }
    return state;
  }

  async confirmAccept(): Promise<void> {
    const yes = this.confirm().getByRole('button', { name: /^(Yes|Delete|OK)$/ }).first();
    if ((await yes.count()) === 0) throw new Error('No confirm button (Yes/Delete/OK) found on confirmation');
    await yes.click();
  }

  async rowContaining(section: Locator, text: string): Promise<Locator | undefined> {
    const rows = this.dataRows(section);
    const texts = await rows.allInnerTexts();
    const want = alnum(text);
    const i = texts.findIndex((t) => alnum(t).includes(want));
    return i >= 0 ? rows.nth(i) : undefined;
  }

  // ── confirmations ───────────────────────────────────────────────────────

  confirm(): Locator {
    return this.page.getByRole('alertdialog').last();
  }

  confirmAnchor(): Locator {
    return this.confirm().getByRole('button').first();
  }

  async confirmInfo(): Promise<ConfirmInfo> {
    const box = this.confirm();
    const buttons = (await box.getByRole('button').filter({ visible: true }).allInnerTexts()).map((b) => b.trim());
    const raw = (await box.innerText()).trim();
    // The prompt is the first non-button line of the dialog text.
    const text =
      raw
        .split('\n')
        .map((l) => l.trim())
        .find((l) => l && !buttons.includes(l)) ?? raw;
    const focused = await this.focusedElement();
    return { text, buttons, focusedButton: focused.tag === 'BUTTON' && focused.insideDialog ? focused.name : null };
  }

  async confirmDecline(): Promise<void> {
    const decline = this.confirm().getByRole('button', { name: /^(No|Cancel)$/ }).first();
    if ((await decline.count()) === 0) throw new Error('No non-destructive button (No/Cancel) found on confirmation');
    await decline.click();
  }

  // ── focus ───────────────────────────────────────────────────────────────

  async focusedElement(): Promise<FocusInfo> {
    return this.page.evaluate(describeActiveElement);
  }
}
