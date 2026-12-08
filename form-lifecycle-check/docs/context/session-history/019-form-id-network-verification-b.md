<overview>
Akshat is verifying ADO stories for BBCRM UI Model conversions (feature 3968343 "Tab - Activity" on RevenueTransactionPage, child stories 3968344–3968350) using Playwright MCP browser automation against classic UI (crm5740ux UAT webshell) and new UI (app.blackbaud.com SKY shell). The ACTIVE task: on his NEW $500 recurring gift (record `58B53EA7-3DE4-4AB8-9C60-8A9D9AF8A4A3`, Mark D. Adamson), click each Activity-tab action, capture the network request that loads each form, and verify the DataFormInstanceId matches the spec/story IDs. Classic UI is now 4/4 verified; new UI is 2/4 verified with a **significant finding: the "Write-off installments" section action is completely ABSENT from the new UI DOM** while classic shows it enabled and it opens the correct form.
</overview>

<history>
1. (Prior compacted segments) Researched browser automation (verdict: Playwright MCP), verified stories 3968323, 3968317, 3968422 (spec contradiction found on 3968422; PM comment posted tagging Deepinder Kaur). Tested all 7 child stories of feature 3968343 in both UIs against Akshat's Excel checklist; delivered full per-story breakdown with Classic + New UI columns. Provided sample record IDs and hyperlinks.

