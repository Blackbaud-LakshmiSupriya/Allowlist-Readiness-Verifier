import type { Locator, TestInfo } from '@playwright/test';

import { Checklist } from '../src/checklist';
import { selectedFeatures, storySelected } from '../src/config/registry';
import { isGridSection, type FeatureConfig, type SectionConfig } from '../src/config/types';
import { labelMatches, type FieldPair, type GridSnapshot, type UiDriver } from '../src/drivers/driver';
import { customJsSectionEvidence, networkEvidence } from '../src/evidence/checks';
import { ConsoleRecorder } from '../src/evidence/console';
import { NetworkRecorder, type RecordedCall } from '../src/evidence/network';
import {
  SECTION_EVIDENCE as EV,
  matchRows,
  normCell,
  parseListResponse,
  parseOutputDefinition,
  type ListResponse,
} from '../src/evidence/section-data';
import { environmentOr, openSubTab, recordEnvironment, saveEvidenceScreenshot } from '../src/evidence/environment';
import { expect, test } from '../src/fixtures';

/**
 * SECTION PARITY — Classic vs SKY UX for one section. Read-only (the write blocker is installed), run
 * in each UI for every feature whose section carries a storyId, for the four section types SKY UX
 * renders: data list, list builder, data form, UI widget.
 *
 * Per UI, the rendered section is checked against the SERVER RESPONSE it loaded (the source of truth):
 *   C1  caption renders; not the SKY UX "Under construction" placeholder
 *   C2  section data load call → 200; no load-error banner
 *   C5  empty list shows an empty-state message
 *   L1  columns render; match the data list output definition (when observed)
 *   L2  hidden output fields stay hidden
 *   L3  rendered row count = server rows (or page 1 of a paged grid); caption count = server total
 *   L5  every sampled rendered row is found in the server response (formats normalised)
 *   L8  repeater view (no grid): each sampled server row is shown
 *   F1  form sections: label/value pairs render; expected labels present
 * and structured evidence is recorded (columns, sampled values, groups, row actions, toolbar actions,
 * filter form fields, form pairs) that the reporter compares across Classic and SKY UX.
 *
 * SKY UX must run with the feature filter bypassed (featureFilter.bypass or a crmbf user) so sections
 * that are not yet released are rendered.
 */
for (const feature of selectedFeatures()) {
  const section = feature.section;
  if (!storySelected(section.storyId)) continue;

  test.describe(`${feature.key} › [${section.storyId}] Section parity - ${section.caption}`, () => {
    test(`section parity — ${section.kind}`, async ({ driver, net, con, ui }, testInfo) => {
      // Read-only: the `net` fixture has already installed the write blocker.
      const cl = new Checklist(testInfo, {
        feature: feature.key,
        featureTitle: feature.title,
        storyId: section.storyId!,
        storyName: `Section - ${section.caption}`,
        componentType: 'Section',
        componentId: section.id,
        ui,
        record: feature.records.positive.label,
      });
      try {
        await new SectionParityRun(driver, net, con, feature, cl, testInfo).execute();
      } catch (err) {
        cl.fail('Unexpected error outside checklist steps', await environmentOr(driver, err));
      } finally {
        await testInfo.attach('network-calls.txt', { body: net.summary(), contentType: 'text/plain' });
        await cl.finish();
      }
    });
  });
}

// ─────────────────────────────────────────────────────────────────────────────

class SectionParityRun {
  #root!: Locator;

  constructor(
    private readonly driver: UiDriver,
    private readonly net: NetworkRecorder,
    private readonly con: ConsoleRecorder,
    private readonly feature: FeatureConfig,
    private readonly cl: Checklist,
    private readonly testInfo: TestInfo,
  ) {}

  get section(): SectionConfig {
    return this.feature.section;
  }

  get isNewUi(): boolean {
    return this.driver.kind === 'new-ui';
  }

