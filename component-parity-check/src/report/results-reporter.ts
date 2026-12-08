import fs from 'node:fs';
import path from 'node:path';

import type { FullConfig, FullResult, Reporter, TestCase, TestResult } from '@playwright/test/reporter';

import { CHECKLIST_ATTACHMENT_PATTERN, statusIcon, type CheckResult, type ChecklistPayload, type CheckStatus } from '../checklist';
import type { UiKind } from '../config/types';
import { env, isLocalClassic } from '../env';

import { compareUis, type CompareRow } from './compare';

export interface StoryResults {
  storyId: number;
  storyName: string;
  feature: string;
  featureTitle: string;
  componentType: string;
  componentId: string;
  condition?: string;
  byUi: Partial<
    Record<UiKind, { payload: ChecklistPayload; record: string; retries: number; status: string; outcome: 'PASS' | 'FAIL' | 'BLOCKED' }>
  >;
}

const UI_ORDER: UiKind[] = ['classic', 'new-ui'];
const UI_LABEL: Record<UiKind, string> = { classic: 'Classic UI', 'new-ui': 'New UI' };

/**
 * Aggregates the per-test `checklist.json` attachments into:
 *   results/results.json   — machine-readable, one entry per story with per-UI checks
 *   results/summary.md     — one table per story (Check | Classic UI | New UI) for chat / wiki
 *   (the ADO comment itself is rendered by readiness-verdict/src/post.ts with the allowlist agent's template)
 */
export default class ResultsReporter implements Reporter {
  readonly #outputDir: string;
  readonly #latest = new Map<string, { test: TestCase; result: TestResult }>();
  #startedAt = new Date();

  constructor(options: { outputDir?: string } = {}) {
    this.#outputDir = options.outputDir ?? 'results';
  }

  onBegin(_config: FullConfig): void {
    this.#startedAt = new Date();
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    // Keep the final attempt only (retries replace earlier results).
    this.#latest.set(test.id, { test, result });
  }

