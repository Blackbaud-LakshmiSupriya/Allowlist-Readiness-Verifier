<overview>
Akshat is verifying ADO stories for BBCRM UI Model conversions using Playwright MCP browser automation against classic UI (crm5740ux UAT webshell) and new UI (app.blackbaud.com SKY shell). Earlier in the session stories 3968323, 3968317, and 3968422 were verified individually; the main recent work was testing ALL 7 child stories of feature **3968343 "Tab - Activity"** (RevenueTransactionPage, stories 3968344–3968350) in BOTH UIs. That testing is COMPLETE and a per-story PASS/FAIL report was delivered. The user's ACTIVE request (not yet answered): "For all the stories did you check all the points in my excel? Give me a break down of every single story and what all conditions are tested according to the excel in a neat way" — the Excel checklist has just been re-parsed and the breakdown table is the immediate pending deliverable.
</overview>

<history>
1. (Earlier segments) Researched browser automation (verdict: Playwright MCP), verified stories 3968323 (Item name action), 3968317 (Post process ID), 3968422 (Edit designations — spec contradiction found; PM-friendly comment posted on story tagging Deepinder Kaur).

2. User asked to test all child stories of feature 3968343 with explicit per-item PASS/FAIL:
   - Extracted 7 child stories (3968344 Tab, 3968345 Section grid, 3968346 Skip installment, 3968347 Undo skip, 3968348 Write-off installments, 3968349 Add a write-off, 3968350 Manage write-offs); verified specs against RevenueTransaction.Page.xml lines 122–215.
   - Classic UI: all visibility/enablement conditions verified per row state; skip save proved 200 + record ID 86FD9EC5 but no visible change ($0 RG never flips to Held — backend behavior, dialog text confirms); write-off mathematically impossible on $0 RG ($0 → 400 "must be greater than zero" fault 1383; $0.01 → 400 "greater than the installment balance" fault 1392).
   - New UI (RG record): Activity tab present+selected; "Activity (11)" grid rows identical to classic; per-row Context-menu actions match classic visibility exactly (inst 8 = only Add a write-off; inst 9 = only Skip installment; Added row = no actions); Skip modal opened with identical content; Write-off installments disabled in section toolbar.

3. (This segment) Completed final new-UI tests:
   - Payment record db7a0788 in new UI: tablist = Details, Benefits, Matching Gifts, Letters, Attributes, Documentation, GL Distributions, Tributes, Gift Aid Refunds, Lockbox — NO Activity tab ✅ (3968344 negative test PASS).
   - Returned to RG, opened Add a write-off modal in NEW UI: Save with defaults → client-side inline "Error: Reason code is required."; selected reason code "10034191 - 10034191Desc" (listbox options: 10034191, 10034192, AlexTestWO, Example); Save again → inline field error on Write-off amount "The write-off amount must be greater than zero." (server message rendered inline; console errors 12→13). Cancelled cleanly. This proved new UI form submission/invalid-value/error-messaging items.
   - Updated session SQL todos (classic-activity-test, newui-activity-test, find-rg-record → done; report-activity → in_progress).
   - Delivered final per-story verification report: NO FAILs; new UI matches classic on every testable condition; 3 BLOCKED items (undo-skip positive, write-off save completion, manage write-offs positive) all due to $0 UAT RG; new UI validation UX noted as better (inline errors vs classic alert dialogs).

