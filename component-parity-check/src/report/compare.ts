import type { CheckResult, ChecklistPayload } from '../checklist';
import type { CallSummary } from '../evidence/network';
import { diffJson, normalizeServiceJson } from '../evidence/normalize';
import { ACTION_EVIDENCE as ACTION_EV, SECTION_EVIDENCE as EV, TAB_EVIDENCE as TAB_EV } from '../evidence/section-data';

export interface CompareRow {
  aspect: string;
  status: 'MATCH' | 'DIFF' | 'INFO';
  detail: string;
}

interface FieldsData {
  controls: { label: string; type: string; required: boolean }[];
  tabs: string[];
}
interface ValidationData {
  phase: string;
  messages: string[];
  fields: string[];
}
interface CallsData {
  phase: string;
  calls: CallSummary[];
}
interface JsonData {
  phase?: string;
  json: unknown;
}

/**
 * Cross-UI comparison of the structured `data` recorded by the deep lifecycle spec. Every aspect
 * is reported as MATCH / DIFF / INFO so the human reviewer sees exactly where the new UI deviates
 * from classic (field set/order, required markers, validation messages, service calls + ids,
 * response and save payloads).
 */
export function compareUis(classic: ChecklistPayload | undefined, newUi: ChecklistPayload | undefined): CompareRow[] {
  if (!classic || !newUi) return [];
  const rows: CompareRow[] = [];
  const c = index(classic.results);
  const n = index(newUi.results);

  // ── fields ──────────────────────────────────────────────────────────────
  const cf = c.get('Form fields (ordered)')?.data as FieldsData | undefined;
  const nf = n.get('Form fields (ordered)')?.data as FieldsData | undefined;
  if (cf && nf) {
    const cl = cf.controls.map((x) => x.label).filter(Boolean);
    const nl = nf.controls.map((x) => x.label).filter(Boolean);
    rows.push({
      aspect: 'Field count',
      status: cf.controls.length === nf.controls.length ? 'MATCH' : 'DIFF',
      detail: `classic ${cf.controls.length} · new UI ${nf.controls.length}`,
    });
    const onlyC = cl.filter((l) => !nl.some((m) => eq(l, m)));
    const onlyN = nl.filter((l) => !cl.some((m) => eq(l, m)));
    rows.push({
      aspect: 'Field set',
      status: onlyC.length || onlyN.length ? 'DIFF' : 'MATCH',
      detail: onlyC.length || onlyN.length ? `classic-only: ${onlyC.join(', ') || '—'} · new-UI-only: ${onlyN.join(', ') || '—'}` : `${cl.length} labels identical`,
    });
    const commonC = cl.filter((l) => nl.some((m) => eq(l, m)));
    const commonN = nl.filter((l) => cl.some((m) => eq(l, m)));
    const sameOrder = commonC.every((l, i) => eq(l, commonN[i] ?? ''));
    rows.push({
      aspect: 'Field order (common fields)',
      status: sameOrder ? 'MATCH' : 'DIFF',
      detail: sameOrder ? `${commonC.length} common fields in the same order` : `classic: ${commonC.join(' → ')} · new UI: ${commonN.join(' → ')}`,
    });
    const reqC = cf.controls.filter((x) => x.required).map((x) => x.label);
    const reqN = nf.controls.filter((x) => x.required).map((x) => x.label);
    rows.push({
      aspect: 'Required markers',
      status: sameSet(reqC, reqN) ? 'MATCH' : 'DIFF',
      detail: `classic: ${reqC.join(', ') || 'none'} · new UI: ${reqN.join(', ') || 'none'}`,
    });
    const typeDiffs = commonC
      .map((l) => [l, cf.controls.find((x) => eq(x.label, l))!.type, nf.controls.find((x) => eq(x.label, l))!.type] as const)
      .filter(([, a, b]) => a !== b && !(a === 'text' && b === 'textarea') && !(a === 'textarea' && b === 'text'));
    rows.push({
      aspect: 'Control types (common fields)',
      status: typeDiffs.length ? 'DIFF' : 'MATCH',
      detail: typeDiffs.length ? typeDiffs.map(([l, a, b]) => `${l}: ${a} → ${b}`).join(', ') : 'equivalent control types',
    });
    if (cf.tabs.length || nf.tabs.length) {
      rows.push({
        aspect: 'Form tabs',
        status: sameSet(cf.tabs, nf.tabs) ? 'MATCH' : 'DIFF',
        detail: `classic: ${cf.tabs.join(' | ') || 'none'} · new UI: ${nf.tabs.join(' | ') || 'none'}`,
      });
    }
  }

  // ── validation ──────────────────────────────────────────────────────────
  for (const name of ['Empty save: validation messages', 'Invalid-value save: validation messages']) {
    const cv = c.get(name)?.data as ValidationData | undefined;
    const nv = n.get(name)?.data as ValidationData | undefined;
    if (!cv || !nv) continue;
    const fieldsC = cv.fields.length ? cv.fields : fieldsFromMessages(cv.messages);
    const fieldsN = nv.fields.length ? nv.fields : fieldsFromMessages(nv.messages);
    rows.push({
      aspect: `${cv.phase}: flagged fields`,
      status: sameSet(fieldsC, fieldsN) ? 'MATCH' : 'DIFF',
      detail: `classic: ${fieldsC.join(', ') || 'none'} · new UI: ${fieldsN.join(', ') || 'none'}`,
    });
    rows.push({
      aspect: `${cv.phase}: message wording`,
      status: sameSet(cv.messages, nv.messages) ? 'MATCH' : 'INFO',
      detail: `classic: "${cv.messages.join(' ‖ ')}" · new UI: "${nv.messages.join(' ‖ ')}"`,
    });
    const rc = c.get(`${cv.phase}: validation round-trip`)?.detail ?? '';
    const rn = n.get(`${cv.phase}: validation round-trip`)?.detail ?? '';
    if (rc || rn) {
      rows.push({
        aspect: `${cv.phase}: where validation runs`,
        status: rc.split(' — ')[0] === rn.split(' — ')[0] ? 'MATCH' : 'DIFF',
        detail: `classic: ${rc} · new UI: ${rn}`,
      });
    }
  }

  // ── service calls per phase ─────────────────────────────────────────────
  const phases = new Set<string>();
  for (const r of [...classic.results, ...newUi.results]) {
    const d = r.data as CallsData | undefined;
    if (d && Array.isArray(d.calls) && d.phase) phases.add(d.phase);
  }
  for (const phase of phases) {
    const cc = (findCalls(classic.results, phase) ?? []).filter((x) => x.service !== 'remote-module' && x.service !== 'htmlform');
    const nc = (findCalls(newUi.results, phase) ?? []).filter((x) => x.service !== 'remote-module' && x.service !== 'htmlform');
    const key = (s: CallSummary): string => `${s.service}:${s.action}`;
    const cKeys = uniq(cc.map(key));
    const nKeys = uniq(nc.map(key));
    const onlyC = cKeys.filter((k) => !nKeys.includes(k));
    const onlyN = nKeys.filter((k) => !cKeys.includes(k));
    rows.push({
      aspect: `${phase}: service calls`,
      status: onlyC.length || onlyN.length ? 'DIFF' : 'MATCH',
      detail:
        onlyC.length || onlyN.length
          ? `classic-only: ${onlyC.join(', ') || '—'} · new-UI-only (extra): ${onlyN.join(', ') || '—'} · common: ${cKeys.filter((k) => nKeys.includes(k)).join(', ')}`
          : `same ${cKeys.length} call type(s): ${cKeys.join(', ')}`,
    });
    const extraC = cc.length - cKeys.length;
    const extraN = nc.length - nKeys.length;
    const modulesN = (findCalls(newUi.results, phase) ?? []).filter((x) => x.service === 'remote-module').length;
    if (extraC || extraN || modulesN > 1) {
      rows.push({
        aspect: `${phase}: repeated calls`,
        status: 'INFO',
        detail: `classic repeats: ${extraC} · new UI repeats: ${extraN}${modulesN > 1 ? ` · new UI remote-module fetches: ${modulesN}` : ''}`,
      });
    }
    // Identity params on the common calls — pair instances by what they operate on (form / action /
    // record-operation id, or page/tab) so an extra classic view-form session is never compared against the new UI's
    // edit-form session. Per-field calls (updateField / getFieldDataSource) are compared as field SETS.
    const identity = (s: CallSummary): string => s.ids['dataforminstanceid'] ?? s.ids['actionid'] ?? s.ids['recordoperationid'] ?? s.ids['datalistid'] ??
      (s.ids['pageid'] ? `${s.ids['pageid']}:${s.ids['tabid'] ?? ''}` : '');
    for (const k of cKeys.filter((x) => nKeys.includes(x))) {
      const cs = cc.filter((x) => key(x) === k);
      const ns = nc.filter((x) => key(x) === k);
      if (cs[0]?.ids['fieldid'] || ns[0]?.ids['fieldid']) {
        const fc = uniq(cs.map((x) => x.ids['fieldid'] ?? '?')).sort();
        const fn = uniq(ns.map((x) => x.ids['fieldid'] ?? '?')).sort();
        rows.push({
          aspect: `${phase}: ${cs[0]?.action ?? ns[0]?.action} fields`,
          status: sameSet(fc, fn) ? 'MATCH' : 'DIFF',
          detail: sameSet(fc, fn) ? `same fields: ${fc.join(', ')}` : `classic: ${fc.join(', ') || '—'} · new UI: ${fn.join(', ') || '—'}`,
        });
        continue;
      }
      const pairs: [CallSummary, CallSummary | undefined][] = cs.map((a) => [a, ns.find((b) => identity(b) === identity(a)) ?? (cs.length === 1 && ns.length === 1 ? ns[0] : undefined)]);
      const unmatchedN = ns.filter((b) => !pairs.some(([, m]) => m === b));
      for (const [a, b] of pairs) {
        const label = `${phase}: ${a.action}${identity(a) ? ` (${identity(a).slice(0, 8)}…)` : ''} ids`;
        if (!b) {
          rows.push({ aspect: label, status: 'INFO', detail: `classic-only instance: ${Object.entries(a.ids).map(([i, v]) => `${i}=${v.slice(0, 8)}…`).join(' ')}` });
          continue;
        }
        const idKeys = uniq([...Object.keys(a.ids), ...Object.keys(b.ids)]);
        // Each UI creates/edits/deletes its OWN row, so the row's `recordid` differs by nature — the ids
        // that must agree are the context / page / spec ids.
        const compared = idKeys.filter((id) => id !== 'recordid');
        const mismatched = compared.filter((id) => (a.ids[id] ?? '') !== (b.ids[id] ?? ''));
        rows.push({
          aspect: label,
          status: mismatched.length ? 'DIFF' : 'MATCH',
          detail: mismatched.length
            ? mismatched.map((id) => `${id}: classic=${a.ids[id] ?? '—'} · new UI=${b.ids[id] ?? '—'}`).join('; ')
            : `${compared.join(', ') || 'no ids'} identical` +
              (idKeys.includes('recordid') ? ' (recordid is each UI’s own row)' : '') +
              (a.status !== b.status ? ` (status ${a.status} vs ${b.status})` : ''),
        });
      }
      for (const b of unmatchedN) {
        rows.push({ aspect: `${phase}: ${b.action}${identity(b) ? ` (${identity(b).slice(0, 8)}…)` : ''} ids`, status: 'INFO', detail: `new-UI-only instance: ${Object.entries(b.ids).map(([i, v]) => `${i}=${v.slice(0, 8)}…`).join(' ')}` });
      }
    }
  }

  // ── payload diffs ───────────────────────────────────────────────────────
  for (const r of classic.results) {
    const d = r.data as JsonData | undefined;
    if (!d || !('json' in d) || !/response|request/i.test(r.name)) continue;
    const other = n.get(r.name)?.data as JsonData | undefined;
    if (!other) continue;
    if (d.json === undefined || other.json === undefined) {
      rows.push({ aspect: r.name, status: 'INFO', detail: `not comparable (classic: ${d.json === undefined ? 'no JSON' : 'ok'} · new UI: ${other.json === undefined ? 'no JSON' : 'ok'})` });
      continue;
    }
    const { total: _total, diffs: rawDiffs } = diffJson(normalizeServiceJson(d.json), normalizeServiceJson(other.json), 40);
    void _total;
    // `null`, `{}` and `[]` are all "no payload" — e.g. a record-operation perform with no parameters.
    const isEmpty = (v: unknown): boolean => v === null || (typeof v === 'object' && v !== null && Object.keys(v as object).length === 0);
    if (isEmpty(d.json) && isEmpty(other.json)) {
      rows.push({ aspect: r.name, status: 'MATCH', detail: 'both empty' });
      continue;
    }
    // Per-UI row ids (each UI works on its own created row) are by-nature differences; the save
    // response's top-level `id` is that new row too.
    const isRowId = (p: string): boolean => /(^|\.)recordId$/i.test(p) || (/save: response body/i.test(r.name) && p === 'id');
    const material = rawDiffs.filter((x) => !isRowId(x.path));
    const materialTotal = material.length;
    rows.push({
      aspect: r.name,
      status: materialTotal === 0 ? 'MATCH' : 'DIFF',
      detail:
        materialTotal === 0
          ? 'identical after normalisation (session ids / timestamps / per-UI row ids ignored)'
          : `${materialTotal} differing path(s): ${material.slice(0, 12).map((x) => `${x.path} [${x.a} → ${x.b}]`).join('; ')}`,
    });
  }

  // ── custom JS → SKY UX implementation ───────────────────────────────────
  // Classic forms may carry hand-written JS (field behaviour, defaults, validation). The SKY UX form
  // has no such file to inspect, so "implemented?" is judged by runtime parity: the new UI loads its
  // form module and every field / validation aspect above matches classic.
  {
    const cj = c.get('Custom JS in form HTML')?.data as { exists?: boolean; files?: string[]; inlineBlocks?: number } | undefined;
    const nj = n.get('Custom JS in form HTML')?.data as { modules?: string[] } | undefined;
    const parityAspects = /^(Field count|Field set|Field order|Required markers|Control types|Form tabs|.*: flagged fields)/;
    const parity = rows.filter((r) => parityAspects.test(r.aspect));
    const diffs = parity.filter((r) => r.status === 'DIFF').map((r) => r.aspect);
    const modules = nj?.modules ?? [];
    if (cj?.exists === true) {
      const what = `${cj.files?.length ? cj.files.join(', ') : ''}${cj.inlineBlocks ? `${cj.files?.length ? ' + ' : ''}${cj.inlineBlocks} inline block(s)` : ''}`;
      rows.push({
        aspect: 'Custom JS → SKY UX implementation',
        status: modules.length && diffs.length === 0 ? 'MATCH' : 'DIFF',
        detail: !modules.length
          ? `classic has custom JS (${what}) but no SKY UX form module was observed`
          : diffs.length
            ? `classic has custom JS (${what}); SKY UX module ${modules.join(', ')} differs in: ${diffs.join(', ')} — verify the custom behaviour was re-implemented`
            : `classic has custom JS (${what}); SKY UX module ${modules.join(', ')} matches on all ${parity.length} field/validation aspects`,
      });
    } else if (cj?.exists === false) {
      rows.push({ aspect: 'Custom JS → SKY UX implementation', status: 'INFO', detail: 'classic form has no custom JS — nothing to re-implement' });
    } else if (cj) {
      rows.push({ aspect: 'Custom JS → SKY UX implementation', status: 'INFO', detail: 'classic form HTML was not captured — custom JS unknown' });
    }
  }

  // ── section / tab parity ────────────────────────────────────────────────
  rows.push(...compareSection(c, n));
  rows.push(...compareTab(c, n));
  rows.push(...compareAction(c, n));

  // ── timing ──────────────────────────────────────────────────────────────
  {
    const ct = c.get('Timing (wall clock per phase)')?.data as { phases: Record<string, number>; totalMs?: number } | undefined;
    const nt = n.get('Timing (wall clock per phase)')?.data as { phases: Record<string, number>; totalMs?: number } | undefined;
    const s = (ms: number): string => `${(ms / 1000).toFixed(1)} s`;
    if (ct && nt) {
      for (const phase of Object.keys(ct.phases).filter((k) => k in nt.phases)) {
        const a = ct.phases[phase];
        const b = nt.phases[phase];
        rows.push({ aspect: `Timing — ${phase}`, status: 'INFO', detail: `classic ${s(a)} · new UI ${s(b)} (${b >= a ? '+' : '−'}${s(Math.abs(b - a))})` });
      }
      if (ct.totalMs !== undefined && nt.totalMs !== undefined) {
        rows.push({ aspect: 'Timing — lifecycle total', status: 'INFO', detail: `classic ${s(ct.totalMs)} · new UI ${s(nt.totalMs)} (${nt.totalMs >= ct.totalMs ? '+' : '−'}${s(Math.abs(nt.totalMs - ct.totalMs))})` });
      }
    }
  }

  // ── keyboard / a11y ─────────────────────────────────────────────────────
  for (const name of ['Add: keyboard focus path', 'Edit: keyboard focus path']) {
    const cp = c.get(name)?.data as { path: string[] } | undefined;
    const np = n.get(name)?.data as { path: string[] } | undefined;
    if (cp && np) {
      rows.push({ aspect: name.replace('keyboard focus path', 'Tab stops'), status: 'INFO', detail: `classic (${cp.path.length}): ${cp.path.join(' → ')} · new UI (${np.path.length}): ${np.path.join(' → ')}` });
    }
  }
  return rows;
}

