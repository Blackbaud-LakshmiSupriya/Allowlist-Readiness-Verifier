import { Checklist } from '../src/checklist';
import { selectedTabConfigs, storySelected } from '../src/config/registry';
import type { TabSectionSpec, TabTestConfig } from '../src/config/types';
import type { RenderedSection, UiDriver } from '../src/drivers/driver';
import { ConsoleRecorder } from '../src/evidence/console';
import type { NetworkRecorder } from '../src/evidence/network';
import { TAB_EVIDENCE as EV } from '../src/evidence/section-data';
import { environmentOr, recordEnvironment, saveEvidenceScreenshot } from '../src/evidence/environment';
import { expect, test } from '../src/fixtures';

/**
 * TAB PARITY — Classic vs SKY UX for one tab, read-only (write blocker installed), in each UI:
 *   T1  the tab is shown for the test record (its Visible= condition holds); with a negative record
 *       configured, it is absent for that record
 *   T4  clicking the tab selects it; a direct link (URL tab id) opens it
 *   T2  at least one section on the tab renders its content — sections showing the SKY UX
 *       "Under construction" placeholder do not count; sub-tabs are opened and counted too
 *   T8  no new console errors
 * and evidence for the cross-UI comparison: tab caption, position among the visible tabs, and the
 * sections rendered on the tab (set + order, placeholders).
 *
 * SKY UX must run with the feature filter bypassed (featureFilter.bypass or a crmbf user) so tabs and
 * sections that are not yet released are rendered.
 */
