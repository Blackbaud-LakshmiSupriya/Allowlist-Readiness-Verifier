<overview>
Akshat is verifying ADO stories for BBCRM UI Model conversions using Playwright MCP browser automation against classic UI (crm5740ux UAT webshell) and new UI (app.blackbaud.com SKY shell). Current task: test ALL 7 child stories of feature **3968343 "Tab - Activity"** (RevenueTransactionPage) against their checklists in BOTH UIs with explicit per-item PASS/FAIL ("If it's failing on any of the checklisted things show a proper fail on it"). Classic UI passive testing is complete and passing. User approved mutating the $0 UAT recurring gift (skip→undo skip, write-off→remove) to positively test "Undo skip" and "Manage write-offs". Currently mid-investigation: a Skip installment save (attempt 3, via REAL Playwright click) returned success with a created record ID, yet the grid still shows installment 9 as "Expected" — about to parse grid response 1315 to determine what the save actually did.
</overview>

<history>
1. (Prior segments) Stories 3968323, 3968317, 3968422 fully verified with reports; PM comment posted on 3968422 tagging Deepinder. Feature 3968343 children (3968344-3968350) identified, checklists extracted, specs verified against RevenueTransaction.Page.xml lines 122-215. Classic UI passive tests all PASS: Tab visibility (RG positive + payment negative), section grid render, row-level action visibility on future/past-due installments. User approved reversible mutations.

2. Skip installment save attempts 1 & 2 appeared to fail silently (dialog closed, no Skipped row). This segment diagnosed why:
   - Searched ALL network requests (not just WebShellService filter) — discovered saves go through **UIModelingService.ashx**, not WebShellService
   - Found attempt 1: confirmFormSession 400 fault (missing reason) → updateField SKIPREASONID → confirmFormSession **200 OK** (request 956)
   - Found attempt 2: updateField SKIPREASONID → confirmFormSession **200 OK** (request 981)
   - Both "failed" attempts actually posted confirms that returned 200 — but grid server data (request 1118 response parsed via PowerShell) still showed all 11 rows STATUSCODE=0 (Expected), so no skip persisted

3. Skip attempt 3 with real Playwright interactions end-to-end:
   - Selected installment 9 row (synthetic click, works) → clicked "Skip installment" toolbar button (synthetic, works) → dialog opened
   - Filled combo via proven recipe: browser_find "Choose a reason code" → real click on ref f89e1329 → ArrowDown ×2 → Enter
   - Found Save button via browser_find text "Save" (regex /^Save$/ finds nothing; plain text search works) → button ref f89e1422 → **real Playwright click**
   - Network showed proper flow this time: confirmFormSession 200 (request 1178) + closeFormSession ×2 (1179, 1180) + grid refresh (1185)
   - **Response body of 1178: `{"formUpdateResult":{"modelUpdateResults":[]},"id":"86FD9EC5-6D20-4415-9BCD-5687C3461AD1"}`** — save succeeded, record created
   - BUT: grid still shows "Installment 9 - Expected" even after full page reload (fresh ListBuilder fetch 1315). No "Skipped" row anywhere. Investigating what record 86FD9EC5 actually is — was about to parse grid response 1315 full column data
</history>

<work_done>
Classic UI evidence gathered (for final report):
- 3968344 Tab: PASS (visible+default on RG; absent on payment — negative confirmed)
- 3968345 Section grid: PASS (renders, correct data, QueryViewID c84219c7 confirmed in fetches)
- 3968346 Skip installment: PASS visibility/enablement per row states; form opens (actionId 3ee25901, AddForm dataFormInstanceId 7489a82b confirmed in createDataFormSession); save now confirmed to POST successfully
- 3968347 Undo skip: hidden on all STATUSCODE=0 rows (consistent w/ spec); positive test STILL not achieved (no Skipped row exists yet)
- 3968348 Write-off installments: PASS (toolbar, visible, disabled per PASTDUEBYDATE=0)
- 3968349 Add a write-off: PASS (visible on past-due rows only)
- 3968350 Manage write-offs: hidden everywhere (no write-off rows); positive test not achieved

This segment:
- [x] Root-caused "silent save failures": saves DO fire via UIModelingService.ashx confirmFormSession; attempts 1 & 2 actually returned 200
- [x] Attempt 3 save confirmed successful server-side: created record ID 86FD9EC5-6D20-4415-9BCD-5687C3461AD1
- [ ] MYSTERY UNRESOLVED: 1-3 successful skip saves but installment 9 (and all rows) still STATUSCODE=0 "Expected" after reload; no Skipped row in grid. Possible: skip creates a separate record type not shown as status change; skip applied to a different installment; or $0 installments no-op. NEXT: parse grid response 1315 all columns; possibly re-open Skip dialog to check remaining-skips counter, or check RG status (Held?)
- [ ] Undo skip positive test (blocked on finding a Skipped row)
- [ ] Add/Manage write-offs positive test (not started; use real-click recipe on installment 8 past-due row)
- [ ] New UI: all 7 stories untested
- [ ] Final per-story per-checklist-item PASS/FAIL report
- [ ] Housekeeping: daily notes 2026-07-15.md (create/append), ADO state updates 3968422/3968323→Resolved pending, $25 test payment fate

