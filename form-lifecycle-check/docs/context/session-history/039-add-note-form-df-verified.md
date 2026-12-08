<overview>
Akshat is testing feature **3968524 "Tab - Documentation"** (RevenueTransactionPage) toward `#resolve` + `#allowlist` of its 18 non-order "Unfinished:" stories (Set A). Set B (13 order-variant stories) was previously proven untestable in 5740ux. Active task: **execute the Excel testing-checklist methodology against all 18 Set A stories in Classic + New UI, then deliver a chat-summary report**. User approved full testing including creating + deleting test data, and directed me to use an **auction donation record**. Currently mid Add-group testing: just clicked Save on the "Add a note" form (DF ID already captured ✅) and was waiting for the page to refresh to verify the new row.
</overview>

<history>
1. (Prior compacted context) All 7 Activity-tab stories resolved + allowlisted + merge-trained. Feature 3968524 mapped: Set A (18 non-order stories 3968525–3968542) testable; Set B (13 order stories) untestable. Full test matrix with all XML/DF IDs fetched from ADO (in technical_details). User approved full test with data creation; report = chat summary only.

2. User: **"use auction donation"** — switched to record `c0a8e73c-3767-44f0-9239-cd643ec204ff` (7/9/2026 $2,500 auction donation). On it, verified: 3968525 Tab ✅ (URL active-tab param), 3968526 Section ✅ (datalist/section/tab IDs in API), 3968530/31/32 Notification Add/Edit/Delete ID + visibility ✅ via `evaluateDataListSectionActions` API (Add visible, Edit/Delete hidden with AnnotationExists=False), 3968533 Add dropdown ✅ (Note/Media link/Attachment items).

3. This segment — **Add > Note test (3968533/34)**:
   - Clicked Note in section Add dropdown → "Add a note" modal opened
   - **Captured request #360: `createDataFormSession` with `dataFormInstanceId=bbbfff4c-9fda-4249-bec9-9a9f4d531051`** — exact match to story 3968534's Data Form ID ✅
   - Form-filling battle (multiple failed attempts, see technical_details):
     - Clicked "Show all search results" on Type → "Select type" modal opened; first click on "da" didn't close it; backdrop then blocked Save; fills leaked into Title
     - Pressed Escape → **closed the whole Add a note modal** — had to reopen via Add dropdown → Note
     - Second attempt (successful path): typed "da" directly into Type combobox → autocomplete listbox appeared → clicked option "da" ✅; `fill` on Title again got concatenated text because **iframe rich-text fill lands in Title**; fixed Title via `playwright-browser_evaluate` (element.value + input/change events); set Notes body via page-level `evaluate` on `iframe.contentDocument.body.innerHTML`
   - Clicked Save → waited 5s — **result not yet verified** (compaction hit here)
</history>

<work_done>
Completed this segment (auction donation record c0a8e73c):
- [x] **3968534 Add > Note DF ID verified ✅** — `createDataFormSession` request #360 with `dataFormInstanceId=bbbfff4c-9fda-4249-bec9-9a9f4d531051` (also covers 3968533 group's form)
- [x] Form filled: Type="da" (via autocomplete), Date=07/22/2026 (default), Title="Fractal Test Note", Notes="Automated test note - safe to delete." (via JS evaluate)
- [x] Save clicked, 5s waited — **verification of saved row PENDING**

Previously completed (still valid):
- [x] 3968525 Tab ✅, 3968526 Section ✅, 3968530/31/32 ID+visibility ✅, 3968533 dropdown ✅
- [x] Artifacts: `doc-section-actions-note.json`, `auction-search-results.md` (in cwd)

