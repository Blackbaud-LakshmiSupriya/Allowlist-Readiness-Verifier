/**
 * Read-only access to the Infinity MCP index (crm-config.db). Both the database and the better-sqlite3
 * native module come from the MCP install, so readiness-verdict needs no node_modules of its own and the
 * module build always matches the Node the MCP itself runs on (Node 24).
 *
 * Lookup order (contract): index  INFINITY_INDEX_DIR → ~/.infinity-crm-index → ~/.skyux-crm-index;
 *                          module INFINITY_MCP_DIR → ~/.infinity-mcp-server → ~/.skyux-mcp-server → C:\Projects\infinity-mcp-server.
 * Element ids are compared case-insensitively. When several repo_ids hold the same element the row whose
 * spec file was indexed most recently (specs.last_indexed) wins.
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

export const INDEX_DB_FILE = 'crm-config.db';

const home = (): string => process.env.USERPROFILE ?? os.homedir();

/** Candidate index folders in contract order; the first one holding crm-config.db wins. */
export function indexDirCandidates(): string[] {
  return [process.env.INFINITY_INDEX_DIR, path.join(home(), '.infinity-crm-index'), path.join(home(), '.skyux-crm-index')].filter(
    (d): d is string => typeof d === 'string' && d.trim().length > 0,
  );
}

export function locateIndexDir(): string | undefined {
  return indexDirCandidates().find((d) => fs.existsSync(path.join(d, INDEX_DB_FILE)));
}

/** Candidate MCP installs in contract order; each must contain node_modules/better-sqlite3. */
export function mcpDirCandidates(): string[] {
  return [
    process.env.INFINITY_MCP_DIR,
    path.join(home(), '.infinity-mcp-server'),
    path.join(home(), '.skyux-mcp-server'),
    'C:\\Projects\\infinity-mcp-server',
  ].filter((d): d is string => typeof d === 'string' && d.trim().length > 0);
}

export function locateBetterSqlite(): string | undefined {
  return mcpDirCandidates()
    .map((d) => path.join(d, 'node_modules', 'better-sqlite3'))
    .find((m) => fs.existsSync(path.join(m, 'package.json')));
}

// ── typed rows ──────────────────────────────────────────────────────────────

export interface SpecRow {
  repoId: string;
  specId: string | null;
  formId: string | null;
  filePath: string;
  fileType: string;
  specType: string | null;
  name: string | null;
  recordType: string | null;
  /** Root element attributes (ID, Name, FormHeader, DataFormInstanceID …). */
  rootAttributes: Record<string, string>;
  lastIndexed: string;
}

export interface ChainEntry {
  name: string;
  id: string | null;
  caption: string | null;
}

export interface SpecNodeRow {
  repoId: string;
  specFile: string;
  specId: string | null;
  specType: string | null;
  elementName: string;
  elementId: string | null;
  elementCaption: string | null;
  pageId: string | null;
  pageCaption: string | null;
  tabId: string | null;
  tabCaption: string | null;
  sectionId: string | null;
  sectionCaption: string | null;
  actionId: string | null;
  actionCaption: string | null;
  attributes: Record<string, string>;
  parentChain: ChainEntry[];
  depth: number;
  /** specs.last_indexed of the spec file this node came from (the node's own stamp when the spec row is missing). */
  lastIndexed: string;
}

export interface ActionDescendant {
  elementName: string;
  attributes: Record<string, string>;
  textContent: string | null;
}

export interface ActionConfigRow {
  repoId: string;
  specFile: string;
  specType: string | null;
  pageId: string | null;
  pageCaption: string | null;
  tabId: string | null;
  tabCaption: string | null;
  sectionId: string | null;
  sectionCaption: string | null;
  actionId: string | null;
  actionCaption: string | null;
  targetType: string | null;
  targetPrimaryId: string | null;
  targetIds: string[];
  actionAttributes: Record<string, string>;
  /** Pre-order descendants of the <Action>; the first one is its execution element (ShowAddDataForm …). */
  descendants: ActionDescendant[];
  lastIndexed: string;
}

export interface SectionComponent {
  kind: 'data-list' | 'list-builder' | 'data-form';
  dataListId: string | null;
  viewFormId: string | null;
}

// ── better-sqlite3 (loaded by absolute path, so only the surface we use is typed) ──

interface SqliteStatement {
  all(...params: unknown[]): unknown[];
  get(...params: unknown[]): unknown;
}
interface SqliteDatabase {
  prepare(sql: string): SqliteStatement;
  close(): void;
}
type SqliteConstructor = new (file: string, options: { readonly: boolean; fileMustExist: boolean }) => SqliteDatabase;

type Raw = Record<string, unknown>;
const str = (v: unknown): string | null => (v === null || v === undefined ? null : String(v));
const must = (v: unknown, col: string): string => {
  const s = str(v);
  if (s === null) throw new Error(`index row is missing ${col}`);
  return s;
};
function json<T>(v: unknown, fallback: T): T {
  if (typeof v !== 'string' || !v.trim()) return fallback;
  try {
    return JSON.parse(v) as T;
  } catch {
    return fallback;
  }
}

