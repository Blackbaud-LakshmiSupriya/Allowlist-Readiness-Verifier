/**
 * Shared plumbing for the one-command auditors (audit-grid.js, audit-tabs.js, audit-view.js):
 * browser connection, evidence folder, Narrator (UIA) readings, generic finding rules
 * (axe, accessibility-tree name flags, focus traces) and the report-draft writer.
 * audit-form.js predates this module and keeps its own copy of these helpers.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const { run, pickPage, describeFocus } = require('./drive');

const SEVERITY_ORDER = { Critical: 0, Serious: 1, Moderate: 2, Minor: 3 };
const INTERACTIVE = /^(button|link|checkbox|radio|textbox|combobox|listbox|option|menuitem|tab|switch|slider|spinbutton|searchbox)$/;

function parseArgs(argv, extra = {}) {
  const a = { port: 9222, narrator: process.platform === 'win32', ...extra.defaults };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    const v = () => argv[++i];
    if (k === '--open') a.open = v();
    else if (k === '--out') a.out = v();
    else if (k === '--page-url') a.pageUrl = v();
    else if (k === '--story') a.story = v();
    else if (k === '--port') a.port = parseInt(v(), 10);
    else if (k === '--no-narrator') a.narrator = false;
    else if (extra.flags && extra.flags[k]) extra.flags[k](a, v);
    else if (k === '--help' || k === '-h') { a.help = true; }
    else { console.error(`Unknown argument: ${k}`); process.exit(1); }
  }
  return a;
}

async function createContext(a, kind) {
  const reportDir = path.resolve(a.out);
  const ev = path.join(reportDir, 'evidence');
  fs.mkdirSync(ev, { recursive: true });
  const openSteps = a.open ? JSON.parse(fs.readFileSync(a.open, 'utf8')) : [];
  if (a.open) fs.copyFileSync(a.open, path.join(ev, '00-open-steps.json'));
  const browser = await chromium.connectOverCDP(`http://127.0.0.1:${a.port}`);
  const page = await pickPage(browser);
  const R = { kind, story: a.story || '', pageUrl: a.pageUrl || page.url(), startedAt: new Date().toISOString(), findings: [], notes: [] };

  const ctx = {
    a, page, ev, reportDir, R, openSteps,
    log: (m) => console.log(`[${kind}] ${m}`),
    step: (s) => run(page, s, ev),
    sleep: (ms) => page.waitForTimeout(ms),
    readJson: (f) => JSON.parse(fs.readFileSync(path.join(ev, f), 'utf8')),
    writeJson: (f, o) => fs.writeFileSync(path.join(ev, f), JSON.stringify(o, null, 2)),
    writeText: (f, t) => fs.writeFileSync(path.join(ev, f), t),
    describeFocus: () => describeFocus(page),
    finding(severity, sc, element, observation, recommendation, evidence) {
      R.findings.push({ severity, sc, element, observation, recommendation, evidence });
    },
    narrator(mode, scope, outFile) {
      if (!a.narrator) return null;
      const args = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'uia-narrator.ps1'), '-Mode', mode, '-Port', String(a.port)];
      if (scope) args.push('-Scope', scope);
      if (outFile) args.push('-Out', path.join(ev, outFile));
      try { return execFileSync('powershell.exe', args, { encoding: 'utf8', timeout: 90000 }).replace(/\r/g, '').trim(); }
      catch (e) { return `(narrator read failed: ${String(e.message).split('\n')[0]})`; }
    },
    async pageNodes(file) {
      await run(page, { action: 'axTree', file, roles: ['heading', 'tab', 'button'] }, ev);
      return ctx.readJson(file).readingOrder.length;
    },
    // Wait until a target is visible and no "Loading" progress bar remains inside the scope.
    async settle(scopeLocator, timeout = 45000) {
      const t0 = Date.now();
      while (Date.now() - t0 < timeout) {
        const loading = await scopeLocator.locator('[role=progressbar]').filter({ visible: true }).count().catch(() => 0);
        if (!loading) break;
        await page.waitForTimeout(500);
      }
      await page.waitForTimeout(1200);
    },
    async runOpenSteps() {
      if (a.pageUrl) {
        await run(page, { action: 'goto', url: a.pageUrl }, ev);
      }
      for (const s of openSteps) await run(page, s, ev);
      await page.waitForTimeout(1500);
    },
  };
  return ctx;
}

function focusLabel(f) {
  if (!f || f.tag === 'BODY' || !f.tag) return 'page body (nothing focused)';
  return `${f.ariaLabel || f.text || f.tag}${f.role ? ` (${f.role})` : ''}`;
}

// ---- generic finding rules ----
function axeFindings(ctx, file) {
  const axe = ctx.readJson(file);
  for (const v of axe.violations) {
    const sev = { critical: 'Serious', serious: 'Serious', moderate: 'Moderate', minor: 'Minor' }[v.impact] || 'Moderate';
    const sc = (v.wcagTags.find((t) => /^wcag\d{3,4}$/.test(t)) || '').replace(/^wcag(\d)(\d)(\d+)$/, '$1.$2.$3');
    ctx.finding(sev, sc || '—', `${v.nodes.length} node(s): ${v.nodes[0] && v.nodes[0].target.join(' ').slice(-90)}`, `axe ${v.id}: ${v.help}`, `See ${v.helpUrl}`, file);
  }
  return axe;
}

// opts.ignoreDuplicate(name): skip duplicate-name groups another rule already reports;
// opts.skipJargonRoles: roles whose names another rule judges (e.g. grid column headers).
function treeFindings(ctx, file, scopeLabel, opts = {}) {
  const t = ctx.readJson(file);
  const rows = t.readingOrder || [];
  const fl = t.flags || {};
  if (fl.unnamed && fl.unnamed.length) {
    ctx.finding('Moderate', '4.1.2', `${scopeLabel}: ${fl.unnamed.length} control(s) (${[...new Set(fl.unnamed)].join(', ')})`, 'Interactive element(s) with no accessible name', 'Give each an accessible name', file);
  }
  for (const d of fl.duplicateNames || []) {
    if (opts.ignoreDuplicate && opts.ignoreDuplicate(d.name)) continue;
    if (d.name && d.count > 1) ctx.finding('Moderate', '2.4.6', `${scopeLabel}: ${d.count} × ${d.role} "${d.name}"`, 'Several controls share the same name, so screen-reader users cannot tell what each acts on', 'Make each name say what it acts on (e.g. include the row or section name)', file);
  }
  for (const n of fl.instructionAsName || []) ctx.finding('Moderate', '4.1.2', `${scopeLabel}: ${n}`, 'Accessible name is an instruction rather than a label', 'Name the control by purpose; keep state in ARIA', file);
  const skip = new Set(opts.skipJargonRoles || []);
  const jargon = rows.filter((r) => !skip.has(r.role) && /^(button|link|textbox|combobox|columnheader|tab)$/.test(r.role) && /\bmodal\b|[A-Z]{4,}ACTION|^[A-Z0-9_]{6,}$/.test(r.name));
  for (const j of jargon) ctx.finding('Minor', '2.4.6', `${scopeLabel}: ${j.role} "${j.name}"`, 'Developer jargon / identifier / all-caps code used as the accessible name', 'Use plain words', file);
  const images = rows.filter((r) => /^(image|img)$/.test(r.role) && !r.name.trim());
  if (images.length) ctx.finding('Moderate', '1.1.1', `${scopeLabel}: ${images.length} image(s)`, 'Image(s) exposed to screen readers with no text alternative', 'Add alt text, or hide decorative images (aria-hidden / alt="")', file);
  return t;
}

function traceFindings(ctx, trace, label, file) {
  const zero = trace.filter((t) => t.focus && t.focus.zeroSize);
  if (zero.length) ctx.finding('Serious', '2.4.7', `${label}: ${zero.length} stop(s)`, 'Keyboard focus rests on an element with no size, so no focus indicator is visible', 'Remove the stop from the tab order or make it visible', file);
  const hidden = trace.filter((t) => t.focus && (t.focus.obscured || t.focus.offscreen));
  if (hidden.length) ctx.finding('Moderate', '2.4.11', `${label}: ${hidden.length} stop(s): ${hidden.slice(0, 3).map((t) => focusLabel(t.focus)).join('; ')}`, 'The focused element is entirely hidden (behind a fixed/sticky header, footer or panel, or scrolled out of view)', 'Scroll focused elements clear of fixed content (e.g. scroll-padding) or move the overlay', file);
  const noIndicator = trace.filter((t) => t.focus && t.focus.tag && t.focus.tag !== 'BODY' && !t.focus.zeroSize &&
    /none/.test(t.focus.outline || '') && (!t.focus.boxShadow || t.focus.boxShadow === 'none'));
  if (noIndicator.length) ctx.R.notes.push(`${label}: ${noIndicator.length} stop(s) have no outline/box-shadow on the focused element itself (a wrapper may draw the ring) — check the screenshots: ${noIndicator.slice(0, 5).map((t) => focusLabel(t.focus)).join('; ')}`);
}

async function tabTrace(ctx, count, file, narratorScope) {
  const trace = [];
  const f0 = await ctx.describeFocus();
  trace.push({ stop: 0, focus: f0, narrator: ctx.narrator('focus', narratorScope) });
  const sig = (f) => `${f.tag}|${f.id}|${f.ariaLabel}|${f.text}|${f.rect && f.rect.x},${f.rect && f.rect.y}`;
  for (let i = 1; i <= count; i++) {
    await ctx.page.keyboard.press('Tab');
    await ctx.sleep(250);
    const f = await ctx.describeFocus();
    trace.push({ stop: i, focus: f, narrator: ctx.narrator('focus', narratorScope) });
    if (i > 1 && sig(f) === sig(f0)) break;
  }
  ctx.writeJson(file, trace);
  return trace;
}

// ---- report draft ----
function esc(t) { return String(t == null ? '' : t).replace(/\|/g, '\\|').replace(/\n/g, ' '); }

function table(headers, rows) {
  return [`| ${headers.join(' | ')} |`, `|${headers.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.map(esc).join(' | ')} |`)];
}

function finish(ctx, { title, uiPath, sections = [], worksWell = [], method = [], notTested = [], axe }) {
  const { R, reportDir } = ctx;
  R.findings.sort((x, y) => SEVERITY_ORDER[x.severity] - SEVERITY_ORDER[y.severity]);
  R.finishedAt = new Date().toISOString();
  fs.writeFileSync(path.join(reportDir, 'audit-summary.json'), JSON.stringify(R, null, 2));
  const counts = ['Critical', 'Serious', 'Moderate', 'Minor'].map((s) => `${s} — ${R.findings.filter((f) => f.severity === s).length}`).join(', ');
  const principle = (sc) => ({ 1: 'Perceivable', 2: 'Operable', 3: 'Understandable', 4: 'Robust' }[String(sc).trim()[0]] || 'Other');
  const L = [];
  L.push(`% WCAG 2.2 Accessibility Audit — ${title} (incl. Windows Narrator pass)`);
  L.push(`% ${R.story ? `User Story ${R.story}` : 'User Story <id>: <title>'}`);
  L.push(`% Tested ${R.startedAt.slice(0, 10)} · <app> (<environment>)`, '');
  L.push(`> **DRAFT — generated by ${R.kind}.** Verify every candidate finding against the evidence, add judgement (severity, wording, what the script cannot see), fill the <placeholders>, then save as report.md.`, '');
  L.push('## Executive Summary', '');
  L.push(`- **User story:** ${R.story || '<id> — <title>'}`);
  L.push(`- **UI path:** ${uiPath}`);
  L.push(`- **Page used:** ${R.pageUrl}`);
  L.push('- **Data modified:** None — read-only (Save/Submit/Delete are refused by the tooling); <confirm>');
  L.push('- **WCAG version / target:** WCAG 2.2, Level AA');
  L.push(`- **Overall verdict:** ${R.findings.some((f) => /^[1-4]\./.test(f.sc)) ? 'Partially Conformant — Level AA failures found' : 'No AA failures found in the checks performed — <confirm>'}`, '');
  L.push(`**Candidate findings by severity:** ${counts} (${R.findings.length} total).${axe ? ` axe-core: ${axe.violationCount} violation(s), ${axe.incompleteCount} needs-review.` : ''}`, '');
  for (const s of sections) { L.push(`## ${s.heading}`, '', ...s.lines, ''); }
  L.push('## Candidate Findings by WCAG Principle', '');
  for (const p of ['Perceivable', 'Operable', 'Understandable', 'Robust', 'Other']) {
    const fs_ = R.findings.filter((f) => principle(f.sc) === p);
    if (!fs_.length) continue;
    L.push(`### ${p}`, '', ...table(['WCAG SC', 'Severity', 'Element', 'Observation', 'Recommendation'], fs_.map((f) => [f.sc, f.severity, f.element, f.observation, f.recommendation])), '');
  }
  if (R.notes.length) { L.push('## Needs a human look', '', ...R.notes.map((n) => `- ${n}`), ''); }
  L.push('## What Works Well', '', ...worksWell.map((w) => `- ${w}`), '- <add verified positives>', '');
  L.push('## Methodology & Scope', '', ...method.map((m) => `- ${m}`));
  L.push(`- **Not tested:** ${[...notTested, 'listening to Narrator itself (listen-along: Ctrl+Win+Enter, Tab through, compare with the transcript)', 'zoom/reflow', 'NVDA/JAWS', '<other>'].join('; ')}.`, '');
  L.push('## Appendix: Evidence', '', 'All artifacts are in `evidence/` (screenshots, aria snapshots, axe JSON, accessibility-tree dumps, keyboard traces, Narrator readings, the open steps). Raw results: `audit-summary.json`.', '');
  fs.writeFileSync(path.join(reportDir, 'report-draft.md'), L.join('\n'));
  const c2 = ['Critical', 'Serious', 'Moderate', 'Minor'].map((s) => `${s} ${R.findings.filter((f) => f.severity === s).length}`).join(', ');
  ctx.log(`done: ${R.findings.length} candidate findings (${c2}) -> ${path.join(reportDir, 'report-draft.md')}`);
}

module.exports = { parseArgs, createContext, focusLabel, axeFindings, treeFindings, traceFindings, tabTrace, finish, table, esc, INTERACTIVE };