Not done:
- [ ] Verify Note row saved (check grid for "Fractal Test Note"; if validation error, form may still be open)
- [ ] Add Media link (DF `3110e796...`, include URL for Open file test) + Attachment (DF `7f4067c3...`, may need file upload) (3968535/36)
- [ ] Edit ×3 (DF f67cb840 / 45f2d369 / 503544b4) — capture ID then cancel (3968537/38/39)
- [ ] Open file: Media link row → OpenUrl enabled (3968527); Attachment row → DownloadFile (3968528); disabled-on-Note already observed
- [ ] Notification cycle on MY note: Add (DF 206a9a13) → re-capture section-actions API (expect Edit/Delete flip visible) → Edit (DF 662fabaf) → Delete (recordop 38a1ec6f) (3968529–32 full)
- [ ] Delete my 3 rows (recordops 7ca24f25 / 0eeb0580 / df9f3658) (3968540/41/42) — cleanup; leave 3 pre-existing rows
- [ ] Classic UI parity spot-check
- [ ] Chat report per Excel checklist; daily notes 2026-07-21/22; offer #resolve + #allowlist
- [ ] SQL todos update (8 rows: tab-section→done, add-group in_progress, edit-group, openfile, notification, delete-group, classic-parity, report)
</work_done>

<technical_details>
**Complete Set A test matrix (verified from ADO):**

| Story | Component | XML ID | Type/Form ID | Visible Condition |
|---|---|---|---|---|
| 3968525 (New) | Tab - Documentation | `a1e89906-890a-426a-9277-a7cb987e1a1a` | Tab | — |
| 3968526 (New) | Section - Documentation | `1d6d5998-fbe1-4213-9a05-5058852255ba` | Data List `562c3680-8b4d-4c7d-a29e-ef7f2986593c`, grouped 1 level | `=Not CBool(Page.Fields!ISORDER)` |
| 3968527 (New) | Open file (types 0/1) | `e40bf47f-80d6-4a5c-9b66-9c51312785a3` | Custom Client Action `OpenUrl` | Code "0" or "1"; Enabled `=RowSelected()` |
| 3968528 (New) | Open file (type 2) | `39d30b37-374a-40b6-b274-07d2ff927923` | Custom Client Action `DownloadFile` | Code "2"; Enabled `=RowSelected()` |
| 3968529 (New) | Action Group - Notification | `6a3de92f-a8d8-4d2b-be4b-8ff444be5d18` | group of 3 below | — |
| 3968530 (New) | Notification > Add | `481cf5ff-9fc5-4288-904d-fac96f015879` | Add DF `206a9a13-4872-46be-815a-65a0404a7528` | Code 0 AND AnnotationExists=False |
| 3968531 (New) | Notification > Edit | `bda0bc7b-c85a-49dc-a756-5defdfb2717f` | Edit DF `662fabaf-e113-4184-9c19-46fb63f6f233` | Code 0 AND AnnotationExists=True |
| 3968532 (New) | Notification > Delete | `35e28e23-a50b-47ab-aea8-0fafbe34a490` | RecordOp `38a1ec6f-2be0-47ef-84ac-92210b082ebf` | Code 0 AND AnnotationExists=True |
| 3968533 (Active) | Action Group - Add | `873fb047-932d-42e3-8560-a848458d07e0` | Add DF `bbbfff4c-9fda-4249-bec9-9a9f4d531051`, page context | — |
| 3968534 (Active) | Add > Note | `6ac9164f-7127-45d1-8e61-449d1180df78` | Add DF `bbbfff4c-9fda-4249-bec9-9a9f4d531051` | — |
| 3968535 (Active) | Add > Media link | `a63db6d1-9214-4c40-9628-f39f7f433ed3` | Add DF `3110e796-8113-41ae-a6a5-c3452064e67f` | — |
| 3968536 (Active) | Add > Attachment | `0a14e9b9-617c-49ef-bdc3-b12e9e3a9057` | Add DF `7f4067c3-3996-4e72-a3ff-a0e5a9340400` | — |
| 3968537 (Active) | Edit (type 0 Note) | `76b08492-89b5-4fbe-8e71-dad4e4c15425` | Edit DF `f67cb840-7da7-4708-bf46-9eb1ab0e43f1`, default dbl-click | Code "0" |
| 3968538 (Active) | Edit (type 1 Media link) | `3d614de7-2cea-4ac7-aa41-c883ff3ac854` | Edit DF `45f2d369-0d00-4a40-86a0-4203242fd778`, default dbl-click | Code "1" |
| 3968539 (Active) | Edit (type 2 Attachment) | `2c9725bc-6e52-4772-b146-851a01c02a13` | Edit DF `503544b4-dde7-48c8-a1e7-9d44505a07e1`, default dbl-click | Code "2" |
| 3968540 (New) | Delete (type 0) | `0398a249-f522-4894-b4f0-395058324b6a` | RecordOp `7ca24f25-d82a-4cb7-a84d-661c95fc9709` | Code "0" |
| 3968541 (New) | Delete (type 1) | `946450ee-8d84-4454-911d-0fa00f6e6fdc` | RecordOp `0eeb0580-4872-4c05-9268-a5e89fd0e3ba` | Code "1" |
| 3968542 (New) | Delete (type 2) | `6db086bd-f9b7-4b3d-befc-6f1b64d94457` | RecordOp `df9f3658-d073-450e-9804-681bb309b428` | Code "2" |

