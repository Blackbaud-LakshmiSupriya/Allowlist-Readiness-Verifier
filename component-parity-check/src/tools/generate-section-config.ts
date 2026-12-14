/**
 * Section config generator — section GUID + story + test record → src/config/sections/generated/<key>.ts
 * (git-ignored, loaded by src/config/sections/index.ts). Handles the four section types SKY UX renders.
 *
 *   npx tsx src/tools/generate-section-config.ts --guid <section guid> --story 4017420 --record <guid> [--page <page guid>] [--record-label "Robert Hernandez"] [--key x] [--force]
 *
 * The owning PageDefinitionSpec is found by scanning *.Page.xml under the Infinity checkout
 * (CRM_SPEC_ROOT, else C:\Projects\Infinity\DEV\MAIN, else C:\BBCRM\Infinity; ServiceRevisions /
 * Deploy / bin / obj copies are skipped). From it: page id + name, the enclosing tab (id, caption — or
 * its index when the caption is an expression), section caption and kind with its data list /
 * query view / view form / UI widget id.
 *
 * Exit codes: 0 written (or already present) · 1 bad input / not found · 2 section type SKY UX cannot
 * render (Report, Calendar, Dashboard, …) — nothing to test.
 */
import fs from 'node:fs';
import path from 'node:path';

import type { SectionKind } from '../config/types';

import { KIND_OF, ancestor, arg, byId, camel, childEl, esc, existingConfig, generatedDir, fail, findInPageSpecs, firstChildEl, guidArg, kebab, resolveCaption, tabIndex } from './spec-files';

const SECTIONS_DIR = path.join(__dirname, '..', 'config', 'sections');

interface Found {
  file: string;
  page: { id: string; name: string };
  tab?: { id: string; caption: string; index: number };
  /** Set when the section's tab is itself nested in a tab (the section sits on a sub-tab). */
  parentTab?: { id: string; caption: string };
  section: { caption: string; dynamic: boolean; hideCaption: boolean; visible?: string; kind: SectionKind; field: string; id: string };
}

