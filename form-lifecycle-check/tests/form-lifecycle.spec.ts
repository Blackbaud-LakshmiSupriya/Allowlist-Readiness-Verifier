import * as fs from 'node:fs';
import * as path from 'node:path';

import type { Locator } from '@playwright/test';

import { Checklist } from '../src/checklist';
import { RUN_TOKEN, isDeep, maskRunToken, selectedFeatures, selectedLifecycles, substitute } from '../src/config/registry';
import { env } from '../src/env';
import type { ActionConfig, FeatureConfig, FillValue, LifecycleConfig } from '../src/config/types';
import type { ControlInfo, UiDriver } from '../src/drivers/driver';
import { alnum, labelMatches, normLabel } from '../src/drivers/driver';
import { customJsEvidence } from '../src/evidence/checks';
import { ConsoleRecorder } from '../src/evidence/console';
import { keyboardFill } from '../src/evidence/keyboard';
import { NetworkRecorder, type CallSummary, type RecordedCall } from '../src/evidence/network';
import { outPath } from '../src/out-dir';
import { normalizeServiceJson as normalizeRaw } from '../src/evidence/normalize';

/** Normalised + run-token-masked payload for cross-UI comparison. */
function normalizeServiceJson(value: unknown): unknown {
  return maskRunToken(normalizeRaw(value));
}
import { expect, test } from '../src/fixtures';

/**
 * DEEP mode — the full "human tester" checklist for a form action, run as a lifecycle on a row the
 * test creates itself (Add → Edit → Delete), in each UI:
 *
 *   open   → WebShell action call + UIModel createDataFormSession (ids, responses), extra/duplicate
 *            calls, custom-JS scan of the classic form HTML, ordered field inventory (labels, types,
 *            required markers, tabs), dialog a11y attributes
 *   empty  → Save with nothing filled must be rejected; messages + flagged fields captured
 *   invalid→ Save with invalid values must be rejected
 *   save   → fill via KEYBOARD ONLY, Save via Enter; confirmFormSession POST + response captured;
 *            section refresh; new row visible
 *   edit   → Edit the created row (pre-fill round-trip check), keyboard fill, save
 *   delete → Delete the created row (confirmation ACCEPTED), record operation executed
 *   guard  → row count back to baseline; leftovers cleaned up
 *
 * The reporter compares the structured data (calls, ids, responses, fields, messages) across UIs.
 * Run with: DEEP=1 npx playwright test   (optionally LIFECYCLE=email,phone)
 */