DocumentationTypeCode: 0=Note, 1=Media link, 2=Attachment. 4 Add-group stories Active; other 14 New (both resolvable per skill).

**Evidence captured (all ✅):**
- Tab: URL gains `&387f861b-...-active-tab=a1e89906-890a-426a-9277-a7cb987e1a1a`
- Section: `WebShellDataListService.ashx?dataListId=562c3680...&sectionId=1d6d5998...&tabId=a1e89906...` [200]
- Section actions: `evaluateDataListSectionActions` response → 481cf5ff Add visible=true, bda0bc7b Edit visible=false, 35e28e23 Delete visible=false (AnnotationExists=False state) — saved in `doc-section-actions-note.json`. **Re-capture after adding notification (expect flip) and on Media link/Attachment rows (expect all hidden).**
- Add Note: `createDataFormSession` with `dataFormInstanceId=bbbfff4c-9fda-4249-bec9-9a9f4d531051` (network request #360)

**SKY UX form automation gotchas (hard-won this segment):**
- **Rich-text iframe fills leak into Title**: `playwright-browser_type` targeting the iframe paragraph ref (f37e2) resolves to `iframe contentFrame getByRole('paragraph')` but the text actually lands in the Title textbox (twice!). **Workaround**: set Title via `playwright-browser_evaluate` on the element (`element.value = ...` + dispatch input/change), set Notes via page-level `evaluate`: `document.querySelector('iframe[title*="Rich Text"]').contentDocument.body.innerHTML = '<p>...</p>'` + dispatch input on body.
- **Type code-table field**: don't use "Show all search results" (opens a "Select type" modal that stacks/backdrop-blocks Save; requires listitem click + Select button). **Better**: type text slowly into the combobox textbox → autocomplete listbox appears → click the option.
- **Escape key closes the entire modal form** (not just dropdown) — lost all field values, had to reopen.
- Note type options in 5740ux: Catalog Description, da, fa, Event Information, Planned Giving, Property, Test RT Note. Used "da".
- Refs (f28eNNN) regenerate after every modal open/close and page refresh — always re-find. Data-form saves refresh the whole page.
- Snapshot >20KB → use `playwright-browser_find` with regex, or `target`+`depth` params for scoped snapshots.
- Network: `playwright-browser_network_requests` with `filter:`; body via `playwright-browser_network_request` index + `part: "response-body"` + `filename:`; parse with PowerShell ConvertFrom-Json (no Python; Node v20.19.0 available).
- New UI async loads: 4-8s waits; 13 console errors = baseline noise.
- Grid rows (pre-existing, do NOT delete): Note "Hello"/da/Serino, Media link "awdawd"/Test_1, Attachment "awd"/county — all Notification=No. Only delete rows I create ("Fractal Test Note" etc.).
- Section Add button ref f28e898 (dropdown) → menu f28e862: Note f28e865, Media link f28e868, Attachment f28e871 (pre-save refs; will regenerate).

**Test environment:**
- New UI: `https://app.blackbaud.com/infinity/ecrm/pages/387f861b-6c03-486c-9ff5-9cc5bb7a5275/records/c0a8e73c-3767-44f0-9239-cd643ec204ff?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`
- Classic: `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux#pageType=p&pageId=387f861b-6c03-486c-9ff5-9cc5bb7a5275&recordId=c0a8e73c-3767-44f0-9239-cd643ec204ff`
- Alternate auction record: `9779cac1-9636-4004-939d-b32c87abb65d`. ADO MCP intermittent TLS timeouts — retry once.

**Excel checklist methodology:** 17-item sheet; categories: Environment Setup / Data Validation (ID, DataFormInstanceId) / API & Payload / DB checks / Form submission / Post submission / CustomJS / Parity / Accessibility. Statuses ⬜/🚫(N/A)/✅/❌. Actions without forms → DF/submission = N/A; no DB access → DB checks 🚫.
</technical_details>

<important_files>
- `doc-section-actions-note.json` (cwd `C:\Users\Akshat.Dalmia\.copilot\chats\97af01dc-8bdc-4fce-99e0-afab32519010`)
  - evaluateDataListSectionActions response proving 3968530/31/32 IDs + visibility — cite in test-case comments
- `auction-search-results.md` (same cwd)
  - Fallback auction donation record IDs from Classic search
- `C:\Users\Akshat.Dalmia\.copilot\skills\resolve-story\SKILL.md`
  - Active skill — test-case comment format, task-close gotchas (no RemainingWork edits), title rename Unfinished:→WL:
- `C:\Users\Akshat.Dalmia\.copilot\skills\allowlist-stories\SKILL.md`
  - Follow-up WL PR skill
- `C:\Users\Akshat.Dalmia\.copilot\attachments\2b7ddb8f-adee-463f-8f82-56388c4f7266-Testing_Checklist - Private Sheet.xlsx`
  - The "excel parameters" (17-item checklist)
- SQL todos (session DB): 8 rows — tab-section (mark done), add-group (in_progress), edit-group, openfile, notification, delete-group, classic-parity, report
- `~/.copilot/fractal/data/daily-notes/` — 2026-07-21.md and 2026-07-22.md still missing (backlog: Set B verdict + Set A testing)
</important_files>

<next_steps>
Active task: finish Set A testing on auction donation record + deliver chat report.

Immediate (Save was just clicked on Add a note form):
1. Check save outcome: `playwright-browser_find` for "Fractal Test Note" in grid OR lingering "Add a note" dialog (validation error). If form still open, inspect error, fix field, re-save. If saved, row appears under Note group (4 Note rows region now).
2. Add Media link via Add dropdown (expect DF `3110e796...` in createDataFormSession; include a real URL e.g. https://www.blackbaud.com for Open file test; Title "Fractal Test Media") (3968535)
3. Add Attachment (expect DF `7f4067c3...`; file upload via `playwright-browser_file_upload` — create a small txt in cwd first; if blocked, capture DF ID then cancel) (3968536)
4. Edit tests: context-menu Edit (or double-click) each of MY 3 rows → capture DF IDs f67cb840 / 45f2d369 / 503544b4 → cancel (3968537/38/39)
5. Open file: select my Media link row → Open file enabled → click, verify OpenUrl (new tab); Attachment row → DownloadFile (3968527/28)
6. Notification cycle on my Note row: context menu → Add (DF 206a9a13) → save → re-open menu + re-capture evaluateDataListSectionActions (Edit/Delete should be visible=true, Add=false) → Edit (DF 662fabaf) → Delete (recordop 38a1ec6f) (3968529–32)
7. Delete my 3 rows via context-menu Delete — confirmation prompts, recordops 7ca24f25 / 0eeb0580 / df9f3658 (3968540/41/42) — cleanup included
8. Classic UI parity spot-check (webshell link "Switch to Classic experience" exists on page, ref f28e877 pre-save)
9. Update SQL todos; compile per-story chat report (✅/🚫/❌ per checklist category + evidence); daily notes 2026-07-22 + backfill 2026-07-21; offer #resolve all 18 then #allowlist

Risks: page refresh after save invalidates all refs; iframe/Title fill bug will recur on Media link + Attachment forms (use the evaluate workaround); Attachment may require file upload.
</next_steps>