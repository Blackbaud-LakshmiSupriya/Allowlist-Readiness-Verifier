#!/usr/bin/env node
/**
 * One-command audit of a read-only "view form" / record section (tiles, summary panels, a tab's
 * content with label/value pairs, expand/collapse sections, Edit/Refresh buttons, links).
 * Writes evidence + report-draft.md with candidate findings.
 *
 * Usage:
 *   node audit-view.js --out <report dir> [--page-url <url>] [--open steps.json]
 *                      [--scope "<region/tabpanel accessible name>" | --scope-selector "<css>"]
 *                      [--story "<id>: <title>"] [--no-narrator] [--port 9222]
 *   Default scope: the visible tab panel, else <main>.
 *
 * Checks: heading structure (skipped levels, empty headings, headings that are links to "#"); named
 * regions; label/value structure (description lists); scoped axe and accessibility-tree name flags
 * (duplicate "Edit"/"Refresh" names, unnamed controls, images without text); links with the same text
 * but different targets; text cut off with an ellipsis and no way to read it; status icons hidden from
 * assistive tech; Narrator scan-mode reading; Tab order through the section with a Narrator reading per
 * stop; expand/collapse buttons (aria-expanded toggles with Enter). Read-only: Edit buttons are never
 * activated; a collapsed section is re-expanded.
 */
const C = require('./audit-common');
const { safePress } = require('./drive');