if (isDeep()) {
  for (const feature of selectedFeatures()) {
    for (const lc of selectedLifecycles(feature)) {
      test.describe(`${feature.key} › deep lifecycle: ${lc.title}`, () => {
        test.describe.configure({ retries: 0 }); // never blindly retry a data-writing flow

        test(`add [${lc.add.storyId}] → edit [${lc.edit.storyId}] → delete [${lc.delete.storyId}]`, async ({ driver, net, con, ui }, testInfo) => {
          test.setTimeout(10 * 60_000);
          const actionOf = (id: string): ActionConfig => {
            const a = feature.actions.find((x) => x.id.toLowerCase() === id.toLowerCase());
            if (!a) throw new Error(`lifecycle ${lc.key}: action ${id} not found in feature.actions`);
            return a;
          };
          const addAction = actionOf(lc.add.actionId);
          const editAction = actionOf(lc.edit.actionId);
          const deleteAction = actionOf(lc.delete.actionId);
          const mk = (a: ActionConfig): Checklist =>
            new Checklist(testInfo, {
              feature: feature.key,
              featureTitle: feature.title,
              storyId: a.storyId,
              storyName: `${a.name} (deep)`,
              componentType: 'Action',
              componentId: a.id,
              ui,
              record: feature.records.positive.label,
              condition: a.condition,
            });
          const clAdd = mk(addAction);
          const clEdit = mk(editAction);
          const clDelete = mk(deleteAction);
          const run = new LifecycleRun(driver, net, con, feature, lc, addAction, editAction, deleteAction);

          try {
            await run.execute(clAdd, clEdit, clDelete);
          } catch (err) {
            run.current.fail('Unexpected error outside checklist steps', err);
          } finally {
            await run.cleanup(clDelete);
            run.recordTimings(clAdd, clEdit, clDelete);
            await testInfo.attach('network-calls.txt', { body: net.summary(), contentType: 'text/plain' });
            const ok = [
              await clAdd.finish({ throwOnFail: false, suffix: `${addAction.storyId}-add` }),
              await clEdit.finish({ throwOnFail: false, suffix: `${editAction.storyId}-edit` }),
              await clDelete.finish({ throwOnFail: false, suffix: `${deleteAction.storyId}-delete` }),
            ];
            if (ok.includes(false)) {
              throw new Error(
                [clAdd, clEdit, clDelete]
                  .filter((c) => c.hasFailures)
                  .map((c) => c.failureSummary())
                  .join('\n'),
              );
            }
          }
        });
      });
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────

class LifecycleRun {
  current: Checklist;
  #section!: Locator;
  #baselineRows = -1;
  readonly marker: string;
  readonly editMarker: string;
  readonly fill: Record<string, FillValue>;
  readonly editFill: Record<string, FillValue>;
  readonly invalid: Record<string, FillValue>;
  #createdRowSeen = false;
  #deleted = false;
  /** Console entries produced by our own deliberately rejected saves (HTTP 400) — expected, not defects. */
  #expectedConsole = new Set<string>();
  /** Wall-clock per phase (ms), in execution order — recorded as evidence and compared across UIs. */
  #laps: Record<string, number> = {};
  #lapStart = Date.now();
  readonly #runStart = Date.now();

  /** Close the current phase under `name`; the next phase starts now. */
  lap(name: string): void {
    const now = Date.now();
    this.#laps[name] = now - this.#lapStart;
    this.#lapStart = now;
  }

  /** Per-story timing rows: each scorecard gets its own phases; the Add scorecard also carries the lifecycle total. */
  recordTimings(clAdd: Checklist, clEdit: Checklist, clDelete: Checklist): void {
    const fmt = (ms: number): string => `${(ms / 1000).toFixed(1)} s`;
    const pick = (prefixes: string[]): Record<string, number> =>
      Object.fromEntries(Object.entries(this.#laps).filter(([k]) => prefixes.some((p) => k.startsWith(p))));
    const total = Date.now() - this.#runStart;
    const rows: [Checklist, Record<string, number>, boolean][] = [
      [clAdd, pick(['Page load', 'Add:', 'Integrity']), true],
      [clEdit, pick(['Edit:']), false],
      [clDelete, pick(['Delete:']), false],
    ];
    for (const [cl, phases, withTotal] of rows) {
      if (!Object.keys(phases).length && !withTotal) continue;
      const detail = Object.entries(phases).map(([k, v]) => `${k} ${fmt(v)}`).join(' · ') + (withTotal ? ` · lifecycle total ${fmt(total)}` : '');
      cl.info('Timing (wall clock per phase)', detail, { phases, ...(withTotal ? { totalMs: total } : {}) });
    }
  }

  constructor(
    private readonly driver: UiDriver,
    private readonly net: NetworkRecorder,
    private readonly con: ConsoleRecorder,
    private readonly feature: FeatureConfig,
    private readonly lc: LifecycleConfig,
    private readonly addAction: ActionConfig,
    private readonly editAction: ActionConfig,
    private readonly deleteAction: ActionConfig,
  ) {
    this.marker = substitute(lc.marker);
    this.editMarker = substitute(lc.editMarker);
    this.fill = subst(lc.fill);
    this.editFill = subst(lc.editFill);
    this.invalid = subst(lc.invalid);
    this.current = null as unknown as Checklist;
  }

  get isNewUi(): boolean {
    return this.driver.kind === 'new-ui';
  }

  async execute(clAdd: Checklist, clEdit: Checklist, clDelete: Checklist): Promise<void> {
    const { driver, net, feature, lc } = this;
    this.current = clAdd;

    // ── 0. Environment + baseline ────────────────────────────────────────
    const loaded = await clAdd.check(`Page "${feature.page.name}" loads for record`, async () => {
      await driver.openRecordPage(feature, feature.records.positive);
      if (!(await driver.isTabSelected(feature.tab))) await driver.activateTab(feature.tab);
      return `title="${await driver.pageTitle()}"`;
    });
    if (!loaded) {
      clAdd.blocked('Everything after page load');
      return;
    }
    this.#section = driver.sectionRoot(feature.section);
    await expect(this.#section).toBeVisible();
    this.#baselineRows = await this.stableRowCount();
    clAdd.info('Baseline: data rows before lifecycle', String(this.#baselineRows), { rows: this.#baselineRows });
    await this.recordEnvironment(clAdd);
    const leftovers = (await driver.dataRows(this.#section).allInnerTexts()).filter((t) => /chktest|8435\d{6}|8436\d{6}/i.test(alnum(t)) || /chktest/i.test(t));
    if (leftovers.length) clAdd.record('Leftover test rows from earlier runs', 'WARN', `${leftovers.length}: ${leftovers.map((t) => t.replace(/\s+/g, ' ').slice(0, 60)).join(' ‖ ')}`);
    const conMark = this.con.mark();
    this.lap('Page load + baseline');

    // ── A. Open the Add form: calls, ids, custom JS, field inventory ─────
    const openMark = net.mark();
    await this.openAddForm();
    const opened = await clAdd.check(`"${this.addAction.caption}" opens "${this.addAction.expect.dialogTitle}"`, async () => {
      await expect(driver.dialogAnchor()).toBeVisible({ timeout: 60_000 });
      await expect.poll(() => driver.dialogTitle(), { timeout: 10_000 }).toBe(this.addAction.expect.dialogTitle);
      return `observed "${await driver.dialogTitle()}"`;
    });
    if (!opened) {
      clAdd.blocked('All form checks');
      return;
    }
    await net.settle(openMark);
    await this.recordOpenCalls(clAdd, this.addAction, openMark, 'Open');
    await this.recordCustomJs(clAdd, openMark);
    const controls = await this.recordFieldInventory(clAdd, lc.requiredFields);
    await this.screenshot(clAdd, this.addAction.storyId, 'form-open');
    this.lap('Add: open form + field inventory');

    // ── B. Empty save must be rejected ───────────────────────────────────
    // When the UI does not mark the required field in the DOM, an accepted save would create an
    // untraceable row — so the "empty" save is seeded with a marker in a harmless field
    // (lc.emptySaveSeed) and the required field itself is still left empty.
    if (this.hasRequiredMarker(controls, lc.requiredFields)) {
      await this.rejectedSave(clAdd, 'Empty save', {}, lc.requiredFields);
    } else if (lc.emptySaveSeed) {
      clAdd.info('Empty save: seeded', `required field(s) ${lc.requiredFields.join(', ')} left empty; marker seeded into ${Object.keys(lc.emptySaveSeed).join(', ')} for traceability`);
      await this.rejectedSave(clAdd, 'Empty save', subst(lc.emptySaveSeed), lc.requiredFields);
    } else {
      this.recordSkippedEmptySave(clAdd, lc.requiredFields);
    }
    this.lap('Add: empty-save probe');

    // ── C. Invalid values must be rejected ───────────────────────────────
    // A form whose fields are all free text (and whose only validation is "required") has no value to reject:
    // the config says so with an empty `invalid`, and the probe is recorded as not applicable instead of run.
    if (Object.keys(this.invalid).length > 0) {
      await this.rejectedSave(clAdd, 'Invalid-value save', this.invalid, []);
    } else {
      clAdd.info('Invalid-value save: not applicable', 'the form has no typed or range-checked field — nothing but an empty required field can be rejected');
    }
    this.lap('Add: invalid-save probe');

    // Reset to a clean form for the real save. Cancel can leave a prompt or a slow close behind — record what
    // happened as a check (not an error outside the checklist) and try Escape once before giving up.
    await clAdd.check('Add: probe form closed before the real save', async () => {
      for (let attempt = 0; attempt < 2; attempt++) {
        if (!(await driver.dialogAnchor().isVisible().catch(() => false))) return attempt ? 'closed after Escape' : 'already closed';
        if (attempt === 0) await driver.dialogCancel();
        else await driver.page.keyboard.press('Escape');
        await this.acceptDiscardPromptIfAny();
        const hidden = await driver
          .dialogAnchor()
          .waitFor({ state: 'hidden', timeout: 15_000 })
          .then(() => true)
          .catch(() => false);
        if (hidden) {
          await driver.page.waitForTimeout(500);
          return attempt ? 'closed after Escape' : 'closed with Cancel';
        }
      }
      throw new Error('the probe dialog stayed open after Cancel and Escape');
    });
    await this.openAddForm();
    await expect(driver.dialogAnchor()).toBeVisible({ timeout: 60_000 });
    await net.settle(net.mark());
    await this.waitForFormControls();
    this.lap('Add: re-open clean form');

    // ── D. Keyboard-only fill + Save ─────────────────────────────────────
    const saveMark = net.mark();
    await this.keyboardFillAndSave(clAdd, this.fill, controls, 'Add');
    await this.verifySaved(clAdd, saveMark, this.marker, this.#baselineRows + 1, 'Add');
    this.#createdRowSeen = true;
    this.lap('Add: keyboard fill + save + verify row');

    // ── E. Edit the created row ──────────────────────────────────────────
    this.current = clEdit;
    let editMark = net.mark();
    const editOpened = await clEdit.check(`Row actions on the created "${lc.rowType}" row include "${this.editAction.caption}"; it opens "${this.editAction.expect.dialogTitle}"`, async () => {
      const row = await this.resolveRow(this.marker); // fresh — grids recycle row DOM
      await driver.openRowActions(row);
      editMark = net.mark();
      await driver.rowActionItem(row, this.editAction.caption).click();
      await expect(driver.dialogAnchor()).toBeVisible({ timeout: 60_000 });
      await expect.poll(() => driver.dialogTitle(), { timeout: 10_000 }).toBe(this.editAction.expect.dialogTitle);
      await net.settle(editMark);
      await this.recordOpenCalls(clEdit, this.editAction, editMark, 'Open');
      return `observed "${await driver.dialogTitle()}"`;
    });
    if (editOpened) {
      await this.recordCustomJs(clEdit, editMark);
      const editControls = await this.recordFieldInventory(clEdit, []);
      await this.screenshot(clEdit, this.editAction.storyId, 'form-open');
      // The round-trip check is the proof that the open dialog belongs to OUR row — never save without it.
      const isOurRow = await clEdit.check('Edit form is pre-filled with the values saved by Add (round-trip)', async () => {
        const mismatches: string[] = [];
        for (const [label, value] of Object.entries(this.fill)) {
          if (typeof value !== 'string') continue;
          const c = editControls.find((x) => labelMatches(x.label, label));
          if (!c) {
            mismatches.push(`${label}: control missing`);
            continue;
          }
          if (!alnum(c.value).includes(alnum(value))) mismatches.push(`${label}: "${c.value}" ≠ "${value}"`);
        }
        if (mismatches.length) throw new Error(mismatches.join('; '));
        return Object.keys(this.fill)
          .filter((k) => typeof this.fill[k] === 'string')
          .map((k) => `${k}="${editControls.find((x) => labelMatches(x.label, k))?.value}"`)
          .join(', ');
      });
      if (isOurRow) {
        this.lap('Edit: open form + inventory + pre-fill check');
        const editSaveMark = net.mark();
        await this.keyboardFillAndSave(clEdit, this.editFill, editControls, 'Edit');
        await this.verifySaved(clEdit, editSaveMark, this.editMarker, this.#baselineRows + 1, 'Edit');
        this.lap('Edit: keyboard fill + save + verify row');
      } else {
        await driver.dialogCancel();
        await this.acceptDiscardPromptIfAny();
        clEdit.blocked('Edit save', 'dialog does not belong to the created row — not saving');
      }
    } else {
      clEdit.blocked('Edit checks');
    }

    // ── F. Delete the created row (confirmation ACCEPTED) ────────────────
    this.current = clDelete;
    await this.deleteMarkerRow(clDelete, (await driver.rowContaining(this.#section, this.editMarker)) ? this.editMarker : this.marker, true);
    this.lap('Delete: prompt + confirm + verify row gone');

    // ── G. Integrity (lifecycle-level) + console ─────────────────────────
    this.current = clAdd;
    await clAdd.check('Integrity: data-row count back to baseline (only the test row was created/deleted)', async () => {
      await expect.poll(() => driver.dataRows(this.#section).count(), { timeout: 20_000 }).toBe(this.#baselineRows);
      const token = await this.anyRunTokenRow();
      if (token) throw new Error(`a row containing this run's token is still present: "${token}"`);
      return `${this.#baselineRows} rows, no run-token rows left`;
    });
    await clAdd.check(
      'No new console errors during the lifecycle',
      async () => {
        const fresh = this.con
          .since(conMark)
          .filter((e) => !ConsoleRecorder.isNoise(e))
          .filter((e) => !this.#expectedConsole.has(`${e.t}|${e.text}`));
        const expected = this.#expectedConsole.size;
        if (fresh.length) throw new Error(`${fresh.length} new: ${fresh.map((e) => e.text.slice(0, 100)).join(' ‖ ')}`);
        return expected ? `none (${expected} expected 4xx entries from the rejected-save probes excluded)` : 'none';
      },
      { soft: true },
    );
    this.lap('Integrity + console check');
  }

  // ── phases ────────────────────────────────────────────────────────────────

  /** Open the Add form the way the page offers it: an item of the section's Add ▾ menu, or a button in the section header. */
  async openAddForm(): Promise<void> {
    const { driver } = this;
    const placement = this.addAction.placement;
    switch (placement.type) {
      case 'add-menu':
        await driver.openMenu(this.#section, placement.menuCaption ?? 'Add');
        await driver.menuItem(this.addAction.caption).click();
        return;
      case 'section-header':
        await driver.sectionHeaderAction(this.#section, this.addAction.caption).click();
        return;
      default:
        throw new Error(`lifecycle ${this.lc.key}: the Add action must live in the section header or an Add menu (placement: ${placement.type})`);
    }
  }

  /** Service calls issued by opening a form: the WebShell action call, the UIModel form session, form HTML/remote module, extras. */
  async recordOpenCalls(cl: Checklist, action: ActionConfig, mark: number, phase: string): Promise<void> {
    const { net } = this;
    const calls = net.between(mark);
    const summaries = calls.map(NetworkRecorder.summarize);
    cl.info(`${phase}: service calls (in order)`, describeSummaries(summaries), { phase, calls: summaries });

    const actionCall = calls.find(NetworkRecorder.isSectionAction(action.id));
    await cl.check(`${phase}: WebShell section-action call carries actionId=${action.id.slice(0, 8)}… → 200`, async () => {
      if (!actionCall) throw new Error('getPage*SectionAction call not observed');
      expect(actionCall.status).toBe(200);
      const p = actionCall.params;
      return `${p['action']} contextRecordId=${p['contextrecordid']} pageRecordId=${p['pagerecordid']} sectionId=${(p['sectionid'] ?? '').slice(0, 8)}… tabId=${(p['tabid'] ?? '').slice(0, 8)}…`;
    });

    const formId = action.expect.dataFormInstanceId;
    const sessionCall = formId ? calls.find(NetworkRecorder.isFormSession(formId)) : undefined;
    if (formId) {
      await cl.check(`${phase}: UIModel createDataFormSession carries dataFormInstanceId=${formId.slice(0, 8)}… → 200`, async () => {
        if (!sessionCall) throw new Error('createDataFormSession not observed for this form id');
        expect(sessionCall.status).toBe(200);
        const p = sessionCall.params;
        return `contextRecordId=${p['contextrecordid'] ?? '—'} recordId=${p['recordid'] ?? '—'}`;
      });
    }
    if (actionCall && sessionCall) {
      const a = actionCall.params['contextrecordid'] ?? '';
      const s = sessionCall.params['contextrecordid'] ?? actionCall.params['contextrecordid'] ?? '';
      cl.record(
        `${phase}: record ids — action call vs form session`,
        a.toLowerCase() === s.toLowerCase() ? 'PASS' : 'INFO',
        a.toLowerCase() === s.toLowerCase()
          ? `both use contextRecordId=${a}`
          : `action call contextRecordId=${a} · form session contextRecordId=${s} (differs — compare across UIs)`,
        { actionContext: a, sessionContext: s, pageRecord: actionCall.params['pagerecordid'] ?? '' },
      );
    }
    // Responses (normalised) for cross-UI diffing.
    const actionJson = normalizeServiceJson(NetworkRecorder.json(actionCall));
    const sessionJson = normalizeServiceJson(NetworkRecorder.json(sessionCall));
    cl.info(`${phase}: action-metadata response`, actionCall?.body ? `${actionCall.body.length} bytes` : 'no body', { phase, json: actionJson });
    cl.info(`${phase}: createDataFormSession response`, sessionCall?.body ? `${sessionCall.body.length} bytes` : 'no body', { phase, json: sessionJson });
    cl.info(`${phase}: createDataFormSession request`, sessionCall?.requestBody ? `${sessionCall.requestBody.length} bytes` : 'empty body', {
      phase,
      json: normalizeServiceJson(safeJson(sessionCall?.requestBody)),
    });

    // Duplicate / extra service calls (form HTML / remote-module fetches are reported separately by the comparison).
    const counts = new Map<string, number>();
    for (const s of summaries.filter((x) => x.service !== 'htmlform' && x.service !== 'remote-module')) {
      const key = `${s.service} ${s.action}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const dupes = [...counts.entries()].filter(([, n]) => n > 1);
    const moduleFetches = summaries.filter((x) => x.service === 'remote-module' || x.service === 'htmlform').length;
    cl.record(
      `${phase}: no duplicate service calls`,
      dupes.length ? 'WARN' : 'PASS',
      (dupes.length ? dupes.map(([k, n]) => `${k} ×${n}`).join(', ') : `${counts.size} distinct service calls`) + (moduleFetches ? ` (+${moduleFetches} form HTML/module fetch${moduleFetches > 1 ? 'es' : ''})` : ''),
      { dupes, moduleFetches },
    );
  }

  /**
   * Classic: scan the form HTML resource for <script> tags (custom JS). New UI: the form arrives as a
   * remote module — record which one, so the comparison can judge whether a classic custom-JS form has a
   * SKY UX implementation (module present + field / validation parity).
   */
  async recordCustomJs(cl: Checklist, since: number): Promise<void> {
    // J1: the script that ships with the form must exist (classic) and load successfully in SKY UX.
    customJsEvidence(cl, this.net, since);
    const html = this.net.since(since).filter(NetworkRecorder.isHtmlForm()).pop();
    if (this.isNewUi) {
      const modules = [...new Set(this.net.since(since).filter(NetworkRecorder.isRemoteModule('htmlforms')).map((c) => NetworkRecorder.summarize(c).action))];
      cl.record(
        'Custom JS in form HTML',
        'INFO',
        `new UI: form implemented as remote module ${modules.join(', ') || '(none seen)'} — custom-JS scan applies to classic; parity judged in the comparison`,
        { ui: 'new-ui', modules },
      );
      return;
    }
    if (!html?.body) {
      cl.record('Custom JS in form HTML', 'WARN', 'classic form HTML resource not observed/captured', { ui: 'classic', exists: undefined });
      return;
    }
    const js = NetworkRecorder.customJs(html.body);
    const file = html.url.match(/htmlforms\/(.+?\.html)/i)?.[1] ?? html.url;
    const exists = js.files.length > 0 || js.inlineBlocks > 0;
    cl.record(
      'Custom JS in form HTML',
      'INFO',
      exists
        ? `YES — ${file}: ${js.files.length} script file(s) ${js.files.join(', ')}${js.inlineBlocks ? `, ${js.inlineBlocks} inline block(s)` : ''}`
        : `none — ${file} has no <script> tags`,
      { ui: 'classic', exists, file, ...js },
    );
  }

  /** Ordered controls with labels/types/required flags + dialog tabs + a11y attributes. */
  async recordFieldInventory(cl: Checklist, requiredFields: string[]): Promise<ControlInfo[]> {
    const { driver } = this;
    await this.waitForFormControls();
    const controls = await driver.dialogControls();
    const tabs = await driver.dialogTabs();
    cl.info(
      'Form fields (ordered)',
      controls.map((c) => `${c.label || '(unlabelled)'}${c.required ? '*' : ''}〔${c.type}〕`).join(' → '),
      { controls: controls.map((c) => ({ label: c.label, type: c.type, required: c.required })), tabs },
    );
    if (tabs.length) cl.info('Form tabs', tabs.join(' | '), { tabs });
    if (requiredFields.length) {
      const flagged = controls.filter((c) => c.required).map((c) => c.label);
      const missing = requiredFields.filter((r) => !flagged.some((f) => labelMatches(f, r)));
      cl.record(
        `Required markers on: ${requiredFields.join(', ')}`,
        missing.length ? 'WARN' : 'PASS',
        missing.length ? `not marked required in the DOM: ${missing.join(', ')} (rendered required: ${flagged.join(', ') || 'none'})` : `marked required: ${flagged.join(', ')}`,
        { flagged },
      );
    }
    return controls;
  }

  /** Save with the given (possibly empty) values; the dialog must stay open and show errors. */
  async rejectedSave(cl: Checklist, phase: string, values: Record<string, FillValue>, requiredFields: string[]): Promise<void> {
    const { driver, net } = this;
    // A previous (wrongly accepted) validation save may have closed the form — re-open it fresh.
    if (!(await driver.dialogAnchor().isVisible().catch(() => false))) {
      await this.openAddForm();
      await expect(driver.dialogAnchor()).toBeVisible({ timeout: 60_000 });
      await net.settle(net.mark());
    }
    // Form bodies render asynchronously — never touch (or save) a form whose controls are not there yet.
    await this.waitForFormControls();
    values = this.withPropagationUnchecked(cl, values, await driver.dialogControls(), phase);
    const probeNetMark = net.mark();
    const conMark = this.con.mark();
    let fillFailed = false;
    // Classic validates some fields on blur with a modal ("… is not a valid value for Start date") — that is
    // a rejection in its own right; dismiss it and remember the message.
    const entryRejections: { label: string; text: string }[] = [];
    for (const [label, value] of Object.entries(values)) {
      const ok = await cl.check(`${phase}: enter ${label}=${JSON.stringify(value)}`, async () => {
        const m = net.mark();
        await driver.fillField(label, value);
        // Committing a field (updateField) may rebuild dependent controls — settle before the next one.
        await net.settle(m, 10_000);
        if (await driver.confirmAnchor().isVisible().catch(() => false)) {
          const info = await driver.confirmInfo();
          if (/not a valid|invalid|must be|cannot be/i.test(info.text)) {
            entryRejections.push({ label, text: info.text });
            await driver.confirmAccept(); // OK
            return `rejected on entry: "${info.text}"`;
          }
        }
      });
      fillFailed ||= !ok;
    }
    if (fillFailed) {
      // Saving a form in an unknown state could create an untraceable row — abort this phase instead.
      cl.blocked(`${phase}: rejected — dialog stays open and an error is shown`, 'a value could not be entered; Save not attempted');
      cl.blocked(`${phase}: nothing was saved`, 'Save not attempted');
      return;
    }
    if (entryRejections.length) {
      // The invalid value never made it into the form; pressing Save now would save the remaining VALID values.
      const messages = entryRejections.map((r) => r.text);
      await cl.check(`${phase}: rejected — dialog stays open and an error is shown`, async () => `field-level (modal on leaving ${entryRejections.map((r) => r.label).join(', ')}): ${messages.join(' ‖ ')}`);
      cl.info(`${phase}: validation messages`, messages.join(' ‖ '), { phase, messages, fields: entryRejections.map((r) => r.label) });
      cl.record(`${phase}: validation round-trip`, 'INFO', 'field-level — rejected on entry, before any save call', { phase, serverCalls: [] });
      await cl.check(`${phase}: nothing was saved`, async () => 'Save not attempted — the invalid value was rejected on entry');
      this.noteExpected4xx(probeNetMark, conMark);
      return;
    }
    const mark = net.mark();
    await driver.saveDialog();
    await driver.page.waitForTimeout(1_500);
    await net.settle(mark);
    let dialogOpen = await driver.dialogAnchor().isVisible().catch(() => false);
    let errors = { messages: [] as string[], fields: [] as string[] };
    for (let i = 0; i < 10; i++) {
      const confirmOpen = await driver.confirmAnchor().isVisible().catch(() => false);
      dialogOpen = await driver.dialogAnchor().isVisible().catch(() => false);
      if (dialogOpen || confirmOpen) {
        errors = await driver.validationErrors();
        if (errors.messages.length || errors.fields.length) break;
      } else {
        break;
      }
      await driver.page.waitForTimeout(500);
    }
    const saves = net.between(mark).filter(NetworkRecorder.isSave());
    // Rejections provoked by this probe (confirmFormSession → 400, or updateField → 400 while typing an
    // invalid value) make the browser log "Failed to load resource … 400" — behaviour under test, not a
    // defect; exclude those entries from the final console delta.
    this.noteExpected4xx(probeNetMark, conMark);
    await cl.check(`${phase}: rejected — dialog stays open and an error is shown`, async () => {
      if (!dialogOpen) throw new Error(`dialog closed${saves.length ? `; confirmFormSession HTTP ${saves.map((s) => s.status).join('/')}` : ''}`);
      if (!errors.messages.length && !errors.fields.length) throw new Error('no validation message or flagged field found');
      return errors.messages.join(' ‖ ').slice(0, 300);
    });
    if (requiredFields.length) {
      await cl.check(`${phase}: flags the required field(s) ${requiredFields.join(', ')}`, async () => {
        const missing = requiredFields.filter((r) => !errors.fields.some((f) => labelMatches(f, r)) && !errors.messages.some((m) => m.toLowerCase().includes(r.toLowerCase())));
        if (missing.length) throw new Error(`not flagged: ${missing.join(', ')} — flagged: ${errors.fields.join(', ') || 'none'}; messages: ${errors.messages.join(' ‖ ')}`);
        return `flagged: ${errors.fields.join(', ') || requiredFields.join(', ')}`;
      });
    }
    cl.info(`${phase}: validation messages`, errors.messages.join(' ‖ ') || '(none)', { phase, messages: errors.messages, fields: errors.fields });
    cl.record(
      `${phase}: validation round-trip`,
      'INFO',
      saves.length ? `server-side — confirmFormSession → HTTP ${saves.map((s) => s.status).join('/')}` : 'client-side — no confirmFormSession call issued',
      { phase, serverCalls: saves.map(NetworkRecorder.summarize) },
    );
    await cl.check(`${phase}: nothing was saved`, async () => {
      const ok = saves.filter((s) => s.status === 200);
      if (ok.length) {
        this.#createdRowSeen = true; // whatever got saved must be cleaned up
        throw new Error(`confirmFormSession returned 200 (${ok.length}×)`);
      }
      if (!(await driver.dialogAnchor().isVisible().catch(() => false))) {
        const leaked = await this.anyRunTokenRow();
        this.#createdRowSeen = true;
        throw new Error(`dialog closed — the save was ACCEPTED${leaked ? `; row created: "${leaked}"` : ''}`);
      }
      return 'no successful save call';
    });
    if (saves.some((s) => s.status === 200)) await this.cleanupUnexpectedValidationSave(cl, values, phase);
  }

  /** Console entries caused by 4xx responses this probe provoked are expected; remember them for the final delta. */
  noteExpected4xx(netMark: number, conMark: { errors: number; pageErrors: number }): void {
    if (!this.net.between(netMark).some((c) => (c.status ?? 0) >= 400)) return;
    for (const e of this.con.since(conMark)) if (/status of 4\d\d|fault object/i.test(e.text)) this.#expectedConsole.add(`${e.t}|${e.text}`);
  }

  /** Any data row containing this run's token (marker rows, or rows created by a wrongly accepted save). */
  async anyRunTokenRow(): Promise<string | undefined> {
    for (const token of [RUN_TOKEN.ts, RUN_TOKEN.digits]) {
      const row = await this.driver.rowContaining(this.#section, token);
      if (row) return (await row.innerText()).replace(/\s+/g, ' ').trim().slice(0, 100);
    }
    return undefined;
  }

  /** Re-verify a row locator still points at our marker row (grids re-render / reorder between steps). */
  /**
   * Fresh locator for the marker row. Grids recycle/reorder row DOM (AG Grid virtualisation, classic
   * reloads), so a locator is never reused across steps — always re-resolve right before acting.
   */
  async resolveRow(marker: string, timeoutMs = 15_000): Promise<Locator> {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const row = await this.driver.rowContaining(this.#section, marker);
      if (row) {
        const text = (await row.textContent({ timeout: 2_000 }).catch(() => '')) ?? '';
        if (alnum(text).includes(alnum(marker))) return row;
      }
      await this.driver.page.waitForTimeout(400);
    }
    throw new Error(`row matching marker "${marker}" not found`);
  }

  /** Presence check that also works while a modal prompt hides the grid from the accessibility tree (page-wide CSS). */
  async rowStillPresent(marker: string): Promise<boolean> {
    const texts = await this.driver.page.locator('[role="row"], tr').allInnerTexts().catch(() => [] as string[]);
    return texts.some((t) => alnum(t).includes(alnum(marker)));
  }

  hasRequiredMarker(controls: ControlInfo[], requiredFields: string[]): boolean {
    return requiredFields.length === 0 || requiredFields.every((r) => controls.some((c) => c.required && labelMatches(c.label, r)));
  }

  recordSkippedEmptySave(cl: Checklist, requiredFields: string[]): void {
    const detail = `not attempted — configured required field(s) ${requiredFields.join(', ')} are not marked required in the DOM; submitting could create an unmarked row`;
    cl.record('Empty save: rejected — dialog stays open and an error is shown', 'WARN', detail);
    cl.record(`Empty save: flags the required field(s) ${requiredFields.join(', ')}`, 'WARN', 'not evaluated because empty save was not submitted');
    cl.info('Empty save: validation messages', '(not attempted)', { phase: 'Empty save', messages: [], fields: [] });
    cl.record('Empty save: validation round-trip', 'INFO', detail, { phase: 'Empty save', serverCalls: [] });
    cl.record('Empty save: nothing was saved', 'PASS', 'empty save not submitted');
  }

  async cleanupUnexpectedValidationSave(cl: Checklist, values: Record<string, FillValue>, phase: string): Promise<void> {
    const marker = Object.values(values).find((v): v is string => typeof v === 'string' && /chktest|8435|8436/i.test(v));
    if (!marker) {
      cl.record(`${phase}: cleanup skipped for unexpected save`, 'WARN', 'no marker value was present in the validation submission');
      return;
    }
    if (await this.driver.dialogAnchor().isVisible().catch(() => false)) {
      await this.driver.dialogCancel();
      await this.acceptDiscardPromptIfAny();
      await expect(this.driver.dialogAnchor()).toBeHidden({ timeout: 15_000 });
    }
    const row = await this.driver.rowContaining(this.#section, marker);
    if (!row) {
      cl.record(`${phase}: cleanup could not find unexpectedly saved row`, 'WARN', `"${marker}"`);
      return;
    }
    const deleted = await this.deleteMarkerRow(cl, marker, false);
    cl.record(
      `${phase}: cleanup of unexpectedly saved validation row`,
      deleted ? 'WARN' : 'FAIL',
      deleted ? `"${marker}" was deleted` : `"${marker}" could not be deleted`,
    );
  }

  /** Enter values using only the keyboard, activate Save with Enter; fall back to the pointer if the keyboard path fails. */
  async keyboardFillAndSave(cl: Checklist, values: Record<string, FillValue>, controls: ControlInfo[], phase: string): Promise<void> {
    const { driver } = this;
    values = this.withPropagationUnchecked(cl, values, controls, phase);
    if (driver.kind === 'classic') {
      // Accessibility is assessed in SKY UX only (Akshat, 2026-11-03): classic fills with the pointer and
      // records no A11y rows, so a classic-only keyboard limitation can never fail a conversion story.
      cl.info(
        `${phase}: A11y checks skipped — accessibility is assessed in SKY UX only`,
        `${Object.keys(values).length} field(s) entered with the pointer, Save clicked`,
        { phase, skipped: 'a11y' },
      );
      for (const [label, value] of Object.entries(values)) {
        const m = this.net.mark();
        await driver.fillField(label, value);
        await this.net.settle(m, 10_000);
      }
      if (await driver.dialogAnchor().isVisible().catch(() => false)) await driver.saveDialog();
      await this.acceptPostSavePromptIfAny(cl, phase);
      return;
    }
    const kb = await keyboardFill(driver, values, controls, { mark: () => this.net.mark(), settle: (m) => this.net.settle(m, 10_000) });
    cl.info(`${phase}: keyboard focus path`, kb.path.join(' → ') || '(empty)', { phase, path: kb.path });
    cl.record(
      `${phase}: A11y — dialog takes focus when it opens`,
      kb.tabsToEnter === 0 ? 'PASS' : 'WARN',
      kb.tabsToEnter === 0 ? 'focus was inside the dialog on open' : `focus stayed on the page behind the dialog — ${kb.tabsToEnter} Tab press(es) needed to reach it`,
      { tabsToEnter: kb.tabsToEnter },
    );
    cl.record(
      `${phase}: A11y — focus stays inside the dialog while filling`,
      kb.focusLost.length ? 'WARN' : 'PASS',
      kb.focusLost.length ? `focus dropped to <body> after ${kb.focusLost.join(', ')} — a keyboard user must press Tab to get back in` : 'focus never left the dialog',
      { focusLost: kb.focusLost },
    );
    cl.record(
      `${phase}: A11y — form completed and saved using only the keyboard`,
      kb.savedViaKeyboard && kb.missed.length === 0 ? 'PASS' : 'FAIL',
      kb.savedViaKeyboard && kb.missed.length === 0
        ? `${kb.filled.length} field(s) entered by Tab/typing, Save activated with Enter`
        : `${kb.missed.length ? `not reachable/enterable by keyboard: ${kb.missed.join(', ')}. ` : ''}${kb.savedViaKeyboard ? '' : 'Save button not reached/activated via keyboard.'}${kb.error ? ` (${kb.error})` : ''}`,
    );
    const visualOrder = controls.map((c) => c.label).filter(Boolean);
    const visited = kb.path.filter((l, i) => l && visualOrder.includes(l) && kb.path.indexOf(l) === i);
    const inOrder = isSubsequence(visited, visualOrder);
    cl.record(
      `${phase}: A11y — Tab order follows the visual field order`,
      inOrder ? 'PASS' : 'WARN',
      inOrder ? `${visited.length} controls visited in visual order` : `visited: ${visited.join(' → ')} vs visual: ${visualOrder.join(' → ')}`,
    );
    if (!kb.savedViaKeyboard || kb.missed.length) {
      // Keep the lifecycle going with the pointer path so downstream checks still run — and say so, because
      // every later "${phase}: …" row would otherwise read as if the keyboard path had worked.
      cl.info(
        `${phase}: completed with the mouse after the keyboard path failed`,
        `fields filled with the pointer: ${kb.missed.join(', ') || '(none)'}; Save clicked — the later ${phase} rows do not prove keyboard operability`,
        { phase, missed: kb.missed, savedViaKeyboard: kb.savedViaKeyboard },
      );
      // A validation message box (classic) may be up after the failed Enter — read and dismiss it first.
      if (await driver.confirmAnchor().isVisible().catch(() => false)) {
        const info = await driver.confirmInfo();
        cl.info(`${phase}: message box after keyboard Save`, info.text, { text: info.text, buttons: info.buttons });
        await driver.confirmAccept();
      }
      for (const label of kb.missed) {
        const m = this.net.mark();
        await driver.fillField(label, values[label]);
        await this.net.settle(m, 10_000);
      }
      if (await driver.dialogAnchor().isVisible().catch(() => false)) await driver.saveDialog();
    }
    await this.acceptPostSavePromptIfAny(cl, phase);
  }

  /** Where this run actually executed — the verifier refuses anything that is not the local CRM. */
  async recordEnvironment(cl: Checklist): Promise<void> {
    const { driver } = this;
    // The SKY dev-mode switch lives in localStorage; its presence proves the local bundle is in use.
    const skyDevMode = this.isNewUi
      ? await driver.page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('skyux-rm-dev-local:'))).catch(() => false)
      : undefined;
    const localClassic = /^https:\/\/(localhost|127\.0\.0\.1)\b/i.test(env.classicBaseUrl);
    cl.info(
      'Environment',
      `classic ${env.classicBaseUrl} (${env.classicDatabaseName})${localClassic ? ' [local]' : ''} · new UI ${env.newUiBaseUrl} envid=${env.envId}` +
        (skyDevMode === undefined ? '' : skyDevMode ? ' · SKY dev mode ON (local bundle)' : ' · SKY dev mode OFF (deployed bundle)') +
        ` · page ${driver.page.url().split('?')[0]} · run ${RUN_TOKEN.ts}`,
      {
        ui: driver.kind,
        classicBaseUrl: env.classicBaseUrl,
        classicDatabase: env.classicDatabaseName,
        localClassic,
        newUiBaseUrl: env.newUiBaseUrl,
        envId: env.envId,
        svcId: env.svcId,
        skyDevMode,
        pageUrl: driver.page.url(),
        runToken: RUN_TOKEN.ts,
      },
    );
  }

  /** Evidence that the run was really there: the open form in this UI, saved under the run's results\screens\. */
  async screenshot(cl: Checklist, storyId: number, what: string): Promise<void> {
    const dir = path.join(outPath('results'), 'screens');
    const file = path.join(dir, `${storyId}-${this.driver.kind}-${what}.png`);
    try {
      fs.mkdirSync(dir, { recursive: true });
      const target = this.driver.screenshotTarget();
      if (target && (await target.count())) await target.last().screenshot({ path: file });
      else await this.driver.page.screenshot({ path: file, fullPage: true });
      cl.info(`Screenshot: ${what}`, file, { what, file: path.resolve(file) });
    } catch (err) {
      cl.record(`Screenshot: ${what}`, 'WARN', `not captured: ${(err as Error).message.split('\n')[0].slice(0, 120)}`, { what });
    }
  }

  /** Dialog closes, confirmFormSession → 200 (request/response captured), section refreshes, marker row visible. */
  async verifySaved(cl: Checklist, saveMark: number, marker: string, expectedRows: number, phase: string): Promise<void> {
    const { driver, net } = this;
    await cl.check(`${phase}: Save closes the dialog`, async () => {
      await expect(driver.dialogAnchor()).toBeHidden({ timeout: 30_000 });
    });
    await net.settle(saveMark, 15_000);
    const calls = net.between(saveMark);
    const summaries = calls.map(NetworkRecorder.summarize);
    cl.info(`${phase} save: service calls (in order)`, describeSummaries(summaries), { phase: `${phase} save`, calls: summaries });
    // The values a save really sends travel in the per-field updateField calls (the confirmFormSession POST
    // itself carries no body) — keep them per field so the comparison can diff what each UI sent.
    const updates = calls.filter((c) => /^updatefield$/i.test(c.params['action'] ?? ''));
    const fields: Record<string, unknown> = {};
    for (const u of updates) fields[(u.params['fieldid'] ?? '?').toLowerCase()] = normalizeServiceJson(safeJson(u.requestBody));
    cl.info(
      `${phase}: field update payloads`,
      updates.length ? updates.map((u) => `${u.params['fieldid']} (${u.requestBody?.length ?? 0} B → HTTP ${u.status ?? '?'})`).join(', ') : '(no updateField calls observed)',
      { phase, fields, count: updates.length, statuses: updates.map((u) => u.status ?? 0) },
    );
    const save = calls.filter(NetworkRecorder.isSave()).pop();
    await cl.check(`${phase}: save POST (confirmFormSession) → 200`, async () => {
      if (!save) throw new Error('confirmFormSession not observed');
      expect(save.status).toBe(200);
      return `formSessionId=${(save.params['formsessionid'] ?? '').slice(0, 8)}… request ${save.requestBody?.length ?? 0} bytes, response ${save.body?.length ?? 0} bytes`;
    });
    cl.info(`${phase} save: request body`, save?.requestBody ? save.requestBody.slice(0, 200) : '(empty)', { phase, json: normalizeServiceJson(safeJson(save?.requestBody)) });
    cl.info(`${phase} save: response body`, save?.body ? save.body.slice(0, 200) : '(empty)', { phase, json: normalizeServiceJson(NetworkRecorder.json(save)) });
    await cl.check(`${phase}: post-save — section data list refreshed`, async () => {
      const reload = await net.waitFor((c) => (this.sectionLoad() ?? (() => false))(c) && c.index > (save?.index ?? saveMark), { since: saveMark, timeoutMs: 15_000 });
      if (!reload) throw new Error('no data list reload after save');
      expect(reload.status).toBe(200);
      return `${reload.url.match(/WebShell\w+Service/i)?.[0] ?? 'section'} reload HTTP ${reload.status}`;
    });
    await cl.check(`${phase}: row with "${marker}" appears; row count = ${expectedRows}`, async () => {
      await expect.poll(async () => (await driver.rowContaining(this.#section, marker)) !== undefined, { timeout: 20_000 }).toBe(true);
      const row = await driver.rowContaining(this.#section, marker);
      const count = await driver.dataRows(this.#section).count();
      expect(count).toBe(expectedRows);
      return `row: "${(await row!.innerText()).replace(/\s+/g, ' ').trim().slice(0, 100)}"`;
    });
  }

  async deleteMarkerRow(cl: Checklist, marker: string, record: boolean): Promise<boolean> {
    const { driver, net } = this;
    if (!(await driver.rowContaining(this.#section, marker))) {
      if (record) cl.blocked(`Delete "${marker}" row`, 'row not found');
      return false;
    }
    const mark = net.mark();
    const ok = await cl.check(`Row actions include "${this.deleteAction.caption}"; prompt "${this.deleteAction.expect.promptText}" appears`, async () => {
      const row = await this.resolveRow(marker); // fresh — grids recycle row DOM
      await driver.openRowActions(row);
      await driver.rowActionItem(row, this.deleteAction.caption).click();
      await expect(driver.confirmAnchor()).toBeVisible({ timeout: 30_000 });
      const info = await driver.confirmInfo();
      expect(info.text).toBe(this.deleteAction.expect.promptText);
      return `buttons: ${info.buttons.join(' / ')}; focused: ${info.focusedButton ?? 'none'}`;
    });
    if (!ok) {
      // Never leave a stray prompt open — and never accept one we did not verify.
      if (await driver.confirmAnchor().isVisible().catch(() => false)) await driver.confirmDecline();
      await driver.closeMenus();
      return false;
    }
    // For a delete, the confirmation prompt is "the form": photograph it before the only destructive click.
    if (record) await this.screenshot(cl, this.deleteAction.storyId, 'form-open');
    // Final guard right before the only destructive click of the lifecycle: our marker row must still be
    // the one on screen (CSS-based check — the open prompt hides the grid from the accessibility tree).
    if (!(await this.rowStillPresent(marker))) {
      await driver.confirmDecline();
      throw new Error(`marker row "${marker}" disappeared before confirming the delete — declined`);
    }
    await driver.confirmAccept();
    // The CLR/record-operation call is issued asynchronously after the confirm — wait for it, then settle.
    await net.waitFor((c) => NetworkRecorder.isMutating(c.url), { since: mark, timeoutMs: 15_000 });
    await net.settle(mark, 15_000);
    const calls = net.between(mark);
    const summaries = calls.map(NetworkRecorder.summarize);
    cl.info('Delete: service calls (in order)', describeSummaries(summaries), { phase: 'Delete', calls: summaries });
    // Record operations are `recordOperationPerform`; CLR deletes may persist through another mutating action.
    const perform = calls.filter((c) => NetworkRecorder.isMutating(c.url)).pop();
    await cl.check('Delete: record operation executed → 200', async () => {
      if (!perform) throw new Error(`no mutating service call observed — calls: ${describeSummaries(summaries)}`);
      expect(perform.status).toBe(200);
      return `${perform.params['action']} recordOperationId=${perform.params['recordoperationid'] ?? '—'} recordId=${perform.params['recordid'] ?? '—'}`;
    });
    // The record-operation id is the identity of the delete: it must be the one the spec defines, on the
    // prompt call (when the UI asks the server for the prompt) and on the call that performs it.
    const expectedOp = this.deleteAction.expect.recordOperationId?.toLowerCase();
    const opIdOf = (c: RecordedCall | undefined): string | undefined => {
      const body = safeJson(c?.requestBody) as Record<string, unknown> | undefined;
      const fromBody = body && typeof body === 'object' ? (body['recordOperationId'] ?? body['RecordOperationID']) : undefined;
      const id = c?.params['recordoperationid'] ?? (typeof fromBody === 'string' ? fromBody : undefined);
      return id?.toLowerCase();
    };
    const promptCall = calls.find((c) => /recordoperationgetprompt/i.test(c.params['action'] ?? ''));
    if (!expectedOp) {
      cl.na('Delete: record operation id matches the spec', 'no recordOperationId in the config for this action');
    } else {
      await cl.check(`Delete: record operation id matches the spec (${expectedOp.slice(0, 8)}…)`, async () => {
        const seen = [promptCall, perform].filter(Boolean).map((c) => `${c!.params['action']}=${opIdOf(c) ?? '—'}`);
        const ids = [opIdOf(promptCall), opIdOf(perform)].filter((x): x is string => !!x);
        if (!ids.length) throw new Error(`no recordOperationId observed on the delete calls (${seen.join(', ') || 'none'})`);
        const wrong = ids.filter((id) => id !== expectedOp);
        if (wrong.length) throw new Error(`expected ${expectedOp} but saw ${seen.join(', ')}`);
        return seen.join(', ');
      });
    }
    cl.info('Delete: perform request', `${perform?.requestBody?.length ?? 0} bytes`, { phase: 'Delete', json: normalizeServiceJson(safeJson(perform?.requestBody)) });
    cl.info('Delete: perform response', `${perform?.body?.length ?? 0} bytes`, { phase: 'Delete', json: normalizeServiceJson(NetworkRecorder.json(perform)) });
    await cl.check(`Delete: "${marker}" row is gone`, async () => {
      await expect.poll(async () => (await driver.rowContaining(this.#section, marker)) === undefined, { timeout: 20_000 }).toBe(true);
    });
    if (record) this.#deleted = true;
    return true;
  }

  /** Best-effort: remove any row this run created that is still present (crash mid-lifecycle, or a wrongly accepted save). */
  async cleanup(cl: Checklist): Promise<void> {
    if (!this.#createdRowSeen || this.#deleted || !this.#section) return;
    try {
      if (await this.driver.dialogAnchor().isVisible().catch(() => false)) await this.driver.dialogCancel();
      await this.acceptDiscardPromptIfAny();
    } catch {
      /* fall through to the row sweep */
    }
    // Deletion sweep uses the real markers; the bare base36 token only when it cannot collide with a phone number.
    const sweep = [this.editMarker, this.marker, ...(/[a-z]/i.test(RUN_TOKEN.ts) ? [RUN_TOKEN.ts] : [])];
    for (const marker of sweep) {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const done = await this.deleteMarkerRow(cl, marker, false);
          if (!done) break;
          cl.record('Cleanup: leftover test row deleted after failure', 'WARN', `row matching "${marker}"`);
        } catch (err) {
          cl.record('Cleanup: could not delete leftover test row', 'WARN', `"${marker}": ${String((err as Error).message ?? err).slice(0, 200)}`);
          break;
        }
      }
    }
  }

  // ── prompts ─────────────────────────────────────────────────────────────

  /**
   * Safety rule (generic, label-agnostic): never let test data propagate to related records. Any CHECKED
   * "copy / update matching … household / spouse / members" option is added to the values as `false`.
   * Applied to EVERY save attempt — including the empty / invalid probes, whose saves may be wrongly
   * accepted by the product and would otherwise copy junk to household members.
   */
  withPropagationUnchecked(cl: Checklist, values: Record<string, FillValue>, controls: ControlInfo[], phase: string): Record<string, FillValue> {
    const propagation = controls.filter(
      (c) => c.type === 'checkbox' && c.value === 'true' && /(copy|update matching|household|spouse|members)/i.test(c.label) && !(c.label in values),
    );
    if (!propagation.length) return values;
    const out = { ...values };
    for (const c of propagation) out[c.label] = false;
    cl.info(`${phase}: propagation options unchecked`, propagation.map((c) => `"${c.label}"`).join(', '), { labels: propagation.map((c) => c.label) });
    return out;
  }

  /** Form bodies render asynchronously after the dialog frame appears. */
  async waitForFormControls(): Promise<void> {
    await expect
      .poll(async () => (await this.driver.dialogControls()).length, { timeout: 20_000, message: 'form controls render' })
      .toBeGreaterThan(0);
  }

  /**
   * Row count once the data list has finished loading and stayed unchanged for a moment (classic grids
   * render late). An EMPTY list is a valid baseline — the lifecycle then proves the first row's creation.
   */
  /** The section's own list load: WebShellDataListService (data list) or WebShellListBuilderService (list builder). */
  sectionLoad(): ((c: RecordedCall) => boolean) | undefined {
    const s = this.feature.section;
    if (s.kind === 'list-builder') return s.queryViewId ? NetworkRecorder.isListBuilderLoad(s.queryViewId) : (c) => /WebShellListBuilderService/i.test(c.url);
    return s.dataListId ? NetworkRecorder.isDataListLoad(s.dataListId) : undefined;
  }

  async stableRowCount(): Promise<number> {
    const rows = this.driver.dataRows(this.#section);
    const load = this.sectionLoad();
    // Wait for the section's list load to complete (when known) so an unrendered grid is not read as 0.
    if (load) await this.net.waitFor((c) => load(c) && c.status !== undefined, { since: 0, timeoutMs: 30_000 });
    await this.driver.page.waitForTimeout(750);
    let last = -1;
    let stable = 0;
    for (let i = 0; i < 20; i++) {
      const n = await rows.count();
      stable = n === last ? stable + 1 : 0;
      if (stable >= 2) return n;
      last = n;
      await this.driver.page.waitForTimeout(750);
    }
    return Math.max(last, 0);
  }

  /** Cancelling a dirty form may ask to discard changes — accept only a recognisable discard prompt (it is not a data write). */
  async acceptDiscardPromptIfAny(): Promise<void> {
    const box = this.driver.confirmAnchor();
    if (!(await box.isVisible().catch(() => false))) return;
    const info = await this.driver.confirmInfo();
    if (/discard|unsaved|lose (your |these )?changes|close without saving|not been saved/i.test(info.text)) {
      await this.driver.confirmAccept();
    } else {
      await this.driver.confirmDecline();
      throw new Error(`unexpected prompt while cancelling: "${info.text}" [${info.buttons.join(' / ')}] — declined`);
    }
  }

  /**
   * After Save a form may prompt. Only informational boxes (single OK/Close) or the known address
   * validation notice are accepted; anything else with side effects is DECLINED and reported.
   */
  async acceptPostSavePromptIfAny(cl: Checklist, phase: string): Promise<void> {
    const box = this.driver.confirmAnchor();
    try {
      await box.waitFor({ state: 'visible', timeout: 3_000 });
    } catch {
      return;
    }
    const info = await this.driver.confirmInfo();
    const informational = info.buttons.length === 1 && /^(OK|Close)$/i.test(info.buttons[0]);
    const knownSafe = /address (could not|cannot) be (validated|verified|standardi[sz]ed)|validation (is )?(not|un)available|geocod/i.test(info.text);
    if (informational || knownSafe) {
      cl.info(`${phase}: post-save prompt`, `"${info.text}" [${info.buttons.join(' / ')}] — accepted`, { text: info.text, buttons: info.buttons });
      await this.driver.confirmAccept();
      return;
    }
    cl.record(`${phase}: post-save prompt`, 'FAIL', `unrecognised prompt declined: "${info.text}" [${info.buttons.join(' / ')}]`, { text: info.text, buttons: info.buttons });
    await this.driver.confirmDecline();
  }
}

// ── helpers ──────────────────────────────────────────────────────────────────

function subst(values: Record<string, FillValue>): Record<string, FillValue> {
  const out: Record<string, FillValue> = {};
  for (const [k, v] of Object.entries(values)) out[k] = typeof v === 'string' ? substitute(v) : typeof v === 'object' ? { option: substitute(v.option) } : v;
  return out;
}

function safeJson(text: string | undefined): unknown {
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function describeSummaries(s: CallSummary[]): string {
  return s
    .map((c) => `${c.service === 'remote-module' ? 'module' : c.service}:${c.action || c.method}${c.status !== undefined ? `(${c.status < 0 ? 'BLK' : c.status})` : ''}`)
    .join(' → ');
}

function isSubsequence(sub: string[], seq: string[]): boolean {
  let i = 0;
  for (const s of seq) if (i < sub.length && normLabel(sub[i]).toLowerCase() === normLabel(s).toLowerCase()) i++;
  return i === sub.length;
}

export type { RecordedCall };
