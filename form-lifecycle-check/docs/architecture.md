# CRM Checklist Testing Framework — Architecture & Beginner's Guide

> Interactive version with zoomable diagrams: [`docs/architecture/index.html`](architecture/index.html) (open locally — self-contained, zoomable Mermaid)
> Code: [`form-lifecycle-check/`](../README.md) in the `crm-testing-framework` repo · ADO story 4106182 · Status 2026-10-26: type-clean on Playwright 1.64.1, last regression 46/46 PASS (Sep 17), deep 4/6 (2 product findings).

## The problem it solves

A CRM record page is built from **tabs → sections → actions** ("Add address", "Edit phone number", "Delete email address" …). Every action is being made available in the new SKY UX UI and gets an ADO story that says *"prove this works in the new UI the same way it does in classic"*. A human does that by opening both UIs, clicking the action, comparing the dialog, pressing Save empty, comparing the service calls in DevTools, trying the keyboard… 20–40 checks per action, × 2 UIs, × hundreds of actions.

## The idea in one sentence

**Write the human tester's checklist once as code, describe each form in a small "map", and let a robot-driven Chrome run the checklist against both UIs and write down the evidence.**

## The analogy: a building inspector

| Analogy | In the framework | What it really is |
|---|---|---|
| Map | `FeatureConfig` — `src/config/features/*.ts` | Page id, test record id, tab, section, actions (+ optional lifecycle recipes). Data, not logic. |
| Checklist | `tests/*.spec.ts` | Playwright tests that read the config and perform the same steps for every form. |
| Translator | `src/drivers/classic.ts` · `newui.ts` | Two implementations of one `UiDriver` interface (open tab, find row, open dialog, read fields, cancel). |
| Camera & notebook | `src/evidence/*` · `src/checklist.ts` | Network / console recorders, keyboard walker; a scorecard with one line per check. |
| Report writer | `src/report/*` | `summary.md`, paste-ready ADO HTML, classic-vs-new comparison. |
| Map-maker | `src/tools/generate-config.ts` (+ `ado.ts`, `spec-index.ts`) | Reads the ADO story + spec catalog, writes the config file. |
| Robot | Playwright + installed Google Chrome | Remote-controls a real browser over the DevTools protocol. |
| The one button | `Run-FormLifecycle.ps1` | Runs the whole chain in order. |

## 1 · Big picture

![Big picture](architecture/01-big-picture.png)

**How to read it:** a story says *which* tab/section/action to test; the spec XML says *what* it should be (form id, fields, prompt); the generator joins them into a config. The run executes the same generic checklist against each UI through a UI-specific driver, records the service calls both UIs make to the *same* backend, and the reporter lines the two up per story.

## What happens when you press the button

1. **Generate the map.** `ado.ts` pulls the story HTML via the ADO REST API and extracts the tab/section/action GUIDs. `spec-index.ts` indexes the 15,190 spec XML files once (~6 s): GUID → file, kind, hierarchy. `generate-config.ts` joins them: chooses the page (scored across the batch), derives placement (Add menu / row menu / section header), kind (add-form / edit-form / delete-confirm), expected dialog title (FormHeader), form id, delete prompt text and row-type text (from data-list SQL); writes `features/<feature>.ts` and registers it. **Expectations are read from the spec, never invented.**
2. **Sign in once.** The `auth` project completes SSO with the remembered `@blackbaud.me` account and saves cookies/local storage to `.auth/state.json`; every test starts logged in.
3. **Run the checklist, twice.** Projects `classic` and `new-ui` run the same specs. Fixtures wire up the `driver`, the `net` recorder (listens to every request/response; in safe mode a `page.route()` aborts any save/perform before it leaves the browser) and the `con` console recorder. The spec calls only driver methods — never a selector. Each step records `PASS / FAIL / WARN / N/A / BLOCKED / INFO` **plus the observed value** into a `Checklist`, attached as JSON.
4. **Write the report.** A custom reporter groups checklists by story, lines classic up against new UI (`compare.ts`) and writes `summary.md`, `ado/<story>.html`, `results.json`. Playwright's HTML report keeps screenshots, `trace.zip`, `network-calls.txt`.

## 2 · Safe mode — one action, per UI

![Safe mode](architecture/02-safe-mode-action.png)

Cancel-only. ~20 checks per action per UI, each with the value seen. **BLOCKED** = precondition unmet (e.g. no phone row) — never reported as a pass.

## 3 · Deep mode — the "human tester" lifecycle

![Deep mode](architecture/03-deep-mode-lifecycle.png)

Really saves — but only rows tagged with a per-run marker (`CHKTEST {ts}` / `8435{digits}`); rows are re-resolved before each step; the only "Yes" ever clicked is on the delete prompt of its own row; "copy to household/spouse" options are unchecked before every save; the integrity step fails the run if anything is left behind.

## Each part, and why it is built that way

