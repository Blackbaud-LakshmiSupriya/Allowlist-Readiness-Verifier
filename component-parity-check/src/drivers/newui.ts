import { expect, type Locator, type Page } from '@playwright/test';

import { isGridSection, type FeatureConfig, type FillValue, type RecordRef, type RowMatch, type SectionConfig, type TabConfig } from '../config/types';
import { newUiFunctionalAreaUrl, newUiRecordUrl } from '../env';

import {
  alnum,
  controlsIn,
  describeActiveElement,
  exact,
  fieldLabelsIn,
  labelMatches,
  normLabel,
  OVERFLOW_CAPTION,
  rx,
  UTILITY_CAPTION,
  type ConfirmInfo,
  type ControlInfo,
  type FieldPair,
  type FocusInfo,
  type GridSnapshot,
  type RenderedSection,
  type UiDriver,
  type ValidationState,
  type Caption,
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
    if (feature.section.kind === 'list-builder') await this.ensureSectionExpanded(feature.section);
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

  async openRecordPageShell(feature: Pick<FeatureConfig, 'page'>, record: RecordRef, tabId?: string): Promise<void> {
    const url = newUiRecordUrl(feature.page.id, record.id, tabId);
    await this.page.goto(url, { waitUntil: 'domcontentloaded' });
    await completeRememberedSignIn(this.page, /app\.blackbaud\.com\/infinity/i, this.page.getByRole('heading', { level: 1 }).first());
    if (isSignInUrl(this.page.url())) {
      throw new Error(`New UI redirected to sign-in and no remembered account was offered. Run: npm run auth`);
    }
    await expect(this.page.getByRole('heading', { level: 1 }).first(), 'page heading renders').toBeVisible({
      timeout: 45_000,
    });
    const problem = await this.environmentProblem();
    if (problem) throw new Error(`ENVIRONMENT: ${problem}`);
    await this.acceptConsentBanner();
  }

  /**
   * Click Accept on the cookie-consent bar (an IFRAME from app.blackbaud.com/consent-management/) right
   * after the page opens — the only safe moment: nothing is located, hovered or mid-click yet, so the
   * click cannot disturb a pending interaction. Late-appearing banners are still style-hidden by
   * dismissConsentOverlay() before every snip.
   */
  async acceptConsentBanner(): Promise<void> {
    const frame = this.page.locator('iframe[src*="consent-management"]').first();
    try {
      await this.page.frameLocator('iframe[src*="consent-management"]').getByRole('button', { name: 'Accept', exact: true }).first().click({ timeout: 5_000 });
      await frame.waitFor({ state: 'hidden', timeout: 5_000 }).catch(() => undefined);
    } catch {
      // No banner this time (already accepted, or it loads late) — the snip-time style hide still guards.
    }
  }

  pageTitle(): Promise<string> {
    return this.page.title();
  }

  /**
   * ng serve paints a full-screen "Compiled with problems" iframe over the app when the local bundle does not
   * compile (e.g. while npm install replaces node_modules). The app underneath still answers, but every click
   * lands on the overlay. That is the environment, not the component.
   */
  async environmentProblem(): Promise<string | null> {
    const overlay = this.page.locator('iframe#webpack-dev-server-client-overlay, vite-error-overlay').first();
    if (!(await overlay.isVisible().catch(() => false))) return null;
    const frame = this.page.frames().find((f) => f !== this.page.mainFrame() && /webpack-dev-server-client-overlay/.test(f.name()));
    const text = frame ? await frame.locator('body').innerText().catch(() => '') : '';
    const firstError = text.replace(/\s+/g, ' ').match(/error[^.]{0,160}/i)?.[0] ?? '';
    return `the SKY UX dev server (ng serve) shows "Compiled with problems" — the local bundle does not compile${firstError ? ` (${firstError.trim()})` : ''}. Fix the SPA build in the ng serve window, then re-run the story.`;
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

  async selectedTabCaption(): Promise<string | null> {
    // The page's own tabset comes first; a nested tabset's selected tab would be a later match.
    const text = await this.page.locator('[role="tab"][aria-selected="true"]').filter({ visible: true }).first().innerText({ timeout: 1_000 }).catch(() => null);
    return text ? text.trim() : null;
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
    // Collapsible tiles (list builders) keep their heading OUTSIDE the region, so also match the region by its
    // accessible name (labelled by that heading).
    const byContent = this.page.getByRole('region').filter({ has: this.page.getByRole('heading', { level: 2, name: this.#headingPattern(cfg) }) });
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
    // Collapsible tiles keep the heading OUTSIDE the region, so look at page level (hidden tabs' headings are
    // not visible, so the same caption on another tab is never picked).
    const inRegion = this.sectionRoot(cfg).getByRole('heading', { level: 2, name: this.#headingPattern(cfg) });
    const onPage = this.page.getByRole('heading', { level: 2, name: this.#headingPattern(cfg) });
    return inRegion.or(onPage).filter({ visible: true }).first();
  }

  async sectionHeadingText(cfg: SectionConfig): Promise<string> {
    // SKY renders caption and count in one heading element.
    return (await this.sectionHeading(cfg).innerText().catch(() => '')).trim();
  }

  async sectionFieldLabels(cfg: SectionConfig): Promise<string[]> {
    const root = this.sectionRoot(cfg);
    if (isGridSection(cfg.kind)) {
      const headers = await root.getByRole('columnheader').allInnerTexts();
      return headers.map(normLabel).filter(Boolean);
    }
    // Data-form (view) sections render <dt>label</dt><dd>value</dd> description lists.
    const dts = await root.locator('dt, .sky-key-info-label, label').allInnerTexts();
    return [...new Set(dts.map(normLabel).filter(Boolean))];
  }

  // ── section parity ──────────────────────────────────────────────────────

  async gridSnapshot(section: Locator): Promise<GridSnapshot> {
    return section.evaluate(skyGridIn);
  }

  async sectionAdvertisedCount(cfg: SectionConfig): Promise<number | undefined> {
    const text = (await this.sectionHeading(cfg).innerText().catch(() => '')).trim();
    const m = text.match(/\((\d[\d,]*)\)\s*$/);
    return m ? Number(m[1].replace(/,/g, '')) : undefined;
  }

  async hasPager(section: Locator): Promise<boolean> {
    return (await section.locator('sky-paging').locator('[aria-label*="next" i], [aria-label*="page 2" i]').filter({ visible: true }).count()) > 0;
  }

  async toolbarActionCaptions(section: Locator): Promise<string[]> {
    // The inline filter form also lives in the toolbar — its buttons (date pickers, lookups) are not actions.
    const buttons = section
      .locator('app-page-section-toolbar')
      .first()
      .locator('button:not(app-page-section-list-filter-form *)')
      .filter({ visible: true });
    const out: string[] = [];
    for (let i = 0, n = await buttons.count(); i < n; i++) {
      const btn = buttons.nth(i);
      const caption = normLabel((await btn.innerText()) || ((await btn.getAttribute('aria-label')) ?? ''));
      const overflow = OVERFLOW_CAPTION.test(caption);
      if (!caption || (UTILITY_CAPTION.test(caption) && !overflow)) continue;
      const isDropdown = await btn.evaluate((el) => !!el.closest('sky-dropdown') || el.hasAttribute('aria-haspopup'));
      if (!isDropdown) {
        out.push(caption);
        continue;
      }
      await btn.click();
      await expect(this.#openMenu(), `menu "${caption}" opens`).toBeVisible({ timeout: 10_000 });
      const items = (await this.#menuItemTexts()).map(normLabel).filter(Boolean);
      await this.closeMenus();
      out.push(...items.map((item) => (overflow ? item : `${caption} > ${item}`)));
    }
    return out;
  }

  async rowActionCaptions(row: Locator): Promise<string[]> {
    await this.openRowActions(row);
    const captions = (await this.#menuItemTexts()).map(normLabel).filter((c) => c && !UTILITY_CAPTION.test(c));
    await this.closeMenus();
    return [...new Set(captions)];
  }

  async #menuItemTexts(): Promise<string[]> {
    const menu = this.#openMenu();
    const items = await menu.getByRole('menuitem').allInnerTexts();
    return items.length ? items : menu.getByRole('button').allInnerTexts();
  }

  async openFilterForm(section: Locator): Promise<boolean> {
    // The filter form is either inline in the toolbar (already visible) or toggled by the filter button.
    if ((await this.filterFieldLabels(section)).length) return true;
    const toggle = section.locator('sky-filter-button button').filter({ visible: true }).first();
    if (!(await toggle.count())) return false;
    await toggle.click();
    await expect
      .poll(async () => (await this.filterFieldLabels(section)).length, { timeout: 10_000 })
      .toBeGreaterThan(0)
      .catch(() => undefined);
    return (await this.filterFieldLabels(section)).length > 0;
  }

  filterFieldLabels(section: Locator): Promise<string[]> {
    return section.evaluate(fieldLabelsIn, '[role="grid"], [role="treegrid"], .ag-root-wrapper');
  }

  filterTextField(section: Locator): Locator {
    // A text field of the inline filter area — never the "Find in this list" quick-search.
    return section
      .locator('input[type="text"]:not([placeholder*="find in this list" i]), input:not([type]):not([placeholder*="find in this list" i])')
      .filter({ visible: true })
      .first();
  }

  async applyFilter(section: Locator): Promise<void> {
    const apply = section.getByRole('button', { name: /apply/i }).filter({ visible: true }).first();
    if (await apply.count()) await apply.click();
    else await this.filterTextField(section).press('Enter');
  }

  async clearFilters(section: Locator): Promise<void> {
    const clear = section.getByRole('button', { name: /clear all filters/i }).filter({ visible: true }).first();
    if (await clear.count()) {
      await clear.click();
    } else {
      const field = this.filterTextField(section);
      await field.fill('');
      await field.press('Enter');
    }
  }

  async viewFormPairs(cfg: SectionConfig): Promise<FieldPair[]> {
    return this.sectionRoot(cfg).evaluate(skyPairsIn);
  }

  // ── tab parity ──────────────────────────────────────────────────────────

  async visibleTabCaptions(): Promise<string[]> {
    // getByRole('tab') also returns the active tab's nested sub-tabs; keep the first tab group only.
    return this.page.evaluate(() => {
      const tabs = Array.from(document.querySelectorAll('[role="tab"]')).filter((t) => {
        const r = t.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && !t.closest('[role="dialog"]');
      });
      const group = (t: Element): Element | null => t.closest('[role="tablist"]') ?? t.parentElement;
      const first = tabs.length ? group(tabs[0]) : null;
      return tabs.filter((t) => group(t) === first).map((t) => ((t as HTMLElement).innerText ?? '').trim()).filter(Boolean);
    });
  }

  async subTabCaptions(): Promise<string[]> {
    // The complement of visibleTabCaptions(): every visible tab outside the page's first tab group.
    return this.page.evaluate(() => {
      const tabs = Array.from(document.querySelectorAll('[role="tab"]')).filter((t) => {
        const r = t.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && !t.closest('[role="dialog"]');
      });
      const group = (t: Element): Element | null => t.closest('[role="tablist"]') ?? t.parentElement;
      const first = tabs.length ? group(tabs[0]) : null;
      return tabs.filter((t) => group(t) !== first).map((t) => ((t as HTMLElement).innerText ?? '').trim()).filter(Boolean);
    });
  }

  async activateSubTab(caption: string): Promise<void> {
    // Nested tabsets render after the page's top tabset, so the last visible match is the sub-tab.
    const tab = this.page.getByRole('tab', { name: caption, exact: true }).filter({ visible: true }).last();
    await tab.click();
    await expect(tab, `sub-tab "${caption}" is selected`).toHaveAttribute('aria-selected', 'true', { timeout: 15_000 });
  }

  // ── action parity ───────────────────────────────────────────────────────

  async openFunctionalArea(faId: string): Promise<void> {
    await this.page.goto(newUiFunctionalAreaUrl(faId), { waitUntil: 'domcontentloaded' });
    await completeRememberedSignIn(this.page, /app\.blackbaud\.com\/infinity/i, this.page.getByRole('heading', { level: 1 }).first());
    if (isSignInUrl(this.page.url())) throw new Error('New UI redirected to sign-in and no remembered account was offered. Run: npm run auth');
    await expect(this.page.getByRole('heading', { level: 1 }).first(), 'functional area heading renders').toBeVisible({ timeout: 45_000 });
    await this.acceptConsentBanner();
  }

  functionalAreaTask(caption: Caption): Locator {
    // page-functional-area-layout: <button class="sky-btn sky-btn-link-inline fa-task-btn">caption</button>
    return this.page.locator('button.fa-task-btn').filter({ hasText: exact(caption) }).first();
  }

  /** page-header.component.html: one sky-dropdown per page action group, its button text = group caption. */
  #pageActionGroupButton(groupCaption: string): Locator {
    return this.page.locator('sky-page-header-actions sky-dropdown').getByRole('button').filter({ hasText: exact(groupCaption) }).first();
  }

  async pageAction(groupCaption: string | undefined, caption: Caption): Promise<Locator> {
    if (groupCaption) {
      // SKY UX flattens a page action group that holds a SINGLE action into a plain header button (no
      // sky-dropdown; classic keeps the group menu in both cases) — fall back to the ungrouped locator
      // when the group's dropdown is not there (tool gap #3, story 4017107, 2026-12-14).
      await this.page.locator('sky-page-header-actions').first().waitFor({ state: 'visible', timeout: 10_000 }).catch(() => undefined);
      const group = this.#pageActionGroupButton(groupCaption);
      if (!(await group.isVisible().catch(() => false))) {
        return this.page.locator('sky-page-header-actions').getByRole('button').filter({ hasText: exact(caption) }).first();
      }
      await group.click();
      await expect(this.#openMenu(), `page action group "${groupCaption}" opens`).toBeVisible({ timeout: 10_000 });
      return this.#openMenu().getByRole('button').filter({ hasText: exact(caption) }).first();
    }
    return this.page.locator('sky-page-header-actions').getByRole('button').filter({ hasText: exact(caption) }).first();
  }

  async pageActionCaptions(groupCaption: string | undefined): Promise<string[]> {
    if (!groupCaption) return [];
    // Same flattening as pageAction(): a single-action group has no dropdown, so there is no menu to list.
    const group = this.#pageActionGroupButton(groupCaption);
    if (!(await group.isVisible().catch(() => false))) return [];
    await group.click();
    await expect(this.#openMenu(), `page action group "${groupCaption}" opens`).toBeVisible({ timeout: 10_000 });
    const items = (await this.#menuItemTexts()).map(normLabel).filter(Boolean);
    await this.closeMenus();
    return items;
  }

  summaryRoot(): Locator {
    return this.page.locator('sky-page-header');
  }

  async summaryAction(caption: Caption, placement: { linkField?: string; fieldCaption?: string }): Promise<Locator> {
    const root = this.summaryRoot().locator('sky-page-header-details');
    if (placement.linkField) {
      let field = root.locator(`uim-field-value[fieldname="${cssEscape(placement.linkField)}" i]`).filter({ visible: true });
      if (!(await field.count()) && placement.fieldCaption) {
        const label = new RegExp(`^\\s*${rx(placement.fieldCaption.replace(/:$/, ''))}:?\\s*$`, 'i');
        field = root.locator('.sky-description-list-content').filter({ has: this.page.locator('dt').filter({ hasText: label }) }).locator('uim-field-value').filter({ visible: true });
      }
      await expect(field, `summary field ${placement.linkField}`).toHaveCount(1);
      await field.hover();
      const related = field.locator('uim-related-action button');
      const control = await related.count() ? related : field.getByRole('button').or(field.getByRole('link'));
      await expect(control, `unique action on ${placement.linkField}`).toHaveCount(1);
      return control;
    }
    const control = root.getByRole('button', { name: caption, exact: true }).or(root.getByRole('link', { name: caption, exact: true })).filter({ visible: true });
    await expect(control, 'unique summary action').toHaveCount(1);
    return control;
  }

  isEnabled(control: Locator): Promise<boolean> {
    return control.evaluate((el) => {
      const btn = (el.closest('button') ?? el) as HTMLButtonElement;
      return !btn.disabled && btn.getAttribute('aria-disabled') !== 'true';
    });
  }

  /** SKY UX renders action icons as <sky-icon> (icon name), an svg symbol or a Font Awesome class: report the name. */
  actionIcon(control: Locator): Promise<string | null> {
    return control
      .evaluate((el) => {
        const root = (el.closest('button, a, [role="menuitem"]') ?? el) as HTMLElement;
        const skyIcon = root.querySelector('sky-icon');
        const name = skyIcon?.getAttribute('iconname') ?? skyIcon?.getAttribute('icon');
        if (name) return `sky-icon ${name}`;
        const use = root.querySelector('svg use');
        const href = use?.getAttribute('href') ?? use?.getAttribute('xlink:href');
        const sym = href ? /#(.+)$/.exec(href)?.[1] : undefined;
        if (sym) return `svg ${sym}`;
        const fa = Array.from(root.querySelectorAll('[class*="fa-"]'))
          .flatMap((n) => Array.from(n.classList))
          .find((c) => c.startsWith('fa-') && c !== 'fa');
        if (fa) return fa;
        const img = root.querySelector('img');
        const src = img?.getAttribute('src');
        if (src) return /([^/\\)'"?]+\.(?:png|gif|svg|jpe?g))/i.exec(src)?.[1] ?? 'img';
        return null;
      })
      .catch(() => null);
  }

  currentPageId(): string | undefined {
    return this.page.url().match(/\/pages\/([0-9a-f-]{36})/i)?.[1]?.toLowerCase();
  }

  /** Best-effort: the landed page is rendered when no SKY wait spinner / wait mask is visible any more. */
  async waitForPageSettled(timeoutMs = 20_000): Promise<void> {
    await this.page.waitForLoadState('networkidle', { timeout: Math.min(timeoutMs, 10_000) }).catch(() => undefined);
    const spinner = this.page.locator('sky-wait, .sky-wait, .sky-wait-mask').filter({ visible: true }).first();
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline && (await spinner.isVisible().catch(() => false))) {
      await this.page.waitForTimeout(250);
    }
    await this.page.waitForTimeout(500); // one paint after the last spinner clears
  }

  async renderedSections(): Promise<RenderedSection[]> {
    return this.page.evaluate(() => {
      const isVisible = (el: Element): boolean => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
      };
      // SKY page sections render as <app-page-section><section class="sky-box">…<h2>; a <section> has no
      // explicit role attribute, so match the box as well as any explicit region (outermost match only).
      // Collapsible sections render as <sky-tile> instead, whose title (sky-tile-title) sits OUTSIDE the content
      // region — so the tile itself is the host and its title is the heading.
      const hosts = Array.from(document.querySelectorAll('sky-tile, [role="region"], app-page-section section.sky-box'));
      const headingOf = (host: Element): HTMLElement | null =>
        (host.querySelector('sky-tile-title, .sky-tile-title, h2, h3') as HTMLElement | null) ??
        (host.getAttribute('aria-labelledby') ? document.getElementById(host.getAttribute('aria-labelledby')!) : null);
      // A tile title carries the caption as its own text node; the saved-list name and summary tag are child divs.
      const captionOf = (h: HTMLElement): string => {
        const own = Array.from(h.childNodes)
          .filter((n) => n.nodeType === Node.TEXT_NODE)
          .map((n) => n.textContent ?? '')
          .join(' ')
          .trim();
        return (own || h.innerText || '').replace(/\s*\(\d[\d,]*\)\s*$/, '').trim();
      };
      return hosts
        .filter((r) => !hosts.some((other) => other !== r && other.contains(r)))
        .filter((r) => isVisible(r) && !r.closest('[role="dialog"]'))
        .map((r) => ({ region: r, h2: headingOf(r) }))
        .filter(({ h2 }) => h2 && isVisible(h2))
        .map(({ region, h2 }) => ({
          caption: captionOf(h2!),
          placeholder: /under construction/i.test((region as HTMLElement).innerText ?? ''),
        }))
        .filter((s) => s.caption);
    });
  }

  // ── rows ────────────────────────────────────────────────────────────────

  dataRows(section: Locator): Locator {
    // Data rows carry a per-row context menu button; group header rows do not.
    return section.getByRole('row').filter({ has: this.page.getByRole('button', { name: /context menu/i }) });
  }

  sectionSearchBox(section: Locator): Locator {
    // SKY list toolbars render a "Find in this list" / "Search" input.
    return section
      .getByRole('textbox', { name: /find in this list|search/i })
      .or(section.getByPlaceholder(/find in this list|search/i))
      .first();
  }

  findRow(section: Locator, match: RowMatch): Locator {
    // A grid whose rows carry no row actions (e.g. Prospect Manager Details: only a cell link) has no context
    // menu button, so fall back to any row that has a grid cell (header rows have column headers instead).
    const anyDataRow = section.getByRole('row').filter({ has: this.page.getByRole('gridcell') });
    if (!match.cellText) return this.dataRows(section).or(anyDataRow).first();
    return anyDataRow.filter({ has: this.page.getByRole('gridcell', { name: match.cellText, exact: true }) }).first();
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

  menuItem(caption: Caption): Locator {
    return this.#openMenu().getByRole('button', { name: caption, exact: true }).first();
  }

  async closeMenus(): Promise<void> {
    if (await this.#openMenu().count()) await this.page.keyboard.press('Escape');
  }

  async openRowActions(row: Locator): Promise<void> {
    await row.getByRole('button', { name: /context menu/i }).first().click();
    await expect(this.#openMenu(), 'row context menu opens').toBeVisible({ timeout: 10_000 });
  }

  rowActionItem(_row: Locator, caption: Caption): Locator {
    return this.menuItem(caption);
  }

  rowLink(row: Locator, linkField?: string): Locator {
    // The ag-grid cell of the link field (col-id = output field id) renders the value as a <button> (or a link).
    const cell = linkField ? row.locator(`[col-id="${linkField}"]`) : row;
    return cell.getByRole('link').or(cell.getByRole('button')).filter({ visible: true }).first();
  }

  formLink(section: Locator, caption: Caption): Locator {
    // A view form's linked field label renders as a link or a link-styled button carrying the caption.
    return section.getByRole('link', { name: caption, exact: true }).or(section.getByRole('button', { name: caption, exact: true })).filter({ visible: true }).first();
  }

  sectionHeaderAction(section: Locator, caption: Caption): Locator {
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
    // The role=dialog host is box-less; the sky-modal element carries the visible modal's box.
    return this.page.locator('sky-modal, .sky-modal').filter({ visible: true }).last();
  }

  sectionShotTarget(cfg: SectionConfig): Locator {
    // The ARIA region of a tile / page-section keeps its heading OUTSIDE the region (sectionRoot):
    // photograph the enclosing host so the snip carries the caption, like classic's section box does.
    // Resolves to zero elements when no such host exists — the caller falls back to the region.
    return this.sectionRoot(cfg).locator('xpath=ancestor-or-self::*[self::sky-tile or self::app-page-section][1]');
  }

  async dismissConsentOverlay(): Promise<void> {
    // The consent banner is an IFRAME (app.blackbaud.com/consent-management/) — nothing in the page's
    // own DOM carries its text, which is why text- and button-based dismissal could never find it.
    // HIDE the iframe's fixed host by style: a pure DOM style change with no interaction risk for an
    // open menu, a pending click or a dialog.
    await this.page
      .evaluate(() => {
        for (const frame of Array.from(document.querySelectorAll<HTMLIFrameElement>('iframe[src*="consent-management"]'))) {
          let node: HTMLElement | null = frame;
          while (node && !['fixed', 'sticky'].includes(getComputedStyle(node).position)) node = node.parentElement;
          (node ?? frame).style.display = 'none';
        }
      })
      .catch(() => undefined);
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

/**
 * In-page routine (self-contained): the AG Grid under `root`. AG Grid's DOM order is not display
 * order (pinned columns live in separate containers, rows are absolutely positioned), so columns are
 * ordered by aria-colindex and rows by aria-rowindex, merging a row's cells across containers.
 */
function skyGridIn(root: Element): GridSnapshot {
  const text = (el: Element | null | undefined): string => ((el as HTMLElement | null)?.innerText ?? '').replace(/\s+/g, ' ').trim();
  const num = (el: Element | null, attr: string): number => Number(el?.getAttribute(attr) ?? NaN);
  const grid = root.querySelector('[role="grid"], [role="treegrid"]');
  if (!grid) return { columns: [], rows: [], groups: [] };

  const captions = new Map<number, string>();
  for (const h of Array.from(grid.querySelectorAll('[role="columnheader"]:not(.ag-header-group-cell)'))) {
    const i = num(h, 'aria-colindex');
    const caption = text(h.querySelector('.ag-header-cell-text') ?? h);
    if (!Number.isNaN(i) && caption && !captions.has(i)) captions.set(i, caption);
  }
  const columns = [...captions.entries()].sort((a, b) => a[0] - b[0]);

  const cellsByRow = new Map<number, Map<number, string>>();
  const groupByRow = new Map<number, string>();
  for (const row of Array.from(grid.querySelectorAll('[role="row"]'))) {
    if (row.closest('.ag-header')) continue;
    const ri = num(row, 'aria-rowindex');
    if (Number.isNaN(ri)) continue;
    if (row.classList.contains('ag-row-group')) {
      if (!groupByRow.has(ri)) groupByRow.set(ri, text(row));
      continue;
    }
    const cells = cellsByRow.get(ri) ?? new Map<number, string>();
    for (const cell of Array.from(row.querySelectorAll('[role="gridcell"]'))) {
      const ci = num(cell, 'aria-colindex');
      if (!Number.isNaN(ci)) cells.set(ci, text(cell));
    }
    if (cells.size) cellsByRow.set(ri, cells);
  }
  const rows = [...cellsByRow.entries()].sort((a, b) => a[0] - b[0]).map(([, cells]) => columns.map(([ci]) => cells.get(ci) ?? ''));
  const groups = [...groupByRow.entries()].sort((a, b) => a[0] - b[0]).map(([, g]) => g);
  return { columns: columns.map(([, c]) => c), rows, groups };
}

/**
 * In-page routine (self-contained): label → value pairs of a SKY UX view form — <dt>/<dd> description
 * lists first, then <label for> paired with its control's value (or text for display-only targets).
 */
export function skyPairsIn(root: Element): FieldPair[] {
  const text = (el: Element | null | undefined): string => ((el as HTMLElement | null)?.innerText ?? '').replace(/\s+/g, ' ').trim();
  const clean = (s: string): string => s.replace(/[:*\s]+$/g, '').trim();
  const out: FieldPair[] = [];
  const seen = new Set<string>();
  const push = (label: string, value: string): void => {
    if (!label || seen.has(label)) return;
    seen.add(label);
    out.push({ label, value });
  };
  for (const dt of Array.from(root.querySelectorAll('dt'))) {
    let dd = dt.nextElementSibling;
    while (dd && dd.tagName !== 'DD' && dd.tagName !== 'DT') dd = dd.nextElementSibling;
    push(clean(text(dt)), dd?.tagName === 'DD' ? text(dd) : '');
  }
  for (const label of Array.from(root.querySelectorAll('label[for]'))) {
    const target = document.getElementById(label.getAttribute('for') ?? '');
    if (!target) continue;
    const value =
      target instanceof HTMLInputElement && (target.type === 'checkbox' || target.type === 'radio')
        ? String(target.checked)
        : target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement
          ? target.value
          : text(target);
    push(clean(text(label)), value);
  }
  // Table-style view forms (e.g. the Wealth summary) have no <dt> or <label>: a "Label:" cell followed by its
  // value cell. Same scan as classic's extractor so both UIs skip and keep the same cells: a wrapper whose
  // child carries the colon is skipped and the child is the label — including a link (Wealth assets captions
  // every row with a Link field, "Real estate:"), whose value is the cell after the link's cell.
  const isVisible = (el: Element): boolean => {
    const st = getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  for (const el of Array.from(root.querySelectorAll('td, th, span, a, button, div.sky-font-emphasized'))) {
    if (!isVisible(el)) continue;
    const t = text(el);
    if (!/\S:$/.test(t) || t.length > 80) continue;
    if (Array.from(el.children).some((c) => /\S:$/.test(text(c)))) continue;
    let host: Element = el;
    while (!host.nextElementSibling && host.parentElement && host.parentElement !== root) host = host.parentElement;
    const valueEl = host.nextElementSibling;
    const input = valueEl?.querySelector('input, textarea, select') as HTMLInputElement | null | undefined;
    push(clean(t), input ? input.value : text(valueEl));
  }
  return out;
}
