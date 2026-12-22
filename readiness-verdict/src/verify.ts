/**
 * readiness-verdict phase 3 — judge a recorded form-lifecycle-check / component-parity-check run for ONE story.
 *
 *   ..\form-lifecycle-check\node_modules\.bin\tsx.cmd src\verify.ts --story 4017421 --results <dir>\results.json [--screens <dir>] [--out <dir>]
 *
 * Reads results.json, the form-open screenshots next to it (results-<suffix>/screens by default) and
 * runs/<id>/resolve.json when phase 2 left one, applies CONTRACT.md rules 1-8 with the knobs from
 * verify-policy.json and writes <out>/<id>/verdict.json (its `markdown` field is the human-readable
 * verdict; a separate verdict.md is no longer written). Every blocker quotes the row it
 * comes from; nothing is inferred from URLs or typed by hand. Cross-UI MATCH/DIFF rows come from
 * form-lifecycle-check's compare.ts, never from a second implementation here.
 *
 * Exit: 0 VERIFIED · 5 REVIEW (a person must confirm; Verify-Readiness.ps1 -Accept) · 1 FAILED or NOT_VERIFIED · 2 ENV_MISMATCH.
 */
import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { CheckResult, ChecklistPayload } from '../../form-lifecycle-check/src/checklist';
import { allFeatures } from '../../form-lifecycle-check/src/config/registry';
import type { UiKind } from '../../form-lifecycle-check/src/config/types';
import { compareUis, type CompareRow } from '../../form-lifecycle-check/src/report/compare';

// ── shapes (CONTRACT.md) ─────────────────────────────────────────────────────

/** REVIEW: every hard rule passed; only differences a person must look at remain (same fields, different names). */
type Verdict = 'VERIFIED' | 'REVIEW' | 'FAILED' | 'NOT_VERIFIED' | 'ENV_MISMATCH';
/** A difference parked for a person: both UIs do the same job, the details differ (see Verify-Readiness.ps1 -Accept). */
interface ReviewItem {
  aspect: string;
  detail: string;
  classic: string[];
  newUi: string[];
  text: string;
}
/** 'action' = any other action (record operation such as Confirm / Reject, CLR, business process, navigation): component-parity-check's read-only action parity. */
type Kind = 'add' | 'edit' | 'delete' | 'action' | 'section' | 'tab' | 'unsupported';
type IdKey = 'actionId' | 'dataFormInstanceId' | 'recordOperationId';

interface UiResults {
  payload: ChecklistPayload;
  record: string;
  retries: number;
  status: string;
  outcome: 'PASS' | 'FAIL' | 'BLOCKED';
}
interface StoryEntry {
  storyId: number;
  storyName: string;
  componentType: string;
  componentId: string;
  byUi: Partial<Record<UiKind, UiResults>>;
}
interface ResultsFile {
  generatedAt?: string;
  environment?: Record<string, unknown>;
  stories?: StoryEntry[];
}
interface ResolveJson {
  storyId?: number;
  kind?: string;
  dataFormId?: string | null;
  recordOperationId?: string | null;
  action?: { id?: string } | null;
  form?: { id?: string } | null;
}
interface Policy {
  allow: string[];
  /** Manual screenshot comparison must be recorded before a story can be VERIFIED. */
  requireManualParityReview: boolean;
  /** A manually recorded graphical difference blocks readiness, even when cosmetic. */
  blockGraphicalFindings: boolean;
  /** Ids that may differ between the UIs (e.g. `contextrecordid`) — see onlyAllowedIdsDiffer(). */
  allowIdKeys: string[];
  /**
   * Accepted label changes between the UIs: a "Field set" DIFF whose classic-only and new-UI-only field
   * names are EXACTLY one of these pairs is a relabelling someone has looked at, not a missing field.
   */
  allowFieldLabelChanges: { classic: string[]; newUi: string[]; note?: string }[];
  /** Stories whose action is hidden in both UIs for every local record, confirmed by a person (accept.ts). */
  acceptedHiddenActions: number[];
  blockingDiffAspects: 'all' | string[];
}
interface IdCheck {
  expected: string | null;
  classic: string | null;
  'new-ui': string | null;
  match: boolean;
}
interface ManualParityFinding {
  area: string;
  classic: string;
  skyux: string;
  graphical?: boolean;
}
interface PerUi {
  outcome: string;
  playwrightStatus: string;
  fail: number;
  warn: number;
}
interface VerdictJson {
  storyId: number;
  kind: Kind;
  verdict: Verdict;
  resultsFile: string;
  resultsSha256: string | null;
  perUi: Record<UiKind, PerUi | null>;
  blockers: string[];
  warnings: string[];
  /** Differences waiting for a person's confirmation; non-empty ⇒ verdict REVIEW (unless something blocks). */
  reviews: ReviewItem[];
  ids: Record<IdKey, IdCheck>;
  diffs: { aspect: string; status: 'DIFF'; detail: string; blocking: boolean; review?: boolean }[];
  screenshots: Record<UiKind, string | null>;
  environment: { classicBaseUrl: string | null; local: boolean; skyDevMode: boolean };
  /** The human-readable verdict (what used to be verdict.md — one file per story since 2026-11-18). */
  markdown?: string;
}

const UIS: UiKind[] = ['classic', 'new-ui'];
const KINDS: Kind[] = ['add', 'edit', 'delete', 'action', 'section', 'tab', 'unsupported'];
const ID_KEYS: IdKey[] = ['actionId', 'dataFormInstanceId', 'recordOperationId'];
const MAX_MD_LINES = 60;

const KEYBOARD_ROW = /A11y — form completed and saved using only the keyboard/i;
const FIELD_PAYLOAD_ROW = /: field update payloads$/i;
/** A PASS whose detail says the step never ran proves nothing (rule 5). */
const VACUOUS_PASS = /\b(not submitted|not evaluated|not attempted|not exercised|not reached)\b/i;
/** …except a save skipped because the UI rejected the invalid value on entry: that rejection is the evidence. */
const REJECTED_ON_ENTRY = /rejected on entry/i;
/** compare.ts wording for an id match on a call that carries no spec ids at all. */
const NO_IDS_MATCH = /^no ids identical/i;
/** The calls rule 4 relies on — a "no ids" match there is a hole in the evidence; on session-only calls it is noise. */
const IDENTITY_CALL = /SectionAction|createDataFormSession|recordOperation/i;

