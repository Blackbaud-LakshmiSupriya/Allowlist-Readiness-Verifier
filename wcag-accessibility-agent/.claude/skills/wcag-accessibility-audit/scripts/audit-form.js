#!/usr/bin/env node
/**
 * One-command component audit of a modal form. Given the steps that open the form from its page,
 * it runs everything that otherwise takes ~20 manual batches, then writes evidence plus a DRAFT
 * report with pre-classified candidate findings for a human/Claude to verify.
 *
 * Usage:
 *   node audit-form.js --open open.json --out <report dir> [--page-url <url>] [--story "<id>: <title>"]
 *                      [--port 9222] [--no-narrator] [--no-nested] [--max-nested 3]
 *                      [--no-fill] [--no-validate] [--seed "Smith"] [--allow-save]
 *
 *   open.json  drive.js steps that open the form from the page, e.g.
 *              [{"action":"click","role":"button","name":"Spouse","exact":true}]
 *              Focus should return to the trigger: the last click, or the step marked "trigger": true
 *              (e.g. the row's "Context menu" button when the form opens from a menu item).
 *   --page-url page to reload between scenarios (default: the URL when the run starts).
 *
 * What it runs (Save is clicked only in step 7: once with a required field empty, which validation blocks, and for
 * real only with --allow-save; Submit/Delete are never clicked -- the drive.js guard refuses them):
 *   1. Page baseline: heading/tab/button count in the real accessibility tree.
 *   2. Open -> initial focus, screenshot, aria snapshot, scoped axe, AX tree + name flags, field ARIA wiring,
 *      visual-required vs aria-required check, Narrator (UIA) tree, Tab and Shift+Tab traces (Narrator reading
 *      per stop), close via Cancel.
 *   3. Open -> Escape.
 *   4. Autocomplete: first enabled combobox -> type one letter -> popup exposure (listbox/options/live region,
 *      inside the modal?) -> ArrowDown -> Escape (does it close only the popup?).
 *   5. Nested controls (search / add / lookup / calendar buttons): open -> Escape -> close outer -> page restored?
 *   6. Dependent fields (on by default; --no-fill skips): when fields start disabled, fill the enabled fields in
 *      order (lookups by typing --seed text and picking the first real option; dates with today; text with a
 *      sample) until the disabled ones enable, then test each newly enabled field: dropdown popup exposure and
 *      keyboard selection, the datepicker calendar by keyboard, a Narrator reading per step, Escape inside each
 *      popup (does it close the whole form?), and a Tab trace / axe / AX tree of the filled form.
 *   7. Validation (on by default; --no-validate skips): with everything filled, clear one required field and press
 *      Save. Required fields make the save fail, so no data is written; if the form closes anyway, that is reported.
 *      Checks the error announcement, focus, aria-invalid / error text on the field, and whether the error clears.
 *      --allow-save then saves the completed form for real (writes data: test environments, with the user's OK).
 *   After every close: focus returned to the trigger? page accessibility tree restored to the baseline?
 *
 * Output in --out: evidence/* and report-draft.md + audit-summary.json.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const { run, pickPage, describeFocus, safePress, DESTRUCTIVE } = require('./drive');

const MODAL = '[role=dialog][aria-modal=true]';
const NESTED_RX = /\b(search|show all|lookup|find|add|new|calendar)\b|^\+/i;
const SKIP_RX = /^(cancel|close|close modal)$|help|^save\b/i;
const SEVERITY_ORDER = { Critical: 0, Serious: 1, Moderate: 2, Minor: 3 };

function parseArgs(argv) {
  const a = { port: 9222, narrator: process.platform === 'win32', nested: true, maxNested: 3, fill: true, validate: true, allowSave: false, seeds: ['Smith', 'son', 'an', 'a'] };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    const v = () => argv[++i];
    if (k === '--open') a.open = v();
    else if (k === '--out') a.out = v();
    else if (k === '--page-url') a.pageUrl = v();
    else if (k === '--story') a.story = v();
    else if (k === '--port') a.port = parseInt(v(), 10);
    else if (k === '--no-narrator') a.narrator = false;
    else if (k === '--no-nested') a.nested = false;
    else if (k === '--max-nested') a.maxNested = parseInt(v(), 10);
    else if (k === '--no-fill') a.fill = false;
    else if (k === '--no-validate') a.validate = false;
    else if (k === '--allow-save') a.allowSave = true;
    else if (k === '--seed') a.seeds = [v()];
    else if (k === '--help' || k === '-h') { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0]); process.exit(0); }
    else { console.error(`Unknown argument: ${k}`); process.exit(1); }
  }
  if (!a.open || !a.out) { console.error('--open <steps.json> and --out <dir> are required'); process.exit(1); }
  return a;
}

function log(msg) { console.log(`[audit] ${msg}`); }

async function main() {
  const a = parseArgs(process.argv);
  const reportDir = path.resolve(a.out);
  const ev = path.join(reportDir, 'evidence');
  fs.mkdirSync(ev, { recursive: true });
  const openSteps = JSON.parse(fs.readFileSync(a.open, 'utf8'));
  fs.copyFileSync(a.open, path.join(ev, '00-open-steps.json'));
  // Focus should return to the trigger: the step marked "trigger": true, else the last click
  // (mark the row's "Context menu" button when the form opens from a menu item).
  const trigger = openSteps.find((s) => s.trigger) || [...openSteps].reverse().find((s) => s.action === 'click');
  const firstTarget = openSteps.find((s) => s.role || s.text || s.selector);
  const triggerName = trigger && (trigger.name || trigger.text) || '';

  const browser = await chromium.connectOverCDP(`http://127.0.0.1:${a.port}`);
  const page = await pickPage(browser);
  const pageUrl = a.pageUrl || page.url();
  const step = (s) => run(page, s, ev);
  const sleep = (ms) => page.waitForTimeout(ms);
  const R = { story: a.story || '', pageUrl, triggerName, startedAt: new Date().toISOString(), scenarios: [], findings: [] };
  const finding = (severity, sc, element, observation, recommendation, evidence) =>
    R.findings.push({ severity, sc, element, observation, recommendation, evidence });

  // ---------- helpers ----------
  const modalCount = () => page.locator(MODAL).count();
  const readJson = (f) => JSON.parse(fs.readFileSync(path.join(ev, f), 'utf8'));
  async function pageNodes(file) {
    await step({ action: 'axTree', file, roles: ['heading', 'tab', 'button'] });
    return readJson(file).readingOrder.length;
  }
  function narrator(mode, scope, outFile) {
    if (!a.narrator) return null;
    const args = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'uia-narrator.ps1'), '-Mode', mode, '-Port', String(a.port)];
    if (scope) args.push('-Scope', scope);
    if (outFile) args.push('-Out', path.join(ev, outFile));
    try { return execFileSync('powershell.exe', args, { encoding: 'utf8', timeout: 60000 }).replace(/\r/g, '').trim(); }
    catch (e) { return `(narrator read failed: ${String(e.message).split('\n')[0]})`; }
  }
  async function waitForModal(before, timeout = 60000) {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      if ((await modalCount()) > before) {
        const ready = await page.locator(MODAL).last().locator('button, input, textarea, select').filter({ visible: true }).count();
        if (ready) { await sleep(1500); return true; }
      }
      await sleep(400);
    }
    return false;
  }
  async function reset() {
    await step({ action: 'goto', url: pageUrl });
    if (firstTarget) {
      const { trigger: _t, ...t } = firstTarget;
      await step({ ...t, action: 'waitFor', timeout: 90000 }).catch(() => {});
    }
    await sleep(2500);
  }
  // measureBaseline: count the page's accessibility tree right before the final opening step, i.e. in the same
  // state the page should return to after the form closes (correct tab selected, page fully loaded).
  async function openForm(measureBaseline = false) {
    const before = await modalCount();
    for (const s of openSteps.slice(0, -1)) await step(s);
    if (measureBaseline) { await sleep(2500); R.baseline = await pageNodes('01-page-baseline.json'); }
    await step(openSteps[openSteps.length - 1]);
    if (!(await waitForModal(before))) throw new Error('The form did not open (no new aria-modal dialog). Check the open steps.');
  }
  async function dialogInfo(file) {
    await step({ action: 'axTree', file, withinSelector: MODAL });
    const t = readJson(file);
    const d = t.readingOrder[0] || {};
    const heading = t.readingOrder.find((r) => r.role === 'heading');
    return { name: d.name || '', heading: heading ? heading.name : d.name || '', description: d.description || '', tree: t };
  }
  function focusLabel(f) {
    if (!f || f.tag === 'BODY' || !f.tag) return 'page body (nothing focused)';
    return `${f.ariaLabel || f.text || f.tag}${f.role ? ` (${f.role})` : ''}`;
  }
  function isTrigger(f, name) {
    if (!f || !name || f.tag === 'BODY') return false;
    const n = name.toLowerCase();
    return [f.ariaLabel, f.text].some((x) => x && x.toLowerCase().replace(/^\+\s*/, '').includes(n.toLowerCase()));
  }
  async function afterClose(label, baseline, expectFocusOn, opts = {}) {
    await sleep(1500);
    const stillOpen = await modalCount();
    const focus = await describeFocus(page);
    // With nothing focused in the page, a window-wide UIA search can land on browser chrome (e.g. "Back") -- not meaningful.
    const narr = focus && focus.tag && focus.tag !== 'BODY' ? narrator('focus') : null;
    const nodes = await pageNodes(`restore-${label}.json`);
    const restored = nodes >= Math.max(1, Math.floor(baseline * 0.8));
    const s = { scenario: label, modalsOpen: stillOpen, focus: focusLabel(focus), focusReturned: isTrigger(focus, expectFocusOn), narrator: narr, pageNodes: nodes, baseline, restored, ...opts };
    R.scenarios.push(s);
    log(`${label}: modals open=${stillOpen}, focus=${s.focus}, returned=${s.focusReturned}, page ${nodes}/${baseline}`);
    if (!restored) await reset();
    return s;
  }

  log(`page: ${pageUrl}`);

  // ---------- 2. open (baseline measured just before the opening click) + standard pass ----------
  // Start from a clean page: a dialog left open by an earlier run hides the trigger from role queries.
  if (a.pageUrl || (await modalCount())) await reset();
  await openForm(true);
  const baseline = R.baseline;
  log(`baseline page nodes: ${baseline}`);
  if (baseline < 10) log('WARNING: baseline looks too small -- the page may not have finished loading; restore checks may be unreliable');
  const initialFocus = await describeFocus(page);
  fs.writeFileSync(path.join(ev, '02-initial-focus.json'), JSON.stringify(initialFocus, null, 2));
  await step({ action: 'screenshot', file: '02-form-open.png' });
  await step({ action: 'aria', file: '03-aria.yml', selector: MODAL });
  await step({ action: 'axe', file: '04-axe.json', selector: MODAL });
  const info = await dialogInfo('05-axtree.json');
  R.dialog = { name: info.name, heading: info.heading, description: info.description, flags: info.tree.flags };
  log(`dialog: "${info.name}"`);
  const fields = await page.locator(MODAL).last().evaluate((dlg) => {
    const out = [];
    for (const el of dlg.querySelectorAll('input:not([type=hidden]), textarea, select')) {
      // Label lookup stays local: the field's own <label>, then aria-labelledby on the field or its combobox wrapper.
      // (Climbing to any [aria-labelledby] ancestor would hit the dialog itself.)
      const ids = (el.getAttribute('aria-labelledby') || el.closest('[role=combobox]')?.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean);
      let labelEl = (el.labels && el.labels[0]) || ids.map((id) => document.getElementById(id)).find(Boolean) || el.closest('label');
      const labelText = labelEl ? labelEl.textContent.trim().replace(/\s+/g, ' ') : '';
      const box = labelEl ? (labelEl.closest('[class*=input-box], [class*=form-group], [class*=field]') || labelEl.parentElement) : null;
      const visualRequired = !!(labelEl && (/\*/.test(labelEl.textContent) || /required/i.test(labelEl.className) || labelEl.querySelector('[class*=required]'))) ||
        !!(box && box.querySelector('[class*=label-required], [class*=required-indicator]'));
      out.push({
        label: labelText.replace(/\s*\*\s*$/, '') || el.getAttribute('aria-label') || '(no label found)', tag: el.tagName, disabled: el.disabled,
        visualRequired, ariaRequired: el.required || el.getAttribute('aria-required') === 'true',
        ariaInvalid: el.getAttribute('aria-invalid'), describedBy: el.getAttribute('aria-describedby'),
      });
    }
    return out;
  });
  fs.writeFileSync(path.join(ev, '06-fields.json'), JSON.stringify(fields, null, 2));
  if (a.narrator) {
    const tree = narrator('tree', info.name, '07-narrator-tree.json');
    fs.writeFileSync(path.join(ev, '07-narrator-tree.txt'), tree || '');
  }
  // Tab trace from the first focusable field (stops when focus cycles back), with Narrator reading per stop.
  const firstField = page.locator(MODAL).last().locator('input:not([disabled]):not([type=hidden]), textarea:not([disabled]), select:not([disabled])').filter({ visible: true }).first();
  if (await firstField.count()) await firstField.focus().catch(() => {});
  const tabs = [];
  const sig = (f) => `${f.tag}|${f.id}|${f.ariaLabel}|${f.text}|${f.rect && f.rect.x},${f.rect && f.rect.y}`;
  let f0 = await describeFocus(page);
  tabs.push({ stop: 0, focus: f0, narrator: narrator('focus', info.name) });
  for (let i = 1; i <= 20; i++) {
    await page.keyboard.press('Tab');
    await sleep(300);
    const f = await describeFocus(page);
    tabs.push({ stop: i, focus: f, narrator: narrator('focus', f.insideDialog ? info.name : null) });
    if (i > 1 && sig(f) === sig(f0)) break;
  }
  fs.writeFileSync(path.join(ev, '08-tab-trace.json'), JSON.stringify(tabs, null, 2));
  fs.writeFileSync(path.join(ev, '08-narrator-tab-transcript.txt'), tabs.map((t) => `${t.stop === 0 ? 'Start' : `Tab ${t.stop}`}: ${t.narrator || focusLabel(t.focus)}`).join('\n') + '\n');
  const shiftTabs = [];
  for (let i = 1; i <= 3; i++) { await page.keyboard.press('Shift+Tab'); await sleep(250); shiftTabs.push(await describeFocus(page)); }
  fs.writeFileSync(path.join(ev, '09-shift-tab.json'), JSON.stringify(shiftTabs, null, 2));
  R.tabs = tabs.map((t) => ({ stop: t.stop, narrator: t.narrator, focus: focusLabel(t.focus), zeroSize: t.focus.zeroSize, insideDialog: t.focus.insideDialog }));
  // close via Cancel
  const cancel = page.locator(MODAL).last().getByRole('button', { name: /^cancel$/i });
  if (await cancel.count()) { await cancel.first().click(); } else { await page.keyboard.press('Escape'); }
  await afterClose('cancel', baseline, triggerName);

  // ---------- 3. Escape on the dialog ----------
  await openForm();
  await page.keyboard.press('Escape');
  await afterClose('escape', baseline, triggerName);

  // ---------- 4. autocomplete popup ----------
  await openForm();
  const combo = page.locator(MODAL).last().locator('[role=combobox]').filter({ has: page.locator('input:not([disabled]), textarea:not([disabled])') }).first();
  if (await combo.count()) {
    const input = combo.locator('input, textarea').first();
    const comboName = (await combo.getAttribute('aria-labelledby').then((id) => id && page.locator(`[id="${id.split(' ')[0]}"]`).textContent()).catch(() => '')) || '';
    await input.click();
    await page.keyboard.press('a');
    await sleep(2500);
    await step({ action: 'screenshot', file: '10-autocomplete-open.png' });
    const popup = await combo.evaluate((c) => {
      const id = c.getAttribute('aria-controls') || c.querySelector('[aria-controls]')?.getAttribute('aria-controls');
      const target = id && document.getElementById(id);
      const dlg = c.closest('[role=dialog]');
      const live = target && target.closest('[aria-live],[role=status],[role=alert]');
      return {
        expanded: c.getAttribute('aria-expanded'), controls: id || null, targetExists: !!target,
        targetRole: target && target.getAttribute('role'), insideDialog: !!(target && dlg && dlg.contains(target)),
        options: target ? target.querySelectorAll('[role=option]').length : 0,
        text: target ? target.textContent.trim().replace(/\s+/g, ' ').slice(0, 80) : '', inLiveRegion: !!live,
      };
    });
    await page.keyboard.press('ArrowDown');
    await sleep(500);
    popup.activeDescendantAfterArrow = await combo.evaluate((c) => c.getAttribute('aria-activedescendant') || c.querySelector('[aria-activedescendant]')?.getAttribute('aria-activedescendant') || null);
    popup.narratorAfterArrow = narrator('focus', info.name);
    popup.comboName = comboName.trim();
    fs.writeFileSync(path.join(ev, '10-autocomplete.json'), JSON.stringify(popup, null, 2));
    R.autocomplete = popup;
    const before = await modalCount();
    await page.keyboard.press('Escape');
    const s = await afterClose('escape-in-autocomplete', baseline, triggerName, { popupWasOpen: popup.expanded === 'true' });
    s.closedWholeForm = s.modalsOpen < before;
    if (!s.closedWholeForm) {
      const c2 = page.locator(MODAL).last().getByRole('button', { name: /^cancel$/i });
      if (await c2.count()) { await c2.first().click(); await afterClose('cancel-after-autocomplete', baseline, triggerName); }
    }
  } else {
    log('no enabled autocomplete/combobox in the form -- skipped');
    const c2 = page.locator(MODAL).last().getByRole('button', { name: /^cancel$/i });
    if (await c2.count()) { await c2.first().click(); await sleep(1200); }
  }

  // ---------- 5. nested dialogs / popups ----------
  if (a.nested) {
    await openForm();
    const candidates = (await page.locator(MODAL).last().getByRole('button').evaluateAll((bs) => bs.map((b) => ({
      name: (b.getAttribute('aria-label') || b.textContent || '').trim().replace(/\s+/g, ' '), disabled: b.disabled || b.getAttribute('aria-disabled') === 'true',
    })))).filter((b) => b.name && NESTED_RX.test(b.name) && !SKIP_RX.test(b.name) && !DESTRUCTIVE.test(b.name));
    const seen = new Set();
    const list = candidates.filter((c) => !seen.has(c.name) && seen.add(c.name)).slice(0, a.maxNested);
    R.nestedCandidates = list;
    const c0 = page.locator(MODAL).last().getByRole('button', { name: /^cancel$/i });
    if (await c0.count()) { await c0.first().click(); await sleep(1200); }
    for (const [idx, c] of list.entries()) {
      if (c.disabled) { R.scenarios.push({ scenario: `nested: ${c.name}`, skipped: 'disabled until other fields are filled' }); continue; }
      await reset();
      await openForm();
      const before = await modalCount();
      await page.locator(MODAL).last().getByRole('button', { name: c.name, exact: true }).first().click().catch(() => {});
      await sleep(3500);
      const after = await modalCount();
      const nestedName = after > before ? (await dialogInfo(`11-nested-${idx}-axtree.json`)).name : '(no new modal dialog -- popup or inline panel)';
      const nestedFocus = await describeFocus(page);
      await step({ action: 'screenshot', file: `11-nested-${idx}.png` });
      await page.keyboard.press('Escape');
      await sleep(1500);
      const outerOpen = await modalCount();
      const focusBack = await describeFocus(page);
      const s = { scenario: `nested: ${c.name}`, nestedName, nestedInitialFocus: focusLabel(nestedFocus), escapeClosedOuterToo: outerOpen < before, focusAfterNestedEscape: focusLabel(focusBack), focusReturnedToNestedTrigger: isTrigger(focusBack, c.name) };
      log(`nested "${c.name}": opened "${nestedName}", escape closed outer too=${s.escapeClosedOuterToo}, focus back to trigger=${s.focusReturnedToNestedTrigger}`);
      if (outerOpen >= 1) {
        const c3 = page.locator(MODAL).last().getByRole('button', { name: /^cancel$/i });
        if (await c3.count()) await c3.first().click(); else await page.keyboard.press('Escape');
      }
      const close = await afterClose(`after-nested-${idx}`, baseline, triggerName);
      Object.assign(s, { pageRestoredAfterOuterClose: close.restored, pageNodes: close.pageNodes });
      R.scenarios.push(s);
    }
  }

  // ---------- 6. dependent fields: fill what enables them, then test them ----------
  if (a.fill) {
    // Tag every field with its position in the form (stable across re-opens; generated ids are not).
    const tagFields = () => page.locator(MODAL).last().evaluate((dlg) => {
      const out = [];
      dlg.querySelectorAll('input:not([type=hidden]):not([type=radio]):not([type=checkbox]), textarea, select').forEach((el, idx) => {
        el.setAttribute('data-a11y-field', String(idx));
        const r = el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) return;
        const combo = el.closest('[role=combobox]');
        const ids = (el.getAttribute('aria-labelledby') || (combo && combo.getAttribute('aria-labelledby')) || '').split(/\s+/).filter(Boolean);
        const lab = (el.labels && el.labels[0]) || ids.map((id) => document.getElementById(id)).find(Boolean);
        const label = (lab ? lab.textContent : el.getAttribute('aria-label') || '').replace(/\*/g, '').trim().replace(/\s+/g, ' ');
        // The calendar button can sit outside the field's wrapper: look a few levels up, then by label across the dialog.
        let cal = null;
        for (let p = el.parentElement, i = 0; p && p !== dlg && i < 5 && !cal; p = p.parentElement, i++) {
          cal = p.querySelector('button[aria-label*="calendar" i], button[aria-controls*="datepicker"]');
        }
        if (!cal && label) cal = [...dlg.querySelectorAll('button[aria-label*="calendar" i]')].find((b) => b.getAttribute('aria-label').toLowerCase().includes(label.toLowerCase()));
        out.push({
          idx, label, tag: el.tagName, type: el.type, value: el.value, combo: !!combo,
          disabled: el.disabled || el.getAttribute('aria-disabled') === 'true',
          required: el.required || el.getAttribute('aria-required') === 'true',
          date: !!cal || /\bdate\b/i.test(label), calendarButton: cal ? cal.getAttribute('aria-label') : null,
        });
      });
      return out;
    });
    const fieldLoc = (idx) => page.locator(MODAL).last().locator(`[data-a11y-field="${idx}"]`);
    const today = (() => { const d = new Date(); return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}/${d.getFullYear()}`; })();
    const sampleValue = (f) => (f.date ? today : f.type === 'number' ? '1' : f.type === 'email' ? 'a11y.test@example.com' : f.type === 'tel' ? '5555550100' : 'Accessibility test');
    const REAL_OPTION = (t) => t && !/^(no matches|no results|loading|show all|show matches)/i.test(t);
    async function popupInfo(loc) {
      return loc.evaluate((el) => {
        const c = el.closest('[role=combobox]') || el;
        const id = c.getAttribute('aria-controls') || el.getAttribute('aria-controls');
        const t = id && document.getElementById(id);
        const opts = t ? [...t.querySelectorAll('[role=option]')] : [];
        const dlg = el.closest('[role=dialog]');
        return {
          comboNamed: !!(c.getAttribute('aria-label') || c.getAttribute('aria-labelledby')), expanded: c.getAttribute('aria-expanded'), listId: id || null,
          popupRole: t ? t.getAttribute('role') : null, insideDialog: !!(t && dlg && dlg.contains(t)),
          options: opts.map((o) => o.textContent.trim().replace(/\s+/g, ' ')), selected: opts.findIndex((o) => o.getAttribute('aria-selected') === 'true'),
          activeDescendant: c.getAttribute('aria-activedescendant') || el.getAttribute('aria-activedescendant') || null,
        };
      }).catch(() => ({ options: [] }));
    }
    // Open a combobox popup; type seeds until it shows real options. Returns the seed used and the popup.
    async function openCombo(f, seeds) {
      const loc = fieldLoc(f.idx);
      await loc.click({ timeout: 5000 }).catch(() => loc.focus());
      await sleep(1500);
      for (const s of seeds) {
        if (s) { await page.keyboard.press('Control+a'); await page.keyboard.type(s, { delay: 80 }); await sleep(2500); }
        const p = await popupInfo(loc);
        if (p.listId && p.options.some(REAL_OPTION)) return { seed: s, popup: p };
      }
      return { seed: null, popup: await popupInfo(loc) };
    }
    // Fill a field. For a combobox, pick `want` (option text) or the first real option, by mouse: filling is setup, not the test.
    async function fillField(f, want) {
      const loc = fieldLoc(f.idx);
      if (f.combo) {
        const { seed, popup } = await openCombo(f, want ? [want.seed || ''] : ['', ...a.seeds]);
        const i = want ? popup.options.indexOf(want.option) : popup.options.findIndex(REAL_OPTION);
        if (!popup.listId || i < 0) return null;
        await page.locator(`[id="${popup.listId}"] [role=option]`).nth(i).click({ timeout: 5000 }).catch(() => {});
        await sleep(2000);
        const value = await loc.inputValue().catch(() => '');
        return value ? { idx: f.idx, combo: true, seed, option: popup.options[i] } : null;
      }
      const value = want ? want.value : sampleValue(f);
      await loc.click({ timeout: 5000 }).catch(() => loc.focus());
      await page.keyboard.press('Control+a');
      await page.keyboard.type(value, { delay: 40 });
      await page.keyboard.press('Tab');
      await sleep(1000);
      return (await loc.inputValue().catch(() => '')) ? { idx: f.idx, combo: false, value } : null;
    }
    // Press Save by keyboard: focusing it blurs any open dropdown, whose list would otherwise cover the button.
    async function pressSave() {
      const save = page.locator(MODAL).last().getByRole('button', { name: /^save$/i }).last();
      await save.focus();
      await sleep(800);
      await safePress(page, 'Enter', true);
    }
    async function replay(fills) { await tagFields(); for (const x of fills) await fillField({ idx: x.idx, combo: x.combo }, x); }

    const D = { prereqs: [], dependents: [], unreachable: [], escape: [], filledTabs: [] };
    R.dependent = D;
    await reset();
    await openForm();
    let fields = await tagFields();
    const initiallyDisabled = new Set(fields.filter((f) => f.disabled).map((f) => f.idx));
    if (!initiallyDisabled.size) log('no disabled fields in the form -- dependent-field pass not needed');
    else {
      // 6a. Fill enabled, empty fields in order until the disabled ones enable.
      const tried = new Set();
      for (let round = 0; round < 8 && fields.some((f) => f.disabled); round++) {
        const next = fields.find((f) => !f.disabled && !f.value && !tried.has(f.idx) && !initiallyDisabled.has(f.idx));
        if (!next) break;
        tried.add(next.idx);
        const res = await fillField(next);
        const after = await tagFields();
        const enabled = after.filter((g) => !g.disabled && fields.some((x) => x.idx === g.idx && x.disabled)).map((g) => g.label);
        if (res) D.prereqs.push({ ...res, label: next.label, enabled });
        log(`fill "${next.label}": ${res ? (res.option || res.value) : 'could not fill'}${enabled.length ? ` -> enabled ${enabled.join(', ')}` : ''}`);
        fields = after;
      }
      D.unreachable = fields.filter((f) => f.disabled).map((f) => f.label);
      const deps = fields.filter((f) => initiallyDisabled.has(f.idx) && !f.disabled);
      const enabledBy = (f) => (D.prereqs.find((p) => p.enabled.includes(f.label)) || {}).label || D.prereqs.map((p) => p.label).join(' + ');

      // 6b. Test each newly enabled field in the open form, filling it as part of the test.
      let n = 0;
      for (const f of deps) {
        n++;
        const t = { label: f.label, enabledBy: enabledBy(f), kind: f.combo ? 'dropdown' : f.date ? 'date' : 'text', required: f.required };
        const loc = fieldLoc(f.idx);
        if (f.combo) {
          const { seed, popup } = await openCombo(f, ['', ...a.seeds]);
          t.seed = seed;
          t.popup = popup;
          t.narratorOpen = narrator('focus', info.name);
          await step({ action: 'screenshot', file: `12-dep-${n}-open.png` });
          await page.keyboard.press('ArrowDown');
          await sleep(700);
          const p2 = await popupInfo(loc);
          t.selectedAfterArrow = p2.selected >= 0 ? p2.options[p2.selected] : null;
          t.activeDescendantAfterArrow = p2.activeDescendant;
          t.narratorAfterArrow = narrator('focus', info.name);
          await safePress(page, 'Enter');
          await sleep(2000);
          t.keyboardValue = await loc.inputValue().catch(() => '');
          // Keep a valid value for the later steps: blank or nothing picked -> pick the first real option.
          if (!t.keyboardValue || !REAL_OPTION(t.keyboardValue)) await fillField(f);
          t.fill = { idx: f.idx, combo: true, seed: seed || '', option: await loc.inputValue().catch(() => '') };
        } else if (f.date && f.calendarButton) {
          const btn = page.locator(MODAL).last().getByRole('button', { name: f.calendarButton, exact: true });
          await btn.focus().catch(() => {});
          await safePress(page, 'Enter');
          await sleep(1500);
          const controls = await btn.getAttribute('aria-controls').catch(() => null);
          const fc = await describeFocus(page);
          t.calendar = { focusOnOpen: focusLabel(fc), focusRole: fc.role, narratorOpen: narrator('focus', info.name) };
          await step({ action: 'screenshot', file: `12-dep-${n}-calendar.png` });
          if (controls) {
            await step({ action: 'axTree', file: `12-dep-${n}-calendar-axtree.json`, withinSelector: `[id="${controls}"]` }).catch(() => {});
            const tree = (() => { try { return readJson(`12-dep-${n}-calendar-axtree.json`).readingOrder; } catch { return []; } })();
            t.calendar.headerNames = tree.filter((r) => r.role === 'columnheader').map((r) => r.name);
            t.calendar.dayButtonsNamed = tree.filter((r) => r.role === 'button' && /\d/.test(r.name)).length;
          }
          const ad0 = await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('aria-activedescendant'));
          await page.keyboard.press('ArrowRight');
          await sleep(700);
          const fc2 = await describeFocus(page);
          const ad1 = await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('aria-activedescendant'));
          t.calendar.arrowMovesFocus = sig(fc2) !== sig(fc) || (ad1 && ad1 !== ad0);
          t.calendar.narratorAfterArrow = narrator('focus', info.name);
          await safePress(page, 'Enter');
          await sleep(1500);
          const fb = await describeFocus(page);
          t.calendar.focusAfterPick = focusLabel(fb);
          t.calendar.focusReturnedToButton = fb.ariaLabel === f.calendarButton;
          t.calendar.valueAfterPick = await loc.inputValue().catch(() => '');
          if (!t.calendar.valueAfterPick) await fillField(f);
          t.fill = { idx: f.idx, combo: false, value: await loc.inputValue().catch(() => '') || today };
        } else {
          const res = await fillField(f);
          await loc.focus().catch(() => {});
          t.narratorFocus = narrator('focus', info.name);
          t.fill = res;
        }
        log(`dependent "${f.label}" (${t.kind}, enabled by ${t.enabledBy}) tested`);
        D.dependents.push(t);
      }
      fields = await tagFields();

      // 6c. The filled form: screenshot, axe, AX tree, Narrator tree, Tab trace with Narrator per stop.
      await step({ action: 'screenshot', file: '13-filled-form.png' });
      await step({ action: 'axe', file: '13-filled-axe.json', selector: MODAL });
      await step({ action: 'axTree', file: '13-filled-axtree.json', withinSelector: MODAL });
      if (a.narrator) fs.writeFileSync(path.join(ev, '13-filled-narrator-tree.txt'), narrator('tree', info.name, '13-filled-narrator-tree.json') || '');
      const first = fields.find((f) => !f.disabled);
      if (first) await fieldLoc(first.idx).focus().catch(() => {});
      const s0 = await describeFocus(page);
      D.filledTabs.push({ stop: 0, focus: focusLabel(s0), narrator: narrator('focus', info.name), obscured: s0.obscured || s0.offscreen });
      for (let i = 1; i <= 25; i++) {
        await page.keyboard.press('Tab');
        await sleep(300);
        const fx = await describeFocus(page);
        D.filledTabs.push({ stop: i, focus: focusLabel(fx), narrator: narrator('focus', fx.insideDialog ? info.name : null), insideDialog: fx.insideDialog, obscured: fx.obscured || fx.offscreen });
        if (sig(fx) === sig(s0)) break;
      }
      fs.writeFileSync(path.join(ev, '13-filled-tab-transcript.txt'), D.filledTabs.map((x) => `${x.stop === 0 ? 'Start' : `Tab ${x.stop}`}: ${x.narrator || x.focus}`).join('\n') + '\n');
      const fills = [...D.prereqs, ...D.dependents.map((d) => d.fill).filter(Boolean)];

      // 6d. Escape inside each dependent popup: does it close only the popup, or the whole form?
      for (const d of D.dependents.filter((x) => x.kind === 'dropdown' || x.calendar)) {
        await reset();
        await openForm();
        await replay(D.prereqs);
        const cur = (await tagFields()).find((f) => f.idx === d.fill.idx);
        if (!cur || cur.disabled) continue;
        if (d.kind === 'dropdown') await openCombo(cur, [d.seed || '']);
        else { await page.locator(MODAL).last().getByRole('button', { name: cur.calendarButton, exact: true }).focus().catch(() => {}); await safePress(page, 'Enter'); await sleep(1500); }
        const before = await modalCount();
        await page.keyboard.press('Escape');
        await sleep(1500);
        const closedForm = (await modalCount()) < before;
        D.escape.push({ field: d.label, kind: d.kind, closedForm, focus: focusLabel(await describeFocus(page)) });
        log(`Escape in "${d.label}" ${d.kind === 'dropdown' ? 'list' : 'calendar'}: ${closedForm ? 'closed the WHOLE form' : 'closed only the popup'}`);
      }

      // 7. Validation with a required field left empty, then (optionally) a real save.
      const reqTarget = D.dependents.find((d) => d.required && d.fill) || D.prereqs.find((p) => fields.some((f) => f.idx === p.idx && f.required));
      if (a.validate && reqTarget) {
        await reset();
        await openForm();
        await replay(fills);
        const target = fieldLoc(reqTarget.fill ? reqTarget.fill.idx : reqTarget.idx);
        const tLabel = reqTarget.label;
        await target.click({ timeout: 5000 }).catch(() => target.focus());
        await page.keyboard.press('Control+a');
        await page.keyboard.press('Backspace');
        await sleep(1000);
        await page.keyboard.press('Tab'); // leave without Escape, which may close the form
        await sleep(1000);
        const before = await modalCount();
        await pressSave();
        await sleep(3500);
        const V = { field: tLabel };
        V.formClosed = (await modalCount()) < before;
        if (V.formClosed) log('WARNING: Save with a required field empty closed the form -- check whether data was saved');
        else {
          V.alerts = await page.locator(MODAL).last().locator('[role=alert], [aria-live=assertive]').evaluateAll((els) => els.map((e) => e.textContent.trim().replace(/\s+/g, ' ')).filter(Boolean));
          const fv = await describeFocus(page);
          V.focus = focusLabel(fv);
          // Linked fields can refill or clear each other, so judge the field the app reports: the focused field,
          // else the first aria-invalid one, else the one we cleared.
          const focusedField = await page.evaluate(() => { const e = document.activeElement; return !!(e && /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) && e.closest('[role=dialog]')); });
          const anyInvalid = page.locator(MODAL).last().locator('[aria-invalid=true]').first();
          const subject = focusedField ? page.locator(':focus') : (await anyInvalid.count()) ? anyInvalid : target;
          V.focusOnField = focusedField;
          Object.assign(V, await subject.evaluate((el) => {
            const txt = (ids) => (ids || '').split(/\s+/).filter(Boolean).map((id) => (document.getElementById(id) || {}).textContent || '').join(' ').trim();
            const combo = el.closest('[role=combobox]');
            const ids = (el.getAttribute('aria-labelledby') || (combo && combo.getAttribute('aria-labelledby')) || '').split(/\s+/).filter(Boolean);
            const lab = (el.labels && el.labels[0]) || ids.map((id) => document.getElementById(id)).find(Boolean);
            return {
              errorField: (lab ? lab.textContent : el.getAttribute('aria-label') || '').replace(/\*/g, '').trim(),
              ariaInvalid: el.getAttribute('aria-invalid'), errorMessage: txt(el.getAttribute('aria-errormessage')), describedBy: txt(el.getAttribute('aria-describedby')),
            };
          }));
          V.errorInDescribedBy = !!V.describedBy && /required|error|missing|invalid/i.test(V.describedBy);
          V.narrator = narrator('focus', info.name);
          await step({ action: 'screenshot', file: '14-validation.png' });
          await page.keyboard.press('Tab'); // close any popup that opened on focus
          await replay(fills); // refill everything: linked fields may have cleared each other
          await sleep(1500);
          const errLabel = V.errorField || tLabel;
          V.errorStillShownAfterFix = await page.locator(MODAL).last().evaluate((dlg, l) => [...dlg.querySelectorAll('[role=alert], [class*=error]')]
            .some((e) => e.getClientRects().length && e.textContent.includes(l)), errLabel).catch(() => false);
          if (a.allowSave) {
            const b2 = await modalCount();
            await pressSave();
            await sleep(6000);
            V.saved = (await modalCount()) < b2;
            V.focusAfterSave = focusLabel(await describeFocus(page));
            V.urlAfterSave = page.url();
            V.appHiddenAfterSave = await page.evaluate(() => !!document.querySelector('body > [aria-hidden=true]:not(script), app-root[aria-hidden=true]'));
            log(`saved: ${V.saved}, focus after save: ${V.focusAfterSave}`);
          } else {
            const c4 = page.locator(MODAL).last().getByRole('button', { name: /^cancel$/i });
            if (await c4.count()) { await c4.first().click(); await sleep(1500); }
          }
        }
        D.validation = V;
        fs.writeFileSync(path.join(ev, '14-validation.json'), JSON.stringify(V, null, 2));
      }
    }
    fs.writeFileSync(path.join(ev, '12-dependent-fields.json'), JSON.stringify(D, null, 2));
  }

  // ---------- leave the page clean ----------
  await reset();
  R.finalPageNodes = await pageNodes('99-page-final.json');

  // ---------- candidate findings ----------
  const axe = readJson('04-axe.json');
  for (const v of axe.violations) {
    const sev = { critical: 'Serious', serious: 'Serious', moderate: 'Moderate', minor: 'Minor' }[v.impact] || 'Moderate';
    const sc = (v.wcagTags.find((t) => /^wcag\d{3,4}$/.test(t)) || '').replace(/^wcag(\d)(\d)(\d+)$/, '$1.$2.$3');
    finding(sev, sc || '—', `${v.nodes.length} node(s): ${v.nodes[0] && v.nodes[0].target.join(' ')}`, `axe ${v.id}: ${v.help}`, 'See axe help: ' + v.helpUrl, '04-axe.json');
  }
  if (!initialFocus.insideDialog) finding('Serious', '2.4.3', 'Dialog on open', `Focus stays outside the dialog on open (${focusLabel(initialFocus)})`, 'Move focus into the dialog (heading or first field) when it opens', '02-initial-focus.json');
  else if (initialFocus.role === 'region' || initialFocus.tag === 'DIV') finding('Moderate', '2.4.3', 'Dialog on open', `Initial focus lands on a container (${focusLabel(initialFocus).slice(0, 80)}) instead of the heading or first field`, 'Focus the first field (or the heading) on open', '02-initial-focus.json');
  if (/show help content/i.test(R.dialog.name)) finding('Moderate', '2.4.6', 'Dialog name', `Dialog name includes the help button label: "${R.dialog.name}"`, 'Label the dialog by its heading only', '05-axtree.json');
  if ((R.dialog.description || '').length > 120) finding('Minor', '4.1.2', 'Dialog description', `aria-describedby points at the whole form (${R.dialog.description.length} chars read as the dialog description)`, 'Use a short description or none', '05-axtree.json');
  const fl = R.dialog.flags || {};
  if (fl.unnamed && fl.unnamed.length) finding('Moderate', '4.1.2', `${fl.unnamed.length} control(s): ${[...new Set(fl.unnamed)].join(', ')}`, 'Interactive element(s) with no accessible name (often combobox wrappers whose inner field is named)', 'Give each its own accessible name (aria-labelledby)', '05-axtree.json');
  for (const d of fl.duplicateNames || []) if (d.name) finding('Moderate', '2.4.6', `${d.count} × ${d.role} "${d.name}"`, 'Several controls share the same name, so screen-reader users cannot tell them apart', 'Make each name say what it acts on', '05-axtree.json');
  for (const n of fl.instructionAsName || []) finding('Moderate', '4.1.2', n, 'Accessible name is an instruction rather than a label', 'Name the control by purpose; keep state in ARIA', '05-axtree.json');
  const jargon = (info.tree.readingOrder || []).filter((r) => /^(button|link|textbox|combobox)$/.test(r.role) && /\bmodal\b|[A-Z]{4,}ACTION|^[A-Z0-9_]{8,}$/.test(r.name));
  for (const j of jargon) finding('Minor', '2.4.6', `${j.role} "${j.name}"`, 'Developer jargon / identifier used as the accessible name', 'Use plain words matching the visible label', '05-axtree.json');
  for (const f of fields.filter((x) => x.visualRequired && !x.ariaRequired)) finding('Serious', '1.3.1 / 3.3.2', `Field "${f.label}"`, 'Marked required visually (asterisk) but not exposed as required (no aria-required)', 'Add aria-required="true" / required', '06-fields.json');
  const zero = tabs.filter((t) => t.focus.zeroSize);
  if (zero.length) finding('Serious', '2.4.7', `${zero.length} tab stop(s)`, 'Keyboard focus rests on an element with no size, so no focus indicator is visible', 'Remove the stop from the tab order or make it visible', '08-tab-trace.json');
  const hidden = tabs.filter((t) => t.focus.obscured || t.focus.offscreen);
  if (hidden.length) finding('Moderate', '2.4.11', `${hidden.length} tab stop(s): ${hidden.slice(0, 3).map((t) => focusLabel(t.focus)).join('; ')}`, 'The focused element is entirely hidden (behind a fixed/sticky header or footer, or scrolled out of view)', 'Keep focused fields clear of the dialog\'s fixed header/footer (e.g. scroll-padding)', '08-tab-trace.json');
  const escaped = tabs.filter((t) => t.stop > 0 && t.focus.tag && t.focus.tag !== 'BODY' && !t.focus.insideDialog);
  if (escaped.length) finding('Serious', '2.4.3', 'Tab order', `Tab moves focus out of the modal dialog (${escaped.length} stop(s))`, 'Contain focus within the modal', '08-tab-trace.json');
  const lost = R.scenarios.filter((s) => s.focus && !s.focusReturned && s.modalsOpen === 0 && !/^after-nested|cancel-after/.test(s.scenario));
  if (lost.length) finding('Serious', '2.4.3', `Close paths: ${lost.map((s) => s.scenario).join(', ')}`, `After the form closes, focus goes to ${lost[0].focus} instead of the trigger "${triggerName}"`, 'Return focus to the triggering control on every close', '10-close paths (audit-summary.json)');
  const ac = R.scenarios.find((s) => s.scenario === 'escape-in-autocomplete');
  if (ac && ac.closedWholeForm && ac.popupWasOpen) finding('Serious', '2.1.1', `Autocomplete "${(R.autocomplete && R.autocomplete.comboName) || 'combobox'}"`, 'Escape with the suggestion popup open closes the whole form instead of only the popup; entered data is lost', 'Escape should close only the popup', '10-autocomplete.json');
  if (R.autocomplete) {
    const p = R.autocomplete;
    const problems = [];
    if (!p.targetExists) problems.push('aria-controls points to a missing element');
    if (p.targetExists && p.targetRole !== 'listbox') problems.push(`popup has role "${p.targetRole || 'none'}" instead of listbox`);
    if (p.targetExists && !p.insideDialog) problems.push('popup is rendered outside the aria-modal dialog (hidden from assistive tech)');
    // "No matches" legitimately has no options; only flag other text shown without option roles.
    if (p.targetExists && p.options === 0 && p.text && !/^no (matches|results)/i.test(p.text)) problems.push(`popup text "${p.text}" has no option roles`);
    if (!p.activeDescendantAfterArrow && p.options > 0) problems.push('ArrowDown sets no active option (aria-activedescendant)');
    if (problems.length) finding('Serious', '4.1.2', `Autocomplete "${p.comboName || 'combobox'}"`, problems.join('; '), 'Use the combobox/listbox pattern inside the dialog with aria-activedescendant', '10-autocomplete.json');
    if (p.text && !p.inLiveRegion) finding('Serious', '4.1.3', `Autocomplete "${p.comboName || 'combobox'}"`, `Status text "${p.text}" is not in a live region, so it is never announced`, 'Announce result counts / "No matches" via a live region', '10-autocomplete.json');
  }
  const broken = R.scenarios.filter((s) => s.restored === false);
  if (broken.length) finding('Critical', '4.1.2', 'Whole page after closing', `After: ${broken.map((s) => s.scenario).join(', ')} -- the page accessibility tree drops to ${broken[0].pageNodes}/${baseline} nodes (aria-hidden left on the app). The page is blank to screen readers until reload.`, 'Restore aria-hidden/inert per modal (LIFO) when stacked modals close', 'restore-*.json');
  for (const s of R.scenarios.filter((x) => x.scenario.startsWith('nested:') && !x.skipped)) {
    if (s.escapeClosedOuterToo) finding('Serious', '2.1.1', s.scenario, `Escape on "${s.nestedName}" also closed the outer form`, 'Escape should close only the topmost dialog', 'audit-summary.json');
    else if (!s.focusReturnedToNestedTrigger) finding('Serious', '2.4.3', s.scenario, `After closing "${s.nestedName}", focus goes to ${s.focusAfterNestedEscape} instead of its trigger`, 'Return focus to the control that opened the nested dialog', 'audit-summary.json');
  }
  const D = R.dependent;
  if (D) {
    const ev12 = '12-dependent-fields.json';
    const escClose = D.escape.filter((e) => e.closedForm);
    if (escClose.length) finding('Serious', '2.1.1', `Escape in: ${escClose.map((e) => `"${e.field}" ${e.kind === 'dropdown' ? 'list' : 'calendar'}`).join(', ')}`, 'Escape with the popup open closes the whole form instead of only the popup; everything entered is lost', 'Escape should close only the popup and return focus to its field', ev12);
    const drops = D.dependents.filter((d) => d.kind === 'dropdown' && d.popup);
    const dropProblems = drops.map((d) => {
      const p = [];
      if (d.popup.listId && !d.popup.insideDialog) p.push('popup rendered outside the aria-modal dialog');
      if (d.popup.listId && d.popup.popupRole !== 'listbox') p.push(`popup role "${d.popup.popupRole || 'none'}" instead of listbox`);
      if (!d.activeDescendantAfterArrow) p.push('ArrowDown sets no aria-activedescendant, so the highlighted option is not announced');
      if (!d.popup.comboNamed) p.push('combobox has no accessible name');
      return p.length ? `"${d.label}": ${p.join('; ')}` : null;
    }).filter(Boolean);
    if (dropProblems.length) finding('Serious', '4.1.2', `Dropdown(s) enabled by other fields (${drops.length})`, dropProblems.join(' | '), 'Use the combobox/listbox pattern inside the dialog; keep aria-activedescendant / aria-selected in sync with the highlighted option; name the combobox', ev12);
    const blank = drops.filter((d) => d.popup.options && d.popup.options[0] === '');
    if (blank.length) finding('Minor', '4.1.2', `Dropdown(s): ${blank.map((d) => `"${d.label}"`).join(', ')}`, 'The list starts with a blank, unnamed option', 'Remove the empty option or name it ("None")', ev12);
    for (const d of D.dependents.filter((x) => x.calendar)) {
      const c = d.calendar;
      if (!c.arrowMovesFocus || !/button|gridcell/.test(c.focusRole || '') && !/\d/.test(c.focusOnOpen)) finding('Serious', '4.1.2', `Calendar for "${d.label}"`, `On open, focus goes to ${c.focusOnOpen} (Narrator: "${c.narratorOpen || '—'}")${c.arrowMovesFocus ? '' : '; arrow keys move only the visual highlight, so the date is never announced'}`, 'Move focus to the active day (roving tabindex) or expose it with aria-activedescendant on a grid', ev12);
      const junk = (c.headerNames || []).filter((h) => /^\d+$/.test(h.trim()) || !h.trim());
      if (junk.length) finding('Moderate', '1.3.1', `Calendar for "${d.label}": weekday headers`, `Column headers are named ${junk.slice(0, 3).map((h) => `"${h}"`).join(', ')}… instead of weekday names`, 'Name the column headers Sunday, Monday, …', ev12);
      if (c.valueAfterPick && !c.focusReturnedToButton) finding('Moderate', '2.4.3', `Calendar for "${d.label}"`, `After picking a date, focus goes to ${c.focusAfterPick} instead of the calendar button`, 'Return focus to the calendar button (or the date field)', ev12);
    }
    const tabEsc = D.filledTabs.filter((x) => x.stop > 0 && x.insideDialog === false);
    if (tabEsc.length) finding('Serious', '2.4.3', 'Tab order (filled form)', `Tab leaves the modal dialog (${tabEsc.length} stop(s))`, 'Contain focus within the modal', '13-filled-tab-transcript.txt');
    if (D.unreachable.length) R.notes = [...(R.notes || []), `Fields still disabled after filling the others (not tested): ${D.unreachable.join(', ')}`];
    const V = D.validation;
    if (V && V.formClosed) finding('Serious', '3.3.1', `Save with "${V.field}" empty`, 'The form closed instead of showing a validation error -- check whether a record was saved', 'Block Save and identify the missing field', '14-validation.json');
    else if (V) {
      if (!V.alerts.length && !V.focusOnField) finding('Serious', '3.3.1', `Save with "${V.field}" empty`, 'No error is announced and focus does not move to the field, so screen-reader users are not told why Save did nothing', 'Announce the error (alert/live region) and move focus to the first invalid field', '14-validation.json');
      if (V.ariaInvalid !== 'true') finding('Moderate', '3.3.1', `Field "${V.errorField || V.field}" after a failed Save`, 'The field is not marked aria-invalid', 'Set aria-invalid="true" on invalid fields', '14-validation.json');
      if (!V.errorInDescribedBy) finding('Moderate', '3.3.1', `Field "${V.errorField || V.field}" after a failed Save`, `The error text is not in the field's description${V.errorMessage ? ' (only aria-errormessage, which Narrator does not read)' : ''}; Narrator receives "${V.narrator || '—'}"`, 'Reference the inline error with aria-describedby', '14-validation.json');
      if (V.errorStillShownAfterFix) finding('Minor', '3.3.1', `Field "${V.errorField || V.field}"`, 'The error message stays on screen after the field is filled again', 'Clear each error when its field becomes valid', '14-validation.json');
      if (V.saved && /page body/.test(V.focusAfterSave || '')) finding('Serious', '2.4.3', 'After Save', `Focus goes to ${V.focusAfterSave}${V.urlAfterSave && V.urlAfterSave !== pageUrl ? ' on the page the app navigates to' : ''}, with no cue for screen-reader users`, 'Move focus to the trigger, or to the new page\'s heading after navigation', '14-validation.json');
      if (V.saved && V.appHiddenAfterSave) finding('Critical', '4.1.2', 'Whole page after Save', 'aria-hidden is left on the app after the form saves and closes; the page is blank to screen readers', 'Restore aria-hidden/inert when the modal closes', '14-validation.json');
    }
  }
  R.findings.sort((x, y) => SEVERITY_ORDER[x.severity] - SEVERITY_ORDER[y.severity]);
  R.finishedAt = new Date().toISOString();
  fs.writeFileSync(path.join(reportDir, 'audit-summary.json'), JSON.stringify(R, null, 2));
  fs.writeFileSync(path.join(reportDir, 'report-draft.md'), draft(R, fields, axe));
  const counts = ['Critical', 'Serious', 'Moderate', 'Minor'].map((s) => `${s} ${R.findings.filter((f) => f.severity === s).length}`).join(', ');
  log(`done: ${R.findings.length} candidate findings (${counts}) -> ${path.join(reportDir, 'report-draft.md')}`);
  process.exit(0);
}

