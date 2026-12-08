<overview>
Akshat is verifying ADO stories for BBCRM UI Model conversions using Playwright MCP browser automation against classic UI (crm5740ux UAT webshell) and new UI (app.blackbaud.com SKY shell). Current task: test ALL 7 child stories of feature **3968343 "Tab - Activity"** (RevenueTransactionPage) against their checklists in BOTH UIs with explicit per-item PASS/FAIL ("If it's failing on any of the checklisted things show a proper fail on it"). Classic UI passive testing is complete and passing; user approved mutating the $0 UAT recurring gift to positively test "Undo skip" and "Manage write-offs" (skip→undo, add write-off→remove). Currently blocked mid-mutation: the Skip installment dialog's required reason-code combo won't commit its value via synthetic JS events.
</overview>

<history>
1. (Prior segments) Stories 3968323, 3968317, 3968422 fully verified with reports; PM comment posted on 3968422. Feature 3968343 children (3968344-3968350) identified, checklists extracted, specs verified against RevenueTransaction.Page.xml lines 122-215 (exact match). RG test record found. Classic UI: Tab PASS, Section grid PASS, row-1 (future installment) action states all spec-conformant.

2. Continued classic UI testing of feature 3968343 (this segment)
   - Re-scanned actions after prior "row 2" click — unchanged; discovered the click hit a duplicate/frozen ExtJS render row, not installment 8
   - Grid scan revealed split render rows; located real installment 8 row by content match ('20260703'), clicked it
   - Action re-scan returned two button sets (stale row-1 set + fresh set): fresh set = **Skip HIDDEN (HIDESKIP=Yes), Add a write-off VISIBLE (STATUSCODE=0, date past), Undo skip hidden, Manage write-offs hidden** — all per spec ✅
   - Negative test: navigated to payment db7a0788-b90f-4f75-aa6b-9b65fb79005b → 10 tabs rendered, **no Activity tab** ✅ (3968344 negative PASS)

3. Asked user permission to mutate the $0 RG for positive Undo skip / Manage write-offs tests → user chose "Yes — do both, then restore (Recommended)"
   - Navigated back to RG → SSO expired again (date rolled to 2026-07-15); user signed in manually
   - Selected installment 9 (20260803), clicked "Skip installment" → dialog opened confirming spec form 7489a82b: fields "Total number of installments to skip"=1, "Choose a reason code for skip", warning "Skipping installment(s) will set the balance(s) to 0 and change the recurring gift status to Held", max 12 consecutive skips note
   - Clicked Save → validation error "Required field missing: Choose a reason code for skip"
   - Dismissed error; opened SKIPREASONID combo dropdown → options: "" and "test - testd"; selected "test - testd" via synthetic mouse events; input.value showed "test - testd"
   - Clicked Save again → **same validation error** — synthetic events updated display text but didn't commit value to ExtJS component
   - Attempted Ext.ComponentMgr scan across frames to setValue() properly → returned empty (component not found by that pattern)
</history>

<work_done>
Completed this segment:
- [x] Classic 3968346/3968349 row-level tests on installment 8 (past due): Skip hidden, Add a write-off visible — PASS
- [x] Classic 3968344 negative test: payment record shows NO Activity tab — PASS
- [x] User approval obtained for reversible mutations (skip→undo, write-off→remove)
- [x] Skip installment form opens per spec (correct fields, Held-status warning, reason required)

Classic UI evidence so far (for final report):
- 3968344 Tab: PASS (visible+default on RG; absent on payment)
- 3968345 Section grid: PASS (renders, correct data)
- 3968346 Skip: PASS (visible+enabled only on HIDESKIP=No row; form opens correctly)
- 3968347 Undo skip: hidden on all STATUSCODE=0 rows (consistent); positive test IN PROGRESS
- 3968348 Write-off installments: PASS (toolbar, visible, disabled per PASTDUEBYDATE=0)
- 3968349 Add a write-off: PASS (visible past-due only)
- 3968350 Manage write-offs: hidden everywhere (no write-off rows); positive test pending

