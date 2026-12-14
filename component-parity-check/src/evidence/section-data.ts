/**
 * Server-side truth for section parity: parse the data list / list builder response and the data
 * list output definition, and normalise rendered cell text so a value the UI formatted ("$1,234.00",
 * "6/16/2025", a check mark) compares equal to what the server returned.
 *
 * Both UIs call the same services but neither response shape is pinned down by a schema here, so every
 * key is looked up case-insensitively (SKY UX: camelCase `rows[].formattedValues`; classic BBUI may
 * use PascalCase or wrap the payload in `d`).
 */

/**
 * Names of the structured evidence rows the section parity spec records per UI; the reporter's
 * cross-UI comparison (report/compare.ts) reads them back by these names.
 */
export const SECTION_EVIDENCE = {
  caption: 'Section caption',
  columns: 'Section columns (ordered)',
  rowCounts: 'Row counts (server · rendered)',
  values: 'Row values (sample, normalised)',
  groups: 'Group headers',
  rowActions: 'Row actions (first row)',
  toolbar: 'Toolbar actions',
  filters: 'Filter form fields',
  formPairs: 'Form fields (label → value)',
  loadPhase: 'Section load',
} as const;

/** Evidence rows the action parity spec records per UI (read back by report/compare.ts). */
export const ACTION_EVIDENCE = {
  siblings: 'Actions alongside (same toolbar / menu)',
  enabled: 'Action enabled',
  /** The icon rendered next to the caption (tool gap #2): classic ExtJS image file vs SKY UX icon name. */
  icon: 'Action icon',
  outcome: 'Action outcome',
  prompt: 'Confirmation prompt',
  defaults: 'Form default values',
  /** Same name as form-lifecycle-check's lifecycle evidence, so the existing field comparison runs on it. */
  fields: 'Form fields (ordered)',
  invokePhase: 'Invoke',
} as const;

/** Evidence rows the tab parity spec records per UI (read back by report/compare.ts). */
export const TAB_EVIDENCE = {
  caption: 'Tab caption',
  strip: 'Visible tabs (tab strip)',
  sections: 'Sections on the tab (rendered)',
} as const;

export interface ListResponse {
  /** Each row's comparable values: formatted values first, raw values appended. */
  rows: string[][];
  /** Rows in the full result set (before paging), when the response reports it. */
  rowCount?: number;
}

export interface OutputField {
  caption: string;
  hidden: boolean;
}

/** Case-insensitive property lookup. */
function get(obj: unknown, key: string): unknown {
  if (!obj || typeof obj !== 'object') return undefined;
  const k = Object.keys(obj).find((x) => x.toLowerCase() === key.toLowerCase());
  return k === undefined ? undefined : (obj as Record<string, unknown>)[k];
}

function unwrap(json: unknown): unknown {
  const d = get(json, 'd');
  return d && typeof d === 'object' ? d : json;
}

function strings(v: unknown): string[] {
  return Array.isArray(v) ? v.map((x) => (x === null || x === undefined ? '' : String(x))) : [];
}

/**
 * List-builder rows also carry `compositeValues` / `compositeFormattedValues`: per column either null or an
 * array such as ["4", "catalog:…level_4_16.png"] for an image-key column, whose first part is the text the
 * grid renders next to the image. Flatten those so the rendered "4" has a server value to match.
 */
function compositeStrings(v: unknown): string[] {
  return Array.isArray(v) ? v.flatMap((x) => (Array.isArray(x) ? strings(x) : [])) : [];
}

/** Data list (WebShellDataListService) or list builder (WebShellListBuilderService) response. */
export function parseListResponse(json: unknown): ListResponse | undefined {
  const body = unwrap(json);
  const rows = get(body, 'rows');
  if (!Array.isArray(rows)) return undefined;
  const rowCount = Number(get(body, 'rowCount') ?? get(body, 'totalRowCount'));
  return {
    rows: rows.map((r) =>
      Array.isArray(r)
        ? strings(r)
        : [
            ...strings(get(r, 'formattedValues')),
            ...strings(get(r, 'values')),
            ...compositeStrings(get(r, 'compositeFormattedValues')),
            ...compositeStrings(get(r, 'compositeValues')),
          ],
    ),
    rowCount: Number.isFinite(rowCount) ? rowCount : undefined,
  };
}

