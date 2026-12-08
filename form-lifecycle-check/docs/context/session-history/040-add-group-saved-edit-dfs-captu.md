<overview>
Akshat is testing feature **3968524 "Tab - Documentation"** (RevenueTransactionPage) toward `#resolve` + `#allowlist` of its 18 non-order "Unfinished:" stories (Set A, 3968525–3968542). Set B (13 order-variant stories) was previously proven untestable in 5740ux. Active task: **execute the Excel testing-checklist methodology against all 18 Set A stories in the New UI (Classic parity spot-check pending), then deliver a chat-summary report**. User approved full testing including creating + deleting test data, directed me to use an **auction donation record** (`c0a8e73c-3767-44f0-9239-cd643ec204ff`). Currently mid Edit-group testing: Edit note DF verified, "Edit note" modal is open and needs to be **canceled** (Cancel button ref f28e3060) before moving to Edit on the Media link row.
</overview>

<history>
1. (Prior compacted context) All 7 Activity-tab stories resolved + allowlisted + merge-trained. Feature 3968524 mapped: Set A (18 non-order stories) testable; Set B untestable. Full test matrix with all XML/DF IDs fetched from ADO (in technical_details). User approved full test flow with data creation; report = chat summary only. On auction donation record verified: 3968525 Tab ✅, 3968526 Section ✅, 3968530/31/32 Notification IDs + visibility ✅ (via `evaluateDataListSectionActions`, AnnotationExists=False state), 3968533 Add dropdown ✅. Add-a-note form filled (with iframe/Title fill battles) and Save clicked.

