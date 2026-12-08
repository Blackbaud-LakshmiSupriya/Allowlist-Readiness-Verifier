import { expect, type Locator, type Page } from '@playwright/test';

import type { FeatureConfig, FillValue, RecordRef, RowMatch, SectionConfig, TabConfig } from '../config/types';
import { classicRecordUrl } from '../env';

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

/** CSS.escape equivalent for ids used in page.locator('#…'). */
function cssEscape(id: string): string {
  return id.replace(/([^a-zA-Z0-9_-])/g, '\\$1');
}

/**
 * Classic Blackbaud CRM webshell (ExtJS 3).
 *
 * DOM map (verified on crm5740ux, 2026-09-07):
 *   tabs      .x-tab-panel.bbui-pages-tabpanel ul.x-tab-strip li  (.x-tab-strip-active = selected, .x-tab-edge = filler)
 *   section   div.bbui-pages-section-container
 *               ├ .bbui-pages-section-tbar  .bbui-pages-section-tbarcaption (caption)  button.x-btn-text (Add/Filters/More)
 *               └ .bbui-pages-section-container-contents  .x-grid3  .x-grid-group (group header)  .x-grid3-row (data row)
 *   row menu  button.bbui-pages-section-expandbutton → inline toolbar rendered inside the same .x-grid3-row
 *   menus     .x-menu.x-menu-floating  a.x-menu-item
 *   dialogs   .x-window.bbui-dialog (title .x-window-header-text; buttons Save/Cancel)
 *   confirm   .x-window.bbui-dialog-msgbox (text .ext-mb-text; buttons OK/Yes/No/Cancel — hidden ones exist)
 */
export class ClassicDriver implements UiDriver {
  readonly kind = 'classic' as const;

  constructor(readonly page: Page) {}

  // ── navigation ──────────────────────────────────────────────────────────

  async openRecordPage(feature: FeatureConfig, record: RecordRef): Promise<void> {
    await this.openRecordPageShell(feature, record, feature.tab.id);
    // Opened via the URL tab id; the default (first) tab may keep a bare URL, so trust the selected state.
    if (!(await this.isTabSelected(feature.tab))) await this.activateTab(feature.tab);
    await expect.poll(() => this.isTabSelected(feature.tab), { timeout: 15_000, message: 'feature tab is selected' }).toBe(true);
    await expect(this.sectionRoot(feature.section), `section "${feature.section.caption}" renders`).toBeVisible({
      timeout: 45_000,
    });
    // Any grid section may start collapsed (Collapsed="true" in the spec; ExtJS remembers the state per user).
    if (feature.section.kind !== 'data-form') await this.ensureSectionExpanded(feature.section);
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
    const url = classicRecordUrl(feature.page.id, record.id, tabId);
    await this.page.goto(url, { waitUntil: 'domcontentloaded' });
    const ready = this.page.locator('.bbui-pages-tabpanel, .bbui-pages-section-container').first();
    if (await completeRememberedSignIn(this.page, /crm.*blackbaud-test\.com|webshellpage/i, ready)) {
      // The hash route is dropped by the WS-Fed round-trip — navigate again now that we are signed in.
      await this.page.goto(url, { waitUntil: 'domcontentloaded' });
    }
    if (isSignInUrl(this.page.url())) {
      throw new Error(`Classic UI redirected to sign-in and no remembered account was offered. Run: npm run auth`);
    }
    // Webshell renders the page asynchronously; the tab panel is the earliest reliable "page is up" marker.
    await expect(this.page.locator('.bbui-pages-tabpanel').first(), 'webshell page renders').toBeVisible({
      timeout: 45_000,
    });
    await expect
      .poll(() => this.page.title(), { timeout: 30_000, message: 'page title updates from Home/Loading' })
      .not.toMatch(/^(Home|Loading)/);
  }

  pageTitle(): Promise<string> {
    return this.page.title();
  }

  // ── tabs ────────────────────────────────────────────────────────────────

  tabs(): Locator {
    return this.page.locator('.bbui-pages-tabpanel ul.x-tab-strip').first().locator('li:not(.x-tab-edge)');
  }

