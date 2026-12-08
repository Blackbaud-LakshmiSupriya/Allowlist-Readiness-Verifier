#!/usr/bin/env node
/**
 * One-command audit of a data list / data grid (ag-Grid, SKY data grids, any role="grid" or table).
 * Writes evidence + report-draft.md with candidate findings.
 *
 * Usage:
 *   node audit-grid.js --out <report dir> [--page-url <url>] [--open steps.json]
 *                      [--grid "<accessible name>" | --grid-selector "<css>"] [--story "<id>: <title>"]
 *                      [--no-sort] [--no-menu] [--no-narrator] [--port 9222]
 *
 *   --page-url  page to load first (reloaded once after the sort test to restore the original order)
 *   --open      drive.js steps that reach the grid from that page (e.g. click the tab)
 *   --grid      the grid's accessible name, e.g. "Tributes data grid" (default: first visible grid)
 *
 * Checks: grid name; column headers (names, aria-sort placement, nested buttons); rendered rows vs
 * aria-rowcount; row action buttons and checkboxes (do names identify the row?); empty-state text;
 * paging controls; scoped axe; accessibility-tree name flags; Narrator tree; keyboard: Tab stops into
 * and out of the grid, arrow-key movement with a Narrator reading per step; sort by keyboard (is the
 * state exposed on the column header?); first row's action menu (opens with Enter, item roles,
 * Escape returns focus). Read-only: sorting is reverted by reloading; nothing is saved.
 */
const C = require('./audit-common');
const { safePress } = require('./drive');

