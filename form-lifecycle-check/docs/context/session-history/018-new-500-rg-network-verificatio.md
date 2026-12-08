<overview>
Akshat is verifying ADO stories for BBCRM UI Model conversions (feature 3968343 "Tab - Activity" on RevenueTransactionPage, child stories 3968344–3968350) using Playwright MCP browser automation against classic UI (crm5740ux UAT webshell) and new UI (app.blackbaud.com SKY shell). All 7 stories were tested in both UIs against his Excel checklist, with a full per-story/per-item breakdown delivered. The ACTIVE task: user created a NEW $500 recurring gift (record `58B53EA7-3DE4-4AB8-9C60-8A9D9AF8A4A3`, constituent Mark D. Adamson) to unblock previously-blocked items, and wants me to click each Activity-tab action, capture the **network requests fired when the form loads**, and verify the **DataFormInstanceId in the request matches the ID in each story spec** (Excel item 4 + items 5–8). The classic UI page is now loaded and grid render just completed — clicking actions + inspecting network is the immediate next step.
</overview>

<history>
1. (Prior compacted segments) Researched browser automation (verdict: Playwright MCP), verified stories 3968323, 3968317, 3968422 (spec contradiction found on 3968422; PM-friendly comment posted tagging Deepinder Kaur). Tested all 7 child stories of feature 3968343 in both UIs; delivered per-story PASS/FAIL report — NO FAILs, 3 BLOCKED items due to $0 UAT RG.

2. User asked for Excel-mapped breakdown per story — delivered a combined 19-item table, then (after user clarified the Excel points apply to BOTH UIs per story) delivered a full per-story breakdown with separate Classic UI and New UI columns for every Excel point. Honest gaps flagged: keyboard-only (item 17), skip invalid-submit (item 12), new UI network inspection (items 5–8), section detail-view form (item 4 for 3968345).

3. User asked what sample records were used → answered: $0 RG `5a534499-3be9-41ac-91b7-871ecff83b6a` (primary) and $25 payment `db7a0788-b90f-4f75-aa6b-9b65fb79005b` (negative test), both on page `387f861b-6c03-486c-9ff5-9cc5bb7a5275`.

4. User asked for full hyperlinks for both UIs → provided all 4 links (classic + new UI for both records).

5. User (garbled voice message) said they created a new recurring gift and want DataFormInstanceIds verified via network requests captured when each add-form opens:
   - Asked for record; user said constituent "mark d adamson", then pasted the classic URL with recordId `58B53EA7-3DE4-4AB8-9C60-8A9D9AF8A4A3`.
   - Read spec lines 122–215 of RevenueTransaction.Page.xml to get FULL DataFormIDs (previously only had prefixes).
   - Browser session had been closed; fresh Chrome profile hit Blackbaud sign-in. User typed partial email; my type-assist failed (stale ref) but user completed SSO sign-in themselves.
   - Page loaded: "7/16/2026 Recurring gift: $500.00 - Activity" — Activity tab default-selected, Write-off installments button visible in toolbar (ref f21e682), grid was "Loading...", waited for Loading to disappear (done — console 41 errors baseline).
   - Compaction hit before clicking any actions.
</history>

<work_done>
- Delivered per-story Excel breakdown (Classic + New UI columns) for all 7 stories — user's earlier request fully answered.
- Provided sample record IDs + full hyperlinks.
- Extracted FULL DataFormIDs from spec (see technical_details) — needed for network verification.
- Classic UI now open on NEW $500 RG record `58B53EA7-3DE4-4AB8-9C60-8A9D9AF8A4A3`; Activity tab selected; grid finished loading; NOT yet snapshotted post-load (rows/actions not yet enumerated).
- SQL todos: 18 done, `report-activity` still in_progress.
- Nothing clicked yet on the new record; no network requests inspected yet.
</work_done>

<technical_details>
**FULL DataForm/Operation IDs from RevenueTransaction.Page.xml (lines 122–215) — the values to match in network requests:**
- Tab Activity: `44111E42-8C9C-4D5A-B486-E8A23F5C06A5`, Visible=`ISRECURRINGGIFT`
- Section Activity: `37062B93-D5A3-478C-A29A-87374CF95053`, ListBuilder QueryViewID `c84219c7-05bf-4379-a132-501744c11489`, DetailViewForm `c2d871db-9c42-4a42-8a33-19e09ff154c3` (RecordIDField=DETAILID)
- Skip installment `3EE25901-C599-4966-BEF2-D6F984C58441` → ShowAddDataForm **`7489a82b-f41e-4089-b979-2b576f2c50cc`** (context: REVENUEID|DATE|ID)
- Undo skip `3A26B723-9E92-4AE2-8290-8358DB1E2C6B` → ExecuteRecordOperation **`091bc2db-60e5-420b-8ca0-d45f6ffc701b`** (no form)
- Write-off installments `DA65F5EF-C801-449C-A397-B9891F40069E` → ShowAddDataForm **`b29bfc1b-6d89-4dd0-a8b5-e850bbf41d3d`** (context: PageContextID); Enabled=`Not ISPENDING AndAlso PASTDUEBYDATE>0`
- Add a write-off `8E8601D4-C6DF-44CC-B46B-53376865FFE3` → ShowAddDataForm **`3396b73a-1111-4bb7-9ae4-08506fa3be76`** (context: DETAILID|INSTALLMENTNUMBER); Visible=`RGISOPEN AndAlso (STATUSCODE=1 OrElse (STATUSCODE=0 AndAlso DATE<=Now.Date))`
- Manage write-offs `149212A5-AAB9-4753-87BB-1C3A42DB21DC` → ShowDataForm **`901112ff-91c8-43b9-8602-d8ce46ae8808`** (context: ID|INSTALLMENTNUMBER); Visible=`WRITEOFFTYPECODE=0`
- All actions PostAction=RefreshPage; Skip Visible=`RGISOPEN AndAlso Not HIDESKIP AndAlso SPONSORSHIPID Is Nothing`, Enabled=`Not ISPENDING`