/**
 * Action parity (tests/action-parity.spec.ts): neighbouring actions, enabled state, what invoking did,
 * the confirmation, the form's default values. Form fields, custom JS and service calls are compared by
 * the generic blocks above (same evidence names).
 */
function compareAction(c: Map<string, CheckResult>, n: Map<string, CheckResult>): CompareRow[] {
  const rows: CompareRow[] = [];
  const pick = <T>(name: string): [T, T] | undefined => {
    const a = c.get(name)?.data as T | undefined;
    const b = n.get(name)?.data as T | undefined;
    return a && b ? [a, b] : undefined;
  };
  const siblings = pick<{ captions: string[] }>(ACTION_EV.siblings);
  if (siblings) {
    const [a, b] = siblings.map((s) => s.captions);
    const onlyC = a.filter((x) => !b.some((y) => eq(x, y)));
    const onlyN = b.filter((x) => !a.some((y) => eq(x, y)));
    rows.push({
      aspect: 'Actions alongside',
      status: onlyC.length || onlyN.length ? 'DIFF' : 'MATCH',
      detail: onlyC.length || onlyN.length ? `classic-only: ${onlyC.join(', ') || '—'} · new-UI-only: ${onlyN.join(', ') || '—'}` : `${a.length} identical`,
    });
    const commonC = a.filter((x) => b.some((y) => eq(x, y)));
    const commonN = b.filter((x) => a.some((y) => eq(x, y)));
    if (commonC.length > 1) {
      const same = commonC.every((x, i) => eq(x, commonN[i] ?? ''));
      rows.push({ aspect: 'Actions alongside — order', status: same ? 'MATCH' : 'DIFF', detail: same ? 'same order' : `classic: ${commonC.join(' → ')} · new UI: ${commonN.join(' → ')}` });
    }
  }
  const enabled = pick<{ enabled: boolean }>(ACTION_EV.enabled);
  if (enabled) {
    rows.push({ aspect: 'Action enabled', status: enabled[0].enabled === enabled[1].enabled ? 'MATCH' : 'DIFF', detail: `classic ${enabled[0].enabled} · new UI ${enabled[1].enabled}` });
  }
  const icon = pick<{ icon: string | null }>(ACTION_EV.icon);
  if (icon) {
    const [ci, ni] = [icon[0].icon, icon[1].icon];
    // SKY UX falls back to a generic diamond / rhombus glyph when the action brings no icon of its own:
    // both meaningful → MATCH; classic meaningful but SKY UX generic / missing → DIFF (a warning through
    // verify-policy.json, never blocking — person's decision 2026-12-14, gap #2 follow-up).
    const genericNewUi = !ni || /diamond|rhombus/i.test(ni);
    rows.push({
      aspect: 'Action icon',
      status: ci && genericNewUi ? 'DIFF' : 'MATCH',
      detail:
        ci && genericNewUi
          ? `classic renders "${ci}" but new UI renders ${ni ? `the generic placeholder "${ni}"` : 'no icon'} — give the action its own SKY UX icon`
          : `classic ${ci ?? 'none'} · new UI ${ni ?? 'none'}`,
    });
  }
  const outcome = pick<{ kind: string; title?: string; pageId?: string }>(ACTION_EV.outcome);
  if (outcome) {
    const [a, b] = outcome;
    rows.push({ aspect: 'What invoking does', status: a.kind === b.kind ? 'MATCH' : 'DIFF', detail: `classic ${a.kind} · new UI ${b.kind}` });
    if (a.title !== undefined || b.title !== undefined) {
      rows.push({ aspect: 'Form title', status: eq(a.title ?? '', b.title ?? '') ? 'MATCH' : 'DIFF', detail: `classic "${a.title ?? ''}" · new UI "${b.title ?? ''}"` });
    }
    if (a.pageId || b.pageId) {
      rows.push({ aspect: 'Target page', status: a.pageId === b.pageId ? 'MATCH' : 'DIFF', detail: `classic ${a.pageId ?? '—'} · new UI ${b.pageId ?? '—'}` });
    }
  }
  const prompt = pick<{ text: string; buttons: string[]; focusedButton: string | null }>(ACTION_EV.prompt);
  if (prompt) {
    const [a, b] = prompt;
    rows.push({ aspect: 'Confirmation text', status: eq(a.text, b.text) ? 'MATCH' : 'DIFF', detail: `classic "${a.text}" · new UI "${b.text}"` });
    rows.push({ aspect: 'Confirmation buttons', status: sameSet(a.buttons, b.buttons) ? 'MATCH' : 'DIFF', detail: `classic ${a.buttons.join(' / ')} · new UI ${b.buttons.join(' / ')}` });
    rows.push({ aspect: 'Confirmation default button', status: eq(a.focusedButton ?? '', b.focusedButton ?? '') ? 'MATCH' : 'INFO', detail: `classic ${a.focusedButton ?? 'none'} · new UI ${b.focusedButton ?? 'none'}` });
  }
  const defaults = pick<{ values: Record<string, string> }>(ACTION_EV.defaults);
  if (defaults) {
    const [a, b] = defaults.map((d) => d.values);
    const labels = [...new Set([...Object.keys(a), ...Object.keys(b)])];
    const diffs = labels.filter((l) => (a[l] ?? '').trim() !== (b[l] ?? '').trim()).map((l) => `${l}: "${a[l] ?? ''}" → "${b[l] ?? ''}"`);
    rows.push({ aspect: 'Form default values', status: diffs.length ? 'DIFF' : 'MATCH', detail: diffs.length ? diffs.slice(0, 8).join('; ') : `${labels.length} pre-filled field(s) identical` });
  }
  return rows;
}

