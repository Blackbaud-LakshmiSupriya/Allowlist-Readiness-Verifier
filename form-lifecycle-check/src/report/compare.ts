import type { CheckResult, ChecklistPayload } from '../checklist';
import type { CallSummary } from '../evidence/network';
import { diffJson, normalizeServiceJson } from '../evidence/normalize';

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

  // ── action icon ─────────────────────────────────────────────────────────
  // Recorded by component-parity-check's action parity ('Action icon' INFO rows). SKY UX falls back to a
  // generic diamond / rhombus glyph when the action brings no icon of its own: both meaningful → MATCH;
  // classic meaningful but SKY UX generic / missing → DIFF, allowed by verify-policy.json so it WARNS and
  // never blocks (person's decision 2026-12-14, gap #2 follow-up).
  const cIcon = c.get('Action icon')?.data as { icon: string | null } | undefined;
  const nIcon = n.get('Action icon')?.data as { icon: string | null } | undefined;
  if (cIcon && nIcon) {
    const genericNewUi = !nIcon.icon || /diamond|rhombus/i.test(nIcon.icon);
    rows.push({
      aspect: 'Action icon',
      status: cIcon.icon && genericNewUi ? 'DIFF' : 'MATCH',
      detail:
        cIcon.icon && genericNewUi
          ? `classic renders "${cIcon.icon}" but new UI renders ${nIcon.icon ? `the generic placeholder "${nIcon.icon}"` : 'no icon'} — give the action its own SKY UX icon`
          : `classic ${cIcon.icon ?? 'none'} · new UI ${nIcon.icon ?? 'none'}`,
    });
  }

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
    // Section-level calls (list-builder loads, evaluate*SectionActions) pair by query view / section, because a
    // save refreshes every section of the tab and the two UIs do so in a different order.
    const identity = (s: CallSummary): string =>
      s.ids['dataforminstanceid'] ?? s.ids['actionid'] ?? s.ids['recordoperationid'] ?? s.ids['datalistid'] ?? s.ids['queryviewid'] ?? s.ids['sectionid'] ??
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

  // ── field update payloads (what each UI really sent, per field) ─────────
  for (const r of classic.results) {
    if (!/: field update payloads$/.test(r.name)) continue;
    const d = r.data as { fields?: Record<string, unknown>; count?: number } | undefined;
    const o = n.get(r.name)?.data as { fields?: Record<string, unknown>; count?: number } | undefined;
    if (!d?.fields || !o?.fields) {
      rows.push({ aspect: r.name, status: 'INFO', detail: `not comparable (classic: ${d?.count ?? 0} update calls · new UI: ${o?.count ?? 0})` });
      continue;
    }
    const fc = Object.keys(d.fields).sort();
    const fn = Object.keys(o.fields).sort();
    if (!sameSet(fc, fn)) {
      rows.push({ aspect: r.name, status: 'DIFF', detail: `fields updated differ — classic: ${fc.join(', ') || '—'} · new UI: ${fn.join(', ') || '—'}` });
      continue;
    }
    if (!fc.length) {
      rows.push({ aspect: r.name, status: 'INFO', detail: 'no updateField calls in either UI — payloads not verified' });
      continue;
    }
    const differing: string[] = [];
    for (const f of fc) {
      const { diffs } = diffJson(normalizeServiceJson(d.fields[f]), normalizeServiceJson(o.fields[f]), 10);
      if (diffs.length) differing.push(`${f}: ${diffs.slice(0, 3).map((x) => `${x.path} [${x.a} → ${x.b}]`).join('; ')}`);
    }
    rows.push({
      aspect: r.name,
      status: differing.length ? 'DIFF' : 'MATCH',
      detail: differing.length ? differing.join(' ‖ ') : `${fc.length} field payload(s) identical after normalisation: ${fc.join(', ')}`,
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
