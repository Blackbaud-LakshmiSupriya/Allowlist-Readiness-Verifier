<overview>
Akshat (BBCRM Comet team, Blackbaud) asked for a config-driven Playwright framework that tests CRM "Unfinished:" verification stories the way a human tester would — in BOTH the classic ExtJS webshell and the new SKY UX UI — then kept raising the bar: full "human checklist" (field parity, empty/invalid save, network call comparison, custom-JS scan, keyboard-only + screen-reader a11y, real save/edit/delete), a one-command runner, and an ADO+spec-XML config generator so a new form batch needs no hand-written config. The framework lives at `C:\Projects\crm-checklist-tests` (not a git repo), is type-clean, and has been validated repeatedly (safe mode 46/46 across 3 features; deep mode 4/6 lifecycles green with the 2 "failures" being genuine product findings). The user's latest request (2026-10-26, ~5 weeks after the last work) was: "explain the current status of the framework and what's happening with it, and its architecture — then we'll decide how to proceed." I had just verified the on-disk state (all files present, tsc clean, auth state from 2026-09-17 → stale) and was about to write that status/architecture explanation when compaction hit.
</overview>

<history>
1. (Earlier, pre-summary) Lockbox stories 3968677/78/79 tested manually via Playwright MCP in both UIs → PASS, commented, closed. ADO story **4106182** created describing the framework design.

2. User: "There are 9 testing stories (4042040–4042048, feature 4041987 Update Contact Information, Comet, B6S3). Test them using our framework in all parameters; use multiple agents; make the framework perfect."
   - Discovered no framework existed yet → built it from scratch at `C:\Projects\crm-checklist-tests` (Playwright 1.63, TS strict, Chrome channel because Chromium CDN is blocked on corp network).
   - Probed both UIs' DOM with the MCP browser to derive stable selectors; exported MCP browser storageState to `.auth/state.json`.
   - Safe (cancel-only) specs: `tests/action.spec.ts`, `section.spec.ts`, `tab.spec.ts`; drivers `classic.ts`/`newui.ts`; network/console recorders; `Checklist` per-parameter recorder; custom reporter → `summary.md`, `results.json`, `ado/<story>.html`.
   - Agents: `lockbox-runner` validated the Lockbox reference config (fixed tab activation + data-form readiness); `framework-review` (code-review) found 5 real issues (false-PASS when a test crashed outside a check, ADO file overwrite for multi-entry stories, classic evidence not status-checked, narrow safety regex, detect-only safety) → all fixed; re-review found 2 more (prefix-based read-only exclusion list exempting real writes; blocker fixture not auto) → fixed (exact-match empty set; `auto: true` fixture; write-blocking `page.route`).
   - Final safe run: **27/27 PASS** (9 stories + 3 Lockbox × 2 UIs). Findings: new UI delete prompts focus destructive **Delete** by default; classic CLR address delete focuses **Yes**; classic Add/Edit address has extra "Omit this address from validation" field; classic dialogs lack `role=dialog`.
   - User chose "Not yet — I'll review the HTML report first" for posting ADO comments/closing.

