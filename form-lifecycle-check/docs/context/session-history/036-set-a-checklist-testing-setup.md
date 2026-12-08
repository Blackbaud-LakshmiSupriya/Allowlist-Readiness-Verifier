<overview>
Akshat is testing feature **3968524 "Tab - Documentation"** (RevenueTransactionPage) toward `#resolve` + `#whitelist` of its "Unfinished:" stories. Set B (order-variant, 13 stories) was **conclusively proven untestable** in 5740ux — the Tickets product is not installed and zero order records exist. The current active task: user asked to **test all 18 non-order (Set A + Tab) stories against the Excel testing checklist parameters and produce a report** — the same checklist methodology used earlier this session for story 3968323 (both Classic and New UI, ID verification, API payload checks, parity, a11y). I have just batch-fetched all 18 story descriptions with their component IDs/Data Form IDs; actual browser testing has NOT yet started.
</overview>

<history>
1. (Prior compacted context) All 7 Activity-tab stories (feature 3968343) resolved + whitelisted via 7 stacked PRs, merge-trained to master. Feature 3968524 mapped: 31 child stories — Set A non-order section (17 stories + Tab story), Set B order section (13 stories). Set A test URLs delivered using recurring gift record. Set B blocked: exhaustive search proved zero order records (TYPECODE=5) in 5740ux.

2. User asked "Check if we can add an order type revenue transaction"
   - Spec research: `SalesOrder.Add.xml` exists (DataFormInstanceID `3B2319AB-2592-469d-B0E9-B4A46E689BAA`) but gated on Tickets product GUIDs; `AdvanceSales.Page.xml` (pageId `63cf88c0-e7f1-49b4-9628-3762bb495b0f`) is the order-creation UI, gated on product `bb1c17bc-9e0b-4683-b490-ee40d511fa05`
   - First navigation attempt hit expired Blackbaud session → user re-logged in interactively
   - Retried Advance Sales page → **"Error — The specified page could not be loaded"** = Tickets product NOT installed
   - Delivered final verdict: Set B (13 stories) is untestable in 5740ux; options = DB team injects TYPECODE=5 row, or flag blocked to Lakshmi/PM

3. User asked for "all the non order ones the ids"
   - Recovered full ID→story mapping from checkpoint 032 via grep
   - Delivered table of 18 stories (3968525 Tab + 3968526–3968542 Set A) with test URLs (Classic + New UI) for recurring gift record `58B53EA7-3DE4-4AB8-9C60-8A9D9AF8A4A3`

4. User asked (next day, 2026-07-22): "Can you test all of the non order ones against the excel parameters and give me a report?"
   - Read checkpoints 002/003 to recover the Excel checklist methodology (17-item checklist from `Testing_Checklist - Private Sheet.xlsx`, adapted per component type, executed against BOTH UIs for story 3968323 earlier this session)
   - Batch-fetched all 18 story descriptions from ADO (two parallel calls) — full component details now captured (see technical_details)
   - **Compaction hit before testing began**
</history>

<work_done>
Completed this segment:
- [x] Set B final verdict: Advance Sales page fails to load → Tickets product not installed → order creation impossible → 13 Set B stories untestable in 5740ux (user informed, options given)
- [x] Set A story ID list delivered (18 stories) with both test URLs
- [x] All 18 story descriptions fetched from ADO with component IDs, form IDs, visible/enabled conditions

Not started:
- [ ] **Execute Excel checklist testing for the 18 Set A stories** (the active task) — browser testing not yet begun
- [ ] Produce the report (format not yet clarified — chat summary was the choice for 3968323; may want file this time given scale)
- [ ] Daily notes for 2026-07-21 and 2026-07-22 not yet created (last notes 2026-07-17); should log Set B verdict + Set A testing

Notable state: 4 stories (3968533, 3968534, 3968535, 3968536 — the Add group) are already **Active** state (rev 10), the other 14 are **New**. Someone (likely Lakshmi or Akshat) activated the Add-group stories.
</work_done>

