<overview>
Akshat is verifying ADO stories for BBCRM UI Model conversions using Playwright MCP browser automation against classic UI (crm5740ux UAT webshell) and new UI (app.blackbaud.com SKY shell). Current task: test ALL 7 child stories of feature **3968343 "Tab - Activity"** (RevenueTransactionPage) against their checklists in BOTH UIs with explicit per-item PASS/FAIL ("If it's failing on any of the checklisted things show a proper fail on it"). Classic UI passive testing is complete and passing; user approved mutating the $0 UAT recurring gift to positively test "Undo skip" and "Manage write-offs". Currently stuck: two attempts to save the Skip installment form have failed to commit — the second attempt filled the reason combo via real keyboard events but the synthetic-JS Save click produced no network save call.
</overview>

<history>
1. (Prior segments) Stories 3968323, 3968317, 3968422 fully verified with reports; PM comment posted on 3968422. Feature 3968343 children (3968344-3968350) identified, checklists extracted, specs verified against RevenueTransaction.Page.xml lines 122-215. Classic UI passive tests all PASS: Tab visibility (RG positive + payment negative), section grid, row-level action visibility on future/past-due installments. User approved reversible mutations (skip→undo, write-off→remove).

2. Resumed from blocked state (Skip dialog open, validation error, synthetic combo selection not committing)
   - Searched for error dialog — gone; discovered prior window-visibility check was flawed (ExtJS uses `visibility:hidden`, not just display/offsetParent)
   - Re-scanned with getComputedStyle: no dialogs open; grid had re-rendered with I:-prefixed rows, all 10 installments still "Expected" — first save never committed
   - Noted grid now shows Installment 10 too; installments 9 AND 10 both show HIDESKIP=No in fresh render

3. Retry skip flow (attempt 2)
   - Selected installment 9 row (content match 'Installment 9 - Expected' + '8/3/2026') via synthetic events — worked
   - Clicked "Skip installment" toolbar button (visible+enabled) via synthetic events — dialog opened (network: getPageListBuilderSectionAction actionId=3ee25901 confirms spec action ID)
   - Used playwright-browser_find → got real ref f82e2458 for "Choose a reason code for skip:" textbox
   - Real Playwright click on textbox → ArrowDown (list opened, blank selected) → verified list items ["", "test - testd"] → ArrowDown → Enter
   - Verified input state: SKIPPEDINSTALLMENTS=1, SKIPREASONID displays "test - testd", Save/Cancel present
   - Clicked Save via **synthetic JS events** → dialog closed, no error, but NO Skipped row appeared
   - Reloaded page → all 10 installments still "Expected" — save failed silently again
   - Checked network log: two getPageListBuilderSectionAction (dialog opens) but **zero save/formSave POST calls** — the synthetic Save click never fired a network request
</history>

<work_done>
Completed previously (classic UI evidence for final report):
- 3968344 Tab: PASS (visible+default on RG; absent on payment record — negative confirmed)
- 3968345 Section grid: PASS (renders, correct data)
- 3968346 Skip: PASS (visible+enabled only on HIDESKIP=No row; form opens per spec; network actionId=3ee25901 matches spec)
- 3968347 Undo skip: hidden on all STATUSCODE=0 rows (consistent); positive test NOT YET achieved
- 3968348 Write-off installments: PASS (toolbar, visible, disabled per PASTDUEBYDATE=0)
- 3968349 Add a write-off: PASS (visible past-due only)
- 3968350 Manage write-offs: hidden everywhere (no write-off rows); positive test NOT YET achieved

This segment:
- [x] Corrected window-visibility scan pattern (getComputedStyle-based)
- [x] Combo value selection NOW WORKS: real click on input ref + ArrowDown×2 + Enter committed display value
- [x] Confirmed Skip dialog fetch = actionId 3ee25901 (network evidence for 3968346)
- [ ] FAILED ×2: committing the skip save — synthetic JS click on dialog Save button fires no network call
- [ ] Undo skip positive test (blocked by save)
- [ ] Add/Manage write-offs positive test (blocked by same save pattern)
- [ ] New UI: all 7 stories untested
- [ ] Final per-story per-checklist-item PASS/FAIL report
- [ ] Housekeeping: daily notes (2026-07-15.md), ADO state updates 3968422/3968323→Resolved pending, $25 test payment fate