function draft(R, fields, axe) {
  const principle = (sc) => ({ 1: 'Perceivable', 2: 'Operable', 3: 'Understandable', 4: 'Robust' }[String(sc).trim()[0]] || 'Other');
  const counts = ['Critical', 'Serious', 'Moderate', 'Minor'].map((s) => `${s} — ${R.findings.filter((f) => f.severity === s).length}`).join(', ');
  const esc = (t) => String(t == null ? '' : t).replace(/\|/g, '\\|').replace(/\n/g, ' ');
  const lines = [];
  lines.push(`% WCAG 2.2 Accessibility Audit — ${R.dialog.heading || R.dialog.name || '<form>'} (incl. Windows Narrator pass)`);
  lines.push(`% ${R.story ? `User Story ${R.story}` : 'User Story <id>: <title>'}`);
  lines.push(`% Tested ${R.startedAt.slice(0, 10)} · <app> (<environment>)`, '');
  lines.push('> **DRAFT — generated by audit-form.js.** Verify every candidate finding against the evidence, add judgement (severity, wording, anything the script cannot see), fill the <placeholders>, then rename to report.md.', '');
  lines.push('## Executive Summary', '');
  lines.push(`- **User story:** ${R.story || '<id> — <title>'}`);
  lines.push(`- **UI path:** <record> → <tab/section> → "${R.triggerName}" → "${R.dialog.heading || R.dialog.name}" dialog`);
  lines.push(`- **Page used:** ${R.pageUrl}`);
  lines.push(R.dependent && R.dependent.validation && R.dependent.validation.saved
    ? '- **Data modified:** Yes — the completed form was saved (--allow-save); <describe the record created>'
    : `- **Data modified:** None — never saved${R.dependent && R.dependent.validation ? ' (one Save with a required field empty, blocked by validation)' : ''}; <confirm>`);
  lines.push('- **WCAG version / target:** WCAG 2.2, Level AA');
  lines.push('- **Method:** scoped axe-core; keyboard/focus traces; Chromium accessibility tree; Windows Narrator pass via UI Automation; close-path matrix with focus-return and page-restore checks');
  lines.push(`- **Overall verdict:** ${R.findings.some((f) => /^[1-4]\./.test(f.sc)) ? 'Partially Conformant — Level AA failures found' : 'No AA failures found in the checks performed'}`, '');
  lines.push(`**Candidate findings by severity:** ${counts} (${R.findings.length} total). axe-core: ${axe.violationCount} violation(s), ${axe.incompleteCount} needs-review.`, '');
  lines.push('## Narrator (UI Automation) transcripts', '');
  lines.push('**Tabbing through the dialog**', '', '| Stop | Narrator receives |', '|---|---|');
  for (const t of R.tabs) lines.push(`| ${t.stop === 0 ? 'Start' : `Tab ${t.stop}`} | ${esc(t.narrator || t.focus)}${t.zeroSize ? ' (zero-size stop)' : ''}${t.insideDialog === false ? ' (outside dialog)' : ''} |`);
  lines.push('', '**Close paths**', '', '| Close path | Focus goes to | Back to trigger? | Page restored for screen readers? |', '|---|---|---|---|');
  for (const s of R.scenarios.filter((x) => x.pageNodes !== undefined && !x.scenario.startsWith('nested:'))) lines.push(`| ${s.scenario} | ${esc(s.narrator || s.focus)} | ${s.focusReturned ? 'Yes' : 'No'} | ${s.restored ? 'Yes' : '**No**'} (${s.pageNodes}/${s.baseline}) |`);
  const nested = R.scenarios.filter((x) => x.scenario.startsWith('nested:'));
  if (nested.length) {
    lines.push('', '**Nested dialogs / popups**', '', '| Control | Opens | Escape closes only it? | Focus after | Page restored after closing the form? |', '|---|---|---|---|---|');
    for (const s of nested) lines.push(s.skipped ? `| ${esc(s.scenario.slice(8))} | — | — | — | skipped: ${s.skipped} |` : `| ${esc(s.scenario.slice(8))} | ${esc(s.nestedName)} | ${s.escapeClosedOuterToo ? '**No** (outer closed too)' : 'Yes'} | ${esc(s.focusAfterNestedEscape)} | ${s.pageRestoredAfterOuterClose ? 'Yes' : '**No**'} (${s.pageNodes}/${R.baseline}) |`);
  }
  const D = R.dependent;
  if (D && (D.prereqs.length || D.dependents.length)) {
    lines.push('', '**Fields enabled by other fields** (filled automatically, then tested)', '');
    lines.push(`Filled first: ${D.prereqs.map((p) => `"${p.label}" = ${esc(p.option || p.value)}${p.enabled.length ? ` (enabled ${p.enabled.join(', ')})` : ''}`).join('; ') || '—'}`, '');
    lines.push('| Field | Type | Enabled by | What was checked | Narrator receives | Escape in popup |', '|---|---|---|---|---|---|');
    for (const d of D.dependents) {
      const e = D.escape.find((x) => x.field === d.label);
      const checked = d.kind === 'dropdown'
        ? `list: ${d.popup.options.length} options${d.popup.options[0] === '' ? ' (blank first)' : ''}, ${d.popup.insideDialog ? 'inside' : 'outside'} dialog, role ${d.popup.popupRole || 'none'}; ArrowDown → aria-activedescendant ${d.activeDescendantAfterArrow ? 'set' : 'not set'}; Enter picked "${d.keyboardValue || '(nothing)'}"`
        : d.calendar ? `calendar: focus on open ${d.calendar.focusOnOpen}; arrow keys ${d.calendar.arrowMovesFocus ? 'move focus' : 'move only the highlight'}; weekday headers ${(d.calendar.headerNames || []).slice(0, 2).join(', ') || '—'}…; after pick focus → ${d.calendar.focusAfterPick}`
          : `filled "${d.fill && d.fill.value}"`;
      const narr = d.kind === 'dropdown' ? `${d.narratorOpen || '—'} → ${d.narratorAfterArrow || '—'}` : d.calendar ? `${d.calendar.narratorOpen || '—'} → ${d.calendar.narratorAfterArrow || '—'}` : d.narratorFocus || '—';
      lines.push(`| ${esc(d.label)} | ${d.kind}${d.required ? ', required' : ''} | ${esc(d.enabledBy)} | ${esc(checked)} | ${esc(narr)} | ${e ? (e.closedForm ? '**closes whole form**' : 'closes popup only') : '—'} |`);
    }
    if (D.unreachable.length) lines.push('', `Still disabled after filling (not tested): ${D.unreachable.join(', ')}`);
    if (D.filledTabs.length) {
      lines.push('', '**Tabbing through the filled form**', '', '| Stop | Narrator receives |', '|---|---|');
      for (const t of D.filledTabs) lines.push(`| ${t.stop === 0 ? 'Start' : `Tab ${t.stop}`} | ${esc(t.narrator || t.focus)}${t.insideDialog === false ? ' (outside dialog)' : ''} |`);
    }
    const V = D.validation;
    if (V) {
      lines.push('', '**Validation** (Save with a required field empty)', '');
      lines.push(V.formClosed ? `- Cleared "${V.field}" and pressed Save: **the form closed** — check whether data was saved.`
        : `- Cleared "${V.field}" and pressed Save: form stayed open${V.errorField && V.errorField !== V.field ? ` (the error points at "${V.errorField}" — linked fields)` : ''}. Announced: ${V.alerts.length ? V.alerts.map((x) => `"${esc(x)}"`).join(', ') : '**nothing**'}. Focus → ${V.focus}. aria-invalid: ${V.ariaInvalid || 'not set'}. Error in description: ${V.errorInDescribedBy ? 'yes' : 'no'}. Narrator on the field: "${esc(V.narrator || '—')}". Error still shown after re-filling: ${V.errorStillShownAfterFix ? 'yes' : 'no'}.`);
      if (V.saved !== undefined) lines.push(`- Real save (--allow-save): ${V.saved ? 'saved' : 'did not save'}; focus after → ${V.focusAfterSave}; URL after → ${V.urlAfterSave}.`);
    }
  }
  if (R.notes && R.notes.length) lines.push('', '**Needs a human look**', '', ...R.notes.map((n) => `- ${n}`));
  lines.push('', '## Candidate Findings by WCAG Principle', '');
  for (const p of ['Perceivable', 'Operable', 'Understandable', 'Robust', 'Other']) {
    const fs_ = R.findings.filter((f) => principle(f.sc) === p);
    if (!fs_.length) continue;
    lines.push(`### ${p}`, '', '| WCAG SC | Severity | Element | Observation | Recommendation |', '|---|---|---|---|---|');
    for (const f of fs_) lines.push(`| ${esc(f.sc)} | ${f.severity} | ${esc(f.element)} | ${esc(f.observation)} | ${esc(f.recommendation)} |`);
    lines.push('');
  }
  lines.push('## What Works Well', '');
  const good = [];
  if (R.dialog.name && !/show help content/i.test(R.dialog.name)) good.push(`Dialog is named "${R.dialog.name}".`);
  if (R.tabs.every((t) => t.stop === 0 || t.insideDialog !== false)) good.push('Focus stays inside the dialog while it is open.');
  const ret = R.scenarios.filter((s) => s.focusReturned);
  if (ret.length) good.push(`Focus returns to the trigger after: ${ret.map((s) => s.scenario).join(', ')}.`);
  const req = fields.filter((f) => f.ariaRequired);
  if (req.length) good.push(`Required exposed for: ${req.map((f) => f.label).join(', ')}.`);
  if (!axe.violationCount) good.push('axe-core: 0 violations in the dialog.');
  if (R.scenarios.filter((s) => s.restored !== undefined).every((s) => s.restored)) good.push('The page is restored for screen readers after every close path.');
  good.forEach((g) => lines.push(`- ${g}`));
  lines.push('- <add verified positives>', '');
  lines.push('## Methodology & Scope', '');
  lines.push('- **Automated:** axe-core scoped to the dialog (WCAG 2.0/2.1/2.2 A/AA). Needs-review items: <manual verdicts>.');
  lines.push('- **Scripted manual checks:** audit-form.js — initial focus, Tab/Shift+Tab traces, Cancel/Escape/autocomplete/nested close paths, focus return, page restore, required markers vs aria-required.');
  lines.push('- **Narrator:** uia-narrator.ps1 (UI Automation — what Narrator receives).');
  const notTested = ['listening to Narrator itself (listen-along: Ctrl+Win+Enter, Tab through, Escape)'];
  if (!(R.dependent && R.dependent.validation)) notTested.push('validation (no required field to clear, or --no-validate)');
  if (!(R.dependent && R.dependent.validation && R.dependent.validation.saved !== undefined)) notTested.push('a successful save (run with --allow-save in a test environment to cover it)');
  if (R.dependent && R.dependent.unreachable.length) notTested.push(`fields still disabled after filling: ${R.dependent.unreachable.join(', ')}`);
  lines.push(`- **Not tested:** ${[...notTested, 'zoom/reflow', 'NVDA/JAWS', '<other>'].join('; ')}.`, '');
  lines.push('## Appendix: Evidence', '', 'All artifacts are in `evidence/`: 00 open steps, 01 page baseline, 02 initial focus + screenshot, 03 aria, 04 axe, 05 AX tree, 06 fields, 07 Narrator tree, 08 tab trace + Narrator transcript, 09 shift-tab, 10 autocomplete, 11 nested, restore-*.json per close path. Raw results: `audit-summary.json`.', '');
  return lines.join('\n');
}

main().catch((e) => { console.error(`[audit] FAILED: ${e.message.split('\n')[0]}`); process.exit(1); });