/** Data list output definition (webui/mc/d/<id>_bbmd.ashx). */
export function parseOutputDefinition(json: unknown): OutputField[] | undefined {
  const fields = get(unwrap(json), 'outputFields');
  if (!Array.isArray(fields)) return undefined;
  return fields.map((f) => ({ caption: String(get(f, 'caption') ?? ''), hidden: get(f, 'isHidden') === true }));
}

const TRUE_TEXT = /^(true|yes|y|✓|✔|☑|checked)$/;
const FALSE_TEXT = /^(false|no|n|☐|unchecked)$/;

/**
 * Normalise one cell for comparison: case, whitespace and trailing ellipsis are ignored; booleans,
 * numbers/currency/percent and dates collapse to one canonical form each.
 */
export function normCell(raw: string): string {
  let s = raw.replace(/\s+/g, ' ').trim().toLowerCase();
  s = s.replace(/(…|\.\.\.)$/, '').trim();
  if (TRUE_TEXT.test(s)) return 'true';
  if (FALSE_TEXT.test(s)) return 'false';
  const num = s.replace(/^\((.*)\)$/, '-$1').replace(/[$€£¥%,\s]/g, '');
  if (/^-?\d+(\.\d+)?$/.test(num)) return String(Number(num));
  const date = toIsoDate(s);
  return date ?? s;
}

const ymd = (y: number, m: number, d: number): string => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/** yyyy-mm-dd[thh…], m/d/yyyy (en-US) or "Jan 5, 2024" → yyyy-mm-dd; parsed by hand so no time zone shifts the day. */
function toIsoDate(s: string): string | undefined {
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(t| |$)/);
  if (m) return ymd(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})( |$)/);
  if (m) return ymd(+m[3], +m[1], +m[2]);
  if (/^[a-z]{3,9} \d{1,2},? \d{4}$/.test(s)) {
    const t = Date.parse(s); // no time part → parsed as local midnight
    if (!Number.isNaN(t)) {
      const d = new Date(t);
      return ymd(d.getFullYear(), d.getMonth() + 1, d.getDate());
    }
  }
  return undefined;
}

/** True when the rendered cell text is (a prefix of, for truncated text) one of the server values. */
function cellMatches(cell: string, serverValues: string[]): boolean {
  if (!cell) return true; // icon / checkbox / image cells carry no text to verify
  return serverValues.some((v) => v === cell || (cell.length >= 4 && v.startsWith(cell)));
}

export interface RowMatchResult {
  matched: number;
  /** Rendered rows (normalised) that no server row accounts for. */
  unmatched: string[][];
  /** Cells that carried no text (icons, check boxes) and so could not be verified. */
  emptyCells: number;
}

/**
 * Match each rendered row to a server row containing every one of its non-empty cells. Order-free, so
 * client-side sorting and grouping do not matter; each server row is used at most once.
 */
export function matchRows(rendered: string[][], server: ListResponse): RowMatchResult {
  const pool = server.rows.map((r) => r.map(normCell));
  const used = new Set<number>();
  const result: RowMatchResult = { matched: 0, unmatched: [], emptyCells: 0 };
  for (const row of rendered) {
    const cells = row.map(normCell);
    result.emptyCells += cells.filter((c) => !c).length;
    const i = pool.findIndex((values, idx) => !used.has(idx) && cells.every((c) => cellMatches(c, values)));
    if (i >= 0) {
      used.add(i);
      result.matched++;
    } else result.unmatched.push(cells);
  }
  return result;
}
