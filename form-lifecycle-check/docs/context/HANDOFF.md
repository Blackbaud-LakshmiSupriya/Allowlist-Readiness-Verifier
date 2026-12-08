# form-lifecycle-check — HANDOFF (full context as of 2026-10-30)

> **Start here.** Everything a person or an agent needs to continue this work without the chat history.
> Written by Fractal (Akshat's Copilot assistant) when the context was consolidated into the repo.
> Companion documents: [`../architecture.md`](../architecture.md) (how it works, diagrams, beginner's guide),
> [`../../README.md`](../../README.md) (usage reference), [`evidence/README.md`](evidence/README.md) (every run ever made).

---

## 1. What this is, in one paragraph

A config-driven Playwright framework that verifies Blackbaud CRM page components — **tab → section → action**
— the way a human tester does, in **both** the classic ExtJS webshell (`crm5740ux.nxt.blackbaud-test.com`) and
the new SKY UX UI (`app.blackbaud.com/infinity/ecrm`), and records evidence per ADO story. On `main` it runs
one thing: the **lifecycle** — Add a marker row → Edit it → Delete it — with field inventory, empty/invalid
save probes, keyboard-only completion, every service call + payload recorded, record-operation id asserted,
custom-JS scan, integrity check, and a classic-vs-new comparison. A generator builds the per-form config
from the ADO story + the Infinity spec XML. One PowerShell command runs the whole chain. Tracks ADO story
**4106182** (Akshat, B8S1).

## 2. Status

| | |
|---|---|
| Repo | `akshat-dalmia/crm-testing-framework` (private) · folder `form-lifecycle-check/` · `main` @ `033745f` (2026-10-30 12:40) |
| Toolchain | Node 20.19 · `@playwright/test` 1.64.1 · installed Google Chrome 156 (`channel: 'chrome'`, `--do-not-de-elevate`) · TypeScript strict, `tsc --noEmit` clean |
| Configs on main | `contact-information` (hand-written, 3 lifecycles) · `contact-information-spouse` (generated, lifecycle TODOs unreviewed) · `lockbox` (tab/section/edit — only meaningful with safe mode) · `wealth-and-ratings-page-model-scores-and-ratings` (generated + lifecycle values verified on UAT) |
| Last results | **Model scores and ratings (4017421/22/23): Add · Edit · Delete PASS in both UIs** — raw PowerShell run 11:52 (4:06 total) and headed run 12:35 (3:47). Email lifecycle (4042041/44/47): PASS ×6 on 10-28. |
| Safe (cancel-only) mode | **Parked on branch `backlog/safe-mode`** (@ `5d75694`) per Akshat's direction on 10-28. Section/Tab stories therefore have **no coverage on main**. |
| Not pushed | This `docs/context/` folder + root `AGENTS.md` were committed **locally only** (Akshat asked not to push). `git log origin/main..HEAD` shows it. |

## 3. Where everything is

```
C:\Projects\crm-testing-framework\                 ← the only working copy (moved from C:\Projects\crm-checklist-tests on 10-27)
├── AGENTS.md                                      ← repo guidance for Copilot sessions (local commit)
├── README.md                                      ← repo overview (form-lifecycle-check + Lakshmi's folders)
├── form-lifecycle-check\                              ← THIS framework
│   ├── Run-FormLifecycle.ps1                      ← the one command (UTF-8 WITH BOM — see §8)
│   ├── playwright.config.ts · src\ · tests\form-lifecycle.spec.ts
│   ├── docs\architecture.md + docs\architecture\  ← diagrams (Mermaid, PNG/SVG, export script)
│   ├── docs\context\                              ← THIS folder (handoff, notes, evidence, history)
│   ├── .auth\state.json                           ← live session cookies (git-ignored, expires ~1 h idle)
│   ├── results-<suffix>\ playwright-report-<suffix>\ test-results-<suffix>\   ← run outputs (git-ignored, ~400 MB on disk)
│   └── node_modules\
├── readiness-evidence-poster\                 ← Lakshmi Supriya's tool (ADO comment posting for WL stories)
├── component-parity-check\                                 ← Lakshmi's NEW read-only Classic-vs-SKY UX parity tests for SECTIONS and TABS (added 10-29)
└── test-data-forge\                           ← placeholder Akshat asked for; Lakshmi added a SKILL.md
```

Outside the repo (Akshat's machine): Infinity spec catalog `C:\Projects\Infinity\DEV\MAIN` (`CRM_SPEC_ROOT`),
`$env:ADO_PAT` (Work Items: Read) for the generator, Fractal daily notes `~/.copilot/fractal/data/daily-notes/`
(copied here under `daily-notes/`).

⚠️ **Overlap to resolve:** Lakshmi's `component-parity-check` covers page *sections and tabs* read-only — exactly what the
parked `backlog/safe-mode` specs did. Talk before either side builds more.

## 4. Timeline (what happened, when, which commit)

| Date | What | Commit(s) |
|---|---|---|
| Jul–Aug 2026 | Manual "checklist" testing of ~20 WL stories in both UIs via Playwright MCP; the parameters a human checks were pinned down here (see `session-history/001–057`, `daily-notes/extracts/2026-07…08…`) | — |
| 2026-09-07 | Framework built from scratch (`crm-checklist-tests`); safe mode 27/27; deep mode added, 4/6 lifecycles PASS, 2 FAILs = product findings; two code reviews, all findings fixed | pre-repo |
| 2026-09-17 | One-command runner + config generator (ADO + spec XML); Spouse-tab config generated; regression 46/46 safe | pre-repo |
| 2026-10-26 | Status check after hiatus; Chrome 156 de-elevation broke Playwright → `--do-not-de-elevate`; Playwright 1.63 → 1.64.1; architecture docs + diagrams | pre-repo |
| 2026-10-27 | Repo `crm-testing-framework` created, framework moved to `form-lifecycle-check/` | `7684d6f` |
| 2026-10-27 | First field test on story 4017421 (Model scores › Add): 5 attempts, **8 issues fixed** (BOM, fail-open prompt, auth fast-fail, mojibake, Add placement, empty list = BLOCKED, ENOENT on fresh clone, expired session) → PASS/PASS 1:55 | `aa4d572` |
| 2026-10-27 | Akshat's own run failed with a bare `node.exe :` → stderr-as-terminating-error in PS 5.1; `Invoke-Native`; `-Stories "1,2,3"`; Section/Tab stories wired; BLOCKED = skip | `5d75694` |
| 2026-10-28 | Audit of the form specs vs Akshat's original asks → **lifecycle-only main**, safe mode → `backlog/safe-mode`, screen-reader checks dropped, **Delete asserts recordOperationId**, custom-JS → "SKY UX implementation" verdict, empty baseline accepted | `be6c38f` |
| 2026-10-28 | Email lifecycle validated PASS ×6; polish (empty payloads MATCH, own 4xx excluded, Edit custom-JS window); **per-phase timing** recorded + compared | `bf783ca`, `b49ed71` |
| 2026-10-28/29 | Model-scores lifecycle values from a live probe; placement-aware Add; classic on-blur validation modal; keyboard recovery (Tab-in, body recovery, Shift+Tab); machine clock jumped a day (W32Time stopped) and wrecked a run | `8bd20f9` |
| 2026-10-30 | `settle()` grace + quiet window on a monotonic clock (classic typed into a control the Category change was replacing); autocomplete waits for suggestions before Enter; 60 s form-open wait → **Model scores PASS ×6 both UIs**, shown raw and headed in a plain PowerShell window | `071c4aa`, `033745f` |

## 5. What the lifecycle checks (execution order) — `tests/form-lifecycle.spec.ts`

One test per lifecycle per UI (`add [story] → edit [story] → delete [story]`), serial, no retries, 10-min cap.
Three scorecards (Add / Edit / Delete story). Markers: `CHKTEST <base36 ts>`, `… edited`; `{digits}` for phones.

0. **Page + baseline** — open record page by URL (page id + record id + tab id), activate tab, visible section,
   `stableRowCount()` (empty list allowed), leftover-row scan, console mark. *Timing lap.*
1. **Add: open** — via section-header button or Add ▾ menu (placement-aware); title must equal spec FormHeader;
   `recordOpenCalls`: every call in order, `getPage*SectionAction actionId → 200` (+contextRecordId, pageRecordId,
   sectionId, tabId), `createDataFormSession dataFormInstanceId → 200` (+contextRecordId, recordId), action-vs-session
   id agreement, normalised request/response JSON stored, duplicate-call WARN; **custom-JS scan** of classic form HTML
   (new UI: remote module name); **field inventory** (ordered labels/types/required), required markers.
2. **Empty save** — seeded if the required field has no DOM marker; propagation checkboxes unchecked before every
   save; must be rejected: dialog stays open + error, required fields flagged, messages stored, round-trip =
   client-side / server-side (`confirmFormSession 400`) / field-level (classic on-blur modal), nothing saved
   (auto-cleanup + FAIL if accepted).
3. **Invalid-value save** — same routine with `invalid` values.
4. **Keyboard-only fill + Save** — Tab/type/Space/Arrow/Enter only; waits for autocomplete suggestions; recovers
   from focus→body (WARN) and from the dialog not taking focus (WARN); Save via Enter; PASS only if the dialog
   closed. Falls back to pointer so the lifecycle continues. Then `verifySaved`: dialog closed,
   `confirmFormSession → 200` + request/response bodies, data-list reload, marker row visible, row count = baseline+1.
5. **Edit** — re-resolve marker row → context menu → Edit; `recordOpenCalls`; custom-JS; inventory; **round-trip
   pre-fill check** (proof it is our row — otherwise Edit save is BLOCKED); keyboard fill with `editFill`; `verifySaved`.
6. **Delete** — row menu → Delete; prompt text must equal spec; CSS presence guard; **accept** (the only "Yes" ever
   clicked); mutating call → 200; **recordOperationId on prompt/perform must equal the spec's**; perform request /
   response stored; row gone.
7. **Integrity** — row count back to baseline, no run-token rows anywhere; console delta (probe-provoked 4xx excluded).
8. `finally` — cleanup sweep (marker, editMarker, bare token ×3 attempts), `network-calls.txt`, per-phase **timing**
   rows, `finish()` on all three scorecards (any FAIL fails the test; BLOCKED = skip with reason).

**Comparison** (`src/report/compare.ts`, runs in the reporter after both UIs finish): field count/set/order/required/
types/tabs · validation flagged fields / wording / where it runs · per-phase service-call sets, repeats, per-call id
equality (paired by form/action/record-op id; each UI's own `recordid` excluded) · per-field call sets · normalised
payload diffs (empty bodies = MATCH) · **Custom JS → SKY UX implementation** verdict · timing per phase · tab stops.

## 6. Test records & identifiers (UAT `5740ux`)

| Use | GUID | Notes |
|---|---|---|
| Constituent Eric A. Adamson | `389b82ec-c3e6-47b3-829e-11358a842137` | Wealth and Ratings page `a6c2fffb-2df0-44c9-8238-2ae74443f1de`, tab Model Scores `1d27a18e…`, section `72c19d9c…`, data list `d7a0cadb…` |
| Relationship Eric ↔ Anne Adamson | `970a952b-5838-46ca-a3a6-2385459947df` | Contact-information pages (page `d82c4e5c…`); Anne = Spouse tab |
| Payment rev-10001863 (Lockbox) | `ef235396-9136-4272-ad44-edbe0f00c034` | negative record = pledge `4469da57…` |
| Model-scores forms | Add `77e2beb6-b3c9-4c24-a665-3b48a6e3a559` · Edit `06a16a9c-832a-4b9a-928e-96d355737cde` · Delete record op `01791462-7b5f-4a4c-8c19-d818d129dd3a` | only category on UAT: `PlannedGivingLikelihood`; Value = free text (STRINGVALUE, max 250) |
| Email forms | Add session form `adc0ddba…`, Delete record op `2a7de962-ceae-44a2-9f5d-c064096433be` | `contact-information.ts` |

## 7. Measured timings (realistic, include the framework's own waits)

| Lifecycle | Classic | New UI | Notes |
|---|---|---|---|
| Email (10-28 17:48) | 62.3 s | 115.2 s | Add 25.5/50.0 · Edit 14.6/33.5 · Delete 6.4/14.3; new-UI gap = grid refetch after save + form-module download |
| Model scores (10-30 12:35, headed) | 79.6 s | 93.2 s | page load 16.5/16.6 · Add open 4.4/5.9 · probes 8.8/13.4 · fill+save 21.8/17.9 · Edit 14.3/25.6 · Delete 9.1/8.3 |
| Whole command | ≈ 4 min | | sign-in check ~35 s + classic + new UI + render; **+1–3 min when a human must complete SSO** (session idles out after ~1 h) |
| Generator | 13–30 s | | indexing 15,190 spec XMLs; ADO call ~1 s |

UAT speed varies a lot: classic page load was 16 s at 12:35 and 67 s at 11:26 the same day.

## 8. Hard-won quirks (each cost a failed run — keep them)

- **`Run-FormLifecycle.ps1` must stay UTF-8 *with BOM*** — PS 5.1 reads BOM-less files as ANSI; the `—` becomes a quote → parse error.
- **PS 5.1 + `$ErrorActionPreference='Stop'` + native stderr** = terminating error with an empty message; all `npx/npm` go through `Invoke-Native`. Do not pass a literal `--` in an argument array to `tsx`.
- **`Read-Host` on non-interactive stdin returns `$null`; `$null -notmatch` is falsy** → prompts must fail closed.
- **Chrome/Edge 156+ relaunch de-elevated from an admin shell** → `--do-not-de-elevate` in `launchOptions` (also in `~/.copilot/playwright-mcp-config.json`).
- **Blackbaud ID provider picker** ("Sign in or sign up") has no textbox — detect by text (loose regex; anchored `getByText(/^…$/)` never matches) so headless gives up in ~20 s and the headed window opens.
- **Fresh clone**: auth project needs an explicit empty `storageState`, else ENOENT on `.auth/state.json`.
- **`settle()` needs grace + quiet** (400/300 ms, monotonic clock): ExtJS commits a field on blur via a deferred handler; choosing *Category* rebuilds *Value* a beat later.
- **Autocomplete**: never press Enter before a suggestion is visible — typed text passes client validation and the server answers `Required field missing: Category`.
- **Classic validates dates on blur with a modal** ("… is not a valid value for Start date") → recorded as field-level rejection, Save not attempted.
- **An Add action never acts on a row** — generator places `ShowAddDataForm` on the section header (or Add ▾ menu when grouped).
- **Empty data list = BLOCKED precondition**, never FAIL; BLOCKED = Playwright skip with reason, no retry.
- **Machine clock**: W32Time service is *stopped* on Akshat's machine; the clock jumped a day on 10-28 and corrupted a run. Framework loops now use `performance.now()`; auth/keyboard loops still partly `Date.now()`.
- `tsx` + `page.evaluate` → `ReferenceError: __name` unless an init script shims it (probe scripts only).
- Mermaid labels: `&lt;x&gt;` gets stripped — use `{x}`; "actual size" must pin width/height to the viewBox.

## 9. Product findings surfaced (none filed as bugs yet)

| Area | Finding | UI |
|---|---|---|
| Address (Sep) | saves with **no street** (no "required" marker on Address; new UI marks Country) | both |
| Address (Sep) | classic saves with an **invalid seasonal End date** | classic |
| Validation | classic validates **server-side** (`confirmFormSession 400`, first error only) vs new UI **client-side** (all errors + stale "required") | both |
| Context ids | Contact information: `contextRecordId` = constituent in classic vs relationship in new UI; new UI passes relationship id on Edit `createDataFormSession` | both |
| Extra calls | new UI fetches the form remote module 4×/open + extra `closeFormSession`; classic extra view-form session + `simpleDataListLoad` on row expand; classic `getFieldImage ×4` on Model-scores Add | both |
| A11y | new-UI delete prompts focus **Delete** by default; classic CLR address delete focuses Yes; classic dialogs lack `role=dialog`; classic phone time inputs placeholder-only labels | both |
| A11y (Model scores) | choosing **Category drops keyboard focus to `<body>`** (both UIs, intermittent in new UI); **classic Edit dialog opens without taking focus** (3 Tabs to reach it) | both |
| Validation (Model scores) | classic: date rejected on blur with a modal; new UI: inline + stale "Start date is required" | both |
| Story metadata | 4017421 says "UI Platform: WebShell only" — stale, the new UI has the action | — |
| Data | "Copy address to household and members" was checked by default → 20 test addresses copied to the spouse in Sep (cleaned); framework now unchecks propagation options before every save | both |

## 10. Open items / next steps

- [ ] Decide on `component-parity-check` vs `backlog/safe-mode` overlap with Lakshmi (sections/tabs coverage).
- [ ] File the product findings above (bug-creator; parent 3874796; tag CRM - Triad).
- [ ] Spouse-tab lifecycles: review generated TODOs in `contact-information-spouse.ts`, then run.
- [ ] Remaining `Date.now()` loops → `performance.now()` (auth setup, keyboard walker); start W32Time + `w32tm /resync`.
- [ ] `Clean-Results.ps1` / `-Clean` switch (≈400 MB of result folders on disk).
- [ ] Optional: a `records.json` (record type → known UAT record) so `-Record` becomes optional; `trace: 'on'` for passing runs.
- [ ] Post ADO comments from `results-*/ado/<story>.html` on 4017421/22/23 when Akshat is ready (he has said "not yet" for earlier batches).
- [ ] Story 4106182: link the repo? (Akshat said **no** on 10-27 — do not add without asking.)

## 11. How to resume

```powershell
cd C:\Projects\crm-testing-framework\form-lifecycle-check
npm install                                     # only on a fresh clone
$env:ADO_PAT = '<pat>'                          # only when generating configs from stories

# Existing config, both UIs, watch it happen, open the report at the end
.\Run-FormLifecycle.ps1 -Feature wealth-and-ratings-page-model-scores-and-ratings -Headed -Open

# New stories → config (then review lifecycle TODOs!) → run
.\Run-FormLifecycle.ps1 -Stories <id,id,…> -Record <guid> -RecordLabel "…" -Force -GenerateOnly
.\Run-FormLifecycle.ps1 -Feature <generated-key> -Open

# Evidence
results-<suffix>\summary.md · results-<suffix>\ado\<story>.html · npx playwright show-report playwright-report-<suffix>
```

A Chrome window will appear if the saved session expired — complete SSO there (4-min window).

## 12. Folder guide for this `context/` directory

| Folder | Content |
|---|---|
| `daily-notes/` | Akshat's daily notes for 10-26 / 27 / 28 / 30 in full; `extracts/` = framework-related sections of 30 other days (Apr–Oct) |
| `run-reports/` | The 2026-10-27 field-test report (5 attempts, 8 issues, timings) and the millisecond-stamped run logs |
| `evidence/` | `summary.md` + `results.json` + `ado/*.html` (+ small HTML report) of **all 13 runs** since Sep 7 — see its README |
| `probes/` | Aug-25 classic DOM snapshots of the Lockbox tab / edit form that the classic driver was derived from |
| `session-history/` | The 59 Copilot checkpoints of the session that built this (manual testing era → framework era) + index |
