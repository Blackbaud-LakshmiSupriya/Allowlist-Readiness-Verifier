import { expect, type Locator, type Page } from '@playwright/test';

import { isGridSection, type FeatureConfig, type FillValue, type RecordRef, type RowMatch, type SectionConfig, type TabConfig } from '../config/types';
import { classicFunctionalAreaUrl, classicRecordUrl } from '../env';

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
  waitForQuietPage,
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
    if (feature.section.kind === 'list-builder') await this.ensureSectionExpanded(feature.section);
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
    // Previously opened pages stay in the DOM hidden, so only the visible panel counts.
    const panel = this.page.locator('.bbui-pages-tabpanel:visible').first();
    try {
      await panel.waitFor({ state: 'visible', timeout: 45_000 });
    } catch {
      // Still on the "Connecting to server…" splash: the local IIS application is warming up (or recycled after
      // many runs). That is the environment, not the component — reload once, and if it persists say so in words
      // the verifier recognises as an environment failure.
      const problem = await this.environmentProblem();
      if (!problem) await expect(panel, 'webshell page renders').toBeVisible({ timeout: 1_000 });
      await this.page.goto(url, { waitUntil: 'domcontentloaded' });
      try {
        await panel.waitFor({ state: 'visible', timeout: 60_000 });
      } catch {
        throw new Error(`ENVIRONMENT: ${(await this.environmentProblem()) ?? problem} (seen for 45 s, then again for 60 s after a reload)`);
      }
    }
    await expect
      .poll(() => this.page.title(), { timeout: 30_000, message: 'page title updates from Home/Loading' })
      .not.toMatch(/^(Home|Loading)/);
  }

  pageTitle(): Promise<string> {
    return this.page.title();
  }

  /**
   * The webshell splash still up means the local IIS application is not answering (warming up, recycled, down);
   * its "The specified page could not be loaded" panel (with "Access denied" in the sidebar) means the app server
   * refused the request for this session. Neither says anything about the component.
   */
  async environmentProblem(): Promise<string | null> {
    const panel = await this.page.locator('.bbui-pages-tabpanel:visible').first().isVisible().catch(() => false);
    if (panel) return null;
    if (await this.page.getByText(/Connecting to server/i).isVisible().catch(() => false)) {
      return 'the local classic CRM did not answer — the webshell is still on "Connecting to server…" (IIS application warming up or down). Re-run the story.';
    }
    if (await this.page.getByText(/The specified page could not be loaded/i).isVisible().catch(() => false)) {
      const denied = await this.page.getByText(/Access denied/i).first().isVisible().catch(() => false);
      return `the local classic CRM refused the page — the webshell shows "The specified page could not be loaded"${denied ? ' and "Access denied" in its sidebar (the app server rejected this session)' : ''}. Re-run the story; if it persists, open the page once by hand in Chrome.`;
    }
    return null;
  }

  // ── tabs ────────────────────────────────────────────────────────────────

  tabs(): Locator {
    return this.page.locator('.bbui-pages-tabpanel:visible ul.x-tab-strip').first().locator('li:not(.x-tab-edge)');
  }

  tab(cfg: TabConfig): Locator {
    if (cfg.caption === undefined) return this.tabs().nth(cfg.index ?? 0);
    const caption = cfg.caption instanceof RegExp ? cfg.caption : exact(cfg.caption);
    return this.tabs().filter({ has: this.page.locator('.x-tab-strip-text', { hasText: caption }) });
  }

  async isTabSelected(cfg: TabConfig): Promise<boolean> {
    const tab = this.tab(cfg);
    if (cfg.caption === undefined || await tab.count()) return tab.evaluate((li) => li.classList.contains('x-tab-strip-active'));
    // A PageRedirect can select a nested tab instead of one in the first strip.
    const caption = cfg.caption instanceof RegExp ? cfg.caption : exact(cfg.caption);
    return await this.page.locator('ul.x-tab-strip li.x-tab-strip-active .x-tab-strip-text').filter({ visible: true }).filter({ hasText: caption }).count() === 1;
  }

  async selectedTabCaption(): Promise<string | null> {
    // The <li> itself carries x-tab-strip-active; the page's own strip comes before any nested one.
    const text = await this.page.locator('ul.x-tab-strip li.x-tab-strip-active .x-tab-strip-text').filter({ visible: true }).first().innerText({ timeout: 1_000 }).catch(() => null);
    return text ? text.trim() : null;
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

  /**
   * Exact caption, or "starts with" for sections whose caption carries totals / counts (list builders). Data
   * lists append their row count to a static caption ("Prospect Manager Details (1)"), so an exact match
   * tolerates that suffix — as the SKY UX driver does.
   */
  #captionPattern(cfg: SectionConfig): RegExp {
    return cfg.captionMatch === 'prefix' ? new RegExp(`^\\s*${rx(cfg.caption)}`) : new RegExp(`^\\s*${rx(cfg.caption)}\\s*(\\(\\d[\\d,]*\\))?\\s*$`);
  }

  /**
   * List-builder sections start collapsed (Collapsed="true" in the spec). ExtJS shows exactly one of the
   * expand / collapse buttons and remembers the state per user, so click only when the expand button is visible.
   */
  async ensureSectionExpanded(cfg: SectionConfig): Promise<void> {
    const root = this.sectionRoot(cfg);
    const expander = root.locator('button.bbui-pages-section-expandsection-button').first();
    if (await expander.isVisible().catch(() => false)) await expander.click();
    // Grid sections: the grid is what must be on screen (the wrapper divs report no box of their own). A list whose
    // query does not return leaves the section on "Loading…": that is the classic server (or a service it calls)
    // not answering, which the verifier treats as an environment failure (re-run), not as SKY UX evidence.
    if (cfg.kind === 'data-list' || cfg.kind === 'list-builder') {
      const grid = root.locator('.x-grid3').first();
      try {
        await grid.waitFor({ state: 'visible', timeout: 60_000 });
      } catch {
        const loading = await root.getByText(/^\s*Loading(\.\.\.|…)?\s*$/).isVisible().catch(() => false);
        if (loading) {
          throw new Error(`ENVIRONMENT: the classic list "${cfg.caption}" was still loading after 60 s — its data query did not return (classic server or a service it calls). Re-run the story; if it persists, open the section once by hand in Chrome.`);
        }
        await expect(grid, `section "${cfg.caption}" expands and its grid renders`).toBeVisible({ timeout: 1_000 });
      }
    }
  }

  sectionHeading(cfg: SectionConfig): Locator {
    return this.sectionRoot(cfg).locator('.bbui-pages-section-tbarcaption').first();
  }

  async sectionHeadingText(cfg: SectionConfig): Promise<string> {
    // The classic toolbar renders the caption and its "(n)" count as TWO text items (BBUI sectiontoolbar.js:
    // .bbui-pages-section-tbarcaption + .bbui-pages-section-tbarcaption-detail) — read both, like the person sees it.
    const caption = (await this.sectionHeading(cfg).innerText().catch(() => '')).trim();
    const detail = (await this.sectionRoot(cfg).locator('.bbui-pages-section-tbarcaption-detail').first().innerText().catch(() => '')).trim();
    return detail ? `${caption} ${detail}` : caption;
  }

  async sectionFieldLabels(cfg: SectionConfig): Promise<string[]> {
    const root = this.sectionRoot(cfg);
    if (isGridSection(cfg.kind)) {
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

  // ── section parity ──────────────────────────────────────────────────────

  async gridSnapshot(section: Locator): Promise<GridSnapshot> {
    return section.evaluate(classicGridIn);
  }

  async sectionAdvertisedCount(cfg: SectionConfig): Promise<number | undefined> {
    const text = (await this.sectionHeadingText(cfg).catch(() => '')).trim();
    const m = text.match(/\((\d[\d,]*)\)\s*$/);
    return m ? Number(m[1].replace(/,/g, '')) : undefined;
  }

  async hasPager(section: Locator): Promise<boolean> {
    return (await section.locator('.x-tbar-page-next, .x-paging-info, .bbui-pages-section-paging').filter({ visible: true }).count()) > 0;
  }

  async toolbarActionCaptions(section: Locator): Promise<string[]> {
    // ExtJS buttons: <table class="x-btn"> … <em class="x-btn-arrow|x-btn-split"><button>Caption</button>.
    const buttons = section.locator('.bbui-pages-section-tbar table.x-btn').filter({ visible: true });
    const out: string[] = [];
    for (let i = 0, n = await buttons.count(); i < n; i++) {
      const btn = buttons.nth(i);
      const caption = normLabel(await btn.innerText());
      const overflow = OVERFLOW_CAPTION.test(caption);
      if (!caption || (UTILITY_CAPTION.test(caption) && !overflow)) continue;
      if (!(await btn.locator('em.x-btn-arrow, em.x-btn-split').count())) {
        out.push(caption);
        continue;
      }
      await btn.locator('button').first().click();
      await expect(this.#openMenu(), `menu "${caption}" opens`).toBeVisible({ timeout: 10_000 });
      const items = (await this.#openMenu().locator('a.x-menu-item').filter({ visible: true }).allInnerTexts()).map(normLabel).filter(Boolean);
      await this.closeMenus();
      out.push(...items.map((item) => (overflow ? item : `${caption} > ${item}`)));
    }
    return out;
  }

  async rowActionCaptions(row: Locator): Promise<string[]> {
    await this.openRowActions(row);
    const captions = (await row.getByRole('button').filter({ visible: true }).allInnerTexts())
      .map(normLabel)
      .filter((c) => c && !UTILITY_CAPTION.test(c));
    // Collapse the row again so later steps see the grid as it was.
    await row.locator('button.bbui-pages-section-expandbutton').first().click().catch(() => undefined);
    return [...new Set(captions)];
  }

  async openFilterForm(section: Locator): Promise<boolean> {
    if ((await this.filterFieldLabels(section)).length) return true;
    const toggle = section.locator('.bbui-pages-section-tbar').getByRole('button', { name: /^Filters?$/ }).filter({ visible: true }).first();
    if (!(await toggle.count())) return false;
    await toggle.click();
    await expect
      .poll(async () => (await this.filterFieldLabels(section)).length, { timeout: 10_000 })
      .toBeGreaterThan(0)
      .catch(() => undefined);
    return (await this.filterFieldLabels(section)).length > 0;
  }

  filterFieldLabels(section: Locator): Promise<string[]> {
    return section.evaluate(fieldLabelsIn, '.x-grid3');
  }

  filterTextField(section: Locator): Locator {
    // Classic renders the quick-search as the list's filter field; further filter inputs follow it.
    return section.locator('input.x-form-text').filter({ visible: true }).first();
  }

  async applyFilter(section: Locator): Promise<void> {
    const apply = section.getByRole('button', { name: /^Apply$/i }).filter({ visible: true }).first();
    if (await apply.count()) await apply.click();
    else await this.filterTextField(section).press('Enter');
  }

  async clearFilters(section: Locator): Promise<void> {
    const clear = section.getByRole('button', { name: /clear all filters/i }).filter({ visible: true }).first();
    if (await clear.count()) {
      await clear.click();
    }

    const search = this.sectionSearchBox(section);
    if (await search.count()) {
      const value = await search.inputValue().catch(() => '');
      if (value) {
        await search.fill('');
        await search.press('Enter');
      }
    }
  }

  async viewFormPairs(cfg: SectionConfig): Promise<FieldPair[]> {
    return this.sectionRoot(cfg).locator('.bbui-pages-section-container-contents').first().evaluate(classicPairsIn);
  }

  // ── tab parity ──────────────────────────────────────────────────────────

  async visibleTabCaptions(): Promise<string[]> {
    const texts = await this.tabs().filter({ visible: true }).locator('.x-tab-strip-text').allInnerTexts();
    return texts.map((t) => t.trim()).filter(Boolean);
  }

  async subTabCaptions(): Promise<string[]> {
    // Every visible strip after the page's top strip belongs to the active tab's nested tabs.
    const strips = this.page.locator('.bbui-pages-tabpanel:visible ul.x-tab-strip').filter({ visible: true });
    const out: string[] = [];
    for (let i = 1, n = await strips.count(); i < n; i++) {
      out.push(...(await strips.nth(i).locator('li:not(.x-tab-edge) .x-tab-strip-text').allInnerTexts()).map((t) => t.trim()).filter(Boolean));
    }
    return out;
  }

  async activateSubTab(caption: string): Promise<void> {
    // Nested strips render after the page's top strip, so the last visible match is the sub-tab.
    const li = this.page
      .locator('ul.x-tab-strip li:not(.x-tab-edge)')
      .filter({ has: this.page.locator('.x-tab-strip-text', { hasText: exact(caption) }) })
      .filter({ visible: true })
      .last();
    await li.locator('a.x-tab-right').click();
    await expect(li, `sub-tab "${caption}" is selected`).toHaveClass(/x-tab-strip-active/, { timeout: 15_000 });
  }

  // ── action parity ───────────────────────────────────────────────────────

  async openFunctionalArea(faId: string): Promise<void> {
    const url = classicFunctionalAreaUrl(faId);
    await this.page.goto(url, { waitUntil: 'domcontentloaded' });
    const ready = this.page.locator('.x-panel, .x-tab-panel').first();
    if (await completeRememberedSignIn(this.page, /crm.*blackbaud-test\.com|webshellpage/i, ready)) {
      await this.page.goto(url, { waitUntil: 'domcontentloaded' });
    }
    if (isSignInUrl(this.page.url())) throw new Error('Classic UI redirected to sign-in and no remembered account was offered. Run: npm run auth');
    await expect
      .poll(() => this.page.title(), { timeout: 45_000, message: 'functional area title updates from Home/Loading' })
      .not.toMatch(/^(Loading)/);
  }

  functionalAreaTask(caption: Caption): Locator {
    return this.#taskLink(caption);
  }

  /** A visible task link / button outside the page's sections and dialogs (explorer bar, task panels). */
  #taskLink(caption: Caption, root: Page | Locator = this.page): Locator {
    return root
      .locator(':is(a, button, .x-btn-text):not(.bbui-pages-section-container *):not(.x-window *)')
      .filter({ hasText: exact(caption) })
      .filter({ visible: true })
      .first();
  }

  async pageAction(groupCaption: string | undefined, caption: Caption): Promise<Locator> {
    // Classic lists page action groups as always-open task panels — nothing to expand.
    return this.#taskLink(caption, groupCaption ? this.#pageActionGroup(groupCaption).locator('.x-panel-body') : this.page);
  }

  #pageActionGroup(groupCaption: string): Locator {
    return this.page
      .locator('.x-panel')
      .filter({ has: this.page.locator('.x-panel-header-text, .x-panel-header', { hasText: exact(groupCaption) }) })
      .filter({ visible: true })
      .last();
  }

  async pageActionCaptions(groupCaption: string | undefined): Promise<string[]> {
    if (!groupCaption) return [];
    const items = await this.#pageActionGroup(groupCaption).locator('.x-panel-body').locator('a, button').filter({ visible: true }).allInnerTexts();
    return items.map(normLabel).filter(Boolean);
  }

  summaryRoot(scopeId?: string): Locator {
    return scopeId
      ? this.page.locator(`[id$="_section_${cssEscape(scopeId)}" i]`)
      : this.page.locator('.bbui-pages-pagesection-explorerbar, .bbui-pages-pagesection-summary');
  }

  async summaryAction(caption: Caption, placement: { scopeId?: string; linkField?: string }): Promise<Locator> {
    const root = this.summaryRoot(placement.scopeId);
    if (placement.linkField) {
      const fieldSelector = `[id$="_${cssEscape(placement.linkField)}_value" i]`;
      const field = root.locator(fieldSelector).filter({ visible: true });
      await expect(field, `summary field ${placement.linkField}`).toHaveCount(1);
      if (await field.evaluate((el) => el.matches('a[href="#"], button, [role="button"]'))) return field;
      await expect(field).toBeVisible();
      if (!(await field.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        return rect.top >= 0 && rect.bottom <= innerHeight;
      }))) await field.scrollIntoViewIfNeeded();
      // ExtJS replaces the hovered field with a floating clone. Locator.hover retries against that
      // clone forever; move the pointer once onto an actual text rect, then wait for the real action.
      const point = await field.evaluate((el) => {
        for (const rect of Array.from(el.getClientRects())) {
          const x = rect.x + rect.width / 2;
          const y = rect.y + rect.height / 2;
          if (rect.width && rect.height && el.contains(document.elementFromPoint(x, y))) return { x, y };
        }
        throw new Error('Summary field is obscured; cannot reveal its hover action');
      });
      await this.page.mouse.move(point.x, point.y);
      const hover = this.page.locator('.bbui-forms-fieldmapping-actionhover').filter({ has: this.page.locator(fieldSelector), visible: true });
      const control = hover.locator('.bbui-forms-fieldmapping-actionhoverlinks a').filter({ hasText: exact(caption) });
      await expect(control, `hover action on ${placement.linkField}`).toHaveCount(1);
      await expect(control).toBeVisible();
      return control;
    }
    const control = root.locator('a, button, .x-btn-text').filter({ hasText: exact(caption), visible: true });
    await expect(control, 'unique summary action').toHaveCount(1);
    return control;
  }

  isEnabled(control: Locator): Promise<boolean> {
    return control.evaluate(
      (el) => !el.closest('.x-item-disabled, .x-menu-item-disabled, .x-btn-disabled') && !(el as HTMLButtonElement).disabled,
    );
  }

  /** ExtJS renders action icons as an <img> or a background-image on the button / menu item: report the file name. */
  actionIcon(control: Locator): Promise<string | null> {
    return control
      .evaluate((el) => {
        const root = (el.closest('button, a, .x-menu-item, .x-btn, td') ?? el) as HTMLElement;
        const fileOf = (u: string): string | null => /([^/\\)'"?]+\.(?:png|gif|svg|jpe?g))/i.exec(u)?.[1] ?? null;
        const img = root.querySelector('img');
        if (img?.src) {
          const f = fileOf(img.src);
          if (f) return f;
        }
        for (const node of [root, ...Array.from(root.querySelectorAll<HTMLElement>('*')).slice(0, 25)]) {
          const bg = getComputedStyle(node).backgroundImage;
          if (bg && bg !== 'none') {
            const f = fileOf(bg);
            if (f) return f;
          }
        }
        return null;
      })
      .catch(() => null);
  }

  currentPageId(): string | undefined {
    return this.page.url().match(/pageId=([0-9a-f-]{36})/i)?.[1]?.toLowerCase();
  }

  async waitForPageSettled(timeoutMs = 45_000): Promise<void> {
    const mask = this.page.locator('.ext-el-mask, .x-mask-loading, .x-masked, .blockUI.blockOverlay, .bbui-mask-msg').filter({ visible: true }).first();
    const loadingText = this.page.getByText(/^\s*Loading(\.\.\.|…)?\s*$/).filter({ visible: true }).first();
    await waitForQuietPage(
      this.page,
      async () => /^Loading/i.test(await this.page.title()) || await mask.isVisible() || await loadingText.isVisible(),
      timeoutMs,
    );
  }

  async renderedSections(): Promise<RenderedSection[]> {
    return this.page.evaluate(() => {
      const isVisible = (el: Element): boolean => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
      };
      return Array.from(document.querySelectorAll('.bbui-pages-section-container'))
        .filter(isVisible)
        .map((s) => ({
          caption: ((s.querySelector('.bbui-pages-section-tbarcaption') as HTMLElement | null)?.innerText ?? '').replace(/\s*\(\d[\d,]*\)\s*$/, '').trim(),
          placeholder: false,
        }))
        .filter((s) => s.caption);
    });
  }

  // ── rows ────────────────────────────────────────────────────────────────

  dataRows(section: Locator): Locator {
    return section.locator('.x-grid3-row');
  }

  sectionSearchBox(section: Locator): Locator {
    // The list-builder / data-list toolbar search field (grey "Search" empty text) — the first visible
    // ExtJS text input inside the section; grids render their filter inputs only after the funnel opens.
    return section.locator('input.x-form-text').filter({ visible: true }).first();
  }

  findRow(section: Locator, match: RowMatch): Locator {
    if (!match.cellText) return this.dataRows(section).first();
    // A whole cell must equal the text (as SKY UX matches a gridcell): a prefix of the row's accessible name
    // would also pick a row whose cell merely starts with it ("CHKDISC income" vs "CHKDISC income historic").
    return section
      .locator('.x-grid3-row')
      .filter({ has: this.page.locator('.x-grid3-cell-inner').filter({ hasText: new RegExp(`^\\s*${rx(match.cellText)}\\s*$`) }) })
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

  menuItem(caption: Caption): Locator {
    return this.#openMenu().locator('a.x-menu-item').filter({ hasText: exact(caption) }).first();
  }

  async closeMenus(): Promise<void> {
    if (await this.#openMenu().count()) await this.page.keyboard.press('Escape');
  }

  async openRowActions(row: Locator): Promise<void> {
    await row.locator('button.bbui-pages-section-expandbutton').first().click();
    await expect(row, 'row expands to reveal its action toolbar').toHaveClass(/x-grid3-row-expanded/, { timeout: 10_000 });
  }

  rowActionItem(row: Locator, caption: Caption): Locator {
    return row.getByRole('button', { name: caption, exact: true }).filter({ visible: true }).first();
  }

  rowLink(row: Locator, _linkField?: string): Locator {
    // ExtJS renders a LinkFieldID cell as <a> inside the cell; the first visible link in the row is it.
    return row.locator('.x-grid3-cell-inner a').filter({ visible: true }).first();
  }

  formLink(section: Locator, caption: Caption): Locator {
    // A view form's linked field label renders as <a>Caption</a> inside its cell.
    return section.locator('a').filter({ hasText: typeof caption === 'string' ? exact(caption) : caption }).filter({ visible: true }).first();
  }

  sectionHeaderAction(section: Locator, caption: Caption): Locator {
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

  sectionShotTarget(cfg: SectionConfig): Locator {
    // The classic section box already carries its green caption bar.
    return this.sectionRoot(cfg);
  }

  async dismissConsentOverlay(): Promise<void> {
    // Classic has no cookie-consent overlay.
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

/**
 * In-page routine (self-contained): the ExtJS grid under `root`. Header cells and row cells share
 * column indexes; hidden columns stay in the DOM with display:none, so visibility is read per header.
 */
function classicGridIn(root: Element): GridSnapshot {
  const isVisible = (el: Element): boolean => {
    const st = getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const text = (el: Element | null | undefined): string => ((el as HTMLElement | null)?.innerText ?? '').replace(/\s+/g, ' ').trim();
  const grid = root.querySelector('.x-grid3');
  if (!grid) return { columns: [], rows: [], groups: [] };
  const headers = Array.from(grid.querySelectorAll('.x-grid3-header td.x-grid3-hd'));
  const keep = headers
    .map((h, i) => ({ i, caption: text(h.querySelector('.x-grid3-hd-inner') ?? h), shown: isVisible(h) }))
    .filter((c) => c.shown && c.caption);
  const rows = Array.from(grid.querySelectorAll('.x-grid3-row'))
    .filter(isVisible)
    .map((row) => {
      // The first table row holds the cells; an expanded row appends its action toolbar below.
      const cells = Array.from(row.querySelectorAll(':scope > table.x-grid3-row-table > tbody > tr:first-child > td.x-grid3-cell'));
      return keep.map((c) => text(cells[c.i]?.querySelector('.x-grid3-cell-inner') ?? cells[c.i]));
    });
  const groups = Array.from(grid.querySelectorAll('.x-grid-group-hd')).filter(isVisible).map((g) => text(g));
  return { columns: keep.map((c) => c.caption), rows, groups };
}

/**
 * In-page routine (self-contained): "Label:" → value pairs of a classic view form. The value is the
 * element after the label (or after the label's nearest ancestor that has a next sibling).
 */
export function classicPairsIn(root: Element): FieldPair[] {
  const isVisible = (el: Element): boolean => {
    const st = getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const text = (el: Element | null | undefined): string => ((el as HTMLElement | null)?.innerText ?? '').replace(/\s+/g, ' ').trim();
  const out: FieldPair[] = [];
  const seen = new Set<string>();
  // Links are labels too: table-style view forms (Wealth assets) caption every row with a Link field
  // ("Real estate:" → the constituent's real-estate list); the value is the cell after the link's cell.
  for (const el of Array.from(root.querySelectorAll('td, label, span, a, .bbui-forms-field-label'))) {
    if (!isVisible(el)) continue;
    const t = text(el);
    if (!/\S:$/.test(t) || t.length > 80) continue;
    if (Array.from(el.children).some((c) => /\S:$/.test(text(c)))) continue; // a wrapper of the real label
    const label = t.replace(/[:*\s]+$/g, '').trim();
    if (seen.has(label)) continue;
    let host: Element = el;
    while (!host.nextElementSibling && host.parentElement && host.parentElement !== root) host = host.parentElement;
    const valueEl = host.nextElementSibling;
    const input = valueEl?.querySelector('input, textarea, select') as HTMLInputElement | null | undefined;
    seen.add(label);
    out.push({ label, value: input ? input.value : text(valueEl) });
  }
  return out;
}
