import type { Locator, Page } from '@playwright/test';

import { Checklist } from '../src/checklist';
import { selectedActionConfigs, storySelected } from '../src/config/registry';
import type { ActionExecution, ActionTestConfig, RecordRef, SectionConfig } from '../src/config/types';
import { rx, type Caption, type UiDriver } from '../src/drivers/driver';
import { customJsEvidence, describeCalls, networkEvidence } from '../src/evidence/checks';
import { ConsoleRecorder } from '../src/evidence/console';
import { NetworkRecorder, NOISE_ACTIONS } from '../src/evidence/network';
import { assertRedirectLanding, readPageRedirect } from '../src/evidence/navigation';
import { ACTION_EVIDENCE as EV } from '../src/evidence/section-data';
import { environmentOr, openSubTab, recordEnvironment, saveEvidenceScreenshot } from '../src/evidence/environment';
import { expect, test } from '../src/fixtures';

/**
 * ACTION PARITY — Classic vs SKY UX for one action, READ-ONLY: the write blocker aborts every save /
 * execute request, forms are cancelled and confirmations declined. Per UI:
 *   A   the action is found where the spec places it (section toolbar, toolbar dropdown, row menu,
 *       page action group, functional area task)
 *   C1  shown for the test record / row; absent for the negative record / row when configured
 *   C2  enabled (a disabled action without an Enabled= condition fails)
 *   B   invoking it does what its execution type says: opens a form, asks for confirmation, navigates
 *       to the target page, opens the report, or issues the operation request (blocked — nothing written)
 *   E1  the form / operation request carries the expected form / record-operation id
 *   D4  after Cancel / No: the dialog closes and no save or execute request was issued
 *   D2  ShowPage / BrowseQueryResults land on the target page
 *   C5  DefaultAction: double-clicking the row does the same as the action
 * plus evidence for the cross-UI comparison: neighbouring actions, enabled state, outcome, dialog title,
 * ordered form fields, default values, confirmation text + buttons, service calls with their ids,
 * custom JS (classic) vs SKY UX form module.
 *
 * SKY UX must run with the feature filter bypassed (featureFilter.bypass or a crmbf user) so actions
 * that are not yet released are rendered.
 */
for (const cfg of selectedActionConfigs()) {
  if (!storySelected(cfg.action.storyId)) continue;

  test.describe(`${cfg.key} › [${cfg.action.storyId}] Action parity - ${cfg.action.caption}`, () => {
    test(`action parity — ${cfg.action.execution}`, async ({ driver, net, con, ui }, testInfo) => {
      const cl = new Checklist(testInfo, {
        feature: cfg.key,
        featureTitle: cfg.title,
        storyId: cfg.action.storyId,
        storyName: `Action - ${cfg.action.caption}`,
        componentType: 'Action',
        componentId: cfg.action.id,
        ui,
        record: cfg.records?.positive.label ?? cfg.functionalArea?.name ?? '',
        condition: cfg.action.visible,
      });
      const run = new ActionParityRun(driver, net, con, cfg, cl);
      try {
        await run.execute();
      } catch (err) {
        cl.fail('Unexpected error outside checklist steps', await environmentOr(driver, err));
      } finally {
        await driver.dismissConsentOverlay().catch(() => undefined);
        const actionPng = await driver.page.screenshot().catch(() => undefined);
        await testInfo.attach(`action-${ui}.png`, { body: actionPng ?? Buffer.alloc(0), contentType: 'image/png' }).catch(() => undefined);
        if (!run.evidenceShotSaved) {
          const actionShot = saveEvidenceScreenshot(cfg.action.storyId, ui, 'action', actionPng);
          if (actionShot) cl.info('Screenshot: action', actionShot, { what: 'action', file: actionShot });
        }
        await testInfo.attach('network-calls.txt', { body: net.summary(), contentType: 'text/plain' });
        await cl.finish();
      }
    });
  });
}

// ─────────────────────────────────────────────────────────────────────────────

/** 'message': an information box with only OK / Close — the product telling the user a precondition is not met for this record. */
type OutcomeKind = 'form' | 'confirm' | 'navigate' | 'popup' | 'blocked-call' | 'message' | 'nothing';

interface Outcome {
  kind: OutcomeKind;
  /** The message box text (message). */
  text?: string;
  /** Page id after navigation (navigate). */
  pageId?: string;
  /** Selected tab after navigation when the page did not change (a ShowPage onto another tab of the same page). */
  tab?: string;
  /** Section brought into view when neither page nor tab changed (a ShowPage with a SectionID on the same tab). */
  section?: string;
  /** URL of the popup / navigated page. */
  url?: string;
  popup?: Page;
  /** NetworkRecorder mark taken just before the click. */
  mark: number;
}

/** What each execution type is expected to do when invoked; 'skip' = not invoked (no safe read-only path). */
function expectedOutcomes(cfg: ActionTestConfig): OutcomeKind[] | 'skip' {
  const map: Record<ActionExecution, OutcomeKind[] | 'skip'> = {
    ShowAddDataForm: ['form'],
    ShowDataForm: ['form'],
    StartTaskWizard: ['form', 'navigate'],
    ExecuteRecordOperation: cfg.action.showPrompt === false ? ['blocked-call', 'confirm'] : ['confirm'],
    ExecuteCLRAction: ['form', 'confirm', 'navigate', 'popup', 'blocked-call'],
    ShowPage: ['navigate'],
    BrowseQueryResults: ['navigate'],
    ShowReport: ['popup', 'navigate', 'form'],
    StartBusinessProcess: ['form', 'confirm', 'navigate', 'blocked-call'],
    RunBusinessProcess: ['form', 'confirm', 'navigate', 'blocked-call'],
    ExecuteCustomSectionMethod: 'skip',
    InvokeSectionModelAction: 'skip',
    ActionGroup: 'skip',
  };
  return map[cfg.action.execution];
}

