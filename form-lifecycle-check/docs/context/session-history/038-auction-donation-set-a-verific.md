<overview>
Akshat is testing feature **3968524 "Tab - Documentation"** (RevenueTransactionPage) toward `#resolve` + `#whitelist` of its 18 non-order "Unfinished:" stories (Set A). Set B (13 order-variant stories) was previously proven untestable in 5740ux. Active task: **execute the Excel testing-checklist methodology against all 18 Set A stories in Classic + New UI, then deliver a chat-summary report**. User approved full testing including creating + deleting test data, and directed me to use an **auction donation record** — I switched to it, verified Tab/Section/action-visibility stories, and was just about to click "Note" in the section Add dropdown to start Add-group form tests.
</overview>

<history>
1. (Prior compacted context) All 7 Activity-tab stories resolved + whitelisted + merge-trained. Feature 3968524 mapped: Set A (18 non-order stories 3968525–3968542) testable; Set B (13 order stories) untestable. Full test matrix with all XML/DF IDs fetched from ADO (in technical_details). User approved full test with data creation; report = chat summary only. On the recurring gift record, verified: 3968525 tab ✅, 3968526 section ✅, 3968533 Add dropdown ✅ — but grid was empty.

2. User: **"use auction donation"** — switch test record
   - Found candidates via Classic Transaction search; picked **`c0a8e73c-3767-44f0-9239-cd643ec204ff`** (7/9/2026 $2,500, "1014-1203NewHHMember Household", lookup 8-10003310, rev-10002008)
   - Navigated New UI to that record — loaded fine, session still valid
   - Clicked Documentation tab → URL gained `387f861b-...-active-tab=a1e89906-890a-426a-9277-a7cb987e1a1a` → **3968525 re-verified ✅ on auction donation**
   - Datalist GET captured: `dataListId=562c3680-8b4d-4c7d-a29e-ef7f2986593c&sectionId=1d6d5998...&tabId=a1e89906...` → **3968526 re-verified ✅**
   - Grid has **3 existing rows** (one per type): Note "Hello"/da/Serino, Media link "awdawd"/Test_1, Attachment "awd"/county — all Notification="No" (AnnotationExists=False). Grid grouped by Documentation type (spec says grouped 1 level) ✅
   - Opened Note row context menu → items: **Open file (disabled), Notification (group header), Add, Edit, Delete**
   - Captured request #340 `evaluateDataListSectionActions` (sectionId 1d6d5998, tabId a1e89906) → response body parsed via PowerShell: **`481cf5ff` Add visible=true, `bda0bc7b` Edit visible=false, `35e28e23` Delete visible=false** — exact ID matches for stories 3968530/31/32 with correct AnnotationExists=False visibility logic ✅
   - Learned "Notification" in the context menu is a **group header, not a submenu** — clicking it closes the menu; the Add button below it IS Notification>Add
   - Reopened section-level Add dropdown → menu ref f28e862 with buttons Note (f28e865), Media link (f28e868), Attachment (f28e871) — about to click Note when compaction hit
</history>

<work_done>
Completed this segment (all on auction donation record c0a8e73c):
- [x] 3968525 Tab ✅ — URL active-tab param = a1e89906... exact match
- [x] 3968526 Section ✅ — datalist 562c3680 + section 1d6d5998 + tab a1e89906 in API; grid rendered, grouped by type
- [x] 3968530/31/32 Notification Add/Edit/Delete **ID + visibility verification** ✅ — server API returned exact story IDs with correct visible flags for AnnotationExists=False state (Add=visible, Edit/Delete=hidden)
- [x] Context menu enumeration: Open file (disabled on Note), Notification group, Add, Edit, Delete
- [x] 3968533 Add dropdown re-opened on auction record (3 items: Note/Media link/Attachment)
- [x] Saved artifact: `doc-section-actions-note.json` (response body of section actions API)

SQL todos (session DB): tab-section effectively done (not yet marked), add-group next; edit-group, openfile, notification, delete-group, classic-parity, report pending.