/** Tab parity (tests/tab-parity.spec.ts): caption, position among the visible tabs, sections rendered on it. */
function compareTab(c: Map<string, CheckResult>, n: Map<string, CheckResult>): CompareRow[] {
  const rows: CompareRow[] = [];
  const pick = <T>(name: string): [T, T] | undefined => {
    const a = c.get(name)?.data as T | undefined;
    const b = n.get(name)?.data as T | undefined;
    return a && b ? [a, b] : undefined;
  };

  const caption = pick<{ caption: string }>(TAB_EV.caption);
  if (caption) {
    rows.push({ aspect: 'Tab caption', status: eq(caption[0].caption, caption[1].caption) ? 'MATCH' : 'DIFF', detail: `classic "${caption[0].caption}" · new UI "${caption[1].caption}"` });
  }
  const strip = pick<{ tabs: string[]; index: number }>(TAB_EV.strip);
  if (strip) {
    const [a, b] = strip;
    rows.push({
      aspect: 'Tab position among visible tabs',
      status: a.index === b.index ? 'MATCH' : 'INFO',
      detail: `classic #${a.index + 1} of ${a.tabs.length} · new UI #${b.index + 1} of ${b.tabs.length}`,
    });
  }
  const sections = pick<{ sections: { caption: string; placeholder: boolean }[] }>(TAB_EV.sections);
  if (sections) {
    const [a, b] = sections.map((s) => s.sections);
    const ca = a.map((s) => s.caption);
    const cb = b.map((s) => s.caption);
    const onlyC = ca.filter((x) => !cb.some((y) => eq(x, y)));
    const onlyN = cb.filter((x) => !ca.some((y) => eq(x, y)));
    rows.push({
      aspect: 'Sections on the tab',
      status: onlyC.length || onlyN.length ? 'DIFF' : 'MATCH',
      detail: onlyC.length || onlyN.length ? `classic-only: ${onlyC.join(', ') || '—'} · new-UI-only: ${onlyN.join(', ') || '—'}` : `${ca.length} identical`,
    });
    const commonC = ca.filter((x) => cb.some((y) => eq(x, y)));
    const commonN = cb.filter((x) => ca.some((y) => eq(x, y)));
    if (commonC.length > 1) {
      const same = commonC.every((x, i) => eq(x, commonN[i] ?? ''));
      rows.push({ aspect: 'Sections on the tab — order', status: same ? 'MATCH' : 'DIFF', detail: same ? 'same order' : `classic: ${commonC.join(' → ')} · new UI: ${commonN.join(' → ')}` });
    }
    const placeholders = b.filter((s) => s.placeholder).map((s) => s.caption);
    rows.push({
      aspect: 'Sections with content in SKY UX',
      status: placeholders.length ? 'DIFF' : 'MATCH',
      detail: placeholders.length ? `"Under construction" placeholder: ${placeholders.join(', ')}` : `all ${b.length} render content`,
    });
  }
  return rows;
}

