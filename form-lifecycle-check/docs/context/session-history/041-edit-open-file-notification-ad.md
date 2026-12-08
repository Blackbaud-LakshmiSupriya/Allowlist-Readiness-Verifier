<overview>
Akshat is testing feature **3968524 "Tab - Documentation"** (RevenueTransactionPage) toward `#resolve` + `#whitelist` of its 18 non-order "Unfinished:" stories (Set A, 3968525–3968542). Set B (13 order-variant stories) was previously proven untestable in 5740ux. Active task: **execute the Excel testing-checklist methodology against all 18 Set A stories in the New UI (Classic parity spot-check pending), then deliver a chat-summary report**. User approved full testing including creating + deleting test data, directed me to use an **auction donation record** (`c0a8e73c-3767-44f0-9239-cd643ec204ff`). Currently mid Notification cycle: notification Add saved successfully (banner visible), which triggered a **full page reload — Documentation grid is still loading (progressbar)**; must wait for grid, then verify Notification Edit/Delete menu flip.
</overview>

<history>
1. (Prior compacted context) All 7 Activity-tab stories resolved + whitelisted + merge-trained. Feature 3968524 mapped: Set A (18 non-order) testable; Set B untestable. Full test matrix fetched from ADO (in technical_details). On auction donation record verified: 3968525 Tab ✅, 3968526 Section ✅, 3968530/31/32 IDs + visibility via API ✅, 3968533 Add dropdown ✅, 3968534 Add Note ✅ (saved), 3968535 Add Media link ✅ (saved), 3968536 Add Attachment ✅ (file uploaded + saved), 3968537 Edit note DF ✅ (`f67cb840...`, my note recordId `526b0c6f-20b5-45c2-8002-a6bf82062fc6`).

2. This segment — **Edit group completion**:
   - Canceled the open "Edit note" modal (Notes body round-trip confirmed: "Automated test note - safe to delete.")
   - Media link row context menu: **Open file ENABLED, Edit, Delete — NO Notification group** (correct, Code 0 only) → Edit → network #507: DF `45f2d369-0d00-4a40-86a0-4203242fd778` + recordId `4f939a5d-be49-4df0-a8a4-47025971854c` ✅ (3968538) → canceled (Media URL round-trip confirmed)
   - Attachment row context menu: same menu shape (Open file enabled, no Notification) → Edit → network #526: DF `503544b4-dde7-48c8-a1e7-9d44505a07e1` + recordId `b057c16b-50d3-4a68-b23e-3a32d50859be` ✅ (3968539) → canceled (filename round-trip confirmed)
   - SQL todos: edit-group→done, openfile→in_progress

3. **Open file tests**:
   - Media link row → Open file → **new tab opened to https://www.blackbaud.com** ✅ (3968527 OpenUrl) → closed tab
   - Attachment row → Open file → **download event fired: "Downloading file fractal-test-attachment.txt"**, saved to `.playwright-mcp\fractal-test-attachment.txt` ✅ (3968528 DownloadFile)
   - SQL todos: openfile→done, notification→in_progress

4. **Notification cycle started (3968529–32)**:
   - My Note row context menu → confirmed again: Open file DISABLED, Notification submenu = Add only → clicked Add
   - "Add notification" modal opened; network #559: DF `206a9a13-4872-46be-815a-65a0404a7528` with `contextRecordId=526b0c6f...` (my note) ✅ (3968530)
   - Form fields: checkbox "Display in notification window", End date, Displays for (All users/Selected users), Selection picker (disabled when All users)
   - Checkbox click on input timed out (label intercepts pointer events) → clicked the **label wrapper** instead ✅
   - Save → notification saved; page now shows alert banner `Notifications: "Fractal Test Note"` ✅
   - **Save triggered a FULL PAGE RELOAD** (console errors jumped 26→83, all refs regenerated f28e35xx range); Documentation tab is selected but the section grid is still showing a progressbar after 13+ seconds of waiting — grid not yet loaded when compaction hit
</history>

