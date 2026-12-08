<overview>
Akshat is testing feature **3968524 "Tab - Documentation"** (RevenueTransactionPage) toward `#resolve` + `#whitelist` of its 18 non-order "Unfinished:" stories (Set A + Tab story). Set B (13 order-variant stories) was previously proven untestable in 5740ux. The active task: **execute the Excel testing-checklist methodology against all 18 Set A stories in both Classic and New UI, then deliver a chat-summary report**. User approved full testing including creating + deleting test documentation data, and mid-testing redirected me to **use an auction donation record instead of the recurring gift** — I've just found candidate auction donation records via Classic UI Transaction search and need to pick one and restart the New UI test flow on it.
</overview>

<history>
1. (Prior compacted context) All 7 Activity-tab stories resolved + whitelisted + merge-trained. Feature 3968524 mapped: Set A (18 non-order stories 3968525–3968542) testable; Set B (13 order stories) untestable — Tickets product not installed, zero order records. All 18 Set A story descriptions batch-fetched from ADO with component IDs/DF IDs (full matrix in technical_details).

2. User asked to test all non-order stories against the Excel parameters and give a report
   - Asked two clarifications: (a) OK to create/delete test data on the record → **user approved full test**; (b) report format → **chat summary only** (no file)
   - Created 8 SQL todos: tab-section (in_progress), add-group, edit-group, openfile, notification, delete-group, classic-parity, report
   - Opened New UI on recurring gift `58B53EA7-3DE4-4AB8-9C60-8A9D9AF8A4A3` — session still valid, no re-login needed
   - **3968525 Tab ✅** — Documentation tab visible; clicking it put `active-tab=a1e89906-890a-426a-9277-a7cb987e1a1a` in URL (exact XML ID match)
   - **3968526 Section ✅** — grid rendered (headers CONTEXT, Documentation type, Date, Type, Title, Author, Notification); network captured: datalist request `dataListId=562c3680-8b4d-4c7d-a29e-ef7f2986593c&sectionId=1d6d5998...&tabId=a1e89906...` all matching spec; also captured `evaluateDataFormSectionActions` (sectionId d2b859cc = a different section; the Documentation-section one still needs capture) and `createDataFormSession` (74f1a311 = page-level form, not a story form)
   - Grid was **empty (0 rows)** on recurring gift
   - **3968533 Add group ✅** — Add dropdown opened showing exactly Note / Media link / Attachment menu items
   - Clicked Note → "Add a note" modal opened (3968534 partial evidence, but not yet re-verified with network capture)

3. User: **"use auction donation"** — switch test record from recurring gift to an auction donation
   - Cancelled the open Add-a-note modal cleanly
   - Read checkpoint 033: Transaction search dropdown includes "Auction donation" as valid type
   - Navigated to Classic webshell → Recent searches → Transaction search → type field already contained "Auction donation" → clicked Search
   - Results returned multiple auction donations (see technical_details for record IDs) — compaction hit while parsing results
</history>

<work_done>
Completed this segment:
- [x] Clarifications: full test w/ data creation approved; report = chat summary only
- [x] SQL todos created (8): tab-section in_progress; others pending
- [x] New UI verified on recurring gift: 3968525 tab ✅ (URL param ID match), 3968526 section ✅ (grid + datalist API IDs match), 3968533 Add dropdown ✅ (3 items), Add-a-note modal opens
- [x] Auction donation records found via Classic Transaction search

Auction donation candidates (pageId `387f861b-6c03-486c-9ff5-9cc5bb7a5275`):
- **`c0a8e73c-3767-44f0-9239-cd643ec204ff`** — 7/9/2026 $2,500, "1014-1203NewHHMember Household", lookup 8-10003310, rev-10002008 ← most recent, likely best
- `9779cac1-9636-4004-939d-b32c87abb65d` — 6/25/2026 $2,510, "ABC AAA", 8-10003300
- (others in grid: ABC01 8-10003328, hus 8-10003304, ERW F. Abhi 8-10001925, Lokesh Ranjan Nath 8-10001758, FIA 8-10003192 GBP)

