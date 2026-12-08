import type { TestInfo } from '@playwright/test';

import type { UiKind } from './config/types';

export type CheckStatus = 'PASS' | 'FAIL' | 'WARN' | 'N/A' | 'BLOCKED' | 'INFO';

export interface CheckResult {
  name: string;
  status: CheckStatus;
  detail?: string;
  /** Structured payload for cross-UI comparison in the reporter (not rendered in the per-UI table). */
  data?: unknown;
}

export interface ChecklistMeta {
  feature: string;
  featureTitle: string;
  storyId: number;
  storyName: string;
  componentType: 'Tab' | 'Section' | 'Action';
  componentId: string;
  ui: UiKind;
  record: string;
  condition?: string;
}

export interface ChecklistPayload {
  meta: ChecklistMeta;
  results: CheckResult[];
  /** BLOCKED = no hard failure, but a precondition stopped the component from being fully exercised. */
  outcome: 'PASS' | 'FAIL' | 'BLOCKED';
  durationMs: number;
}

export const CHECKLIST_ATTACHMENT = 'checklist.json';
/** Reporter picks up every attachment matching this (one test may carry several checklists). */
export const CHECKLIST_ATTACHMENT_PATTERN = /^checklist.*\.json$/;

/**
 * Records fine-grained checklist parameters for one component in one UI.
 *
 * Every `check()` is a soft assertion: a failure is recorded and the flow continues so that later
 * parameters still produce evidence. `finish()` attaches the results (read by the results reporter)
 * and fails the test if any hard check failed.
 */
export class Checklist {
  readonly results: CheckResult[] = [];
  readonly #started = Date.now();

  constructor(
    private readonly testInfo: TestInfo,
    readonly meta: ChecklistMeta,
  ) {}

  /**
   * Run a check. The callback may return a detail string (e.g. observed value). Throwing marks FAIL
   * (or WARN when `soft`). Returns true on PASS so callers can bail out of dependent steps.
   */
  async check(
    name: string,
    fn: () => Promise<string | void>,
    { soft = false }: { soft?: boolean } = {},
  ): Promise<boolean> {
    try {
      const detail = await fn();
      this.results.push({ name, status: 'PASS', detail: detail ?? undefined });
      return true;
    } catch (err) {
      const message = trimError(err);
      this.results.push({ name, status: soft ? 'WARN' : 'FAIL', detail: message });
      return false;
    }
  }

  /** Record a parameter that does not apply in this UI / for this component kind. */
  na(name: string, reason: string): void {
    this.results.push({ name, status: 'N/A', detail: reason });
  }

  /** Record a parameter that could not be evaluated because an earlier step failed. */
  blocked(name: string, reason = 'blocked by earlier failure'): void {
    this.results.push({ name, status: 'BLOCKED', detail: reason });
  }

  /** Record an observation that is neither pass nor fail; `data` is kept for cross-UI comparison. */
  info(name: string, detail: string, data?: unknown): void {
    this.results.push({ name, status: 'INFO', detail, data });
  }

  /** Record a pre-computed status (e.g. WARN for an a11y concern). */
  record(name: string, status: CheckStatus, detail?: string, data?: unknown): void {
    this.results.push({ name, status, detail, data });
  }

  /** Record an unexpected error thrown outside any `check()` so the report can never show PASS for a crashed flow. */
  fail(name: string, err: unknown): void {
    this.results.push({ name, status: 'FAIL', detail: trimError(err) });
  }

  get hasFailures(): boolean {
    return this.results.some((r) => r.status === 'FAIL');
  }

