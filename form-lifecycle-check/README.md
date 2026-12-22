# form-lifecycle-check

> Part of the [Allowlist-Readiness-Verifier](../README.md) repo. Architecture, diagrams and a beginner's guide: [docs/architecture.md](docs/architecture.md).

Config-driven Playwright checklist testing for Blackbaud CRM page components — **tabs, sections and
actions** — verified in **both** the classic webshell (ExtJS) and the new SKY UX UI, with network
evidence. Tracks ADO story **4106182**.

> A new batch of verification stories should only need a new file in `src/config/features/` — no spec
> code. The generic specs in `tests/` drive everything from the config.

## Quick start

```powershell
npm install
npx playwright install chromium

npm run auth              # once — headed; completes Blackbaud ID SSO and saves .auth/state.json
npm test                  # all features, both UIs
npm run test:classic      # one UI
FEATURE=contact-information npm test          # one feature
FEATURE=lockbox STORY=3968679 npm test        # one story
npm run report            # open the Playwright HTML report
```

Environment (UAT `crm5740ux`, envid `t-NAN3JMC3rkCLUbzZyHNnPQ`) lives in `src/env.ts` and can be
overridden with `CRM_CLASSIC_URL`, `CRM_CLASSIC_DB`, `CRM_NEWUI_URL`, `CRM_ENVID`, `CRM_SVCID`.

Other switches: `SKIP_AUTH=1` skips the auth setup project (trusts `.auth/state.json` as-is);
`OUT_SUFFIX=x` writes to `test-results-x/`, `playwright-report-x/`, `results-x/` so parallel runs don't
collide; `PW_CHANNEL=msedge` picks another installed browser (default: Google Chrome, because the
corporate network blocks the Chromium CDN download).

## Outputs

| Path | What |
|---|---|
| `results/summary.md` | One table per story — every check × Classic UI × New UI |
| `results/results.json` | Machine-readable equivalent |
| `results/ado/<storyId>.html` | Ready-to-paste ADO comment body (same format as manual test-case comments) |
| `playwright-report/` | Standard HTML report; each test attaches `checklist.md` + `network-calls.txt` |

Cross-UI navigation requests are paired by page and tab before comparing their remaining IDs.
Redirect hops are not compared against unrelated hops; real page, tab and context differences still fail.

## What gets checked

> **Mode:** main runs the data-writing **lifecycle** only (below). The cancel-only *safe* specs
> (`action` / `section` / `tab` checklists with the write-blocker) are parked on branch `backlog/safe-mode`
> — Section and Tab stories therefore have no coverage on main until that mode returns.

Checks are recorded as PASS / FAIL / WARN (soft) / N/A / BLOCKED / INFO. A test fails only on FAIL;
BLOCKED (a precondition such as a missing row) is reported as a skip with its reason and never retried.
## The lifecycle — the full human checklist, with data

```powershell
npx playwright test                                 # all lifecycles, both UIs, serial (workers=1)
$env:LIFECYCLE="email"; npx playwright test --project=classic
```

`tests/form-lifecycle.spec.ts` is the whole suite. Per *lifecycle* (a contact type)
it **creates a marked row via the Add form, edits it, then deletes it** — in each UI — and records
structured evidence the reporter compares side by side (`### Cross-UI comparison` per story):

| Phase | What is captured / asserted |
|---|---|
| Open | WebShell `getPage*SectionAction` (actionId, contextRecordId, pageRecordId, section/tab ids) → 200 · UIModel `createDataFormSession` (dataFormInstanceId, contextRecordId, recordId) → 200 · both responses (normalised) · duplicate / extra calls · **custom JS** scan of the classic form HTML (`browser/htmlforms/*.html` → `<script>` tags) · ordered field inventory (label, control type, required marker), form tabs · dialog `role`/name |
| Empty save | Save with nothing entered must be rejected; messages + flagged fields; where validation ran (classic: server `confirmFormSession` → 400; new UI: client-side) |
| Invalid save | Configured invalid values must be rejected; nothing saved |
| Save | Fields entered **keyboard-only** (Tab/typing/Space), Save activated with Enter · Tab order vs visual order · `confirmFormSession` POST → 200 with request/response bodies · section refresh · marker row visible, row count = baseline + 1 |
| Edit | Row actions → Edit opens the right form for the created row (recordId) · pre-filled values round-trip · keyboard edit + save · row text updates |
| Delete | Row actions → Delete prompt (text, buttons, default focus) → **accepted** · `recordOperationPerform` → 200 · row gone · **row count back to baseline** |

