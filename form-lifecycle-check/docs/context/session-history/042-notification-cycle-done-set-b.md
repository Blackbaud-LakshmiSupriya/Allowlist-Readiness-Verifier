<overview>
Akshat is testing feature **3968524 "Tab - Documentation"** (RevenueTransactionPage) toward `#resolve` + `#allowlist` of its 18 non-order "Unfinished:" stories (Set A, 3968525–3968542). Set B (12 order-variant stories, 3968543–3968555 excl. 3968544 which is already WL:/Resolved) was proven untestable in 5740ux (no ISORDER=1 revenue records). Active tasks: (1) **IMMEDIATE — apply the existing ADO tag "deferred release" to all 12 Set B stories** (user command just received, no work done on it yet), and (2) finish Set A New-UI testing (mid Delete-group cycle: Note-row context menu just opened for Delete), then Classic parity spot-check, then per-story chat report against the Excel checklist, then offer `#resolve` all 18 + `#allowlist`.
</overview>

<history>
1. (Prior compacted context) Activity-tab stories all resolved/allowlisted. Feature 3968524 mapped: Set A (18 non-order) testable, Set B untestable. On auction donation record `c0a8e73c-3767-44f0-9239-cd643ec204ff`, verified: 3968525 Tab, 3968526 Section, 3968533 Add group, 3968534 Add Note, 3968535 Add Media, 3968536 Add Attachment, 3968537 Edit Note, 3968538 Edit Media, 3968539 Edit Attachment, 3968527 Open file (OpenUrl new tab), 3968528 Open file (DownloadFile), 3968530 Notification Add (saved — triggered full page reload, banner appeared).