  /**
   * Attach results for the reporter. Throws (failing the test) when any hard check failed unless
   * `throwOnFail` is false — specs that carry several checklists collect the flags and throw once.
   */
  async finish({ throwOnFail = true, suffix = '' }: { throwOnFail?: boolean; suffix?: string } = {}): Promise<boolean> {
    // A checklist that never recorded anything was blocked by an earlier phase — never report it as PASS.
    if (this.results.length === 0) this.results.push({ name: 'Not reached', status: 'BLOCKED', detail: 'an earlier phase failed before this component was exercised' });
    // Any BLOCKED step means the component was not fully exercised; so does a checklist with no PASS at all.
    const notExercised = this.results.some((r) => r.status === 'BLOCKED') || !this.results.some((r) => r.status === 'PASS');
    const payload: ChecklistPayload = {
      meta: this.meta,
      results: this.results,
      outcome: this.hasFailures ? 'FAIL' : notExercised ? 'BLOCKED' : 'PASS',
      durationMs: Date.now() - this.#started,
    };
    const name = suffix ? `checklist-${suffix}.json` : CHECKLIST_ATTACHMENT;
    await this.testInfo.attach(name, {
      body: JSON.stringify(payload, null, 2),
      contentType: 'application/json',
    });
    // Human-readable copy in the HTML report.
    await this.testInfo.attach(suffix ? `checklist-${suffix}.md` : 'checklist.md', {
      body: renderMarkdown(payload),
      contentType: 'text/markdown',
    });
    if (throwOnFail) {
      if (this.hasFailures) throw new Error(this.failureSummary());
      if (notExercised) {
        // Not a defect and not flaky — a precondition (empty list, missing row type) stopped the
        // component from being exercised. Skip-with-reason: visible in every report, never retried.
        const blocked = this.results.filter((r) => r.status === 'BLOCKED');
        const reason =
          `[${this.meta.storyId}] ${this.meta.storyName} (${this.meta.ui}) was NOT fully exercised (BLOCKED):\n` +
          blocked.map((b) => `  ⛔ ${b.name}${b.detail ? ` — ${b.detail}` : ''}`).join('\n');
        this.testInfo.annotations.push({ type: 'blocked', description: reason });
        this.testInfo.skip(true, reason);
      }
    }
    return !this.hasFailures && !notExercised;
  }

  failureSummary(): string {
    const failed = this.results.filter((r) => r.status === 'FAIL');
    return (
      `${failed.length} checklist parameter(s) failed for [${this.meta.storyId}] ${this.meta.storyName} (${this.meta.ui}):\n` +
      failed.map((f) => `  ✗ ${f.name}${f.detail ? ` — ${f.detail}` : ''}`).join('\n')
    );
  }
}

export function statusIcon(s: CheckStatus): string {
  switch (s) {
    case 'PASS':
      return '✅';
    case 'FAIL':
      return '❌';
    case 'WARN':
      return '⚠️';
    case 'N/A':
      return '🚫';
    case 'BLOCKED':
      return '⛔';
    case 'INFO':
      return 'ℹ️';
  }
}

export function renderMarkdown(p: ChecklistPayload): string {
  const lines = [
    `# [${p.meta.storyId}] ${p.meta.storyName} — ${p.meta.ui} — ${p.outcome}`,
    '',
    `- Feature: ${p.meta.featureTitle}`,
    `- Component: ${p.meta.componentType} \`${p.meta.componentId}\``,
    `- Record: ${p.meta.record}`,
    p.meta.condition ? `- Condition: ${p.meta.condition}` : '',
    '',
    '| # | Check | Status | Detail |',
    '|---|---|---|---|',
    ...p.results.map((r, i) => `| ${i + 1} | ${r.name} | ${statusIcon(r.status)} ${r.status} | ${escapeCell(r.detail)} |`),
  ];
  return lines.filter((l) => l !== undefined).join('\n');
}

function escapeCell(s?: string): string {
  return (s ?? '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

function trimError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  // Playwright expect errors carry long call logs; keep the first meaningful lines.
  const firstLines = msg
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !/^Call log:|^- waiting for|^- locator resolved|^\d+ ×/.test(l))
    .slice(0, 4)
    .join(' ');
  return firstLines.slice(0, 400);
}