3. User: full "human tester" comparison — same fields/order, empty save errors match, WebShell + UIModel calls (ids, request/response) compared, extra calls, real save + POST compare, invalid values rejected, keyboard-only + screen reader completion, custom-JS check (scroll to bottom of classic form HTML for `<script>`).
   - User chose: **lifecycle on self-created rows** (Add marked row → Edit it → Delete it; nothing pre-existing touched).
   - Built DEEP mode: `tests/form-lifecycle.spec.ts` (811 lines), `src/evidence/keyboard.ts` (keyboard-only walker), `normalize.ts` (payload diff), `src/report/compare.ts` (cross-UI comparison), `LifecycleConfig` types, driver methods (dialogControls/fillField/validationErrors/confirmAccept/rowContaining), recorder captures bodies + classic form HTML, `confirm` added to SAVE verbs (`confirmFormSession` is the real save), blocker off in DEEP, serial workers.
   - Review round 2 → 7 fixes (Edit save gated on round-trip pre-fill check; BLOCKED ⇒ not PASS; prompts accepted only when recognised; marker re-asserted before destructive click; accepted-invalid-save detection + cleanup; keyboard PASS only when dialog actually closed; CLR delete evidence via any mutating call).
   - `deep-runner` agent ran phone + address (edit collision on the spec file was reconciled by the agent); added `hasRequiredMarker`/`recordSkippedEmptySave`/`cleanupUnexpectedValidationSave`.
   - Several fix iterations (fresh row resolution `resolveRow`, CSS presence guard `rowStillPresent` before confirm, form-controls readiness gate, seeded empty save `emptySaveSeed`, abort save if a fill failed, run-token masking, per-field call-set comparison, per-UI row ids/serverId excluded from diffs, `rerender.ts` script). Manually deleted junk rows left by failed dev iterations.
   - Final deep run (2026-09-07 20:23 UTC, 8.3 min): email ✅✅, phone ✅✅, address ❌❌ — product findings only; integrity 17 rows ×6.
   - Product findings: address saves with NO street (both UIs, no "required" marker on Address; new UI marks Country); classic saves address with invalid seasonal End date; classic validates server-side (400, first error only) vs new UI client-side (all errors + stale "required"); WebShell `contextRecordId` differs (classic constituent 389b82ec vs new UI relationship 970a952b) and new UI passes relationship id on Edit `createDataFormSession`; new UI fetches form remote module 4×/open + extra `closeFormSession`; classic extra view-form session + `simpleDataListLoad` on row expand; field parity diffs; classic phone time fields placeholder-only labels; classic no `role=dialog`; keyboard-only completion PASS all 6 forms; custom JS: none in 6 classic form HTMLs.

4. User: "How can I view the results — run it for me." → served `playwright-report-deep` on :9323 in a browser canvas, opened `summary.md` copy in an editor canvas.