const NODE_SELECT = `
  SELECT n.*, COALESCE(s.last_indexed, n.last_indexed) AS spec_last_indexed
  FROM spec_nodes n
  LEFT JOIN specs s ON s.repo_id = n.repo_id AND s.file_path = n.spec_file`;

const ACTION_SELECT = `
  SELECT a.*, COALESCE(s.last_indexed, a.last_indexed) AS spec_last_indexed
  FROM action_configs a
  LEFT JOIN specs s ON s.repo_id = a.repo_id AND s.file_path = a.spec_file`;

const NEWEST_FIRST = ' ORDER BY spec_last_indexed DESC, repo_id ASC';

function toSpec(r: Raw): SpecRow {
  return {
    repoId: must(r.repo_id, 'repo_id'),
    specId: str(r.spec_id),
    formId: str(r.form_id),
    filePath: must(r.file_path, 'file_path'),
    fileType: str(r.file_type) ?? 'xml',
    specType: str(r.spec_type),
    name: str(r.name),
    recordType: str(r.record_type),
    rootAttributes: json<Record<string, string>>(r.root_attributes_json, {}),
    lastIndexed: must(r.last_indexed, 'last_indexed'),
  };
}

function toNode(r: Raw): SpecNodeRow {
  return {
    repoId: must(r.repo_id, 'repo_id'),
    specFile: must(r.spec_file, 'spec_file'),
    specId: str(r.spec_id),
    specType: str(r.spec_type),
    elementName: must(r.element_name, 'element_name'),
    elementId: str(r.element_id),
    elementCaption: str(r.element_caption),
    pageId: str(r.page_id),
    pageCaption: str(r.page_caption),
    tabId: str(r.tab_id),
    tabCaption: str(r.tab_caption),
    sectionId: str(r.section_id),
    sectionCaption: str(r.section_caption),
    actionId: str(r.action_id),
    actionCaption: str(r.action_caption),
    attributes: json<Record<string, string>>(r.attributes, {}),
    parentChain: json<ChainEntry[]>(r.parent_chain, []),
    depth: Number(r.depth ?? 0),
    lastIndexed: must(r.spec_last_indexed ?? r.last_indexed, 'last_indexed'),
  };
}

function toActionConfig(r: Raw): ActionConfigRow {
  return {
    repoId: must(r.repo_id, 'repo_id'),
    specFile: must(r.spec_file, 'spec_file'),
    specType: str(r.spec_type),
    pageId: str(r.page_id),
    pageCaption: str(r.page_caption),
    tabId: str(r.tab_id),
    tabCaption: str(r.tab_caption),
    sectionId: str(r.section_id),
    sectionCaption: str(r.section_caption),
    actionId: str(r.action_id),
    actionCaption: str(r.action_caption),
    targetType: str(r.target_type),
    targetPrimaryId: str(r.target_primary_id),
    targetIds: json<string[]>(r.target_ids_json, []),
    actionAttributes: json<Record<string, string>>(r.action_attributes_json, {}),
    descendants: json<ActionDescendant[]>(r.descendants_json, []),
    lastIndexed: must(r.spec_last_indexed ?? r.last_indexed, 'last_indexed'),
  };
}