/** Where each id is observed (ids recorded by network.ts) and which per-UI row must PASS. */
const ID_META: Record<IdKey, { param: string; row: RegExp; prefix: RegExp; label: string }> = {
  actionId: {
    param: 'actionid',
    row: /section-action call carries actionId=/i,
    prefix: /carries actionId=([0-9a-f]{8})/i,
    label: 'WebShell section-action call carries actionId',
  },
  dataFormInstanceId: {
    param: 'dataforminstanceid',
    row: /createDataFormSession carries dataFormInstanceId=/i,
    prefix: /carries dataFormInstanceId=([0-9a-f]{8})/i,
    label: 'UIModel createDataFormSession carries dataFormInstanceId',
  },
  recordOperationId: {
    param: 'recordoperationid',
    row: /record operation id matches the spec/i,
    prefix: /record operation id matches the spec \(([0-9a-f]{8})/i,
    label: 'record operation id matches the spec',
  },
};
// The lifecycle spec records the actionId/dataFormInstanceId rows when a form opens and the
// recordOperationId row when a delete runs — a delete story has no form-open rows.
const REQUIRED_ROWS: Record<Kind, IdKey[]> = {
  add: ['actionId', 'dataFormInstanceId'],
  edit: ['actionId', 'dataFormInstanceId'],
  delete: ['recordOperationId'],
  action: [],
  section: [],
  tab: [],
  unsupported: [],
};
const REQUIRED_MATCH: Record<Kind, IdKey[]> = {
  add: ['actionId', 'dataFormInstanceId'],
  edit: ['actionId', 'dataFormInstanceId'],
  delete: ['actionId', 'recordOperationId'],
  // action parity (component-parity-check) proves the action and its operation ids inside its own checks (C1 / E1).
  action: [],
  section: [],
  tab: [],
  unsupported: [],
};

// ── findings ─────────────────────────────────────────────────────────────────

type Blocking = Exclude<Verdict, 'VERIFIED' | 'REVIEW'>;
// Precedence when several rules fire: a wrong environment voids the run, a failure beats missing evidence.
const SEVERITY: Record<Blocking, number> = { NOT_VERIFIED: 1, FAILED: 2, ENV_MISMATCH: 3 };

class Findings {
  readonly blockers: { verdict: Blocking; text: string }[] = [];
  readonly warnings: string[] = [];
  readonly reviews: ReviewItem[] = [];

  block(verdict: Blocking, text: string): void {
    this.blockers.push({ verdict, text });
  }

  warn(text: string): void {
    this.warnings.push(text);
  }

  review(item: ReviewItem): void {
    this.reviews.push(item);
  }

  get verdict(): Verdict {
    let worst: Blocking | undefined;
    for (const b of this.blockers) if (!worst || SEVERITY[b.verdict] > SEVERITY[worst]) worst = b.verdict;
    return worst ?? (this.reviews.length ? 'REVIEW' : 'VERIFIED');
  }
}

// ── inputs ───────────────────────────────────────────────────────────────────

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function trim(s: string, max: number): string {
  const one = s.replace(/\s+/g, ' ').trim();
  return one.length > max ? `${one.slice(0, max - 1)}…` : one;
}

function quote(r: CheckResult): string {
  return `"${r.name}"${r.detail ? `: ${trim(r.detail, 140)}` : ''}`;
}

function readJson<T>(file: string): T | undefined {
  if (!fs.existsSync(file)) return undefined;
  return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
}

function loadPolicy(file: string, f: Findings): Policy {
  const raw = readJson<Partial<Policy>>(file);
  if (!raw) {
    f.warn(`policy: ${file} not found — using defaults (allow: none, every DIFF blocks)`);
    return {
      allow: [],
      requireManualParityReview: true,
      blockGraphicalFindings: true,
      allowIdKeys: [],
      allowFieldLabelChanges: [],
      acceptedHiddenActions: [],
      blockingDiffAspects: 'all',
    };
  }
  const rawHidden = (raw as { acceptedHiddenActions?: unknown }).acceptedHiddenActions;
  const acceptedHiddenActions = (Array.isArray(rawHidden) ? rawHidden : [])
    .map((x) => (typeof x === 'number' ? x : x && typeof x === 'object' && typeof (x as { story?: unknown }).story === 'number' ? (x as { story: number }).story : NaN))
    .filter((n) => Number.isFinite(n));
  const allow = Array.isArray(raw.allow) ? raw.allow.filter((x): x is string => typeof x === 'string') : [];
  const blocking = raw.blockingDiffAspects === 'all' || raw.blockingDiffAspects === undefined ? 'all' : Array.isArray(raw.blockingDiffAspects) ? raw.blockingDiffAspects.filter((x): x is string => typeof x === 'string') : 'all';
  const allowIdKeys = Array.isArray(raw.allowIdKeys) ? raw.allowIdKeys.filter((x): x is string => typeof x === 'string') : [];
  const allowFieldLabelChanges = (Array.isArray(raw.allowFieldLabelChanges) ? raw.allowFieldLabelChanges : []).filter(
    (x): x is Policy['allowFieldLabelChanges'][number] => !!x && Array.isArray(x.classic) && Array.isArray(x.newUi),
  );
  const requireManualParityReview = raw.requireManualParityReview !== false;
  const blockGraphicalFindings = raw.blockGraphicalFindings !== false;
  if (allow.length) f.warn(`policy: DIFF aspects allowed by ${path.basename(file)}: ${allow.join(', ')}`);
  if (requireManualParityReview) f.warn(`policy: a manual screenshot parity review is required`);
  if (allowIdKeys.length) f.warn(`policy: ids allowed to differ between the UIs by ${path.basename(file)}: ${allowIdKeys.join(', ')}`);
  if (allowFieldLabelChanges.length) f.warn(`policy: ${allowFieldLabelChanges.length} accepted field relabelling(s) in ${path.basename(file)}`);
  return { allow, requireManualParityReview, blockGraphicalFindings, allowIdKeys, allowFieldLabelChanges, acceptedHiddenActions, blockingDiffAspects: blocking };
}

function evaluateManualParityReview(runDir: string, policy: Policy, f: Findings): void {
  const file = path.join(runDir, 'findings.json');
  if (!fs.existsSync(file)) {
    if (policy.requireManualParityReview) {
      f.block('NOT_VERIFIED', `manual screenshot parity review missing: create ${file} with an array of observed findings (use [] when none) before judging readiness`);
    }
    return;
  }

  let raw: unknown;
  try {
    raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    f.block('NOT_VERIFIED', `manual screenshot parity review is unreadable: ${file} — ${(error as Error).message.split('\n')[0]}`);
    return;
  }
  if (!Array.isArray(raw)) {
    f.block('NOT_VERIFIED', `manual screenshot parity review must be a JSON array: ${file}`);
    return;
  }

  const findings = raw.filter(
    (value): value is ManualParityFinding =>
      !!value &&
      typeof value === 'object' &&
      typeof (value as ManualParityFinding).area === 'string' &&
      typeof (value as ManualParityFinding).classic === 'string' &&
      typeof (value as ManualParityFinding).skyux === 'string',
  );
  if (findings.length !== raw.length) {
    f.block('NOT_VERIFIED', `manual screenshot parity review has ${raw.length - findings.length} invalid finding(s): each entry needs area, classic, and skyux text`);
  }

  const graphical = findings.filter((finding) => finding.graphical === true);
  if (policy.blockGraphicalFindings) {
    for (const finding of graphical) {
      f.block(
        'FAILED',
        `graphical parity difference — ${finding.area}: classic: ${trim(finding.classic, 160)} · SKY UX: ${trim(finding.skyux, 160)} (visual parity policy)`,
      );
    }
  }
  if (findings.length === raw.length && graphical.length === 0) {
    f.warn('manual screenshot parity review recorded — no graphical differences found');
  }
}

/** Exact aspect name (case-insensitive) or a trailing `*` prefix wildcard. */
function matchesPattern(aspect: string, pattern: string): boolean {
  const a = aspect.trim().toLowerCase();
  const p = pattern.trim().toLowerCase();
  return p.endsWith('*') ? a.startsWith(p.slice(0, -1)) : a === p;
}

function diffBlocks(policy: Policy, aspect: string): boolean {
  if (policy.allow.some((p) => matchesPattern(aspect, p))) return false;
  return policy.blockingDiffAspects === 'all' || policy.blockingDiffAspects.some((p) => matchesPattern(aspect, p));
}

/**
 * Ids the policy tolerates differing between the UIs (policy.allowIdKeys, e.g. `contextrecordid`): a DIFF on a
 * "<phase>: <action> ids" row, or on a request/response payload row, is allowed only when EVERY differing key or
 * path is one of them. Returns the keys that matched, or null when the row must be judged by the aspect rules.
 */
/**
 * A "Field set" DIFF ("classic-only: A, B · new-UI-only: C") is an accepted relabelling when its two lists are
 * exactly one of policy.allowFieldLabelChanges (case-insensitive, order-free). Returns that entry or null.
 */
/** "classic-only: A, B · new-UI-only: C" → the two field-name lists (original casing, '—' = none). */
function parseFieldSet(detail: string): { classic: string[]; newUi: string[] } | null {
  const m = detail.match(/classic-only:\s*(.*?)\s*·\s*new-UI-only:\s*(.*)$/i);
  if (!m) return null;
  const list = (s: string): string[] => (s.trim() === '—' ? [] : s.split(',').map((x) => x.trim()).filter(Boolean));
  return { classic: list(m[1]), newUi: list(m[2]) };
}

function acceptedFieldLabelChange(policy: Policy, detail: string): Policy['allowFieldLabelChanges'][number] | null {
  const parsed = parseFieldSet(detail);
  if (!parsed) return null;
  const norm = (xs: string[]): string[] => xs.map((x) => x.toLowerCase()).sort();
  const classic = norm(parsed.classic);
  const newUi = norm(parsed.newUi);
  const same = (a: string[], b: string[]): boolean => a.length === b.length && a.every((x, i) => x === b[i]);
  return policy.allowFieldLabelChanges.find((e) => same(classic, norm(e.classic)) && same(newUi, norm(e.newUi))) ?? null;
}

function onlyAllowedIdsDiffer(policy: Policy, aspect: string, detail: string): string[] | null {
  if (!policy.allowIdKeys.length) return null;
  const allowed = new Set(policy.allowIdKeys.map((k) => k.toLowerCase()));
  let keys: string[] = [];
  if (/ ids$/i.test(aspect)) {
    // "contextrecordid: classic=… · new UI=…; pageid: classic=… · new UI=…"
    keys = detail.split(';').map((s) => s.split(':')[0]?.trim().toLowerCase() ?? '').filter(Boolean);
  } else if (/ (request|response)( body)?$/i.test(aspect)) {
    // "N differing path(s): a.b.contextRecordId [x → y]; …" (compare.ts prints at most 12 paths)
    const m = detail.match(/^(\d+) differing path\(s\): (.*)$/);
    if (!m) return null;
    const paths = [...m[2].matchAll(/(?:^|; )([^\s;[]+) \[/g)].map((x) => x[1]);
    if (paths.length !== Number(m[1])) return null;
    keys = paths.map((p) => p.split('.').pop()?.toLowerCase() ?? '');
  } else {
    return null;
  }
  if (!keys.length || !keys.every((k) => allowed.has(k))) return null;
  return [...new Set(keys)];
}
// ── what the story is (kind + expected ids) ──────────────────────────────────

interface Expected {
  kind: Kind;
  ids: Partial<Record<IdKey, string>>;
  source: string;
}

function configFor(storyId: number): Expected | undefined {
  for (const feature of allFeatures) {
    const a = feature.actions.find((x) => x.storyId === storyId);
    if (a) {
      const kind: Kind = a.kind === 'add-form' ? 'add' : a.kind === 'edit-form' ? 'edit' : 'delete';
      return {
        kind,
        ids: { actionId: a.id, dataFormInstanceId: a.expect.dataFormInstanceId, recordOperationId: a.expect.recordOperationId },
        source: `form-lifecycle-check feature config "${feature.key}"`,
      };
    }
    if (feature.section.storyId === storyId) return { kind: 'section', ids: {}, source: `form-lifecycle-check feature config "${feature.key}"` };
    if (feature.tab.storyId === storyId) return { kind: 'tab', ids: {}, source: `form-lifecycle-check feature config "${feature.key}"` };
  }
  return undefined;
}

function fromResolve(storyId: number, r: ResolveJson | undefined, f: Findings): Expected | undefined {
  if (!r) return undefined;
  if (r.storyId !== undefined && r.storyId !== storyId) {
    f.warn(`resolve.json is for story ${r.storyId}, not ${storyId} — ignored`);
    return undefined;
  }
  const kind = KINDS.find((k) => k === r.kind) ?? 'unsupported';
  const ids: Partial<Record<IdKey, string>> = {};
  if (r.action?.id) ids.actionId = r.action.id;
  const formId = r.form?.id ?? r.dataFormId ?? undefined;
  if (formId) ids.dataFormInstanceId = formId;
  if (r.recordOperationId) ids.recordOperationId = r.recordOperationId;
  return { kind, ids, source: 'runs/<id>/resolve.json' };
}

function fromEntry(e: StoryEntry | undefined): Expected {
  if (!e) return { kind: 'unsupported', ids: {}, source: 'nothing — story not in results.json' };
  const m = /^(add|edit|delete)\b/i.exec(e.storyName);
  const kind: Kind = m
    ? (m[1].toLowerCase() as Kind)
    : /^tab$/i.test(e.componentType)
      ? 'tab'
      : /^section$/i.test(e.componentType)
        ? 'section'
        : /^action$/i.test(e.componentType)
          ? 'action'
          : 'unsupported';
  const ids: Partial<Record<IdKey, string>> = e.componentType === 'Action' && e.componentId ? { actionId: e.componentId } : {};
  return { kind, ids, source: 'results.json story entry (name + componentId only)' };
}

// ── rules ────────────────────────────────────────────────────────────────────

/**
 * The runner's rows when the component is not offered for the test record (its Visible= condition is false
 * there): the "is shown" / "renders" check fails and everything after it is blocked.
 */
const HIDDEN_ACTION_SHOWN = /^C1 Action .* is shown\b/;
const HIDDEN_SECTION_SHOWN = /^C1 Section .* (renders with its caption|is shown)$/;
const HIDDEN_ACTION_INVOKE = /^Invoking the action$/;
const HIDDEN_SECTION_CONTENT = /^(Section content checks|Everything after the section)$/;
const HIDDEN_DETAIL = /not shown for this record|did not render/i;

/**
 * True when the only failure in this UI is that the component is not offered for the test record. On its own
 * that is no parity evidence either way; when BOTH UIs agree the story is parked for review instead of failing.
 * An action whose hosting section is hidden counts too (the action spec checks the section first).
 */
function hiddenOnly(kind: Kind, u: UiResults | undefined): boolean {
  return notShownOnly(kind, u, true);
}

/** Same shape as hiddenOnly, for a component the spec does NOT hide: absent in this UI without a rule. */
function absentOnly(kind: Kind, u: UiResults | undefined): boolean {
  return notShownOnly(kind, u, false);
}

function notShownOnly(kind: Kind, u: UiResults | undefined, withRule: boolean): boolean {
  if (!u || (kind !== 'action' && kind !== 'section')) return false;
  const shownRe = kind === 'action' ? new RegExp(`${HIDDEN_ACTION_SHOWN.source}|${HIDDEN_SECTION_SHOWN.source}`) : HIDDEN_SECTION_SHOWN;
  const restRe = kind === 'action' ? new RegExp(`${HIDDEN_ACTION_INVOKE.source}|${HIDDEN_SECTION_CONTENT.source}`) : HIDDEN_SECTION_CONTENT;
  const rows = u.payload.results;
  // A component the spec can hide (a Visible= / Enabled= rule, recorded by the runner) is "hidden"; one without
  // such a rule that is not shown is "absent" — in one UI alone that is a failure, in both a question about the
  // deployed spec (see absentInBoth).
  const rule = rows.find((r) => r.name === 'Visibility rule (spec)');
  const hasRule = !!rule?.detail && !/^none$/i.test(rule.detail.trim());
  if (hasRule !== withRule) return false;
  const shown = rows.filter((r) => r.status === 'FAIL' && shownRe.test(r.name));
  const rest = rows.filter((r) => r.status === 'BLOCKED' && restRe.test(r.name) && HIDDEN_DETAIL.test(r.detail ?? ''));
  const otherFails = rows.filter((r) => r.status === 'FAIL' && !shownRe.test(r.name));
  return shown.length === 1 && rest.length === 1 && otherFails.length === 0 && u.status !== 'timedOut' && u.status !== 'interrupted';
}
const HIDDEN_SHOWN = new RegExp(`${HIDDEN_ACTION_SHOWN.source}|${HIDDEN_SECTION_SHOWN.source}`);
const HIDDEN_REST = new RegExp(`${HIDDEN_ACTION_INVOKE.source}|${HIDDEN_SECTION_CONTENT.source}`);

/**
 * The runners' wording when the test record lacks the data a check needs: a section's L5 / L8 and an action's
 * blocked invoke on an empty list, or an action answered with a message box because its precondition is not met.
 */
const EMPTY_LIST = /list is empty for this record|precondition not met for this record/i;
const ENV_FAIL = /\bENVIRONMENT:|Connecting to server/i;
/** The tab spec's "none of the declared sub-tabs is rendered" row: a spec-revision question when BOTH UIs say so. */
const SPEC_DRIFT = /another revision of the page spec/i;

function specDrift(u: UiResults | undefined): boolean {
  // Other failures in the same run do not matter: with the wrong spec revision nothing in the run can be trusted.
  // The tab spec records it as BLOCKED; the section and action specs as the failing step's detail.
  return !!u && u.payload.results.some((r) => (r.status === 'BLOCKED' || r.status === 'FAIL') && SPEC_DRIFT.test(r.detail ?? ''));
}

/**
 * True when nothing failed in this UI and the only thing not exercised is what needs a row: the list is empty
 * for the test record. Objective (the server returned no rows), so no spec rule is required. When BOTH UIs
 * agree the story is parked for review and pointed at test-data-forge.
 */
function emptyListOnly(kind: Kind, u: UiResults | undefined): boolean {
  if (!u || (kind !== 'action' && kind !== 'section')) return false;
  const rows = u.payload.results;
  if (rows.some((r) => r.status === 'FAIL')) return false;
  const empty = rows.filter((r) => r.status === 'BLOCKED' && EMPTY_LIST.test(r.detail ?? ''));
  const otherBlocked = rows.filter((r) => r.status === 'BLOCKED' && !EMPTY_LIST.test(r.detail ?? ''));
  return empty.length > 0 && otherBlocked.length === 0 && u.status !== 'timedOut' && u.status !== 'interrupted';
}

/** Rules 1, 2, 3, 5 for one UI. */
function evaluateUi(ui: UiKind, u: UiResults | undefined, f: Findings, hiddenInBoth = false, emptyInBoth = false, driftInBoth = false): PerUi | null {
  if (!u) {
    f.block('NOT_VERIFIED', `${ui}: no results for this story (rule 1)`);
    return null;
  }
  const rows = u.payload.results;
  // A driver that could not reach its UI at all says so with an "ENVIRONMENT:" detail (e.g. the classic webshell
  // stuck on "Connecting to server…"). That voids the run (ENV, re-run) instead of calling the component not ready.
  const envFail = rows.find((r) => r.status === 'FAIL' && ENV_FAIL.test(r.detail ?? ''));
  if (envFail) {
    f.block('ENV_MISMATCH', `${ui}: ${(envFail.detail ?? '').replace(/^ENVIRONMENT:\s*/i, '')} (rule 7)`);
    return { outcome: u.outcome, playwrightStatus: u.status, fail: 1, warn: 0 };
  }
  const parked = hiddenInBoth || emptyInBoth || driftInBoth;
  // An action hidden in both UIs: its "is shown" failure and blocked invoke are the review item, not blockers.
  // An empty list in both UIs: the blocked rows that need a row are the review item.
  // Declared sub-tabs rendered in neither UI: the environment blocker says it once.
  const fails = rows.filter((r) => r.status === 'FAIL' && !(hiddenInBoth && HIDDEN_SHOWN.test(r.name)) && !(driftInBoth && SPEC_DRIFT.test(r.detail ?? '')));
  const warns = rows.filter((r) => r.status === 'WARN');
  const blocked = rows.filter(
    (r) => r.status === 'BLOCKED' && !(hiddenInBoth && HIDDEN_REST.test(r.name)) && !(emptyInBoth && EMPTY_LIST.test(r.detail ?? '')) && !(driftInBoth && SPEC_DRIFT.test(r.detail ?? '')),
  );
  if (u.outcome !== 'PASS' && !parked) {
    const why = blocked.length ? ` — not exercised: ${blocked.map(quote).join('; ')}` : '';
    f.block(u.outcome === 'FAIL' ? 'FAILED' : 'NOT_VERIFIED', `${ui}: outcome ${u.outcome}${why} (rule 1)`);
  }
  if (u.status !== 'passed' && !parked) {
    // One Playwright test runs the whole add → edit → delete lifecycle, so its status is shared by the
    // sibling stories. A plain "failed" with this story's own outcome PASS and no FAIL rows means a sibling
    // failed, not this story; a cut-short run (timedOut / interrupted) is never trusted.
    const cutShort = /^(timedOut|interrupted)$/.test(u.status);
    if (cutShort || u.outcome !== 'PASS' || fails.length) {
      f.block(u.status === 'failed' || cutShort ? 'FAILED' : 'NOT_VERIFIED', `${ui}: Playwright status "${u.status}", expected "passed" (rule 1)`);
    } else {
      f.warn(`${ui}: Playwright status "${u.status}" comes from a sibling story in the same lifecycle test; this story's own checks passed`);
    }
  }
  for (const r of fails) f.block('FAILED', `${ui}: FAIL ${quote(r)} (rule 2)`);
  for (const r of warns) f.warn(`${ui}: WARN ${quote(r)}`);
  for (const r of rows) {
    // Accessibility is assessed in SKY UX only; classic records no A11y rows.
    if (ui === 'new-ui' && KEYBOARD_ROW.test(r.name) && r.status !== 'PASS' && r.status !== 'FAIL') {
      f.block('NOT_VERIFIED', `${ui}: keyboard-only save is ${r.status} — ${quote(r)} (rule 3)`);
    }
    if (r.status === 'PASS' && r.detail && VACUOUS_PASS.test(r.detail)) {
      if (REJECTED_ON_ENTRY.test(r.detail)) f.warn(`${ui}: PASS without a save attempt — ${quote(r)}`);
      else f.block('NOT_VERIFIED', `${ui}: PASS without exercising — ${quote(r)} (rule 5)`);
    }
  }
  return { outcome: u.outcome, playwrightStatus: u.status, fail: fails.length, warn: warns.length };
}

/** Every distinct value of one id param across the recorded service calls, in call order. */
function observedIds(rows: CheckResult[], param: string): string[] {
  const out: string[] = [];
  for (const r of rows) {
    const d = r.data as { calls?: { ids?: Record<string, string> }[] } | undefined;
    if (!d || !Array.isArray(d.calls)) continue;
    for (const c of d.calls) {
      const v = c.ids?.[param]?.toLowerCase();
      if (v && !out.includes(v)) out.push(v);
    }
  }
  return out;
}

/** The id this story is about: the expected one when it was seen, else the one the check row names, else the first seen. */
function pickId(observed: string[], expected: string | null, prefix: string | null): string | null {
  if (expected && observed.includes(expected)) return expected;
  if (prefix) {
    const hit = observed.find((v) => v.startsWith(prefix));
    if (hit) return hit;
  }
  return observed[0] ?? null;
}

/** Rule 4 (and the id half of rule 5). */
function evaluateIds(kind: Kind, expected: Partial<Record<IdKey, string>>, byUi: Partial<Record<UiKind, UiResults>>, f: Findings): Record<IdKey, IdCheck> {
  const out = {} as Record<IdKey, IdCheck>;
  for (const key of ID_KEYS) {
    const meta = ID_META[key];
    const exp = expected[key]?.toLowerCase() ?? null;
    const seen: Record<UiKind, string | null> = { classic: null, 'new-ui': null };
    for (const ui of UIS) {
      const rows = byUi[ui]?.payload.results ?? [];
      const prefix = rows.map((r) => meta.prefix.exec(r.name)?.[1]).find(Boolean)?.toLowerCase() ?? null;
      seen[ui] = pickId(observedIds(rows, meta.param), exp, prefix);
      if (!byUi[ui] || !REQUIRED_ROWS[kind].includes(key)) continue;
      const row = rows.find((r) => meta.row.test(r.name));
      if (!row) f.block('NOT_VERIFIED', `${ui}: no "${meta.label}" row (rule 4)`);
      else if (row.status !== 'PASS' && row.status !== 'FAIL') f.block('NOT_VERIFIED', `${ui}: ${row.status} ${quote(row)} (rule 4)`);
    }
    const c = seen.classic;
    const n = seen['new-ui'];
    const match = c !== null && c === n && (exp === null || c === exp);
    out[key] = { expected: exp, classic: c, 'new-ui': n, match };
    if (match) continue;
    const text = `${key}: expected ${exp ?? '—'} · classic ${c ?? '—'} · new-ui ${n ?? '—'}`;
    if (REQUIRED_MATCH[kind].includes(key)) f.block('NOT_VERIFIED', `ids: ${text} — must be observed in both UIs${exp ? ', equal to the spec' : ''} and identical (rule 4)`);
    else if (c !== null || n !== null) f.warn(`ids: ${text} (not required for kind ${kind})`);
  }
  return out;
}

/** Rule 6 and the "no ids" half of rule 5, over compare.ts's rows. */
function evaluateCompare(kind: Kind, rows: CompareRow[], byUi: Partial<Record<UiKind, UiResults>>, policy: Policy, f: Findings): VerdictJson['diffs'] {
  const diffs: VerdictJson['diffs'] = [];
  const formKind = kind === 'add' || kind === 'edit';
  for (const r of rows) {
    const isField = FIELD_PAYLOAD_ROW.test(r.aspect);
    if (r.status === 'DIFF') {
      // Field payloads must MATCH for add/edit (rule 6) — the allow list cannot waive that.
      const idKeys = isField ? null : onlyAllowedIdsDiffer(policy, r.aspect, r.detail);
      // Aspects carry a "[story name] " prefix when a story has several result entries — match either way.
      const isFieldSet = /(^|\]\s)field set$/i.test(r.aspect);
      const relabel = isFieldSet ? acceptedFieldLabelChange(policy, r.detail) : null;
      // Same number of fields but different names: both forms carry the same inputs under other labels, or a
      // field was swapped — a person decides. Parked for review instead of blocking; -Accept records the answer.
      const sameCount = rows.some((x) => /(^|\]\s)field count$/i.test(x.aspect) && x.status === 'MATCH');
      const parsedSet = isFieldSet && !relabel && sameCount ? parseFieldSet(r.detail) : null;
      const blocking = (isField && formKind) || (!idKeys && !relabel && !parsedSet && diffBlocks(policy, r.aspect));
      diffs.push({ aspect: r.aspect, status: 'DIFF', detail: r.detail, blocking, ...(parsedSet ? { review: true } : {}) });
      if (blocking) f.block('NOT_VERIFIED', `DIFF ${r.aspect} — ${trim(r.detail, 160)} (rule 6)`);
      else if (parsedSet) {
        f.review({
          aspect: r.aspect,
          detail: r.detail,
          classic: parsedSet.classic,
          newUi: parsedSet.newUi,
          text: `same number of fields, different names — classic: ${parsedSet.classic.join(', ') || '—'} · SKY UX: ${parsedSet.newUi.join(', ') || '—'}. Confirm they are the same inputs with Verify-Readiness.ps1 -Story <id> -Accept`,
        });
      } else if (relabel) f.warn(`DIFF accepted as a relabelling${relabel.note ? ` (${relabel.note})` : ''}: ${r.aspect} — ${trim(r.detail, 160)}`);
      else if (idKeys) f.warn(`DIFF allowed by policy (allowIdKeys: ${idKeys.join(', ')}): ${r.aspect} — ${trim(r.detail, 160)}`);
      else f.warn(`DIFF allowed by policy: ${r.aspect} — ${trim(r.detail, 160)}`);
    } else if (r.status === 'MATCH' && NO_IDS_MATCH.test(r.detail)) {
      if (IDENTITY_CALL.test(r.aspect)) f.block('NOT_VERIFIED', `"${r.aspect}" matched with no ids — nothing was compared (rule 5)`);
      else f.warn(`"${r.aspect}" matched with no ids — session-only call, not evidence`);
    } else if (r.status === 'INFO' && isField && formKind) {
      f.block('NOT_VERIFIED', `field update payloads not verified — "${r.aspect}": ${trim(r.detail, 160)} (rule 6)`);
    }
  }
  if (formKind) {
    const present = UIS.filter((ui) => byUi[ui] && byUi[ui]!.payload.results.some((r) => FIELD_PAYLOAD_ROW.test(r.name)));
    for (const ui of UIS) {
      if (byUi[ui] && !present.includes(ui)) f.block('NOT_VERIFIED', `${ui}: no "<phase>: field update payloads" row — per-field save payloads were not recorded (rule 6)`);
    }
    if (present.length === UIS.length && !rows.some((r) => FIELD_PAYLOAD_ROW.test(r.aspect))) {
      f.block('NOT_VERIFIED', 'no cross-UI "field update payloads" row from compare.ts although both UIs recorded one (rule 6)');
    }
  }
  return diffs;
}

/** Rule 7. */
function evaluateEnvironment(env: Record<string, unknown> | undefined, f: Findings): VerdictJson['environment'] {
  if (!env) {
    f.block('NOT_VERIFIED', 'environment block missing from results.json — run with the reporter that records it (CONTRACT.md "results.json additions") (rule 7)');
    return { classicBaseUrl: null, local: false, skyDevMode: false };
  }
  const classicBaseUrl = typeof env.classicBaseUrl === 'string' ? env.classicBaseUrl : null;
  let host = '';
  try {
    host = classicBaseUrl ? new URL(classicBaseUrl).hostname : '';
  } catch {
    host = '';
  }
  const local = /^(localhost|127\.0\.0\.1)$/i.test(host);
  const skyDevMode = env.skyDevMode === true;
  if (!local) f.block('ENV_MISMATCH', `environment: classic host "${host || classicBaseUrl || '(none)'}" is not localhost / 127.0.0.1 (rule 7)`);
  if (!skyDevMode) f.block('ENV_MISMATCH', `environment: skyDevMode is ${JSON.stringify(env.skyDevMode ?? null)}, expected true — SKY UX must run the local bundle (rule 7)`);
  return { classicBaseUrl, local, skyDevMode };
}

/** What "the open component" is called per kind: form stories photograph the open form, parity runs the section / tab / action. */
function screenshotName(kind: string): string {
  return kind === 'section' || kind === 'tab' ? kind : kind === 'action' ? 'action' : 'form-open';
}

/** Rule 8: the contract path first, then wherever the spec says it saved the file. */
function findScreenshot(screensDir: string, storyId: number, ui: UiKind, rows: CheckResult[], kind: string): string | null {
  const what = screenshotName(kind);
  const candidates = [path.join(screensDir, `${storyId}-${ui}-${what}.png`), path.join(screensDir, `${storyId}-${ui}-form-open.png`)];
  const row = rows.find((r) => (r.name === `Screenshot: ${what}` || r.name === 'Screenshot: form-open') && r.status === 'INFO');
  const recorded = (row?.data as { file?: string } | undefined)?.file;
  if (recorded) candidates.push(recorded);
  for (const c of candidates) {
    try {
      if (fs.statSync(c).size > 0) return path.resolve(c);
    } catch {
      // not there — try the next candidate
    }
  }
  return null;
}

// ── verdict.md ───────────────────────────────────────────────────────────────

function short(id: string | null): string {
  return id ? `${id.slice(0, 8)}…` : '—';
}

function renderMd(v: VerdictJson, envText: string): string {
  const top = [
    `# Story ${v.storyId} — ${v.kind} — ${v.verdict}`,
    `Results: ${v.resultsFile} · sha256 ${v.resultsSha256 ? v.resultsSha256.slice(0, 8) : '—'} · ${envText}`,
    '',
    '## Per UI',
    '| UI | Outcome | Playwright | FAIL | WARN |',
    '|---|---|---|---|---|',
    ...UIS.map((ui) => {
      const p = v.perUi[ui];
      return `| ${ui} | ${p ? p.outcome : 'missing'} | ${p ? p.playwrightStatus : '—'} | ${p ? p.fail : '—'} | ${p ? p.warn : '—'} |`;
    }),
    '',
  ];
  const lists = [
    { title: `Blockers (${v.blockers.length})`, items: v.blockers.map((b) => `- ${b}`) },
    {
      title: `Review needed (${v.reviews.length})`,
      items: v.reviews.length
        ? [
            ...v.reviews.map((r) => `- ${r.aspect} — ${r.text}`),
            // -Accept is the person's answer to a relabelling (or a rule the local CRM cannot satisfy); missing test data is fixed with test-data-forge, not accepted.
            ...(v.reviews.some((r) => /(^|\]\s)field set$/i.test(r.aspect) || /^Action visibility$/i.test(r.aspect))
              ? [`- To confirm: .\\Verify-Readiness.ps1 -Story ${v.storyId} -Accept   (records the person's decision in verify-policy.json and re-verifies)`]
              : []),
          ]
        : [],
    },
    { title: `Warnings (${v.warnings.length})`, items: v.warnings.map((w) => `- ${w}`) },
    {
      title: `Cross-UI differences (${v.diffs.length} · ${v.diffs.filter((d) => d.blocking).length} blocking · ${v.diffs.filter((d) => d.review).length} for review)`,
      items: v.diffs.map((d) => `- [${d.blocking ? 'blocking' : d.review ? 'REVIEW' : 'allowed'}] ${d.aspect} — ${trim(d.detail, 160)}`),
    },
  ];
  const bottom = [
    '## Ids',
    '| Id | Expected | Classic | SKY UX | Same |',
    '|---|---|---|---|---|',
    ...ID_KEYS.map((k) => {
      const c = v.ids[k];
      const same = c.classic === null && c['new-ui'] === null ? '—' : c.match ? 'yes' : 'NO';
      return `| ${k} | ${short(c.expected)} | ${short(c.classic)} | ${short(c['new-ui'])} | ${same} |`;
    }),
    '',
    `Screenshots: ${UIS.map((ui) => `${ui} ${v.screenshots[ui] ?? 'MISSING'}`).join(' · ')}`,
  ];
  // Keep the file within the contract's 60 lines: drop items from the longest list first and say how many.
  const shown = lists.map((l) => l.items.length);
  const hidden = lists.map(() => 0);
  const total = (): number => top.length + bottom.length + lists.reduce((n, _l, i) => n + 2 + Math.max(shown[i], 1) + (hidden[i] ? 1 : 0), 0);
  while (total() > MAX_MD_LINES) {
    const i = shown.indexOf(Math.max(...shown));
    if (shown[i] <= 1) break;
    shown[i]--;
    hidden[i]++;
  }
  const middle = lists.flatMap((l, i) => [
    `## ${l.title}`,
    ...(l.items.length ? l.items.slice(0, shown[i]) : ['- none']),
    ...(hidden[i] ? [`- … ${hidden[i]} more (see verdict.json)`] : []),
    '',
  ]);
  return [...top, ...middle, ...bottom].join('\n');
}