Current browser state: RG Activity tab loaded, fresh page (post-reload), no dialogs open, no row selected.
</work_done>

<technical_details>
**CRITICAL LESSON (2 failed saves)**: Synthetic JS MouseEvents on the dialog's Save button do NOT fire ExtJS form submit — no network POST occurs even though the dialog appears to close. Toolbar buttons (Skip installment) DO respond to synthetic events, but dialog footer buttons apparently don't. **NEXT ATTEMPT MUST use real Playwright click on Save**: `playwright-browser_find` with regex /^Save$/ may fail (buttons not in a11y tree as "Save" text?) — if find fails, get the button's bounding box via evaluate and use real coordinate click, or find the button element ref via browser_snapshot of the dialog area.

**Working combo commit recipe (proven)**: browser_find the combo textbox → real browser_click on ref → press_key ArrowDown (opens list) → ArrowDown to move to item → Enter. Verify via input `.value` scan.

**Window visibility check (corrected)**: use `getComputedStyle(w)` — `display !== 'none' && visibility === 'visible'`. offsetParent and x-hide-display checks give wrong results for ExtJS windows.

**Grid re-render behavior**: after dialog open/close cycles, grid re-renders — M: prefixed rows become I: prefixed (installments), A: = amendment. Cell layout for I: rows: [GUID, I:GUID, STATUSCODE, seq#, HIDESKIP Yes/No, collectionGUID, installment#, "Installment N - Status", date, amounts]. Fresh render showed HIDESKIP=No on BOTH installments 9 and 10 (previously only 9). Always re-locate rows by content match, never index.

**Network evidence patterns (classic)**: Activity tab = tabId 44111e42-8c9c-4d5a-b486-e8a23f5c06a5, section = 37062b93-d5a3-478c-a29a-87374cf95053; action evaluation = `evaluateListBuilderSectionActions`; dialog fetch = `getPageListBuilderSectionAction&actionId=...`. Skip action confirmed = 3ee25901-c599-4966-bef2-d6f984c58441. No save POST appeared in WebShellService filter — a successful save should show as another WebShellService.ashx POST (watch for it to confirm commit).

**Skip form spec**: SKIPREASONID required; UAT code table has one entry "test - testd"; skip sets balance→0, RG status→Held; max 12 consecutive skips. After skip, RGISOPEN may flip false hiding Skip/Write-off toolbar actions (spec Visible=RGISOPEN); Undo skip Visible = `STATUSCODE=3 AndAlso DATE>=DateAdd(Day,-5,Now.Date)` (no RGISOPEN dependency).

**Feature 3968343 spec conditions (= XML lines 122-215)**:
- 3968344 Tab: Visible=`ISRECURRINGGIFT`
- 3968345 grid: ListBuilder QueryViewID=c84219c7-05bf-4379-a132-501744c11489
- 3968346 Skip `3EE25901`: Visible=`RGISOPEN AndAlso Not HIDESKIP AndAlso SPONSORSHIPID Is Nothing`, Enabled=`Not ISPENDING`, AddForm 7489a82b, context `REVENUEID|DATE(10)|ID`
- 3968347 Undo skip `3A26B723`: RecordOperation 091bc2db-60e5-420b-8ca0-d45f6ffc701b
- 3968348 Write-off installments `DA65F5EF`: Visible=`RGISOPEN`, Enabled=`Not ISPENDING AndAlso PASTDUEBYDATE>0`, AddForm b29bfc1b
- 3968349 Add a write-off `8E8601D4`: Visible=`RGISOPEN AndAlso (STATUSCODE=1 OrElse (STATUSCODE=0 AndAlso DATE<=Now.Date))`, AddForm 3396b73a, context `DETAILID|INSTALLMENTNUMBER`
- 3968350 Manage write-offs `149212A5`: Visible=`WRITEOFFTYPECODE=0`, EditForm 901112ff, context `ID|INSTALLMENTNUMBER`
- STATUSCODE: 0=Expected, 3=Skipped. WRITEOFFTYPECODE=0 → row HAS write-off.

**Records**: RG `5a534499-3be9-41ac-91b7-871ecff83b6a` ($0 monthly; inst 9=8/3/2026, inst 8=7/3/2026 past due); negative payment `db7a0788-b90f-4f75-aa6b-9b65fb79005b`.
**URLs**: classic `...webshellpage.aspx?databaseName=5740ux#pageType=p&pageId=387f861b-6c03-486c-9ff5-9cc5bb7a5275&recordId={ID}` (hash nav needs `window.location.reload()`); new UI `https://app.blackbaud.com/infinity/ecrm/pages/387f861b-6c03-486c-9ff5-9cc5bb7a5275/records/{ID}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`

**Working JS scan patterns (recurse iframes, try/catch)**:
- Buttons: `table.x-btn button`; disabled=closest table x-item-disabled; hidden=closest .x-hide-display
- Row click: dispatch mousedown/mouseup/click on `.x-grid3-cell-inner` of content-matched row (works)
- Toolbar button click: same 3-event dispatch on button element (works)
- Dialog inputs: visible windows → `input[type=text]` with offsetParent; combo input id ends `_value`
- Combo list: `.x-combo-list` / `.x-combo-list-item`, selected class x-combo-selected

**Env quirks**: date now 2026-07-15 (Wed); SSO expired twice, user signs in manually; sessionStart POSTs appear after reloads (auto-renewal); refs regenerate after nav; snapshots >20KB → temp files in `.playwright-mcp\`; ~40 console errors baseline; no UAT SQL access; ADO MCP TLS errors — retry once; ADO mention HTML `<a href="#" data-vss-mention="version:2.0,{id}">@Name</a>`, Deepinder Kaur=598fdf7d-bd92-6ec4-9d51-c4ea0a19c7c3. Sprint B5S2 (Jul 06-19).
</technical_details>

<important_files>
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml`
  - Source of truth for feature 3968343; Activity tab spec lines 122-215 (tab 122, section 125, listbuilder 126-146, Skip 148, Undo 159, Write-off installments 170, Add write-off 181, Manage write-offs 191)
- `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-15.md`
  - Date rolled over — check existence before appending results (2026-07-14.md exists)
- Session SQL todos: spec-verify-activity(done), find-rg-record(in_progress), classic-activity-test(in_progress), newui-activity-test(pending), report-activity(pending)
- `.playwright-mcp\` temp folder — snapshots/console logs; grep rather than full-read
</important_files>

<next_steps>
IMMEDIATE — third skip attempt with REAL Save click:
1. Select installment 9 row (content match, synthetic click OK) → click "Skip installment" toolbar button (synthetic OK) → wait 2s
2. Combo: browser_find "Choose a reason code" → real click ref → ArrowDown, ArrowDown, Enter (proven recipe)
3. **Save via REAL interaction**: try browser_find /Save/ for a ref; if not in a11y tree, take dialog-scoped snapshot or evaluate button bounding box and click coordinates. After clicking, immediately check network for a new WebShellService POST (save action) to confirm commit
4. If real Save click still fails: STOP mutation attempts, document that positive-path testing couldn't be automated (ask user to click Save manually or accept hidden-state consistency as evidence)
5. On success: verify installment 9 row "Skipped" (STATUSCODE=3), RG status→Held; select skipped row → verify **Undo skip VISIBLE** (3968347 positive); click Undo skip (confirmation dialog) → verify restore (Expected, Active)
6. Installment 8: Add a write-off → save ($0) → verify **Manage write-offs VISIBLE** (3968350 positive) → open form → delete write-off → verify restored
7. New UI testing: both records via app.blackbaud.com URLs; verify tab presence/absence, grid render, row-action visibility per row states (capture evaluateDataFormSectionActions/evaluateListBuilderSectionActions network evidence); repeat row selections incl. mutations if feasible
8. Final report: per-story (3968344-3968350) per-checklist-item PASS/FAIL table with explicit FAILs where applicable
9. Housekeeping: append results to daily notes 2026-07-15.md (create if missing); pending ADO state updates 3968422/3968323→Resolved; $25 test payment keep/delete decision
</next_steps>