<technical_details>
**Complete Set A test matrix (from ADO fetch — all component IDs verified):**

| Story | Component | XML ID | Type/Form ID | Visible Condition |
|---|---|---|---|---|
| 3968525 (New) | Tab - Documentation | `a1e89906-890a-426a-9277-a7cb987e1a1a` | Tab | — |
| 3968526 (New) | Section - Documentation | `1d6d5998-fbe1-4213-9a05-5058852255ba` | Data List `562c3680-8b4d-4c7d-a29e-ef7f2986593c`, Grouped 1 level | `=Not CBool(Page.Fields!ISORDER)` |
| 3968527 (New) | Open file (types 0/1) | `e40bf47f-80d6-4a5c-9b66-9c51312785a3` | Custom Client Action `OpenUrl` | `DocumentationTypeCode = "0" OrElse = "1"`; Enabled `=RowSelected()` |
| 3968528 (New) | Open file (type 2) | `39d30b37-374a-40b6-b274-07d2ff927923` | Custom Client Action `DownloadFile` | `DocumentationTypeCode = "2"`; Enabled `=RowSelected()` |
| 3968529 (New) | Action Group - Notification | `6a3de92f-a8d8-4d2b-be4b-8ff444be5d18` | Add via DF `662fabaf-e113-4184-9c19-46fb63f6f233`, SectionField ID | — |
| 3968530 (New) | Notification > Add | `481cf5ff-9fc5-4288-904d-fac96f015879` | Add via DF `206a9a13-4872-46be-815a-65a0404a7528` | `Code = 0 AndAlso AnnotationExists = False` |
| 3968531 (New) | Notification > Edit | `bda0bc7b-c85a-49dc-a756-5defdfb2717f` | Edit via DF `662fabaf-e113-4184-9c19-46fb63f6f233` | `Code = 0 AndAlso AnnotationExists = True` |
| 3968532 (New) | Notification > Delete | `35e28e23-a50b-47ab-aea8-0fafbe34a490` | RecordOp `38a1ec6f-2be0-47ef-84ac-92210b082ebf` | `Code = 0 AndAlso AnnotationExists = True` |
| 3968533 (Active) | Action Group - Add | `873fb047-932d-42e3-8560-a848458d07e0` | Add via DF `bbbfff4c-9fda-4249-bec9-9a9f4d531051`, page context | — |
| 3968534 (Active) | Add > Note | `6ac9164f-7127-45d1-8e61-449d1180df78` | Add via DF `bbbfff4c-9fda-4249-bec9-9a9f4d531051` | — |
| 3968535 (Active) | Add > Media link | `a63db6d1-9214-4c40-9628-f39f7f433ed3` | Add via DF `3110e796-8113-41ae-a6a5-c3452064e67f` | — |
| 3968536 (Active) | Add > Attachment | `0a14e9b9-617c-49ef-bdc3-b12e9e3a9057` | Add via DF `7f4067c3-3996-4e72-a3ff-a0e5a9340400` | — |
| 3968537 (Active) | Edit (type 0 Note) | `76b08492-89b5-4fbe-8e71-dad4e4c15425` | Edit via DF `f67cb840-7da7-4708-bf46-9eb1ab0e43f1`, default dbl-click | `Code = "0"` (also Enabled) |
| 3968538 (Active) | Edit (type 1 Media link) | `3d614de7-2cea-4ac7-aa41-c883ff3ac854` | Edit via DF `45f2d369-0d00-4a40-86a0-4203242fd778`, default dbl-click | `Code = "1"` (also Enabled) |
| 3968539 (Active) | Edit (type 2 Attachment) | `2c9725bc-6e52-4772-b146-851a01c02a13` | Edit via DF `503544b4-dde7-48c8-a1e7-9d44505a07e1`, default dbl-click | `Code = "2"` (also Enabled) |
| 3968540 (New) | Delete (type 0) | `0398a249-f522-4894-b4f0-395058324b6a` | RecordOp `7ca24f25-d82a-4cb7-a84d-661c95fc9709` | `Code = "0"` |
| 3968541 (New) | Delete (type 1) | `946450ee-8d84-4454-911d-0fa00f6e6fdc` | RecordOp `0eeb0580-4872-4c05-9268-a5e89fd0e3ba` | `Code = "1"` |
| 3968542 (New) | Delete (type 2) | `6db086bd-f9b7-4b3d-befc-6f1b64d94457` | RecordOp `df9f3658-d073-450e-9804-681bb309b428` | `Code = "2"` |