<work_done>
Completed this segment (auction donation record c0a8e73c-3767-44f0-9239-cd643ec204ff):
- [x] **3968538 Edit media link ✅ FULL** — DF `45f2d369...` (request #507), fields round-trip, canceled
- [x] **3968539 Edit attachment ✅ FULL** — DF `503544b4...` (request #526), filename round-trip, canceled
- [x] **3968527 Open file (types 0/1) ✅** — disabled on Note row; ENABLED on Media link row; click → new tab to blackbaud.com (OpenUrl)
- [x] **3968528 Open file (type 2) ✅** — Attachment row → download event fractal-test-attachment.txt (DownloadFile)
- [x] **3968530 Notification > Add ✅ FULL** — DF `206a9a13...` (request #559, contextRecordId = my note 526b0c6f), form saved with "Display in notification window" checked, All users; banner now shows on page
- [x] **3968529 partial** — Notification group ABSENT on Media/Attachment rows (Code 0 condition verified); submenu Add-only pre-annotation verified
- [x] SQL todos updated: edit-group→done, openfile→done, notification→in_progress

**IMMEDIATE STATE: page fully reloaded after notification save. Documentation tab selected (tabpanel ref f28e3638) but section grid still loading (progressbar f28e3654). Must wait for grid rows to appear, then continue notification cycle.**

Previously completed (still valid): 3968525 ✅, 3968526 ✅, 3968533 ✅, 3968534 ✅, 3968535 ✅, 3968536 ✅, 3968537 ✅ (DFs captured, rows saved)

Not done:
- [ ] Wait for grid; re-open my Note row context menu → verify Notification submenu now shows **Edit + Delete (Add hidden)** (3968531/32 visibility flip; optionally re-capture evaluateDataListSectionActions API)
- [ ] Notification > Edit → capture DF `662fabaf-e113-4184-9c19-46fb63f6f233` → cancel (3968531)
- [ ] Notification > Delete → confirm → capture recordop `38a1ec6f-2be0-47ef-84ac-92210b082ebf` (3968532) — banner should disappear
- [ ] Delete my 3 rows via context-menu Delete + confirm — capture recordops `7ca24f25` (Note) / `0eeb0580` (Media) / `df9f3658` (Attachment) (3968540/41/42)
- [ ] Classic UI parity spot-check (Classic URL, verify tab + grid + Add menu)
- [ ] SQL todos: notification→done, delete-group, classic-parity, report
- [ ] Compile per-story chat report (✅/🚫/❌ per Excel checklist categories + evidence)
- [ ] Daily notes 2026-07-22 + backfill 2026-07-21
- [ ] Offer #resolve all 18 + #whitelist
- [ ] Cleanup: delete `fractal-test-attachment.txt` from cwd (and `.playwright-mcp\fractal-test-attachment.txt` download copy)
</work_done>

<technical_details>
**Complete Set A test matrix (verified from ADO):**

| Story | Component | XML ID | Type/Form ID | Visible Condition |
|---|---|---|---|---|
| 3968525 (New) | Tab - Documentation | `a1e89906-890a-426a-9277-a7cb987e1a1a` | Tab | — |
| 3968526 (New) | Section - Documentation | `1d6d5998-fbe1-4213-9a05-5058852255ba` | Data List `562c3680-8b4d-4c7d-a29e-ef7f2986593c` | `=Not CBool(Page.Fields!ISORDER)` |
| 3968527 (New) | Open file (types 0/1) | `e40bf47f-80d6-4a5c-9b66-9c51312785a3` | Custom Client Action `OpenUrl` | Code 0/1; Enabled `=RowSelected()` |
| 3968528 (New) | Open file (type 2) | `39d30b37-374a-40b6-b274-07d2ff927923` | Custom Client Action `DownloadFile` | Code 2; Enabled `=RowSelected()` |
| 3968529 (New) | Action Group - Notification | `6a3de92f-a8d8-4d2b-be4b-8ff444be5d18` | group of 3 below | Code 0 only |
| 3968530 (New) | Notification > Add | `481cf5ff-9fc5-4288-904d-fac96f015879` | Add DF `206a9a13-4872-46be-815a-65a0404a7528` | Code 0 AND AnnotationExists=False |
| 3968531 (New) | Notification > Edit | `bda0bc7b-c85a-49dc-a756-5defdfb2717f` | Edit DF `662fabaf-e113-4184-9c19-46fb63f6f233` | Code 0 AND AnnotationExists=True |
| 3968532 (New) | Notification > Delete | `35e28e23-a50b-47ab-aea8-0fafbe34a490` | RecordOp `38a1ec6f-2be0-47ef-84ac-92210b082ebf` | Code 0 AND AnnotationExists=True |
| 3968533 (Active) | Action Group - Add | `873fb047-932d-42e3-8560-a848458d07e0` | Add DF `bbbfff4c-9fda-4249-bec9-9a9f4d531051` | — |
| 3968534 (Active) | Add > Note | `6ac9164f-7127-45d1-8e61-449d1180df78` | Add DF `bbbfff4c-9fda-4249-bec9-9a9f4d531051` | — |
| 3968535 (Active) | Add > Media link | `a63db6d1-9214-4c40-9628-f39f7f433ed3` | Add DF `3110e796-8113-41ae-a6a5-c3452064e67f` | — |
| 3968536 (Active) | Add > Attachment | `0a14e9b9-617c-49ef-bdc3-b12e9e3a9057` | Add DF `7f4067c3-3996-4e72-a3ff-a0e5a9340400` | — |
| 3968537 (Active) | Edit (type 0 Note) | `76b08492-89b5-4fbe-8e71-dad4e4c15425` | Edit DF `f67cb840-7da7-4708-bf46-9eb1ab0e43f1` | Code 0 |
| 3968538 (Active) | Edit (type 1 Media link) | `3d614de7-2cea-4ac7-aa41-c883ff3ac854` | Edit DF `45f2d369-0d00-4a40-86a0-4203242fd778` | Code 1 |
| 3968539 (Active) | Edit (type 2 Attachment) | `2c9725bc-6e52-4772-b146-851a01c02a13` | Edit DF `503544b4-dde7-48c8-a1e7-9d44505a07e1` | Code 2 |
| 3968540 (New) | Delete (type 0) | `0398a249-f522-4894-b4f0-395058324b6a` | RecordOp `7ca24f25-d82a-4cb7-a84d-661c95fc9709` | Code 0 |
| 3968541 (New) | Delete (type 1) | `946450ee-8d84-4454-911d-0fa00f6e6fdc` | RecordOp `0eeb0580-4872-4c05-9268-a5e89fd0e3ba` | Code 1 |
| 3968542 (New) | Delete (type 2) | `6db086bd-f9b7-4b3d-befc-6f1b64d94457` | RecordOp `df9f3658-d073-450e-9804-681bb309b428` | Code 2 |

DocumentationTypeCode: 0=Note, 1=Media link, 2=Attachment. 4 Add-group stories Active; other 14 New (both resolvable per skill).

**Evidence captured (all ✅):**
- Tab: URL gains `&387f861b-...-active-tab=a1e89906-...`
- Section: `WebShellDataListService.ashx?dataListId=562c3680...&sectionId=1d6d5998...&tabId=a1e89906...` [200]
- Section actions API (`doc-section-actions-note.json`): 481cf5ff Add visible=true, bda0bc7b Edit visible=false, 35e28e23 Delete visible=false (AnnotationExists=False state)
- Add Note #360 DF `bbbfff4c...`; Add Media #427 DF `3110e796...`; Add Attachment #460 DF `7f4067c3...`; Edit Note #490 DF `f67cb840...` recordId `526b0c6f-20b5-45c2-8002-a6bf82062fc6`; Edit Media #507 DF `45f2d369...` recordId `4f939a5d...`; Edit Attachment #526 DF `503544b4...` recordId `b057c16b...`; Notification Add #559 DF `206a9a13...` contextRecordId=`526b0c6f...`
- Open file: Note row DISABLED; Media row → new tab blackbaud.com; Attachment row → download event
- Notification group only on Note rows (absent on Media/Attachment menus)

**My created rows (to delete at end):** Note "Fractal Test Note" (type da, recordId 526b0c6f..., NOW HAS NOTIFICATION — delete notification first), Media link "Fractal Test Media" (type test, recordId 4f939a5d...), Attachment "Fractal Test Attachment" (type county, recordId b057c16b...). **Pre-existing rows (do NOT delete):** Note "Hello"/da/Serino, Media link "awdawd"/Test_1, Attachment "awd"/county.

**SKY UX form automation gotchas (hard-won):**
- **Notification save triggers FULL PAGE RELOAD** (banner appears at top; console errors jump; ALL refs regenerate; Documentation tab stays selected via URL param but grid re-loads slowly ~15s+). Wait for grid text (e.g. "Media link" row) before proceeding.
- **SKY checkbox inputs can't be clicked directly** (label intercepts pointer events) — click the label wrapper generic instead.
- Code-table Type comboboxes: type 1-2 chars `slowly: true` → click autocomplete option. Each doc type has DIFFERENT type table (Note: "da","fa"...; Media: "test","Test_1"; Attachment: "Agreement Document","county").
- Rich-text iframe fills leak into Title (Note form only): set Title via element-level evaluate; Notes body via `iframe.contentDocument.body.innerHTML`.
- Escape closes whole modal — never use for dropdowns.
- Refs (f28eNNN) regenerate after every modal open/close, grid refresh, and page reload — always re-find. Context menu button = first gridcell button in row. `getByLabel('Context menu').nth(N)` — N varies by row (Note=1, Media=3, Attachment=5 pre-reload).
- File upload: "Attach file" button → file-chooser → `playwright-browser_file_upload` absolute path.
- `browser_wait_for` `text:` beats sleeps; network via `browser_network_requests` `filter:` regex; DF ID = `dataFormInstanceId` param, Edit forms carry `recordId`, notification forms carry `contextRecordId` = parent row's record.
- Snapshot >20KB → use `find` regex or `target`+`depth` scoped snapshots.

**Test environment:**
- New UI: `https://app.blackbaud.com/infinity/ecrm/pages/387f861b-6c03-486c-9ff5-9cc5bb7a5275/records/c0a8e73c-3767-44f0-9239-cd643ec204ff?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky` (+`&387f861b-6c03-486c-9ff5-9cc5bb7a5275-active-tab=a1e89906-890a-426a-9277-a7cb987e1a1a`)
- Classic: `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux#pageType=p&pageId=387f861b-6c03-486c-9ff5-9cc5bb7a5275&recordId=c0a8e73c-3767-44f0-9239-cd643ec204ff&tabId=a1e89906-890a-426a-9277-a7cb987e1a1a` (page has "Switch to Classic experience" link with this exact URL)
- Record: 7/9/2026 $2,500 auction donation (constituent 1014-1203NewHHMember Household). Alternate: `9779cac1-9636-4004-939d-b32c87abb65d`. ADO MCP intermittent TLS timeouts — retry once.

**Excel checklist methodology:** 17-item sheet; categories: Environment Setup / Data Validation (ID, DataFormInstanceId) / API & Payload / DB checks / Form submission / Post submission / CustomJS / Parity / Accessibility. Statuses ⬜/🚫(N/A)/✅/❌. Actions without forms → DF/submission = N/A; no DB access → DB checks 🚫.
</technical_details>

<important_files>
- `doc-section-actions-note.json` (cwd `C:\Users\Akshat.Dalmia\.copilot\chats\97af01dc-8bdc-4fce-99e0-afab32519010`)
  - evaluateDataListSectionActions response proving 3968530/31/32 IDs + visibility (AnnotationExists=False) — cite in test-case comments; optionally re-capture now that AnnotationExists=True
- `fractal-test-attachment.txt` (same cwd)
  - Test upload file — delete at end (also downloaded copy in `.playwright-mcp\`)
- `auction-search-results.md` (same cwd)
  - Fallback auction donation record IDs
- `C:\Users\Akshat.Dalmia\.copilot\skills\resolve-story\SKILL.md`
  - Active skill — test-case comment format (dash-bullet HTML, OUTCOME: PASS), task-close gotchas, title rename Unfinished:→WL:
- `C:\Users\Akshat.Dalmia\.copilot\skills\whitelist-stories\SKILL.md`
  - Follow-up WL PR skill
- `C:\Users\Akshat.Dalmia\.copilot\attachments\2b7ddb8f-adee-463f-8f82-56388c4f7266-Testing_Checklist - Private Sheet.xlsx`
  - The "excel parameters" (17-item checklist) driving the report format
- SQL todos (session DB): tab-section ✅, add-group ✅, edit-group ✅, openfile ✅, notification 🔵in_progress, delete-group ⬜, classic-parity ⬜, report ⬜
- `~/.copilot/fractal/data/daily-notes/` — 2026-07-21.md and 2026-07-22.md still missing (backlog: Set B verdict + Set A testing)
</important_files>

<next_steps>
Active task: finish Set A testing + deliver chat report.

**IMMEDIATE: Documentation grid is reloading after notification-save page refresh (tabpanel f28e3638, progressbar showing). Wait/poll via `browser_wait_for` text "Fractal Test Media" (may take 15s+; if stuck, click Documentation tab or reload URL with active-tab param).**

Then in order:
1. My Note row context menu → verify Notification submenu now = **Edit + Delete, no Add** (3968531/32 visibility) → Notification > Edit → capture DF `662fabaf...` → Cancel (3968531)
2. Notification > Delete → confirmation → capture recordop `38a1ec6f...` in network → banner should clear (3968532)
3. Delete my 3 rows (context menu → Delete → confirm): Note → recordop `7ca24f25...` (3968540), Media → `0eeb0580...` (3968541), Attachment → `df9f3658...` (3968542). Filter network for each recordop GUID.
4. Classic UI parity spot-check — use "Switch to Classic experience" link URL; verify Documentation tab + grid + Add menu render in webshell
5. SQL todos: notification→done, delete-group→done, classic-parity→done, report→in_progress
6. Compile per-story chat report: 18 rows × Excel checklist categories (✅/🚫 N/A) + evidence GUIDs/request numbers
7. Daily notes 2026-07-22 + backfill 2026-07-21 (Set B verdict, merge train, Set A testing)
8. Offer `#resolve` all 18 (batch, sequential) then `#whitelist`
9. Cleanup: delete fractal-test-attachment.txt (cwd + .playwright-mcp copy)

Risks: refs all regenerated post-reload (f28e35xx+); context-menu nth() indexes may shift; Note row now has Notification=Yes in grid; delete note's notification BEFORE deleting the note row (or note delete may cascade — either way capture recordop).
</next_steps>