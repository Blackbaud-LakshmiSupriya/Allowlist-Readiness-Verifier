/**
 * Shared helpers for the config generators: locate the PageDefinitionSpec that declares an element,
 * read section content types, and register generated configs in a folder's index.ts.
 */
import fs from 'node:fs';
import path from 'node:path';

import { DOMParser } from '@xmldom/xmldom';

import type { SectionKind, TabSectionSpec } from '../config/types';

const SPEC_ROOTS = [...(process.env.CRM_SPEC_ROOT?.split(';') ?? []), 'C:\\Projects\\Infinity\\DEV\\MAIN', 'C:\\BBCRM\\Infinity'].map((r) => r.trim()).filter(Boolean);
// Revision copies (…ServiceRevisions.Specs53\21700.Foo.Page.xml) repeat the same GUIDs with older content.
const SKIP_DIRS = /^(bin|obj|node_modules|\.git|Deploy|TestResults)$|ServiceRevisions/i;
const REVISION_COPY = /^\d+\./;

export type El = ReturnType<DOMParser['parseFromString']>['documentElement'] & object;

/** Section content element → kind; any other content type is shown as "Under construction" by SKY UX. */
export const KIND_OF: Record<string, { kind: SectionKind; idAttr: string; field: 'dataListId' | 'queryViewId' | 'viewFormId' | 'uiWidgetId' }> = {
  DataList: { kind: 'data-list', idAttr: 'ID', field: 'dataListId' },
  ListBuilder: { kind: 'list-builder', idAttr: 'QueryViewID', field: 'queryViewId' },
  DataForm: { kind: 'data-form', idAttr: 'ID', field: 'viewFormId' },
  UIWidget: { kind: 'ui-widget', idAttr: 'ID', field: 'uiWidgetId' },
};

export function fail(msg: string, code = 1): never {
  console.error(`✗ ${msg}`);
  process.exit(code);
}

export function arg(argv: string[], name: string): string | undefined {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : undefined;
}

export function guidArg(argv: string[], name: string): string | undefined {
  const v = arg(argv, name)?.replace(/[{}]/g, '').toLowerCase();
  return v && /^[0-9a-f-]{36}$/.test(v) ? v : undefined;
}

/**
 * Parse every *.Page.xml under the Infinity checkout that mentions `guid` and apply `pick`. The same
 * element GUID can be declared on several pages (shared sections / actions): `pageId` (default: the
 * generator's --page argument) chooses one; without it an ambiguous match fails and lists the pages.
 */
export function findInPageSpecs<T>(
  guid: string,
  pick: (doc: Document, file: string) => T | undefined,
  pageId: string | undefined = guidArg(process.argv.slice(2), 'page'),
): { found?: T; files: number } {
  const matches: { found: T; file: string; pageId: string; pageName: string }[] = [];
  const { files } = scanPageSpecs(guid, (parsed, file) => {
    const doc = parsed as unknown as Document;
    const found = pick(doc, file);
    if (found !== undefined) {
      const root = doc.documentElement;
      matches.push({ found, file, pageId: (root.getAttribute('ID') ?? '').toLowerCase(), pageName: root.getAttribute('Name') ?? '' });
    }
  });
  const chosen = pageId ? matches.filter((m) => m.pageId === pageId.toLowerCase()) : matches;
  if (pageId && !chosen.length && matches.length) {
    fail(`${guid} is not on page ${pageId}; it is on: ${matches.map((m) => `${m.pageName} (${m.pageId})`).join(', ')}`);
  }
  if (chosen.length > 1) {
    fail(`${guid} is declared on ${chosen.length} pages — pass --page <page guid>:\n${chosen.map((m) => `  ${m.pageId}  ${m.pageName}  (${path.basename(m.file)})`).join('\n')}`);
  }
  return { found: chosen[0]?.found, files };
}

export function readPageDefinition(guid: string): { root: El; file: string } {
  const matches: { root: El; file: string }[] = [];
  scanPageSpecs(guid.toLowerCase(), (doc, file) => {
    const root = doc.documentElement;
    if (root?.localName === 'PageDefinitionSpec' && root.getAttribute('ID')?.toLowerCase() === guid.toLowerCase()) {
      matches.push({ root, file });
    }
  });
  if (matches.length !== 1) throw new Error(`Expected one PageDefinitionSpec for ${guid}, found ${matches.length}`);
  return matches[0];
}

function scanPageSpecs(guid: string, visit: (doc: ReturnType<DOMParser['parseFromString']>, file: string) => void): { files: number } {
  // CRM_SPEC_ROOT may hold several checkouts separated by ';' (e.g. Infinity;Products, 2026-12-14): every
  // existing root is walked — the same element GUID never lives in two repos, so hits stay unambiguous.
  const roots = [...new Map(SPEC_ROOTS.filter((r) => fs.existsSync(r)).map((r) => [path.resolve(r).toLowerCase(), path.resolve(r)])).values()];
  if (!roots.length) throw new Error(`no spec checkout found — set CRM_SPEC_ROOT (a ';'-separated list is supported; tried ${SPEC_ROOTS.join(', ')})`);
  const hits: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.test(entry.name)) walk(path.join(dir, entry.name));
      } else if (/\.Page\.xml$/i.test(entry.name) && !REVISION_COPY.test(entry.name)) {
        const file = path.join(dir, entry.name);
        if (fs.readFileSync(file, 'utf8').toLowerCase().includes(guid)) hits.push(file);
      }
    }
  };
  for (const root of roots) walk(root);
  for (const file of hits) {
    const doc = new DOMParser({ onError: () => undefined }).parseFromString(fs.readFileSync(file, 'utf8'), 'text/xml');
    visit(doc, file);
  }
  return { files: hits.length };
}

