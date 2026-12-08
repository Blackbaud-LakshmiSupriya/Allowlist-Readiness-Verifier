/**
 * SKY "Dev Mode: local" host URL — built the same way @blackbaud-internal/skyux-angular-builders does
 * (create-host-url.js): `<host>/<baseHref>/?local=true&_cfgbr=<brotli(JSON config) as base64url>`.
 * Dev builds use un-hashed asset names, so the URL is stable across `ng serve` restarts and never
 * has to be copied from the ng serve output.
 *
 *   npx tsx src/sky-dev-url.ts -- --config config.json     → prints the URL (or nothing + exit 2)
 */
import * as fs from 'node:fs';
import * as https from 'node:https';
import * as zlib from 'node:zlib';

const DEFAULT_LOCAL_URL = 'https://localhost:4200/infinity/';
const SCRIPTS = ['polyfills.js', 'vendor.js', 'main.js'];
const STYLES = ['styles.css'];

export interface SkyDevModeResult {
  url: string | null;
  /** Why no URL was produced, or where it came from. */
  reason: string;
}

function headOk(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    // ng serve uses a self-signed dev certificate.
    const req = https.request(url, { method: 'HEAD', rejectUnauthorized: false, timeout: 5000 }, (res) => {
      res.resume();
      resolve((res.statusCode ?? 0) < 400);
    });
    req.on('timeout', () => req.destroy());
    req.on('error', () => resolve(false));
    req.end();
  });
}

export function buildSkyDevModeUrl(hostUrl: string, localUrl = DEFAULT_LOCAL_URL): string {
  const local = new URL(localUrl.endsWith('/') ? localUrl : `${localUrl}/`);
  const host = new URL(hostUrl);
  // Key order matters only for byte-identical output with the builder; the host accepts any order.
  const config = {
    host: { url: host.origin },
    localUrl: local.toString(),
    scripts: SCRIPTS.map((name) => ({ name, type: 'script' })),
    stylesheets: STYLES.map((name) => ({ name, type: 'stylesheet' })),
    rootElementTagName: 'app-root',
  };
  const encoded = zlib
    .brotliCompressSync(JSON.stringify(config), { params: { [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_TEXT } })
    .toString('base64url');
  return `${host.origin}${local.pathname}?local=true&_cfgbr=${encoded}`;
}

/**
 * Resolution order: explicit `sky.devModeUrl` (override) → built from `sky.localUrl`
 * (default https://localhost:4200/infinity/) when ng serve is actually serving the bundle.
 */
export async function resolveSkyDevModeUrl(sky: { hostUrl: string; devModeUrl?: string; localUrl?: string }): Promise<SkyDevModeResult> {
  if (sky.devModeUrl) return { url: sky.devModeUrl, reason: 'sky.devModeUrl (explicit override)' };
  const localUrl = sky.localUrl || DEFAULT_LOCAL_URL;
  const base = localUrl.endsWith('/') ? localUrl : `${localUrl}/`;
  const missing: string[] = [];
  for (const f of [...SCRIPTS, ...STYLES]) if (!(await headOk(base + f))) missing.push(f);
  if (missing.length) {
    return { url: null, reason: `ng serve is not serving ${base} (missing: ${missing.join(', ')}) — start ng serve in skyux-spa-infinity` };
  }
  return { url: buildSkyDevModeUrl(sky.hostUrl, localUrl), reason: `built from ${base}` };
}

if (require.main === module) {
  const i = process.argv.indexOf('--config');
  const cfg = JSON.parse(fs.readFileSync(i >= 0 ? process.argv[i + 1] : 'config.json', 'utf8').replace(/^﻿/, ''));
  resolveSkyDevModeUrl(cfg.sky).then((r) => {
    if (r.url) console.log(r.url);
    else console.error(r.reason);
    process.exit(r.url ? 0 : 2);
  });
}