async function main() {
  const a = C.parseArgs(process.argv, {
    flags: {
      '--scope': (a, v) => { a.scope = v(); },
      '--scope-selector': (a, v) => { a.scopeSelector = v(); },
    },
  });
  if (a.help || !a.out) { console.log(require('fs').readFileSync(__filename, 'utf8').split('*/')[0]); process.exit(a.help ? 0 : 1); }
  const ctx = await C.createContext(a, 'audit-view');
  const { page, R } = ctx;
  // Panels/regions can be box-less wrappers; match the one with visible content instead of requiring it to be "visible".
  const visibleChild = page.locator('h1, h2, h3, h4, button, a, dt, [role=term], p, span').filter({ visible: true });
  const scopeLoc = () => (a.scopeSelector ? page.locator(a.scopeSelector).filter({ has: visibleChild }).first()
    : a.scope ? page.getByRole('region', { name: a.scope, exact: true }).or(page.getByRole('tabpanel', { name: a.scope, exact: true })).filter({ has: visibleChild }).first()
      : page.locator('[role=tabpanel], main, [role=main]').filter({ has: visibleChild }).first());

  await ctx.runOpenSteps();
  await scopeLoc().locator('h1, h2, h3, h4, button, a, dt, [role=term]').filter({ visible: true }).first().waitFor({ state: 'visible', timeout: 60000 });
  const mark = () => scopeLoc().evaluate((el) => {
    document.querySelectorAll('[data-a11y-scope]').forEach((e) => e.removeAttribute('data-a11y-scope'));
    el.setAttribute('data-a11y-scope', '1');
  });
  await mark();
  await ctx.settle(page.locator('[data-a11y-scope="1"]'));
  const SCOPE = '[data-a11y-scope="1"]';
  await ctx.step({ action: 'screenshot', file: '01-page.png', full: true });
  await mark(); await ctx.step({ action: 'aria', file: '02-aria.yml', selector: SCOPE });
  await mark(); await ctx.step({ action: 'axe', file: '03-axe.json', selector: SCOPE });
  await mark(); await ctx.step({ action: 'axTree', file: '04-axtree.json', withinSelector: SCOPE });

  const S = await scopeLoc().evaluate((root) => {
    const txt = (e) => (e ? (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ') : '');
    const vis = (e) => e.getClientRects().length > 0;
    const headings = [...root.querySelectorAll('h1,h2,h3,h4,h5,h6,[role=heading]')].filter(vis).map((h) => ({
      level: h.getAttribute('aria-level') ? +h.getAttribute('aria-level') : +(h.tagName.match(/H(\d)/) || [0, 0])[1],
      text: txt(h).slice(0, 70), linkToHash: !!h.querySelector('a[href="#"]'),
    }));
    const regions = [...root.querySelectorAll('[role=region], section[aria-label], section[aria-labelledby]')].filter(vis).map((r) => txt(document.getElementById((r.getAttribute('aria-labelledby') || '').split(' ')[0])) || r.getAttribute('aria-label') || '(unnamed)');
    const dls = root.querySelectorAll('dl, [role=list]:has([role=term])').length;
    const terms = root.querySelectorAll('dt, [role=term]').length;
    const expanders = [...root.querySelectorAll('button[aria-expanded], [role=button][aria-expanded]')].filter(vis).map((b) => ({ name: txt(b).slice(0, 60), expanded: b.getAttribute('aria-expanded'), controls: b.getAttribute('aria-controls'), controlsExists: !!(b.getAttribute('aria-controls') && document.getElementById(b.getAttribute('aria-controls'))) }));
    const linksByText = {};
    for (const l of [...root.querySelectorAll('a[href]')].filter(vis)) {
      const t = txt(l); if (!t) continue;
      (linksByText[t] = linksByText[t] || new Set()).add(l.getAttribute('href'));
    }
    const ambiguousLinks = Object.entries(linksByText).filter(([, s]) => s.size > 1).map(([t, s]) => ({ text: t, targets: s.size }));
    const truncated = [...root.querySelectorAll('*')].filter((e) => vis(e) && e.children.length === 0 && e.textContent.trim() && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow === 'ellipsis' && !e.getAttribute('title') && !e.getAttribute('aria-label')).map((e) => e.textContent.trim().slice(0, 60));
    const hiddenStatusIcons = [...root.querySelectorAll('[aria-hidden=true]')].filter((e) => vis(e) && /(success|warning|error|danger|check|alert|status|lock|valid|invalid)/i.test(`${e.getAttribute('class') || ''} ${e.getAttribute('icon') || ''} ${e.getAttribute('data-icon') || ''} ${(e.querySelector && e.querySelector('use') && e.querySelector('use').getAttribute('href')) || ''}`)).map((e) => ({ cls: (e.getAttribute('class') || e.getAttribute('icon') || '').slice(0, 60), near: (e.parentElement ? e.parentElement.textContent.trim().replace(/\s+/g, ' ') : '').slice(0, 50) }));
    return { headings, regions, dls, terms, expanders, ambiguousLinks, truncated: [...new Set(truncated)].slice(0, 15), hiddenStatusIcons: hiddenStatusIcons.slice(0, 15) };
  });
  ctx.writeJson('05-structure.json', S);
  ctx.log(`scope: ${S.headings.length} headings, ${S.regions.length} regions, ${S.terms} label/value terms, ${S.expanders.length} expand buttons`);

  const axe = C.axeFindings(ctx, '03-axe.json');
  C.treeFindings(ctx, '04-axtree.json', 'Section');
  // Heading levels: flag jumps of more than one level inside the scope.
  for (let i = 1; i < S.headings.length; i++) {
    const p = S.headings[i - 1], h = S.headings[i];
    if (h.level > p.level + 1) { ctx.finding('Moderate', '1.3.1', `Heading "${h.text}" (h${h.level})`, `Heading level jumps from h${p.level} ("${p.text}") to h${h.level}`, 'Use consecutive heading levels', '05-structure.json'); break; }
  }
  const emptyH = S.headings.filter((h) => !h.text);
  if (emptyH.length) ctx.finding('Moderate', '2.4.6', `${emptyH.length} heading(s)`, 'Empty heading(s) — screen-reader users navigating by heading hear nothing', 'Remove or give them text', '05-structure.json');
  const hashH = S.headings.filter((h) => h.linkToHash);
  if (hashH.length) ctx.finding('Minor', '4.1.2', `Heading(s): ${hashH.map((h) => `"${h.text}"`).join(', ')}`, 'Heading text is a link to "#" that goes nowhere, so Narrator announces an extra, useless link', 'Use plain heading text (or a real button if it does something)', '05-structure.json');
  for (const l of S.ambiguousLinks) ctx.finding('Moderate', '2.4.4', `Link text "${l.text}"`, `${l.targets} links share this text but go to different places`, 'Make link text (or aria-label) say where each goes', '05-structure.json');
  if (S.truncated.length) ctx.finding('Moderate', '1.3.1', `${S.truncated.length} truncated text item(s)`, `Text is cut off with an ellipsis and no title/aria-label to read the rest: ${S.truncated.slice(0, 3).map((t) => `"${t}"`).join(', ')}`, 'Let text wrap, or expose the full value (tooltip reachable by keyboard / aria-label)', '05-structure.json');
  if (S.hiddenStatusIcons.length) R.notes.push(`Status-looking icons hidden from screen readers (aria-hidden) — check whether they carry meaning that isn't in nearby text: ${S.hiddenStatusIcons.slice(0, 5).map((i) => `${i.cls} near "${i.near}"`).join('; ')}.`);
  const badExp = S.expanders.filter((e) => e.controls && !e.controlsExists);
  if (badExp.length) ctx.finding('Minor', '4.1.2', `${badExp.length} expand/collapse button(s)`, 'aria-controls points to an element that does not exist', 'Point aria-controls at the collapsible region', '05-structure.json');

  // ---- Narrator scan-mode reading of the section ----
  const scopeName = a.scope || (await scopeLoc().evaluate((el) => el.getAttribute('aria-label') || ((document.getElementById((el.getAttribute('aria-labelledby') || '').split(' ')[0]) || {}).textContent || '').trim()).catch(() => ''));
  if (a.narrator && scopeName) ctx.writeText('06-narrator-tree.txt', ctx.narrator('tree', scopeName, '06-narrator-tree.json') || '');

  // ---- Tab order through the section ----
  const first = await scopeLoc().evaluate((root) => {
    const el = [...root.querySelectorAll('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].find((e) => !e.disabled && e.offsetWidth > 1 && e.offsetHeight > 1);
    if (!el) return null; el.focus(); return (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 40);
  });
  let trace = [];
  if (first) {
    trace.push({ stop: 0, focus: await ctx.describeFocus(), narrator: ctx.narrator('focus') });
    for (let i = 1; i <= 30; i++) {
      await page.keyboard.press('Tab'); await ctx.sleep(250);
      const inside = await page.evaluate(() => !!(document.activeElement && document.activeElement.closest('[data-a11y-scope]')));
      const f = await ctx.describeFocus();
      trace.push({ stop: i, inside, focus: f, narrator: inside ? ctx.narrator('focus') : null });
      if (!inside) break;
    }
    ctx.writeJson('07-tab-order.json', trace);
    C.traceFindings(ctx, trace.filter((t) => t.inside !== false), 'Tab order', '07-tab-order.json');
  } else R.notes.push('No focusable controls in this section.');

  // ---- expand / collapse ----
  let expand = null;
  const exp = S.expanders.find((e) => e.expanded === 'true');
  if (exp) {
    const btn = scopeLoc().getByRole('button', { name: exp.name, exact: true }).first();
    await btn.focus().catch(() => {});
    await safePress(page, 'Enter'); await ctx.sleep(1200);
    const after = await btn.getAttribute('aria-expanded').catch(() => null);
    const narrator = ctx.narrator('focus');
    await safePress(page, 'Enter'); await ctx.sleep(1200);
    const restored = await btn.getAttribute('aria-expanded').catch(() => null);
    expand = { button: exp.name, before: 'true', afterEnter: after, afterSecondEnter: restored, narrator };
    ctx.writeJson('08-expand.json', expand);
    if (after === 'true') ctx.finding('Moderate', '4.1.2', `Button "${exp.name}"`, 'Enter on the expand/collapse button did not change aria-expanded', 'Toggle aria-expanded (and the section) with Enter/Space', '08-expand.json');
    if (restored !== 'true') R.notes.push(`Section "${exp.name}" may still be collapsed after the test — reload before reviewing.`);
  }

  const sections = [
    { heading: 'Section structure', lines: [
      `- **Headings:** ${S.headings.map((h) => `h${h.level} "${h.text}"`).join(' → ') || '(none)'}`,
      `- **Regions:** ${S.regions.join(', ') || '(none)'} · **Label/value terms:** ${S.terms} in ${S.dls} list(s)`,
      `- **Expand/collapse buttons:** ${S.expanders.map((e) => `"${e.name}" (${e.expanded})`).join(', ') || '(none)'}`,
    ] },
    { heading: 'Tab order and Narrator', lines: trace.length ? C.table(['Stop', 'Focus', 'Narrator receives'], trace.map((t) => [t.stop === 0 ? 'Start' : `Tab ${t.stop}${t.inside === false ? ' (left section)' : ''}`, C.focusLabel(t.focus), t.narrator || '—'])) : ['No focusable controls.'] },
  ];
  if (expand) sections.push({ heading: 'Expand / collapse', lines: [`Enter on "${expand.button}": aria-expanded true → ${expand.afterEnter} → ${expand.afterSecondEnter}. Narrator: ${expand.narrator || '—'}.`] });
  const worksWell = [];
  if (S.headings.length && !R.findings.some((f) => f.sc === '1.3.1' && /Heading/.test(f.element))) worksWell.push('Heading levels are consecutive.');
  if (S.terms) worksWell.push(`Label/value pairs use description lists (${S.terms} terms), so each value is read with its label.`);
  if (expand && expand.afterEnter === 'false') worksWell.push('Expand/collapse buttons expose and toggle aria-expanded.');
  if (!axe.violationCount) worksWell.push('axe-core: 0 violations in the section.');
  R.structure = S; R.trace = trace.map((t) => ({ stop: t.stop, focus: C.focusLabel(t.focus), narrator: t.narrator })); R.expand = expand;
  C.finish(ctx, {
    title: scopeName || 'View section', uiPath: `<record> → <tab> → "${scopeName || 'section'}"`, sections, worksWell, axe,
    method: ['axe-core scoped to the section (WCAG 2.0/2.1/2.2 A/AA)', 'audit-view.js: headings, regions, label/value structure, link purpose, truncation, Tab order, expand/collapse', 'Narrator: uia-narrator.ps1 (UI Automation) scan-mode tree and readings per Tab stop'],
    notTested: ['Edit actions launched from the section (audit those forms with audit-form.js)', 'content that only appears after scrolling/paging inside tiles'],
  });
  process.exit(0);
}

main().catch((e) => { console.error(`[audit-view] FAILED: ${e.message.split('\n')[0]}`); process.exit(1); });