  async execute(): Promise<void> {
    const { driver, cl, feature, section } = this;
    // Recorded so the verifier can tell "hidden by a spec rule for this record" from "not found".
    cl.info('Visibility rule (spec)', section.visible ?? 'none');

    const loaded = await cl.check(`Page "${feature.page.name}" loads for record`, async () => {
      await driver.openRecordPageShell(feature, feature.records.positive, feature.parentTab?.id ?? feature.tab.id);
      return `title="${await driver.pageTitle()}"`;
    });
    if (!loaded) {
      cl.blocked('Everything after page load');
      return;
    }
    await recordEnvironment(cl, driver);
    const conMark = this.con.mark();
    const hosted = await cl.check('Tab hosting the section can be activated', async () => {
      if (feature.parentTab) {
        // The section sits on a sub-tab: open the parent tab, then the nested one (a missing nested strip is a
        // spec-revision question, phrased so the verifier recognises it when both UIs say so).
        if (!(await driver.isTabSelected(feature.parentTab))) await driver.activateTab(feature.parentTab);
        const opened = await openSubTab(driver, String(feature.parentTab.caption ?? feature.parentTab.id), String(feature.tab.caption));
        return opened
          ? `sub-tab "${String(feature.tab.caption)}" of "${String(feature.parentTab.caption ?? feature.parentTab.id)}"`
          : `"${String(feature.parentTab.caption ?? feature.parentTab.id)}" renders no sub-tab strip (a single sub-tab is visible for this database, shown inline) — the section check decides`;
      }
      if (!(await driver.isTabSelected(feature.tab))) await driver.activateTab(feature.tab);
      expect(await driver.isTabSelected(feature.tab)).toBe(true);
    });
    if (!hosted) {
      cl.blocked('Section content checks', 'the hosting tab could not be opened');
      return;
    }

    // ── C1 caption / placeholder ──────────────────────────────────────────
    this.#root = driver.sectionRoot(section);
    let heading = '';
    const visible = await cl.check(`C1 Section "${section.caption}" renders with its caption`, async () => {
      // A section hidden by its Visible= rule is not in the DOM at all: say so quickly instead of waiting out the
      // expand + render timeouts (which would push the test past its own timeout and lose the results). A collapsed
      // tile has no visible region yet but its heading is there, so the heading counts as "on the page".
      await this.#root
        .or(driver.sectionHeading(section))
        .first()
        .waitFor({ state: 'attached', timeout: 15_000 })
        .catch(() => {
          throw new Error(`section "${section.caption}" is not on the page for this record (hidden by its Visible= rule, or the caption differs)`);
        });
      // Many sections start collapsed (and both UIs remember that per user): open it before judging it.
      if (section.kind !== 'data-form') await driver.ensureSectionExpanded(section);
      await expect(this.#root).toBeVisible({ timeout: 45_000 });
      heading = await driver.sectionHeadingText(section);
      return `heading="${heading}"`;
    });
    if (!visible) {
      cl.blocked('Section content checks', 'the section did not render');
      return;
    }
    cl.info(EV.caption, heading, { caption: heading.replace(/\s*\(\d[\d,]*\)\s*$/, '') });
    const placeholderFree = await cl.check('C1 Section content is rendered (not the "Under construction" placeholder)', async () => {
      if (/under construction/i.test(await this.#root.innerText())) {
        throw new Error('the section shows the 🚧 Under construction 🚧 placeholder — SKY UX has no renderer for this section type');
      }
    });
    if (!placeholderFree) {
      cl.blocked('Section content checks', 'placeholder rendered instead of the section');
      return;
    }

    // ── C2 data load ──────────────────────────────────────────────────────
    const load = await this.#loadCall();
    await cl.check('C2 No section load error is shown', async () => {
      const banner = this.#root.locator('app-section-load-error, .sky-alert-danger, .bbui-pages-section-error').filter({ visible: true });
      if (await banner.count()) throw new Error(`load error: ${(await banner.first().innerText()).trim().slice(0, 200)}`);
    });

    if (isGridSection(section.kind)) await this.#gridChecks(load);
    else await this.#formChecks();

    // ── C3 toolbar actions (evidence; compared across UIs) ────────────────
    await cl.check(
      `${EV.toolbar} collected`,
      async () => {
        const captions = await driver.toolbarActionCaptions(this.#root);
        cl.info(EV.toolbar, captions.join(', ') || 'none', { captions });
        return `${captions.length} action(s)`;
      },
      { soft: true },
    );

    await driver.dismissConsentOverlay();
    // Photograph the host that includes the heading — SKY regions keep it outside (gap/4017398); the
    // region itself is the fallback when no host wraps it. Classic's host is the section box as before.
    const shotHost = driver.sectionShotTarget(this.section);
    const shotRoot = (await shotHost.count().catch(() => 0)) ? shotHost.first() : this.#root;
    const sectionPng = await shotRoot.screenshot().catch(() => undefined);
    await this.testInfo.attach(`section-${driver.kind}.png`, { body: sectionPng ?? Buffer.alloc(0), contentType: 'image/png' }).catch(() => undefined);
    const sectionShot = saveEvidenceScreenshot(this.section.storyId, driver.kind, 'section', sectionPng);
    if (sectionShot) cl.info('Screenshot: section', sectionShot, { what: 'section', file: sectionShot });

    await cl.check(
      'No new console errors while rendering the section',
      async () => {
        const fresh = this.con.since(conMark).filter((e) => !ConsoleRecorder.isNoise(e));
        if (fresh.length) throw new Error(`${fresh.length} new: ${fresh.map((e) => e.text.slice(0, 120)).join(' ‖ ')}`);
        return 'none';
      },
      { soft: true },
    );
  }

  /** C2: the call that loaded the section's data, asserted (new UI) and recorded for cross-UI comparison. */
  async #loadCall(): Promise<RecordedCall | undefined> {
    const s = this.section;
    const predicate =
      s.kind === 'data-list' && s.dataListId
        ? NetworkRecorder.isDataListLoad(s.dataListId)
        : s.kind === 'list-builder'
          ? NetworkRecorder.isListBuilderLoad(s.queryViewId)
          : s.kind === 'data-form' && s.viewFormId
            ? NetworkRecorder.isFormSession(s.viewFormId)
            : s.kind === 'ui-widget'
              ? NetworkRecorder.isUiWidgetData()
              : undefined;
    const name = 'C2 Section data load call → 200';
    if (!predicate) {
      this.cl.na(name, `no ${s.kind === 'data-list' ? 'dataListId' : 'viewFormId'} in the config`);
      return undefined;
    }
    await networkEvidence(this.cl, this.net, name, predicate, 0, {
      required: this.isNewUi,
      naReason: 'classic loaded this section through a different service call',
      timeoutMs: 20_000,
    });
    const calls = this.net.calls.filter(predicate);
    this.cl.info(`${EV.loadPhase}: service calls`, `${calls.length} call(s)`, { phase: EV.loadPhase, calls: calls.map(NetworkRecorder.summarize) });
    // The latest successful load is what the grid shows (a refresh may follow the first load).
    return calls.filter((c) => c.status === 200).at(-1);
  }

  // ── grid sections: data list, list builder ───────────────────────────────

  async #gridChecks(load: RecordedCall | undefined): Promise<void> {
    const { driver, cl, section } = this;
    const resp = load ? parseListResponse(NetworkRecorder.json(load)) : undefined;
    const serverRows = resp?.rows.length;

    let snap: GridSnapshot = { columns: [], rows: [], groups: [] };
    await expect
      .poll(
        async () => {
          snap = await driver.gridSnapshot(this.#root);
          return snap.columns.length > 0 && (snap.rows.length > 0 || serverRows === 0);
        },
        { timeout: 20_000, message: 'grid renders' },
      )
      .toBe(true)
      .catch(() => undefined);

    if (!snap.columns.length) {
      await this.#repeaterChecks(resp);
      return;
    }

    // ── L1 / L2 columns ───────────────────────────────────────────────────
    cl.info(EV.columns, snap.columns.join(' | '), { columns: snap.columns });
    if (section.expectedFields?.length) {
      await cl.check(`L1 Expected columns render: ${section.expectedFields.join(', ')}`, async () => {
        const missing = section.expectedFields!.filter((w) => !snap.columns.some((c) => labelMatches(c, w)));
        if (missing.length) throw new Error(`missing: ${missing.join(', ')} — rendered: ${snap.columns.join(', ')}`);
        return `${snap.columns.length} columns rendered`;
      });
    }
    if (section.kind === 'data-list' && section.dataListId) {
      const fields = parseOutputDefinition(NetworkRecorder.json(this.net.calls.find(NetworkRecorder.isDataListMetadata(section.dataListId))));
      if (!fields) {
        const why = 'output definition not observed (served from the browser cache) — columns are compared across UIs instead';
        cl.na('L1 Columns match the data list output definition', why);
        cl.na('L2 Hidden output fields stay hidden', why);
      } else {
        const shown = fields.filter((f) => !f.hidden).map((f) => f.caption);
        const hidden = fields.filter((f) => f.hidden).map((f) => f.caption);
        const isIn = (list: string[], c: string): boolean => list.some((x) => eqi(x, c));
        await cl.check('L2 Hidden output fields stay hidden', async () => {
          const leaked = snap.columns.filter((c) => isIn(hidden, c) && !isIn(shown, c));
          if (leaked.length) throw new Error(`hidden output field(s) rendered as columns: ${leaked.join(', ')}`);
          return `${hidden.length} hidden field(s), none rendered`;
        });
        // Soft: a user's saved column settings can legitimately hide definition columns.
        await cl.check(
          'L1 Columns match the data list output definition',
          async () => {
            const missing = shown.filter((f) => !isIn(snap.columns, f));
            const extra = snap.columns.filter((c) => !isIn(shown, c) && !isIn(hidden, c));
            if (missing.length || extra.length) {
              throw new Error(`not rendered: ${missing.join(', ') || '—'} · not in the definition: ${extra.join(', ') || '—'}`);
            }
            return `${shown.length} visible output field(s) all rendered`;
          },
          { soft: true },
        );
      }
    }

    // ── L3 row counts ─────────────────────────────────────────────────────
    const pager = await driver.hasPager(this.#root);
    if (!resp) {
      cl.na('L3 Rendered rows match the server response', 'section load response not captured or not parseable');
    } else {
      await cl.check('L3 Rendered rows match the server response', async () => {
        const rendered = snap.rows.length;
        if (rendered === serverRows) return `${rendered} row(s) (server ${serverRows})`;
        if (rendered < serverRows! && pager) return `page 1 shows ${rendered} of ${serverRows} row(s) (paged)`;
        throw new Error(`rendered ${rendered} row(s), server returned ${serverRows}${pager ? '' : '; no pager is shown'}`);
      });
    }
    cl.info(
      EV.rowCounts,
      `server ${serverRows ?? '?'}${resp?.rowCount !== undefined ? ` (total ${resp.rowCount})` : ''} · rendered ${snap.rows.length}${pager ? ' · paged' : ''}`,
      { server: serverRows, total: resp?.rowCount, rendered: snap.rows.length, pager },
    );
    const advertised = await driver.sectionAdvertisedCount(section);
    const total = resp?.rowCount ?? serverRows;
    if (advertised === undefined) cl.na('L3 Count in the caption matches the server total', 'the caption shows no count');
    else if (total === undefined) cl.na('L3 Count in the caption matches the server total', `caption shows ${advertised}; server total unknown`);
    else {
      await cl.check('L3 Count in the caption matches the server total', async () => {
        if (advertised !== total) throw new Error(`caption shows ${advertised}, server total is ${total}`);
        return String(advertised);
      });
    }

    // ── C5 / L5 values ────────────────────────────────────────────────────
    if (snap.rows.length === 0) {
      await cl.check(
        'C5 Empty list shows an empty-state message',
        async () => {
          const text = await this.#root.innerText();
          if (!/no (records|results|items|rows|data)|nothing to (display|show)|none found|is empty/i.test(text)) throw new Error('no empty-state text found');
          return 'shown';
        },
        { soft: true },
      );
      cl.blocked('L5 Cell values match the server response', 'the list is empty for this record — use a record with rows to verify values');
    } else {
      const sample = snap.rows.slice(0, section.sampleRows ?? 10);
      cl.info(EV.values, `${sample.length} row(s) sampled`, { columns: snap.columns, rows: sample.map((r) => r.map(normCell)) });
      if (!resp) cl.na('L5 Cell values match the server response', 'section load response not captured or not parseable');
      else {
        await cl.check('L5 Cell values match the server response', async () => {
          const m = matchRows(sample, resp);
          if (m.unmatched.length) {
            throw new Error(`${m.unmatched.length}/${sample.length} rendered row(s) not found in the server response — first: [${m.unmatched[0].join(' | ')}]`);
          }
          return `${m.matched}/${sample.length} row(s) verified${m.emptyCells ? ` · ${m.emptyCells} icon/check-box cell(s) without text not verifiable` : ''}`;
        });
      }
    }
    if (snap.groups.length) cl.info(EV.groups, snap.groups.join(' | '), { groups: snap.groups });

    // ── L13 row actions ───────────────────────────────────────────────────
    if (snap.rows.length) {
      const row = driver.dataRows(this.#root).first();
      if (!(await row.count())) cl.info(EV.rowActions, 'rows offer no action menu', { captions: [] });
      else {
        await cl.check(
          `${EV.rowActions} collected`,
          async () => {
            const captions = await driver.rowActionCaptions(row);
            cl.info(EV.rowActions, captions.join(', ') || 'none', { captions });
            return `${captions.length} action(s)`;
          },
          { soft: true },
        );
      }
    }

    // ── C5 forced empty state (read-only: a no-match quick-search, then cleared) ─
    // Runs before the filter form opens, so the toolbar search box is the only visible text input.
    if (snap.rows.length) {
      const box = driver.sectionSearchBox(this.#root);
      if (!(await box.count().catch(() => 0))) {
        cl.na('C5 Empty list shows an empty-state message', 'the section has no quick-search box to force an empty list');
      } else {
        await cl.check(
          'C5 Empty list shows an empty-state message (forced by a no-match search)',
          async () => {
            await box.fill('zzqx-no-match-9471');
            await box.press('Enter');
            await this.driver.page.waitForTimeout(2_500);
            const text = await this.#root.innerText();
            if (!/no (records|results|items|rows|data)|nothing to (display|show)|none found|is empty|not find|did not match/i.test(text)) {
              throw new Error('no empty-state text found after a no-match search');
            }
            return 'shown';
          },
          { soft: true },
        );
        // Restore the list for anything that still reads it.
        await box.fill('').catch(() => undefined);
        await box.press('Enter').catch(() => undefined);
        await this.driver.page.waitForTimeout(1_000);
      }
    }

    // ── L11 filter form ───────────────────────────────────────────────────
    const hasFilter = await driver.openFilterForm(this.#root).catch(() => false);
    const labels = hasFilter ? await driver.filterFieldLabels(this.#root) : [];
    cl.info(EV.filters, labels.join(', ') || 'no filter form', { labels });
    if (!hasFilter) cl.na('L11 Filter form fields are present', 'the section has no filter form');
    else {
      await cl.check(
        'L11 Filter form fields are present',
        async () => {
          if (!labels.length) throw new Error('the filter form opened but shows no labelled fields');
          return labels.join(', ');
        },
        { soft: true },
      );
    }
    if (section.expectedFilterFields?.length) {
      await cl.check(`L11 Filter form fields: ${section.expectedFilterFields.join(', ')}`, async () => {
        const missing = section.expectedFilterFields!.filter((w) => !labels.some((l) => labelMatches(l, w)));
        if (missing.length) throw new Error(`missing: ${missing.join(', ')} — rendered: ${labels.join(', ') || 'none'}`);
        return `${labels.length} field(s)`;
      });
    }

    // ── L12 filter functionality (read-only: a no-match value must empty the grid; clearing restores it) ─
    if (hasFilter && snap.rows.length) {
      const field = driver.filterTextField(this.#root);
      if (!(await field.count().catch(() => 0))) {
        cl.na('L12 Filter form filters the rows', 'the filter form has no text field to drive generically');
      } else {
        const before = snap.rows.length;
        await cl.check(
          'L12 Filter form filters the rows (no-match value → empty; cleared → restored)',
          async () => {
            await field.fill('zzqx-no-match-9471');
            await driver.applyFilter(this.#root);
            await this.driver.page.waitForTimeout(2_500);
            const filtered = (await driver.gridSnapshot(this.#root).catch(() => ({ rows: [] as string[][] }))).rows.length;
            // Always restore the list, even when the assertion below is about to fail.
            await driver.clearFilters(this.#root).catch(() => undefined);
            await this.driver.page.waitForTimeout(2_000);
            const restored = (await driver.gridSnapshot(this.#root).catch(() => ({ rows: [] as string[][] }))).rows.length;
            if (filtered > 0) throw new Error(`a no-match filter value still shows ${filtered} of ${before} row(s)`);
            if (restored < before) throw new Error(`clearing the filter restored ${restored} of ${before} row(s)`);
            return `filtered ${before} → 0 row(s); ${restored} row(s) after clearing`;
          },
          { soft: true },
        );
      }
    }
  }

  /** L8: a repeater-view data list renders no grid — each sampled server row must still appear in the section text. */
  async #repeaterChecks(resp: ListResponse | undefined): Promise<void> {
    const { cl } = this;
    cl.info(EV.columns, 'no grid rendered (repeater view or empty section)', { columns: [] });
    if (!resp) {
      cl.record('L1 Columns render', 'FAIL', 'no grid and no parseable server response — nothing rendered to verify');
      return;
    }
    if (!resp.rows.length) {
      cl.blocked('L8 Repeater view shows each server row', 'the list is empty for this record');
      return;
    }
    await cl.check('L8 Repeater view shows each server row', async () => {
      const text = normCell(await this.#root.innerText());
      const sample = resp.rows.slice(0, this.section.sampleRows ?? 10);
      // A row is shown when one of its longer values (not a bare number / flag) appears in the section text.
      const missing = sample.filter((r) => !r.map(normCell).some((v) => v.length >= 3 && !/^(true|false|-?\d+(\.\d+)?)$/.test(v) && text.includes(v)));
      if (missing.length) throw new Error(`${missing.length}/${sample.length} server row(s) not found in the section text — first: [${missing[0].slice(0, 6).join(' | ')}]`);
      return `${sample.length} row(s) found`;
    });
  }

  // ── form sections: view data form, UI widget ─────────────────────────────

  async #formChecks(): Promise<void> {
    const { driver, cl, section } = this;
    let pairs: FieldPair[] = [];
    await expect
      .poll(async () => (pairs = await driver.viewFormPairs(section)).length, { timeout: 20_000, message: 'form fields render' })
      .toBeGreaterThan(0)
      .catch(() => undefined);

    // A UI widget may render a grid (data list source) or a chart instead of label/value pairs.
    const snap = section.kind === 'ui-widget' ? await driver.gridSnapshot(this.#root) : undefined;
    if (snap?.columns.length) {
      cl.info(EV.columns, snap.columns.join(' | '), { columns: snap.columns });
      cl.info(EV.values, `${snap.rows.length} row(s)`, { columns: snap.columns, rows: snap.rows.slice(0, section.sampleRows ?? 10).map((r) => r.map(normCell)) });
    }
    await cl.check(
      'F1 Form fields render',
      async () => {
        if (!pairs.length && !snap?.columns.length) {
          throw new Error(
            section.kind === 'ui-widget'
              ? 'no label/value pairs or grid found — the widget may be a chart; compare the section screenshots'
              : 'no label/value pairs found',
          );
        }
        return `${pairs.length} field(s)${snap?.columns.length ? ` · grid with ${snap.rows.length} row(s)` : ''}`;
      },
      { soft: section.kind === 'ui-widget' },
    );
    cl.info(EV.formPairs, pairs.map((p) => `${p.label}: ${p.value || '—'}`).join(' · ') || 'none', {
      pairs: pairs.map((p) => ({ label: p.label, value: normCell(p.value) })),
    });
    if (section.expectedFields?.length) {
      await cl.check(`F1 Expected fields render: ${section.expectedFields.join(', ')}`, async () => {
        const missing = section.expectedFields!.filter((w) => !pairs.some((p) => labelMatches(p.label, w)));
        if (missing.length) throw new Error(`missing: ${missing.join(', ')} — rendered: ${pairs.map((p) => p.label).join(', ')}`);
        return `${pairs.length} field(s)`;
      });
    }
    // J2: when the view form declares custom UI (htmlforms), SKY UX must load it — the classic custom
    // rendering degrades to the raw metadata skeleton otherwise (caught 2026-11-17 on Social Summary).
    if (section.kind === 'data-form') customJsSectionEvidence(cl, this.net, section.viewFormId);
  }
}

function eqi(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}