function main(): void {
  const argv = process.argv.slice(2);
  const guid = guidArg(argv, 'guid');
  const story = Number(arg(argv, 'story'));
  const record = guidArg(argv, 'record');
  if (!guid) fail('--guid <section guid> is required');
  if (!Number.isFinite(story) || story <= 0) fail('--story <ADO story id> is required');
  const recordless = argv.includes('--recordless');
  if (!record && !recordless) fail('--record <test record guid> is required (the page context record), or --recordless for a page that opens without a record (no ContextRecordType)');
  const recordLabel = arg(argv, 'record-label');
  const force = argv.includes('--force');

  const existing = existingConfig(SECTIONS_DIR, story);
  if (existing && !force) {
    console.log(`= story ${story} already configured in src/config/sections/${existing.file}`);
    console.log(`KEY=${existing.key}`);
    return;
  }

  const { found, files } = findInPageSpecs<Found>(guid!, (doc, file) => {
    const section = byId(doc, 'Section', guid!);
    if (!section) return undefined;
    const contentName = Object.keys(KIND_OF).find((k) => childEl(section, k));
    if (!contentName) {
      const other = firstChildEl(section)?.localName ?? 'unknown';
      fail(`section ${guid} is a ${other} section — SKY UX renders only DataList, ListBuilder, DataForm and UIWidget sections ("Under construction" placeholder otherwise); nothing to test`, 2);
    }
    const spec = KIND_OF[contentName];
    const tab = ancestor(section, 'Tab');
    const parentTab = tab ? ancestor(tab, 'Tab') : undefined;
    const root = doc.documentElement;
    return {
      file,
      page: { id: (root.getAttribute('ID') ?? '').toLowerCase(), name: root.getAttribute('Name') ?? path.basename(file, '.Page.xml') },
      tab: tab ? { id: (tab.getAttribute('ID') ?? '').toLowerCase(), caption: tab.getAttribute('Caption') ?? '', index: tabIndex(tab) } : undefined,
      parentTab: parentTab ? { id: (parentTab.getAttribute('ID') ?? '').toLowerCase(), caption: parentTab.getAttribute('Caption') ?? '' } : undefined,
      section: {
        ...resolveCaption(section.getAttribute('Caption') ?? '', file),
        // HideCaption="true": the spec caption is never rendered; the content (a chart, a widget) shows its own
        // heading, which only the screen knows.
        hideCaption: /^true$/i.test(section.getAttribute('HideCaption') ?? ''),
        visible: section.getAttribute('Visible') ?? undefined,
        kind: spec.kind,
        field: spec.field,
        id: (childEl(section, contentName)!.getAttribute(spec.idAttr) ?? '').toLowerCase(),
      },
    };
  });
  if (!found) fail(`no PageDefinitionSpec defines a Section with ID ${guid} (${files} page file(s) only reference it)`);
  const { page, tab, section } = found!;
  if (!tab) fail(`section ${guid} is not inside a tab (summary / explorer-bar section) — not supported by the page/tab navigation`);
  if (!section.id) fail(`the ${section.kind} element of section ${guid} has no id attribute`);

  const dynamicTab = tab!.caption.trim().startsWith('=');
  // An expression caption was resolved through the page's .resx (matched as a prefix on screen); only an
  // EMPTY caption (common for UI widgets) still needs a person.
  const dynamicCaption = !section.caption.trim() || section.hideCaption;
  const captionTodo = section.hideCaption
    ? ` // TODO: the spec caption "${esc(section.caption)}" is hidden (HideCaption) — set the heading the content renders on screen (the tab run lists it under "Sections on the tab (rendered)")`
    : ' // TODO: the spec caption is empty — set the caption as rendered on screen';
  let key = arg(argv, 'key') ?? kebab(`${page.name}-${dynamicCaption ? `section-${guid!.slice(0, 8)}` : section.caption}`);
  let file = path.join(generatedDir(SECTIONS_DIR), `${key}.ts`);
  // The same caption can sit on two tabs of one page ("Model scores and ratings" on Wealth Summary and on Model
  // Scores): a file that belongs to ANOTHER story keeps its name, this one gets the tab in its name.
  if (fs.existsSync(file) && !arg(argv, 'key') && !new RegExp(`storyId:\\s*${story}\\b`).test(fs.readFileSync(file, 'utf8'))) {
    key = kebab(`${key}-${tab!.caption && !dynamicTab ? tab!.caption : guid!.slice(0, 8)}`);
    file = path.join(generatedDir(SECTIONS_DIR), `${key}.ts`);
  }
  if (fs.existsSync(file) && !force) fail(`${path.relative(process.cwd(), file)} exists — pass --force to overwrite`);

  const ident = camel(key);
  const lines = [
    `import type { FeatureConfig } from '../../types';`,
    ``,
    `/**`,
    ` * Generated by src/tools/generate-section-config.ts from ${path.basename(found!.file)}.`,
    ` * Review the TODOs before the first run.`,
    ` */`,
    `export const ${ident}: FeatureConfig = {`,
    `  key: '${esc(key)}',`,
    `  title: '${esc(`${page.name} — ${section.caption}`)}',`,
    `  specFile: '${esc(path.basename(found!.file))}',`,
    `  page: { id: '${page.id}', name: '${esc(page.name)}' },`,
    `  records: { positive: { id: '${record ?? ''}', label: '${esc(recordLabel ?? record ?? 'no record (the page opens without one)')}' } },`,
    ...(found!.parentTab ? [`  parentTab: { id: '${found!.parentTab.id}', caption: '${esc(found!.parentTab.caption)}' }, // the section sits on a sub-tab`] : []),
    dynamicTab
      ? `  tab: { id: '${tab!.id}', index: ${tab!.index} }, // caption is an expression (${esc(tab!.caption)}) — located by position`
      : `  tab: { id: '${tab!.id}', caption: '${esc(tab!.caption)}' },`,
    `  section: {`,
    `    id: '${guid}',`,
    `    storyId: ${story},`,
    `    caption: '${section.hideCaption ? '' : esc(section.caption)}',${dynamicCaption ? captionTodo : ''}`,
    ...(section.dynamic ? [`    captionMatch: 'prefix', // the spec caption is an expression (resource text + totals / counts) — match the start only`] : []),
    ...(section.visible ? [`    visible: '${esc(section.visible)}', // the section may be hidden for a record — pick one where this is true`] : []),
    `    kind: '${section.kind}',`,
    `    ${section.field}: '${section.id}',`,
    `  },`,
    `  actions: [],`,
    `};`,
    ``,
  ];
  fs.writeFileSync(file, lines.join('\n'));

  console.log(`✓ ${path.relative(process.cwd(), file)} — ${page.name} › ${dynamicTab ? `tab #${tab!.index}` : tab!.caption} › ${section.caption} (${section.kind})`);
  if (section.hideCaption) console.log(`! the section hides its spec caption "${section.caption}" (HideCaption) — set the heading its content renders on screen in the config before running`);
  else if (dynamicCaption) console.log('! the spec caption is an expression or empty — set the caption as rendered on screen in the config before running');
  console.log(`KEY=${key}`);
}

main();