/** One row per placement (spec file + page/tab/section), the newest repo first — repos duplicate every element. */
function dedupePlacements<T extends { specFile: string; pageId: string | null; tabId: string | null; sectionId: string | null }>(rows: T[]): T[] {
  const seen = new Set<string>();
  return rows.filter((r) => {
    const key = [r.specFile, r.pageId ?? '', r.tabId ?? '', r.sectionId ?? ''].join('|').toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export interface OpenIndexOptions {
  /** Explicit index folder (otherwise the contract lookup order). */
  indexDir?: string;
  /** Explicit MCP install folder holding node_modules/better-sqlite3 (otherwise the contract lookup order). */
  mcpDir?: string;
}

export class McpIndex {
  private constructor(
    readonly dir: string,
    readonly dbPath: string,
    readonly moduleDir: string,
    private readonly db: SqliteDatabase,
  ) {}

  static open(opts: OpenIndexOptions = {}): McpIndex {
    const dir = opts.indexDir ?? locateIndexDir();
    if (!dir || !fs.existsSync(path.join(dir, INDEX_DB_FILE))) {
      throw new Error(`Infinity MCP index not found: no ${INDEX_DB_FILE} in ${dir ?? indexDirCandidates().join(', ')} (set INFINITY_INDEX_DIR)`);
    }
    const moduleDir = opts.mcpDir ? path.join(opts.mcpDir, 'node_modules', 'better-sqlite3') : locateBetterSqlite();
    if (!moduleDir || !fs.existsSync(path.join(moduleDir, 'package.json'))) {
      throw new Error(`better-sqlite3 not found under ${moduleDir ?? mcpDirCandidates().join(', ')} (set INFINITY_MCP_DIR to the MCP install)`);
    }
    // Loaded by absolute path on purpose: the module is a native build that lives with the MCP, not here.
    const Database = require(moduleDir) as SqliteConstructor;
    const dbPath = path.join(dir, INDEX_DB_FILE);
    const db = new Database(dbPath, { readonly: true, fileMustExist: true });
    return new McpIndex(dir, dbPath, moduleDir, db);
  }

  close(): void {
    this.db.close();
  }

  /** Every placement of an element id (Tab / Section / Action …) across the index, newest repo first. */
  elementById(guid: string): SpecNodeRow[] {
    const rows = this.db.prepare(`${NODE_SELECT} WHERE n.element_id = ? COLLATE NOCASE${NEWEST_FIRST}, n.depth ASC`).all(guid) as Raw[];
    return dedupePlacements(rows.map(toNode));
  }

  /** All action_configs rows for an action id (one per placement), newest repo first. */
  actionConfigs(actionId: string): ActionConfigRow[] {
    const rows = this.db.prepare(`${ACTION_SELECT} WHERE a.action_id = ? COLLATE NOCASE${NEWEST_FIRST}`).all(actionId) as Raw[];
    return dedupePlacements(rows.map(toActionConfig));
  }

  /** The action_configs row for an action, narrowed to one spec file when the action sits on several pages. */
  actionConfig(actionId: string, specFile?: string): ActionConfigRow | undefined {
    const rows = this.actionConfigs(actionId);
    if (!specFile) return rows[0];
    return rows.find((r) => r.specFile.toLowerCase() === specFile.toLowerCase()) ?? rows[0];
  }

  /** A spec by its spec ID or form (DataFormInstanceID) id, newest repo first. */
  specById(guid: string): SpecRow | undefined {
    const row = this.db
      .prepare('SELECT * FROM specs WHERE spec_id = ? COLLATE NOCASE OR form_id = ? COLLATE NOCASE ORDER BY last_indexed DESC, repo_id ASC LIMIT 1')
      .get(guid, guid) as Raw | undefined;
    return row ? toSpec(row) : undefined;
  }

  /** The spec row for a file path as stored in the index (e.g. `Blackbaud.AppFx.X.Catalog\\Y.Page.xml`). */
  specByFile(specFile: string, repoId?: string): SpecRow | undefined {
    const row = (
      repoId
        ? this.db.prepare('SELECT * FROM specs WHERE file_path = ? COLLATE NOCASE AND repo_id = ? ORDER BY last_indexed DESC LIMIT 1').get(specFile, repoId)
        : this.db.prepare('SELECT * FROM specs WHERE file_path = ? COLLATE NOCASE ORDER BY last_indexed DESC LIMIT 1').get(specFile)
    ) as Raw | undefined;
    return row ? toSpec(row) : undefined;
  }

  private repoRootsCache?: Map<string, string>;

  /** repo_id → source checkout path from the index's repos table — existing directories only (2026-12-14: the
   *  index may hold several repos, e.g. infinity + products; spec files are relative to their own repo). */
  repoRoots(): Map<string, string> {
    if (!this.repoRootsCache) {
      const map = new Map<string, string>();
      try {
        for (const r of this.db.prepare('SELECT repo_id, repo_path FROM repos').all() as Raw[]) {
          const p = str(r.repo_path);
          if (p && fs.existsSync(p)) map.set(must(r.repo_id, 'repo_id').toLowerCase(), p);
        }
      } catch {
        // an older index has no repos table — callers fall back to CRM_SPEC_ROOT
      }
      this.repoRootsCache = map;
    }
    return this.repoRootsCache;
  }

  /** The source checkout of one indexed repo, when that path exists on this machine. */
  repoPath(repoId: string | null | undefined): string | undefined {
    return repoId ? this.repoRoots().get(repoId.toLowerCase()) : undefined;
  }

  /** What a page section renders: its DataList or DataForm child (action descendants excluded). */
  sectionComponent(sectionId: string, specFile: string, repoId: string): SectionComponent | undefined {
    const row = this.db
      .prepare(
        `SELECT element_name, attributes FROM spec_nodes
         WHERE section_id = ? COLLATE NOCASE AND spec_file = ? AND repo_id = ? AND action_id IS NULL
           AND element_name IN ('DataList', 'ListBuilder', 'DataForm')
         ORDER BY depth ASC LIMIT 1`,
      )
      .get(sectionId, specFile, repoId) as Raw | undefined;
    if (!row) return undefined;
    const attrs = json<Record<string, string>>(row.attributes, {});
    return row.element_name === 'DataList'
      ? { kind: 'data-list', dataListId: attrs.ID ?? null, viewFormId: null }
      : row.element_name === 'ListBuilder'
        ? { kind: 'list-builder', dataListId: null, viewFormId: null }
        : { kind: 'data-form', dataListId: null, viewFormId: attrs.ID ?? null };
  }
}