All actions use Action Context `=Fields!ID` (row-level) or SectionField `ID`/page-context; all data-form actions refresh entire page after action. DocumentationTypeCode: 0=Note, 1=Media link, 2=Attachment. Set A compares STRING codes.

**Excel checklist methodology (from checkpoints 002/003, used for story 3968323):**
- Source: `C:\Users\Akshat.Dalmia\.copilot\attachments\2b7ddb8f-adee-463f-8f82-56388c4f7266-Testing_Checklist - Private Sheet.xlsx`, sheet "Testing Checklist - Akshat" (17 items; "Amith" sheet has 20 incl. enablement/visibility checks)
- Categories: Environment Setup (open new UI SPA, open OG CRM UAT) / Data Validation (Verify ID, Verify DataFormInstanceId) / API & Payload (inspect payloads, count API calls, WebShell response, UIModelingService response) / Database Checks / New UI Form Submission (unaltered, invalid, error handling) / Post Submission / CustomJS / Parity old-vs-new / Accessibility (keyboard-only)
- Statuses: ⬜ Pending / 🚫 N/A / ✅ Passed / ❌ Failed
- Adaptation rules (user-approved for 3968323): actions without forms → DataFormInstanceId + form submission + DB checks + customJS = N/A; navigation/behavior IS the post-submission check
- Key API endpoints to verify: WebShellService `evaluateDataFormSectionActions` (returns action array with `{caption, enabled, id, visible}`), UIModelingService `createDataFormSession` (dataFormInstanceId + payload values)
- For 3968323 the report was delivered as **chat summary only** — for 18 stories a file report may be better (ask user)

**Test environment:**
- Classic: `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux#pageType=p&pageId=387f861b-6c03-486c-9ff5-9cc5bb7a5275&recordId=58B53EA7-3DE4-4AB8-9C60-8A9D9AF8A4A3`
- New UI: `https://app.blackbaud.com/infinity/ecrm/pages/387f861b-6c03-486c-9ff5-9cc5bb7a5275/records/58B53EA7-3DE4-4AB8-9C60-8A9D9AF8A4A3?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`
- PageIds identical between UIs. Test record: recurring gift $500, Mark D. Adamson.
- **Test record documentation state unknown** — need to check what Note/Media link/Attachment rows exist on the Documentation tab; may need to add one of each type (via the Add actions being tested) to exercise type-specific Edit/Delete/Open file actions. AnnotationExists state matters for Notification Add-vs-Edit/Delete visibility.
- Browser session state: user re-logged in ~16:00 2026-07-21; webshell sessions expire periodically → redirect to app.blackbaud.com/signin — ask user to re-login, then retry
- Set B verdict evidence: Advance Sales page (`63cf88c0-e7f1-49b4-9628-3762bb495b0f`) → "The specified page could not be loaded"

**Playwright/webshell quirks (accumulated):** webshell content in iframes (refs f13eNNN); snapshots >20KB → always `filename:` + grep or `playwright-browser_find` with regex; ExtJS combos need dropdown-img click then option click; refs regenerate after navigation; ~38-85 console errors = baseline noise; keyboard test pattern = evaluate `.focus()` then `press_key Enter`; modal masks dismissed with Escape (possibly twice); New UI titles update asynchronously (~8s waits). Python NOT installed; Node v20.19.0; xlsx parsed via PowerShell System.IO.Compression. ADO MCP intermittent TLS timeouts — retry once.