async function main() {
  const a = C.parseArgs(process.argv, {
    defaults: { sort: true, menu: true },
    flags: {
      '--grid': (a, v) => { a.grid = v(); },
      '--grid-selector': (a, v) => { a.gridSelector = v(); },
      '--no-sort': (a) => { a.sort = false; },
      '--no-menu': (a) => { a.menu = false; },
    },
  });
  if (a.help || !a.out) { console.log(require('fs').readFileSync(__filename, 'utf8').split('*/')[0]); process.exit(a.help ? 0 : 1); }
  const ctx = await C.createContext(a, 'audit-grid');
  const { page, R } = ctx;

  // Re-resolve by role/name every time: ag-Grid re-renders its element after keyboard use, so markers don't persist.
  const gridLoc = () => (a.gridSelector ? page.locator(a.gridSelector).filter({ visible: true }).first()
    : a.grid ? page.getByRole('grid', { name: a.grid, exact: true }).filter({ visible: true }).first()
      : page.locator('[role=grid], [role=treegrid], table').filter({ visible: true }).first());
  async function markScope() {
    await gridLoc().evaluate((g) => {
      document.querySelectorAll('[data-a11y-scope]').forEach((e) => e.removeAttribute('data-a11y-scope'));
      const scope = g.closest('[role=region], [role=tabpanel], section, sky-box, sky-tile') || g.parentElement;
      scope.setAttribute('data-a11y-scope', '1');
    });
  }
  async function reach() {
    await ctx.runOpenSteps();
    await gridLoc().waitFor({ state: 'visible', timeout: 60000 });
    await markScope();
    await ctx.settle(page.locator('[data-a11y-scope="1"]'));
    await markScope();
  }
  const insideGrid = (name) => page.evaluate((n) => {
    const g = document.activeElement && document.activeElement.closest('[role=grid],[role=treegrid],table');
    return !!g && (!n || g.getAttribute('aria-label') === n || (g.getAttribute('aria-labelledby') || '').split(' ').some((id) => (document.getElementById(id) || {}).textContent === n));
  }, name);

  await reach();
  const grid = { evaluate: (fn, arg) => gridLoc().evaluate(fn, arg), locator: (s) => gridLoc().locator(s) };
  const SCOPE = '[data-a11y-scope="1"]';
  await ctx.step({ action: 'screenshot', file: '01-grid.png' });
  await ctx.step({ action: 'aria', file: '02-aria.yml', selector: SCOPE });
  await ctx.step({ action: 'axe', file: '03-axe.json', selector: SCOPE });
  await ctx.step({ action: 'axTree', file: '04-axtree.json', withinSelector: SCOPE });

  // ---- structure ----
  const S = await grid.evaluate((g) => {
    const txt = (e) => (e ? (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ') : '');
    const lbl = g.getAttribute('aria-labelledby');
    const name = g.getAttribute('aria-label') || (lbl ? lbl.split(/\s+/).map((id) => txt(document.getElementById(id))).join(' ') : '') || (g.tagName === 'TABLE' && g.caption ? txt(g.caption) : '');
    const focusables = 'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"]), [role=button]';
    const headers = [...g.querySelectorAll('[role=columnheader], th')].map((h) => {
      const sortEl = h.hasAttribute('aria-sort') ? h : h.querySelector('[aria-sort]');
      const interactive = [...h.querySelectorAll('button, [role=button], a[href]')];
      const nested = interactive.some((x) => x.querySelector('button, [role=button], a[href]'));
      return { name: txt(h).slice(0, 60), ariaSortOnHeader: h.getAttribute('aria-sort'), ariaSortOnChild: sortEl && sortEl !== h ? sortEl.getAttribute('aria-sort') : null, interactive: interactive.length, nested };
    });
    const rows = [...g.querySelectorAll('[role=row], tr')].filter((r) => !r.querySelector('[role=columnheader], th'));
    const rowInfo = rows.slice(0, 60).map((r) => ({
      name: txt(r).slice(0, 80),
      actions: [...r.querySelectorAll('button, [role=button]')].map((b) => txt(b).slice(0, 60)),
      checkboxes: [...r.querySelectorAll('input[type=checkbox], [role=checkbox]')].map((c) => (c.getAttribute('aria-label') || '').slice(0, 80)),
    }));
    const scope = g.closest('[data-a11y-scope]') || g.parentElement;
    const empty = [...scope.querySelectorAll('*')].find((e) => e.children.length === 0 && /^(no data available|no records|no results|none found)/i.test(e.textContent.trim()));
    const pager = [...scope.querySelectorAll('[role=navigation], nav, button, a')].filter((e) => /\b(next|previous|page \d|go to page)\b/i.test(txt(e))).map((e) => txt(e).slice(0, 40));
    const pageGroup = [...scope.querySelectorAll('[role=group][aria-label]')].map((e) => e.getAttribute('aria-label')).find((l) => /page \d+ of/i.test(l)) || null;
    return {
      tag: g.tagName, role: g.getAttribute('role'), name, ariaRowcount: g.getAttribute('aria-rowcount'), ariaColcount: g.getAttribute('aria-colcount'),
      headers, renderedRows: rows.length, rows: rowInfo,
      emptyText: empty ? empty.textContent.trim() : null, emptyInLiveRegion: !!(empty && empty.closest('[aria-live],[role=status],[role=alert]')),
      pager, pageGroup, focusableInside: g.querySelectorAll(focusables).length,
    };
  });
  ctx.writeJson('05-structure.json', S);
  ctx.log(`grid "${S.name}": ${S.headers.length} columns, ${S.renderedRows} rows rendered, aria-rowcount=${S.ariaRowcount}`);

  const axe = C.axeFindings(ctx, '03-axe.json');
  // Header sort-button duplicates come from the nested-button defect, and identical row-action names get their
  // own finding below -- skip those here so each problem is reported once.
  const headerNames = new Set(S.headers.map((h) => h.name).filter(Boolean));
  const rowActionNames = new Set(S.rows.flatMap((r) => r.actions));
  C.treeFindings(ctx, '04-axtree.json', 'Grid section', {
    ignoreDuplicate: (name) => rowActionNames.has(name) || [...headerNames].some((h) => name.startsWith(`${h},`) || name === h),
    skipJargonRoles: ['columnheader'],
  });
  const axeIds = new Set(axe.violations.map((v) => v.id));
  if (!S.name) ctx.finding('Moderate', '1.3.1', 'Grid', 'The grid has no accessible name, so screen-reader users hear "grid" with no idea which data it holds', 'Name it (aria-label / aria-labelledby the section heading)', '05-structure.json');
  // Use the names screen readers get (accessibility tree), not DOM text: an "empty" header may be named via a child.
  const axHeaders = (ctx.readJson('04-axtree.json').readingOrder || []).filter((r) => r.role === 'columnheader').map((r) => ({ name: r.name.trim() }));
  const badHeaders = (axHeaders.length ? axHeaders : S.headers).filter((h) => !h.name || /^[A-Z_]{4,}$/.test(h.name));
  if (badHeaders.length) ctx.finding('Minor', '2.4.6', `Column header(s): ${badHeaders.map((h) => `"${h.name || '(empty)'}"`).join(', ')}`, 'Header text is empty or an all-caps code (e.g. "CONTEXT" for the actions column)', 'Use a plain header such as "Actions", or hide an empty header from assistive tech', '05-structure.json');
  if (!axeIds.has('nested-interactive') && S.headers.some((h) => h.nested)) ctx.finding('Serious', '4.1.2', 'Sortable column headers', 'A button is nested inside another button in the header; screen readers announce each header twice', 'One focusable control per header', '05-structure.json');
  const sortMisplaced = S.headers.filter((h) => h.ariaSortOnChild && !h.ariaSortOnHeader);
  if (sortMisplaced.length && !axeIds.has('aria-allowed-attr')) ctx.finding('Serious', '4.1.2', `${sortMisplaced.length} sortable header(s)`, 'aria-sort is on a child element instead of the columnheader, so the sort state is not exposed on the header', 'Put aria-sort on the columnheader', '05-structure.json');
  const actionNames = S.rows.map((r) => r.actions[0]).filter(Boolean);
  if (actionNames.length > 1 && new Set(actionNames).size === 1) ctx.finding('Moderate', '2.4.6', `Row action buttons (${actionNames.length} × "${actionNames[0]}")`, 'Every row\'s action button has the same name, so screen-reader users cannot tell which row it acts on', `Include the row in the name, e.g. "Actions for ${(S.rows[0].name || '').slice(0, 30)}"`, '05-structure.json');
  const cbNames = S.rows.flatMap((r) => r.checkboxes).filter(Boolean);
  if (cbNames.length > 1 && new Set(cbNames).size === 1) ctx.finding('Moderate', '4.1.2', `Row checkboxes (${cbNames.length} × "${cbNames[0]}")`, 'Row selection checkboxes share one name that does not identify the row', 'Name each checkbox for its row, e.g. "Select <row name>"', '05-structure.json');
  if ((S.pager.length || S.pageGroup) && !S.ariaRowcount) ctx.finding('Minor', '1.3.1', 'Paged grid', `The grid is paged (${S.pageGroup || S.pager.join(', ')}) but has no aria-rowcount, so the total number of rows is not exposed`, 'Set aria-rowcount (and aria-rowindex on rows)', '05-structure.json');

  // ---- Narrator tree ----
  const narrScope = S.name || null;
  if (a.narrator && narrScope) ctx.writeText('06-narrator-tree.txt', ctx.narrator('tree', narrScope, '06-narrator-tree.json') || '');

  // ---- keyboard: Tab into / out of the grid ----
  // Start from the last focusable control before the grid inside its section (toolbar: Add / Refresh / More),
  // focusing it in the same call (the page re-renders, so a marker attribute would not survive).
  const focusBefore = () => grid.evaluate((g) => {
    const scope = g.closest('[role=region], [role=tabpanel], section, sky-box, sky-tile') || document.body;
    const sel = 'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
    // Real controls only: grids wrap themselves in invisible "tab guard" spans/divs that bounce focus into the grid.
    const pick = (root) => [...root.querySelectorAll(sel)].filter((e) => !e.disabled && e.offsetWidth > 1 && e.offsetHeight > 1 && !g.contains(e) &&
      (e.compareDocumentPosition(g) & Node.DOCUMENT_POSITION_FOLLOWING) && /^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(e.tagName));
    const cands = pick(scope).length ? pick(scope) : pick(document.body);
    const el = cands[cands.length - 1];
    if (!el) return null;
    el.focus();
    return document.activeElement === el ? (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 40) : null;
  });
  const before = await focusBefore();
  const tabs = [];
  let insideCount = 0;
  for (let i = 1; i <= 40; i++) {
    await page.keyboard.press('Tab');
    await ctx.sleep(250);
    const f = await ctx.describeFocus();
    const inside = await insideGrid(a.grid || S.name);
    tabs.push({ stop: i, inside, focus: f, narrator: inside ? ctx.narrator('focus') : null });
    if (inside) insideCount++;
    if (!inside && insideCount > 0) break;
    if (!inside && i >= 8 && insideCount === 0) break;
  }
  ctx.writeJson('07-tab-into-grid.json', { startedFrom: before, tabs });
  C.traceFindings(ctx, tabs, 'Tab into grid', '07-tab-into-grid.json');
  if (insideCount === 0 && before) ctx.finding('Serious', '2.1.1', 'Grid', `Tab from "${before}" skips the grid entirely — no keyboard entry point`, 'Make the grid reachable by Tab (one stop, then arrow keys)', '07-tab-into-grid.json');
  if (!before) R.notes.push('Could not place focus just before the grid, so the Tab-entry check is inconclusive — check by hand.');

  // ---- keyboard: arrows inside the grid ----
  const arrows = [];
  if (insideCount > 0) {
    await focusBefore();
    await page.keyboard.press('Tab');
    await ctx.sleep(300);
    let prev = await ctx.describeFocus();
    arrows.push({ key: 'Tab (enter)', focus: prev, narrator: ctx.narrator('focus') });
    for (const key of ['ArrowDown', 'ArrowDown', 'ArrowRight', 'ArrowRight', 'ArrowUp']) {
      await page.keyboard.press(key);
      await ctx.sleep(300);
      const f = await ctx.describeFocus();
      const inside = await insideGrid(a.grid || S.name);
      const moved = JSON.stringify(f.rect) !== JSON.stringify(prev.rect) || f.text !== prev.text;
      arrows.push({ key, moved, inside, focus: f, narrator: ctx.narrator('focus') });
      prev = f;
    }
    ctx.writeJson('08-arrow-keys.json', arrows);
    C.traceFindings(ctx, arrows, 'Arrow keys in grid', '08-arrow-keys.json');
    const movedAny = arrows.slice(1).some((x) => x.moved && x.inside);
    if (!movedAny && insideCount < Math.min(4, S.renderedRows + 1)) ctx.finding('Serious', '2.1.1', 'Grid', 'Arrow keys do not move between cells/rows and Tab does not reach them either — row data and row actions are not keyboard reachable', 'Implement the grid keyboard pattern (arrow keys between cells)', '08-arrow-keys.json');
    if (!movedAny && insideCount >= Math.min(4, S.renderedRows + 1)) R.notes.push(`Arrow keys don't move focus in the grid, but Tab visits ${insideCount} stops inside it — operable, but every cell/control is a Tab stop (consider the grid pattern).`);
  }

  // ---- sort by keyboard ----
  let sort = null;
  const sortIdx = S.headers.findIndex((h) => h.ariaSortOnHeader || h.ariaSortOnChild);
  if (a.sort && sortIdx >= 0) {
    const header = grid.locator('[role=columnheader], th').nth(sortIdx);
    const target = (await header.locator('[role=button], button').count()) ? header.locator('[role=button], button').first() : header;
    await target.focus().catch(() => {});
    const readSort = () => header.evaluate((h) => ({ onHeader: h.getAttribute('aria-sort'), onChild: (h.querySelector('[aria-sort]') || {}).getAttribute ? h.querySelector('[aria-sort]').getAttribute('aria-sort') : null, firstRow: (h.closest('[role=grid],table').querySelector('[role=row]:not(:has([role=columnheader])), tbody tr') || {}).textContent }));
    const b4 = await readSort();
    await safePress(page, 'Enter');
    await ctx.sleep(1500);
    const af = await readSort();
    sort = { column: S.headers[sortIdx].name, before: b4, after: af, narrator: ctx.narrator('focus'), focusAfter: C.focusLabel(await ctx.describeFocus()) };
    sort.stateChanged = b4.onHeader !== af.onHeader || b4.onChild !== af.onChild;
    sort.orderChanged = (b4.firstRow || '').trim() !== (af.firstRow || '').trim();
    ctx.writeJson('09-sort.json', sort);
    ctx.log(`sort "${sort.column}" by Enter: state ${b4.onHeader || b4.onChild} -> ${af.onHeader || af.onChild}, order changed=${sort.orderChanged}`);
    if (/page body/.test(sort.focusAfter)) ctx.finding('Serious', '2.4.3', `Column "${sort.column}"`, 'After sorting with Enter, keyboard focus is lost to the page body, so keyboard and screen-reader users lose their place', 'Keep focus on the column header after sorting', '09-sort.json');
    if (!sort.stateChanged && !sort.orderChanged) ctx.finding('Serious', '2.1.1', `Column "${sort.column}"`, 'Pressing Enter on the focused sortable header does not sort — sorting may be mouse-only', 'Make header sorting operable with Enter/Space', '09-sort.json');
    else if (sort.orderChanged && af.onHeader === b4.onHeader && !(af.onChild && af.onChild !== b4.onChild)) ctx.finding('Serious', '4.1.2', `Column "${sort.column}"`, 'Sorting changed the row order but the new sort state was not exposed (aria-sort unchanged)', 'Update aria-sort on the columnheader when sorting', '09-sort.json');
    await reach(); // restore original order
  }

  // ---- first row's action menu ----
  let menu = null;
  const firstAction = S.rows.find((r) => r.actions.length) && S.rows.find((r) => r.actions.length).actions[0];
  if (a.menu && firstAction && /context|menu|more|action|option|…|\.\.\./i.test(firstAction)) {
    // Data rows only (header rows hold the sort buttons), and the row action button by its name.
    const btn = grid.locator('[role=row]:not(:has([role=columnheader])), tbody tr').getByRole('button', { name: firstAction, exact: true }).filter({ visible: true }).first();
    await btn.focus().catch(() => {});
    await safePress(page, 'Enter');
    // Menus often load their items lazily ("Loading..."): wait for real items and for focus to settle.
    const m = page.locator('[role=menu]').filter({ visible: true }).last();
    const itemsReady = async (tries) => {
      for (let i = 0; i < tries; i++) {
        await ctx.sleep(300);
        if (await m.evaluate((el) => el.querySelectorAll('[role=menuitem], [role=menuitemcheckbox], [role=menuitemradio]').length > 0 && !/loading/i.test(el.textContent)).catch(() => false)) { await ctx.sleep(400); return true; }
      }
      return false;
    };
    const loadedByKeyboard = await itemsReady(27);
    const opened = await m.count();
    menu = { button: firstAction, openedWithEnter: !!opened, itemsLoadedByKeyboard: loadedByKeyboard };
    if (opened && !loadedByKeyboard) {
      // Keyboard-opened menu never got its items: retry with a mouse click to see whether it's keyboard-only.
      menu.keyboardMenuText = await m.textContent().catch(() => '');
      await ctx.step({ action: 'screenshot', file: '10-row-menu-keyboard.png' });
      await page.keyboard.press('Escape');
      await ctx.sleep(600);
      await btn.click().catch(() => {});
      menu.itemsLoadedByMouse = await itemsReady(20);
      menu.mouseItems = menu.itemsLoadedByMouse ? await m.evaluate((el) => [...el.querySelectorAll('[role=menuitem]')].map((i) => i.textContent.trim())) : [];
      await ctx.step({ action: 'screenshot', file: '10-row-menu-mouse.png' });
      await page.keyboard.press('Escape');
      await ctx.sleep(600);
      if (menu.itemsLoadedByMouse) {
        // Does the keyboard work once the mouse has loaded the items? (Explains "it worked for me" reports.)
        await btn.focus().catch(() => {});
        await safePress(page, 'Enter');
        menu.keyboardAfterMouse = await itemsReady(15);
        await page.keyboard.press('Escape');
        await ctx.sleep(600);
      }
      ctx.finding('Serious', '2.1.1', `Row menu ("${firstAction}")`, menu.itemsLoadedByMouse
        ? `Opened with Enter on a freshly loaded page, the menu stays on "${(menu.keyboardMenuText || '').trim().slice(0, 30)}" and never loads its items; opened with the mouse it loads (${menu.mouseItems.join(', ')})${menu.keyboardAfterMouse ? ', and only after that does Enter work' : ''}. Keyboard-only users cannot reach the row actions.`
        : `The menu opens but never loads its items (keyboard or mouse): "${(menu.keyboardMenuText || '').trim().slice(0, 30)}"`, 'Load the menu items when the menu is opened by keyboard, then move focus to the first item', '11-row-menu.json');
    } else if (opened) {
      await ctx.step({ action: 'screenshot', file: '10-row-menu.png' });
      Object.assign(menu, await m.evaluate((el) => ({
        name: el.getAttribute('aria-label') || (el.getAttribute('aria-labelledby') ? (document.getElementById(el.getAttribute('aria-labelledby')) || {}).textContent : '') || '',
        items: [...el.querySelectorAll('[role=menuitem], [role=menuitemcheckbox], [role=menuitemradio]')].map((i) => i.textContent.trim().replace(/\s+/g, ' ')),
      })));
      const f = await ctx.describeFocus();
      menu.focusOnOpen = C.focusLabel(f);
      menu.focusInsideMenu = await page.evaluate(() => !!(document.activeElement && document.activeElement.closest('[role=menu]')));
      menu.focusedRole = menu.focusInsideMenu ? (f.role || f.tag) : null;
      menu.narratorOnOpen = ctx.narrator('focus');
      await page.keyboard.press('ArrowDown');
      await ctx.sleep(400);
      menu.narratorAfterDown = ctx.narrator('focus');
      await page.keyboard.press('Escape');
      await ctx.sleep(800);
      const back = await ctx.describeFocus();
      menu.focusAfterEscape = C.focusLabel(back);
      menu.returnedToButton = !!(back.ariaLabel || back.text || '').trim() && firstAction.includes((back.ariaLabel || back.text).trim());
      menu.narratorAfterEscape = ctx.narrator('focus');
      if (!menu.focusInsideMenu) R.notes.push(`When the row menu opens with Enter, focus stays on "${menu.focusOnOpen}" instead of moving to the first item — check whether arrow keys then reach the items.`);
      if (!menu.name) ctx.finding('Minor', '4.1.2', `Row menu ("${firstAction}")`, 'The menu has no accessible name', 'Label the menu, e.g. "Actions for <row>"', '11-row-menu.json');
      if (menu.focusedRole && !/menuitem/.test(menu.focusedRole)) ctx.finding('Moderate', '4.1.2', `Row menu items (${menu.items.join(', ')})`, `Focus lands on a ${menu.focusedRole} inside each menu item, so Narrator announces "${(menu.narratorOnOpen || '').split(',').slice(0, 2).join(',')}" instead of "menu item, 1 of ${menu.items.length}"`, 'Make the focused element the menuitem itself (no nested button)', '11-row-menu.json');
      if (!menu.returnedToButton) ctx.finding('Serious', '2.4.3', `Row menu ("${firstAction}")`, `After Escape, focus goes to ${menu.focusAfterEscape} instead of the menu button`, 'Return focus to the menu button when the menu closes', '11-row-menu.json');
    } else {
      ctx.finding('Serious', '2.1.1', `Row action button "${firstAction}"`, 'Enter on the focused row action button does not open its menu', 'Open the menu with Enter/Space', '11-row-menu.json');
    }
    ctx.writeJson('11-row-menu.json', menu);
  }

  // ---- report ----
  const sections = [];
  sections.push({ heading: 'Grid structure', lines: [
    `- **Grid:** ${S.role || S.tag} named "${S.name || '(none)'}" · ${S.headers.length} columns · ${S.renderedRows} rows rendered · aria-rowcount ${S.ariaRowcount || '(none)'}${S.pageGroup ? ` · ${S.pageGroup}` : ''}`,
    S.emptyText ? `- **Empty state:** "${S.emptyText}" (${S.emptyInLiveRegion ? 'in a live region' : 'not in a live region'})` : '- **Empty state:** rows present',
    '', ...C.table(['Column header', 'aria-sort on header', 'aria-sort on child', 'Buttons inside', 'Nested button?'], S.headers.map((h) => [h.name || '(empty)', h.ariaSortOnHeader || '—', h.ariaSortOnChild || '—', h.interactive, h.nested ? 'Yes' : 'No'])),
    '', `- **Row actions (first rows):** ${S.rows.slice(0, 5).map((r) => `"${r.actions.join('", "') || '—'}"`).join('; ') || '—'}`,
  ] });
  sections.push({ heading: 'Keyboard and Narrator', lines: [
    `Tab from "${before || 'page start'}": ${insideCount} stop(s) inside the grid before leaving it.`, '',
    ...C.table(['Step', 'Focus', 'Narrator receives'], [
      ...tabs.map((t) => [`Tab ${t.stop}${t.inside ? ' (in grid)' : ''}`, C.focusLabel(t.focus), t.narrator || '—']),
      ...arrows.map((x) => [x.key + (x.moved === false ? ' (no move)' : ''), C.focusLabel(x.focus), x.narrator || '—']),
    ]),
  ] });
  if (sort) sections.push({ heading: 'Sorting by keyboard', lines: [`Enter on "${sort.column}": aria-sort ${JSON.stringify(sort.before.onHeader || sort.before.onChild)} → ${JSON.stringify(sort.after.onHeader || sort.after.onChild)} (${sort.after.onHeader ? 'on the header' : 'on a child element'}); row order changed: ${sort.orderChanged ? 'yes' : 'no'}. Narrator after: ${sort.narrator || '—'}. Order restored by reloading.`] });
  if (menu && menu.openedWithEnter && !menu.itemsLoadedByKeyboard) sections.push({ heading: 'Row action menu', lines: [`"${menu.button}" — opens with Enter but stays on "${(menu.keyboardMenuText || '').trim().slice(0, 30)}" (no items) · with the mouse: ${menu.itemsLoadedByMouse ? `loads ${menu.mouseItems.join(', ')}` : 'also no items'}. Screenshots: 10-row-menu-keyboard.png, 10-row-menu-mouse.png.`] });
  else if (menu) sections.push({ heading: 'Row action menu', lines: [`"${menu.button}" — opens with Enter: ${menu.openedWithEnter ? 'yes' : '**no**'}${menu.items ?`; items: ${menu.items.join(', ')}; menu name: "${menu.name || '(none)'}"; on open Narrator: ${menu.narratorOnOpen}; after ArrowDown: ${menu.narratorAfterDown}; after Escape focus: ${menu.focusAfterEscape} (${menu.returnedToButton ? 'back on the button' : '**not** back on the button'})` : ''}`] });
  const worksWell = [];
  if (S.name) worksWell.push(`Grid is named "${S.name}".`);
  if (insideCount === 1) worksWell.push('The grid is a single Tab stop (arrow keys inside), per the grid pattern.');
  if (arrows.slice(1).some((x) => x.moved && x.inside)) worksWell.push('Arrow keys move between cells/rows.');
  if (menu && menu.returnedToButton) worksWell.push('Row menu returns focus to its button on Escape.');
  if (!axe.violationCount) worksWell.push('axe-core: 0 violations in the grid section.');
  R.structure = S; R.tabs = tabs.map((t) => ({ stop: t.stop, inside: t.inside, focus: C.focusLabel(t.focus), narrator: t.narrator })); R.sort = sort; R.menu = menu;
  C.finish(ctx, {
    title: S.name || 'Data list', uiPath: '<record> → <tab> → <section> → data list', sections, worksWell, axe,
    method: ['axe-core scoped to the grid section (WCAG 2.0/2.1/2.2 A/AA)', 'audit-grid.js: structure, Tab entry/exit, arrow keys, keyboard sorting, row action menu', 'Narrator: uia-narrator.ps1 (UI Automation) readings per keyboard step'],
    notTested: ['filtering/searching the list', 'inline editing', 'pages beyond the first', 'column resize/reorder (dragging, 2.5.7)'],
  });
  process.exit(0);
}

main().catch((e) => { console.error(`[audit-grid] FAILED: ${e.message.split('\n')[0]}`); process.exit(1); });