2. This segment — **Notification Edit/Delete verification (3968529/31/32)**:
   - Page reloaded via navigate with active-tab URL param; grid loaded (waited for "Fractal Test Media")
   - Note row context menu → **Notification submenu flipped to Edit + Delete (Add gone)** ✅ (3968529 group + visibility conditions)
   - Captured `evaluateDataListSectionActions` response (request #279) → saved `doc-section-actions-note-with-annotation.json`: Add `481cf5ff` visible=**false**, Edit `bda0bc7b` visible=**true**, Delete `35e28e23` visible=**true** (AnnotationExists=True state) ✅
   - Notification > Edit → request #286: `createDataFormSession` with DF `662fabaf-e113-4184-9c19-46fb63f6f233` + `recordId=526b0c6f-20b5-45c2-8002-a6bf82062fc6` ✅ (3968531) → "Edit notification" modal confirmed (checkbox still checked) → closed via Close modal button
   - Notification > Delete → alertdialog "Are you sure you want to delete this notification?" → clicked Delete → request #303: `recordOperationPerform` with `recordOperationId=38a1ec6f-2be0-47ef-84ac-92210b082ebf` + recordId `526b0c6f...` [200] ✅ (3968532) → notification banner GONE from page ✅
   - SQL todos: notification→done, delete-group→in_progress
   - Started row Delete cycle (3968540): re-found Note row (refs regenerate constantly), **clicked its context menu — menu was opening when interrupted**

3. User asked: "For the order ids which cannot be tested can you give me that list?"
   - Fetched feature 3968524 relations + batch-fetched 3968543–3968555 titles/states
   - Delivered Set B list: **12 untestable** (3968543, 3968545–3968555). Discovered 3968544 (Open file TypeCode 0) in that ID range is already **WL:/Resolved** — so 12, not 13, remain
   - Feature state is "Ready", iteration Products\2026\Block 5, parent 3968028

4. User commanded: **"Mark them with the existing tag called deferred release: 3968543 3968545 3968546 3968547 3968548 3968549 3968550 3968551 3968552 3968553 3968554 3968555"** — NOT yet executed (compaction hit).
</history>

<work_done>
Completed this segment (auction donation record c0a8e73c-3767-44f0-9239-cd643ec204ff):
- [x] **3968529 Notification group ✅ FULL** — submenu Add-only before annotation, Edit+Delete after; group absent on Media/Attachment rows (Code 0 only)
- [x] **3968531 Notification Edit ✅ FULL** — DF `662fabaf...` captured (request #286), modal opened with state intact, canceled
- [x] **3968532 Notification Delete ✅ FULL** — confirmation prompt → recordOp `38a1ec6f...` fired (request #303), banner cleared
- [x] Saved `doc-section-actions-note-with-annotation.json` (in cwd) — API proof of visibility flip
- [x] SQL todos: notification→done, delete-group→in_progress

**IMMEDIATE STATE (browser):** On New UI Documentation tab. Note row context menu click was just issued (last action, result not observed). All 3 test rows still exist: Note "Fractal Test Note" (notification now deleted), Media "Fractal Test Media", Attachment "Fractal Test Attachment".

**IMMEDIATE STATE (user command):** Tag 12 Set B stories with existing tag "deferred release" — NOT STARTED.

Remaining Set A work:
- [ ] Delete my 3 rows via context menu → confirm: Note → recordop `7ca24f25-d82a-4cb7-a84d-661c95fc9709` (3968540), Media → `0eeb0580-4872-4c05-9268-a5e89fd0e3ba` (3968541), Attachment → `df9f3658-d073-450e-9804-681bb309b428` (3968542)
- [ ] Classic UI parity spot-check
- [ ] SQL todos: delete-group→done, classic-parity, report
- [ ] Per-story chat report (18 rows × Excel checklist)
- [ ] Daily notes 2026-07-22/23 + backfill 2026-07-21
- [ ] Offer #resolve all 18 + #allowlist
- [ ] Cleanup: fractal-test-attachment.txt (cwd + .playwright-mcp copies)
</work_done>

<technical_details>
**Set B untestable list (12) for "deferred release" tagging:** 3968543 (Section-Orders), 3968545 (Open file Conditional), 3968546 (Add group), 3968547 (Add Note), 3968548 (Add Media), 3968549 (Add Attachment), 3968550/51/52 (Edit TC 0/1/2), 3968553/54/55 (Delete TC 0/1/2). All State=New. 3968544 EXCLUDED (already WL:/Resolved). Tagging method: `ado-wit_update_work_item` with op add `/fields/System.Tags` value `"deferred release"` — ADO merges/appends tags via semicolon; safest is fetch current tags then set combined string, or just add op with existing+new. Run sequentially (rate limits, intermittent TLS — retry once).

**Complete Set A test matrix (all evidence now captured):**

| Story | Component | Form/Op ID | Evidence |
|---|---|---|---|
| 3968525 | Tab | — | URL active-tab param ✅ |
| 3968526 | Section | DataList `562c3680-8b4d-4c7d-a29e-ef7f2986593c` | dataListId request ✅ |
| 3968527 | Open file (0/1) | OpenUrl | disabled on Note; Media→new tab blackbaud.com ✅ |
| 3968528 | Open file (2) | DownloadFile | download event fractal-test-attachment.txt ✅ |
| 3968529 | Notification group | — | Code-0-only + submenu flip ✅ |
| 3968530 | Notif Add | DF `206a9a13-4872-46be-815a-65a0404a7528` | req #559 prior segment ✅ |
| 3968531 | Notif Edit | DF `662fabaf-e113-4184-9c19-46fb63f6f233` | req #286 ✅ |
| 3968532 | Notif Delete | RecordOp `38a1ec6f-2be0-47ef-84ac-92210b082ebf` | req #303 ✅ |
| 3968533 | Add group | — | dropdown 3 items ✅ |
| 3968534 | Add Note | DF `bbbfff4c-9fda-4249-bec9-9a9f4d531051` | ✅ saved |
| 3968535 | Add Media | DF `3110e796-8113-41ae-a6a5-c3452064e67f` | ✅ saved |
| 3968536 | Add Attachment | DF `7f4067c3-3996-4e72-a3ff-a0e5a9340400` | ✅ saved |
| 3968537 | Edit Note | DF `f67cb840-7da7-4708-bf46-9eb1ab0e43f1`, recordId `526b0c6f-20b5-45c2-8002-a6bf82062fc6` | ✅ |
| 3968538 | Edit Media | DF `45f2d369-0d00-4a40-86a0-4203242fd778`, recordId `4f939a5d-be49-4df0-a8a4-47025971854c` | ✅ |
| 3968539 | Edit Attachment | DF `503544b4-dde7-48c8-a1e7-9d44505a07e1`, recordId `b057c16b-50d3-4a68-b23e-3a32d50859be` | ✅ |
| 3968540 | Delete (0) | RecordOp `7ca24f25-d82a-4cb7-a84d-661c95fc9709` | PENDING |
| 3968541 | Delete (1) | RecordOp `0eeb0580-4872-4c05-9268-a5e89fd0e3ba` | PENDING |
| 3968542 | Delete (2) | RecordOp `df9f3658-d073-450e-9804-681bb309b428` | PENDING |

**Delete flow (learned from notification delete):** context menu → Delete button → alertdialog confirmation with "Delete" + "No" buttons → click Delete → capture recordOperationPerform request via `browser_network_requests` filter on recordop GUID. Grid refreshes after (wait for remaining row text).

**Rows to delete (mine):** Note "Fractal Test Note"/da/7-22, Media "Fractal Test Media"/test, Attachment "Fractal Test Attachment"/county. **Pre-existing rows DO NOT DELETE:** Note "Hello"/da/Serino, Media "awdawd"/Test_1, Attachment "awd"/county.

**Context menu structure (Note row):** menu contains: Open file (disabled), "Notification" submenu item, then Edit, Delete (these two are the NOTIFICATION submenu's items rendered flat at refs f39e575/578 when submenu present), then second Edit (f39e581), second Delete (f39e584) = the row's own Edit/Delete. After notification deletion the submenu should revert to Add-only — the row Delete may shift position. Verify which Delete button targets the row (use the LAST Delete in menu, or check submenu state first).

**SKY UX automation gotchas (carry forward):** refs regenerate after every modal/grid refresh/reload — always re-find via `browser_find` text; snapshot >20KB → use find/target+depth; notification save caused full page reload (banner); checkbox needs label-wrapper click; Escape closes whole modal; `browser_wait_for` text beats sleeps; DF ID = `dataFormInstanceId` param, Edit carries `recordId`, notification carries `contextRecordId`; download files land in `.playwright-mcp\`.

**Test environment:**
- New UI: `https://app.blackbaud.com/infinity/ecrm/pages/387f861b-6c03-486c-9ff5-9cc5bb7a5275/records/c0a8e73c-3767-44f0-9239-cd643ec204ff?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky&387f861b-6c03-486c-9ff5-9cc5bb7a5275-active-tab=a1e89906-890a-426a-9277-a7cb987e1a1a`
- Classic: `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux#pageType=p&pageId=387f861b-6c03-486c-9ff5-9cc5bb7a5275&recordId=c0a8e73c-3767-44f0-9239-cd643ec204ff&tabId=a1e89906-890a-426a-9277-a7cb987e1a1a`
- Feature 3968524: State "Ready", iteration Products\2026\Block 5, parent 3968028, tag RevenueTransactionPage. ADO MCP has intermittent TLS timeouts — retry once.

**Excel checklist methodology:** 17-item sheet; categories: Environment Setup / Data Validation (ID, DataFormInstanceId) / API & Payload / DB checks / Form submission / Post submission / CustomJS / Parity / Accessibility. Statuses ⬜/🚫(N/A)/✅/❌. Actions without forms → DF/submission = N/A; no DB access → DB checks 🚫.
</technical_details>

<important_files>
- `doc-section-actions-note-with-annotation.json` (cwd `C:\Users\Akshat.Dalmia\.copilot\chats\97af01dc-8bdc-4fce-99e0-afab32519010`)
  - NEW this segment — API proof of AnnotationExists=True visibility: Add visible=false, Edit/Delete visible=true (3968529/30/31/32 evidence)
- `doc-section-actions-note.json` (same cwd)
  - Earlier AnnotationExists=False state: Add visible=true, Edit/Delete visible=false
- `fractal-test-attachment.txt` (cwd + `.playwright-mcp\` download copy)
  - Test file — delete both at end
- `C:\Users\Akshat.Dalmia\.copilot\skills\resolve-story\SKILL.md`
  - Active skill — test-case comment format, task-close gotchas, Unfinished:→WL: rename
- `C:\Users\Akshat.Dalmia\.copilot\skills\allowlist-stories\SKILL.md`
  - Follow-up WL PR skill
- `C:\Users\Akshat.Dalmia\.copilot\attachments\2b7ddb8f-adee-463f-8f82-56388c4f7266-Testing_Checklist - Private Sheet.xlsx`
  - Excel checklist driving report format
- SQL todos (session DB): tab-section ✅, add-group ✅, edit-group ✅, openfile ✅, notification ✅, delete-group 🔵in_progress, classic-parity ⬜, report ⬜
- `~/.copilot/fractal/data/daily-notes/` — 2026-07-21/22/23.md all missing (backlog)
</important_files>

<next_steps>
**IMMEDIATE (user's explicit command):** Add existing tag **"deferred release"** to these 12 stories: 3968543, 3968545, 3968546, 3968547, 3968548, 3968549, 3968550, 3968551, 3968552, 3968553, 3968554, 3968555. Sequential `ado-wit_update_work_item` calls — fetch each story's current `System.Tags` first (they likely have "RevenueTransactionPage"), then add op with combined `"existing; deferred release"` value (ADO tags are semicolon-separated; a plain add op with just the new tag may overwrite — safer to append to fetched value). Confirm exact casing of the existing tag if possible (user wrote "deferred release"). Report a summary table when done.

Then resume Set A finish line:
1. Browser: check state of the Note-row context menu that was just clicked (may be open) — click the row's **Delete** (last Delete in menu) → confirm → capture recordop `7ca24f25...` (3968540)
2. Media row → Delete → confirm → recordop `0eeb0580...` (3968541)
3. Attachment row → Delete → confirm → recordop `df9f3658...` (3968542)
4. Verify grid returns to 3 pre-existing rows only
5. Classic parity spot-check (Classic URL above)
6. SQL todos: delete-group→done, classic-parity→done, report→in_progress
7. Compile per-story chat report (18 × Excel categories with evidence GUIDs)
8. Daily notes 2026-07-23 + backfill 21st/22nd
9. Offer #resolve all 18 + #allowlist
10. Cleanup test files
</next_steps>