Comparison aspects: field count / set / order / required markers / control types / tabs · validation
flagged-fields and wording · service-call sets per phase (classic-only vs new-UI-only = extra calls) ·
identity params per call (paired by form / action / record-operation id) · normalised response and save
payload diffs · keyboard Tab stops.

**Data safety:** there is no write-blocker, so the spec only ever acts on the row it
created (located by a per-run unique marker), unchecks *Copy … to household and members* before saving,
declines nothing it did not open, and asserts the final row count equals the baseline. A crash mid-flow
triggers a best-effort cleanup of the marker row (reported as WARN). Never run two deep runs at once.

Adding a lifecycle = a `lifecycles[]` entry in the feature config: `fill` / `editFill` / `invalid`
values by field label (`{ts}` / `{digits}` placeholders), `marker` / `editMarker` substrings, `rowType`,
`requiredFields`, and the add / edit / delete story + action ids.

## One command per form batch — `Run-FormLifecycle.ps1`

```powershell
# New batch: generate config(s) from the ADO feature + Infinity spec XML, sign in, run both UIs, summarise
.\Run-FormLifecycle.ps1 -FeatureId 4041987 -Record 970a952b-5838-46ca-a3a6-2385459947df -Key update-contact-info -Open

# Specific stories only
.\Run-FormLifecycle.ps1 -Stories 4042041,4042044,4042047 -Record <guid> -Key email-only

# Re-run existing configs (no generation), one UI
.\Run-FormLifecycle.ps1 -Feature contact-information,contact-information-spouse -Ui new-ui -Open
```

What the runner does: `npm install` on first run → **config generation** (optional) → sign-in check with
remembered-account SSO (headed fallback) → run the selected features in the chosen UI(s) → re-render
`summary.md` / `ado/*.html` → print the story table and totals → `-Open` launches the HTML report and the
summary. Every run is the lifecycle (Add → Edit → Delete a marked row) in both UIs unless `-Ui` narrows it.
Deep runs with unreviewed `TODO`s in the generated config prompt before continuing.

### Config generator — `npm run generate -- …`

```powershell
npx tsx src/tools/generate-config.ts -- --feature 4041987 --record <guid> [--record-label "…"] [--negative <guid>] [--key k] [--dry-run] [--force]
npx tsx src/tools/generate-config.ts -- --stories 4042040,4042041 --record <guid>
```

Reads the story descriptions from ADO (`ADO_PAT`, Work Items: Read) and the spec catalogs under
`C:\Projects\Infinity\DEV\MAIN` (`CRM_SPEC_ROOT`), then derives everything but the test record:

| Derived | From |
|---|---|
| page / tab / section ids, captions, section kind, data list id | the `*.Page.xml` containing the action GUID (when a GUID is reused on several pages, the page is chosen jointly for the batch from the spec `Visible=`/`Enabled=` conditions quoted in the stories + hierarchy captions) |
| dynamic tab captions (`=Page.Fields!NAME`) | tab position in the spec → `tab.index`; opened via the URL tab id |
| placement (Add ▾ item · row action · header button) | action nesting inside an action group / data-list vs data-form section |
| row type for conditional row actions (`Fields!CONTACTTYPECODE = 1` → `Email`) | the data list's SQL |
| action kind, dialog title, `DataFormInstanceID` | `ShowAddDataForm` / `ShowDataForm` → form spec `FormHeader` |
| record-operation id + prompt text (also for CLR deletes) | `ExecuteRecordOperation` / the deployed CLR script's referenced `RecordOperationSpec` → `StandardPrompt` |
| deep lifecycles (add/edit/delete paired per subject) with typed sample values | form spec fields (`Required="true"`, field ids) |