2. This segment — **Add > Note verification (3968533/34)**:
   - `playwright-browser_find` for "Fractal Test Note" → row found in grid ("da / Fractal Test Note / Notification: No") → **Note saved ✅** (DF `bbbfff4c...` previously captured as request #360)

3. **Add > Media link (3968535)**:
   - Add dropdown → Media link → modal opened; network request #427: `dataFormInstanceId=3110e796-8113-41ae-a6a5-c3452064e67f` ✅
   - Typed "da" into Type → "No matches found" (Media link type table differs from Note types!) — cleared via JS evaluate
   - Filled Title="Fractal Test Media", Media URL="https://www.blackbaud.com"; Save → **validation error "Type is required."**
   - Typed "e" → options "test"/"Test_1" appeared → clicked "test" → Save → **row saved ✅** (waited via `browser_wait_for` text)

4. **Add > Attachment (3968536)**:
   - Created `fractal-test-attachment.txt` (53 bytes) in cwd via PowerShell
   - Add dropdown → Attachment → modal opened; network request #460: `dataFormInstanceId=7f4067c3-3996-4e72-a3ff-a0e5a9340400` ✅
   - Typed "c" into Type → options "Agreement Document"/"county" → clicked "county"; Title="Fractal Test Attachment"
   - Clicked "Attach file" button → file chooser modal → `playwright-browser_file_upload` with full path → file attached ("Replace file fractal-test-attachment.txt" shown)
   - Save → **row saved ✅** ("Fractal Test Attachment" visible)

5. **Edit tests started (3968537)**:
   - Updated SQL todos: tab-section→done, add-group→done, edit-group→in_progress
   - Found my Note row (f28e2565), clicked its context-menu button (f28e2572)
   - Context menu observed: **Open file disabled** (Note row — partial evidence for 3968527), **Notification submenu shows only Add** (annotation doesn't exist yet — matches 3968530-32 visibility), Edit, Delete
   - Clicked Edit → "Edit note" modal opened; network request #490: `dataFormInstanceId=f67cb840-7da7-4708-bf46-9eb1ab0e43f1&recordId=526b0c6f-20b5-45c2-8002-a6bf82062fc6` ✅ — **my note's recordId is 526b0c6f-20b5-45c2-8002-a6bf82062fc6**
   - Found Cancel button (f28e3060) — **cancel click NOT yet done** (compaction hit here)
</history>

<work_done>
Completed this segment (auction donation record c0a8e73c-3767-44f0-9239-cd643ec204ff):
- [x] **3968534 Add > Note ✅ FULL** — DF `bbbfff4c...` captured + saved + row verified in grid
- [x] **3968535 Add > Media link ✅ FULL** — DF `3110e796-8113-41ae-a6a5-c3452064e67f` (request #427) + saved (Type="test", Title="Fractal Test Media", URL=https://www.blackbaud.com)
- [x] **3968536 Add > Attachment ✅ FULL** — DF `7f4067c3-3996-4e72-a3ff-a0e5a9340400` (request #460) + saved (Type="county", Title="Fractal Test Attachment", file=fractal-test-attachment.txt)
- [x] **3968537 Edit note DF ✅** — DF `f67cb840-7da7-4708-bf46-9eb1ab0e43f1` (request #490); my note recordId=`526b0c6f-20b5-45c2-8002-a6bf82062fc6`
- [x] **Partial 3968527/29/30-32**: context menu on Note row shows Open file DISABLED + Notification>Add only (Edit/Delete hidden pre-annotation)
- [x] Created `fractal-test-attachment.txt` in cwd
- [x] SQL todos updated (tab-section done, add-group done, edit-group in_progress)

**IMMEDIATE STATE: "Edit note" modal is OPEN — must click Cancel (ref f28e3060, may need re-find) before proceeding.**

Previously completed (still valid):
- [x] 3968525 Tab ✅, 3968526 Section ✅, 3968530/31/32 ID+visibility via API ✅, 3968533 dropdown + DF ✅
- [x] Artifacts: `doc-section-actions-note.json`, `auction-search-results.md` (in cwd)

Not done:
- [ ] Cancel Edit note modal (ref f28e3060)
- [ ] Edit Media link row → capture DF `45f2d369-0d00-4a40-86a0-4203242fd778` → cancel (3968538)
- [ ] Edit Attachment row → capture DF `503544b4-dde7-48c8-a1e7-9d44505a07e1` → cancel (3968539)
- [ ] Open file: Media link row → OpenUrl enabled+click (3968527); Attachment row → DownloadFile (3968528)
- [ ] Notification cycle on MY note (recordId 526b0c6f): Add (DF 206a9a13) → save → re-check menu/API (Edit/Delete flip visible) → Edit (DF 662fabaf) → Delete (recordop 38a1ec6f) (3968529–32 full)
- [ ] Delete my 3 rows (recordops 7ca24f25 Note / 0eeb0580 Media / df9f3658 Attachment) (3968540/41/42) — cleanup
- [ ] Classic UI parity spot-check
- [ ] Compile per-story chat report per Excel checklist
- [ ] Daily notes 2026-07-22 + backfill 2026-07-21
- [ ] Offer #resolve all 18 + #allowlist
- [ ] SQL todos: edit-group→done, then openfile, notification, delete-group, classic-parity, report
- [ ] Cleanup: delete fractal-test-attachment.txt from cwd at end
</work_done>

<technical_details>
**Complete Set A test matrix (verified from ADO):**

| Story | Component | XML ID | Type/Form ID | Visible Condition |
|---|---|---|---|---|
| 3968525 (New) | Tab - Documentation | `a1e89906-890a-426a-9277-a7cb987e1a1a` | Tab | — |
| 3968526 (New) | Section - Documentation | `1d6d5998-fbe1-4213-9a05-5058852255ba` | Data List `562c3680-8b4d-4c7d-a29e-ef7f2986593c` | `=Not CBool(Page.Fields!ISORDER)` |
| 3968527 (New) | Open file (types 0/1) | `e40bf47f-80d6-4a5c-9b66-9c51312785a3` | Custom Client Action `OpenUrl` | Code 0/1; Enabled `=RowSelected()` |
| 3968528 (New) | Open file (type 2) | `39d30b37-374a-40b6-b274-07d2ff927923` | Custom Client Action `DownloadFile` | Code 2; Enabled `=RowSelected()` |
| 3968529 (New) | Action Group - Notification | `6a3de92f-a8d8-4d2b-be4b-8ff444be5d18` | group of 3 below | — |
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
- Section actions API: 481cf5ff Add visible=true, bda0bc7b Edit visible=false, 35e28e23 Delete visible=false (AnnotationExists=False) — in `doc-section-actions-note.json`
- Add Note: request #360 DF `bbbfff4c...`; Add Media: #427 DF `3110e796...`; Add Attachment: #460 DF `7f4067c3...`; Edit Note: #490 DF `f67cb840...` + recordId `526b0c6f-20b5-45c2-8002-a6bf82062fc6`
- Context menu (Note row): Open file DISABLED, Notification submenu = Add only

**My created rows (to delete at end):** Note "Fractal Test Note" (type da, recordId 526b0c6f...), Media link "Fractal Test Media" (type test, URL blackbaud.com), Attachment "Fractal Test Attachment" (type county, file fractal-test-attachment.txt). **Pre-existing rows (do NOT delete):** Note "Hello"/da/Serino, Media link "awdawd"/Test_1, Attachment "awd"/county — all Notification=No.

**SKY UX form automation gotchas (hard-won):**
- **Code-table Type comboboxes**: type 1-2 chars slowly (`slowly: true`) → autocomplete listbox → click option. **Each doc type has a DIFFERENT type table**: Note types include "da","fa","Catalog Description"...; Media link types = "test","Test_1" only; Attachment types = "Agreement Document","county". "Show all search results" opens a stacking "Select type" modal — avoid.
- **Rich-text iframe fills leak into Title** (Note form): set Title via element-level `playwright-browser_evaluate` (element.value + input/change events); set Notes body via page-level evaluate on `iframe.contentDocument.body.innerHTML`. Media link + Attachment forms have NO rich-text field — plain `fill_form` works.
- **Escape key closes the whole modal** — never use to dismiss dropdowns.
- Refs (f28eNNN) regenerate after every modal open/close AND after every grid refresh post-save — always re-find. Context menu button = first gridcell button in a row.
- File upload: click "Attach file" button → file-chooser modal state → `playwright-browser_file_upload` with absolute path. Works cleanly.
- `playwright-browser_wait_for` with `text:` is better than fixed sleeps for save verification.
- Network: `playwright-browser_network_requests` with `filter:` regex; DF ID appears as query param `dataFormInstanceId`; Edit forms also carry `recordId` (the row's record).
- Snapshot >20KB → use `playwright-browser_find` regex or `target`+`depth` scoped snapshots.
- Console errors baseline ~13-24, ignore.

**Test environment:**
- New UI: `https://app.blackbaud.com/infinity/ecrm/pages/387f861b-6c03-486c-9ff5-9cc5bb7a5275/records/c0a8e73c-3767-44f0-9239-cd643ec204ff?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky` (+active-tab param)
- Classic: `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux#pageType=p&pageId=387f861b-6c03-486c-9ff5-9cc5bb7a5275&recordId=c0a8e73c-3767-44f0-9239-cd643ec204ff`
- Record: 7/9/2026 $2,500 auction donation. Alternate: `9779cac1-9636-4004-939d-b32c87abb65d`. ADO MCP intermittent TLS timeouts — retry once.

**Excel checklist methodology:** 17-item sheet; categories: Environment Setup / Data Validation (ID, DataFormInstanceId) / API & Payload / DB checks / Form submission / Post submission / CustomJS / Parity / Accessibility. Statuses ⬜/🚫(N/A)/✅/❌. Actions without forms → DF/submission = N/A; no DB access → DB checks 🚫.
</technical_details>

<important_files>
- `doc-section-actions-note.json` (cwd `C:\Users\Akshat.Dalmia\.copilot\chats\97af01dc-8bdc-4fce-99e0-afab32519010`)
  - evaluateDataListSectionActions response proving 3968530/31/32 IDs + visibility (AnnotationExists=False state) — cite in test-case comments; re-capture post-notification-add
- `fractal-test-attachment.txt` (same cwd)
  - Test upload file — delete at end of task
- `auction-search-results.md` (same cwd)
  - Fallback auction donation record IDs
- `C:\Users\Akshat.Dalmia\.copilot\skills\resolve-story\SKILL.md`
  - Active skill — test-case comment format (dash-bullet HTML, OUTCOME: PASS), task-close gotchas (no RemainingWork edits), title rename Unfinished:→WL:
- `C:\Users\Akshat.Dalmia\.copilot\skills\allowlist-stories\SKILL.md`
  - Follow-up WL PR skill
- `C:\Users\Akshat.Dalmia\.copilot\attachments\2b7ddb8f-adee-463f-8f82-56388c4f7266-Testing_Checklist - Private Sheet.xlsx`
  - The "excel parameters" (17-item checklist) driving the report format
- SQL todos (session DB): 8 rows — tab-section ✅done, add-group ✅done, edit-group 🔵in_progress, openfile, notification, delete-group, classic-parity, report (pending)
- `~/.copilot/fractal/data/daily-notes/` — 2026-07-21.md and 2026-07-22.md still missing (backlog: Set B verdict + Set A testing)
</important_files>

<next_steps>
Active task: finish Set A testing on auction donation record + deliver chat report.

**IMMEDIATE: "Edit note" modal is OPEN.** Click Cancel (was ref f28e3060 — re-find via `/button "Cancel"/` if stale).

Then in order:
1. Media link row ("Fractal Test Media") → context menu (first gridcell button) → Edit → verify DF `45f2d369...` in network → also note Open file ENABLED state in menu → Cancel (3968538)
2. Attachment row ("Fractal Test Attachment") → context menu → Edit → verify DF `503544b4...` → Cancel (3968539)
3. Open file test: Media link row context menu → Open file (enabled) → click → verify new tab to blackbaud.com (OpenUrl, 3968527); Attachment row → Open file → DownloadFile (3968528)
4. Notification cycle on my Note row (recordId 526b0c6f): context menu → Notification > Add (expect DF `206a9a13...`) → fill+save → re-open menu (Edit/Delete now visible, Add hidden; optionally re-capture evaluateDataListSectionActions) → Notification > Edit (DF `662fabaf...`, cancel) → Notification > Delete (recordop `38a1ec6f...`, confirm) (3968529–32)
5. Delete my 3 rows via context-menu Delete + confirmation — capture recordops `7ca24f25` (Note) / `0eeb0580` (Media) / `df9f3658` (Attachment) in network (3968540/41/42)
6. Classic UI parity spot-check (open Classic URL, verify Documentation tab + grid + Add menu)
7. Update SQL todos as groups complete; compile per-story chat report (✅/🚫/❌ per Excel checklist category + evidence); daily notes 2026-07-22 + backfill 2026-07-21; offer #resolve all 18 then #allowlist
8. Cleanup: delete fractal-test-attachment.txt

Risks: refs regenerate after every save/refresh — re-find rows each time; Delete recordops fire `recordOperation`-type requests (filter network accordingly); notification Add form may have its own required fields.
</next_steps>