Browser state: classic RG Activity tab freshly reloaded, no dialogs, no row selected. Possibly up to 3 skip records created on this UAT RG (record IDs unknown except 86FD9EC5) — may need cleanup/undo once visible.
</work_done>

<technical_details>
**SAVE MECHANICS SOLVED (critical)**: UIModel dialog saves = POST `UIModelingService.ashx?action=confirmFormSession&formSessionId=...`. My earlier network filter (WebShellService only) missed them entirely — always filter `ashx` broadly. Flow: createDataFormSession (dataFormInstanceId=7489a82b for skip form, contextRecordId=`REVENUEID|2026-08-03|installmentGUID` pipe-delimited) → updateField (fieldId=SKIPREASONID) → confirmFormSession → closeFormSession(canceling=true for parent sessions) → RefreshPage triggers WebShellListBuilderService grid re-fetch. Success response: `{"formUpdateResult":{...},"id":"<new record GUID>"}`. Validation failure = 400 with fault.

**Real vs synthetic clicks**: toolbar buttons + grid row cells respond to synthetic 3-event dispatch (mousedown/mouseup/click). Dialog combo + Save button need REAL Playwright interactions. Save button IS in a11y tree but only findable via `browser_find` with plain text "Save" (regex /^Save$/ returns nothing). Combo recipe (proven ×2): find combo textbox by label text → real click ref → ArrowDown (opens list) → ArrowDown (select item) → Enter (commit). Note: Enter in combo does NOT auto-submit dialog.

**UNRESOLVED MYSTERY**: 3 confirmFormSession 200s (requests 956, 981, 1178 — bodies of first two no longer retrievable, 1178 returned created id 86FD9EC5-6D20-4415-9BCD-5687C3461AD1) yet grid after full reload shows all installments STATUSCODE=0 "Expected", no Skipped row, no new rows (11 rows: installments 1-10 + "Added" STATUS=99 amendment row). Hypotheses untested: (a) skip record is a separate entity affecting future/regenerated installments only; (b) $0 RG skip no-ops on display; (c) skip applied elsewhere. Skip form defaulted "Total number of installments to skip: 1" with context date 2026-08-03 (installment 9).

**Grid row cell layout** (I: rows, textContent concatenation): `GUID, I:GUID, STATUSCODE, seq#, HIDESKIP(Yes/No), collectionGUID, installment#, "Installment N - Status", date, amounts`. A: prefix = amendment row (STATUS=99 "Added"). Fresh render: installments 9 AND 10 have HIDESKIP=No; 1-8 Yes. STATUSCODE: 0=Expected, 3=Skipped, 99=Added-amendment.

**Grid server data check**: ListBuilder POST filter `WebShellListBuilderService.*c84219c7`; latest = request 1315 (post-reload, unparsed). Response JSON has `.rows[].values[]` array — parse with PowerShell ConvertFrom-Json; values[2]=STATUSCODE, values[4]=HIDESKIP, values[7]=label, values[12]=writeoff-related. Tool saves response bodies to `C:\Users\Akshat.Dalmia\.copilot\<filename>` when filename param given (NOT cwd, NOT .playwright-mcp). Older request bodies become unretrievable (empty output) after enough traffic.

**Network evidence patterns (classic)**: Activity tab tabId=44111e42-8c9c-4d5a-b486-e8a23f5c06a5, sectionId=37062b93-d5a3-478c-a29a-87374cf95053; dialog open = `getPageListBuilderSectionAction&actionId=...`; Skip action = 3ee25901-c599-4966-bef2-d6f984c58441; grid QueryViewID = c84219c7-05bf-4379-a132-501744c11489.

**Feature 3968343 spec conditions (RevenueTransaction.Page.xml lines 122-215)**:
- 3968344 Tab: Visible=`ISRECURRINGGIFT`
- 3968345 grid: ListBuilder QueryViewID c84219c7
- 3968346 Skip `3EE25901`: Visible=`RGISOPEN AndAlso Not HIDESKIP AndAlso SPONSORSHIPID Is Nothing`, Enabled=`Not ISPENDING`, AddForm 7489a82b, context `REVENUEID|DATE(10)|ID`
- 3968347 Undo skip `3A26B723`: Visible=`STATUSCODE=3 AndAlso DATE>=DateAdd(Day,-5,Now.Date)`, RecordOperation 091bc2db-60e5-420b-8ca0-d45f6ffc701b
- 3968348 Write-off installments `DA65F5EF`: Visible=`RGISOPEN`, Enabled=`Not ISPENDING AndAlso PASTDUEBYDATE>0`, AddForm b29bfc1b
- 3968349 Add a write-off `8E8601D4`: Visible=`RGISOPEN AndAlso (STATUSCODE=1 OrElse (STATUSCODE=0 AndAlso DATE<=Now.Date))`, AddForm 3396b73a, context `DETAILID|INSTALLMENTNUMBER`
- 3968350 Manage write-offs `149212A5`: Visible=`WRITEOFFTYPECODE=0`, EditForm 901112ff, context `ID|INSTALLMENTNUMBER`

