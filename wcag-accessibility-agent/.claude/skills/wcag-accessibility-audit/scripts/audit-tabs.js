#!/usr/bin/env node
/**
 * One-command audit of a tab list (record side navigation, horizontal tabs, vertical tabs with
 * expandable groups). Writes evidence + report-draft.md with candidate findings.
 *
 * Usage:
 *   node audit-tabs.js --out <report dir> [--page-url <url>] [--open steps.json]
 *                      [--tablist "<accessible name>" | --tablist-selector "<css>"] [--story "<id>: <title>"]
 *                      [--no-narrator] [--port 9222]
 *
 * Checks: tablist name and orientation; every tab's name, aria-selected, tabindex (roving), aria-controls
 * target, aria-expanded on group tabs; the selected tab's panel (role=tabpanel, labelled); scoped axe and
 * accessibility-tree name flags; keyboard with a Narrator reading per step: arrow keys between tabs,
 * Home/End, Tab out of the list, activating a tab with Enter (selection moves, focus kept), expanding /
 * collapsing a group tab. Read-only: switching tabs only changes the view; the page is reloaded at the end.
 */
const C = require('./audit-common');
const { safePress } = require('./drive');

async function main() {
  const a = C.parseArgs(process.argv, {
    flags: {
      '--tablist': (a, v) => { a.tablist = v(); },
      '--tablist-selector': (a, v) => { a.tablistSelector = v(); },
    },
  });
  if (a.help || !a.out) { console.log(require('fs').readFileSync(__filename, 'utf8').split('*/')[0]); process.exit(a.help ? 0 : 1); }
  const ctx = await C.createContext(a, 'audit-tabs');
  const { page, R } = ctx;
  // Tablist wrappers are often box-less (like dialog wrappers), so Playwright never treats them as "visible".
  // Pick the one that contains visible tabs instead.
  const visibleTab = page.locator('[role=tab]').filter({ visible: true });
  const listLoc = () => (a.tablistSelector ? page.locator(a.tablistSelector).filter({ has: visibleTab }).first()
    : a.tablist ? page.getByRole('tablist', { name: a.tablist, exact: true }).filter({ has: visibleTab }).first()
      : page.getByRole('tablist').filter({ has: visibleTab }).first());
  const waitForList = () => visibleTab.first().waitFor({ state: 'visible', timeout: 60000 });

  await ctx.runOpenSteps();
  await waitForList();
  await ctx.sleep(1500);
  const mark = () => listLoc().evaluate((el) => {
    document.querySelectorAll('[data-a11y-scope]').forEach((e) => e.removeAttribute('data-a11y-scope'));
    el.setAttribute('data-a11y-scope', '1');
  });
  await mark();
  const SCOPE = '[data-a11y-scope="1"]';
  await ctx.step({ action: 'screenshot', file: '01-page.png' });
  await mark(); await ctx.step({ action: 'aria', file: '02-aria.yml', selector: SCOPE });
  await mark(); await ctx.step({ action: 'axe', file: '03-axe.json', selector: SCOPE });
  await mark(); await ctx.step({ action: 'axTree', file: '04-axtree.json', withinSelector: SCOPE });

  const readStructure = () => listLoc().evaluate((list) => {
    const txt = (e) => (e ? (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ') : '');
    const lbl = list.getAttribute('aria-labelledby');
    const tabs = [...list.querySelectorAll('[role=tab]')].filter((t) => t.getClientRects().length).map((t) => {
      const ctl = t.getAttribute('aria-controls');
      const panel = ctl && document.getElementById(ctl);
      const r = t.getBoundingClientRect();
      return {
        name: txt(t).slice(0, 50), id: t.id || null, selected: t.getAttribute('aria-selected'), tabindex: t.getAttribute('tabindex'),
        controls: ctl, panelExists: !!panel, panelRole: panel && panel.getAttribute('role'), panelLabelledBy: panel && panel.getAttribute('aria-labelledby'),
        panelLabelledByTab: !!(panel && t.id && (panel.getAttribute('aria-labelledby') || '').split(' ').includes(t.id)),
        expanded: t.getAttribute('aria-expanded'), disabled: t.getAttribute('aria-disabled'), x: Math.round(r.x), y: Math.round(r.y),
      };
    });
    const xs = new Set(tabs.map((t) => t.x)); const ys = new Set(tabs.map((t) => t.y));
    return {
      name: list.getAttribute('aria-label') || (lbl ? lbl.split(' ').map((id) => txt(document.getElementById(id))).join(' ') : ''),
      orientation: list.getAttribute('aria-orientation'), visualOrientation: tabs.length < 2 ? 'unknown' : (ys.size > xs.size ? 'vertical' : 'horizontal'),
      tabs, selected: tabs.filter((t) => t.selected === 'true').map((t) => t.name), tabindex0: tabs.filter((t) => t.tabindex === '0').length,
    };
  });
  const S = await readStructure();
  ctx.writeJson('05-structure.json', S);
  ctx.log(`tablist "${S.name}": ${S.tabs.length} visible tabs, selected: ${S.selected.join(', ') || '(none)'}, orientation ${S.orientation || '(not set)'} / looks ${S.visualOrientation}`);

  const axe = C.axeFindings(ctx, '03-axe.json');
  C.treeFindings(ctx, '04-axtree.json', 'Tab list');
  if (!S.name) ctx.finding('Minor', '1.3.1', 'Tab list', 'The tablist has no accessible name (Narrator just says "tab list")', 'Name it, e.g. aria-label="Record sections"', '05-structure.json');
  if (S.selected.length !== 1) ctx.finding('Serious', '4.1.2', 'Tab list', `${S.selected.length} tabs are marked aria-selected="true" (expected exactly 1): ${S.selected.join(', ') || 'none'}`, 'Mark only the active tab as selected', '05-structure.json');
  if (S.visualOrientation === 'vertical' && S.orientation !== 'vertical') ctx.finding('Minor', '1.3.1', 'Tab list', 'Tabs are laid out vertically but aria-orientation="vertical" is not set, so screen readers describe Left/Right arrows', 'Set aria-orientation="vertical"', '05-structure.json');
  const missingPanel = S.tabs.filter((t) => t.controls && !t.panelExists);
  const selTab = S.tabs.find((t) => t.selected === 'true');
  if (selTab && selTab.controls && !selTab.panelExists) ctx.finding('Moderate', '4.1.2', `Tab "${selTab.name}"`, `aria-controls="${selTab.controls}" points to an element that doesn't exist`, 'Point aria-controls at the tab panel', '05-structure.json');
  else if (missingPanel.length) R.notes.push(`${missingPanel.length} unselected tab(s) point aria-controls at panels not in the page (often rendered only when selected): ${missingPanel.slice(0, 5).map((t) => t.name).join(', ')}.`);
  if (selTab && selTab.panelExists && selTab.panelRole !== 'tabpanel') ctx.finding('Moderate', '1.3.1', `Panel of "${selTab.name}"`, `The selected tab's panel has role "${selTab.panelRole || 'none'}" instead of tabpanel`, 'Give the panel role="tabpanel"', '05-structure.json');
  if (selTab && selTab.panelExists && !selTab.panelLabelledByTab) ctx.finding('Minor', '1.3.1', `Panel of "${selTab.name}"`, 'The tab panel is not labelled by its tab (aria-labelledby)', 'Set aria-labelledby on the panel to the tab id', '05-structure.json');

  // ---- keyboard ----
  const vertical = (S.orientation || S.visualOrientation) === 'vertical';
  const next = vertical ? 'ArrowDown' : 'ArrowRight';
  const prev = vertical ? 'ArrowUp' : 'ArrowLeft';
  const focusSelected = () => listLoc().evaluate((list) => {
    const t = [...list.querySelectorAll('[role=tab]')].find((x) => x.getAttribute('aria-selected') === 'true' && x.getClientRects().length) || list.querySelector('[role=tab]');
    t.focus();
    return document.activeElement === t;
  });
  const onTab = () => page.evaluate(() => { const e = document.activeElement; return !!e && e.getAttribute('role') === 'tab'; });
  const keys = [];
  const record = async (key) => {
    const f = await ctx.describeFocus();
    keys.push({ key, focus: f, isTab: await onTab(), narrator: ctx.narrator('focus') });
  };
  const focused = await focusSelected();
  await record('(start on selected tab)');
  for (const k of [next, next, prev, 'End', 'Home']) { await page.keyboard.press(k); await ctx.sleep(400); await record(k); }
  await focusSelected();
  await page.keyboard.press('Tab'); await ctx.sleep(400); await record('Tab (leave list)');
  ctx.writeJson('06-keyboard.json', keys);
  C.traceFindings(ctx, keys, 'Tab list keyboard', '06-keyboard.json');
  const arrowMoves = keys.slice(1, 3).some((k, i) => k.isTab && (k.focus.text || k.focus.ariaLabel) !== (keys[i].focus.text || keys[i].focus.ariaLabel));
  if (!focused) R.notes.push('Could not focus the selected tab by script — keyboard results may be incomplete.');
  if (!arrowMoves) {
    if (S.tabindex0 <= 1) ctx.finding('Serious', '2.1.1', 'Tab list', `${next} does not move between tabs and only ${S.tabindex0} tab is in the Tab order — the other tabs are not reachable by keyboard`, 'Implement arrow-key navigation (roving tabindex)', '06-keyboard.json');
    else R.notes.push(`${next} does not move between tabs, but ${S.tabindex0} tabs are Tab stops — operable with Tab; the expected tab pattern is arrow keys.`);
  }
  const homeEnd = keys.filter((k) => k.key === 'End' || k.key === 'Home');
  if (arrowMoves && homeEnd.some((k) => !k.isTab)) R.notes.push('Home/End move focus out of the tab list — check whether they should jump to the first/last tab.');
  const leave = keys.find((k) => k.key.startsWith('Tab ('));
  if (leave && leave.isTab && S.tabindex0 > 1) R.notes.push(`Tab moves to the next tab ("${C.focusLabel(leave.focus)}") instead of into the panel — every tab is a Tab stop.`);

  // ---- activation: move to the next tab with the arrow key, press Enter ----
  let activation = null;
  if (arrowMoves) {
    await focusSelected();
    await page.keyboard.press(next); await ctx.sleep(300);
    const target = C.focusLabel(await ctx.describeFocus());
    await safePress(page, 'Enter');
    await ctx.sleep(3000);
    const after = await readStructure();
    const f = await ctx.describeFocus();
    activation = { tab: target, selectedAfter: after.selected, focusAfter: C.focusLabel(f), focusStillOnTab: await onTab(), narrator: ctx.narrator('focus') };
    activation.selectionMoved = after.selected.join() !== S.selected.join();
    ctx.writeJson('07-activation.json', activation);
    ctx.log(`Enter on "${target}": selected now ${after.selected.join(', ')}, focus ${activation.focusAfter}`);
    await ctx.step({ action: 'screenshot', file: '07-after-activation.png' });
    if (!activation.selectionMoved) ctx.finding('Serious', '2.1.1', `Tab "${target}"`, 'Enter on the focused tab does not select it (aria-selected unchanged) — the panel cannot be switched by keyboard', 'Activate the tab with Enter/Space (or on focus)', '07-activation.json');
    if (/page body/.test(activation.focusAfter)) ctx.finding('Serious', '2.4.3', `Tab "${target}"`, 'After activating the tab with Enter, focus is lost to the page body', 'Keep focus on the activated tab', '07-activation.json');
  }

  // ---- expandable group tab (aria-expanded) ----
  let group = null;
  const groupTab = S.tabs.find((t) => t.expanded !== null);
  if (groupTab) {
    await ctx.runOpenSteps(); await waitForList(); await ctx.sleep(1500);
    const tab = listLoc().getByRole('tab', { name: groupTab.name, exact: true }).first();
    await tab.focus().catch(() => {});
    const b4 = await tab.getAttribute('aria-expanded');
    const n1 = await listLoc().locator('[role=tab]').filter({ visible: true }).count();
    await safePress(page, 'Enter'); await ctx.sleep(2500);
    const af = await tab.getAttribute('aria-expanded').catch(() => null);
    const n2 = await listLoc().locator('[role=tab]').filter({ visible: true }).count();
    group = { tab: groupTab.name, expandedBefore: b4, expandedAfter: af, visibleTabsBefore: n1, visibleTabsAfter: n2, narrator: ctx.narrator('focus'), focusAfter: C.focusLabel(await ctx.describeFocus()) };
    ctx.writeJson('08-group-tab.json', group);
    ctx.log(`group tab "${group.tab}": aria-expanded ${b4} -> ${af}, visible tabs ${n1} -> ${n2}`);
    if (n1 !== n2 && b4 === af) ctx.finding('Moderate', '4.1.2', `Group tab "${group.tab}"`, `Enter shows/hides sub-tabs (${n1} → ${n2} visible) but aria-expanded stays "${b4}"`, 'Update aria-expanded when the group opens/closes', '08-group-tab.json');
    if (n1 === n2 && b4 === af) R.notes.push(`Enter on group tab "${group.tab}" changed neither aria-expanded nor the visible sub-tabs — check how its sub-tabs open by keyboard.`);
  }
  const groupsWithoutExpanded = [];
  // Group tabs visually show a chevron; without aria-expanded, screen-reader users don't know they hold sub-tabs.
  const chevrons = await listLoc().evaluate((list) => [...list.querySelectorAll('[role=tab]')].filter((t) => t.getClientRects().length && t.getAttribute('aria-expanded') === null && t.querySelector('sky-icon, svg, i, [class*=chevron]')).map((t) => (t.textContent || '').trim().replace(/\s+/g, ' ')));
  groupsWithoutExpanded.push(...chevrons);
  if (groupsWithoutExpanded.length) R.notes.push(`Tabs that contain an icon but no aria-expanded (check whether they open sub-tabs): ${groupsWithoutExpanded.slice(0, 8).join(', ')}.`);

  await ctx.runOpenSteps(); // restore the original tab

  // ---- report ----
  const sections = [
    { heading: 'Tab list structure', lines: [
      `- **Tab list:** named "${S.name || '(none)'}" · ${S.tabs.length} visible tabs · aria-orientation ${S.orientation || '(not set)'} (laid out ${S.visualOrientation}) · ${S.tabindex0} tab(s) with tabindex=0 · selected: ${S.selected.join(', ') || '(none)'}`,
      '', ...C.table(['Tab', 'Selected', 'tabindex', 'Panel', 'Expanded'], S.tabs.slice(0, 30).map((t) => [t.name, t.selected || '—', t.tabindex == null ? '—' : t.tabindex, t.controls ? (t.panelExists ? `${t.panelRole || 'no role'}${t.panelLabelledByTab ? ', labelled' : ''}` : 'not in page') : '—', t.expanded || '—'])),
    ] },
    { heading: 'Keyboard and Narrator', lines: C.table(['Key', 'Focus', 'Narrator receives'], keys.map((k) => [k.key, C.focusLabel(k.focus) + (k.isTab ? '' : ' (not a tab)'), k.narrator || '—'])) },
  ];
  if (activation) sections.push({ heading: 'Activating a tab', lines: [`Enter on "${activation.tab}": selected → ${activation.selectedAfter.join(', ')}; focus after: ${activation.focusAfter}; Narrator: ${activation.narrator || '—'}.`] });
  if (group) sections.push({ heading: 'Expandable group tab', lines: [`Enter on "${group.tab}": aria-expanded ${group.expandedBefore} → ${group.expandedAfter}; visible tabs ${group.visibleTabsBefore} → ${group.visibleTabsAfter}; Narrator: ${group.narrator || '—'}.`] });
  const worksWell = [];
  if (S.selected.length === 1) worksWell.push(`Exactly one tab is selected ("${S.selected[0]}").`);
  if (arrowMoves) worksWell.push(`${next}/${prev} move between tabs.`);
  if (S.tabindex0 === 1) worksWell.push('Roving tabindex: the tab list is a single Tab stop.');
  if (activation && activation.selectionMoved && activation.focusStillOnTab) worksWell.push('Enter activates the focused tab and focus stays on it.');
  if (!axe.violationCount) worksWell.push('axe-core: 0 violations in the tab list.');
  R.structure = S; R.keys = keys.map((k) => ({ key: k.key, focus: C.focusLabel(k.focus), isTab: k.isTab, narrator: k.narrator })); R.activation = activation; R.group = group;
  C.finish(ctx, {
    title: S.name ? `${S.name} tabs` : 'Tab list', uiPath: '<record> → tab list', sections, worksWell, axe,
    method: ['axe-core scoped to the tab list (WCAG 2.0/2.1/2.2 A/AA)', 'audit-tabs.js: structure (selection, roving tabindex, panels, orientation, groups), arrow keys / Home / End / Tab, activation with Enter, group expand', 'Narrator: uia-narrator.ps1 (UI Automation) readings per key'],
    notTested: ['content inside each tab panel (audit those with audit-view.js / audit-grid.js)', 'tabs hidden behind collapsed groups other than the one opened'],
  });
  process.exit(0);
}

main().catch((e) => { console.error(`[audit-tabs] FAILED: ${e.message.split('\n')[0]}`); process.exit(1); });
