/**
 * Normalisation + diffing of CRM service payloads so the two UIs' responses can be compared even
 * though every call carries fresh session ids and timestamps.
 */

/** Keys whose values differ per call/session by design (compared case-insensitively). */
const VOLATILE_KEYS = new Set(
  [
    'formSessionId',
    'sessionId',
    'dataFormSessionId',
    'modelInstanceId',
    'searchListFormSessionId',
    'parameterFormSessionId',
    '_ts',
    'ts',
    'timestamp',
    'requestId',
    'dateAdded',
    'dateChanged',
    'expires',
    'token',
    'securityContext',
    'helpUrl',
    'imageUrl',
    'imageKey',
    'clientAppInfo',
    'userSettingsPath',
    'serverId', // load-balancer node
  ].map((k) => k.toLowerCase()),
);

export function normalizeServiceJson(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map(normalizeServiceJson);
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b))) {
      if (VOLATILE_KEYS.has(k.toLowerCase())) continue;
      out[k] = normalizeServiceJson(v);
    }
    return out;
  }
  if (typeof value === 'string') {
    // GUIDs compare case-insensitively; trim to avoid whitespace-only diffs.
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) ? value.toLowerCase() : value.trim();
  }
  return value;
}

export interface JsonDiff {
  path: string;
  a: string;
  b: string;
}

/** Structural diff of two normalised payloads; returns at most `limit` differing paths plus the total count. */
export function diffJson(a: unknown, b: unknown, limit = 12): { total: number; diffs: JsonDiff[] } {
  const diffs: JsonDiff[] = [];
  let total = 0;
  const push = (path: string, x: unknown, y: unknown): void => {
    total++;
    if (diffs.length < limit) diffs.push({ path: path || '$', a: short(x), b: short(y) });
  };
  const walk = (x: unknown, y: unknown, path: string): void => {
    if (x === y) return;
    if (x === null || y === null || typeof x !== 'object' || typeof y !== 'object') {
      if (JSON.stringify(x) !== JSON.stringify(y)) push(path, x, y);
      return;
    }
    if (Array.isArray(x) !== Array.isArray(y)) {
      push(path, x, y);
      return;
    }
    if (Array.isArray(x) && Array.isArray(y)) {
      const n = Math.max(x.length, y.length);
      if (x.length !== y.length) push(`${path}.length`, x.length, y.length);
      for (let i = 0; i < Math.min(n, 200); i++) walk(x[i], y[i], `${path}[${i}]`);
      return;
    }
    const xo = x as Record<string, unknown>;
    const yo = y as Record<string, unknown>;
    for (const k of new Set([...Object.keys(xo), ...Object.keys(yo)])) walk(xo[k], yo[k], path ? `${path}.${k}` : k);
  };
  walk(a, b, '');
  return { total, diffs };
}

function short(v: unknown): string {
  if (v === undefined) return '(absent)';
  const s = typeof v === 'string' ? v : JSON.stringify(v);
  return s.length > 60 ? `${s.slice(0, 57)}…` : s;
}
