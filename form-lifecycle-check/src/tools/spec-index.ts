/**
 * Spec-catalog index over the local Infinity checkout (Blackbaud.AppFx.*.Catalog folders).
 *
 * Root attributes (ID, DataFormInstanceID, Name, FormHeader …) are read from the head of every XML
 * file once per run; page specs (*.Page.xml) are scanned in full for the action GUIDs of interest.
 */
import fs from 'node:fs';
import path from 'node:path';

import { DOMParser } from '@xmldom/xmldom';

export const SPEC_ROOT = (process.env.CRM_SPEC_ROOT ?? 'C:\\Projects\\Infinity\\DEV\\MAIN').split(';')[0].trim();

export interface SpecHead {
  file: string;
  specType: string;
  id?: string;
  dataFormInstanceId?: string;
  name?: string;
  formHeader?: string;
  recordType?: string;
}

const GUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

export class SpecIndex {
  readonly byId = new Map<string, SpecHead>();
  readonly byFormId = new Map<string, SpecHead>();
  readonly pages: string[] = [];
  readonly catalogs: string[] = [];

  static build(root = SPEC_ROOT): SpecIndex {
    const idx = new SpecIndex();
    if (!fs.existsSync(root)) throw new Error(`Infinity spec root not found: ${root} (set CRM_SPEC_ROOT)`);
    for (const dir of fs.readdirSync(root, { withFileTypes: true })) {
      if (dir.isDirectory() && /\.Catalog$/i.test(dir.name)) idx.catalogs.push(path.join(root, dir.name));
    }
    for (const cat of idx.catalogs) idx.#walk(cat);
    return idx;
  }

  #walk(dir: string): void {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (!/^(bin|obj|\.git|node_modules)$/i.test(e.name)) this.#walk(p);
        continue;
      }
      if (!/\.xml$/i.test(e.name)) continue;
      if (/\.Page\.xml$/i.test(e.name)) this.pages.push(p);
      const head = readHead(p);
      if (!head) continue;
      if (head.id) this.byId.set(head.id.toLowerCase(), head);
      if (head.dataFormInstanceId) this.byFormId.set(head.dataFormInstanceId.toLowerCase(), head);
    }
  }

  /** Page spec files containing ANY of the given GUIDs (case-insensitive), keyed by lower-cased GUID. */
  findPagesContaining(guids: string[]): Map<string, string[]> {
    const wanted = [...new Set(guids.map((g) => g.toLowerCase()))];
    const hits = new Map<string, string[]>();
    for (const file of this.pages) {
      const text = fs.readFileSync(file, 'utf8').toLowerCase();
      for (const g of wanted) if (text.includes(g)) hits.set(g, [...(hits.get(g) ?? []), file]);
    }
    return hits;
  }

  /** Locate a CLR custom-action script (e.g. AddressDeleteAction.js) in the deployed htmlforms folder. */
  findScript(objectName: string): string | undefined {
    const short = objectName.split('.').pop() ?? objectName;
    const roots = [path.join(SPEC_ROOT, 'Blackbaud.AppFx.Server', 'Deploy', 'browser', 'htmlforms')];
    for (const r of roots) {
      if (!fs.existsSync(r)) continue;
      const hit = findFile(r, new RegExp(`^${short}\\.js$`, 'i'));
      if (hit) return hit;
    }
    return undefined;
  }
}

function readHead(file: string): SpecHead | undefined {
  let fd: number | undefined;
  try {
    fd = fs.openSync(file, 'r');
    const buf = Buffer.alloc(12_000);
    const n = fs.readSync(fd, buf, 0, buf.length, 0);
    const head = buf.toString('utf8', 0, n).replace(/<\?xml[^>]*\?>/, '').replace(/<!--[\s\S]*?-->/g, '');
    const rootMatch = head.match(/<([A-Za-z][\w.]*)\s([^>]*?)>/);
    if (!rootMatch) return undefined;
    const attrs = rootMatch[2];
    const attr = (name: string): string | undefined => attrs.match(new RegExp(`(?:^|\\s)${name}="([^"]*)"`, 'i'))?.[1];
    return {
      file,
      specType: rootMatch[1],
      id: attr('ID'),
      dataFormInstanceId: attr('DataFormInstanceID'),
      name: attr('Name'),
      formHeader: attr('FormHeader'),
      recordType: attr('RecordType'),
    };
  } catch {
    return undefined;
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}

function findFile(dir: string, pattern: RegExp): string | undefined {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      const hit = findFile(p, pattern);
      if (hit) return hit;
    } else if (pattern.test(e.name)) return p;
  }
  return undefined;
}