/**
 * Section parity (tests/section-parity.spec.ts): what each UI rendered for the same section and record.
 * Lists are compared as sets (MATCH/DIFF) plus their order; sampled row values are compared on the
 * columns both UIs show.
 */
function compareSection(c: Map<string, CheckResult>, n: Map<string, CheckResult>): CompareRow[] {
  const rows: CompareRow[] = [];
  const both = <T>(name: string): [T, T] | undefined => {
    const a = c.get(name)?.data as T | undefined;
    const b = n.get(name)?.data as T | undefined;
    return a && b ? [a, b] : undefined;
  };
  const list = (aspect: string, a: string[], b: string[], ordered: boolean): void => {
    const onlyC = a.filter((x) => !b.some((y) => eq(x, y)));
    const onlyN = b.filter((x) => !a.some((y) => eq(x, y)));
    rows.push({
      aspect,
      status: onlyC.length || onlyN.length ? 'DIFF' : 'MATCH',
      detail: onlyC.length || onlyN.length ? `classic-only: ${onlyC.join(', ') || '—'} · new-UI-only: ${onlyN.join(', ') || '—'}` : `${a.length} identical`,
    });
    if (!ordered) return;
    const commonC = a.filter((x) => b.some((y) => eq(x, y)));
    const commonN = b.filter((x) => a.some((y) => eq(x, y)));
    if (commonC.length > 1) {
      const same = commonC.every((x, i) => eq(x, commonN[i] ?? ''));
      rows.push({ aspect: `${aspect} — order`, status: same ? 'MATCH' : 'DIFF', detail: same ? 'same order' : `classic: ${commonC.join(' → ')} · new UI: ${commonN.join(' → ')}` });
    }
  };

  const caption = both<{ caption: string }>(EV.caption);
  if (caption) {
    rows.push({ aspect: 'Section caption', status: eq(caption[0].caption, caption[1].caption) ? 'MATCH' : 'DIFF', detail: `classic "${caption[0].caption}" · new UI "${caption[1].caption}"` });
  }
  const columns = both<{ columns: string[] }>(EV.columns);
  if (columns) list('Columns', columns[0].columns, columns[1].columns, true);

  const counts = both<{ server?: number; total?: number; rendered: number; pager: boolean }>(EV.rowCounts);
  if (counts) {
    const [a, b] = counts;
    const sa = a.total ?? a.server;
    const sb = b.total ?? b.server;
    rows.push({
      aspect: 'Record count (server)',
      status: sa === undefined || sb === undefined ? 'INFO' : sa === sb ? 'MATCH' : 'DIFF',
      detail: `classic ${sa ?? '?'} · new UI ${sb ?? '?'}`,
    });
    rows.push({
      aspect: 'Rows rendered',
      status: a.rendered === b.rendered ? 'MATCH' : a.pager || b.pager ? 'INFO' : 'DIFF',
      detail: `classic ${a.rendered}${a.pager ? ' (paged)' : ''} · new UI ${b.rendered}${b.pager ? ' (paged)' : ''}`,
    });
  }

  const values = both<{ columns: string[]; rows: string[][] }>(EV.values);
  if (values) {
    const [a, b] = values;
    // Key each row by the columns both UIs show, in classic's column order.
    const common = a.columns.filter((x) => b.columns.some((y) => eq(x, y)));
    const key = (v: { columns: string[] }, r: string[]): string =>
      common.map((col) => r[v.columns.findIndex((x) => eq(x, col))] ?? '').join(' | ');
    const ka = a.rows.map((r) => key(a, r));
    const kb = b.rows.map((r) => key(b, r));
    const missingInN = ka.filter((k) => !kb.includes(k));
    const missingInC = kb.filter((k) => !ka.includes(k));
    // When more rows exist than were sampled, the two samples can legitimately differ (sort / paging).
    const sampledAll = counts ? (counts[0].total ?? counts[0].server ?? Infinity) <= ka.length : false;
    rows.push({
      aspect: `Row values (${common.length} common column(s))`,
      status: !missingInN.length && !missingInC.length ? 'MATCH' : sampledAll ? 'DIFF' : 'INFO',
      detail:
        !missingInN.length && !missingInC.length
          ? `${ka.length} sampled row(s) identical`
          : `classic-only: ${missingInN.slice(0, 3).map((k) => `[${k}]`).join(' ') || '—'} · new-UI-only: ${missingInC.slice(0, 3).map((k) => `[${k}]`).join(' ') || '—'}${sampledAll ? '' : ' (samples may differ by sort/paging — more rows exist than were sampled)'}`,
    });
    const order = ka.filter((k) => kb.includes(k));
    const orderN = kb.filter((k) => ka.includes(k));
    if (order.length > 1) {
      const same = order.every((k, i) => k === orderN[i]);
      rows.push({ aspect: 'Default row order', status: same ? 'MATCH' : 'DIFF', detail: same ? `${order.length} common row(s) in the same order` : `first rows — classic: [${order[0]}] · new UI: [${orderN[0]}]` });
    }
  }

  const groups = both<{ groups: string[] }>(EV.groups);
  if (groups) list('Group headers', groups[0].groups, groups[1].groups, true);
  const rowActions = both<{ captions: string[] }>(EV.rowActions);
  if (rowActions) list('Row actions', rowActions[0].captions, rowActions[1].captions, false);
  const toolbar = both<{ captions: string[] }>(EV.toolbar);
  if (toolbar) list('Toolbar actions', toolbar[0].captions, toolbar[1].captions, false);
  const filters = both<{ labels: string[] }>(EV.filters);
  if (filters) list('Filter form fields', filters[0].labels, filters[1].labels, true);

  const pairs = both<{ pairs: { label: string; value: string }[] }>(EV.formPairs);
  if (pairs) {
    const [a, b] = pairs;
    list('Form fields', a.pairs.map((p) => p.label), b.pairs.map((p) => p.label), true);
    const diffs = a.pairs
      .map((p) => [p, b.pairs.find((q) => eq(q.label, p.label))] as const)
      .filter(([p, q]) => q && p.value !== q.value)
      .map(([p, q]) => `${p.label}: "${p.value}" → "${q!.value}"`);
    rows.push({
      aspect: 'Form field values (common fields)',
      status: diffs.length ? 'DIFF' : 'MATCH',
      detail: diffs.length ? diffs.slice(0, 8).join('; ') : 'identical after normalisation',
    });
  }
  return rows;
}