**Resolve/whitelist skills:** `#resolve` skill (resolve-story) is invoked/active — posts test-case comment (dash-bullet HTML, OUTCOME: PASS), closes Testing task (State+CompletedWork only, never touch RemainingWork), renames `Unfinished:`→`WL:`, sets Resolved. `#whitelist` skill for stacked PRs afterward. Note: 4 Add-group stories are Active; per skill, New-state stories can also be resolved directly.

**Outstanding loose ends:** obsolete origin branch `users/akshat/WL-activity-all-test` (deletion unconfirmed); stale local `WL-activity-section` checkout in main repo; daily notes missing since 2026-07-17.
</technical_details>

<important_files>
- `C:\Users\Akshat.Dalmia\.copilot\attachments\2b7ddb8f-adee-463f-8f82-56388c4f7266-Testing_Checklist - Private Sheet.xlsx`
  - The Excel checklist defining "the excel parameters" — 17-item Akshat sheet + 20-item Amith sheet (adds enablement/visibility condition checks); structure captured in technical_details
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml`
  - Spec source for the Documentation tab/sections/actions being tested (read-only reference)
- `C:/Users/Akshat.Dalmia/.copilot/session-state/d19a3bed-f4f4-4118-b74d-7fe9a982f9e7/checkpoints/003-checklist-testing-both-uis-396.md`
  - Reference for how checklist testing was executed for 3968323 (API verification patterns, N/A adaptation, evidence artifacts)
- `C:\Users\Akshat.Dalmia\.copilot\skills\resolve-story\SKILL.md`
  - Active skill — will be used to resolve stories after user confirms verification
- `C:\Users\Akshat.Dalmia\.copilot\skills\whitelist-stories\SKILL.md`
  - Whitelist stacked-PR workflow for after resolution
- `~/.copilot/fractal/data/daily-notes/` (2026-07-21.md, 2026-07-22.md missing)
  - Need creation + logging of Set B verdict and Set A checklist testing
</important_files>

<next_steps>
Active task: **execute Excel checklist testing for all 18 Set A stories in both UIs, produce a report.**

Plan:
1. Ask user two clarifications: (a) report format — chat summary vs markdown file in `~/.copilot/fractal/data/docs/` (recommend file given 18 stories); (b) confirm OK to create test data (notes/media links/attachments) on the recurring gift record, since Edit/Delete/Open-file actions need rows of each type to exist
2. Set up SQL todos for the batch (per-story or per-group: Tab+Section render, Open file ×2, Notification group ×4, Add group ×4, Edit ×3, Delete ×3)
3. Open New UI Documentation tab on test record → snapshot to file → verify tab (3968525) + section (3968526) render; capture `evaluateDataFormSectionActions` + data list API responses via `playwright-browser_network_requests`/`network_request` — the actions array gives `{id, caption, visible, enabled}` for ALL action stories at once (bulk ID verification against the matrix in technical_details)
4. Check existing Documentation rows; add Note/Media link/Attachment via Add group actions (tests 3968533–3968536 live, incl. `createDataFormSession` dataFormInstanceId capture per form)
5. Test Edit ×3 (form opens, correct DF ID), Delete ×3 (confirmation prompt; consider NOT confirming deletes to preserve data, or delete-and-readd), Open file (type 0/1 OpenUrl, type 2 DownloadFile), Notification group (Add notification, then Edit/Delete notification)
6. Repeat key verifications in Classic UI for parity; keyboard a11y spot-checks
7. Compile per-story × checklist-category report (✅/🚫/❌ with evidence); mark form-submission/DB items per adaptation rules; deliver report
8. Create daily notes 2026-07-22 (and backfill 2026-07-21): Set B blocked verdict, Set A testing results
9. Offer `#resolve` for stories that pass

Blockers/risks: webshell session may have expired again (last login ~24h ago) — check first, ask for re-login if needed. Delete tests are destructive — get user OK or create disposable rows first.
</next_steps>