// ── page spec parsing ───────────────────────────────────────────────────────

/** One Visible= expression found on the element or an ancestor, and the legacy condition it matched. */
export interface LegacyHit {
  scope: string;
  expression: string;
  condition: string;
  /** Why the expression fails in SKY UX (the whole expression evaluates to false there). */
  reason?: string;
}

// ── Visible= expression evaluation (the legacy gate, 2026-12-13) ─────────────
// A legacy flag in a Visible= no longer defers on mere containment: the expression is parsed (VB syntax —
// And/AndAlso, Or/OrElse, Not, parentheses, comparisons) and evaluated in the SKY UX context, where each
// configured legacy flag has a fixed value (a positive flag such as Page.Fields!ISOLDPAGE is false; a
// "Not X" flag such as "Not Globals.IsWebShell" fixes the inner term X to true) and every other term is
// unknown (it depends on the record). Only an expression that evaluates to FALSE — it can never be true in
// SKY UX, whatever the record — is legacy-only. "ISOLDPAGE Or <non-legacy>" therefore is NOT deferred (the
// other branch can still show it); "ISOLDPAGE Or (Not Globals.IsWebShell)" IS (both branches are legacy).

type Tri = boolean | undefined; // undefined = unknown (depends on the record / runtime data)

type VisibleNode =
  | { kind: 'or' | 'and'; parts: VisibleNode[] }
  | { kind: 'not'; inner: VisibleNode }
  | { kind: 'atom'; text: string }
  | { kind: 'lit'; value: boolean }
  | { kind: 'unknown' };

const normalizeTerm = (s: string) => s.replace(/\s+/g, '').toLowerCase();

function tokenizeVisible(src: string): string[] | undefined {
  const tokens: string[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) { i += 1; continue; }
    if (ch === '"' || ch === "'") {
      let j = i + 1;
      while (j < src.length && src[j] !== ch) j += 1;
      if (j >= src.length) return undefined;
      tokens.push(src.slice(i, j + 1));
      i = j + 1;
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      let j = i;
      while (j < src.length && /\w/.test(src[j])) j += 1;
      tokens.push(src.slice(i, j));
      i = j;
      continue;
    }
    if (/\d/.test(ch)) {
      let j = i;
      while (j < src.length && /[\d.]/.test(src[j])) j += 1;
      tokens.push(src.slice(i, j));
      i = j;
      continue;
    }
    if ((ch === '<' && (src[i + 1] === '>' || src[i + 1] === '=')) || (ch === '>' && src[i + 1] === '=')) {
      tokens.push(src.slice(i, i + 2));
      i += 2;
      continue;
    }
    if ('().!,=<>&+-*/'.includes(ch)) { tokens.push(ch); i += 1; continue; }
    return undefined; // a character the tokenizer does not know — the caller falls back to containment
  }
  return tokens;
}

/** Operators whose result is data-dependent: any comparison / arithmetic chain evaluates to unknown. */
const DATA_OPS = new Set(['=', '<>', '<', '>', '<=', '>=', 'is', 'like', '+', '-', '*', '/', '&']);