const OUTCOME_TEXT: Record<OutcomeKind, string> = {
  form: 'opens a form',
  confirm: 'asks for confirmation',
  navigate: 'navigates to a page',
  popup: 'opens a new window',
  'blocked-call': 'issues its operation request (blocked — nothing written)',
  message: 'shows a message (OK only)',
  nothing: 'does nothing visible',
};

/** Buttons that decline / close without executing — a box with none of them (OK only) is a message, not a prompt. */
const DECLINE_BUTTON = /^(no|cancel|close)$/i;
const ACK_BUTTON = /^(ok|close)$/i;

class ActionParityRun {
  #root?: Locator;
  /** Set when the evidence screenshot was captured while the form / prompt was still open. */
  evidenceShotSaved = false;

  constructor(
    private readonly driver: UiDriver,
    private readonly net: NetworkRecorder,
    private readonly con: ConsoleRecorder,
    private readonly cfg: ActionTestConfig,
    private readonly cl: Checklist,
  ) {}

  get page(): Page {
    return this.driver.page;
  }

  get isNewUi(): boolean {
    return this.driver.kind === 'new-ui';
  }

  async execute(): Promise<void> {
    const { cl, cfg } = this;
    // Recorded so the verifier can tell "hidden by a spec rule for this record" from "not found": only an action
    // (or hosting section) that HAS such a rule may be parked for review when both UIs do not show it.
    cl.info('Visibility rule (spec)', cfg.action.visible ?? cfg.action.enabled ?? cfg.section?.visible ?? 'none');
    const loaded = await cl.check(`${cfg.functionalArea ? `Functional area "${cfg.functionalArea.name}"` : `Page "${cfg.page?.name}"`} loads`, async () => {
      await this.#openPage(cfg.records?.positive);
      return `title="${await this.driver.pageTitle()}"`;
    });
    if (!loaded) {
      cl.blocked('Everything after page load');
      return;
    }
    // The environment (local classic host, SKY dev mode) is evidence about the page, so it is recorded as soon
    // as the page is up — a hidden section must not leave the verdict without it.
    await recordEnvironment(cl, this.driver);
    // The hosting section is its own check: a section hidden by its Visible= rule is a finding about the
    // section (and the verifier can see that both UIs agree), not a page that failed to load.
    if (cfg.section) {
      const shown = await cl.check(`C1 Section "${cfg.section.caption}" is shown`, async () => {
        await this.#openSection();
        return 'rendered';
      });
      if (!shown) {
        cl.blocked('Everything after the section', 'the section did not render for this record');
        return;
      }
      // A row action or row link needs a row. An empty list for the test record is a data problem (the
      // verifier parks it for test-data-forge), not a verdict on the action.
      if (cfg.placement.kind === 'row' || cfg.placement.kind === 'row-link') {
        const hasRow = await this.driver.findRow(this.#section(), { first: true }).isVisible({ timeout: 5_000 }).catch(() => false);
        if (!hasRow) {
          cl.info(EV.siblings, 'none', { captions: [] });
          cl.blocked('Invoking the action', 'the list is empty for this record — no row to act on (use a record with rows)');
          return;
        }
      }
    }
    const conMark = this.con.mark();

    // ── evidence: actions alongside ───────────────────────────────────────
    await cl.check(
      `${EV.siblings} collected`,
      async () => {
        const captions = await this.#siblingCaptions();
        cl.info(EV.siblings, captions.join(', ') || 'none', { captions });
        return `${captions.length} action(s)`;
      },
      { soft: true },
    );

    // ── A / C1 shown ──────────────────────────────────────────────────────
    let control: Locator | undefined;
    const shown = await cl.check(`C1 Action "${cfg.action.caption}" is shown (${cfg.placement.kind}${cfg.placement.groupCaption ? ` › ${cfg.placement.groupCaption}` : ''})`, async () => {
      control = await this.#locate();
      await expect(control, 'action control').toBeVisible({ timeout: 20_000 });
      return `"${(await control.innerText()).trim()}"`;
    });
    if (!shown || !control) {
      cl.blocked('Invoking the action', 'the action is not shown for this record / row');
      await this.#closeMenus();
      await this.#negativeChecks();
      return;
    }

    // ── evidence: the rendered icon ───────────────────────────────────────
    // Recorded per UI (classic: the ExtJS image file; SKY UX: the icon name) so a missing or different
    // glyph is visible in the evidence (tool gap #2, story 4017096, 2026-12-14). The representations
    // legitimately differ between the UIs, so this is evidence, not a blocking comparison — promoting it
    // to a compared aspect is a verify-policy (team) decision.
    await cl.check(
      `${EV.icon} recorded`,
      async () => {
        const icon = await this.driver.actionIcon(control!);
        cl.info(EV.icon, icon ?? 'none', { icon: icon ?? null });
        return icon ?? 'none';
      },
      { soft: true },
    );

    // ── C2 enabled ────────────────────────────────────────────────────────
    const enabled = await this.driver.isEnabled(control);
    cl.info(EV.enabled, String(enabled), { enabled });
    if (!enabled) {
      if (cfg.action.enabled) cl.info('C2 Action is disabled for this record', `Enabled ${cfg.action.enabled}`);
      else cl.record('C2 Action is enabled', 'FAIL', 'rendered disabled although the spec has no Enabled= condition');
      cl.blocked('Invoking the action', 'the action is disabled');
      await this.#closeMenus();
      await this.#negativeChecks();
      return;
    }
    await cl.check('C2 Action is enabled', async () => 'enabled');
    if (cfg.action.multiSelect) cl.info('A8 Multi-select', 'the action allows several rows; exercised on one row only');
    if (cfg.action.postActionEvents?.length) cl.info('Post-action events (spec)', cfg.action.postActionEvents.join(', '));

    // ── B invoke ──────────────────────────────────────────────────────────
    const expected = expectedOutcomes(cfg);
    if (expected === 'skip') {
      cl.na(
        'B Invoking the action',
        cfg.action.execution === 'ActionGroup'
          ? 'action group — its items are compared under "Actions alongside"'
          : `${cfg.action.execution} runs custom section code with no read-only path — not invoked`,
      );
      await this.#closeMenus();
    } else {
      await control.hover();
      await control.focus();
      const offerRoot = cfg.placement.kind === 'summary-section' ? this.driver.summaryRoot(cfg.placement.scopeId) : undefined;
      await this.#captureEvidenceShot(offerRoot, control, 'action-offer');
      await this.#captureEvidenceShot(undefined, control);
      const outcome = await this.#invoke(() => control!.click());
      await this.#checkOutcome(outcome, expected);
      await this.#dismiss(outcome);
      if (cfg.placement.kind === 'row' && cfg.action.defaultAction && !/^false$/i.test(cfg.action.defaultAction)) {
        await this.#defaultActionCheck(outcome.kind);
      }
    }

    await this.#negativeChecks();

    await cl.check(
      'No new console errors while invoking the action',
      async () => {
        const fresh = this.con.since(conMark).filter((e) => !ConsoleRecorder.isNoise(e));
        if (fresh.length) throw new Error(`${fresh.length} new: ${fresh.map((e) => e.text.slice(0, 120)).join(' ‖ ')}`);
        return 'none';
      },
      { soft: true },
    );
  }

  // ── navigation / location ─────────────────────────────────────────────────

  /** Page (or functional area) + tab, then the hosting section. */
  async #open(record: RecordRef | undefined): Promise<void> {
    await this.#openPage(record);
    if (this.cfg.section) await this.#openSection();
  }

