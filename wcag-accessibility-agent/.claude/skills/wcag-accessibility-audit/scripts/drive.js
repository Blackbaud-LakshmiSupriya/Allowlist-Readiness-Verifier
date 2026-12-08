#!/usr/bin/env node
/**
 * Drive an already-running browser (started by launch-browser.js) over CDP
 * with a batch of steps, then disconnect WITHOUT closing it. Run it as many
 * times as needed: the page state persists between runs, so you can explore,
 * look at the output, and decide the next batch.
 *
 * Usage:
 *   node drive.js --steps steps.json --out <dir> [--port 9222] [--page <url-substring>]
 *
 * Relative "file" values in steps are written under --out (created if missing).
 * Use Windows-style or relative paths in steps files: a Git-Bash path like
 * /c/Users/... inside JSON is NOT translated and resolves to C:\c\Users\...
 *
 * Steps (JSON array of objects, run in order; a failed step is reported and
 * the batch continues, exit code is 1 if any step failed):
 *   {"action":"status"}                                  print URL + title
 *   {"action":"goto","url":"..."}
 *   {"action":"click","role":"button","name":"Edit","exact":true,"nth":0|"last":true}
 *   {"action":"clickText","text":"..."}
 *   {"action":"press","key":"Tab","times":3}
 *   {"action":"type","text":"Smith","delay":80}          type into the focused field, key by key (fires autocomplete)
 *   {"action":"waitFor","role":"tab","name":"Recognition"} | {"selector":"..."} | {"text":"..."}  (+ "timeout")
 *   {"action":"sleep","ms":1000}
 *   {"action":"screenshot","file":"01.png","full":true}
 *   {"action":"aria","file":"tree.yml","selector":"[role=dialog]","last":true}   Playwright aria snapshot
 *   {"action":"axe","file":"axe.json","selector":"[role=dialog]","last":true,"tags":[...]}
 *   {"action":"axTree","file":"ax.json","roles":["checkbox","button"],"withinSelector":"[role=dialog]"}
 *        Chromium's REAL accessibility tree (what the OS screen-reader API receives)
 *   {"action":"focus","file":"focus.json"}                describe document.activeElement
 *   {"action":"inspect","selector":"...","file":"x.json"} ARIA wiring (aria-*, describedby targets, enclosing live region)
 *   {"action":"tabTrace","file":"tabs.json","count":15,"shift":false}
 *
 * Safety: clicks whose target name looks like it commits or destroys data
 * (Save, Submit, Delete, Apply, Reset, Post, ...) are refused unless the step
 * sets "allowDestructive": true. Audits should observe, not change records.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const DESTRUCTIVE = /^\s*(save|submit|delete|remove|apply|reset|post|send|confirm|finish|approve|archive|merge|pay|process|update|done|ok)\b/i;
const DEFAULT_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

function parseArgs(argv) {
  const a = { port: 9222, out: 'results' };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    const v = () => argv[++i];
    if (k === '--steps') a.steps = v();
    else if (k === '--out') a.out = v();
    else if (k === '--port') a.port = parseInt(v(), 10);
    else if (k === '--page') a.page = v();
    else if (k === '--help' || k === '-h') { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0]); process.exit(0); }
    else { console.error(`Unknown argument: ${k}`); process.exit(1); }
  }
  if (!a.steps) { console.error('--steps <file> is required'); process.exit(1); }
  return a;
}

function locatorFor(page, step) {
  let loc;
  if (step.role) loc = page.getByRole(step.role, step.name !== undefined ? { name: step.name, exact: !!step.exact } : {});
  else if (step.selector) loc = page.locator(step.selector);
  else if (step.text) loc = page.getByText(step.text, { exact: !!step.exact });
  else throw new Error('step needs role, selector, or text');
  // Responsive apps keep hidden duplicates of nav items and dialogs; act on what the user can see.
  if (!step.includeHidden) loc = loc.filter({ visible: true });
  if (step.last) return loc.last();
  if (step.nth !== undefined) return loc.nth(step.nth);
  return loc;
}

function scopeLocator(page, step) {
  if (!step.selector) return null;
  // No visibility filter here: dialog wrappers are often box-less (display: contents / fixed children)
  // and Playwright would never treat them as visible. The last match is the topmost dialog.
  const loc = page.locator(step.selector);
  return step.last !== false ? loc.last() : loc.first();
}

function guard(step, label) {
  if (!step.allowDestructive && label && DESTRUCTIVE.test(label)) {
    throw new Error(`Refusing to click "${label}" (looks like it commits/destroys data). Set "allowDestructive": true only if the user explicitly asked for it.`);
  }
}

// Enter / Space activate whatever has focus, so the click guard must apply to them too:
// a menu that opens with focus on "Delete picture" must never receive Enter.
async function safePress(page, key, allowDestructive) {
  if (!allowDestructive && /^(Enter|Space|\s|Numpad ?Enter)$/i.test(key.replace(/^.*\+/, ''))) {
    const label = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return '';
      return (el.getAttribute('aria-label') || el.innerText || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 80);
    }).catch(() => '');
    if (label && DESTRUCTIVE.test(label)) {
      throw new Error(`Refusing to press ${key} on "${label}" (looks like it commits/destroys data). Set "allowDestructive": true only if the user explicitly asked for it.`);
    }
  }
  await page.keyboard.press(key);
}

async function pickPage(browser, match) {
  const pages = browser.contexts().flatMap((c) => c.pages()).filter((p) => !p.url().startsWith('devtools://'));
  if (!pages.length) throw new Error('No open pages in the connected browser.');
  if (match) {
    const hit = pages.find((p) => p.url().includes(match));
    if (!hit) throw new Error(`No page URL contains "${match}". Open: ${pages.map((p) => p.url()).join(', ')}`);
    return hit;
  }
  return pages[pages.length - 1];
}

async function describeFocus(page) {
  return page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return { tag: el ? el.tagName : null, note: 'focus is on <body> (nothing focused)' };
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    // 2.4.11 Focus Not Obscured: is the focused element entirely covered by something fixed/sticky
    // (header, footer, toast, non-modal panel)? Sample its centre and corners inside the viewport.
    const pinned = (n) => { for (let p = n; p && p !== document.documentElement; p = p.parentElement) { if (/^(fixed|sticky)$/.test(getComputedStyle(p).position)) return p; } return null; };
    const pts = [[r.left + r.width / 2, r.top + r.height / 2], [r.left + 2, r.top + 2], [r.right - 2, r.bottom - 2]]
      .filter(([x, y]) => x >= 0 && y >= 0 && x < innerWidth && y < innerHeight);
    const coveredAt = ([x, y]) => {
      const t = document.elementFromPoint(x, y);
      if (!t || el.contains(t) || t.contains(el)) return false;
      const p = pinned(t);
      return !!p && !p.contains(el);
    };
    const hasSize = r.width >= 1 && r.height >= 1;
    return {
      tag: el.tagName,
      role: el.getAttribute('role'),
      ariaLabel: el.getAttribute('aria-label'),
      labelledBy: el.getAttribute('aria-labelledby'),
      text: (el.innerText || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 100),
      id: el.id || null,
      tabIndex: el.tabIndex,
      rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
      zeroSize: !hasSize,
      offscreen: hasSize && pts.length === 0,
      obscured: hasSize && pts.length > 0 && pts.every(coveredAt),
      outline: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`,
      boxShadow: cs.boxShadow,
      insideDialog: !!el.closest('[role=dialog],[role=alertdialog],dialog'),
    };
  });
}

async function run(page, step, outDir) {
  const file = step.file ? path.resolve(outDir, step.file) : null;
  switch (step.action) {
    case 'status':
      return `${page.url()} | ${await page.title()}`;
    case 'goto':
      await page.goto(step.url, { waitUntil: 'domcontentloaded', timeout: step.timeout || 60000 });
      return;
    case 'click': {
      const loc = locatorFor(page, step);
      // Icon buttons have no innerText; their aria-label is what says "Delete".
      guard(step, step.name || (await loc.first().evaluate((el) => el.getAttribute('aria-label') || el.innerText || el.value || '').catch(() => '')));
      await loc.click({ timeout: step.timeout || 15000 });
      return;
    }
    case 'clickText':
      guard(step, step.text);
      await page.getByText(step.text, { exact: !!step.exact }).first().click({ timeout: step.timeout || 15000 });
      return;
    case 'press':
      for (let i = 0; i < (step.times || 1); i++) await safePress(page, step.key, step.allowDestructive);
      return;
    case 'type':
      await page.keyboard.type(step.text, { delay: step.delay ?? 50 });
      return;
    case 'waitFor':
      await locatorFor(page, step).first().waitFor({ state: 'visible', timeout: step.timeout || 30000 });
      return;
    case 'sleep':
      await page.waitForTimeout(step.ms || 1000);
      return;
    case 'screenshot':
      try {
        await page.screenshot({ path: file, fullPage: !!step.full, timeout: step.timeout || 10000 });
        return file;
      } catch (e) {
        // Playwright waits for web fonts/stable frames; some SPA dialogs never settle. Raw CDP capture doesn't wait.
        const cdp = await page.context().newCDPSession(page);
        const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!step.full });
        fs.writeFileSync(file, Buffer.from(data, 'base64'));
        return `${file} (via CDP fallback)`;
      }
    case 'aria': {
      const loc = step.selector ? scopeLocator(page, step) : page.locator('body');
      fs.writeFileSync(file, await loc.ariaSnapshot());
      return file;
    }
    case 'axe': {
      const src = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
      await page.addScriptTag({ content: src });
      const tags = step.tags || DEFAULT_TAGS;
      const res = step.selector
        ? await page.evaluate(([el, t]) => window.axe.run(el, { runOnly: { type: 'tag', values: t } }), [await scopeLocator(page, step).elementHandle(), tags])
        : await page.evaluate((t) => window.axe.run(document, { runOnly: { type: 'tag', values: t } }), tags);
      const shape = (list) => list.map((v) => ({
        id: v.id, impact: v.impact, help: v.help, helpUrl: v.helpUrl,
        wcagTags: v.tags.filter((t) => /^wcag\d/.test(t)),
        nodes: v.nodes.map((n) => ({ target: n.target, html: n.html.slice(0, 300), failureSummary: n.failureSummary })),
      }));
      const summary = {
        url: page.url(), scope: step.selector || 'document', axeVersion: res.testEngine.version, tags,
        violationCount: res.violations.length, incompleteCount: res.incomplete.length, passCount: res.passes.length,
        violations: shape(res.violations),
        incomplete: shape(res.incomplete), // needs manual review -- keep node targets so they can be followed up
      };
      fs.writeFileSync(file, JSON.stringify(summary, null, 2));
      return `${summary.violationCount} violations, ${summary.incompleteCount} need review -> ${file}`;
    }
    case 'axTree': {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Accessibility.enable');
      const { nodes: all } = await cdp.send('Accessibility.getFullAXTree');
      const byId = new Map(all.map((n) => [n.nodeId, n]));
      let start = all.find((n) => !n.parentId) || all[0];
      if (step.withinSelector) {
        const backendId = await backendNodeId(cdp, scopeLocator(page, { selector: step.withinSelector, last: step.last }));
        start = all.find((n) => n.backendDOMNodeId === backendId);
        if (!start) throw new Error(`No accessibility node for ${step.withinSelector}`);
      }
      // Depth-first walk = the order a screen reader's virtual cursor reads in.
      const nodes = [];
      const seen = new Set();
      const walk = (id) => { const n = byId.get(id); if (!n || seen.has(id)) return; seen.add(id); nodes.push(n); (n.childIds || []).forEach(walk); };
      walk(start.nodeId);
      const nameOf = (n) => (n && n.name ? n.name.value : '');
      const rows = nodes
        .filter((n) => !n.ignored && n.role && (!step.roles || step.roles.includes(n.role.value)))
        .filter((n) => n.role.value !== 'InlineTextBox')
        // Text that merely repeats its parent's name (a button's label, a heading's text) is noise here.
        .filter((n) => n.role.value !== 'StaticText' || nameOf(n) !== nameOf(byId.get(n.parentId)))
        .map((n) => ({
          role: n.role.value,
          name: n.name ? n.name.value : '',
          description: n.description ? n.description.value : undefined,
          value: n.value ? n.value.value : undefined,
          states: (n.properties || []).filter((p) => ['checked', 'expanded', 'selected', 'disabled', 'required', 'invalid', 'focusable', 'modal'].includes(p.name))
            .map((p) => `${p.name}=${p.value && p.value.value}`),
        }))
        .filter((r) => step.roles || r.name || !['generic', 'none', 'StaticText', 'InlineTextBox'].includes(r.role));
      const INTERACTIVE = new Set(['button', 'link', 'checkbox', 'radio', 'textbox', 'combobox', 'listbox', 'option', 'menuitem', 'tab', 'switch', 'slider', 'spinbutton', 'searchbox']);
      const counts = {};
      rows.filter((r) => INTERACTIVE.has(r.role)).forEach((r) => { const k = `${r.role}|${r.name}`; counts[k] = (counts[k] || 0) + 1; });
      const flags = {
        unnamed: rows.filter((r) => INTERACTIVE.has(r.role) && !r.name.trim()).map((r) => r.role),
        duplicateNames: Object.entries(counts).filter(([, c]) => c > 1).map(([k, c]) => ({ role: k.split('|')[0], name: k.split('|').slice(1).join('|'), count: c })),
        instructionAsName: rows.filter((r) => INTERACTIVE.has(r.role) && /\b(press|click|tap|toggle|use arrow)\b/i.test(r.name)).map((r) => `${r.role}: ${r.name}`),
      };
      fs.writeFileSync(file, JSON.stringify({ scope: step.withinSelector || 'document', readingOrder: rows, flags }, null, 2));
      const flagNote = [flags.unnamed.length && `${flags.unnamed.length} unnamed`, flags.duplicateNames.length && `${flags.duplicateNames.length} duplicate-name groups`, flags.instructionAsName.length && `${flags.instructionAsName.length} instruction-as-name`].filter(Boolean).join(', ');
      return `${rows.length} nodes${flagNote ? ` (FLAGS: ${flagNote})` : ''} -> ${file}`;
    }
    case 'inspect': {
      // ARIA wiring of matching elements: labels/descriptions they point to, and any live region that would announce them.
      const info = await locatorFor(page, step).evaluateAll((els) => els.slice(0, 10).map((el) => {
        const attrs = {};
        for (const a of el.attributes) if (/^(aria-|role$|id$|required$|tabindex$|for$)/.test(a.name)) attrs[a.name] = a.value;
        const refText = (ids) => (ids || '').split(/\s+/).filter(Boolean).map((id) => { const t = document.getElementById(id); return t ? `${id}: ${t.textContent.trim().slice(0, 80)}` : `${id}: (missing)`; });
        const live = el.closest('[aria-live],[role=alert],[role=status],[role=log]');
        return {
          tag: el.tagName, text: el.textContent.trim().replace(/\s+/g, ' ').slice(0, 100), attrs,
          describedBy: refText(el.getAttribute('aria-describedby')), labelledBy: refText(el.getAttribute('aria-labelledby')),
          liveRegion: live ? { tag: live.tagName, role: live.getAttribute('role'), ariaLive: live.getAttribute('aria-live') } : null,
        };
      }));
      if (file) fs.writeFileSync(file, JSON.stringify(info, null, 2));
      return JSON.stringify(info);
    }
    case 'focus': {
      const info = await describeFocus(page);
      if (file) fs.writeFileSync(file, JSON.stringify(info, null, 2));
      return JSON.stringify(info);
    }
    case 'tabTrace': {
      const trace = [];
      for (let i = 0; i < (step.count || 15); i++) {
        await page.keyboard.press(step.shift ? 'Shift+Tab' : 'Tab');
        trace.push({ stop: i + 1, ...(await describeFocus(page)) });
      }
      fs.writeFileSync(file, JSON.stringify(trace, null, 2));
      return `${trace.length} stops -> ${file}`;
    }
    default:
      throw new Error(`Unknown action: ${step.action}`);
  }
}

// Map a Playwright locator to a CDP backend node id via a temporary marker attribute.
async function backendNodeId(cdp, locator) {
  const marker = `wcag-${Date.now()}`;
  await locator.evaluate((el, m) => el.setAttribute('data-wcag-marker', m), marker);
  try {
    const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
    const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: `[data-wcag-marker="${marker}"]` });
    const { node } = await cdp.send('DOM.describeNode', { nodeId });
    return node.backendNodeId;
  } finally {
    await locator.evaluate((el) => el.removeAttribute('data-wcag-marker'));
  }
}

async function main() {
  const a = parseArgs(process.argv);
  const steps = JSON.parse(fs.readFileSync(a.steps, 'utf8'));
  const outDir = path.resolve(a.out);
  fs.mkdirSync(outDir, { recursive: true });

  const browser = await chromium.connectOverCDP(`http://127.0.0.1:${a.port}`);
  const page = await pickPage(browser, a.page);

  let failed = 0;
  for (const step of steps) {
    try {
      const note = await run(page, step, outDir);
      console.log(`OK   ${step.action}${step.name ? ` "${step.name}"` : ''}${note ? `  ${note}` : ''}`);
    } catch (e) {
      failed++;
      console.log(`FAIL ${step.action}${step.name ? ` "${step.name}"` : ''}  ${e.message.split('\n')[0]}`);
    }
  }
  // Exit without browser.close(): on a CDP connection that can shut down the user-visible window.
  process.exit(failed ? 1 : 0);
}

if (require.main === module) main().catch((e) => { console.error(e.message); process.exit(1); });

module.exports = { run, pickPage, describeFocus, locatorFor, guard, safePress, DESTRUCTIVE };