Not done:
- [ ] Add-group form submissions ×3 (capture createDataFormSession DF IDs: bbbfff4c Note / 3110e796 Media link / 7f4067c3 Attachment) — **next immediate action: click Note button ref f28e865 in open menu f28e862**
- [ ] Edit ×3 on existing rows (DF f67cb840 / 45f2d369 / 503544b4)
- [ ] Open file: type1 Media link + type2 Attachment (enabled state), verify OpenUrl/DownloadFile actions e40bf47f / 39d30b37
- [ ] Notification full cycle: Add (DF 206a9a13) → Edit (DF 662fabaf) → Delete (recordop 38a1ec6f)
- [ ] Delete ×3 on MY created rows (recordops 7ca24f25 / 0eeb0580 / df9f3658) — leaves pre-existing 3 rows intact
- [ ] Classic UI parity spot-checks
- [ ] Chat report + daily notes 2026-07-21/22 + offer #resolve/#whitelist
</work_done>

<technical_details>
**Complete Set A test matrix (verified from ADO):**

| Story | Component | XML ID | Type/Form ID | Visible Condition |
|---|---|---|---|---|
| 3968525 (New) | Tab - Documentation | `a1e89906-890a-426a-9277-a7cb987e1a1a` | Tab | — |
| 3968526 (New) | Section - Documentation | `1d6d5998-fbe1-4213-9a05-5058852255ba` | Data List `562c3680-8b4d-4c7d-a29e-ef7f2986593c`, grouped 1 level | `=Not CBool(Page.Fields!ISORDER)` |
| 3968527 (New) | Open file (types 0/1) | `e40bf47f-80d6-4a5c-9b66-9c51312785a3` | Custom Client Action `OpenUrl` | Code "0" or "1"; Enabled `=RowSelected()` |
| 3968528 (New) | Open file (type 2) | `39d30b37-374a-40b6-b274-07d2ff927923` | Custom Client Action `DownloadFile` | Code "2"; Enabled `=RowSelected()` |
| 3968529 (New) | Action Group - Notification | `6a3de92f-a8d8-4d2b-be4b-8ff444be5d18` | group containing 3 below | — |
| 3968530 (New) | Notification > Add | `481cf5ff-9fc5-4288-904d-fac96f015879` | Add via DF `206a9a13-4872-46be-815a-65a0404a7528` | Code 0 AND AnnotationExists=False |
| 3968531 (New) | Notification > Edit | `bda0bc7b-c85a-49dc-a756-5defdfb2717f` | Edit via DF `662fabaf-e113-4184-9c19-46fb63f6f233` | Code 0 AND AnnotationExists=True |
| 3968532 (New) | Notification > Delete | `35e28e23-a50b-47ab-aea8-0fafbe34a490` | RecordOp `38a1ec6f-2be0-47ef-84ac-92210b082ebf` | Code 0 AND AnnotationExists=True |
| 3968533 (Active) | Action Group - Add | `873fb047-932d-42e3-8560-a848458d07e0` | Add via DF `bbbfff4c-9fda-4249-bec9-9a9f4d531051`, page context | — |
| 3968534 (Active) | Add > Note | `6ac9164f-7127-45d1-8e61-449d1180df78` | Add via DF `bbbfff4c-9fda-4249-bec9-9a9f4d531051` | — |
| 3968535 (Active) | Add > Media link | `a63db6d1-9214-4c40-9628-f39f7f433ed3` | Add via DF `3110e796-8113-41ae-a6a5-c3452064e67f` | — |
| 3968536 (Active) | Add > Attachment | `0a14e9b9-617c-49ef-bdc3-b12e9e3a9057` | Add via DF `7f4067c3-3996-4e72-a3ff-a0e5a9340400` | — |
| 3968537 (Active) | Edit (type 0 Note) | `76b08492-89b5-4fbe-8e71-dad4e4c15425` | Edit via DF `f67cb840-7da7-4708-bf46-9eb1ab0e43f1`, default dbl-click | Code "0" |
| 3968538 (Active) | Edit (type 1 Media link) | `3d614de7-2cea-4ac7-aa41-c883ff3ac854` | Edit via DF `45f2d369-0d00-4a40-86a0-4203242fd778`, default dbl-click | Code "1" |
| 3968539 (Active) | Edit (type 2 Attachment) | `2c9725bc-6e52-4772-b146-851a01c02a13` | Edit via DF `503544b4-dde7-48c8-a1e7-9d44505a07e1`, default dbl-click | Code "2" |
| 3968540 (New) | Delete (type 0) | `0398a249-f522-4894-b4f0-395058324b6a` | RecordOp `7ca24f25-d82a-4cb7-a84d-661c95fc9709` | Code "0" |
| 3968541 (New) | Delete (type 1) | `946450ee-8d84-4454-911d-0fa00f6e6fdc` | RecordOp `0eeb0580-4872-4c05-9268-a5e89fd0e3ba` | Code "1" |
| 3968542 (New) | Delete (type 2) | `6db086bd-f9b7-4b3d-befc-6f1b64d94457` | RecordOp `df9f3658-d073-450e-9804-681bb309b428` | Code "2" |