4. User asked for a per-story breakdown mapped to their Excel checklist:
   - Batch-fetched stories 3968344–3968350 descriptions (contain spec metadata: GUIDs, form IDs, visible/enabled conditions — no checklists).
   - Located Excel via session checkpoint 002; re-parsed xlsx via PowerShell (ZipFile + sharedStrings XML).
   - Extracted both sheets: "Testing Checklist - Akshat" (17 items) and "Testing Checklist - Amith" (20 items — adds split post-submission #14/15 and Functionality #19 enablement / #20 visibility).
   - Compaction hit before delivering the breakdown table.
</history>

<work_done>
Testing complete for feature 3968343 (all 7 stories, both UIs). Final report delivered. Evidence files saved. SQL todos updated (report-activity still in_progress).

Excel checklist re-parsed — exact items (Amith sheet, 20-item superset):
1. Env Setup | Open Local Infinity SPA (NEW)
2. Env Setup | Open OG CRM – UAT
3. Data Validation | Verify ID
4. Data Validation | Verify DataFormInstanceId
5. API & Payload | Inspect request payloads
6. API & Payload | Validate number of API calls
7. API & Payload | Verify response from WebShell
8. API & Payload | Verify response from UIModelingService
9. DB Checks | Confirm database update occurs
10. DB Checks | Validate correct values are persisted
11. Form Submission | Submit without altering any values
12. Form Submission | Submit with incorrect / invalid values
13. Form Submission | Verify error handling and messaging
14. Post Submission | Ensure Only component refreshes
15. Post Submission | Ensure Entire Page refreshes
16. Custom Logic | customJS exists → verify
17. Parity | Compare fields between old UI and new UI
18. Accessibility | Complete entire form using keyboard only
19. Functionality | Enablement condition met (if exists)
20. Functionality | Visibility condition met (if exists)
(Akshat sheet = same minus #19/20, and #14+15 merged into "appropriate post submission event". Status values: ⬜ Pending / 🚫 Not Applicable / ✅ Passed / ❌ Failed.)

Honest per-item status for feature 3968343 stories (for building the breakdown):
- Items 1–3: ✅ all stories (hosted new UI used instead of local SPA; GUIDs verified against spec/whitelist blocks)
- Item 4: form IDs verified in SPEC (skip 7489a82b, undo record-op 091bc2db, WO-installments b29bfc1b, add-WO 3396b73a, manage-WO 901112ff); network-level confirm only for skip (classic)
- Item 5: ✅ for skip + add-write-off saves (classic faults 1383/1392, confirm1178); new UI write-off inspected via inline error (server msg)
- Item 6: not explicitly counted — mark honestly (⬜/partial)
- Item 7: ✅ classic (grid-1315.json etc.)
- Item 8: ✅ (confirmFormSession responses)
- Items 9–10: no UAT SQL access — verified via UI/grid server state (skip: ID 86FD9EC5 returned, grid unchanged proves $0 no-op); mark verified-via-UI
- Item 11: skip saved classic ✅ (200+ID); write-off unaltered → server reject (BLOCKED by $0 data); new UI skip not saved (avoided more records)
- Item 12: ✅ write-off $0/$0.01 classic 400s; new UI $0 + missing reason code
- Item 13: ✅ both UIs — classic alert dialogs, new UI inline errors (better UX)
- Items 14–15: spec = RefreshPage for all actions; classic observed on skip save; new UI post-save not observable (no successful save possible) — BLOCKED
- Item 16: 🚫 N/A (no CustomJS in these specs)
- Item 17: ✅ full parity (grid rows, actions, dialogs identical)
- Item 18: ❌/⬜ NOT tested keyboard-only for these forms — genuine gap to flag
- Item 19: ✅ (skip enabled Not ISPENDING; WO-installments disabled PASTDUEBYDATE=0, both UIs)
- Item 20: ✅ extensively (per-row/per-state, both UIs)

Note: stories 3968344 (Tab) and 3968345 (Section/grid) are not forms — form-submission items are N/A for them; only actions 3968346/3968349 have testable forms (3968347 = record operation, 3968348 form untestable disabled, 3968350 hidden everywhere).
</work_done>

<technical_details>
**Excel parsing recipe (works, Python not installed)**: PowerShell `[System.IO.Compression.ZipFile]::OpenRead()` → read `xl/sharedStrings.xml` into string array → read `xl/worksheets/sheet1.xml` (Akshat) / `sheet2.xml` (Amith) → for each cell, if `t='s'` map `v` through strings array. Sheet map: Akshat→sheet1, Amith→sheet2, Bugs→sheet3.

**New UI write-off modal (this segment)**: SKY combobox = click combobox ref → listbox appears at snapshot tree end → click option ref directly (ArrowDown alone doesn't commit). Client-side validation ("Reason code is required") fires BEFORE server call; server validation message then rendered inline on field (textbox marked [invalid]). Save→error does NOT close modal; Cancel closes cleanly.

**New UI row-action pattern**: actions in per-row "Context menu" dropdown buttons (first gridcell), NOT section toolbar. Hidden = absent from menu; no actions = disabled "There are no available actions for this item." Section-level actions (Write-off installments) in section toolbar above grid with disabled state preserved. Menu ref appears at end of snapshot as sibling of main content.

**Write-off on $0 RG impossible**: $0 → 400 "must be greater than zero" (WRITEOFFAMOUNT, fault 1383); $0.01 → 400 "greater than installment balance" (fault 1392). Same server messages in both UIs → 3968349 save-completion + 3968350 positive = BLOCKED not FAIL.

**Skip on $0 RG no-op**: save succeeds (200 + record ID 86FD9EC5) but grid unchanged — balances already $0, RG never flips Held. Backend identical both UIs.

**Feature 3968343 spec (RevenueTransaction.Page.xml lines 122–215)**: Tab 44111E42 Visible=ISRECURRINGGIFT; Section 37062B93 ListBuilder QueryViewID c84219c7; Skip 3EE25901 Visible=`RGISOPEN AndAlso Not HIDESKIP AndAlso SPONSORSHIPID Is Nothing` Enabled=`Not ISPENDING` AddForm 7489a82b; Undo 3A26B723 Visible=`STATUSCODE=3 AndAlso DATE>=DateAdd(Day,-5,Now.Date)` RecordOp 091bc2db; WO-installments DA65F5EF Visible=RGISOPEN Enabled=`Not ISPENDING AndAlso PASTDUEBYDATE>0` AddForm b29bfc1b; Add-WO 8E8601D4 Visible=`RGISOPEN AndAlso (STATUSCODE=1 OrElse (STATUSCODE=0 AndAlso DATE<=Now.Date))` AddForm 3396b73a; Manage-WO 149212A5 Visible=`WRITEOFFTYPECODE=0` EditForm 901112ff. All actions PostAction=RefreshPage.

**Records**: RG `5a534499-3be9-41ac-91b7-871ecff83b6a` ($0 monthly from 12/3/2025; inst 8 past-due 7/3/2026, inst 9 8/3/2026); payment `db7a0788-b90f-4f75-aa6b-9b65fb79005b` ($25, 7/13/2026); page `387f861b-6c03-486c-9ff5-9cc5bb7a5275`.

**New UI URL**: `https://app.blackbaud.com/infinity/ecrm/pages/{pageId}/records/{recordId}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`; ~8s wait for render (title "Blackbaud" → record title). Baseline ~12 console errors. Ref prefix f119e current.
**Classic URL**: `...crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux#pageType=p&pageId={pageId}&recordId={ID}` (hash nav needs reload). Baseline ~44 errors.
**Classic recipes**: grid cells/toolbar = synthetic 3-event dispatch; dialog buttons/combos = real clicks via browser_find refs (plain text, regex /^Save$/ fails); TWO toolbar instances in DOM — filter by `.x-hide-display` ancestor.
**Save mechanics**: POST `UIModelingService.ashx?action=confirmFormSession`; success `{"formUpdateResult":...,"id":"<GUID>"}`; validation fail = 400 `{invalidFieldName, message}`.
**Env quirks**: date 2026-07-15 (Wed), sprint B5S2; no UAT SQL access; ADO MCP TLS errors — retry once; SSO may expire (user signs in manually); ADO mention HTML `<a href="#" data-vss-mention="version:2.0,{id}">@Name</a>`, Deepinder Kaur=598fdf7d-bd92-6ec4-9d51-c4ea0a19c7c3.
</technical_details>

<important_files>
- `C:\Users\Akshat.Dalmia\.copilot\attachments\2b7ddb8f-adee-463f-8f82-56388c4f7266-Testing_Checklist - Private Sheet.xlsx`
  - THE Excel checklist the user references; 3 sheets (Akshat 17-item, Amith 20-item incl. enablement/visibility, Bugs). Full item list captured in work_done.
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml`
  - Source of truth for feature 3968343; Activity tab spec lines 122–215.
- `C:\Users\Akshat.Dalmia\.copilot\newui-activity-tabpanel.yml`
  - Full new UI Activity tab snapshot (11 rows, toolbar, grid) — key new UI evidence.
- `C:\Users\Akshat.Dalmia\.copilot\wo-fault-1383.json` / `wo-fault-1392.json`
  - Classic write-off 400 faults proving $0 RG blocks write-offs.
- `C:\Users\Akshat.Dalmia\.copilot\confirm1178.json`
  - Proof classic skip save succeeded (`id: 86FD9EC5-...`).
- `C:\Users\Akshat.Dalmia\.copilot\grid-1315.json`
  - Classic grid server state proving skip saves caused no row changes.
- `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-15.md`
  - May not exist yet — check before appending results.
- Session SQL todos: all done except `report-activity` (in_progress).
</important_files>

<next_steps>
IMMEDIATE (the user is waiting for this):
1. Deliver the Excel-mapped breakdown: for EACH story 3968344–3968350, a neat table of all 20 checklist items (use Amith superset, note #19/20 are from Amith sheet) with per-item status ✅/🚫/⬜/❌/BLOCKED for both UIs, using the honest per-item statuses captured in work_done. Key honesty points: item 6 (API call count) not explicitly counted; item 18 (keyboard-only) NOT tested — flag as pending/gap; items 9–10 verified via UI not SQL; items 14–15 new UI unobservable (no successful save possible on $0 RG); items 11–15 N/A for non-form stories 3968344/3968345 and for 3968347 (record op, never visible), 3968348 (form unopenable — disabled), 3968350 (hidden everywhere).
2. Optionally offer: keyboard-only accessibility pass to close item 18; writing results back to Excel or a markdown report.
3. Update SQL todo report-activity → done after delivering.
4. Housekeeping (pending user decision): daily notes 2026-07-15.md append; ADO states 3968422/3968323 → Resolved; skip records left server-side (86FD9EC5) on $0 RG; $25 test payment fate.
</next_steps>