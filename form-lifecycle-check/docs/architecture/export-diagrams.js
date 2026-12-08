// Renders each Mermaid diagram of docs/architecture/index.html to PNG (2x) + SVG using the same
// Chrome channel the framework uses. Each SVG is captured in isolation (blank page sized to the
// diagram) so page CSS cannot offset or clip it.
//
//   cd form-lifecycle-check && node docs/architecture/export-diagrams.js
//
// Requires the framework's dev dependencies (npm install) — Playwright is resolved from this repo.
const path = require('path');
const fs = require('fs');

const HERE = __dirname;
const FRAMEWORK = path.resolve(HERE, '..', '..');
const { chromium } = require(require.resolve('@playwright/test', { paths: [FRAMEWORK] }));

const PAGE = 'file:///' + path.join(HERE, 'index.html').replace(/\\/g, '/');
const NAMES = ['01-big-picture', '02-safe-mode-action', '03-deep-mode-lifecycle'];

(async () => {
  const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'chrome', headless: true, args: ['--do-not-de-elevate'] });
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  await page.goto(PAGE);
  await page.waitForFunction((n) => document.querySelectorAll('.mermaid svg').length === n, NAMES.length);
  const svgs = await page.$$eval('.mermaid svg', (els) =>
    els.map((el) => ({ html: el.outerHTML, w: Math.ceil(el.viewBox.baseVal.width), h: Math.ceil(el.viewBox.baseVal.height) })),
  );
  await page.close();

  for (let i = 0; i < NAMES.length; i++) {
    const { html, w, h } = svgs[i];
    // Pin the SVG to its own viewBox size; Mermaid emits width="100%" + max-width.
    const pinned = html
      .replace(/\swidth="100%"/, ` width="${w}" height="${h}"`)
      .replace(/style="max-width:[^"]*"/, `style="max-width:none;display:block"`);
    fs.writeFileSync(path.join(HERE, `${NAMES[i]}.svg`), pinned, 'utf8');

    const p = await browser.newPage({ viewport: { width: w + 32, height: h + 32 }, deviceScaleFactor: 2 });
    await p.setContent(
      `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:16px;background:#fff;font-family:"Segoe UI",system-ui,sans-serif}</style></head><body>${pinned}</body></html>`,
    );
    await p.waitForTimeout(200);
    await p.screenshot({ path: path.join(HERE, `${NAMES[i]}.png`), fullPage: true });
    await p.close();
    console.log(`${NAMES[i]}: ${w}x${h} css px`);
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