export function byId(doc: Document, localName: string, guid: string): El | undefined {
  return (Array.from(doc.getElementsByTagName('*')) as unknown as El[]).find(
    (el) => el.localName === localName && (el.getAttribute('ID') ?? '').toLowerCase() === guid,
  );
}

export function childEl(el: El, name: string): El | undefined {
  return Array.from(el.childNodes).find((n) => n.nodeType === 1 && (n as El).localName === name) as El | undefined;
}

export function childEls(el: El | undefined, name: string): El[] {
  return el ? (Array.from(el.childNodes).filter((n) => n.nodeType === 1 && (n as El).localName === name) as El[]) : [];
}

export function firstChildEl(el: El): El | undefined {
  return Array.from(el.childNodes).find((n) => n.nodeType === 1) as El | undefined;
}

/** Nearest ancestor element with the given local name. */
export function ancestor(el: El, localName: string): El | undefined {
  for (let p = el.parentNode as El | null; p && p.nodeType === 1; p = p.parentNode as El | null) {
    if (p.localName === localName) return p;
  }
  return undefined;
}

/** Position of a Tab among its sibling Tab elements (= position in the rendered strip, barring hidden tabs). */
export function tabIndex(tab: El): number {
  return Math.max(0, childEls(tab.parentNode as El, 'Tab').indexOf(tab));
}

/** The sections a Tab element declares directly (<Sections><Section>…), with content type and Visible=. */
export function tabSections(tab: El): TabSectionSpec[] {
  return childEls(childEl(tab, 'Sections'), 'Section').map((s) => {
    const type = firstChildEl(s)?.localName ?? 'unknown';
    return {
      id: (s.getAttribute('ID') ?? '').toLowerCase(),
      caption: s.getAttribute('Caption') ?? '',
      type,
      supported: type in KIND_OF,
      ...(s.getAttribute('Visible') ? { visible: s.getAttribute('Visible')! } : {}),
    };
  });
}

export const kebab = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const camel = (s: string): string => kebab(s).replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase()).replace(/^(\d)/, '_$1');
export const esc = (s: string): string => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

/** Config file in `dir` or its generated/ folder (not index.ts) that already carries `storyId: <story>`, if any. */
export function existingConfig(dir: string, story: number): { file: string; key: string } | undefined {
  for (const sub of ['', 'generated']) {
    const d = path.join(dir, sub);
    if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d).filter((x) => x.endsWith('.ts') && x !== 'index.ts')) {
      const text = fs.readFileSync(path.join(d, f), 'utf8');
      if (new RegExp(`storyId:\\s*${story}\\b`).test(text)) return { file: path.posix.join(sub, f), key: text.match(/key:\s*'([^']+)'/)?.[1] ?? '' };
    }
  }
  return undefined;
}

/**
 * Generated configs hold local test data (record ids) — they go to the git-ignored `<dir>/generated/`
 * folder, which the folder's index.ts loads at run time, so nothing tracked is touched.
 */
export function generatedDir(dir: string): string {
  const d = path.join(dir, 'generated');
  fs.mkdirSync(d, { recursive: true });
  return d;
}

/**
 * A section caption that is an expression ("=String.Concat(Me.Globals.GetResourceString("PhilanthropicGifts"), …)")
 * renders as the resource text plus a dynamic suffix (totals, counts). The page's .resx sits next to the page
 * spec; its first GetResourceString key gives the static prefix the drivers match on (captionMatch 'prefix').
 */
export function resolveCaption(raw: string, pageFile: string): { caption: string; dynamic: boolean } {
  if (!raw.trim().startsWith('=')) return { caption: raw, dynamic: false };
  const key = raw.match(/GetResourceString\(\s*(?:&quot;|")([^"&]+)(?:&quot;|")\s*\)/)?.[1];
  if (key) {
    const resx = pageFile.replace(/\.xml$/i, '.resx');
    if (fs.existsSync(resx)) {
      const value = fs.readFileSync(resx, 'utf8').match(new RegExp(`<data name="${key}"[^>]*>\\s*<value>([^<]*)</value>`))?.[1];
      if (value) return { caption: value.trim(), dynamic: true };
    }
    // No resource file: split the CamelCase key ("PhilanthropicGifts" → "Philanthropic gifts").
    const words = key.replace(/([a-z])([A-Z])/g, '$1 $2').split(' ');
    return { caption: words.map((w, i) => (i ? w.toLowerCase() : w)).join(' '), dynamic: true };
  }
  return { caption: raw, dynamic: true };
}