- [ ] BLOCKED/IN PROGRESS: commit "test - testd" into SKIPREASONID combo — synthetic JS selection doesn't commit; Ext API scan found nothing. Dialog still open with validation error on top
- [ ] Skip save → verify STATUSCODE=3 row, RG status→Held, Undo skip visible → undo → restore
- [ ] Add a write-off on installment 8 → Manage write-offs visible → remove → restore
- [ ] New UI: all 7 stories untested (same record IDs; use evaluateDataFormSectionActions network evidence)
- [ ] Final per-story per-checklist-item PASS/FAIL report
- [ ] Housekeeping: daily notes (date now 2026-07-15!); ADO state updates 3968422/3968323→Resolved pending; $25 test payment fate
</work_done>

<technical_details>
**NEW quirks discovered this segment**:
- **ExtJS combo won't commit via synthetic events**: dispatching mouse events on .x-combo-list-item updates the visible input text but NOT the component's underlying value — Save validation still fails. Ext.ComponentMgr.all scan across window.frames for /SKIPREASONID/ returned empty. NEXT APPROACH: use real Playwright clicks (playwright-browser_find to get refs for combo trigger + list item, then playwright-browser_click) — real trusted clicks fire ExtJS handlers properly. Alternative: focus input + playwright-browser_type the text + Tab/Enter.
- **ExtJS grid split-render rows**: grid contains duplicate display rows (locked/body sections) — NEVER click by row index; find row by content match (e.g., textContent.includes('20260703'))
- **Grid row ID prefixes**: M: = scheduled installment (master), I: = installment detail records, A: = amendment activity. Post-interaction rescans may show I:-prefixed rows instead of M: (grid re-render) — re-verify cleanly before drawing conclusions
- **Duplicate button sets**: after row selection changes, button scan returns stale + fresh sets of same-named actions; the LATER entries reflect current row state
- **Skip form details**: reason code (SKIPREASONID) is REQUIRED; UAT code table has single entry "test - testd"; skip sets balance→0 and RG status→**Held** — after skipping, RGISOPEN may flip false, which would hide Skip/Write-off toolbar actions (spec: their Visible=RGISOPEN) — important to observe during Undo skip test; Undo skip's Visible does NOT depend on RGISOPEN per spec (STATUSCODE=3 AndAlso DATE >= DateAdd(Day,-5,Now.Date))
- **Date rolled to 2026-07-15 (Wednesday)** mid-session (SSO wct timestamp + snapshot timestamps confirm). Daily notes target is now 2026-07-15.md. SSO expired twice; user signs in manually on request.

**Feature 3968343 spec conditions (confirmed = XML lines 122-215)**:
- 3968344 Tab Activity: Visible=`ISRECURRINGGIFT`
- 3968345 Section grid: ListBuilder QueryViewID=c84219c7-05bf-4379-a132-501744c11489, cols incl. STATUSCODE/HIDESKIP/WRITEOFFTYPECODE/DETAILID
- 3968346 Skip `3EE25901`: Visible=`RGISOPEN AndAlso Not HIDESKIP AndAlso SPONSORSHIPID Is Nothing`, Enabled=`Not ISPENDING`, AddForm 7489a82b-f41e-4089-b979-2b576f2c50cc, context `REVENUEID|DATE(10)|ID`
- 3968347 Undo skip `3A26B723`: Visible=`STATUSCODE=3 AndAlso DATE>=DateAdd(Day,-5,Now.Date)`, RecordOperation 091bc2db-60e5-420b-8ca0-d45f6ffc701b
- 3968348 Write-off installments `DA65F5EF`: Visible=`RGISOPEN` (toolbar), Enabled=`Not ISPENDING AndAlso PASTDUEBYDATE>0`, AddForm b29bfc1b
- 3968349 Add a write-off `8E8601D4`: Visible=`RGISOPEN AndAlso (STATUSCODE=1 OrElse (STATUSCODE=0 AndAlso DATE<=Now.Date))`, AddForm 3396b73a, context `DETAILID|INSTALLMENTNUMBER`
- 3968350 Manage write-offs `149212A5`: Visible=`WRITEOFFTYPECODE=0`, EditForm 901112ff, context `ID|INSTALLMENTNUMBER`
- STATUSCODE: 0=Expected, 3=Skipped. WRITEOFFTYPECODE=0 → row HAS write-off. HIDESKIP=No only on next upcoming installment.