for (const cfg of selectedTabConfigs()) {
  if (!storySelected(cfg.tab.storyId)) continue;

  test.describe(`${cfg.key} › [${cfg.tab.storyId}] Tab parity - ${cfg.tab.caption}`, () => {
    test('tab parity', async ({ driver, net, con, ui }, testInfo) => {
      const cl = new Checklist(testInfo, {
        feature: cfg.key,
        featureTitle: cfg.title,
        storyId: cfg.tab.storyId,
        storyName: `Tab - ${cfg.tab.caption}`,
        componentType: 'Tab',
        componentId: cfg.tab.id,
        ui,
        record: cfg.records.positive.label,
        condition: cfg.tab.visible,
      });
      try {
        const run = new TabParityRun(driver, net, con, cfg, cl);
        try {
          await run.execute();
        } finally {
          await driver.dismissConsentOverlay().catch(() => undefined);
          const tabPng = await driver.page.screenshot({ fullPage: true }).catch(() => undefined);
          await testInfo.attach(`tab-${ui}.png`, { body: tabPng ?? Buffer.alloc(0), contentType: 'image/png' }).catch(() => undefined);
          if (!run.evidenceShotSaved) {
            const tabShot = saveEvidenceScreenshot(cfg.tab.storyId, ui, 'tab', tabPng);
            if (tabShot) cl.info('Screenshot: tab', tabShot, { what: 'tab', file: tabShot });
          }
        }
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

class TabParityRun {
  /** Set when the evidence screenshot was captured while the tab under test was open. */
  evidenceShotSaved = false;

  constructor(
    private readonly driver: UiDriver,
    private readonly net: NetworkRecorder,
    private readonly con: ConsoleRecorder,
    private readonly cfg: TabTestConfig,
    private readonly cl: Checklist,
  ) {}

  async execute(): Promise<void> {
    const { driver, cl, cfg } = this;
    const isSubTab = !!cfg.parentTab;

    // Land on the page's default tab (or on the parent tab of a sub-tab) — not on the tab under test.
    const loaded = await cl.check(`Page "${cfg.page.name}" loads for record`, async () => {
      await driver.openRecordPageShell(cfg, cfg.records.positive, cfg.parentTab?.id);
      return `title="${await driver.pageTitle()}"`;
    });
    if (!loaded) {
      cl.blocked('Everything after page load');
      return;
    }
    await recordEnvironment(cl, driver);
    const conMark = this.con.mark();

    if (!(await this.#openTab(isSubTab))) return;

    // ── T2 sections ───────────────────────────────────────────────────────
    let groups = cfg.subTabs?.length ? cfg.subTabs : [{ caption: '', sections: cfg.sections }];
    if (cfg.subTabs?.length) {
      // The spec checkout may be ahead of (or behind) the catalog the local CRM runs: when NONE of the declared
      // sub-tabs is rendered, clicking each one would only fail six times. Record it once, as a spec-revision
      // question for the verifier (both UIs agreeing means the environment, not the component), and judge what
      // the tab does render.
      const strip = (await driver.subTabCaptions().catch(() => [])).map((c) => c.toLowerCase());
      cl.info('Sub-tabs (rendered)', strip.join(' | ') || 'none', { captions: strip });
      const declared = cfg.subTabs.map((t) => t.caption);
      const anyRendered = declared.some((c) => strip.some((s) => s === c.toLowerCase() || s.startsWith(c.toLowerCase())));
      if (!anyRendered) {
        // No strip: the platform shows the single sub-tab visible for this database inline (the others are hidden
        // by their sections' rules). Which one is told by the sections on the page.
        const onScreen = (await this.#sectionsOnScreen()).map((s) => s.caption.toLowerCase());
        const inline = cfg.subTabs.filter((t) => t.sections.some((s) => s.caption && !s.caption.startsWith('=') && onScreen.some((o) => o === s.caption.toLowerCase() || o.startsWith(s.caption.toLowerCase()))));
        if (inline.length === 1) {
          cl.record(`Sub-tabs open: ${declared.join(', ')}`, 'INFO', `no sub-tab strip: "${inline[0].caption}" is the only sub-tab visible for this database and is shown inline; the others are hidden by their sections' rules`);
          groups = [{ caption: '', sections: inline[0].sections }];
        } else {
          cl.blocked(
            `Sub-tabs open: ${declared.join(', ')}`,
            `none of the sub-tabs the spec declares is rendered (strip: ${strip.join(', ') || 'none'}) and no sub-tab's sections are on the page — the sub-tabs are hidden for this database, or the local CRM runs another revision of the page spec than the checkout`,
          );
          groups = [{ caption: '', sections: cfg.subTabs.flatMap((t) => t.sections) }];
        }
      }
    }
    const rendered: RenderedSection[] = [];
    for (const g of groups) {
      if (g.caption) {
        const opened = await cl.check(`Sub-tab "${g.caption}" opens`, async () => driver.activateSubTab(g.caption));
        if (!opened) continue;
      }
      const found = await this.#sectionsOnScreen();
      rendered.push(...found.map((s) => ({ ...s, caption: g.caption ? `${g.caption} › ${s.caption}` : s.caption })));
    }
    cl.info(EV.sections, rendered.map((s) => `${s.caption}${s.placeholder ? ' (placeholder)' : ''}`).join(' | ') || 'none', { sections: rendered });

    await cl.check('T2 At least one section on the tab renders its content', async () => {
      const withContent = rendered.filter((s) => !s.placeholder);
      if (!withContent.length) {
        throw new Error(rendered.length ? `all ${rendered.length} section(s) show the "Under construction" placeholder` : 'no section rendered on the tab');
      }
      return `${withContent.length} of ${rendered.length} section(s) render content: ${withContent.map((s) => s.caption).join(', ')}`;
    });
    const placeholders = rendered.filter((s) => s.placeholder);
    if (placeholders.length) {
      cl.record('Sections showing the "Under construction" placeholder', 'WARN', placeholders.map((s) => s.caption).join(', '));
    }

    // The evidence snip is taken HERE — the tab under test open with its sections — before the
    // negative-record check navigates to another record (the finally fallback only fires if this did not).
    await driver.dismissConsentOverlay().catch(() => undefined);
    const tabPng = await driver.page.screenshot({ fullPage: true }).catch(() => undefined);
    const tabShot = saveEvidenceScreenshot(cfg.tab.storyId, driver.kind, 'tab', tabPng);
    if (tabShot) {
      cl.info('Screenshot: tab (at tab open)', tabShot, { what: 'tab', file: tabShot });
      this.evidenceShotSaved = true;
    }

    // Spec context: what the tab declares vs what rendered (a section's own Visible= may hide it for this record).
    const declared: (TabSectionSpec & { where: string })[] = groups.flatMap((g) => g.sections.map((s) => ({ ...s, where: g.caption })));
    const unsupported = declared.filter((s) => !s.supported);
    if (unsupported.length) cl.info('Spec sections of a type SKY UX does not render', unsupported.map((s) => `${s.caption} (${s.type})`).join(', '));
    const notRendered = declared.filter((s) => s.caption && !s.caption.startsWith('=') && !rendered.some((r) => r.caption.toLowerCase().endsWith(s.caption.toLowerCase())));
    if (notRendered.length) {
      cl.info(
        'Spec sections not rendered for this record',
        notRendered.map((s) => `${s.caption}${s.visible ? ` [Visible ${s.visible}]` : ''}`).join(', '),
      );
    }

    // ── T1 negative record ────────────────────────────────────────────────
    if (cfg.records.negative && !isSubTab) {
      const negative = cfg.records.negative;
      await cl.check(`T1 Tab is absent for "${negative.label}" (Visible= condition false)`, async () => {
        await driver.openRecordPageShell(cfg, negative);
        await expect.poll(async () => (await driver.visibleTabCaptions()).length, { timeout: 30_000, message: 'tab strip renders' }).toBeGreaterThan(0);
        const count = await driver.tab(cfg.tab).count();
        if (count) throw new Error('the tab is shown although its Visible= condition is false for this record');
        return `absent — tabs: ${(await driver.visibleTabCaptions()).join(', ')}`;
      });
    }

    await cl.check(
      'No new console errors while opening the tab',
      async () => {
        const fresh = this.con.since(conMark).filter((e) => !ConsoleRecorder.isNoise(e));
        if (fresh.length) throw new Error(`${fresh.length} new: ${fresh.map((e) => e.text.slice(0, 120)).join(' ‖ ')}`);
        return 'none';
      },
      { soft: true },
    );
  }

  /** T1 + T4: the tab is shown, opens on click and by direct link. Returns false when it cannot be opened. */
  async #openTab(isSubTab: boolean): Promise<boolean> {
    const { driver, cl, cfg } = this;
    if (isSubTab) {
      // No nested strip at all under the parent tab: the local CRM renders another revision of the page spec
      // than the checkout (the verifier makes that ENV when both UIs say so) — not a verdict on this sub-tab.
      const strip = await driver.subTabCaptions().catch(() => [] as string[]);
      cl.info('Sub-tabs (rendered)', strip.join(' | ') || 'none', { captions: strip });
      if (!strip.length) {
        // No nested strip: the platform shows the one sub-tab that is visible for this database inline. This
        // sub-tab is that one when its declared sections are on the page; otherwise it is hidden here.
        const onScreen = (await this.#sectionsOnScreen()).map((s) => s.caption.toLowerCase());
        const mine = cfg.sections.filter((s) => s.caption && !s.caption.startsWith('=')).map((s) => s.caption.toLowerCase());
        const found = mine.filter((c) => onScreen.some((o) => o === c || o.startsWith(c)));
        if (mine.length && found.length) {
          cl.info(EV.caption, cfg.tab.caption, { caption: cfg.tab.caption });
          cl.record(`T1/T4 Sub-tab "${cfg.tab.caption}" is shown and opens`, 'PASS', `the only visible sub-tab of "${String(cfg.parentTab!.caption ?? cfg.parentTab!.id)}": shown inline without a strip (${found.length} of its ${mine.length} section(s) on the page)`);
          return true;
        }
        cl.blocked(
          `T1/T4 Sub-tab "${cfg.tab.caption}" is shown and opens`,
          `the parent tab "${String(cfg.parentTab!.caption ?? cfg.parentTab!.id)}" renders no sub-tab strip and none of this sub-tab's sections is on the page — the sub-tab is hidden for this database (its sections' rules, e.g. a product flag), or the local CRM runs another revision of the page spec than the checkout`,
        );
        cl.blocked('Sections on the tab', 'the sub-tab could not be opened');
        return false;
      }
      const ok = await cl.check(`T1/T4 Sub-tab "${cfg.tab.caption}" is shown and opens`, async () => {
        await driver.activateSubTab(cfg.tab.caption);
        return `inside "${String(cfg.parentTab!.caption ?? cfg.parentTab!.id)}"`;
      });
      if (!ok) cl.blocked('Sections on the tab', 'the sub-tab could not be opened');
      else cl.info(EV.caption, cfg.tab.caption, { caption: cfg.tab.caption });
      return ok;
    }

    const shown = await cl.check('T1 Tab is shown for the record', async () => {
      await expect(driver.tab(cfg.tab), 'tab in the tab strip').toBeVisible({ timeout: 30_000 });
      return `"${(await driver.tab(cfg.tab).innerText()).trim()}"`;
    });
    const strip = await driver.visibleTabCaptions();
    const caption = shown ? (await driver.tab(cfg.tab).innerText()).trim() : '';
    cl.info(EV.strip, strip.join(' | '), { tabs: strip, index: strip.findIndex((t) => t === caption) });
    if (!shown) {
      cl.blocked('Opening the tab and its sections', 'the tab is not shown for this record');
      return false;
    }
    cl.info(EV.caption, caption, { caption });

    const clicked = await cl.check('T4 Clicking the tab selects it', async () => {
      if (!(await driver.isTabSelected(cfg.tab))) await driver.activateTab(cfg.tab);
      expect(await driver.isTabSelected(cfg.tab)).toBe(true);
    });
    if (clicked) {
      await cl.check('T4 URL reflects the selected tab', async () => {
        if (!driver.urlHasTab(cfg.tab)) throw new Error(`tab id not in the URL: ${driver.page.url()}`);
      }, { soft: true }); // the default (first) tab may keep a bare URL
    }
    return cl.check('T4 Direct link opens the tab', async () => {
      await driver.openRecordPageShell(cfg, cfg.records.positive, cfg.tab.id);
      await expect.poll(() => driver.isTabSelected(cfg.tab), { timeout: 20_000, message: 'tab is selected' }).toBe(true);
    });
  }

  /** Sections of the active tab once they have rendered and their loads have settled. */
  async #sectionsOnScreen(): Promise<RenderedSection[]> {
    await expect
      .poll(async () => (await this.driver.renderedSections()).length, { timeout: 30_000, message: 'sections render' })
      .toBeGreaterThan(0)
      .catch(() => undefined);
    await this.net.settle(0, 10_000); // every non-noise call issued so far has answered
    return this.driver.renderedSections();
  }
}