DocumentationTypeCode: 0=Note, 1=Media link, 2=Attachment. 4 Add-group stories Active state; other 14 New (both resolvable). Data-form actions refresh entire page (refs regenerate!).

**Evidence captured on auction donation (all ✅):**
- Tab click → URL `&387f861b-6c03-486c-9ff5-9cc5bb7a5275-active-tab=a1e89906-890a-426a-9277-a7cb987e1a1a`
- Datalist GET: `WebShellDataListService.ashx?dataListId=562c3680...&sectionId=1d6d5998...&tabId=a1e89906...` [200]
- `createDataListFilterFormSession` UIModelingService POST with same datalist/section IDs [200]
- **Section actions API** (the key bulk-verification method): opening a row context menu fires `WebShellService.ashx?...&sectionId=1d6d5998...&tabId=a1e89906...&action=evaluateDataListSectionActions` → response `.actions[]` array (mostly nulls + `{caption, enabled, id, imageUrl, visible}` objects). On Note row w/o notification: 481cf5ff Add visible=true, bda0bc7b Edit visible=false, 35e28e23 Delete visible=false — matches spec conditions exactly. **Re-capture this API after adding a notification (expect Edit/Delete visible=true, Add=false) and on Media link/Attachment rows (expect all 3 hidden — Code 0 only).**
- Note: the response `.actions` array did NOT include Open file/Add/Edit/Delete grid actions in parseable form (nulls) — only the Notification group actions came through. Open file disabled state observed in UI menu instead.

**Existing grid rows on auction record (do NOT delete these — they're someone's data, but user approved test-data create+delete; only delete rows I create):**
- Note: date 7/21/2026, Type "da", Title "Hello", Author "Serino", Notification No
- Media link: 7/21/2026, Type "Test_1", Title "awdawd", Notification No
- Attachment: 7/21/2026, Type "county", Title "awd", Notification No

**UI structure quirks:**
- Context menu (menu ref f28e836 pre-compaction): menuitem Open file [disabled on Note row], menuitem "Notification" = **group header (clicking closes menu, no submenu)**, then Add/Edit/Delete buttons — Add under Notification header IS Notification>Add
- Section Add dropdown (button f28e592) → menu f28e862: Note f28e865, Media link f28e868, Attachment f28e871 — **menu currently open at compaction**
- Refs (f28eNNN) regenerate after page refresh/navigation — re-find elements after any form submit
- Snapshot >20KB → use `playwright-browser_find` with regex, or save with `filename:` + grep
- New UI loads async: 5-8s waits after navigate/click; 13 console errors = baseline noise
- Network capture: `playwright-browser_network_requests` with `filter:` regex; get body via `playwright-browser_network_request` index + `part: "response-body"` + `filename:`; parse JSON with PowerShell `ConvertFrom-Json` (Python NOT installed; Node v20.19.0 available)

**Test environment:**
- New UI: `https://app.blackbaud.com/infinity/ecrm/pages/387f861b-6c03-486c-9ff5-9cc5bb7a5275/records/c0a8e73c-3767-44f0-9239-cd643ec204ff?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`
- Classic: `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux#pageType=p&pageId=387f861b-6c03-486c-9ff5-9cc5bb7a5275&recordId=c0a8e73c-3767-44f0-9239-cd643ec204ff`
- Sessions valid; alternate auction donation if needed: `9779cac1-9636-4004-939d-b32c87abb65d`
- ADO MCP intermittent TLS timeouts — retry once