**Records**: RG `5a534499-3be9-41ac-91b7-871ecff83b6a` ($0 monthly, installments; inst 9=20260803 HIDESKIP=No, inst 8=20260703 past due); negative payment `db7a0788-b90f-4f75-aa6b-9b65fb79005b`.
**URLs**: classic `...webshellpage.aspx?databaseName=5740ux#pageType=p&pageId=387f861b-6c03-486c-9ff5-9cc5bb7a5275&recordId={ID}` (hash nav needs `window.location.reload()`); new UI `https://app.blackbaud.com/infinity/ecrm/pages/387f861b-6c03-486c-9ff5-9cc5bb7a5275/records/{ID}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`

**Working JS scan patterns (all recurse iframes with try/catch)**:
- Buttons: `table.x-btn button`; disabled=closest table has x-item-disabled; hidden=closest .x-hide-display
- Tabs: `.x-tab-strip span.x-tab-strip-text`; li x-hide-display / x-tab-strip-active
- Dialogs: `.x-window` where offsetParent!==null && !x-hide-display; Save/OK buttons inside
- Row click: dispatch mousedown/mouseup/click MouseEvents on `.x-grid3-cell-inner` of content-matched row
- Combo: input id endsWith '{FIELD}_value'; trigger `.x-form-trigger`/img.x-form-arrow-trigger in .x-form-field-wrap; list `.x-combo-list` items `.x-combo-list-item`

**Env quirks (persistent)**: refs regenerate after nav — prefer browser_evaluate/find; snapshots >20KB land in temp files; ~40 console errors baseline noise; no UAT SQL access; ADO MCP TLS errors — retry once; ADO mention HTML `<a href="#" data-vss-mention="version:2.0,{id}">@Name</a>`, Deepinder Kaur=598fdf7d-bd92-6ec4-9d51-c4ea0a19c7c3. Sprint B5S2 (Jul 06-19).
</technical_details>

<important_files>
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml`
  - Source of truth for feature 3968343; Activity tab spec lines 122-215 (tab 122, section 125, listbuilder 126-146, Skip 148, Undo 159, Write-off installments 170, Add write-off 181, Manage write-offs 191)
- `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-15.md`
  - Date rolled over — check if exists before appending today's results (2026-07-14.md exists from morning routine)
- Session SQL todos: spec-verify-activity(done), find-rg-record(in_progress), classic-activity-test(in progress), newui-activity-test, report-activity(pending)
- `.playwright-mcp\` temp folder — snapshots/console logs land here; grep rather than full-read
</important_files>

<next_steps>
IMMEDIATE (Skip dialog is OPEN with validation error on top):
1. Dismiss "Required field missing" error dialog (OK button)
2. Commit reason code properly: use playwright-browser_find to get real refs for the SKIPREASONID combo trigger → playwright-browser_click it → click "test - testd" list item with real Playwright click (trusted events commit ExtJS combo values). Fallback: focus input, browser_type "test - testd", press Tab
3. Save → verify skip succeeded: installment 9 row STATUSCODE=3/"Skipped", RG status possibly →Held
4. Select skipped row → verify **Undo skip VISIBLE** (3968347 positive) — also note whether Skip/Write-off toolbar actions vanish if RGISOPEN went false
5. Click Undo skip (RecordOperation with confirmation) → verify restore (STATUSCODE=0, status Active)
6. Select installment 8 → Add a write-off → save $0 write-off → verify **Manage write-offs VISIBLE** (3968350 positive) → open Manage write-offs form → delete write-off → verify restored
7. Mark classic-activity-test done
8. New UI testing: same two records via app.blackbaud.com URL; verify tab presence/absence, grid, and row-action visibility (capture evaluateDataFormSectionActions network responses as definitive evidence); repeat row selections
9. Final report: per-story (3968344-3968350) per-checklist-item PASS/FAIL table with explicit FAILs
10. Housekeeping: append results to daily notes (2026-07-15.md — verify existence first); pending ADO state updates 3968422/3968323→Resolved; $25 test payment keep/delete decision
</next_steps>