  tab(cfg: TabConfig): Locator {
    if (cfg.caption === undefined) return this.tabs().nth(cfg.index ?? 0);
    const caption = cfg.caption instanceof RegExp ? cfg.caption : exact(cfg.caption);
    return this.tabs().filter({ has: this.page.locator('.x-tab-strip-text', { hasText: caption }) });
  }

  async isTabSelected(cfg: TabConfig): Promise<boolean> {
    return this.tab(cfg).evaluate((li) => li.classList.contains('x-tab-strip-active'));
  }

  async activateTab(cfg: TabConfig): Promise<void> {
    await this.tab(cfg).locator('a.x-tab-right').click();
    await expect.poll(() => this.isTabSelected(cfg), { timeout: 15_000 }).toBe(true);
  }

  urlHasTab(cfg: TabConfig): boolean {
    return this.page.url().toLowerCase().includes(`tabid=${cfg.id.toLowerCase()}`);
  }

  async focusTab(cfg: TabConfig): Promise<void> {
    await this.tab(cfg).locator('a.x-tab-right').focus();
  }

  // ── sections ────────────────────────────────────────────────────────────

  sectionRoot(cfg: SectionConfig): Locator {
    // Once several tabs have been visited, ExtJS keeps the other tabs' sections in the DOM (hidden) —
    // a same-caption section on another tab must never be picked, so require visibility.
    return this.page
      .locator('.bbui-pages-section-container')
      .filter({ has: this.page.locator('.bbui-pages-section-tbarcaption', { hasText: this.#captionPattern(cfg) }) })
      .filter({ visible: true })
      .first();
  }

  /** Exact caption, or "starts with" for sections whose caption carries totals / counts (list builders). */
  #captionPattern(cfg: SectionConfig): RegExp {
    return cfg.captionMatch === 'prefix' ? new RegExp(`^\\s*${rx(cfg.caption)}`) : exact(cfg.caption);
  }

  sectionHeading(cfg: SectionConfig): Locator {
    return this.sectionRoot(cfg).locator('.bbui-pages-section-tbarcaption').first();
  }

  async sectionFieldLabels(cfg: SectionConfig): Promise<string[]> {
    const root = this.sectionRoot(cfg);
    if (cfg.kind === 'data-list') {
      const headers = await root.locator('.x-grid3-hd-inner').allInnerTexts();
      return headers.map(normLabel).filter(Boolean);
    }
    // Data-form (view) sections render "Label:" cells in a table.
    const cells = await root
      .locator('.bbui-pages-section-container-contents')
      .locator('td, label, .bbui-forms-field-label, span')
      .filter({ hasText: /\S:$/ })
      .allInnerTexts();
    return [...new Set(cells.map(normLabel).filter(Boolean))];
  }

  // ── rows ────────────────────────────────────────────────────────────────

  dataRows(section: Locator): Locator {
    return section.locator('.x-grid3-row');
  }

  findRow(section: Locator, match: RowMatch): Locator {
    if (!match.cellText) return this.dataRows(section).first();
    // Accessible row name is built from VISIBLE cells only, e.g. "Address 1223 (Current) Yes 6/16/2025".
    return section
      .locator('.x-grid3-row')
      .filter({ has: this.page.getByRole('row', { name: new RegExp(`^${rx(match.cellText)}(\\s|$)`) }) })
      .first();
  }

  // ── menus ───────────────────────────────────────────────────────────────

  async openMenu(section: Locator, menuCaption: string): Promise<void> {
    await section.locator('.bbui-pages-section-tbar').getByRole('button', { name: menuCaption, exact: true }).click();
    await expect(this.#openMenu(), `menu "${menuCaption}" opens`).toBeVisible({ timeout: 10_000 });
  }

  #openMenu(): Locator {
    return this.page.locator('.x-menu.x-menu-floating').filter({ visible: true }).last();
  }

  menuItem(caption: string): Locator {
    return this.#openMenu().locator('a.x-menu-item').filter({ hasText: exact(caption) }).first();
  }

  async closeMenus(): Promise<void> {
    if (await this.#openMenu().count()) await this.page.keyboard.press('Escape');
  }

  /** List-builder sections start collapsed (Collapsed="true" in the spec): open them so the grid renders. */
  async ensureSectionExpanded(cfg: SectionConfig): Promise<void> {
    const root = this.sectionRoot(cfg);
    // ExtJS shows exactly one of the expand / collapse buttons (the other sits in an x-hide-display cell), and
    // remembers the state per user — so only click when the expand button is the visible one.
    const expander = root.locator('button.bbui-pages-section-expandsection-button').first();
    if (await expander.isVisible().catch(() => false)) await expander.click();
    // The wrapper divs report no box of their own; the grid is what must be on screen.
    await expect(root.locator('.x-grid3').first(), `section "${cfg.caption}" expands and its grid renders`).toBeVisible({ timeout: 30_000 });
  }

  async openRowActions(row: Locator): Promise<void> {
    const expander = row.locator('button.bbui-pages-section-expandbutton').first();
    if (await expander.isVisible().catch(() => false)) {
      // The expander toggles: a row the data list already expanded (the just-added row is shown open) would
      // collapse on a click, so only click a row that is still closed.
      const expanded = /x-grid3-row-expanded/.test((await row.getAttribute('class').catch(() => '')) ?? '');
      if (!expanded) await expander.click();
      await expect(row, 'row expands to reveal its action toolbar').toHaveClass(/x-grid3-row-expanded/, { timeout: 10_000 });
      return;
    }
    // List-builder grids have no row expander: selecting the row enables its actions in the section toolbar.
    await row.locator('.x-grid3-cell-inner').filter({ visible: true }).first().click();
    await expect(row, 'row is selected').toHaveClass(/x-grid3-row-selected/, { timeout: 10_000 });
  }

  rowActionItem(row: Locator, caption: string): Locator {
    // Data lists: the expanded row carries its own toolbar. List builders: the section toolbar acts on the selected row.
    const inRow = row.getByRole('button', { name: caption, exact: true });
    const inToolbar = row
      .locator('xpath=ancestor::div[contains(@class, "bbui-pages-section-container")][1]')
      .locator('.bbui-pages-section-tbar')
      .getByRole('button', { name: caption, exact: true });
    return inRow.or(inToolbar).filter({ visible: true }).first();
  }

  sectionHeaderAction(section: Locator, caption: string): Locator {
    return section.locator('.bbui-pages-section-tbar').getByRole('button', { name: caption, exact: true }).first();
  }

  // ── dialogs ─────────────────────────────────────────────────────────────

  dialog(): Locator {
    return this.page.locator('.x-window.bbui-dialog:not(.bbui-dialog-msgbox)').filter({ visible: true }).last();
  }

  dialogAnchor(): Locator {
    return this.dialog();
  }

  screenshotTarget(): Locator | undefined {
    return this.dialog();
  }

  async dialogTitle(): Promise<string> {
    return (await this.dialog().locator('.x-window-header-text').first().innerText()).trim();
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
    await this.dialog().getByRole('button', { name: 'Cancel', exact: true }).filter({ visible: true }).first().click();
  }

  // ── deep mode ───────────────────────────────────────────────────────────

  async dialogControls(): Promise<ControlInfo[]> {
    return this.dialog().evaluate(controlsIn);
  }

  async dialogTabs(): Promise<string[]> {
    const tabs = await this.dialog().locator('ul.x-tab-strip li:not(.x-tab-edge) .x-tab-strip-text').allInnerTexts();
    return tabs.map((t) => t.trim()).filter(Boolean);
  }

  dialogControl(label: string): Promise<Locator> {
    return this.#controlByLabel(label);
  }

  async fillField(label: string, value: FillValue): Promise<void> {
    const control = await this.#controlByLabel(label);
    if (typeof value === 'boolean') {
      await control.setChecked(value);
      return;
    }
    if (typeof value === 'object') {
      // ExtJS combo: open via its trigger, pick the list item by text.
      await control.locator('xpath=ancestor::*[contains(@class,"x-form-field-wrap")][1]//img[contains(@class,"x-form-trigger")]').first().click();
      await this.page
        .locator('.x-combo-list')
        .filter({ visible: true })
        .last()
        .locator('.x-combo-list-item')
        .filter({ hasText: exact(value.option) })
        .first()
        .click();
      return;
    }
    await control.click();
    await control.fill(value);
    await control.press('Tab'); // commit the value (ExtJS fires change on blur)
  }

  async #controlByLabel(label: string): Promise<Locator> {
    const controls = await this.dialogControls();
    const hit = controls.find((c) => labelMatches(c.label, label));
    if (!hit) throw new Error(`no control labelled "${label}" in dialog — have: ${controls.map((c) => c.label || '(unlabelled)').join(', ')}`);
    return hit.id ? this.page.locator(`#${cssEscape(hit.id)}`) : this.dialogFields().nth(hit.index);
  }

  async saveDialog(): Promise<void> {
    await this.dialog().getByRole('button', { name: 'Save', exact: true }).filter({ visible: true }).first().click();
  }

  async validationErrors(): Promise<ValidationState> {
    const messages: string[] = [];
    const fields = new Set<string>();
    // Server/client validation surfaces as a message box ("Required field missing:  Email address").
    const boxes = this.page.locator('.x-window.bbui-dialog-msgbox').filter({ visible: true });
    const boxCount = await boxes.count();
    for (let i = 0; i < boxCount; i++) {
      const text = (await boxes.nth(i).locator('.ext-mb-text').first().innerText()).trim();
      if (text) messages.push(text);
      const m = text.match(/Required field missing:\s*(.+)$/i) ?? text.match(/^(.+?) is required/i);
      if (m) fields.add(normLabel(m[1]));
      const box = boxes.nth(i);
      await box.getByRole('button', { name: /^OK$/ }).filter({ visible: true }).first().click();
      await expect(box).toBeHidden({ timeout: 5_000 }).catch(() => undefined);
    }
    // Field-level markers (ExtJS invalid class + qtip) only exist while the form dialog is still open.
    if (await this.dialogAnchor().isVisible().catch(() => false)) {
      const invalid = await this.dialog().evaluate((root) =>
        Array.from(root.querySelectorAll('.x-form-invalid')).map((el) => {
          const id = el.id;
          const lab = id ? root.querySelector(`label[for="${CSS.escape(id)}"]`)?.textContent ?? '' : '';
          return { label: lab.replace(/[:*\s]+$/g, '').trim(), tip: el.getAttribute('ext:qtip') ?? el.getAttribute('qtip') ?? el.getAttribute('title') ?? '' };
        }),
      );
      for (const inv of invalid) {
        if (inv.label) fields.add(inv.label);
        if (inv.tip) messages.push(inv.tip);
      }
    }
    return { messages, fields: [...fields] };
  }

  async confirmAccept(): Promise<void> {
    const yes = this.confirm().getByRole('button', { name: /^(Yes|Delete|OK)$/ }).filter({ visible: true }).first();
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
    return this.page.locator('.x-window.bbui-dialog-msgbox').filter({ visible: true }).last();
  }

  confirmAnchor(): Locator {
    return this.confirm();
  }

  async confirmInfo(): Promise<ConfirmInfo> {
    const box = this.confirm();
    const text = (await box.locator('.ext-mb-text').first().innerText()).trim();
    const buttons = (await box.getByRole('button').filter({ visible: true }).allInnerTexts()).map((b) => b.trim());
    const focused = await this.focusedElement();
    return { text, buttons, focusedButton: focused.tag === 'BUTTON' && focused.insideDialog ? focused.name : null };
  }

  async confirmDecline(): Promise<void> {
    const decline = this.confirm().getByRole('button', { name: /^(No|Cancel)$/ }).filter({ visible: true }).first();
    if ((await decline.count()) === 0) throw new Error('No non-destructive button (No/Cancel) found on confirmation');
    await decline.click();
  }

  // ── focus ───────────────────────────────────────────────────────────────

  async focusedElement(): Promise<FocusInfo> {
    return this.page.evaluate(describeActiveElement);
  }
}