**Excel checklist methodology:** 17-item sheet; categories: Environment Setup / Data Validation (ID, DataFormInstanceId) / API & Payload / DB checks / Form submission / Post submission / CustomJS / Parity / Accessibility. Statuses ⬜/🚫(N/A)/✅/❌. Actions without forms → DF/submission categories = N/A. No DB access → DB checks = N/A (🚫).
</technical_details>

<important_files>
- `doc-section-actions-note.json` (cwd `C:\Users\Akshat.Dalmia\.copilot\chats\97af01dc-8bdc-4fce-99e0-afab32519010`)
  - Saved evaluateDataListSectionActions response proving 3968530/31/32 IDs + visibility — cite in test-case comments
- `auction-search-results.md` (same cwd)
  - All auction donation record IDs from Classic search (fallback records)
- `C:/Users/Akshat.Dalmia/.copilot/session-state/d19a3bed-f4f4-4118-b74d-7fe9a982f9e7/checkpoints/003-checklist-testing-both-uis-396.md`
  - Reference checklist-execution pattern from story 3968323
- `C:\Users\Akshat.Dalmia\.copilot\skills\resolve-story\SKILL.md`
  - Active skill — test-case comment template, task-close gotchas (no RemainingWork edits), title rename Unfinished:→WL:
- `C:\Users\Akshat.Dalmia\.copilot\skills\whitelist-stories\SKILL.md`
  - Follow-up WL PR skill
- `C:\Users\Akshat.Dalmia\.copilot\attachments\2b7ddb8f-adee-463f-8f82-56388c4f7266-Testing_Checklist - Private Sheet.xlsx`
  - The "excel parameters" (17-item checklist)
- SQL todos (session DB): 8 rows — tab-section (mark done), add-group (mark in_progress next), edit-group, openfile, notification, delete-group, classic-parity, report
- `~/.copilot/fractal/data/daily-notes/` — 2026-07-21.md and 2026-07-22.md still missing (backlog: Set B verdict + Set A testing)
</important_files>

<next_steps>
Active task: finish testing remaining Set A stories on auction donation record + deliver chat report.

Immediate (menu f28e862 was open with Note/Media link/Attachment buttons):
1. Click Note (was ref f28e865; re-find if menu closed) → "Add a note" modal → capture `createDataFormSession` (expect dataFormInstanceId `bbbfff4c-9fda-4249-bec9-9a9f4d531051`) → fill Type/Title/text → Save → page refreshes → verify new row (3968533/34)
2. Repeat Add for Media link (expect DF `3110e796...`, include a URL for Open file test) and Attachment (expect DF `7f4067c3...`, may need file upload — if blocked, note it) (3968535/36)
3. Edit tests: double-click or context-menu Edit on each of MY rows → capture DF IDs f67cb840 / 45f2d369 / 503544b4 (3968537/38/39); cancel forms after ID capture
4. Open file: select Media link row → Open file should be enabled → verify OpenUrl behavior (3968527); Attachment row → DownloadFile (3968528). Note: disabled-on-Note observation already captured
5. Notification cycle on my Note row: Add notification (DF 206a9a13) → re-open context menu + re-capture section-actions API (Edit/Delete should flip visible) → Edit (DF 662fabaf) → Delete (recordop 38a1ec6f) (3968529/30/31/32)
6. Delete my 3 rows via Delete action — confirmation prompts, capture recordop behavior (3968540/41/42) — this also cleans up test data; leave the 3 pre-existing rows untouched
7. Classic UI parity spot-check: open same record in webshell, verify Documentation tab + grid + Add menu exist
8. Update SQL todos as groups finish; compile per-story chat report (✅/🚫/❌ per checklist category with evidence)
9. Create daily notes 2026-07-22 (+ backfill 2026-07-21)
10. Offer `#resolve` for all 18 (or passing subset), then `#whitelist`

Risks: Attachment add may require real file upload (playwright-browser_file_upload can handle); page refresh after each save invalidates refs; if webshell/app session expires ask user to re-login.
</next_steps>