  async onEnd(_result: FullResult): Promise<void> {
    const stories = new Map<string, StoryResults>();

    for (const { test, result } of this.#latest.values()) {
      const attachments = result.attachments.filter((a) => CHECKLIST_ATTACHMENT_PATTERN.test(a.name) && (a.body || a.path));
      for (const att of attachments) {
        const raw = att.body ? att.body.toString('utf8') : fs.readFileSync(att.path!, 'utf8');
        const payload = JSON.parse(raw) as ChecklistPayload;
        const key = `${payload.meta.feature}:${payload.meta.storyId}:${payload.meta.storyName}`;
        const entry =
          stories.get(key) ??
          ({
            storyId: payload.meta.storyId,
            storyName: payload.meta.storyName,
            feature: payload.meta.feature,
            featureTitle: payload.meta.featureTitle,
            componentType: payload.meta.componentType,
            componentId: payload.meta.componentId,
            condition: payload.meta.condition,
            byUi: {},
          } satisfies StoryResults);
        entry.byUi[payload.meta.ui] = {
          payload,
          record: payload.meta.record,
          retries: result.retry,
          // A flow can crash outside a check or time out — never let the artefact disagree with the run.
          // (A test carrying several checklists fails as a whole when any of them failed, so a PASS
          // payload on a failed test is still trusted when its own outcome is PASS and another
          // checklist in the same test caused the failure — hence the payload outcome is authoritative
          // for multi-checklist tests, and result.status only overrides single-checklist tests.)
          status: result.status,
          outcome:
            payload.outcome === 'BLOCKED'
              ? 'BLOCKED'
              : payload.outcome === 'PASS' && (attachments.length > 1 || result.status === 'passed' || result.status === 'skipped')
                ? 'PASS'
                : 'FAIL',
        };
        stories.set(key, entry);
      }
      void test;
    }

    if (stories.size === 0) return;

    const list = [...stories.values()].sort((a, b) => a.feature.localeCompare(b.feature) || a.storyId - b.storyId);

    // Where the run executed, recorded once so a verifier never has to infer it from URLs in check names.
    const envRowOf = (ui: UiKind): Record<string, unknown> | undefined =>
      list.map((s) => s.byUi[ui]?.payload.results.find((r) => r.name === 'Environment')?.data as Record<string, unknown> | undefined).find(Boolean);
    const anyEnv = envRowOf('classic') ?? envRowOf('new-ui');
    const environment = {
      classicBaseUrl: env.classicBaseUrl,
      classicDatabase: env.classicDatabaseName,
      localClassic: isLocalClassic(),
      newUiBaseUrl: env.newUiBaseUrl,
      envId: env.envId,
      svcId: env.svcId,
      skyDevMode: (envRowOf('new-ui')?.['skyDevMode'] as boolean | undefined) ?? null,
      runToken: (anyEnv?.['runToken'] as string | undefined) ?? null,
    };
    // The folder used to appear as a side effect of the (removed) ado\ output or of a screenshot; a run that never
    // reaches a screenshot (section hidden for the record) must still get its results.json.
    fs.mkdirSync(this.#outputDir, { recursive: true });
    fs.writeFileSync(
      path.join(this.#outputDir, 'results.json'),
      JSON.stringify({ generatedAt: new Date().toISOString(), startedAt: this.#startedAt.toISOString(), environment, stories: list }, null, 2),
    );
    // summary.md is no longer stored (consolidation, 2026-11-18): it is fully derivable — the runner
    // renders it to the console with src/report/rerender.ts.
    // The ADO comment is rendered in ONE place for every runner: readiness-verdict/src/post.ts, with the
    // readiness-evidence-poster template (src/templates.ts). Nothing per-story is written here.
    console.log(`\n[results] ${list.length} stor${list.length === 1 ? 'y' : 'ies'} → ${path.resolve(this.#outputDir)}\\results.json`);
  }
}

// ── rendering ───────────────────────────────────────────────────────────────

function outcomeOf(s: StoryResults): 'PASS' | 'FAIL' | 'PARTIAL' | 'BLOCKED' {
  const outcomes = UI_ORDER.map((ui) => s.byUi[ui]?.outcome).filter(Boolean);
  if (outcomes.length === 0) return 'PARTIAL';
  if (outcomes.every((o) => o === 'PASS')) return 'PASS';
  if (outcomes.every((o) => o === 'FAIL')) return 'FAIL';
  if (outcomes.every((o) => o === 'BLOCKED')) return 'BLOCKED';
  return 'PARTIAL';
}

/** Merge the check rows of both UIs by name, preserving first-seen order. */
function mergedRows(s: StoryResults): { name: string; cells: Partial<Record<UiKind, CheckResult>> }[] {
  const order: string[] = [];
  const map = new Map<string, Partial<Record<UiKind, CheckResult>>>();
  for (const ui of UI_ORDER) {
    for (const r of s.byUi[ui]?.payload.results ?? []) {
      if (!map.has(r.name)) {
        map.set(r.name, {});
        order.push(r.name);
      }
      map.get(r.name)![ui] = r;
    }
  }
  return order.map((name) => ({ name, cells: map.get(name)! }));
}

function cell(r?: CheckResult): string {
  if (!r) return '—';
  const d = r.detail ? ` <sub>${escapeMd(r.detail)}</sub>` : '';
  return `${statusIcon(r.status)} ${r.status}${d}`;
}

export function renderSummary(list: StoryResults[], startedAt: Date): string {
  const out: string[] = [];
  out.push(`# Checklist results — ${startedAt.toISOString().slice(0, 16).replace('T', ' ')}`);
  out.push('');
  out.push('| Story | Component | Classic UI | New UI | Outcome |');
  out.push('|---|---|---|---|---|');
  for (const s of list) {
    const c = s.byUi.classic?.outcome ?? '—';
    const n = s.byUi['new-ui']?.outcome ?? '—';
    out.push(`| ${s.storyId} | ${s.componentType} — ${escapeMd(s.storyName)} | ${badge(c)} | ${badge(n)} | ${badge(outcomeOf(s))} |`);
  }
  out.push('');
  for (const s of list) {
    out.push(`## [${s.storyId}] ${s.componentType} — ${s.storyName} — ${badge(outcomeOf(s))}`);
    out.push('');
    out.push(`- Feature: ${s.featureTitle}`);
    out.push(`- Component ID: \`${s.componentId}\``);
    if (s.condition) out.push(`- Condition: ${s.condition}`);
    for (const ui of UI_ORDER) {
      const r = s.byUi[ui];
      if (!r) continue;
      const attempt =
        r.retries === 0 ? '' : r.status === 'passed' ? ` (passed on retry ${r.retries})` : ` (failed, ${r.retries} retr${r.retries === 1 ? 'y' : 'ies'})`;
      out.push(`- ${UI_LABEL[ui]} record: ${r.record}${attempt}`);
    }
    out.push('');
    out.push('| # | Check | Classic UI | New UI |');
    out.push('|---|---|---|---|');
    mergedRows(s).forEach((row, i) => {
      out.push(`| ${i + 1} | ${escapeMd(row.name)} | ${cell(row.cells.classic)} | ${cell(row.cells['new-ui'])} |`);
    });
    out.push('');
    const cmp = compareUis(s.byUi.classic?.payload, s.byUi['new-ui']?.payload);
    if (cmp.length) {
      out.push(`### Cross-UI comparison — ${cmp.filter((r) => r.status === 'MATCH').length} match · ${cmp.filter((r) => r.status === 'DIFF').length} differ · ${cmp.filter((r) => r.status === 'INFO').length} info`);
      out.push('');
      out.push('| Aspect | Result | Detail |');
      out.push('|---|---|---|');
      for (const r of cmp) out.push(`| ${escapeMd(r.aspect)} | ${cmpBadge(r.status)} | ${escapeMd(r.detail)} |`);
      out.push('');
    }
  }
  return out.join('\n');
}

function cmpBadge(s: CompareRow['status']): string {
  return s === 'MATCH' ? '🟢 MATCH' : s === 'DIFF' ? '🟠 DIFF' : 'ℹ️ INFO';
}

function badge(o: string): string {
  const s = o as CheckStatus | 'PARTIAL' | '—';
  if (s === 'PASS') return '✅ PASS';
  if (s === 'FAIL') return '❌ FAIL';
  if (s === 'BLOCKED') return '⛔ BLOCKED';
  if (s === 'PARTIAL') return '⚠️ PARTIAL';
  return String(o);
}

function escapeMd(s: string): string {
  return s.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

