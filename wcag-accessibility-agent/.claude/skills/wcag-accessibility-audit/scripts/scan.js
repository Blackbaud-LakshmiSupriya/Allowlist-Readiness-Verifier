#!/usr/bin/env node
/**
 * WCAG Automated Scanner
 * ------------------------------------------------------------
 * Drives a real browser with Playwright, injects axe-core, and
 * runs automated WCAG 2.2 (A/AA) + WCAG 2.1 (A/AA) rule checks
 * against one or more pages of a web application.
 *
 * Usage:
 *   node scan.js --url https://myapp.example.com [options]
 *
 * Options:
 *   --url <url>              Required. Starting URL to scan.
 *   --max-pages <n>          Crawl up to n same-origin pages (default: 1).
 *   --wait <ms>              Extra wait after page load, for SPAs (default: 1500).
 *   --wait-for <selector>    CSS selector to wait for before scanning (optional).
 *   --storage-state <file>   Playwright storageState JSON for authenticated sessions (optional).
 *   --viewport <WxH>         Viewport size, e.g. 1366x768 (default: 1280x800).
 *   --tags <list>            Comma-separated axe tags (default: wcag2a,wcag2aa,wcag21a,wcag21aa,wcag22aa).
 *   --output <file>          Output JSON path (default: ./results/scan-<timestamp>.json).
 *   --headed                 Run with a visible browser window (default: headless).
 *   --channel <name>         Use an installed browser instead of Playwright's Chromium
 *                            (msedge|chrome); skips `npx playwright install chromium`.
 *   --exclude <selectors>    Comma-separated CSS selectors to exclude from the axe scan (optional).
 *   --fail-on <impact>       Exit with code 1 if any violation at/above this impact is found
 *                            (critical|serious|moderate|minor). Useful for CI gates. Default: never fail.
 *   --help, -h               Show this help and exit.
 *
 * Requires: npm install playwright axe-core   (then: npx playwright install chromium)
 */

const fs = require('fs');
const path = require('path');

const HELP_TEXT = `WCAG Automated Scanner

Usage:
  node scan.js --url https://myapp.example.com [options]

Options:
  --url <url>              Required. Starting URL to scan.
  --max-pages <n>          Crawl up to n same-origin pages (default: 1).
  --wait <ms>              Extra wait after page load, for SPAs (default: 1500).
  --wait-for <selector>    CSS selector to wait for before scanning (optional).
  --storage-state <file>   Playwright storageState JSON for authenticated sessions (optional).
  --viewport <WxH>         Viewport size, e.g. 1366x768 (default: 1280x800).
  --tags <list>            Comma-separated axe tags (default: wcag2a,wcag2aa,wcag21a,wcag21aa,wcag22aa).
  --output <file>          Output JSON path (default: ./results/scan-<timestamp>.json).
  --headed                 Run with a visible browser window (default: headless).
  --channel <name>         Use an installed browser (msedge|chrome) instead of
                           Playwright's Chromium; no browser download needed.
  --exclude <selectors>    Comma-separated CSS selectors to exclude from the axe scan.
  --fail-on <impact>       Exit 1 if any violation at/above this impact is found
                           (critical|serious|moderate|minor).
  --help, -h               Show this help and exit.

Requires: npm install playwright axe-core   (then: npx playwright install chromium)
`;

const IMPACT_RANK = { minor: 1, moderate: 2, serious: 3, critical: 4 };

function parseArgs(argv) {
  const args = { maxPages: 1, wait: 1500, viewport: '1280x800', tags: 'wcag2a,wcag2aa,wcag21a,wcag21aa,wcag22aa', headed: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    const val = () => argv[++i];
    switch (a) {
      case '--help':
      case '-h':
        console.log(HELP_TEXT);
        process.exit(0);
        break;
      case '--url': args.url = val(); break;
      case '--max-pages': args.maxPages = parseInt(val(), 10); break;
      case '--wait': args.wait = parseInt(val(), 10); break;
      case '--wait-for': args.waitFor = val(); break;
      case '--storage-state': args.storageState = val(); break;
      case '--viewport': args.viewport = val(); break;
      case '--tags': args.tags = val(); break;
      case '--output': args.output = val(); break;
      case '--headed': args.headed = true; break;
      case '--channel': args.channel = val(); break;
      case '--exclude': args.exclude = val(); break;
      case '--fail-on': args.failOn = val(); break;
      default:
        console.error(`Unknown argument: ${a}\n`);
        console.error(HELP_TEXT);
        process.exit(1);
    }
  }
  if (!args.url) {
    console.error('Error: --url is required.\n');
    console.error(HELP_TEXT);
    process.exit(1);
  }
  if (args.failOn && !(args.failOn in IMPACT_RANK)) {
    console.error(`Error: --fail-on must be one of: ${Object.keys(IMPACT_RANK).join(', ')}`);
    process.exit(1);
  }
  return args;
}