// ── main ─────────────────────────────────────────────────────────────────────

function main(): number {
  const storyId = Number(arg('story'));
  const resultsArg = arg('results');
  if (!Number.isInteger(storyId) || storyId <= 0 || !resultsArg) {
    console.error('usage: verify.ts --story <id> --results <path\\results.json> [--screens <dir>] [--out <dir>]');
    return 1;
  }
  const resultsFile = path.resolve(resultsArg);
  const screensDir = path.resolve(arg('screens') ?? path.join(path.dirname(resultsFile), 'screens'));
  const outDir = path.resolve(arg('out') ?? path.join(__dirname, '..', 'runs'));
  const runDir = path.join(outDir, String(storyId));

  const f = new Findings();
  const policy = loadPolicy(path.join(__dirname, '..', 'verify-policy.json'), f);
  evaluateManualParityReview(runDir, policy, f);

  let data: ResultsFile | undefined;
  let sha: string | null = null;
  try {
    const bytes = fs.readFileSync(resultsFile);
    sha = crypto.createHash('sha256').update(bytes).digest('hex');
    data = JSON.parse(bytes.toString('utf8')) as ResultsFile;
  } catch (err) {
    f.block('NOT_VERIFIED', `results.json unreadable: ${resultsFile} — ${(err as Error).message.split('\n')[0]}`);
  }
  const entries = (data?.stories ?? []).filter((s) => s.storyId === storyId);
  if (data && !entries.length) {
    f.block('NOT_VERIFIED', `story ${storyId} has no entry in results.json (stories present: ${[...new Set((data.stories ?? []).map((s) => s.storyId))].join(', ') || 'none'}) (rule 1)`);
  }
  if (entries.length > 1) f.warn(`results.json holds ${entries.length} entries for story ${storyId} (${entries.map((e) => e.storyName).join(' / ')}) — their rows are judged together`);

  // One view per UI across the story's entries (a story can have positive + negative entries).
  const byUi: Partial<Record<UiKind, UiResults>> = {};
  for (const ui of UIS) {
    const parts = entries.map((e) => e.byUi[ui]).filter((u): u is UiResults => !!u);
    if (!parts.length) continue;
    const outcome = parts.some((p) => p.outcome === 'FAIL') ? 'FAIL' : parts.some((p) => p.outcome === 'BLOCKED') ? 'BLOCKED' : 'PASS';
    const status = parts.find((p) => p.status !== 'passed')?.status ?? 'passed';
    byUi[ui] = {
      payload: { ...parts[0].payload, results: parts.flatMap((p) => p.payload.results), outcome },
      record: parts[0].record,
      retries: Math.max(...parts.map((p) => p.retries)),
      status,
      outcome,
    };
  }

  const resolved = readJson<ResolveJson>(path.join(runDir, 'resolve.json'));
  const expected = fromResolve(storyId, resolved, f) ?? configFor(storyId) ?? fromEntry(entries[0]);
  const kind = expected.kind;
  if (kind === 'unsupported') f.block('NOT_VERIFIED', `story kind is unsupported (source: ${expected.source})`);

  const environment = evaluateEnvironment(data?.environment, f);
  const hiddenInBoth = hiddenOnly(kind, byUi.classic) && hiddenOnly(kind, byUi['new-ui']);
  if (hiddenInBoth && policy.acceptedHiddenActions.includes(storyId)) {
    f.warn(`the ${kind} is hidden in both UIs for the test record; accepted in verify-policy.json (acceptedHiddenActions) as not exercisable on the local CRM`);
  } else if (hiddenInBoth) {
    f.review({
      aspect: 'Action visibility',
      detail: `the ${kind} is not offered for the test record in either UI`,
      classic: ['hidden'],
      newUi: ['hidden'],
      text:
        `The ${kind} is hidden in BOTH UIs for the test record (its Visible= condition is false there, e.g. an installed-product / permission / record-type / count rule). ` +
        `That is consistent, but the ${kind} itself was not exercised. This is missing LOCAL test data unless the rule needs a product the local CRM does not have. Fixing data needs no one's go: ` +
        `run test-data-forge (test-data-forge/SKILL.md) now for this component's GUID to create what the rule needs (local-only, writes only through the product's own procedures, audited), point the story at that record with a "story:${storyId}" entry in records.json and re-run. ` +
        `Only when the rule needs a product / service the local CRM does not have (a product registration, a module that is not installed) stop, say so, and offer Verify-Readiness.ps1 -Accept.`,
    });
  }
  // Not shown in either UI although the spec has no rule to hide it: parity holds, readiness is unknown. Either the
  // local catalog runs another revision of the spec than the checkout, or the component hides itself at runtime.
  const absentInBoth = !hiddenInBoth && absentOnly(kind, byUi.classic) && absentOnly(kind, byUi['new-ui']);
  if (absentInBoth) {
    f.review({
      aspect: 'Component presence',
      detail: `the ${kind} is rendered in neither UI, although the spec declares no Visible= rule for it`,
      classic: ['absent'],
      newUi: ['absent'],
      text:
        `The ${kind} is absent in BOTH UIs for the test record, and the spec checkout declares no Visible= rule that could hide it. Both UIs agree, so this is not a SKY UX difference, but the ${kind} was not exercised. ` +
        `Two causes are possible: the local CRM runs another revision of the page spec than CRM_SPEC_ROOT (compare the tab run's "Sections on the tab (rendered)" with the spec), or the component hides itself at runtime (a view form's UI model). ` +
        `Check the deployed catalog; when it differs, deploy the current one (or point CRM_SPEC_ROOT at the deployed revision) and re-run. -Accept does not apply here.`,
    });
  }
  const notShownInBoth = hiddenInBoth || absentInBoth;
  const emptyInBoth = !notShownInBoth && emptyListOnly(kind, byUi.classic) && emptyListOnly(kind, byUi['new-ui']);
  if (emptyInBoth) {
    f.review({
      aspect: 'Test data',
      detail: `the test record lacks the data this ${kind} needs (empty list, or a precondition the product reports) in both UIs — the ${kind} could not be exercised`,
      classic: ['no data for this record'],
      newUi: ['no data for this record'],
      text:
        `The test record lacks the data this ${kind} needs in BOTH UIs (an empty list, or the product answered with a message that a precondition is not met), so the ${kind} was not exercised. This is missing LOCAL test data, and fixing it needs no one's go: ` +
        `run test-data-forge (test-data-forge/SKILL.md) now for the component's GUID (resolve.json) — it finds a local record that has rows or creates them through the product's own procedures (local-only, writes only through the product's own procedures, audited) — ` +
        `then add a "story:${storyId}" entry to records.json for that record and re-run. -Accept does not apply here.`,
    });
  }
  // The spec checkout declares sub-tabs that neither UI renders: the local CRM runs another revision of the page
  // spec than CRM_SPEC_ROOT. That voids the run (ENV, fix the environment) rather than judging the component.
  const driftInBoth = specDrift(byUi.classic) && specDrift(byUi['new-ui']);
  if (driftInBoth) {
    f.review({
      aspect: 'Component presence',
      detail: 'the sub-tab(s) the spec declares are rendered in neither UI',
      classic: ['absent'],
      newUi: ['absent'],
      text:
        'Neither UI renders the sub-tab(s) the spec checkout declares here. Both UIs agree, so this is not a SKY UX difference, but nothing was exercised. ' +
        'Two causes are possible: the sub-tabs are hidden for this database (their sections carry product rules such as Not ENTERPRISE_FLAG or the RE7 flags — if those are in the evidence poster\'s legacy conditions the resolver defers such stories on its own), ' +
        'or the local CRM runs another revision of the page spec than CRM_SPEC_ROOT. Compare the tab run\'s "Sub-tabs (rendered)" and "Sections on the tab (rendered)" with the spec; deploy the current catalog only when they really differ. -Accept does not apply here.',
    });
  }
  const perUi = {
    classic: evaluateUi('classic', byUi.classic, f, notShownInBoth, emptyInBoth, driftInBoth),
    'new-ui': evaluateUi('new-ui', byUi['new-ui'], f, notShownInBoth, emptyInBoth, driftInBoth),
  };
  const ids = evaluateIds(kind, expected.ids, byUi, f);
  const compareRows = entries.flatMap((e) =>
    compareUis(e.byUi.classic?.payload, e.byUi['new-ui']?.payload).map((r) => (entries.length > 1 ? { ...r, aspect: `[${e.storyName}] ${r.aspect}` } : r)),
  );
  const diffs = evaluateCompare(kind, compareRows, byUi, policy, f);
  const screenshots: Record<UiKind, string | null> = { classic: null, 'new-ui': null };
  for (const ui of UIS) {
    screenshots[ui] = findScreenshot(screensDir, storyId, ui, byUi[ui]?.payload.results ?? [], kind);
    if (!screenshots[ui] && (notShownInBoth || emptyInBoth || driftInBoth)) f.warn(`${ui}: no ${screenshotName(kind)} screenshot — the ${kind} was not reached for the test record`);
    else if (!screenshots[ui]) f.block('NOT_VERIFIED', `${ui}: ${screenshotName(kind)} screenshot missing: ${path.join(screensDir, `${storyId}-${ui}-${screenshotName(kind)}.png`)} (rule 8)`);
  }

  const verdict: VerdictJson = {
    storyId,
    kind,
    verdict: f.verdict,
    resultsFile,
    resultsSha256: sha,
    perUi,
    blockers: f.blockers.map((b) => b.text),
    warnings: f.warnings,
    reviews: f.reviews,
    ids,
    diffs,
    screenshots,
    environment,
  };
  const envText = data?.environment
    ? `classic ${environment.classicBaseUrl ?? '?'} (${String(data.environment.classicDatabase ?? '?')}) · local: ${environment.local ? 'yes' : 'NO'} · SKY dev mode: ${environment.skyDevMode ? 'yes' : 'NO'}`
    : 'environment: not recorded';
  const md = renderMd(verdict, envText);

  fs.mkdirSync(runDir, { recursive: true });
  // One verdict file: the human-readable text rides inside verdict.json (verdict.md is no longer written).
  fs.writeFileSync(path.join(runDir, 'verdict.json'), JSON.stringify({ ...verdict, markdown: md }, null, 2));
  console.log(md);
  console.log(`\n[verify] ${verdict.verdict} (kind ${kind}, expected ids from ${expected.source}) → ${path.join(runDir, 'verdict.json')}`);
  return verdict.verdict === 'VERIFIED' ? 0 : verdict.verdict === 'ENV_MISMATCH' ? 2 : verdict.verdict === 'REVIEW' ? 5 : 1;
}

process.exitCode = main();
