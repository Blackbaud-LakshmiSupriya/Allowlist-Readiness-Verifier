#!/usr/bin/env node
/**
 * Launch a real Edge/Chrome window with a DEDICATED, throwaway profile and a
 * remote-debugging port, so drive.js can control it over CDP across many
 * separate invocations. The browser outlives this script.
 *
 * Why this exists: SSO/MFA-gated apps can't be reached by a headless scan
 * without credentials. A real browser window lets the user complete sign-in
 * themselves (corporate SSO often signs in automatically via the OS account),
 * and a fresh profile avoids the "profile already in use" crash you get when
 * pointing automation at the user's everyday browser profile.
 *
 * Usage:
 *   node launch-browser.js --url https://app.example.com [options]
 *   node launch-browser.js --close [--port 9222]
 *
 * Options:
 *   --url <url>             Page to open.
 *   --port <n>              Remote-debugging port (default 9222).
 *   --browser <edge|chrome> Which installed browser to use (default: edge, falls back to chrome).
 *   --browser-path <path>   Explicit browser executable.
 *   --profile-dir <path>    Dedicated profile directory (default: <tmp>/wcag-audit-profile).
 *   --window-size <W,H>     Window size (default 1500,900 -- wide enough for desktop layouts).
 *   --close                 Close the browser listening on --port and exit.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

function parseArgs(argv) {
  const a = { port: 9222, browser: 'edge', windowSize: '1500,900' };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    const v = () => argv[++i];
    if (k === '--url') a.url = v();
    else if (k === '--port') a.port = parseInt(v(), 10);
    else if (k === '--browser') a.browser = v();
    else if (k === '--browser-path') a.browserPath = v();
    else if (k === '--profile-dir') a.profileDir = v();
    else if (k === '--window-size') a.windowSize = v();
    else if (k === '--close') a.close = true;
    else if (k === '--help' || k === '-h') { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0]); process.exit(0); }
    else { console.error(`Unknown argument: ${k}`); process.exit(1); }
  }
  return a;
}

function candidates(browser) {
  const pf = process.env['ProgramFiles'] || 'C:\\Program Files';
  const pf86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
  const local = process.env['LOCALAPPDATA'] || '';
  const edge = [
    path.join(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    path.join(pf, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/microsoft-edge',
  ];
  const chrome = [
    path.join(pf, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    path.join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    path.join(local, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
  ];
  return browser === 'chrome' ? [...chrome, ...edge] : [...edge, ...chrome];
}

// Refuse the user's everyday profile: automation on a live profile crashes if
// the browser is open, and it mixes test traffic with personal browsing state.
function looksLikeRealProfile(dir) {
  const d = path.resolve(dir).toLowerCase();
  return /[\\/](microsoft[\\/]edge|google[\\/]chrome)[\\/]user data$/.test(d)
    || /library[\\/]application support[\\/](google[\\/]chrome|microsoft edge)$/.test(d)
    || /\.config[\\/](google-chrome|microsoft-edge)$/.test(d);
}

async function cdpVersion(port) {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/json/version`);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

// A brand-new profile can swap its first tab right after start-up (first-run pages), which makes an
// immediate drive.js connection hit a closed tab. Wait until the set of open tabs stops changing.
async function waitForStableTabs(port) {
  let last = '';
  let stableFor = 0;
  for (let i = 0; i < 30 && stableFor < 4; i++) {
    let ids = '';
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      ids = (await res.json()).filter((t) => t.type === 'page').map((t) => t.id).sort().join(',');
    } catch {}
    stableFor = ids && ids === last ? stableFor + 1 : 0;
    last = ids;
    await new Promise((r) => setTimeout(r, 500));
  }
}

async function closeBrowser(port) {
  const { chromium } = require('playwright');
  const browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
  const session = await browser.newBrowserCDPSession();
  await session.send('Browser.close').catch(() => {});
  console.log(`Closed browser on port ${port}.`);
}

async function main() {
  const a = parseArgs(process.argv);

  if (a.close) {
    if (!(await cdpVersion(a.port))) { console.log(`Nothing listening on port ${a.port}.`); return; }
    await closeBrowser(a.port);
    return;
  }

  const existing = await cdpVersion(a.port);
  if (existing) {
    console.log(`A browser is already listening on port ${a.port} (${existing.Browser}). Reusing it -- drive.js can connect now.`);
    return;
  }

  const exe = a.browserPath || candidates(a.browser).find((p) => p && fs.existsSync(p));
  if (!exe) { console.error('No Edge or Chrome executable found. Pass --browser-path.'); process.exit(1); }

  const profileDir = path.resolve(a.profileDir || path.join(os.tmpdir(), 'wcag-audit-profile'));
  if (looksLikeRealProfile(profileDir)) {
    console.error(`Refusing to use ${profileDir}: that is an everyday browser profile. Use a dedicated --profile-dir.`);
    process.exit(1);
  }
  fs.mkdirSync(profileDir, { recursive: true });

  const args = [
    `--remote-debugging-port=${a.port}`,
    `--user-data-dir=${profileDir}`,
    `--window-size=${a.windowSize}`,
    '--no-first-run',
    '--no-default-browser-check',
    // Build the full accessibility tree up front so OS-level readers (UI Automation -> Narrator) see it immediately.
    '--force-renderer-accessibility',
    // Without these, a window behind other windows stops painting and screenshots hang.
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding',
    '--disable-background-timer-throttling',
  ];
  if (a.url) args.push(a.url);

  const child = spawn(exe, args, { detached: true, stdio: 'ignore' });
  child.unref();

  for (let i = 0; i < 40; i++) {
    const v = await cdpVersion(a.port);
    if (v) {
      await waitForStableTabs(a.port);
      console.log(`Launched ${v.Browser} (pid ${child.pid}) on port ${a.port}.`);
      console.log(`Profile: ${profileDir}`);
      console.log('If the app shows a sign-in page, ask the user to complete it in that window, then continue with drive.js.');
      return;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  console.error(`Browser started but the CDP endpoint on port ${a.port} never came up.`);
  process.exit(1);
}

main().catch((e) => { console.error(e); process.exit(1); });