**Records**: RG `5a534499-3be9-41ac-91b7-871ecff83b6a` ($0 monthly, started 12/3/2025; inst 9 GUID 56a2ccb6-a673-4a81-8bee-8530dfc111d1 date 8/3/2026; inst 8 e601bb9e... 7/3/2026 past-due; inst 10 ff5646ee... 9/3/2026). Negative-test payment `db7a0788-b90f-4f75-aa6b-9b65fb79005b`. Skip reason code table has single entry "test - testd".
**URLs**: classic `...webshellpage.aspx?databaseName=5740ux#pageType=p&pageId=387f861b-6c03-486c-9ff5-9cc5bb7a5275&recordId={ID}` (hash nav needs `window.location.reload()`); new UI `https://app.blackbaud.com/infinity/ecrm/pages/387f861b-6c03-486c-9ff5-9cc5bb7a5275/records/{ID}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`

**Working JS scan patterns (recurse iframes, try/catch each)**: buttons `table.x-btn button` (disabled=closest table x-item-disabled, hidden=closest .x-hide-display); row click = 3-event dispatch on `.x-grid3-cell-inner` of content-matched row; window visibility = `getComputedStyle`: display!=='none' && visibility==='visible' (offsetParent checks unreliable for ExtJS).

**Env quirks**: date 2026-07-15 (Wed), sprint B5S2 (Jul 06-19); SSO expired twice — user signs in manually; refs regenerate after nav (f89e... prefix current); snapshots >20KB auto-save to `.playwright-mcp\`; ~41-44 console errors baseline (ignore); no UAT SQL access; ADO MCP TLS errors — retry once; ADO mention HTML `<a href="#" data-vss-mention="version:2.0,{id}">@Name</a>`, Deepinder Kaur=598fdf7d-bd92-6ec4-9d51-c4ea0a19c7c3.
</technical_details>

<important_files>
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml`
  - Source of truth for feature 3968343; Activity tab spec lines 122-215 (tab 122, section 125, listbuilder 126-146, Skip 148, Undo 159, Write-off installments 170, Add write-off 181, Manage write-offs 191)
- `C:\Users\Akshat.Dalmia\.copilot\grid-rows-latest.json`
  - Parsed grid server data (request 1118, pre-attempt-3); shows column layout for .rows[].values[]
- `C:\Users\Akshat.Dalmia\.copilot\confirm1178.json`
  - Proof of successful skip save: `{"formUpdateResult":...,"id":"86FD9EC5-6D20-4415-9BCD-5687C3461AD1"}`
- `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-15.md`
  - Date rolled over — check existence before appending results (2026-07-14.md exists)
- Session SQL todos: spec-verify-activity(done), find-rg-record(in_progress), classic-activity-test(in_progress), newui-activity-test(pending), report-activity(pending)
- `.playwright-mcp\` temp folder — snapshots/console logs; grep rather than full-read
</important_files>

<next_steps>
IMMEDIATE — resolve the skip mystery:
1. Parse grid response 1315 (save via `playwright-browser_network_request` filename param → lands in `C:\Users\Akshat.Dalmia\.copilot\`) — dump ALL values per row incl. writeoff/skip columns, not just [2],[4],[7]
2. Check RG summary/status on page (did RG flip to Held?) and re-open Skip dialog to check "(Recurring gifts can skip a maximum of 12 consecutive installments)" remaining counter, or check installment 9 date-range interpretation — determine what record 86FD9EC5 is. Cancel dialog after inspecting (real Cancel click or Escape)
3. If skip genuinely doesn't mark rows Skipped on $0 RG: document honestly as "automation could not produce a Skipped row; Undo skip positive path untestable in UAT" and mark 3968347 checklist items accordingly (visibility-consistency evidence only) — ask user whether to proceed or manually intervene
4. If Skipped row appears: verify Undo skip VISIBLE on it (3968347 positive), execute undo (RecordOperation confirmation dialog — real click OK button), verify restore
5. Write-off positive path on installment 8 (past-due): Add a write-off ($0) → save via REAL click recipe → verify Manage write-offs VISIBLE (3968350 positive) → open Manage form → delete write-off → restore. Cleanup any leftover skip records (up to 3 may exist from attempts 956/981/1178)
6. New UI testing (both records via app.blackbaud.com URLs): tab presence/absence, grid render, row-action visibility per row states; capture evaluateListBuilderSectionActions network evidence
7. Final report: per-story (3968344-3968350) per-checklist-item PASS/FAIL table with explicit FAILs
8. Housekeeping: append results to daily notes 2026-07-15.md; pending ADO updates 3968422/3968323→Resolved; $25 test payment decision
</next_steps>