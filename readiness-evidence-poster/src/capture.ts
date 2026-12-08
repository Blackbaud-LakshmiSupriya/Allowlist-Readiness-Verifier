/**
 * Phase 3 — executes a nav-plan.json against local Classic CRM and local SKY UX,
 * captures the UI at the target, and records every WebShellService /
 * UIModelingService call along the way (calls.json — for debugging only).
 *
 *   npx tsx src/capture.ts -- --run <runDir> [--config <config.json>] [--side classic|sky|both] [--sky-url <host url>]
 *
 * Prerequisite for the SKY side: the person runs `ng serve` in skyux-spa-infinity.
 * The host is config.sky.hostUrl (or --sky-url); when the SKY options/environment
 * picker appears, the local DB entry is chosen (config.sky.localDbOption). This
 * script never starts the SPA.
 *
 * Outputs in <runDir>:
 *   calls.json              every captured call (no auth headers, ever)
 *   classic-ui.png          Classic at the target (dialog-cropped for forms)
 *   sky-ui.png              SKY UX at the target
 *   workflow.md             navigation workflow + data used, for the ADO comment
 *   capture-summary.json    what was produced, what was skipped, and why
 *
 * Deterministic by design: no LLM here. The agent writes nav-plan.json; this
 * script only follows it. Ported from the parity testing orchestrator's capture.mjs.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
// form-lifecycle-check is a sibling folder, so its node_modules is not on this file's
// resolution path — import Playwright explicitly from there.
import { chromium } from '../../form-lifecycle-check/node_modules/playwright';
import type { BrowserContext, Locator, Page } from '../../form-lifecycle-check/node_modules/playwright';
import { resolveSkyDevModeUrl } from './sky-dev-url';

// ---------- args + config ----------

function arg(name: string, def = ''): string {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : def;
}

const runDir = path.resolve(arg('run'));
if (!runDir || !fs.existsSync(path.join(runDir, 'nav-plan.json'))) {
  console.error('usage: npx tsx src/capture.ts -- --run <dir containing nav-plan.json> [--config <config.json>] [--side classic|sky|both]');
  process.exit(2);
}
const configPath = path.resolve(arg('config', path.join(__dirname, '..', 'config.json')));
if (!fs.existsSync(configPath)) {
  console.error(`config not found: ${configPath}  (copy config.template.json to config.json and fill it in)`);
  process.exit(2);
}
const cfg: any = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const plan: any = JSON.parse(fs.readFileSync(path.join(runDir, 'nav-plan.json'), 'utf8'));
const sideArg = arg('side', 'both');
const SETTLE: number = cfg.browser?.settleMs ?? 3000;

type Side = 'classic' | 'sky';

const summary: any = { storyId: plan.storyId, guid: plan.guid, produced: [], skipped: [], notes: [] };
const navResult: Record<string, unknown> = {};
const log = (...a: unknown[]) => console.log(new Date().toISOString().slice(11, 19), ...a);
const note = (s: string) => { summary.notes.push(s); log('note:', s); };

// ---------- network recorder ----------

interface RecordedCall {
  side: Side;
  step: string;
  service: string;
  action: string | null;
  method: string;
  url: string;
  query: Record<string, string>;
  startedAt: number;
  payload: unknown;
  response: { status: number; durationMs: number; body: unknown } | null;
}

const calls: RecordedCall[] = [];
const SERVICE_RE = /\/(WebShellService|UIModelingService)\.ashx$/i;

// ---------- in-flight service calls ----------
// The capture must never abandon a CRM service call: an aborted request makes the (local) BFF throw
// TaskCanceledException, which stops a debugger-attached BFF and stalls every later SKY call. Before any
// navigation, after each step, before the snip and before closing, wait until no service call is open.
const IN_FLIGHT_RE = /\/(WebShellService|UIModelingService|WebShellUploadService|WebShellDownloadService)\.ashx$|\/proxy\//i;
const inFlight = new WeakMap<Page, Set<unknown>>();

function trackInFlight(page: Page): void {
  const open = new Set<unknown>();
  inFlight.set(page, open);
  const done = (req: any) => open.delete(req);
  page.on('request', (req) => {
    if (!['xhr', 'fetch'].includes(req.resourceType())) return;
    try { if (IN_FLIGHT_RE.test(new URL(req.url()).pathname)) open.add(req); } catch { /* ignore */ }
  });
  page.on('requestfinished', done);
  page.on('requestfailed', done);
}

/** Wait until no CRM service call has been open for `quietMs`, up to `maxMs` (then continue and say so). */
async function waitForQuiet(page: Page, label: string, maxMs = 30_000, quietMs = 700): Promise<void> {
  const open = inFlight.get(page);
  if (!open || page.isClosed()) return;
  const deadline = Date.now() + maxMs;
  let quietSince = open.size ? 0 : Date.now();
  while (Date.now() < deadline) {
    if (open.size) quietSince = 0;
    else if (!quietSince) quietSince = Date.now();
    else if (Date.now() - quietSince >= quietMs) return;
    await page.waitForTimeout(100);
  }
  if (open.size) note(`${label}: ${open.size} service call(s) still open after ${Math.round(maxMs / 1000)}s — continuing`);
}
const MAX_BODY = 200_000;