  async #openPage(record: RecordRef | undefined): Promise<void> {
    const { driver, cfg } = this;
    if (cfg.functionalArea) {
      await driver.openFunctionalArea(cfg.functionalArea.id);
      return;
    }
    if (!cfg.page || !record) throw new Error('config has neither a functional area nor a page + record');
    await driver.openRecordPageShell({ page: cfg.page }, record, cfg.parentTab?.id ?? cfg.tab?.id);
    if (cfg.parentTab && cfg.tab?.caption) {
      if (!(await driver.isTabSelected(cfg.parentTab))) await driver.activateTab(cfg.parentTab);
      await openSubTab(driver, String(cfg.parentTab.caption ?? cfg.parentTab.id), String(cfg.tab.caption));
    } else if (cfg.tab && !(await driver.isTabSelected(cfg.tab))) await driver.activateTab(cfg.tab);
  }

  async #openSection(): Promise<void> {
    const { driver, cfg } = this;
    if (!cfg.section) return;
    this.#root = driver.sectionRoot(cfg.section as SectionConfig);
    // Many sections start collapsed (and both UIs remember that per user): open it before looking for rows.
    if (cfg.section.kind !== 'data-form') await driver.ensureSectionExpanded(cfg.section as SectionConfig);
    await expect(this.#root, `section "${cfg.section.caption}" renders`).toBeVisible({ timeout: 45_000 });
    if (cfg.placement.kind === 'row' || cfg.placement.kind === 'row-link') await driver.dataRows(this.#root).first().waitFor({ state: 'visible', timeout: 20_000 }).catch(() => undefined);
  }

  #section(): Locator {
    if (!this.#root) throw new Error(`placement ${this.cfg.placement.kind} needs a section in the config`);
    return this.#root;
  }

  /** The action's control, with its menu opened when it lives in one. */
  async #locate(rowMatch = this.cfg.placement.rowMatch): Promise<Locator> {
    const { driver, cfg } = this;
    const { kind, groupCaption } = cfg.placement;
    // A caption with a dynamic part ("View all (7)") is matched by its static prefix.
    const caption: Caption = cfg.action.captionMatch === 'prefix' ? new RegExp(`^\\s*${rx(cfg.action.caption)}`) : cfg.action.caption;
    switch (kind) {
      case 'section-toolbar':
        return driver.sectionHeaderAction(this.#section(), caption);
      case 'section-group':
        await driver.openMenu(this.#section(), groupCaption ?? 'Add');
        return driver.menuItem(caption);
      case 'row': {
        const row = driver.findRow(this.#section(), rowMatch ?? { first: true });
        await driver.openRowActions(row);
        return driver.rowActionItem(row, caption);
      }
      case 'row-link':
        // A LinkFieldID action is the link in the row's cell; its text is the cell value, not the caption.
        return driver.rowLink(driver.findRow(this.#section(), rowMatch ?? { first: true }), cfg.placement.linkField);
      case 'form-link':
        // A LinkFieldID action on a view form is the link on that field's label; its text is the caption.
        return driver.formLink(this.#section(), caption);
      case 'page-action':
        return driver.pageAction(groupCaption, caption);
      case 'summary-section':
        return driver.summaryAction(caption, cfg.placement);
      case 'functional-area-task':
        return driver.functionalAreaTask(caption);
    }
  }

  async #siblingCaptions(): Promise<string[]> {
    const { driver, cfg } = this;
    switch (cfg.placement.kind) {
      case 'section-toolbar':
        return driver.toolbarActionCaptions(this.#section());
      case 'section-group': {
        const group = cfg.placement.groupCaption ?? 'Add';
        const all = await driver.toolbarActionCaptions(this.#section());
        // Overflow ("More") items are listed unprefixed; other dropdowns as "Group > Item".
        return /^more( options)?$/i.test(group) ? all.filter((c) => !c.includes(' > ')) : all.filter((c) => c.startsWith(`${group} > `)).map((c) => c.slice(group.length + 3));
      }
      case 'row':
        return driver.rowActionCaptions(driver.findRow(this.#section(), cfg.placement.rowMatch ?? { first: true }));
      case 'page-action':
        return driver.pageActionCaptions(cfg.placement.groupCaption);
      case 'row-link': // a cell link sits alone in its cell — no menu to compare
      case 'form-link': // a field-label link has no menu either
      case 'summary-section':
      case 'functional-area-task':
        return [];
    }
  }

  async #closeMenus(): Promise<void> {
    await this.driver.closeMenus().catch(() => undefined);
  }

  // ── invoke + outcome ──────────────────────────────────────────────────────

  /** Click, then wait for the first observable effect. A blocked write request wins over a following error box. */
  async #invoke(click: () => Promise<void>): Promise<Outcome> {
    const { driver, net, page } = this;
    const mark = net.mark();
    const startPage = driver.currentPageId();
    // Where the browser is: path plus classic's hash route (pageType / pageId); tab switches change neither.
    const where = (u: string): string => {
      const url = new URL(u);
      return `${url.pathname}|${url.hash.match(/pageType=[^&]+/i)?.[0] ?? ''}|${url.hash.match(/pageId=[^&]+/i)?.[0] ?? ''}`;
    };
    const startWhere = where(page.url());
    // A ShowPage onto another tab of the SAME page changes neither the page id nor the URL — only the selected tab.
    const startTab = await driver.selectedTabCaption().catch(() => null);
    // Same page, same tab, a SectionID: the target section counts as the effect only when it was not already the
    // visible section (give the click a moment so a pre-expanded section is not mistaken for the outcome).
    const targetSection = this.cfg.action.targetSection && (!this.cfg.action.targetTab || this.cfg.action.targetTab.id === this.cfg.tab?.id) ? this.cfg.action.targetSection : undefined;
    const settleUntil = Date.now() + 1_500;
    let popup: Page | undefined;
    const onPage = (p: Page): void => {
      popup = p;
    };
    page.context().on('page', onPage);
    try {
      await click();
      const deadline = Date.now() + 20_000;
      while (Date.now() < deadline) {
        if (net.since(mark).some((c) => c.blocked)) return { kind: 'blocked-call', mark };
        if (popup) {
          await popup.waitForLoadState('domcontentloaded').catch(() => undefined);
          return { kind: 'popup', url: popup.url(), popup, mark };
        }
        if (await driver.confirmAnchor().isVisible().catch(() => false)) {
          // A real prompt never sends the operation before it is accepted. If a blocked operation request
          // shows up right after the dialog, the dialog is the UI's error box for the request the write
          // blocker aborted (SKY UX: "An error occurred while performing a record operation." [OK]) —
          // the action executed immediately, exactly like classic. Dismiss that box and report the call.
          const grace = Date.now() + 2_000;
          while (Date.now() < grace && !net.since(mark).some((c) => c.blocked)) await page.waitForTimeout(100);
          if (net.since(mark).some((c) => c.blocked)) {
            const ok = driver.confirm().getByRole('button', { name: /^(OK|Close)$/i }).first();
            if (await ok.isVisible().catch(() => false)) await ok.click().catch(() => undefined);
            return { kind: 'blocked-call', mark };
          }
          // A box with no No / Cancel is not a prompt: the product is telling the user why it will not proceed
          // for this record ("…has no prospect manager to replace"). Both UIs should show it; nothing to confirm.
          const info = await driver.confirmInfo().catch(() => null);
          if (info && info.buttons.length > 0 && !info.buttons.some((b) => DECLINE_BUTTON.test(b.trim()))) {
            return { kind: 'message', text: info.text, mark };
          }
          return { kind: 'confirm', mark };
        }
        if (await driver.dialogAnchor().isVisible().catch(() => false)) return { kind: 'form', mark };
        const pageId = driver.currentPageId();
        if ((pageId && pageId !== startPage) || where(page.url()) !== startWhere) {
          return { kind: 'navigate', pageId, url: page.url(), mark };
        }
        const tab = await driver.selectedTabCaption().catch(() => null);
        if (tab && startTab && tab !== startTab) return { kind: 'navigate', pageId, url: page.url(), tab, mark };
        // A ShowPage with a SectionID onto the tab we are on: the only visible effect is that section being shown
        // (expanded and scrolled into view) — a view form's "linked actions" work this way.
        if (targetSection && Date.now() > settleUntil) {
          const root = driver.sectionRoot(targetSection as SectionConfig);
          if (await root.isVisible().catch(() => false)) return { kind: 'navigate', pageId, url: page.url(), section: targetSection.caption, mark };
        }
        await page.waitForTimeout(250);
      }
      return { kind: 'nothing', mark };
    } finally {
      page.context().off('page', onPage);
    }
  }

  async #checkOutcome(outcome: Outcome, expected: OutcomeKind[]): Promise<void> {
    const { cl, cfg, net } = this;
    if (outcome.kind === 'message' && !expected.includes('message')) {
      // Not a verdict on the action: its precondition is not met for the test record (missing local test data).
      cl.info(EV.outcome, `message: "${outcome.text ?? ''}"`, { kind: outcome.kind, text: outcome.text });
      cl.blocked(
        `B Invoking the action ${expected.map((k) => OUTCOME_TEXT[k]).join(' or ')}`,
        `the action showed a message instead — precondition not met for this record: "${(outcome.text ?? '').replace(/\s+/g, ' ').trim()}"`,
      );
      return;
    }
    await cl.check(`B Invoking the action ${expected.map((k) => OUTCOME_TEXT[k]).join(' or ')}`, async () => {
      if (!expected.includes(outcome.kind)) throw new Error(`it ${OUTCOME_TEXT[outcome.kind]}`);
      return OUTCOME_TEXT[outcome.kind];
    });
    const recordInvokeCalls = (): void => {
      const calls = net.between(outcome.mark);
      cl.info(`${EV.invokePhase}: service calls`, describeCalls(calls) || 'none', { phase: EV.invokePhase, calls: calls.map(NetworkRecorder.summarize) });
    };
    if (outcome.kind !== 'navigate') recordInvokeCalls();

    switch (outcome.kind) {
      case 'form':
        await this.#formEvidence(outcome);
        break;
      case 'confirm': {
        const info = await this.driver.confirmInfo();
        cl.info(EV.outcome, `confirmation: "${info.text}"`, { kind: outcome.kind });
        cl.info(EV.prompt, `"${info.text}" · buttons: ${info.buttons.join(' / ')}`, info);
        if (cfg.action.recordOperationId) {
          // SKY UX fetches the prompt of a LIST-BUILDER row operation with its own record-operation call; for a
          // data-list action the prompt text travels inside the section-action metadata (getPage…SectionAction),
          // which both UIs call — then there is no separate prompt call to require.
          const viaSectionAction = net.since(outcome.mark).some(NetworkRecorder.isSectionAction(cfg.action.id));
          await networkEvidence(cl, net, `E1 Prompt fetched for record operation ${cfg.action.recordOperationId.slice(0, 8)}… → 200`, NetworkRecorder.isRecordOpPrompt(cfg.action.recordOperationId), outcome.mark, {
            required: this.isNewUi && !viaSectionAction,
            naReason: viaSectionAction ? 'the prompt came with the section-action metadata (getPage…SectionAction), which was observed' : 'classic fetched the prompt through a different call',
          });
        }
        break;
      }
      case 'blocked-call': {
        const blocked = net.since(outcome.mark).filter((c) => c.blocked);
        cl.info(EV.outcome, `operation request: ${describeCalls(blocked)}`, { kind: outcome.kind });
        await cl.check('Operation request was blocked — nothing was written', async () => describeCalls(blocked));
        if (cfg.action.recordOperationId) {
          const id = cfg.action.recordOperationId.toLowerCase();
          await cl.check(`E1 Operation request carries record operation ${id.slice(0, 8)}…`, async () => {
            const hit = net.since(outcome.mark).find((c) => (c.params['recordoperationid'] ?? '').toLowerCase() === id || (c.requestBody ?? '').toLowerCase().includes(id));
            if (!hit) throw new Error(`no request referenced ${id}: ${describeCalls(net.since(outcome.mark))}`);
            return `${hit.params['action'] ?? hit.url}`;
          });
        }
        break;
      }
      case 'navigate': {
        const captured = await cl.check('D2 Navigation target finishes loading before evidence capture', async () => {
          await this.driver.waitForPageSettled();
          outcome.pageId = this.driver.currentPageId();
          outcome.url = this.driver.page.url();
          const targetPng = await this.driver.page.screenshot({ fullPage: true });
          const targetShot = saveEvidenceScreenshot(cfg.action.storyId, this.driver.kind, 'action-target', targetPng);
          if (!targetShot) throw new Error('Could not save navigation target screenshot');
          cl.info('Screenshot: action target', targetShot, { what: 'action-target', file: targetShot });
          return 'Loaded navigation target captured';
        });
        recordInvokeCalls();
        if (!captured) {
          cl.blocked('D2 Lands on the target page', 'navigation target evidence did not finish loading or could not be saved');
          break;
        }
        cl.info(
          EV.outcome,
          outcome.section
            ? `brought section "${outcome.section}" into view on the current tab`
            : outcome.tab
              ? `switched to tab "${outcome.tab}" on page ${outcome.pageId ?? outcome.url}`
              : `navigated to page ${outcome.pageId ?? outcome.url}`,
          { kind: outcome.kind, pageId: outcome.pageId, tab: outcome.tab, section: outcome.section },
        );
        if (cfg.action.targetSection && (outcome.section || outcome.tab)) {
          const want = cfg.action.targetSection;
          await cl.check(`D2 Shows the "${want.caption}" section`, async () => {
            const root = this.driver.sectionRoot(want as SectionConfig);
            await expect(root).toBeVisible({ timeout: 15_000 });
            return want.caption;
          });
        }
        let redirected = false;
        if (cfg.action.targetPageId) {
          await cl.check('D2 Lands on the target page', async () => {
            if (outcome.pageId !== cfg.action.targetPageId!.toLowerCase()) {
              const target = readPageRedirect(cfg.action.targetPageId!, cfg.action.targetTab?.id);
              if (!target) throw new Error(`landed on ${outcome.pageId ?? outcome.url}, expected ${cfg.action.targetPageId}`);
              const detail = await assertRedirectLanding(this.driver, target);
              redirected = true;
              return detail;
            }
            return outcome.pageId!;
          });
        }
        if (!redirected && cfg.action.targetTab?.caption) {
          const want = cfg.action.targetTab;
          await cl.check(`D2 Lands on the "${want.caption}" tab`, async () => {
            const selected = outcome.tab ?? (await this.driver.selectedTabCaption().catch(() => null)) ?? '';
            const ok = want.captionMatch === 'prefix' ? selected.startsWith(want.caption) : selected === want.caption;
            if (!ok) throw new Error(`selected tab is "${selected}", expected "${want.caption}"`);
            return selected;
          });
        }
        break;
      }
      case 'popup': {
        cl.info(EV.outcome, `opened ${outcome.url}`, { kind: outcome.kind });
        if (cfg.action.reportId) {
          await cl.check('D2 Opened window shows the report', async () => {
            if (!outcome.url?.toLowerCase().includes(cfg.action.reportId!.toLowerCase())) throw new Error(`report id not in ${outcome.url}`);
            return 'report id in URL';
          }, { soft: true });
        }
        break;
      }
      case 'nothing':
        cl.info(EV.outcome, 'nothing observable within 20 s', { kind: outcome.kind });
        break;
    }
    // The evidence snip is taken HERE — while the outcome is still live (prompt open, page landed) —
    // never in the test's finally, where dismissal / negative-record checks may have moved the page on.
    if (outcome.kind === 'confirm' || outcome.kind === 'message') {
      // The prompt IS the evidence: wait for the box (classic fetches it behind a "Loading…" mask) and
      // OVERWRITE the offer-time shot with it.
      await this.driver.confirmAnchor().waitFor({ state: 'visible', timeout: 10_000 }).catch(() => undefined);
      await this.#captureEvidenceShot();
    } else if (!this.evidenceShotSaved) {
      await this.#captureEvidenceShot();
    }
  }

  /**
   * Save the story's evidence screenshot: cropped to `target` when it exists, else the full page.
   * `highlight` gets a visible outline for the shot (removed afterwards) so the snip shows WHICH
   * control the story exercises (gap/4017398).
   */
  async #captureEvidenceShot(target?: Locator, highlight?: Locator, what = 'action'): Promise<void> {
    await this.driver.dismissConsentOverlay();
    const outlined = highlight
      ? await highlight
          .evaluate((el) => {
            // No scrollIntoView here: hover() already scrolled the control into view, and an extra
            // scroll can close open row menus / disturb grid virtualization before the click.
            // Outline AND an inset ring: grid cells clip overflow, which swallows an outline drawn
            // outside the box — the inset box-shadow stays visible inside any clipping container.
            el.setAttribute('data-cpc-outline', el.style.outline);
            el.setAttribute('data-cpc-offset', el.style.outlineOffset);
            el.setAttribute('data-cpc-shadow', el.style.boxShadow);
            el.style.outline = '4px solid #cb4700';
            el.style.outlineOffset = '2px';
            el.style.boxShadow = 'inset 0 0 0 3px #cb4700';
          })
          .then(() => true)
          .catch(() => false)
      : false;
    let shot: Buffer | undefined;
    try {
      if (what === 'action-offer' && target && highlight) {
        const bounds = await target.boundingBox();
        const actionBounds = await highlight.boundingBox();
        const viewport = this.page.viewportSize();
        if (!bounds || !actionBounds || !viewport) throw new Error('Summary action screenshot bounds are unavailable');
        const x = Math.max(0, Math.min(bounds.x, actionBounds.x) - 8);
        const y = Math.max(0, Math.min(bounds.y, actionBounds.y) - 8);
        const right = Math.min(viewport.width, Math.max(bounds.x + bounds.width, actionBounds.x + actionBounds.width) + 8);
        const bottom = Math.min(viewport.height, Math.max(bounds.y + bounds.height, actionBounds.y + actionBounds.height) + 8);
        shot = await this.page.screenshot({ clip: { x, y, width: right - x, height: bottom - y } });
      } else {
        const cropped = target && (await target.count().catch(() => 0)) ? await target.last().screenshot().catch(() => undefined) : undefined;
        shot = cropped ?? (await this.page.screenshot().catch(() => undefined));
      }
    } finally {
      if (outlined) {
        await highlight!
          .evaluate((el) => {
            el.style.outline = el.getAttribute('data-cpc-outline') ?? '';
            el.style.outlineOffset = el.getAttribute('data-cpc-offset') ?? '';
            el.style.boxShadow = el.getAttribute('data-cpc-shadow') ?? '';
            el.removeAttribute('data-cpc-outline');
            el.removeAttribute('data-cpc-offset');
            el.removeAttribute('data-cpc-shadow');
          })
          .catch(() => undefined);
      }
    }
    const file = saveEvidenceScreenshot(this.cfg.action.storyId, this.driver.kind, what, shot);
    if (file) {
      this.cl.info(`Screenshot: ${what}`, file, { what, file });
      if (what === 'action') this.evidenceShotSaved = true;
    } else throw new Error(`Could not save ${what} screenshot for ${this.driver.kind}`);
  }

  /** Form outcome: title, ordered fields, default values, form session id, custom JS vs SKY UX module. */
  async #formEvidence(outcome: Outcome): Promise<void> {
    const { cl, cfg, driver, net } = this;
    // Let the form finish loading its fields before reading them.
    await expect.poll(async () => (await driver.dialogControls()).length, { timeout: 15_000 }).toBeGreaterThan(0).catch(() => undefined);
    const title = await driver.dialogTitle().catch(() => '');
    cl.info(EV.outcome, `form "${title}"`, { kind: outcome.kind, title });
    if (cfg.action.dialogTitle) {
      await cl.check(`Form title is "${cfg.action.dialogTitle}"`, async () => {
        if (title.trim().toLowerCase() !== cfg.action.dialogTitle!.trim().toLowerCase()) throw new Error(`title is "${title}"`);
        return title;
      });
    }
    const controls = await driver.dialogControls();
    const tabs = await driver.dialogTabs().catch(() => [] as string[]);
    cl.info(EV.fields, `${controls.length} field(s): ${controls.map((c) => c.label || '(unlabelled)').join(', ')}`, {
      controls: controls.map((c) => ({ label: c.label, type: c.type, required: c.required })),
      tabs,
    });
    const defaults = Object.fromEntries(controls.filter((c) => c.label && c.value && c.value !== 'false').map((c) => [c.label, c.value]));
    cl.info(EV.defaults, Object.entries(defaults).map(([k, v]) => `${k}=${v}`).join(' · ') || 'none', { values: defaults });

    // The evidence snip must show the OPEN form, cropped to the dialog (like a hand-made evidence snip).
    await this.#captureEvidenceShot(driver.screenshotTarget());

    if (cfg.action.dataFormId) {
      await networkEvidence(cl, net, `E1 Form session for form ${cfg.action.dataFormId.slice(0, 8)}… → 200`, NetworkRecorder.isFormSession(cfg.action.dataFormId), outcome.mark, {
        required: this.isNewUi,
        naReason: 'classic opened this form through a different call',
      });
    }
    // B13: classic custom JS (form HTML <script>) vs the SKY UX form module that replaces it.
    const html = net.since(outcome.mark).find(NetworkRecorder.isHtmlForm());
    if (html?.body) {
      const js = NetworkRecorder.customJs(html.body);
      const exists = js.files.length > 0 || js.inlineBlocks > 0;
      cl.info('Custom JS in form HTML', exists ? `${js.files.join(', ')}${js.inlineBlocks ? ` + ${js.inlineBlocks} inline` : ''}` : 'none', { exists, ...js });
    } else if (this.isNewUi) {
      const modules = net.since(outcome.mark).filter((c) => /remote-modules\/container-aliases/i.test(c.url)).map((c) => NetworkRecorder.summarize(c).action);
      cl.info('Custom JS in form HTML', modules.length ? `SKY UX form module(s): ${modules.join(', ')}` : 'no form module loaded', { modules });
    }
    // J1: the script that ships with the form must exist (classic) and load successfully in SKY UX.
    customJsEvidence(cl, net, outcome.mark);
    // B2: safe submit exercising — rejections happen before any save leaves the browser, and any save
    // request that does fire is aborted by the write blocker, so nothing is ever written.
    await this.#exerciseFormSubmissions(outcome.mark);
  }

  /**
   * Submit the open form without altering values, then with an invalid value, and verify the service
   * responses — all inside the read-only guarantees (client-side rejection or write-blocker abort).
   */
  async #exerciseFormSubmissions(mark: number): Promise<void> {
    const { cl, driver, net, page } = this;
    const dialogOpen = () => driver.dialogAnchor().isVisible().catch(() => false);
    try {
      // Submit exercising is SKY-only ("SKY - Form - …" checks): aborting a classic save leaves the
      // ExtJS dialog under its save mask, wedging the run. Classic still gets the response checks below.
      if (!this.isNewUi) {
        cl.na('Submit without altering any values', 'exercised in SKY UX only — aborting a classic save leaves the ExtJS dialog masked');
        cl.na('Submit with incorrect / invalid values', 'exercised in SKY UX only');
      } else {
        await driver.saveDialog();
        await page.waitForTimeout(1_500);
        // validationErrors() also dismisses any error box a blocked request produced.
        const v = await driver.validationErrors().catch(() => ({ messages: [], fields: [] }));
        const blocked = net.since(mark).filter((c) => c.blocked && NetworkRecorder.isFormSave()(c));
        if (blocked.length) {
          cl.record('Submit without altering any values', 'PASS', 'the save request was issued and aborted by the write blocker (read-only run) — nothing was written');
          const body = blocked[0].requestBody;
          if (body && body !== 'null') cl.record('Save request payload (captured; request blocked)', 'PASS', body.replace(/\s+/g, ' ').slice(0, 160));
        } else if (await dialogOpen()) {
          cl.record('Submit without altering any values', 'PASS', 'rejected — the dialog stays open and no save request left the browser');
          cl.record(
            'Error handling and messaging',
            v.messages.length || v.fields.length ? 'PASS' : 'WARN',
            v.messages.length
              ? `${v.messages.slice(0, 3).join(' ‖ ')}${v.fields.length ? ` · flagged: ${v.fields.join(', ')}` : ''}`
              : 'the dialog stayed open but no validation message was found',
          );
        } else {
          cl.record('Submit without altering any values', 'WARN', 'the dialog closed without an observed save request — nothing was written, but the rejection could not be captured');
        }
        // Invalid value into the first field whose type can reject one.
        const controls = await driver.dialogControls().catch(() => []);
        const typed = controls.find((c) => c.label && /date|number|numeric|int|currency|decimal|amount/i.test(c.type ?? ''));
        if (!typed) {
          cl.na('Submit with incorrect / invalid values', 'the form has no date / numeric field that can reject a typed value');
        } else if (await dialogOpen()) {
          await driver.fillField(typed.label!, 'zz!9?').catch(() => undefined);
          await driver.saveDialog().catch(() => undefined);
          await page.waitForTimeout(1_500);
          const v2 = await driver.validationErrors().catch(() => ({ messages: [], fields: [] }));
          const stillOpen = await dialogOpen();
          cl.record(
            `Submit with an invalid value ("zz!9?" into "${typed.label}")`,
            stillOpen ? 'PASS' : 'WARN',
            stillOpen
              ? v2.messages.length
                ? `rejected: ${v2.messages.slice(0, 2).join(' ‖ ')}`
                : 'rejected — the dialog stays open'
              : 'the dialog closed; any save request was blocked by the write blocker — nothing was written',
          );
        }
      }
      // Service responses while the form was open (read-only network evidence).
      const calls = net.since(mark).filter((c) => !c.blocked && !NOISE_ACTIONS.test(c.params['action'] ?? ''));
      const ws = calls.filter((c) => /WebShell(DataList|ListBuilder)?Service/i.test(c.url));
      if (ws.length) {
        const bad = ws.filter((c) => c.status !== undefined && c.status !== 200);
        cl.record('WebShellService responses → 200', bad.length ? 'FAIL' : 'PASS', bad.length ? describeCalls(bad) : `${ws.length} call(s) answered HTTP 200`);
      }
      const um = calls.filter((c) => /UIModelingService/i.test(c.url));
      if (um.length) {
        const bad = um.filter((c) => c.status !== undefined && c.status !== 200);
        cl.record('UIModelingService responses → 200', bad.length ? 'FAIL' : 'PASS', bad.length ? describeCalls(bad) : `${um.length} call(s) answered HTTP 200`);
      }
      const counts = new Map<string, number>();
      for (const c of [...ws, ...um]) {
        const k = (c.params['action'] ?? c.url).toLowerCase();
        counts.set(k, (counts.get(k) ?? 0) + 1);
      }
      const dupes = [...counts.entries()].filter(([, n]) => n > 1);
      cl.record(
        'No duplicate service calls while the form was open',
        dupes.length ? 'WARN' : 'PASS',
        dupes.length ? dupes.map(([k, n]) => `${k} ×${n}`).join(', ') : `${counts.size} distinct call(s)`,
      );
    } catch (err) {
      cl.record('Submit without altering any values', 'WARN', `could not be exercised: ${(err as Error).message.split('\n')[0].slice(0, 120)}`);
    }
  }

  /** Undo the outcome without writing anything; D4 for forms and confirmations. */
  async #dismiss(outcome: Outcome): Promise<void> {
    const { cl, driver, net, page } = this;
    switch (outcome.kind) {
      case 'form':
        await cl.check('D4 Cancel closes the form without saving', async () => {
          // The B2 submit exercise may have left the dialog already closed (blocked save in classic).
          const open = await driver.dialogAnchor().isVisible().catch(() => false);
          if (open) await driver.dialogCancel();
          await expect(driver.dialogAnchor()).toBeHidden({ timeout: 10_000 });
          // Blocked saves are the deliberate B2 submit exercising — the write blocker aborted them.
          const saves = net.since(outcome.mark).filter(NetworkRecorder.isFormSave()).filter((c) => !c.blocked);
          if (saves.length) throw new Error(`save request issued: ${describeCalls(saves)}`);
          return `${open ? 'closed' : 'already closed after the blocked submit exercise'} · no save request reached the server`;
        });
        break;
      case 'message': {
        const ok = driver.confirm().getByRole('button', { name: ACK_BUTTON }).first();
        if (await ok.isVisible().catch(() => false)) await ok.click().catch(() => undefined);
        await expect(driver.confirmAnchor()).toBeHidden({ timeout: 10_000 }).catch(() => undefined);
        break;
      }
      case 'confirm':
        await cl.check('D4 Declining the confirmation executes nothing', async () => {
          await driver.confirmDecline();
          await expect(driver.confirmAnchor()).toBeHidden({ timeout: 10_000 });
          await page.waitForTimeout(1_000);
          const runs = net.since(outcome.mark).filter(NetworkRecorder.isRecordOpPerform());
          if (runs.length) throw new Error(`execute request issued: ${describeCalls(runs)}`);
          return 'closed · no execute request';
        });
        break;
      case 'blocked-call':
        // The UI may report the aborted request in an error box — close it.
        if (await driver.confirmAnchor().isVisible().catch(() => false)) {
          await driver.confirmDecline().catch(async () => page.keyboard.press('Escape'));
        }
        if (await driver.dialogAnchor().isVisible().catch(() => false)) await driver.dialogCancel().catch(() => undefined);
        // Classic (ExtJS) never takes down its "Loading…" mask for a request that was aborted, and a hash-only
        // navigation does not rebuild the webshell — reload so the later checks can reach the grid again.
        if (await page.locator('.blockUI.blockOverlay, .ext-el-mask, .bbui-pages-section-wait').filter({ visible: true }).count().catch(() => 0)) {
          await page.reload({ waitUntil: 'domcontentloaded' });
        }
        break;
      case 'navigate':
        await page.goBack({ waitUntil: 'domcontentloaded' }).catch(() => undefined);
        break;
      case 'popup':
        await outcome.popup?.close().catch(() => undefined);
        break;
      case 'nothing':
        await this.#closeMenus();
        break;
    }
  }

  /** C5: double-clicking the row runs the default action — same kind of outcome as the action itself. */
  async #defaultActionCheck(expectedKind: OutcomeKind): Promise<void> {
    const { cl, driver } = this;
    await this.#closeMenus();
    const row = driver.findRow(this.#section(), this.cfg.placement.rowMatch ?? { first: true });
    const outcome = await this.#invoke(async () => {
      const cell = row.locator('[role="gridcell"], td.x-grid3-cell').filter({ hasText: /\S/ }).first();
      await cell.dblclick();
    });
    await cl.check(
      'C5 Double-clicking the row runs the default action',
      async () => {
        if (outcome.kind !== expectedKind) throw new Error(`double-click ${OUTCOME_TEXT[outcome.kind]}; the action ${OUTCOME_TEXT[expectedKind]}`);
        return OUTCOME_TEXT[outcome.kind];
      },
      { soft: true },
    );
    await this.#dismiss(outcome);
  }

  /** C1 negative: the action is absent for a row / record where its Visible= condition is false. */
  async #negativeChecks(): Promise<void> {
    const { cl, cfg, driver } = this;
    if (cfg.placement.negativeRowMatch) {
      const nm = cfg.placement.negativeRowMatch;
      await cl.check(`C1 Action is absent for row ${nm.cellText ? `"${nm.cellText}"` : '(negative)'} (Visible= false)`, async () => {
        // Open the page afresh: the blocked operation request leaves classic behind a "Loading…" mask (and a
        // RefreshPage post-action collapses a list builder again), so the row would not be clickable as is.
        await this.#open(cfg.records?.positive);
        if (cfg.placement.kind === 'row-link') {
          // Several LinkFieldID actions can share one column ("Go to score" on every row, "Mosaic Guide" on the
          // Household Mosaic row only), so a link in the cell does not say WHICH action it is: absence cannot be
          // proven from the DOM. Recorded, not judged.
          return 'not checked: a cell link may belong to another LinkFieldID action on the same column';
        }
        const captions = await driver.rowActionCaptions(driver.findRow(this.#section(), nm));
        if (captions.some((c) => c.toLowerCase() === cfg.action.caption.toLowerCase())) throw new Error(`offered on that row: ${captions.join(', ')}`);
        return `row actions: ${captions.join(', ') || 'none'}`;
      });
    }
    const negative = cfg.records?.negative;
    if (negative) {
      await cl.check(`C1 Action is absent for "${negative.label}" (Visible= false)`, async () => {
        await this.#open(negative);
        let present = false;
        try {
          const control = await this.#locate();
          present = await control.isVisible({ timeout: 5_000 }).catch(() => false);
        } catch {
          present = false; // menu / row / button not there at all
        }
        await this.#closeMenus();
        if (present) throw new Error('the action is shown although its Visible= condition is false for this record');
        return 'absent';
      });
    }
  }
}