Not done:
- [ ] Re-run tab/section verification + all remaining story tests on the **auction donation record** (New UI first, then Classic parity)
- [ ] Add group submissions (create Note/Media link/Attachment rows), Edit ×3, Open file ×2, Notification ×4, Delete ×3
- [ ] Report compilation
- [ ] Daily notes 2026-07-21/22 creation
</work_done>

<technical_details>
**Complete Set A test matrix (verified from ADO):**

| Story | Component | XML ID | Type/Form ID | Visible Condition |
|---|---|---|---|---|
| 3968525 (New) | Tab - Documentation | `a1e89906-890a-426a-9277-a7cb987e1a1a` | Tab | — |
| 3968526 (New) | Section - Documentation | `1d6d5998-fbe1-4213-9a05-5058852255ba` | Data List `562c3680-8b4d-4c7d-a29e-ef7f2986593c`, grouped 1 level | `=Not CBool(Page.Fields!ISORDER)` |
| 3968527 (New) | Open file (types 0/1) | `e40bf47f-80d6-4a5c-9b66-9c51312785a3` | Custom Client Action `OpenUrl` | Code "0" or "1"; Enabled `=RowSelected()` |
| 3968528 (New) | Open file (type 2) | `39d30b37-374a-40b6-b274-07d2ff927923` | Custom Client Action `DownloadFile` | Code "2"; Enabled `=RowSelected()` |
| 3968529 (New) | Action Group - Notification | `6a3de92f-a8d8-4d2b-be4b-8ff444be5d18` | Add via DF `662fabaf-e113-4184-9c19-46fb63f6f233`, SectionField ID | — |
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

DocumentationTypeCode: 0=Note, 1=Media link, 2=Attachment. All data-form actions refresh entire page. 4 Add-group stories are Active state; other 14 New (both resolvable per resolve-story skill).

**Evidence captured so far (recurring gift record — may need re-capture on auction donation):**
- Tab click → URL gains `&387f861b-...-active-tab=a1e89906-890a-426a-9277-a7cb987e1a1a` — this URL param is the tab ID verification method for the New UI
- Datalist GET: `WebShellDataListService.ashx?dataListId=562c3680...&sectionId=1d6d5998...&tabId=a1e89906...` ✅
- `createDataListFilterFormSession` with same IDs also fired
- Add dropdown = SKY menu with buttons Note/Media link/Attachment; "Add a note" modal has Save/Cancel + rich text iframe (f17eNNN)

**Excel checklist methodology (from checkpoints 002/003):** 17-item Akshat sheet; categories: Environment Setup / Data Validation (verify ID, DataFormInstanceId) / API & Payload / DB checks / Form submission / Post submission / CustomJS / Parity / Accessibility. Statuses ⬜/🚫/✅/❌. Adaptation: actions without forms → DF ID/submission/DB/customJS = N/A. Key APIs: WebShellService `evaluateDataFormSectionActions` (actions array with `{caption, enabled, id, visible}` — bulk ID verification once rows exist), UIModelingService `createDataFormSession` (dataFormInstanceId in query string).

**Test environment:**
- Classic: `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux#pageType=p&pageId=387f861b-6c03-486c-9ff5-9cc5bb7a5275&recordId={id}`
- New UI: `https://app.blackbaud.com/infinity/ecrm/pages/387f861b-6c03-486c-9ff5-9cc5bb7a5275/records/{id}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`
- Browser session valid as of this segment (both app.blackbaud.com and webshell) — no re-login needed
- Classic webshell currently sitting on Transaction search results for "Auction donation" (top-level doc, not iframe — refs f21eNNN)

**Playwright quirks (accumulated):** snapshots >20KB → save with `filename:` + grep, or `playwright-browser_find` with regex; refs regenerate after navigation; webshell iframes (f13e/f21e prefixes vary); ExtJS combos = input + arrow-trigger img; Escape ×2 clears modal masks; New UI loads async (~5-8s waits after navigate/click); 14-38 console errors = baseline noise; network capture via `playwright-browser_network_requests` with `filter:` regex works well (e.g. `DataList|SectionActions|createDataFormSession`). Python NOT installed; Node v20.19.0. ADO MCP intermittent TLS timeouts — retry once.