function parseBody(text: string | null | undefined, contentType: string | undefined): unknown {
  if (text == null) return null;
  const t = text.length > MAX_BODY ? text.slice(0, MAX_BODY) : text;
  if (/json/i.test(contentType ?? '') || /^\s*[{[]/.test(t)) {
    try { return JSON.parse(t); } catch { /* fall through */ }
  }
  return t;
}

function attachRecorder(page: Page, side: Side, stepRef: { current: string }): void {
  const pending = new Map();
  page.on('request', (req) => {
    let u: URL;
    try { u = new URL(req.url()); } catch { return; }
    if (!SERVICE_RE.test(u.pathname)) return;
    const query = Object.fromEntries(u.searchParams.entries());
    const rec: RecordedCall = {
      side,
      step: stepRef.current,
      service: u.pathname.split('/').pop() ?? '',
      action: query.action ?? null,
      method: req.method(),
      url: `${u.origin}${u.pathname}`,
      query,
      startedAt: Date.now(),
      payload: parseBody(req.postData(), req.headers()['content-type']),
      response: null,
    };
    // Headers are deliberately never recorded: authorization, x-infinity-session, cookies.
    calls.push(rec);
    pending.set(req, rec);
  });
  page.on('response', async (res) => {
    const rec = pending.get(res.request());
    if (!rec) return;
    pending.delete(res.request());
    let body: unknown = null;
    try { body = parseBody(await res.text(), res.headers()['content-type']); } catch (e: any) { body = `(body unavailable: ${e.message})`; }
    rec.response = { status: res.status(), durationMs: Date.now() - rec.startedAt, body };
  });
}

// ---------- browser ----------

interface OpenedBrowser { ctx: BrowserContext; close: () => Promise<void> }

async function openBrowser(): Promise<OpenedBrowser> {
  const profileDir = path.resolve(__dirname, '..', cfg.browser?.profileDir ?? '.browser-profile');
  fs.mkdirSync(profileDir, { recursive: true });
  keepSessionCookies(profileDir);
  if (cfg.browser?.launchMode !== 'cdp') {
    try {
      const ctx = await chromium.launchPersistentContext(profileDir, {
        channel: cfg.browser?.channel ?? 'chrome',
        headless: cfg.browser?.headless ?? false,
        viewport: cfg.browser?.viewport ?? { width: 1400, height: 1000 },
        ignoreHTTPSErrors: true,
        // Chrome/Edge 156+ relaunch themselves de-elevated from an admin shell, dropping Playwright's pipe.
        args: ['--ignore-certificate-errors', '--do-not-de-elevate', '--restore-last-session'],
      });
      return { ctx, close: () => ctx.close() };
    } catch (err: any) {
      log(`pipe launch failed (${String(err?.message ?? err).split('\n')[0]}); falling back to CDP over a debugging port`);
    }
  }
  return openBrowserOverCdp(profileDir);
}

/**
 * Fallback for machines where privilege-management tools (e.g. Avecto Defendpoint) relaunch
 * chrome.exe elevated, which drops the --remote-debugging-pipe handles Playwright passes in
 * (Chrome logs "Remote debugging pipe file descriptors are not open" and exits).
 */
/** Installed browser for a Playwright channel name ('chrome' | 'msedge'), first existing candidate wins. */
function defaultBrowserExe(channel: string): string {
  const pf = process.env['PROGRAMFILES'] ?? 'C:\\Program Files';
  const pf86 = process.env['PROGRAMFILES(X86)'] ?? 'C:\\Program Files (x86)';
  const candidates = channel.startsWith('msedge')
    ? [path.join(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'), path.join(pf, 'Microsoft', 'Edge', 'Application', 'msedge.exe')]
    : [path.join(pf, 'Google', 'Chrome', 'Application', 'chrome.exe'), path.join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe')];
  return candidates.find((p) => fs.existsSync(p)) ?? candidates[0];
}

async function openBrowserOverCdp(profileDir: string): Promise<OpenedBrowser> {
  const { spawn } = await import('node:child_process');
  const port = Number(cfg.browser?.cdpPort ?? 9333);
  const exe = cfg.browser?.executablePath || defaultBrowserExe(cfg.browser?.channel ?? 'chrome');
  const vp = cfg.browser?.viewport ?? { width: 1400, height: 1000 };
  keepSessionCookies(profileDir);
  const child = spawn(exe, [
    `--user-data-dir=${profileDir}`,
    `--remote-debugging-port=${port}`,
    `--window-size=${vp.width},${vp.height}`,
    '--ignore-certificate-errors',
    '--no-first-run',
    '--no-default-browser-check',
    // Restoring the last session is what makes Chrome keep session cookies (the CRM/BBID sign-in).
    '--restore-last-session',
    ...(cfg.browser?.headless ? ['--headless=new'] : []),
    'about:blank',
  ], { detached: false, stdio: 'ignore' });

  const endpoint = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + 30_000;
  for (;;) {
    try { const r = await fetch(`${endpoint}/json/version`); if (r.ok) break; } catch { /* not up yet */ }
    if (Date.now() > deadline) { child.kill(); throw new Error(`Chrome did not expose CDP on ${endpoint} within 30s`); }
    await new Promise((r) => setTimeout(r, 500));
  }
  const browser = await chromium.connectOverCDP(endpoint);
  const ctx = browser.contexts()[0] ?? (await browser.newContext());
  return {
    ctx,
    close: async () => {
      // Browser.close over CDP shuts down the real Chrome process (profile is persisted).
      try { const s = await browser.newBrowserCDPSession(); await s.send('Browser.close'); } catch { /* already gone */ }
      await browser.close().catch(() => undefined);
      // Let Chrome exit on its own so cookies are flushed to disk; kill only as a last resort.
      const exited = child.exitCode !== null
        || await new Promise<boolean>((r) => { const t = setTimeout(() => r(false), 15_000); child.once('exit', () => { clearTimeout(t); r(true); }); });
      if (!exited) child.kill();
    },
  };
}

/**
 * CRM / Blackbaud ID auth cookies (FedAuth, BB_SessionKey_*, AuthSvcToken, BBID SSO) are session
 * cookies; Chrome discards them on every fresh start unless "Continue where you left off" is on.
 * Turning it on for this dedicated profile keeps the sign-in across capture runs.
 */
function keepSessionCookies(profileDir: string): void {
  const prefsPath = path.join(profileDir, 'Default', 'Preferences');
  if (!fs.existsSync(prefsPath)) return;
  try {
    const prefs = JSON.parse(fs.readFileSync(prefsPath, 'utf8'));
    prefs.session = { ...(prefs.session ?? {}), restore_on_startup: 1 };
    prefs.profile = { ...(prefs.profile ?? {}), exit_type: 'Normal', exited_cleanly: true };
    fs.writeFileSync(prefsPath, JSON.stringify(prefs));
  } catch (e: any) {
    log(`could not update profile preferences (${e.message}); you may be asked to sign in again`);
  }
}

async function waitForSignIn(page: Page, expectedOrigin: string, label: string): Promise<void> {
  const onTarget = () => { try { return new URL(page.url()).origin === expectedOrigin; } catch { return false; } };
  // The SSO redirect happens after domcontentloaded — let it land before deciding we're signed in.
  await page.waitForLoadState('load', { timeout: 20_000 }).catch(() => undefined);
  await page.waitForTimeout(2_000);
  // Blackbaud ID account picker: the remembered account is one click away (same as form-lifecycle-check auth setup).
  const remembered = page.getByRole('button', { name: /@blackbaud\.(me|com)$/i }).first();
  const picker = !onTarget() || (await remembered.isVisible().catch(() => false));
  if (picker && (await remembered.waitFor({ state: 'visible', timeout: 15_000 }).then(() => true).catch(() => false))) {
    log(`${label}: session expired — continuing with the remembered Blackbaud ID account.`);
    await remembered.click();
    if (await page.waitForURL((u) => u.origin === expectedOrigin, { timeout: 60_000 }).then(() => true).catch(() => false)) {
      await page.waitForLoadState('load', { timeout: 30_000 }).catch(() => undefined);
      log(`${label}: signed in.`);
      return;
    }
  }
  if (onTarget()) return;
  log(`${label}: the browser is not on ${expectedOrigin} (currently ${page.url()}). Sign in in the browser window; waiting up to 5 minutes.`);
  await page.waitForURL((u) => u.origin === expectedOrigin, { timeout: 5 * 60_000 });
  log(`${label}: signed in.`);
}

async function dismissCookieBanner(page: Page): Promise<void> {
  const btn = page.getByRole('button', { name: /^Decline$/ });
  if (await btn.isVisible().catch(() => false)) await btn.click().catch(() => {});
}

// ---------- URL builders ----------

const enc = (s: unknown) => encodeURIComponent(String(s));

function classicUrl(step: any): string {
  const base = `${cfg.classic.baseUrl.replace(/\/$/, '')}/webui/webshellpage.aspx?databasename=${enc(cfg.classic.databaseName)}`;
  if (step.kind === 'functionalArea') return `${base}#pageType=fa&faId=${enc(step.faId)}`;
  const recordId = step.recordId ?? plan.recordId;
  return `${base}#pageType=p&pageId=${enc(step.pageId ?? plan.pageId)}${recordId ? `&recordId=${enc(recordId)}` : ''}`;
}

// The SKY base: --sky-url, else config.sky.hostUrl (default
// https://app.blackbaud.com/infinity/ecrm). Any query string on it is kept
// verbatim. skyux-spa-infinity must already be running (`ng serve`).
function skyHostUrl(): string {
  const explicit = arg('sky-url') || cfg.sky?.hostUrl;
  if (explicit) return explicit;
  throw new Error('no SKY host URL: set config.sky.hostUrl (e.g. https://app.blackbaud.com/infinity/ecrm) or pass --sky-url');
}

function skyUrl(step: any): string {
  const pageId = step.pageId ?? plan.pageId;
  // SKY may point at a different environment than local classic (envid), so allow a SKY-only record.
  const recordId = step.sky?.recordId ?? plan.skyRecordId ?? step.recordId ?? plan.recordId;
  const tpl = recordId ? cfg.sky.pagePath : cfg.sky.pagePathNoRecord;
  const rel = tpl.replace('{pageId}', enc(pageId)).replace('{recordId}', enc(recordId ?? ''));
  const u = new URL(skyHostUrl());
  u.pathname = u.pathname.replace(/\/$/, '') + rel;
  if (cfg.sky.envId) u.searchParams.set('envid', cfg.sky.envId);
  if (cfg.sky.svcId) u.searchParams.set('svcid', cfg.sky.svcId);
  // SKY deep-links a tab as ?<pageId>-active-tab=<tabId>; use the plan's first tab step that carries a tabId.
  const tabId = step.tabId ?? plan.steps?.find((s: any) => s.kind === 'tab' && s.tabId)?.tabId;
  if (tabId) u.searchParams.set(`${String(pageId).toLowerCase()}-active-tab`, String(tabId).toLowerCase());
  return u.toString();
}

// ---------- Classic (ExtJS 3) navigation ----------

const byTip = async (scope: any, tip: string) => {
  const find = (root: any, t: string) => [...root.querySelectorAll('table.x-btn button')]
    .find((b: any) => b.offsetParent && (b.qtip ?? b.getAttribute('ext:qtip') ?? b.title) === t);
  // Page.evaluateHandle passes only the argument; Locator.evaluateHandle passes (element, argument).
  const h = typeof scope.locator === 'function' && typeof scope.goto === 'function'
    ? await scope.evaluateHandle((t: string) => {
        const doc = (globalThis as any).document;
        return [...doc.querySelectorAll('table.x-btn button')]
          .find((b: any) => b.offsetParent && (b.qtip ?? b.getAttribute('ext:qtip') ?? b.title) === t);
      }, tip)
    : await scope.evaluateHandle(find, tip);
  return h.asElement();
};

async function classicCloseLeftovers(c: Page): Promise<void> {
  for (let i = 0; i < 4; i++) {
    const w = c.locator('.x-window:visible');
    if (!(await w.count())) break;
    const cancel = w.last().locator('button', { hasText: /^(Cancel|No|Close)$/ });
    if (await cancel.count()) await cancel.first().click().catch(() => {}); else await c.keyboard.press('Escape');
    await c.waitForTimeout(1500);
  }
}

async function classicGoto(c: Page, url: string): Promise<void> {
  await waitForQuiet(c, 'Classic (before navigation)');
  await c.goto('about:blank');
  await c.goto(url, { waitUntil: 'domcontentloaded' });
  await waitForSignIn(c, new URL(cfg.classic.baseUrl).origin, 'Classic');
  await c.waitForSelector('.x-tab-strip li, .x-panel, .bbui-pages-page', { timeout: cfg.browser?.classicTimeoutMs ?? 60000 }).catch(() => note('Classic: page chrome did not appear in time; continuing anyway'));
  // The shell nav panel renders long before the page itself; wait out the ExtJS "Loading..." mask.
  await c.waitForFunction(
    () => ![...(globalThis as any).document.querySelectorAll('.ext-el-mask-msg, .x-mask-loading')].some((e: any) => e.offsetParent),
    undefined,
    { timeout: cfg.browser?.classicTimeoutMs ?? 60000 },
  ).catch(() => note('Classic: loading mask still visible after timeout; continuing anyway'));
  await c.waitForTimeout(SETTLE);
  await classicCloseLeftovers(c);
}

async function classicStep(c: Page, step: any): Promise<Page | Locator> {
  const cap: string = step.caption;
  switch (step.kind) {
    case 'functionalArea':
    case 'page':
      await classicGoto(c, classicUrl(step));
      return c;
    case 'tab': {
      const tab = c.locator('.x-tab-strip li:visible', { hasText: cap }).first();
      await tab.waitFor({ state: 'visible', timeout: 15_000 }).catch(() => undefined);
      if (!(await tab.count())) {
        // Overflowed tab strip: open the » menu and pick the tab there.
        const menuBtn = c.locator('.x-tab-tabmenu-right, .x-tab-strip-menu, .x-tab-scroller-right').first();
        if (await menuBtn.count()) {
          await menuBtn.click();
          await c.waitForTimeout(500);
          const item = c.locator('.x-menu:visible .x-menu-item', { hasText: cap }).first();
          if (await item.count()) { await item.click(); await c.waitForTimeout(SETTLE); return c.locator('.x-tab-panel-body'); }
        }
        throw new Error(`Classic: tab "${cap}" not found`);
      }
      await tab.click();
      await c.waitForTimeout(SETTLE);
      return c.locator('.x-tab-panel-body:visible').last();
    }
    case 'section': {
      const sec = c.locator('.bbui-pages-section:visible, .x-panel:visible', { hasText: cap }).first();
      if (await sec.count()) { await sec.scrollIntoViewIfNeeded(); await c.waitForTimeout(800); return sec; }
      const txt = c.getByText(cap, { exact: true }).first();
      await txt.scrollIntoViewIfNeeded();
      return c;
    }
    case 'action': {
      // Row actions live in the row body: select the row, then expand it (bbui-pages-section-expandbutton).
      let root: Page | Locator = c;
      if (step.classic?.rowText) {
        const label = c.locator('.x-grid3-row:visible .x-grid3-cell-inner').getByText(step.classic.rowText, { exact: true }).first();
        const row = c.locator('.x-grid3-row:visible').filter({ has: label }).first();
        // Click the label cell, never the row centre — rows can contain hyperlinks (URLs open external sites).
        await label.click();
        await c.waitForTimeout(800);
        const expander = row.locator('button.bbui-pages-section-expandbutton').first();
        if ((await expander.count()) && !/x-grid3-row-expanded/.test((await row.getAttribute('class')) ?? '')) {
          await expander.click();
          await c.waitForTimeout(1500);
        }
        root = row;
      }
      let clicked = false;
      const textBtn = root.locator('table.x-btn:visible button', { hasText: new RegExp(`^\\s*${cap.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`) }).first();
      // noInvoke: actions that execute immediately (no prompt) are only shown, never clicked.
      if (step.noInvoke) {
        const el = (await textBtn.count()) ? textBtn : c.getByText(cap, { exact: true }).locator('visible=true').first();
        if (!(await el.count())) throw new Error(`Classic: action "${cap}" not found (text, tooltip or link)`);
        await el.scrollIntoViewIfNeeded();
        await el.hover().catch(() => undefined);
        await c.waitForTimeout(800);
        return c.locator('.bbui-pages-section:visible, .x-panel:visible', { has: el }).last();
      }
      if (await textBtn.count()) { await textBtn.click(); clicked = true; }
      if (!clicked) {
        const el = await byTip(c, step.classic?.tooltip ?? cap);
        if (el) { await el.click(); clicked = true; }
      }
      if (!clicked) {
        const any = c.getByText(cap, { exact: true }).locator('visible=true').first();
        if (await any.count()) { await any.click(); clicked = true; }
      }
      if (!clicked) throw new Error(`Classic: action "${cap}" not found (text, tooltip or link)`);
      if (step.classic?.menuItem) {
        await c.waitForTimeout(600);
        await c.locator('.x-menu:visible').last().locator('.x-menu-item', { hasText: step.classic.menuItem }).first().click();
      }
      await c.waitForTimeout(SETTLE);
      return c;
    }
    case 'form': {
      const title = step.classic?.windowTitle ?? cap;
      const win = c.locator('.x-window:visible', { hasText: title }).last();
      await win.waitFor({ timeout: cfg.browser?.classicTimeoutMs ?? 60000 });
      await c.waitForTimeout(SETTLE);
      // Runs in the browser, where document always exists — no DOM lib needed in this Node project.
      await c.evaluate(() => {
        (globalThis as any).document.querySelectorAll('.x-window .x-grid3-viewport').forEach((v: any) => { v.scrollLeft = 0; });
      });
      return win;
    }
    default:
      throw new Error(`unknown step kind ${step.kind}`);
  }
}

// ---------- SKY UX navigation ----------

// SKY shows an options / environment picker on first load. Pick the local DB entry.
async function skyPickLocalDb(p: Page): Promise<boolean> {
  const re = new RegExp(cfg.sky?.localDbOption ?? 'local', 'i');
  const deadline = Date.now() + (cfg.browser?.skyTimeoutMs ?? 30000);
  while (Date.now() < deadline) {
    for (const role of ['option', 'radio', 'button', 'link', 'menuitem', 'listitem'] as const) {
      const ctl = p.getByRole(role, { name: re }).first();
      if (await ctl.isVisible().catch(() => false)) {
        await ctl.click();
        log(`SKY: picked ${role} "${((await ctl.textContent().catch(() => '')) ?? '').trim()}" as the local database`);
        const ok = p.getByRole('button', { name: /^(OK|Select|Continue|Open)$/ }).first();
        if (await ok.isVisible().catch(() => false)) await ok.click().catch(() => {});
        await p.waitForTimeout(SETTLE);
        return true;
      }
    }
    const txt = p.getByText(re).first();
    if (await txt.isVisible().catch(() => false) && await p.locator('sky-modal, [role="dialog"], sky-dropdown-menu').count()) {
      await txt.click();
      log('SKY: picked local database by text');
      await p.waitForTimeout(SETTLE);
      return true;
    }
    // No picker visible yet (or already past it): give the page a moment, then stop looking once content is up.
    if (await p.locator('sky-page, .sky-page, [role="main"], sky-tabset').count()) return false;
    await p.waitForTimeout(1000);
  }
  return false;
}

let skyDevModeEntered = false;

/**
 * SKY "Dev Mode: local" — the host only serves the local `ng serve` bundle (which talks to the
 * local CRM) after it has been opened once with the `?local=true&_cfgbr=…` URL that ng serve
 * prints as "SKY UX Host URL". Without it the deployed bundle is used and goes through the cloud
 * BFF proxy for envid (502 / "The specified page could not be loaded.").
 */
async function enterSkyDevMode(p: Page): Promise<void> {
  if (skyDevModeEntered) return;
  const resolved = await resolveSkyDevModeUrl(cfg.sky);
  const devUrl = resolved.url;
  if (!devUrl) {
    note(`SKY: dev mode not entered — ${resolved.reason}. The deployed SPA (not your local bundle) will be used.`);
    skyDevModeEntered = true;
    return;
  }
  log(`SKY: dev-mode URL ${resolved.reason}`);
  const u = new URL(devUrl);
  if (cfg.sky.envId && !u.searchParams.has('envid')) u.searchParams.set('envid', cfg.sky.envId);
  await p.goto(u.toString(), { waitUntil: 'domcontentloaded' });
  await waitForSignIn(p, new URL(skyHostUrl()).origin, 'SKY');
  const banner = await p.getByText(/SKY UX Dev Mode/i).first()
    .waitFor({ state: 'visible', timeout: cfg.browser?.skyTimeoutMs ?? 30000 }).then(() => true).catch(() => false);
  if (!banner) note('SKY: dev-mode banner did not appear — is ng serve running at sky.localUrl?');
  else log('SKY: dev mode (local) is on.');
  // The host page has started its own service calls — let them finish before navigating to the record.
  await waitForQuiet(p, 'SKY (dev mode)');
  skyDevModeEntered = true;
}

async function skyGoto(p: Page, url: string): Promise<void> {
  await enterSkyDevMode(p);
  await waitForQuiet(p, 'SKY (before navigation)');
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await waitForSignIn(p, new URL(skyHostUrl()).origin, 'SKY');
  await dismissCookieBanner(p);
  const picked = await skyPickLocalDb(p);
  if (!picked) note('SKY: no environment/options picker appeared; continued with whatever environment the page loaded.');
  // The picker can reload the shell with a different environment; make sure we land on the requested page.
  if (picked && !p.url().includes(encodeURIComponent(plan.pageId)) && !p.url().includes(plan.pageId)) {
    await waitForQuiet(p, 'SKY (before re-navigation)');
    await p.goto(url, { waitUntil: 'domcontentloaded' });
  }
  await p.waitForSelector('sky-page, .sky-page, [role="main"], sky-tabset, sky-modal', { timeout: cfg.browser?.skyTimeoutMs ?? 30000 }).catch(() => note('SKY: page chrome did not appear in time; continuing anyway'));
  await waitForQuiet(p, 'SKY (page load)');
  await p.waitForTimeout(SETTLE);
}

async function skyStep(p: Page, step: any): Promise<Page | Locator> {
  const cap: string = step.sky?.name ?? step.caption;
  switch (step.kind) {
    case 'functionalArea':
      note('SKY: functional-area steps are skipped; SKY navigation starts at the page.');
      return p;
    case 'page':
      await skyGoto(p, skyUrl(step));
      return p;
    case 'tab': {
      const tab = p.getByRole('tab', { name: cap }).first();
      if (await tab.count()) await tab.click(); else await p.locator('sky-tab-button, .sky-tab-button', { hasText: cap }).first().click();
      await p.waitForTimeout(SETTLE);
      return p.locator('[role="tabpanel"]:visible, sky-tab:visible').last();
    }
    case 'section': {
      const sec = p.locator('sky-tile, sky-box, section, sky-page-section', { hasText: cap }).first();
      if (await sec.count()) { await sec.scrollIntoViewIfNeeded(); await p.waitForTimeout(800); return sec; }
      await p.getByText(cap, { exact: true }).first().scrollIntoViewIfNeeded();
      return p;
    }
    case 'action': {
      if (step.sky?.rowText) {
        const row = p.locator('.ag-row').filter({ hasText: step.sky.rowText }).first();
        const menuBtn = row.locator('.ag-cell sky-dropdown button').first();
        if (await menuBtn.count()) await menuBtn.click();
        // No row menu: click the label text, never the row centre (rows can contain external links).
        else await row.getByText(step.sky.rowText, { exact: true }).first().click();
        await p.waitForTimeout(600);
      }
      const role = step.sky?.role ?? 'button';
      const ctl = p.getByRole(role, { name: cap, exact: true }).first();
      if (step.noInvoke) {
        // Show only (row menu stays open with the item visible) — never click an immediate-execute action.
        const item = (await ctl.count()) ? ctl : p.getByRole('menuitem', { name: cap, exact: true }).first();
        const target = (await item.count()) ? item : p.getByText(cap, { exact: true }).first();
        const shown = await target.waitFor({ state: 'visible', timeout: cfg.browser?.skyTimeoutMs ?? 30000 }).then(() => true).catch(() => false);
        if (!shown) throw new Error(`SKY UX: action "${cap}" not found (button, menu item or link)`);
        await target.hover().catch(() => undefined);
        await p.waitForTimeout(800);
        return p;
      }
      if (await ctl.count()) await ctl.click();
      else await p.getByText(cap, { exact: true }).first().click();
      if (step.sky?.menuItem) {
        await p.waitForTimeout(600);
        await p.getByRole('menuitem', { name: step.sky.menuItem, exact: true }).click();
      }
      await p.waitForTimeout(SETTLE);
      return p;
    }
    case 'form': {
      // SKY renders forms and confirmations as dialogs; the host element differs by version (sky-modal, sky-confirm, …).
      const dialog = p.locator('[role="dialog"]:visible, [role="alertdialog"]:visible, sky-modal .sky-modal:visible, .sky-modal:visible, .sky-confirm:visible').last();
      await dialog.waitFor({ state: 'visible', timeout: cfg.browser?.skyTimeoutMs ?? 30000 });
      await p.waitForTimeout(SETTLE);
      return dialog;
    }
    default:
      throw new Error(`unknown step kind ${step.kind}`);
  }
}

// ---------- run one side ----------

async function runSide(ctx: BrowserContext, side: Side): Promise<void> {
  const stepRef = { current: 'start' };
  const page = await ctx.newPage();
  trackInFlight(page);
  page.setDefaultTimeout(side === 'classic' ? (cfg.browser?.classicTimeoutMs ?? 60000) : (cfg.browser?.skyTimeoutMs ?? 30000));
  attachRecorder(page, side, stepRef);
  await page.bringToFront();
  await page.setViewportSize(cfg.browser?.viewport ?? { width: 1400, height: 1000 });

  let scope: Page | Locator = page;
  let reachedTarget = false;
  const started = Date.now();
  let failure: { index: number; kind: string; caption?: string; code: string; message: string } | null = null;
  const steps: any[] = plan.steps[0]?.kind === 'page' || plan.steps[0]?.kind === 'functionalArea'
    ? plan.steps
    : [{ kind: 'page', pageId: plan.pageId, recordId: plan.recordId }, ...plan.steps];

  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    const label = `${i + 1}:${step.kind}${step.caption ? `:${step.caption}` : ''}`;
    stepRef.current = label;
    if (side === 'sky' && (step.sky?.skip || plan.skyMigrated === false)) {
      note(`SKY: stopped before step ${label}: not migrated yet.`);
      failure = { index: i + 1, kind: step.kind, caption: step.caption, code: 'not-migrated', message: 'skyMigrated is false / step marked sky.skip' };
      break;
    }
    log(`${side} → ${label}`);
    try {
      scope = side === 'classic' ? await classicStep(page, step) : await skyStep(page, step);
      // Each step may start data calls (tab / section / form loads) — let them finish before the next one.
      await waitForQuiet(page, `${side} (after ${label})`);
      if (i === steps.length - 1) reachedTarget = true;
    } catch (e: any) {
      const message = e.message.split('\n')[0];
      note(`${side}: step ${label} failed: ${message}`);
      const code = /timeout/i.test(message) ? 'timeout' : /not found|no element|resolved to 0/i.test(message) ? 'element-not-found' : 'unexpected-error';
      failure = { index: i + 1, kind: step.kind, caption: step.caption, code, message };
      break;
    }
  }

  // UI snip: crop to the thing the last step returned (dialog, tab panel, section); fall back to the viewport.
  const uiPng = path.join(runDir, `${side}-ui.png`);
  try {
    if (scope !== page && (await (scope as Locator).count()) !== 0) await (scope as Locator).screenshot({ path: uiPng });
    else await page.screenshot({ path: uiPng });
    summary.produced.push(path.basename(uiPng));
  } catch (e: any) {
    await page.screenshot({ path: uiPng }).catch(() => {});
    note(`${side}: cropped screenshot failed (${e.message.split('\n')[0]}); used the viewport.`);
    summary.produced.push(path.basename(uiPng));
  }

  // Let every service call finish before writing calls.json and closing — never abandon one mid-flight.
  await waitForQuiet(page, `${side} (before close)`, 45_000);
  await page.waitForTimeout(500);

  const mine = calls.filter((c) => c.side === side);
  if (!mine.length) note(`${side}: no WebShellService/UIModelingService calls were captured.`);

  summary[side] = { reachedTarget, callsCaptured: mine.length };
  // nav-plan.json is the single source of truth for -Post: a failed side makes it post a BLOCKED report.
  navResult[side] = reachedTarget
    ? { status: 'ok', failedStep: null, error: null, snip: path.basename(uiPng), durationMs: Date.now() - started }
    : {
        status: 'failed',
        failedStep: failure ? { index: failure.index, kind: failure.kind, caption: failure.caption } : null,
        error: { code: failure?.code ?? 'unexpected-error', message: failure?.message ?? 'target not reached', screenshot: path.basename(uiPng) },
        snip: null,
        durationMs: Date.now() - started,
      };
  if (side === 'classic') await classicCloseLeftovers(page).catch(() => {});
  // Close this side's page only once it is quiet (closing cancels anything still open).
  await waitForQuiet(page, `${side} (closing)`, 15_000);
  await page.close().catch(() => {});
}

// ---------- workflow.md ----------

function writeWorkflow(): void {
  const lines: string[] = [];
  lines.push(`# How to reach spec ${plan.guid}${plan.specName ? ` (${plan.specName})` : ''}`);
  lines.push('');
  if (plan.specType) lines.push(`Spec type: ${plan.specType}. Hosting page: ${plan.pageId}.`);
  lines.push('');
  lines.push('## Navigation');
  const steps: any[] = plan.steps;
  steps.forEach((s, i) => {
    let t = '';
    switch (s.kind) {
      case 'functionalArea': t = `Open functional area (faId ${s.faId}).`; break;
      case 'page': t = `Open page ${s.pageId ?? plan.pageId}${(s.recordId ?? plan.recordId) ? ` for record ${s.recordId ?? plan.recordId}` : ''}.`; break;
      case 'tab': t = `Open the **${s.caption}** tab.`; break;
      case 'section': t = `Scroll to the **${s.caption}** section.`; break;
      case 'action': t = `Click **${s.caption}**${s.classic?.menuItem ? ` → **${s.classic.menuItem}**` : ''}${s.classic?.rowText ? ` on the row "${s.classic.rowText}"` : ''}.`; break;
      case 'form': t = `The **${s.caption}** form opens. This is the form behind the GUID.`; break;
    }
    lines.push(`${i + 1}. ${t}`);
  });
  lines.push('');
  lines.push('Classic URL: `' + classicUrl({ kind: 'page' }) + '`');
  if (plan.skyMigrated === false) lines.push('SKY: this page is not migrated yet.');
  else {
    // Strip any local-dev token: it is machine-specific and has no place on the story.
    try { const u = new URL(skyUrl({ kind: 'page' })); u.searchParams.delete('_cfgbr'); u.searchParams.delete('local'); lines.push('SKY URL: `' + u.toString() + '` (choose the local database in the options picker)'); }
    catch { lines.push('SKY URL: not available (no SKY host URL was given for this run).'); }
  }
  if (plan.data?.records?.length) {
    lines.push('');
    lines.push(`## Test data (${plan.data.created ? 'created by test-data-forge for this run' : 'already existed in the local database'})`);
    plan.data.records.forEach((r: any) => lines.push(`- ${r.label} — \`${r.id}\``));
  }
  if (plan.manualSteps?.length) {
    lines.push('');
    lines.push('## Manual steps (from test-data-forge)');
    plan.manualSteps.forEach((s: string, i: number) => lines.push(`${i + 1}. ${s}`));
  }
  if (plan.prerequisites?.length) {
    lines.push('');
    lines.push('## Enablement fine print');
    plan.prerequisites.forEach((s: string) => lines.push(`- ${s}`));
  }
  lines.push('');
  lines.push('_Captured on a local Classic CRM and local SKY UX against the local database. Navigation path is inferred from spec references; correct it in the story if the real path differs._');
  fs.writeFileSync(path.join(runDir, 'workflow.md'), lines.join('\n'));
  summary.produced.push('workflow.md');
}

// ---------- main ----------

async function main(): Promise<void> {
  const { ctx, close } = await openBrowser();
  try {
    if (sideArg === 'classic' || sideArg === 'both') await runSide(ctx, 'classic');
    if (sideArg === 'sky' || sideArg === 'both') await runSide(ctx, 'sky');
  } finally {
    fs.writeFileSync(path.join(runDir, 'calls.json'), JSON.stringify(calls, null, 2));
    summary.produced.push('calls.json');
    writeWorkflow();
    fs.writeFileSync(path.join(runDir, 'capture-summary.json'), JSON.stringify(summary, null, 2));
    // Merge (don't replace) so a single-side re-run keeps the other side's result.
    const fresh = JSON.parse(fs.readFileSync(path.join(runDir, 'nav-plan.json'), 'utf8'));
    fresh.navResult = { ...(fresh.navResult ?? {}), ...navResult };
    fresh.environment = {
      classicBaseUrl: cfg.classic.baseUrl,
      database: cfg.classic.databaseName,
      skyHost: cfg.sky.hostUrl,
      skyEnvId: cfg.sky.envId || null,
      skyDevMode: !!cfg.sky.devModeUrl,
      browser: cfg.browser?.channel ?? 'chrome',
      capturedAt: new Date().toISOString(),
    };
    fs.writeFileSync(path.join(runDir, 'nav-plan.json'), JSON.stringify(fresh, null, 2));
    await close();
  }
  log('done:', JSON.stringify(summary, null, 2));
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