2. User created a new $500 RG and asked to verify DataFormInstanceIds via network requests captured when each add form opens (Excel items 4–8).
   - Classic UI: loaded record, Activity tab default, grid showed "Activity (3)": rows = Installment 1 – Expected (due 7/16/2026, $500/$500 balance), Added, Edited.
   - Clicked Installment 1 row → row actions appeared: Skip installment + Add a write-off (Undo skip / Manage write-offs correctly hidden for non-skipped/non-written-off row). Row click itself fired detail-view form request: `c2d871db-9c42-4a42-8a33-19e09ff154c3` ✅ (closed a prior gap).
   - Skip installment click → `createDataFormSession` `dataFormInstanceId=7489a82b-f41e-4089-b979-2b576f2c50cc`, context `58b53ea7…|2026-07-16|a2b4de6c-28d9-42e1-8660-22388651caa8` (= spec's REVENUEID|DATE|ID) ✅. Cancelled dialog.
   - Add a write-off click → `3396b73a-1111-4bb7-9ae4-08506fa3be76`, context `I:A2B4DE6C…|1` (= DETAILID|INSTALLMENTNUMBER) ✅. Also saw `getPageListBuilderSectionAction` with actionId matching spec Action IDs (`3ee25901…` skip, `8e8601d4…` add-WO). Cancelled.
   - Write-off installments toolbar button click → `b29bfc1b-6d89-4dd0-a8b5-e850bbf41d3d`, context = REVENUEID (PageContextID) ✅ — button was ENABLED in classic and opened the form. Cancelled.
   - Classic 4/4 verified (skip, add-WO, WO-installments, detail view).

3. Switched to new UI same record (~10s render wait).
   - Grid loaded: 3 rows (Added, Installment 1 – Expected, Edited). Row context menu for Installment 1 → Skip installment + Add a write-off (matches classic visibility ✅).
   - Skip installment → BFF-proxied `createDataFormSession` `dataFormInstanceId=7489a82b-f41e-4089-b979-2b576f2c50cc`, IDENTICAL context ✅. Cancelled.
   - Add a write-off (refs went stale after cancel; re-found row context menu) → `3396b73a-1111-4bb7-9ae4-08506fa3be76`, identical context ✅. Cancelled.
   - Searched for "Write-off installments" section action: NOT FOUND anywhere in DOM. Toolbar has only Filter, unnamed button, "More options" (contains only: Download to CSV, Download to XLSX, Autosize all columns, Restore grid defaults — grid utilities, no page actions).
   - Checked prior evidence file `newui-activity-tabpanel.yml` (from OLD $0 RG): `button "Write-off installments" [disabled]` WAS present in new UI toolbar then. So on the old record the button rendered (disabled); on the new $500 record it doesn't render at all — while classic renders it ENABLED and functional. Compaction hit at this analysis point.
</history>

<work_done>
- Classic UI network verification COMPLETE on $500 RG — all 4 form IDs match spec: detail view `c2d871db-9c42-4a42-8a33-19e09ff154c3`, skip `7489a82b-f41e-4089-b979-2b576f2c50cc`, add-WO `3396b73a-1111-4bb7-9ae4-08506fa3be76`, WO-installments `b29bfc1b-6d89-4dd0-a8b5-e850bbf41d3d`. Contexts match spec expressions exactly.
- New UI verification: skip ✅ + add-WO ✅ (identical IDs+contexts via BFF proxy). Detail view (row click → flyout) NOT yet tested in new UI. WO-installments CANNOT be tested — button absent (discrepancy found).
- All dialogs cancelled — no data mutated on the $500 RG yet.
- Browser currently on new UI Activity tab, "More options" menu was just opened/inspected (may still be open).
- SQL todos: 18 done, `report-activity` still in_progress.
- Final comparison table NOT yet delivered to user.
</work_done>

<technical_details>
**Spec IDs (RevenueTransaction.Page.xml lines 122–215) — verification targets:**
- Tab Activity `44111E42-8C9C-4D5A-B486-E8A23F5C06A5`; Section `37062B93-D5A3-478C-A29A-87374CF95053`; ListBuilder QueryViewID `c84219c7-05bf-4379-a132-501744c11489`; DetailViewForm `c2d871db-9c42-4a42-8a33-19e09ff154c3`
- Skip action `3EE25901…` → form `7489a82b-f41e-4089-b979-2b576f2c50cc` (REVENUEID|DATE|ID)
- Undo skip `3A26B723…` → record op `091bc2db-60e5-420b-8ca0-d45f6ffc701b` (NOT yet network-verified; needs a skipped row)
- WO-installments `DA65F5EF…` → form `b29bfc1b-6d89-4dd0-a8b5-e850bbf41d3d` (PageContextID); Enabled=`Not ISPENDING AndAlso PASTDUEBYDATE>0`
- Add WO `8E8601D4…` → form `3396b73a-1111-4bb7-9ae4-08506fa3be76` (DETAILID|INSTALLMENTNUMBER)
- Manage WO `149212A5…` → form `901112ff-91c8-43b9-8602-d8ce46ae8808` (ID|INSTALLMENTNUMBER); Visible=`WRITEOFFTYPECODE=0` (needs written-off row)
- Page-level edit form also observed: `74f1a311-2ed9-4c0b-b666-9bf318748d9b` (page summary form, fires on page load in both UIs)

**🔴 KEY FINDING (new discrepancy):** On $500 RG with installment due TODAY (7/16/2026): classic UI renders "Write-off installments" ENABLED (form opens, network verified); new UI does NOT render the button at all. On the old $0 RG, new UI rendered it `[disabled]` (evidence: newui-activity-tabpanel.yml line 7). So classic evaluates Enabled=true (PASTDUEBYDATE>0 counting due-today, or eval difference) while new UI hides/omits it. Likely new-UI bug for story 3968348 — disabled-vs-hidden handling or expression evaluation difference. Need to confirm behavior/report as FAIL.

**Network capture method (works perfectly):** `browser_network_requests` with `filter: 'createDataFormSession'` (or `UIModelingService|WebShellService`), `static: false`. Classic endpoint: `crm5740ux…/uimodel/UIModelingService.ashx?action=createDataFormSession&dataFormInstanceId=…&contextRecordId=…`. New UI same call proxied: `https://inf-pusa01.app.blackbaud.net/uxbff/proxy/ecrm/uimodel/UIModelingService.ashx?…&svcid=ecrmsky&envid=t-NAN3JMC3rkCLUbzZyHNnPQ`. Also useful: `getPageListBuilderSectionAction&actionId=…` confirms Action IDs.

**Classic UI recipes:** row select = click title cell (fires detail-view form request); row actions appear in grid toolbar after selection; direct `browser_click` on button refs worked this session (no synthetic 3-event dispatch needed); dialog Cancel = browser_find "Cancel" → click ref (refs change each dialog: f21e1438, f21e1568, f21e1770). Console baseline 41 errors. Iframe prefix f21.

**New UI recipes:** frame prefix f28 (menus f31); row actions in per-row "Context menu" button (first gridcell); after dialog cancel, refs go STALE — re-find via browser_find; section toolbar = Filter + "More options" (grid utilities only: CSV/XLSX/autosize/restore defaults — page actions are NOT in there); unnamed menu items → use browser_evaluate `el.querySelectorAll('button')].map(b=>b.textContent.trim())`. Console baseline 12 errors. Grid rows: Added, Installment 1 – Expected, Edited (order differs from classic which shows Installment 1 first).

**Records:** NEW $500 RG `58B53EA7-3DE4-4AB8-9C60-8A9D9AF8A4A3` (Mark D. Adamson, created 7/16/2026, installment 1 due 7/16/2026, balance $500, 3 activity rows). Installment DETAILID = `A2B4DE6C-28D9-42E1-8660-22388651CAA8`. OLD $0 RG `5a534499-3be9-41ac-91b7-871ecff83b6a`. Payment `db7a0788-b90f-4f75-aa6b-9b65fb79005b`. Page `387f861b-6c03-486c-9ff5-9cc5bb7a5275`.

**URLs:** Classic `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux#pageType=p&pageId={pageId}&recordId={ID}`. New UI `https://app.blackbaud.com/infinity/ecrm/pages/{pageId}/records/{recordId}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky` (~10s render wait).

**Env:** date 2026-07-16 (Wed), sprint B5S2; no UAT SQL access; ADO MCP TLS errors — retry once; ADO mention HTML `<a href="#" data-vss-mention="version:2.0,{id}">@Name</a>`, Deepinder Kaur=598fdf7d-bd92-6ec4-9d51-c4ea0a19c7c3. Snapshots >20KB save to `.playwright-mcp\*.yml` — grep with Select-String.

**Prior context:** On $0 RG: write-off save impossible (faults 1383/1392), skip saved 200+ID but grid unchanged (write-off 400 explanation — see checkpoint 015). The $500 RG should let write-off SAVE succeed and undo-skip/manage-WO become testable after mutations (ask user before mutating).
</technical_details>

<important_files>
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml`
  - Spec source of truth; lines 122–215 = Activity tab with all GUIDs (captured above).
- `C:\Users\Akshat.Dalmia\.copilot\newui-activity-tabpanel.yml`
  - Evidence that new UI DID render "Write-off installments [disabled]" on old $0 RG (line 7) — critical for the discrepancy report.
- `.playwright-mcp\page-2026-07-16T10-48-46-058Z.yml` / `page-2026-07-16T10-49-31-841Z.yml`
  - Latest new-UI snapshots proving Write-off installments absent from DOM on $500 RG.
- `C:\Users\Akshat.Dalmia\.copilot\attachments\2b7ddb8f-adee-463f-8f82-56388c4f7266-Testing_Checklist - Private Sheet.xlsx`
  - The Excel checklist driving all verification (items 4–8 = form ID/network checks).
- `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-16.md`
  - May not exist; check before appending EOD.
</important_files>

<next_steps>
IMMEDIATE:
1. Close the open "More options" menu (press Escape). Optionally test new-UI row click → detail-view flyout to verify `c2d871db…` fires in new UI too (closes item 4 fully).
2. Deliver the comparison table to user: story → action → spec form ID → classic network ID (✅ 4/4) → new UI network ID (skip ✅, add-WO ✅, detail-view pending, WO-installments ❌ BUTTON ABSENT).
3. Flag the Write-off installments discrepancy clearly as a probable new-UI FAIL for story 3968348: classic=enabled+functional, new UI=not rendered (was `[disabled]` on old record). Ask user whether to file a bug (@bug-creator flow, parent 3874796, related story 3968348) or comment on the story.
4. Optional (ask first — mutates data): save an actual skip on installment 1 → then verify Undo skip (`091bc2db…` record op network call, story 3968347); save a real write-off → verify Manage write-offs form `901112ff…` (story 3968350).
5. Housekeeping: mark `report-activity` todo done after reporting; append findings to daily notes 2026-07-16.
</next_steps>