// ── helpers ──────────────────────────────────────────────────────────────────

function index(results: CheckResult[]): Map<string, CheckResult> {
  const m = new Map<string, CheckResult>();
  for (const r of results) if (!m.has(r.name)) m.set(r.name, r);
  return m;
}

function findCalls(results: CheckResult[], phase: string): CallSummary[] | undefined {
  for (const r of results) {
    const d = r.data as CallsData | undefined;
    if (d && d.phase === phase && Array.isArray(d.calls)) return d.calls;
  }
  return undefined;
}

function eq(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function sameSet(a: string[], b: string[]): boolean {
  const A = new Set(a.map((x) => x.trim().toLowerCase()));
  const B = new Set(b.map((x) => x.trim().toLowerCase()));
  return A.size === B.size && [...A].every((x) => B.has(x));
}

function uniq<T>(xs: T[]): T[] {
  return [...new Set(xs)];
}

/** "Required field missing:  Email address" / "Email address is required." → "Email address" */
function fieldsFromMessages(messages: string[]): string[] {
  const out = new Set<string>();
  for (const m of messages) {
    const hit = m.match(/Required field missing:\s*(.+)$/i) ?? m.match(/^(?:Error:\s*)?(.+?) is required/i);
    if (hit) out.add(hit[1].trim());
  }
  return [...out];
}