function sameOrigin(a, b) {
  try {
    const ua = new URL(a);
    const ub = new URL(b);
    return ua.origin === ub.origin;
  } catch {
    return false;
  }
}

async function main() {
  const args = parseArgs(process.argv);
  const { chromium } = require('playwright');

  let axeSource;
  try {
    axeSource = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
  } catch (e) {
    console.error('Could not find axe-core. Run: npm install axe-core');
    process.exit(1);
  }

  const [w, h] = args.viewport.split('x').map(Number);
  const tagList = args.tags.split(',').map((t) => t.trim());

  const browser = await chromium.launch({ headless: !args.headed, ...(args.channel ? { channel: args.channel } : {}) });
  const contextOptions = { viewport: { width: w, height: h } };
  if (args.storageState) contextOptions.storageState = args.storageState;
  const context = await browser.newContext(contextOptions);
  const page = await context.newPage();

  const visited = new Set();
  const queue = [args.url];
  const pageResults = [];

  while (queue.length && visited.size < args.maxPages) {
    const url = queue.shift();
    if (visited.has(url)) continue;
    visited.add(url);

    console.error(`Scanning: ${url}`);
    try {
      await page.goto(url, { waitUntil: 'load', timeout: 60000 });
    } catch (e) {
      pageResults.push({ url, error: `Navigation failed: ${e.message}` });
      continue;
    }
    // SPAs with polling or websockets never reach networkidle; give it a short chance, then move on.
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});

    if (args.waitFor) {
      try {
        await page.waitForSelector(args.waitFor, { timeout: 10000 });
      } catch {
        // proceed anyway; note it in the result
      }
    }
    await page.waitForTimeout(args.wait);

    let axeResults;
    try {
      await page.addScriptTag({ content: axeSource });
      const excludeSelectors = args.exclude ? args.exclude.split(',').map((s) => s.trim()) : [];
      axeResults = await page.evaluate(
        async ({ tags, exclude }) => {
          const context = exclude.length ? { exclude: exclude.map((s) => [s]) } : document;
          return await window.axe.run(context, { runOnly: { type: 'tag', values: tags } });
        },
        { tags: tagList, exclude: excludeSelectors }
      );
    } catch (e) {
      pageResults.push({ url, error: `axe-core scan failed: ${e.message}` });
      continue;
    }

    pageResults.push({
      url,
      axeVersion: axeResults.testEngine.version,
      violationCount: axeResults.violations.length,
      incompleteCount: axeResults.incomplete.length,
      passCount: axeResults.passes.length,
      violations: axeResults.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        description: v.description,
        help: v.help,
        helpUrl: v.helpUrl,
        wcagTags: v.tags.filter((t) => /^wcag/.test(t)),
        nodes: v.nodes.map((n) => ({
          target: n.target,
          html: n.html,
          failureSummary: n.failureSummary,
        })),
      })),
      incomplete: axeResults.incomplete.map((v) => ({
        id: v.id,
        impact: v.impact,
        description: v.description,
        help: v.help,
        helpUrl: v.helpUrl,
        wcagTags: v.tags.filter((t) => /^wcag/.test(t)),
        nodeCount: v.nodes.length,
        targets: v.nodes.map((n) => n.target),
      })),
    });

    if (visited.size < args.maxPages) {
      const links = await page.$$eval('a[href]', (as) => as.map((a) => a.href));
      for (const raw of links) {
        // Drop in-page anchors (#section) but keep hash routes (#/path), which are separate SPA views.
        const link = /#\/./.test(raw) ? raw : raw.split('#')[0];
        if (sameOrigin(link, args.url) && !visited.has(link) && !queue.includes(link)) {
          queue.push(link);
        }
      }
    }
  }

  await browser.close();

  const summary = {
    scannedAt: new Date().toISOString(),
    startUrl: args.url,
    pagesScanned: pageResults.length,
    tagsUsed: tagList,
    totalViolations: pageResults.reduce((s, p) => s + (p.violationCount || 0), 0),
    totalIncomplete: pageResults.reduce((s, p) => s + (p.incompleteCount || 0), 0),
    violationsByImpact: {},
  };
  for (const p of pageResults) {
    for (const v of p.violations || []) {
      summary.violationsByImpact[v.impact] = (summary.violationsByImpact[v.impact] || 0) + 1;
    }
  }

  const output = { summary, pages: pageResults };
  const outPath = args.output || path.join('results', `scan-${Date.now()}.json`);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(output, null, 2));

  console.error(`\nDone. ${summary.totalViolations} violations across ${summary.pagesScanned} page(s).`);
  console.error(`Results written to: ${outPath}`);

  if (args.failOn) {
    const threshold = IMPACT_RANK[args.failOn];
    const worst = Object.keys(summary.violationsByImpact).reduce(
      (max, impact) => Math.max(max, IMPACT_RANK[impact] || 0),
      0
    );
    if (worst >= threshold) {
      console.error(`Failing: found a violation at or above "${args.failOn}" impact.`);
      process.exit(1);
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
