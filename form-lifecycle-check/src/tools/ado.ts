/**
 * Minimal Azure DevOps REST client for reading work items. Authenticates with a PAT from
 * `ADO_PAT` (never hard-coded); organisation / project default to blackbaud / Products.
 */
export const ADO_ORG = process.env.ADO_ORG ?? 'blackbaud';
export const ADO_PROJECT = process.env.ADO_PROJECT ?? 'Products';

export interface WorkItem {
  id: number;
  fields: Record<string, unknown>;
  relations?: { rel: string; url: string }[];
}

function authHeader(): string {
  const pat = process.env.ADO_PAT;
  if (!pat) throw new Error('ADO_PAT environment variable is not set (create a PAT with Work Items: Read).');
  return `Basic ${Buffer.from(`:${pat}`).toString('base64')}`;
}

async function adoGet<T>(url: string): Promise<T> {
  // A transient network error ("fetch failed") must not abort a 2-minute story run: retry briefly.
  let lastError: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { Authorization: authHeader(), Accept: 'application/json' } });
      if (!res.ok) throw new Error(`ADO ${res.status} ${res.statusText} for ${url.replace(/\?.*$/, '')}`);
      return (await res.json()) as T;
    } catch (err) {
      lastError = err;
      // An HTTP status is an answer, not a blip — except the transient ones a busy service returns for a moment.
      const status = String((err as Error)?.message).match(/^ADO (\d{3})/)?.[1];
      if (status && !['429', '502', '503', '504'].includes(status)) throw err;
      if (attempt < 3) await new Promise((r) => setTimeout(r, status ? 4000 * attempt : 1500 * attempt));
    }
  }
  throw lastError;
}

const FIELDS = ['System.Id', 'System.Title', 'System.Description', 'System.State', 'System.Parent', 'System.WorkItemType', 'System.Tags'];

export async function fetchWorkItems(ids: number[]): Promise<WorkItem[]> {
  const out: WorkItem[] = [];
  for (let i = 0; i < ids.length; i += 150) {
    const chunk = ids.slice(i, i + 150);
    const url = `https://dev.azure.com/${ADO_ORG}/${ADO_PROJECT}/_apis/wit/workitems?ids=${chunk.join(',')}&fields=${FIELDS.join(',')}&api-version=7.1`;
    const data = await adoGet<{ value: WorkItem[] }>(url);
    out.push(...data.value);
  }
  return out;
}

/** Child work-item ids of a feature (System.LinkTypes.Hierarchy-Forward). */
export async function fetchChildIds(featureId: number): Promise<number[]> {
  const url = `https://dev.azure.com/${ADO_ORG}/${ADO_PROJECT}/_apis/wit/workitems/${featureId}?$expand=relations&api-version=7.1`;
  const item = await adoGet<WorkItem>(url);
  return (item.relations ?? [])
    .filter((r) => r.rel === 'System.LinkTypes.Hierarchy-Forward')
    .map((r) => Number(r.url.split('/').pop()))
    .filter((n) => Number.isFinite(n));
}

// ── story description parsing ───────────────────────────────────────────────

export interface ParsedStory {
  id: number;
  title: string;
  state: string;
  parent?: number;
  /** From the title: Tab | Section | Action | Action Group | Action Group Item … */
  componentKind: string;
  /** Display name from the allowlist block (`name: '…'`), falling back to the title. */
  name: string;
  guid?: string;
  caption?: string;
  actionType?: string;
  dataFormId?: string;
  recordOperationId?: string;
  clrObject?: string;
  visibleCondition?: string;
  enabledCondition?: string;
  hierarchy?: string;
}

const GUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';

export function parseStory(item: WorkItem): ParsedStory {
  const html = String(item.fields['System.Description'] ?? '');
  const title = String(item.fields['System.Title'] ?? '');
  const text = (re: RegExp): string | undefined => {
    const m = html.match(re);
    return m ? decode(m[1]).trim() : undefined;
  };
  const kind = title.match(/^(?:Unfinished:\s*)?(Tab|Section|Action Group Item|Action Group|Action)\b/i)?.[1] ?? 'Action';
  return {
    id: item.id,
    title,
    state: String(item.fields['System.State'] ?? ''),
    parent: typeof item.fields['System.Parent'] === 'number' ? (item.fields['System.Parent'] as number) : undefined,
    componentKind: kind,
    name: text(/name:\s*'([^']*)'/) ?? title.replace(/^(?:Unfinished:\s*)?\w[\w ]*-\s*/, '').replace(/\s*\(.*\)$/, ''),
    guid: text(new RegExp(`id:\\s*'(${GUID})'`, 'i')) ?? text(new RegExp(`<strong>ID:</strong>\\s*(${GUID})`, 'i')),
    caption: text(/<strong>Caption:<\/strong>\s*([^<]+)/),
    actionType: text(/<strong>Action Type:<\/strong>\s*([^<]+)/),
    dataFormId: text(new RegExp(`<strong>Data Form ID:</strong>\\s*(${GUID})`, 'i')),
    recordOperationId: text(new RegExp(`<strong>Record Operation ID:</strong>\\s*(${GUID})`, 'i')),
    clrObject: text(/<strong>CLR Object:<\/strong>\s*([^<]+)/),
    visibleCondition: text(/<strong>Visible Condition:<\/strong>\s*<code>([^<]*)<\/code>/),
    enabledCondition: text(/<strong>Enabled Condition:<\/strong>\s*<code>([^<]*)<\/code>/),
    hierarchy: text(/<strong>Hierarchy:<\/strong>\s*([^<]+)/),
  };
}

function decode(s: string): string {
  return s
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}