Skipped with a reason: WL/duplicate stories, page tasks, `ShowPage` navigations, CLR actions without a
confirmation (they would execute on click). One config file per (tab, section); all are registered in
`src/config/registry.ts`. Generated lifecycles carry `TODO` comments where a value should be confirmed.

Safety rule (label-agnostic): any checked *copy / update matching … household / spouse / members*
option is unchecked before **every** save attempt, so test data never propagates to related records.

## Adding a feature (manually)

1. Prefer the generator above. Otherwise copy `src/config/features/contact-information.ts`; fill in page /
   record / tab / section / actions from the `*.Page.xml` spec (GUIDs, `FormHeader` titles,
   record-operation prompts, `DataFormInstanceID`s).
2. Register it in `src/config/registry.ts`.
3. Run `FEATURE=<key> npm run test:headed` once and adjust expectations from the observed details.

## Layout

```
Run-FormLifecycle.ps1         one-command runner: generate → auth → run → render → open
playwright.config.ts          projects: auth (setup) · classic · new-ui  (serial, no retries)
src/env.ts                    URLs / env ids
src/config/                   types.ts · registry.ts · features/*.ts (actions + deep lifecycles)
src/drivers/                  driver.ts (interface) · classic.ts (ExtJS) · newui.ts (SKY UX) · sign-in.ts
src/evidence/                 network.ts (recorder + matchers + bodies) · console.ts · checks.ts · keyboard.ts (keyboard-only fill) · normalize.ts (payload diff)
src/checklist.ts              per-parameter PASS/FAIL recorder → attachments
src/report/                   results-reporter.ts (summary.md / results.json / ado/*.html) · compare.ts (cross-UI comparison) · rerender.ts
src/tools/                    generate-config.ts (ADO + spec XML → feature config) · spec-index.ts · ado.ts
src/auth/auth.setup.ts        storageState bootstrap (remembered-account SSO or manual)
tests/                        form-lifecycle.spec.ts (Add → Edit → Delete lifecycle; safe specs on branch backlog/safe-mode)
```

## Known UI quirks baked in

- Classic ExtJS: combos ignore type-ahead (click arrow + option); tab strip is `ul.x-tab-strip`; row actions
  appear in an inline toolbar after clicking `button.bbui-pages-section-expandbutton`; dialogs are
  `.x-window.bbui-dialog`, confirmations `.bbui-dialog-msgbox` (No is focused by default).
- New UI: sections are `role=region` with an `h2 "<caption> (n)"`; AG Grid rows expose a `Context menu`
  button; menus render in an overlay (`role=menu` → `button`); modals are `role=dialog`; confirmations are
  `role=alertdialog` (the destructive button is focused by default — reported as WARN).
- Both UIs log a steady baseline of console errors on load; only the delta during a flow is reported.
- Classic drops the `#pageType…` hash during the WS-Federation sign-in round-trip — the driver re-navigates.

## Toolchain quirks (learned the hard way)

- `Run-FormLifecycle.ps1` contains non-ASCII characters (▶ ✗ —) and **must stay UTF-8 with BOM**: Windows
  PowerShell 5.1 reads BOM-less files as ANSI and the mangled `—` becomes a quote that breaks parsing.
- Chrome/Edge 156+ relaunch themselves de-elevated when started from an admin shell, which drops
  Playwright's pipe ("browser has been closed"); `playwright.config.ts` passes `--do-not-de-elevate`.
- The `auth` project uses an explicit empty `storageState` — `undefined` would inherit the file path and
  a fresh clone (no `.auth/state.json` yet) would fail with ENOENT before sign-in even starts.
- Blackbaud ID shows a provider picker ("Sign in or sign up" → Continue with SSO / Google / Apple / Email)
  when no account is remembered. It has no textbox, so the auth setup detects it by text and fails fast
  headless (~20 s) instead of waiting out the 90 s deadline; headed, you complete SSO yourself.
- An **Add** (`ShowAddDataForm`) action never acts on a row: the generator places it on the section header
  (or the section's Add ▾ menu when grouped). Only Edit / Delete / record operations get `row` placement.
- An empty data list is a **BLOCKED** precondition for row actions, never a FAIL.