| Part | What it does | Why this way |
|---|---|---|
| Playwright + real Chrome | Drives Chrome, finds elements by role/text, waits for the UI, intercepts network, records traces | Only mainstream tool with DOM control **and** a full network layer **and** traces. Real Chrome because the Chromium download is blocked on the corporate network. |
| Config | Everything that differs between forms | Data is cheap to generate/review/diff. *Differs between forms → config; same for every form → spec.* Four spec files serve hundreds of forms. |
| Specs | Generic steps: safe `tab`/`section`/`action`, deep `form-lifecycle` | Written once; a new check applies to every form ever tested. |
| Drivers | All DOM knowledge (ExtJS `.x-window`, `.x-grid3-row`, `bbui-*` vs SKY UX ARIA roles) | A UI markup change = one file to fix. Specs stay UI-agnostic, so the checklist run on new UI is literally the one run on classic — that is what "parity" means. |
| Network recorder | DevTools Network tab in code: every `.ashx` call with action, status, bodies; classified (form session create/confirm/close, record-op prompt/perform, data-list load) | Both UIs hit the *same* backend, so this is where classic and new can be compared exactly. |
| Write-blocker | Safe mode: `page.route()` aborts save/perform/execute requests | Safety by construction — a wrong click cannot change the database. |
| Keyboard walker | Fills a dialog with Tab/Space/Enter only, reading the accessible name of the focused control | Proves mouse-free operability and that every control has a screen-reader name. |
| Checklist | Every check with its observed value; any FAIL ⇒ FAIL; nothing exercised ⇒ BLOCKED | Never a bare "passed"; unmet preconditions can't masquerade as passes. |
| Reporter + compare | Scorecards → documents; classic vs new per dimension | The write-up a tester would produce, generated identically every time; ADO comment ready to paste. |
| Generator | ADO story + spec XML → config | Hand-copying GUIDs is slow and error-prone; the spec is the source of truth. |
| Runner | PowerShell: generate → sign-in → run → render → open | A tester types one command. |

## Safe vs Deep

| | SAFE (default) | DEEP (`-Mode deep`) |
|---|---|---|
| Writes to DB | Never — write-blocker | Only marker rows it creates, then deletes |
| Covers | Open → inspect → cancel for every action | Add → verify → edit → delete, validation, keyboard-only, payload compare |
| Needs | Actions (generated) | + `lifecycles` with sample values (skeleton generated) |
| Workers | 3, 1 retry | 1, 0 retries, 10-min timeout |
| Last result | 46/46 PASS, 5.0 min (Sep 17) | 4/6 PASS — 2 FAILs are product findings (Sep 7) |

## Why this beats the alternatives

| Alternative | Why it falls short |
|---|---|
| Manual testing | Hours per batch, rigour drifts, evidence is whatever got pasted |
| Recorded scripts | One brittle script per form; every DOM change breaks every recording |
| SPA unit/component tests | Test the new UI alone against mocks; the acceptance criterion is parity with classic on the real backend |
| API-only tests | Fields, labels, focus order and keyboard operability *are* what is being migrated |
| Hand-written Playwright per form | Hundreds of near-identical files to maintain |

**Five properties:** config-driven · UI-agnostic core · spec-derived expectations · evidence-first · safety by construction.

## Honest limits

- Drivers hold selectors — a UI markup change means updating one driver file.
- Generator heuristics cover common patterns; unusual pages may need a config hint.
- Deep mode needs sample values per form.
- Stored sessions expire; the runner re-signs in (headed fallback).
- Browser/driver compatibility moves: 2026-10-26 — Chrome 156 relaunches itself when started from an admin shell; fixed by adding `--do-not-de-elevate` to `launchOptions.args` (and Playwright bumped to 1.64.1).

## Code map

| Layer | Files | Owns |
|---|---|---|
| Entry point | `Run-FormLifecycle.ps1` | generate → sign-in → run → render → open |
| Config | `src/config/types.ts · registry.ts · features/*.ts` | schema, registration, `FEATURE`/`STORY`/`LIFECYCLE`/`DEEP` selection, run token |
| Generator | `src/tools/ado.ts · spec-index.ts · generate-config.ts` | ADO REST, spec index, page scoring, action/lifecycle derivation |
| Drivers | `src/drivers/driver.ts · classic.ts · newui.ts · sign-in.ts` | all DOM knowledge |
| Evidence | `src/evidence/network.ts · console.ts · keyboard.ts · normalize.ts · checks.ts` | recording, matchers, write-blocker, keyboard walker, normalisation |
| Specs | `tests/tab · section · action · form-lifecycle.spec.ts` | the generic checklist |
| Checklist | `src/checklist.ts` | statuses, outcome rules |
| Reports | `src/report/results-reporter.ts · compare.ts · rerender.ts` | summary, ADO HTML, cross-UI diff, re-render |
| Harness | `playwright.config.ts · src/fixtures.ts · src/env.ts · src/auth/auth.setup.ts` | projects, Chrome channel + `--do-not-de-elevate`, URLs, SSO |

## Running it

```powershell
# New batch (generate + safe run, both UIs)
.\Run-FormLifecycle.ps1 -Stories 4042040,4042041 -Record <record-guid> -RecordLabel "Eric Adamson" -Open
# Regression on existing configs
.\Run-FormLifecycle.ps1 -Feature contact-information,lockbox -Mode safe
# Deep lifecycle for one form
.\Run-FormLifecycle.ps1 -Feature contact-information -Mode deep -Lifecycle email
```

Outputs: `results-<x>/summary.md`, `results-<x>/ado/<story>.html`, `results-<x>/results.json` (`npm run rerender -- results-<x>`), `playwright-report-<x>/`, `test-results-<x>/` (traces, screenshots, `network-calls.txt`).