**Network capture approach**: Playwright MCP records network automatically — use `browser_network_requests` (with `filter` regex e.g. `WebShellService|UIModelingService`) after each action click, then `browser_network_request` with index + `part` to inspect request body containing the form ID. No need to "open network tab".

**Records**: NEW $500 RG `58B53EA7-3DE4-4AB8-9C60-8A9D9AF8A4A3` (Mark D. Adamson, created 7/16/2026, monthly presumed — grid contents not yet seen). OLD $0 RG `5a534499-3be9-41ac-91b7-871ecff83b6a`. Payment `db7a0788-b90f-4f75-aa6b-9b65fb79005b`. Page `387f861b-6c03-486c-9ff5-9cc5bb7a5275`.

**URLs**: Classic `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux#pageType=p&pageId={pageId}&recordId={ID}` (hash nav needs reload). New UI `https://app.blackbaud.com/infinity/ecrm/pages/{pageId}/records/{recordId}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky` (~8s render wait).

**Classic UI recipes**: grid cells/toolbar = synthetic 3-event dispatch (mousedown/mouseup/click); dialog buttons/combos = real clicks via browser_find refs (plain text search; regex /^Save$/ fails); TWO toolbar instances in DOM — filter by `.x-hide-display` ancestor. Save = POST `UIModelingService.ashx?action=confirmFormSession`; success `{"formUpdateResult":...,"id":"<GUID>"}`; validation fail = 400 `{invalidFieldName, message}`. Classic console baseline ~40 errors. Current ref prefix f21 (iframe f21e2; toolbar row "Activity Write-off installments Filters More" ref f21e661, Write-off installments button ref f21e682 — refs may be stale after grid load).

**New UI recipes**: row actions in per-row "Context menu" dropdown (first gridcell), hidden = absent from menu; section actions in toolbar above grid; SKY combobox = click combobox → listbox at snapshot end → click option ref; client-side validation fires before server call; server errors render inline. Baseline ~12 console errors.

**Sign-in quirk**: Fresh/expired Playwright Chrome profile (`mcp-chrome-1fcb327`) hits Blackbaud SSO; user signs in manually; typing assist may fail on stale refs. Snapshot >20KB gets saved to temp file — grep it with Select-String.

**Prior blocked-item context**: on $0 RG, write-off impossible ($0 → fault 1383 "must be greater than zero"; $0.01 → fault 1392 "greater than installment balance"); skip saves 200+ID but grid unchanged. The new $500 RG should unblock: write-off save completion (3968349), manage write-offs (3968350), undo skip (3968347 — after a skip), and WO-installments form open (3968348) if PASTDUEBYDATE>0 (uncertain — RG created today, first installment may not be past due; check enablement).

**Env**: date 2026-07-16 (Wed), sprint B5S2; no UAT SQL access; ADO MCP TLS errors — retry once; ADO mention HTML `<a href="#" data-vss-mention="version:2.0,{id}">@Name</a>`, Deepinder Kaur=598fdf7d-bd92-6ec4-9d51-c4ea0a19c7c3.
</technical_details>

<important_files>
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml`
  - Source of truth; lines 122–215 = Activity tab spec with ALL full GUIDs (captured in technical_details).
- `C:\Users\Akshat.Dalmia\.copilot\attachments\2b7ddb8f-adee-463f-8f82-56388c4f7266-Testing_Checklist - Private Sheet.xlsx`
  - THE Excel checklist (Akshat 17-item sheet1, Amith 20-item sheet2, Bugs sheet3). Parse recipe: ZipFile → sharedStrings.xml → sheet XML.
- `C:\Users\Akshat.Dalmia\.copilot\newui-activity-tabpanel.yml` — new UI Activity tab evidence (old $0 RG).
- `C:\Users\Akshat.Dalmia\.copilot\wo-fault-1383.json`, `wo-fault-1392.json`, `confirm1178.json`, `grid-1315.json` — classic evidence from $0 RG testing.
- `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-16.md` — may not exist; check before appending.
</important_files>

<next_steps>
IMMEDIATE (user is waiting):
1. Snapshot classic UI grid (now loaded) on the $500 RG — enumerate rows/statuses and per-row actions; note which actions are visible/enabled (esp. whether Write-off installments is now enabled).
2. For each action, click → wait for dialog → run `browser_network_requests` (filter `WebShellService|UIModelingService|ashx`) → inspect the form-load request body/URL → confirm DataFormInstanceId matches spec/story: Skip `7489a82b-f41e-4089-b979-2b576f2c50cc`, Add-WO `3396b73a-1111-4bb7-9ae4-08506fa3be76`, WO-installments `b29bfc1b-6d89-4dd0-a8b5-e850bbf41d3d`, Manage-WO `901112ff-91c8-43b9-8602-d8ce46ae8808` (if a written-off row exists), detail view `c2d871db-...` (row click). Cancel dialogs unless user wants saves.
3. Repeat in NEW UI on same record (URL pattern above) — this closes the ⬜ new-UI network gaps (items 4–8).
4. Report a neat comparison table: story → spec ID → classic network ID → new UI network ID → match ✅/❌.
5. Possibly then: unblock 🟡 items (write-off save on real balance, undo skip after skip) — ask user before mutating data.
6. Housekeeping: update `report-activity` todo → done after reporting; daily notes 2026-07-16 append.
</next_steps>