**Why auction donation record**: user directive (likely wants a cleaner/more representative non-order transaction; grid on recurring gift was empty anyway). Auction donation is a valid non-order type (ISORDER=false) so Set A section will render.

**Open questions:** none blocking — proceed with `c0a8e73c-3767-44f0-9239-cd643ec204ff` unless its Documentation tab has pre-existing data conflicts (check AnnotationExists state for Notification tests).
</technical_details>

<important_files>
- `C:\Users\Akshat.Dalmia\.copilot\chats\97af01dc-8bdc-4fce-99e0-afab32519010\auction-search-results.md`
  - Saved snapshot of Transaction search results — contains all auction donation record IDs/links (grep "Auction donation")
- `C:/Users/Akshat.Dalmia/.copilot/session-state/d19a3bed-f4f4-4118-b74d-7fe9a982f9e7/checkpoints/003-checklist-testing-both-uis-396.md`
  - Reference for checklist execution pattern used on story 3968323 (API verification, N/A adaptations, report format)
- `C:\Users\Akshat.Dalmia\.copilot\skills\resolve-story\SKILL.md`
  - Active skill — used to resolve stories after user confirms; contains comment template + task-close gotchas
- `C:\Users\Akshat.Dalmia\.copilot\skills\whitelist-stories\SKILL.md`
  - Follow-up skill for the WL PR stack after resolution
- `C:\Users\Akshat.Dalmia\.copilot\attachments\2b7ddb8f-adee-463f-8f82-56388c4f7266-Testing_Checklist - Private Sheet.xlsx`
  - The "excel parameters" source (17-item checklist)
- SQL todos table (session DB): 8 todos tracking test groups — tab-section in_progress, rest pending
- `~/.copilot/fractal/data/daily-notes/` — 2026-07-21.md and 2026-07-22.md still missing (backlog: Set B verdict + Set A testing)
</important_files>

<next_steps>
Active task: test all 18 Set A stories on the **auction donation record** and deliver chat report.

Immediate:
1. Use record `c0a8e73c-3767-44f0-9239-cd643ec204ff` (7/9/2026 $2,500 auction donation, "1014-1203NewHHMember Household")
2. While already in Classic UI: optionally open the record there first (it's one click from search results) to do Classic-side tab/section verification, then switch to New UI — or go New UI first per original plan
3. New UI flow: navigate to record → Documentation tab → verify tab ID in URL + section datalist API IDs → check existing rows (type + Notification state)
4. Add group: open + submit Note / Media link / Attachment forms, capturing `createDataFormSession` dataFormInstanceId for each (expect bbbfff4c / 3110e796 / 7f4067c3)
5. With rows present: capture `evaluateDataFormSectionActions` for the Documentation section (bulk verify action IDs/visibility per type); test Edit ×3 (DF IDs f67cb840/45f2d369/503544b4), Open file (types 0/1 OpenUrl; create/verify type 2 DownloadFile), Notification Add→Edit→Delete (206a9a13/662fabaf/recordop 38a1ec6f), Delete ×3 (recordops 7ca24f25/0eeb0580/df9f3658 — confirmation prompts; deletes clean up the test data)
6. Classic UI parity spot-checks + keyboard a11y checks
7. Update SQL todos as groups complete; compile per-story chat report (✅/🚫/❌ per checklist category with evidence)
8. Create daily notes 2026-07-22 (+ backfill 2026-07-21): Set B verdict, Set A testing
9. Offer `#resolve` for passing stories (18 IDs), then `#whitelist`

Risks: pre-existing documentation rows on the auction donation record could complicate Notification visibility checks (AnnotationExists) — inspect grid first; webshell session may expire mid-run → ask user to re-login and retry.
</next_steps>