5. User: "Create the script; first list everything it will do." → listed common checks; user chose **"Runner + config generator from ADO stories & spec XML"**.
   - Built `src/tools/spec-index.ts` (indexes 15,190 specs / 25 catalogs / 531 page specs in ~6 s; `parseActionContext`, `readFormDetails`, `readRecordOperationPrompt`, `resolveRowTypeText` from data-list SQL, `guidsInScript`, `findScript`), `src/tools/ado.ts` (REST via `$env:ADO_PAT`, story HTML parser), `src/tools/generate-config.ts` (joint page scoring across stories via Visible/Enabled conditions + hierarchy; dedupe by GUID; one config per (tab, section); placement/kind/title/form id/record-op+prompt derivation; lifecycle skeletons with typed sample values; registers in `registry.ts`; skips WL dupes, page tasks, ShowPage, prompt-less CLR actions).
   - Built `Run-FormLifecycle.ps1` (generate → auth check with headed fallback → run → rerender → summary table → `-Open`).
   - Framework changes surfaced by the generated Spouse-tab config: `RowMatch.first`, `TabConfig.index` + tab opened via URL tab id (`classicRecordUrl`/`newUiRecordUrl` take tabId; `openRecordPageShell(feature, record, tabId?)`), `sectionRoot` must be VISIBLE (ExtJS keeps other tabs' sections in DOM), BLOCKED outcome (`'PASS'|'FAIL'|'BLOCKED'`) for unmet row preconditions, `fieldLabels` no longer asserted from spec Required (Site conditionally hidden), relaxed "URL carries tab id" to "tab is selected" (default tab keeps bare URL).
   - Dry-run reproduced the hand-written config; generated `contact-information-spouse` (10 stories 4042049/4042053–61, Anne's tab) → 20/20 PASS safe; full regression (contact-information + lockbox + spouse) **46/46 PASS** in 5.0 min.
   - **Data finding**: earlier deep runs had "Copy address to household and members" checked by default → 20 CHKTEST addresses copied to spouse Anne Adamson; cleaned manually via classic (Anne 16 rows, Eric 17; Eric has no household). Fix: generic `withPropagationUnchecked` applied before EVERY save attempt (incl. empty/invalid probes).

6. User: "Explain how it works as if I were 5." → analogy explanation (robot tester, map, map-maker, safe vs deep).

7. User: "What's the output, how does it show it tested, I want evidence and a proper checklist." → showed 4 evidence layers (summary.md 40-check table for 4042041; `network-calls.txt` 48 calls; `trace.zip` 39 MB/1,044 screenshots; `ado/<story>.html`), served trace viewer via report server (`/trace/index.html?trace=…/trace-address-classic.zip`) in a browser canvas; offered `trace: 'on'` for passing runs (unanswered).

8. User (2026-10-26): "Explain the current status of the framework and what's happening with it, plus the architecture; then we'll proceed." → ran inventory: 32 source files present (last modified 2026-09-17), not a git repo, `.auth/state.json` dated 2026-09-17 (stale), `tsc --noEmit` exit 0. Compaction hit before writing the explanation.
</history>

<work_done>
Framework `C:\Projects\crm-checklist-tests` (NOT a git repo; node_modules installed; Playwright 1.63; tsx, @xmldom/xmldom, @playwright/test, typescript dev deps):

Core files (all type-clean as of 2026-10-26):
- `playwright.config.ts` — projects auth/classic/new-ui; `channel: 'chrome'`; DEEP → workers 1, retries 0, 10-min timeout; `OUT_SUFFIX` → `results-<x>/`, `playwright-report-<x>/`, `test-results-<x>/`; `SKIP_AUTH=1` omits auth project; reporters list + html + `./src/report/results-reporter.ts`.
- `src/env.ts` — URLs (classic `https://crm5740ux.nxt.blackbaud-test.com/5740ux`, new UI `https://app.blackbaud.com/infinity/ecrm`, envid `t-NAN3JMC3rkCLUbzZyHNnPQ`, svcid `ecrmsky`), `classicRecordUrl/newUiRecordUrl(pageId, recordId, tabId?)`, `AUTH_STATE_PATH='.auth/state.json'`.
- `src/config/types.ts` — `FeatureConfig`, `TabConfig{id,caption?,index?,storyId?,hiddenOnNegative?}`, `SectionConfig`, `RowMatch{cellText?|first?}` + `describeRow`, `Placement` (add-menu|row|section-header), `ActionConfig{kind: add-form|edit-form|delete-confirm, expect{dialogTitle,dataFormInstanceId,minFields,fieldLabels,promptText,recordOperationId,clrScript}}`, `LifecycleConfig{key,title,rowType,add/edit/delete steps,fill,marker,editFill,editMarker,invalid,requiredFields,emptySaveSeed?}`, `FillValue`.
- `src/config/registry.ts` — `allFeatures=[contactInformation, lockbox, contactInformationSpouse]`; `FEATURE`, `STORY`, `LIFECYCLE`, `DEEP` env handling; `RUN_TOKEN{ts,digits}`, `substitute`, `maskRunToken`.
- `src/config/features/contact-information.ts` (hand-written, 9 actions + 3 lifecycles incl. address `emptySaveSeed: { City: 'CHKTEST {ts} EmptyCity' }`), `lockbox.ts` (reference: tab/section/edit, negative pledge record), `contact-information-spouse.ts` (GENERATED; Anne tab `index: 1`, tab id 78b67be7…, section c121003f…, 10 actions, 3 lifecycle skeletons with TODO comments — lifecycles untested in deep mode).
- `src/drivers/driver.ts` (UiDriver interface, `controlsIn`, `fieldLabelsIn`, `describeActiveElement`, `normLabel`, `alnum`, `labelMatches`), `classic.ts` (ExtJS: `.bbui-pages-tabpanel ul.x-tab-strip li`, `.bbui-pages-section-container` filtered visible, `.x-grid3-row`, `button.bbui-pages-section-expandbutton`, `.x-menu-floating a.x-menu-item`, `.x-window.bbui-dialog`, `.bbui-dialog-msgbox`), `newui.ts` (SKY UX: `getByRole('tab')`, `role=region` + `h2 "<caption> (n)"` filtered visible, rows with "Context menu" button, `role=menu > button`, `role=dialog` anchored by h2, `role=alertdialog`), `sign-in.ts` (ready-or-signin wait, remembered `@blackbaud.me` button, atomic state persist).
- `src/evidence/network.ts` (recorder with request/response bodies 400 KB cap, `CallSummary`/`summarize`, `between`, `settle` (noise-filtered), `blockMutations` route, matchers incl. `isSave`=confirmFormSession, `isMutating`, `isHtmlForm`, `customJs`, `NOISE_ACTIONS`, `READ_ONLY_ACTIONS` empty exact set, `SAVE_VERBS=/save|submit|confirm/`, `EXECUTE_VERBS=/perform|execute|delete|remove/`), `console.ts`, `checks.ts` (`networkEvidence`, `describeCalls`), `keyboard.ts`, `normalize.ts`.
- `src/checklist.ts` — `Checklist` (check/na/blocked/info/record/fail, `finish({throwOnFail,suffix})` → outcome PASS|FAIL|BLOCKED; empty/blocked ⇒ BLOCKED), `CHECKLIST_ATTACHMENT_PATTERN`.
- `src/fixtures.ts` — `ui` option, `net` (auto; blocker unless DEEP), `con`, `driver`.
- `src/report/results-reporter.ts` (reads all `checklist*.json` attachments; outcome from payload + result.status; groups ADO html by story; exports `renderSummary/renderAdoComment/StoryResults`), `compare.ts` (field count/set/order/required/types/tabs; validation flagged fields/wording/location; call sets per phase; per-call id pairing by identity; per-field call-set comparison; payload diffs ignoring per-UI row ids), `rerender.ts` (`npm run rerender -- results-deep`).
- `src/auth/auth.setup.ts` — remembered-account SSO, 20 s grace before "credentials required", headed fallback 4 min.
- `src/tools/spec-index.ts`, `ado.ts`, `generate-config.ts` (`npm run generate -- --feature <id> --record <guid> …`; note `tsx` needs `--` before script args; PowerShell turns `a,b` into "a b" — parser accepts both).
- `tests/action.spec.ts`, `section.spec.ts`, `tab.spec.ts` (safe; gated off when DEEP), `tests/form-lifecycle.spec.ts` (deep).
- `Run-FormLifecycle.ps1` — params `-Stories/-FeatureId/-Record/-RecordLabel/-Negative/-Key/-Force/-GenerateOnly`, `-Feature (string[])/-Story/-Lifecycle/-Ui/-Mode deep|safe/-OutSuffix/-SkipAuth/-Open/-Headed`.
- `README.md` — fully documented (quick start, outputs, checks, safety, deep mode, runner, generator, layout, quirks).

Artifacts present on disk: `results/` + `playwright-report/` + `test-results/` (safe run 2026-09-07, 27/27), `results-deep/` + `playwright-report-deep/` (+ `trace-address-classic.zip` copied in) + `test-results-deep/` (deep run 2026-09-07 20:23, 4/6), `results-regress/` + `playwright-report-regress/` + `test-results-regress/` (46/46, 2026-09-17). `.auth/state.json` dated 2026-09-17 → STALE (sessions expire ~1 h idle; refresh via MCP browser `storageState({path})` export or `npm run auth` headed).

Completed:
- [x] Safe framework + 27/27; deep mode + 4/6 (product findings); runner + generator; spouse config generated + 20/20; regression 46/46
- [x] Two code reviews, all findings fixed; daily notes logged (2026-09-07, 2026-09-17)
- [x] UAT data cleaned (Eric 17 rows, Anne 16, zero test rows)

Not done / pending user decision:
- [ ] Post ADO comments + close the 9 (and 10 spouse) stories — user said "not yet"; bodies ready in `results-*/ado/<story>.html`; testing tasks 4113031–4113039 not marked done
- [ ] Story 4106182 unassigned/unparented
- [ ] Framework not in git / not pushed anywhere
- [ ] `trace: 'on'` for passing runs (offered, unanswered)
- [ ] Spouse-tab deep lifecycles never run; generated address lifecycle TODOs unreviewed
- [ ] Bugs for product findings not filed
- [ ] Status/architecture explanation for the user (in progress at compaction)
</work_done>

<technical_details>
- **Architecture layers**: config (`FeatureConfig` per page+tab+section; actions + optional deep lifecycles) → generic specs (safe: action/section/tab; deep: form-lifecycle) → `UiDriver` interface with two implementations (ExtJS classic, SKY UX new UI) → evidence (`NetworkRecorder` on `.ashx` services shared by both UIs, console recorder, keyboard walker) → `Checklist` per story per UI → reporter (summary.md/results.json/ado html) + `compare.ts` cross-UI diff. Generator layer: ADO REST + spec-catalog index → config file + registry entry. Runner wraps everything.
- **Same backend services in both UIs**: `WebShellService.ashx` (`getPage*SectionAction`, `evaluate*SectionActions`, `recordOperationGetPrompt/Perform`), `UIModelingService.ashx` (`createDataFormSession`, `updateField`, `getFieldDataSource`, `confirmFormSession` = SAVE, `closeFormSession`), `WebShellDataListService.ashx`; new UI goes via `inf-pusa01.app.blackbaud.net/uxbff/proxy/ecrm/…` and loads form HTML as remote modules (`host.nxt.blackbaud.com/_api/v2/remote-modules/container-aliases/browser_htmlforms_…`). Classic loads `browser/htmlforms/*.html` directly (custom-JS scan target).
- **Safety model**: safe mode aborts any mutating call client-side (`page.route`) + two SAFETY checks; deep mode writes only marker rows (`CHKTEST {ts}` / `8435{digits}`), re-resolves rows before acting, CSS presence guard before the destructive click, only `No/Cancel` clicked except `confirmAccept` on verified delete prompt of own row, propagation checkboxes (copy/update matching/household/spouse/members) unchecked before every save, integrity check row count = baseline + no run-token rows, best-effort cleanup sweep.
- **Key quirks**: Chromium download blocked → `channel:'chrome'`; `tsx` requires `--` before args; `getByRole` ignores aria-hidden so page tabs vanish while a modal is open; new UI `role=dialog` host has no box → assert on its h2; classic drops hash route during WS-Fed sign-in → re-navigate; ExtJS keeps hidden sections of visited tabs in DOM → `sectionRoot` filtered visible; classic ExtJS combos ignore type-ahead; classic validation is server-side (`confirmFormSession → 400`) and reports first error only; new UI validation client-side; `recordOperationGetPrompt` only for CLR deletes (plain record ops carry id in action metadata); storageState sessions go stale after ~1 h; default tab keeps bare URL (don't assert tab id in URL); classic phone time inputs labelled only via placeholder; DataType often omitted in FormField specs (infer dates from FieldID `*DATE`).
- **Generator heuristics**: page chosen jointly across the batch (+5 Visible match, +3 Enabled match, +3/+2 tab/section hierarchy captions, +1 feature words); row type via data-list SQL `'Email' as CONTACTTYPE … 1 as CONTACTTYPECODE`; CLR record op via first `RecordOperationSpec` GUID in deployed script; prompt-less CLR/record-op actions refused.
- **Environment**: Node 20.19, PowerShell, ADO org blackbaud / project Products (`f565481a-…`), `$env:ADO_PAT` set in user env, Infinity specs at `C:\Projects\Infinity\DEV\MAIN` (`CRM_SPEC_ROOT`), test record relationship `970a952b-5838-46ca-a3a6-2385459947df` (Eric A. Adamson ↔ Anne Adamson; constituent 389b82ec…), page `d82c4e5c-a28a-48a1-963a-86cd6fdc6c0c` (ConstituentSpouseRemove.Page.xml). Lockbox: page 387f861b…, payment ef235396…, pledge 4469da57….
- **Open questions**: whether to turn traces on for passing runs; where to host the repo (skyux-dev-tools vs new repo); whether classic Address "no street save" and invalid End-date save are known/accepted behaviour; whether to post results/close stories now.
</technical_details>

<important_files>
- `C:\Projects\crm-checklist-tests\README.md` — authoritative docs of everything (quick start, modes, outputs, generator, runner, quirks); read first when resuming.
- `C:\Projects\crm-checklist-tests\Run-FormLifecycle.ps1` — the one-command entry point (generate → auth → run → render → open).
- `C:\Projects\crm-checklist-tests\src\tools\generate-config.ts` (+ `spec-index.ts`, `ado.ts`) — config generator; `choosePage`, `buildAction`, `renderConfig`, `registerFeature`.
- `C:\Projects\crm-checklist-tests\tests\form-lifecycle.spec.ts` — DEEP mode (`LifecycleRun` class: execute/recordOpenCalls/recordCustomJs/recordFieldInventory/rejectedSave/keyboardFillAndSave/verifySaved/deleteMarkerRow/cleanup/resolveRow/rowStillPresent/withPropagationUnchecked/acceptDiscardPromptIfAny/acceptPostSavePromptIfAny).
- `C:\Projects\crm-checklist-tests\tests\action.spec.ts` — safe action checklist (BLOCKED precondition for missing row type; `networkEvidence` helper usage).
- `C:\Projects\crm-checklist-tests\src\drivers\classic.ts` / `newui.ts` / `driver.ts` — all DOM knowledge for both UIs.
- `C:\Projects\crm-checklist-tests\src\evidence\network.ts` — recorder, matchers, write-blocker, custom-JS scan.
- `C:\Projects\crm-checklist-tests\src\report\compare.ts` / `results-reporter.ts` / `rerender.ts` — cross-UI comparison and outputs.
- `C:\Projects\crm-checklist-tests\src\config\features\*.ts` + `registry.ts` + `types.ts` — the three feature configs and schema.
- `C:\Projects\crm-checklist-tests\results-deep\summary.md` (113 KB) and `results-regress\summary.md` — latest deep and safe evidence; `results-*/ado/<story>.html` ready ADO comment bodies.
- `~/.copilot/fractal/data/daily-notes/2026-09-07.md`, `2026-09-17.md` — full logs of findings and decisions.
- ADO: story 4106182 (framework), feature 4041987, stories 4042040–4042048 (Constituent tab) and 4042049/4042053–4042061 (Spouse tab), testing tasks 4113031–4113039.
</important_files>

<next_steps>
Immediate (what I was doing when compaction hit): deliver the **status + architecture explanation** the user asked for (2026-10-26), based on the verified inventory: all 32 source files intact, last touched 2026-09-17, tsc clean, not in git, auth state stale (must refresh before any run), three configs registered, last results: safe 46/46 (Sep 17), deep 4/6 with product findings (Sep 7). Then ask which direction to take.

Likely options to offer/propose:
1. Refresh auth (`npm run auth` headed or export MCP browser state) and re-run `.\Run-FormLifecycle.ps1 -Feature contact-information,contact-information-spouse,lockbox -Mode safe` to confirm nothing drifted in 5 weeks.
2. Put the framework in git (new repo or `skyux-dev-tools`), keeping `.auth/` ignored; link to story 4106182; assign/parent 4106182.
3. Post ADO comments (`results-*/ado/<story>.html`) and close the 19 stories; mark testing tasks 4113031–4113039 done.
4. File bugs for product findings (address saves with no street; classic invalid End-date save; destructive default focus on new UI delete prompts; contextRecordId mismatch).
5. Run deep mode for the Spouse tab (review generated lifecycle TODOs first) and decide on `trace: 'on'`.
</next_steps>