function parseVisibleExpression(expression: string): VisibleNode | undefined {
  const tokens = tokenizeVisible(expression.replace(/^\s*=/, ''));
  if (!tokens) return undefined;
  let pos = 0;
  const peek = () => tokens[pos];
  const kw = (t: string | undefined, w: string) => t !== undefined && t.toLowerCase() === w;

  const parseOr = (): VisibleNode | undefined => {
    const first = parseAnd();
    if (!first) return undefined;
    const parts = [first];
    while (kw(peek(), 'or') || kw(peek(), 'orelse')) {
      pos += 1;
      const next = parseAnd();
      if (!next) return undefined;
      parts.push(next);
    }
    return parts.length === 1 ? first : { kind: 'or', parts };
  };
  const parseAnd = (): VisibleNode | undefined => {
    const first = parseNot();
    if (!first) return undefined;
    const parts = [first];
    while (kw(peek(), 'and') || kw(peek(), 'andalso')) {
      pos += 1;
      const next = parseNot();
      if (!next) return undefined;
      parts.push(next);
    }
    return parts.length === 1 ? first : { kind: 'and', parts };
  };
  const parseNot = (): VisibleNode | undefined => {
    if (kw(peek(), 'not')) {
      pos += 1;
      const inner = parseNot();
      return inner && { kind: 'not', inner };
    }
    return parseCmp();
  };
  const parseCmp = (): VisibleNode | undefined => {
    const first = parsePrimary();
    if (!first) return undefined;
    let sawOp = false;
    while (peek() !== undefined && DATA_OPS.has(peek()!.toLowerCase())) {
      pos += 1;
      sawOp = true;
      if (!parsePrimary()) return undefined;
    }
    return sawOp ? { kind: 'unknown' } : first;
  };
  const parsePrimary = (): VisibleNode | undefined => {
    const t = peek();
    if (t === undefined) return undefined;
    if (t === '(') {
      pos += 1;
      const inner = parseOr();
      if (!inner || peek() !== ')') return undefined;
      pos += 1;
      return inner;
    }
    if (kw(t, 'true')) { pos += 1; return { kind: 'lit', value: true }; }
    if (kw(t, 'false')) { pos += 1; return { kind: 'lit', value: false }; }
    if (/^["'\d]/.test(t)) { pos += 1; return { kind: 'unknown' }; } // a bare literal — data, not a flag
    if (/^[A-Za-z_]/.test(t)) {
      let text = tokens[pos];
      pos += 1;
      while (peek() === '.' || peek() === '!') {
        const sep = tokens[pos];
        const id = tokens[pos + 1];
        if (id === undefined || !/^[A-Za-z_]/.test(id)) return undefined;
        text += sep + id;
        pos += 2;
      }
      if (peek() === '(') {
        // A call such as Products.ProductIsInstalled(InstalledProducts.FriendsAskingFriends): the balanced
        // argument list is kept as part of the atom's text so it can match a configured condition.
        let depth = 0;
        do {
          const tok = tokens[pos];
          if (tok === undefined) return undefined;
          if (tok === '(') depth += 1;
          if (tok === ')') depth -= 1;
          text += tok;
          pos += 1;
        } while (depth > 0);
      }
      return { kind: 'atom', text };
    }
    return undefined;
  };

  const root = parseOr();
  return root && pos === tokens.length ? root : undefined;
}

interface LegacyAssumption { atom: string; value: boolean; condition: string }

function evaluateVisibleNode(node: VisibleNode, falseAtoms: Map<string, string>, trueAtoms: Map<string, string>, used: LegacyAssumption[]): Tri {
  switch (node.kind) {
    case 'lit':
      return node.value;
    case 'unknown':
      return undefined;
    case 'atom': {
      const n = normalizeTerm(node.text);
      const asFalse = falseAtoms.get(n);
      if (asFalse !== undefined) { used.push({ atom: node.text, value: false, condition: asFalse }); return false; }
      const asTrue = trueAtoms.get(n);
      if (asTrue !== undefined) { used.push({ atom: node.text, value: true, condition: asTrue }); return true; }
      return undefined;
    }
    case 'not': {
      const v = evaluateVisibleNode(node.inner, falseAtoms, trueAtoms, used);
      return v === undefined ? undefined : !v;
    }
    case 'and':
    case 'or': {
      // Every part is evaluated (no short-circuit) so the reason can name all the legacy terms involved.
      const values = node.parts.map((p) => evaluateVisibleNode(p, falseAtoms, trueAtoms, used));
      if (node.kind === 'and') return values.includes(false) ? false : values.includes(undefined) ? undefined : true;
      return values.includes(true) ? true : values.includes(undefined) ? undefined : false;
    }
  }
}

/**
 * Evaluates one Visible= expression in the SKY UX context. `value` is true / false / undefined (unknown);
 * `legacy` lists the configured conditions whose terms appear in the expression (with the atom and its fixed
 * SKY UX value); `reason` is set when the expression evaluates to false — the human sentence saying why.
 * `value: undefined` with `parsed: false` means the expression could not be parsed.
 */
export function evaluateVisibleInSkyUx(expression: string, conditions: string[]): { parsed: boolean; value: Tri; legacy: LegacyAssumption[]; reason?: string } {
  const falseAtoms = new Map<string, string>();
  const trueAtoms = new Map<string, string>();
  for (const c of conditions) {
    const m = /^\s*Not\s+(.*)$/i.exec(c);
    if (m) trueAtoms.set(normalizeTerm(m[1]), c);
    else falseAtoms.set(normalizeTerm(c), c);
  }
  const root = parseVisibleExpression(expression);
  if (!root) return { parsed: false, value: undefined, legacy: [] };
  const used: LegacyAssumption[] = [];
  const value = evaluateVisibleNode(root, falseAtoms, trueAtoms, used);
  const legacy = used.filter((a, i) => used.findIndex((b) => b.condition === a.condition) === i);
  let reason: string | undefined;
  if (value === false) {
    const facts = legacy.map((a) => `${a.atom} is always ${a.value} in SKY UX`);
    reason = facts.length
      ? `${facts.join(' and ')}, so the condition always evaluates to false — the component can never be visible in SKY UX, whatever the record`
      : 'the condition always evaluates to false';
  }
  return { parsed: true, value, legacy, reason };
}

/** How many elements of the page spec carry this ID (the evidence poster expects exactly one). */
export function countElementsById(pageFile: string, elementId: string): number {
  const doc = new DOMParser({ onError: () => undefined }).parseFromString(fs.readFileSync(pageFile, 'utf8'), 'text/xml');
  return (Array.from(doc.getElementsByTagName('*')) as El[]).filter((e) => (e.getAttribute('ID') ?? '').toLowerCase() === elementId.toLowerCase()).length;
}

/**
 * Legacy-only check, the same rule the readiness evidence poster applies (Run-EvidencePoster -LegacyCheck): the
 * element's own Visible= and every ancestor's (section, summary section, tab, page action group) are EVALUATED
 * in the SKY UX context against the configured legacy flags (see evaluateVisibleInSkyUx). A scope whose
 * expression evaluates to false can never be visible in SKY UX → legacy-only, with the reason on each hit.
 * An expression that merely CONTAINS a legacy flag but can still be true (e.g. "ISOLDPAGE Or <non-legacy>")
 * is NOT a hit — a note says so. An expression the parser does not understand falls back to the old
 * containment rule (a NEGATED flag such as "Not Page.Fields!ISOLDPAGE" means "new page only" and does not
 * match, unless the condition itself starts with "Not ").
 * Returns the hits (empty = not legacy), every Visible= scope seen, and the notes; undefined when the element
 * is not in the file.
 */
export function legacyVisibility(pageFile: string, elementId: string, conditions: string[], scopeId?: string): { hits: LegacyHit[]; scopes: { scope: string; expression: string }[]; notes: string[] } | undefined {
  const doc = new DOMParser({ onError: () => undefined }).parseFromString(fs.readFileSync(pageFile, 'utf8'), 'text/xml');
  const all = Array.from(doc.getElementsByTagName('*')) as El[];
  const el = all.find((e) => (e.getAttribute('ID') ?? '').toLowerCase() === elementId.toLowerCase() && inPageScope(e, scopeId));
  if (!el) return undefined;
  const scopes: { scope: string; expression: string }[] = [];
  for (let n = el as El | null; n && n.nodeType === 1; n = n.parentNode as El | null) {
    const expr = n.getAttribute('Visible');
    if (!expr) continue;
    let cap = n.getAttribute('Caption') ?? '';
    if (cap.startsWith('=')) cap = '(dynamic caption)';
    scopes.push({ scope: `${n.localName}${cap ? ` '${cap}'` : ''} (${n.getAttribute('ID') ?? ''})`, expression: expr });
  }
  const hits: LegacyHit[] = [];
  const notes: string[] = [];
  for (const s of scopes) {
    const evaluated = evaluateVisibleInSkyUx(s.expression, conditions);
    if (evaluated.parsed) {
      if (evaluated.value === false && evaluated.legacy.length) {
        // Deferred only when a legacy flag made it false: a constant-false Visible= is not a legacy matter.
        for (const a of evaluated.legacy) hits.push({ scope: s.scope, expression: s.expression, condition: a.condition, reason: evaluated.reason });
      } else if (evaluated.value === undefined && evaluated.legacy.length) {
        notes.push(
          `Visible= of ${s.scope} ("${s.expression}") carries ${evaluated.legacy.map((a) => `'${a.condition}'`).join(', ')} but can still be true in SKY UX through its other condition(s) — not treated as legacy-only`,
        );
      }
      continue;
    }
    // Fallback (unparseable expression): the old containment rule.
    const norm = s.expression.replace(/\s+/g, ' ');
    for (const c of conditions) {
      const core = c.replace(/\s+/g, ' ').trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+');
      const rx = /^\s*Not\s/i.test(c) ? new RegExp(core, 'i') : new RegExp(`(?<!\\bNot\\s+\\(?\\s*)${core}(?![\\w!])`, 'i');
      if (rx.test(norm)) hits.push({ scope: s.scope, expression: s.expression, condition: c, reason: `the expression could not be parsed, so the containment rule applies: it carries the legacy flag '${c}'` });
    }
  }
  return { hits, scopes, notes };
}

/**
 * Captions of the columns a list renders, from its DataListSpec or QueryViewSpec (ListBuilder) output: every
 * `OutputField` / `Field` with a Caption under the spec's Output. The lifecycle marker must land in one of these,
 * or the created row can never be found in the list.
 */
export function listColumnCaptions(head: SpecHead | undefined): string[] {
  if (!head || !fs.existsSync(head.file)) return [];
  const doc = new DOMParser({ onError: () => undefined }).parseFromString(fs.readFileSync(head.file, 'utf8'), 'text/xml');
  const byName = new Map<string, string>();
  const all: string[] = [];
  const defaultNames: string[] = [];
  for (const el of Array.from(doc.getElementsByTagName('*')) as El[]) {
    // A query view (list builder) declares many output fields but shows only its default columns:
    // <Column Name="OWNER" IsDefaultColumn="true" /> refers to <OutputField Name="OWNER" Caption="Owner" />.
    if (el.localName === 'Column' && /^true$/i.test(el.getAttribute('IsDefaultColumn') ?? '')) {
      const name = el.getAttribute('Name');
      if (name) defaultNames.push(name.toUpperCase());
      continue;
    }
    if (el.localName !== 'OutputField' && el.localName !== 'Field') continue;
    let inOutput = false;
    for (let n = el.parentNode as El | null; n && n.nodeType === 1; n = n.parentNode as El | null) if (/^Output(Fields)?$/.test(n.localName ?? '')) inOutput = true;
    const caption = el.getAttribute('Caption');
    const hidden = /^true$/i.test(el.getAttribute('Hidden') ?? '') || /^true$/i.test(el.getAttribute('IsHidden') ?? '');
    if (!inOutput || !caption || caption.startsWith('=') || hidden) continue;
    all.push(caption);
    const name = el.getAttribute('Name') ?? el.getAttribute('FieldID');
    if (name) byName.set(name.toUpperCase(), caption);
  }
  if (!defaultNames.length) return all;
  const defaults = defaultNames.map((n) => byName.get(n)).filter((c): c is string => !!c);
  return defaults.length ? defaults : all;
}

/**
 * A sub-tab (a Tab nested in a Tab) whose every section carries a legacy condition is itself legacy-only: the
 * platform shows nothing of it (and drops the nested strip when a single sub-tab remains). Returns the first hit
 * of its first section, or undefined when the tab is not nested, has no sections, or any section is not legacy.
 */
export function subTabLegacyOnly(pageFile: string, tabId: string, conditions: string[]): { hits: LegacyHit[]; sections: number } | undefined {
  const doc = new DOMParser({ onError: () => undefined }).parseFromString(fs.readFileSync(pageFile, 'utf8'), 'text/xml');
  const all = Array.from(doc.getElementsByTagName('*')) as El[];
  const tab = all.find((e) => e.localName === 'Tab' && (e.getAttribute('ID') ?? '').toLowerCase() === tabId.toLowerCase());
  if (!tab) return undefined;
  let parentTab: El | null = tab.parentNode as El | null;
  while (parentTab && parentTab.nodeType === 1 && parentTab.localName !== 'Tab') parentTab = parentTab.parentNode as El | null;
  if (!parentTab || parentTab.nodeType !== 1) return undefined;
  const sections = Array.from(tab.getElementsByTagName('*')).filter((e) => (e as El).localName === 'Section' && (e as El).getAttribute('ID')) as El[];
  if (!sections.length) return undefined;
  let first: LegacyHit[] | undefined;
  for (const s of sections) {
    const legacy = legacyVisibility(pageFile, s.getAttribute('ID')!, conditions);
    if (!legacy?.hits.length) return undefined;
    first ??= legacy.hits;
  }
  return { hits: first!, sections: sections.length };
}

/** A page-level action: an item of a PageActionGroup (the page's own task buttons), outside any tab section. */
export interface PageActionContext {
  file: string;
  pageId: string;
  pageName: string;
  group?: { id: string; caption: string };
  action: { id: string; caption: string; visible?: string; enabled?: string };
  execution?: { kind: string; dataFormId?: string; recordOperationId?: string; clrObject?: string; clrUrl?: string; pageId?: string };
}

/** Like parseActionContext, for an action that sits in a PageActionGroup instead of a tab section. */
export function parsePageActionContext(pageFile: string, actionId: string): PageActionContext | undefined {
  const doc = new DOMParser({ onError: () => undefined }).parseFromString(fs.readFileSync(pageFile, 'utf8'), 'text/xml');
  const root = doc.documentElement;
  if (!root) return undefined;
  const all = Array.from(doc.getElementsByTagName('*')) as El[];
  const action = all.find((el) => el.localName === 'Action' && (el.getAttribute('ID') ?? '').toLowerCase() === actionId.toLowerCase());
  if (!action) return undefined;
  let group: El | undefined;
  let inSection = false;
  for (let p = action.parentNode as El | null; p && p.nodeType === 1; p = p.parentNode as El | null) {
    if (p.localName === 'PageActionGroup' && !group) group = p;
    if (p.localName === 'Section' || p.localName === 'SummarySection') inSection = true;
  }
  if (inSection || !group) return undefined;
  const childEl = (el: El, name: string): El | undefined =>
    Array.from(el.childNodes).find((n) => n.nodeType === 1 && (n as El).localName === name) as El | undefined;
  const exec = Array.from(action.childNodes).find(
    (n) => n.nodeType === 1 && /^(ShowAddDataForm|ShowDataForm|ExecuteRecordOperation|ExecuteCLRAction|ShowPage|ShowFlyoutDataForm)$/.test((n as El).localName ?? ''),
  ) as El | undefined;
  let execution: PageActionContext['execution'];
  if (exec) {
    const script = childEl(exec, 'ScriptIdentifier');
    execution = {
      kind: exec.localName ?? '',
      dataFormId: exec.getAttribute('DataFormID') ?? undefined,
      recordOperationId: exec.getAttribute('RecordOperationID') ?? undefined,
      clrObject: script?.getAttribute('ObjectName') ?? undefined,
      clrUrl: script?.getAttribute('Url') ?? undefined,
      pageId: exec.getAttribute('PageID') ?? undefined,
    };
  }
  return {
    file: pageFile,
    pageId: (root.getAttribute('ID') ?? '').toLowerCase(),
    pageName: root.getAttribute('Name') ?? path.basename(pageFile, '.Page.xml'),
    group: { id: (group.getAttribute('ID') ?? '').toLowerCase(), caption: group.getAttribute('Caption') ?? '' },
    action: {
      id: actionId.toLowerCase(),
      caption: action.getAttribute('Caption') ?? '',
      visible: action.getAttribute('Visible') ?? undefined,
      enabled: action.getAttribute('Enabled') ?? undefined,
    },
    execution,
  };
}

export interface ActionContext {
  /** Page spec file the action was found in. */
  file: string;
  pageId: string;
  pageName: string;
  contextRecordType?: string;
  tab: { id: string; caption: string; dynamicCaption: boolean; index: number };
  section: { id: string; caption: string; dynamicCaption: boolean; kind: 'data-list' | 'list-builder' | 'data-form'; dataListId?: string; viewFormId?: string; queryViewId?: string };
  /** Present when the action is an item inside an action group (Add ▾ → Address). */
  group?: { id: string; caption: string };
  action: { id: string; caption: string; visible?: string; enabled?: string; defaultAction?: string };
  /** Direct execution child, e.g. ShowAddDataForm / ShowDataForm / ExecuteRecordOperation / ExecuteCLRAction / ShowPage. */
  execution?: { kind: string; dataFormId?: string; recordOperationId?: string; clrObject?: string; clrUrl?: string; pageId?: string };
}

type El = ReturnType<DOMParser['parseFromString']>['documentElement'] & object;

export function inPageScope(element: El, scopeId?: string): boolean {
  if (!scopeId) return true;
  for (let p: El | null = element; p && p.nodeType === 1; p = p.parentNode as El | null) {
    if ((p.getAttribute('ID') ?? '').toLowerCase() === scopeId.toLowerCase()) return true;
  }
  return false;
}

export function parseActionContext(pageFile: string, actionId: string, scopeId?: string): ActionContext | undefined {
  const xml = fs.readFileSync(pageFile, 'utf8');
  const doc = new DOMParser({ onError: () => undefined }).parseFromString(xml, 'text/xml');
  const root = doc.documentElement;
  if (!root) return undefined;
  const all = Array.from(doc.getElementsByTagName('*')) as El[];
  const action = all.find((el) => el.localName === 'Action' && (el.getAttribute('ID') ?? '').toLowerCase() === actionId.toLowerCase() && inPageScope(el, scopeId));
  if (!action) return undefined;

  let group: El | undefined;
  let section: El | undefined;
  let tab: El | undefined;
  for (let p = action.parentNode as El | null; p && p.nodeType === 1; p = p.parentNode as El | null) {
    if (p.localName === 'Action' && !group) group = p;
    else if ((p.localName === 'Section' || p.localName === 'SummarySection' || p.localName === 'ExplorerBarSection') && !section) section = p;
    else if (p.localName === 'Tab' && !tab) tab = p;
  }
  if (!section) return undefined;

  const childEl = (el: El, name: string): El | undefined =>
    Array.from(el.childNodes).find((n) => n.nodeType === 1 && (n as El).localName === name) as El | undefined;
  const dataList = childEl(section, 'DataList');
  const listBuilder = childEl(section, 'ListBuilder');
  const sectionCaption = resolveSectionCaption(section.getAttribute('Caption') ?? '', pageFile);
  const dataForm = childEl(section, 'DataForm');
  const exec = Array.from(action.childNodes).find(
    (n) => n.nodeType === 1 && /^(ShowAddDataForm|ShowDataForm|ExecuteRecordOperation|ExecuteCLRAction|ShowPage|ShowFlyoutDataForm)$/.test((n as El).localName ?? ''),
  ) as El | undefined;
  let execution: ActionContext['execution'];
  if (exec) {
    const script = childEl(exec, 'ScriptIdentifier');
    execution = {
      kind: exec.localName ?? '',
      dataFormId: exec.getAttribute('DataFormID') ?? undefined,
      recordOperationId: exec.getAttribute('RecordOperationID') ?? undefined,
      clrObject: script?.getAttribute('ObjectName') ?? undefined,
      clrUrl: script?.getAttribute('Url') ?? undefined,
      pageId: exec.getAttribute('PageID') ?? undefined,
    };
  }
  const tabCaption = tab?.getAttribute('Caption') ?? '';
  // Position among sibling Tab elements = position in the rendered tab strip (barring hidden tabs).
  const siblingTabs = tab ? (Array.from(tab.parentNode?.childNodes ?? []).filter((n) => n.nodeType === 1 && (n as El).localName === 'Tab') as El[]) : [];
  const tabIndex = tab ? Math.max(0, siblingTabs.indexOf(tab)) : 0;
  return {
    file: pageFile,
    pageId: root.getAttribute('ID') ?? '',
    pageName: root.getAttribute('Name') ?? path.basename(pageFile, '.xml'),
    contextRecordType: root.getAttribute('ContextRecordType') ?? root.getAttribute('RecordType') ?? undefined,
    tab: { id: tab?.getAttribute('ID') ?? '', caption: tabCaption, dynamicCaption: tabCaption.trim().startsWith('='), index: tabIndex },
    section: {
      id: section.getAttribute('ID') ?? '',
      caption: sectionCaption.caption,
      dynamicCaption: sectionCaption.dynamic,
      kind: dataList ? 'data-list' : listBuilder ? 'list-builder' : 'data-form',
      dataListId: dataList?.getAttribute('ID') ?? undefined,
      viewFormId: dataForm?.getAttribute('ID') ?? undefined,
      queryViewId: listBuilder?.getAttribute('QueryViewID') ?? undefined,
    },
    group: group ? { id: group.getAttribute('ID') ?? '', caption: group.getAttribute('Caption') ?? '' } : undefined,
    action: {
      id: action.getAttribute('ID') ?? actionId,
      caption: action.getAttribute('Caption') ?? '',
      visible: action.getAttribute('Visible') ?? undefined,
      enabled: action.getAttribute('Enabled') ?? undefined,
      defaultAction: action.getAttribute('DefaultAction') ?? undefined,
    },
    execution,
  };
}

// ── form / record-operation details ─────────────────────────────────────────

export interface FormFieldInfo {
  fieldId: string;
  caption: string;
  dataType: string;
  required: boolean;
}

export interface FormDetails {
  file: string;
  name?: string;
  formHeader?: string;
  recordType?: string;
  /** FormField captions flagged Required="true" (non-hidden). */
  requiredFields: string[];
  /** All non-hidden FormField captions, in spec order. */
  fields: string[];
  /** Full field metadata (non-hidden), in spec order. */
  fieldInfo: FormFieldInfo[];
}

export function readFormDetails(head: SpecHead): FormDetails {
  const xml = fs.readFileSync(head.file, 'utf8');
  const doc = new DOMParser({ onError: () => undefined }).parseFromString(xml, 'text/xml');
  const fieldInfo: FormFieldInfo[] = [];
  for (const el of Array.from(doc.getElementsByTagName('*')) as El[]) {
    if (el.localName !== 'FormField') continue;
    if ((el.getAttribute('Hidden') ?? '').toLowerCase() === 'true') continue;
    const caption = el.getAttribute('Caption');
    if (!caption) continue;
    fieldInfo.push({
      fieldId: el.getAttribute('FieldID') ?? '',
      caption,
      dataType: el.getAttribute('DataType') ?? 'String',
      required: (el.getAttribute('Required') ?? '').toLowerCase() === 'true',
    });
  }
  return {
    file: head.file,
    name: head.name,
    formHeader: head.formHeader,
    recordType: head.recordType,
    requiredFields: fieldInfo.filter((f) => f.required).map((f) => f.caption),
    fields: fieldInfo.map((f) => f.caption),
    fieldInfo,
  };
}

/**
 * Resolve a row-type condition like `Fields!CONTACTTYPECODE = 1` to the display text of that row
 * type by reading the data list's SQL, which conventionally pairs `'Email' as CONTACTTYPE` with
 * `1 as CONTACTTYPECODE`. Returns undefined when the pattern is not recognisable.
 */
export function resolveRowTypeText(dataListHead: SpecHead | undefined, condition: string | undefined): string | undefined {
  if (!dataListHead || !condition) return undefined;
  const m = condition.match(/Fields!(\w+?)CODE\s*=\s*(\d+)/i);
  if (!m) return undefined;
  const [, textField, code] = m;
  const sql = fs.readFileSync(dataListHead.file, 'utf8');
  const textAs = new RegExp(`'([^']+)'\\s+as\\s+${textField}\\b`, 'gi');
  const codeAs = new RegExp(`\\b${code}\\s+as\\s+${textField}CODE\\b`, 'i');
  for (const hit of sql.matchAll(textAs)) {
    const window = sql.slice(hit.index!, hit.index! + 400);
    if (codeAs.test(window)) return hit[1];
    const before = sql.slice(Math.max(0, hit.index! - 400), hit.index!);
    if (codeAs.test(before)) return hit[1];
  }
  return undefined;
}

export function readRecordOperationPrompt(head: SpecHead): string | undefined {
  const xml = fs.readFileSync(head.file, 'utf8');
  return xml.match(/<StandardPrompt[^>]*\sText="([^"]*)"/)?.[1]?.replace(/&quot;/g, '"').replace(/&amp;/g, '&');
}

/** GUIDs mentioned in a CLR script (first one is conventionally the record operation it performs). */
export function guidsInScript(file: string): string[] {
  const text = fs.readFileSync(file, 'utf8');
  return [...new Set((text.match(new RegExp(GUID.source, 'gi')) ?? []).map((g) => g.toLowerCase()))];
}

/**
 * A section caption that is an expression ("=String.Concat(Me.Globals.GetResourceString("PhilanthropicGifts"), …)")
 * renders as the resource text plus a dynamic suffix (totals, counts). The page's .resx sits next to the
 * page spec; its first GetResourceString key gives the static prefix the drivers match on (captionMatch 'prefix').
 */
function resolveSectionCaption(raw: string, pageFile: string): { caption: string; dynamic: boolean } {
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
