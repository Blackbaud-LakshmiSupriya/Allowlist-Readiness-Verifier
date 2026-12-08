<overview>
Akshat previously completed the full lifecycle of 7 "Unfinished" Activity-tab stories (feature 3968343) — resolved, allowlisted via 7 stacked PRs, and merge-trained to master. He then moved to the next feature: **3968524 "Tab - Documentation"** on RevenueTransactionPage. He asked me to locate its items in CRM for testing, examined the 6 Delete actions in detail, and now wants me to find a **sales order record** (ISORDER = true) in the test DB so he can test Set B (the order-variant Documentation section). I'm mid-search in the Playwright browser (he just logged in).
</overview>

<history>
1. (Prior compacted context) All 7 Activity-tab stories resolved via `resolve-story` skill, 7 stacked WL PRs created and merged to master via merge train. `revenueTransactionPage` registration in `allowed-features.ts` commented out (production-safe).

2. User: "3968524 - Find me where these are located i want to test them give me urls as well."
   - Fetched 3968524: it's a **Feature** — "Tab - Documentation", tags RevenueTransactionPage, parent 3968028, state Ready, 31 child stories (3968525–3968555), all state "New", all titled "Unfinished: ..."
   - Batch-fetched all 31 children + full descriptions of key ones (3968525 Tab, 3968526 Section-A, 3968543 Section-B)
   - Determined there are **two conditional Documentation sections**:
     - **Set A** (stories 3968525–3968542): section `1d6d5998-fbe1-4213-9a05-5058852255ba`, Data List `562c3680-8b4d-4c7d-a29e-ef7f2986593c`, visible when `=Not CBool(Page.Fields!ISORDER)` (regular revenue)
     - **Set B** (stories 3968543–3968555): section `16c24872-9eeb-4769-a66c-89b414954834`, Data List `8584feb5-3c80-4594-8829-39907975cf36` (Grouped View, 3 levels: DOCUMENTATIONTYPE > TYPE > AUTHOR), visible when `=CBool(Page.Fields!ISORDER)`, data source field `SALESORDERID`
   - Gave user both Classic + New UI URLs using the known recurring gift record for Set A

3. User: "Check both delete" — fetched all 6 Delete story descriptions (3968540/3968541/3968542 for Set A; 3968553/3968554/3968555 for Set B). All are Execute Business Process record operations (no form), differentiated by row's DocumentationTypeCode (0=Note, 1=Media link, 2=Attachment).

4. User: "Where are they located" — explained all 6 Delete actions are row actions inside the Documentation section grid (expand row → Delete), with a table of Record Operation IDs. Reiterated Set A URLs; noted Set B needs a sales order record; offered to find one.

5. User: "Yes" (find a sales order record)
   - Navigated Playwright browser to Classic UI webshell → session expired, landed on Blackbaud sign-in
   - Asked user to log in; next day user said "Open the window again" → re-navigated, sign-in page shown again
   - User logged in and said "Done"
   - Took snapshot: logged into webshell home page successfully. Grepped snapshot: found "Transaction search" button (ref f13e493 / f13e1039 under Recent searches) — was about to use Transaction search to find a sales order when compaction hit.
</history>

<work_done>
Completed:
- [x] Identified 3968524 as Feature "Tab - Documentation" with 31 child stories, all mapped
- [x] Located items: Revenue Transaction page → Documentation tab → Documentation section (two conditional variants A/B)
- [x] Detailed all 6 Delete actions (IDs + Record Operation IDs + type-code visibility conditions)
- [x] Provided Set A test URLs (Classic + New UI) with existing recurring gift record
- [x] Playwright browser logged into Classic UI webshell (user authenticated)

In progress (interrupted by compaction):
- [ ] Find a sales order record (ISORDER=true) in test DB 5740ux to build Set B test URLs — browser is on webshell home; "Transaction search" button visible in Recent searches (snapshot saved at C:\Users\AKSHAT~1.DAL\AppData\Local\Temp\1784620603727-copilot-tool-output-ir7hrm.txt, may be stale)

No file changes this segment (read-only ADO queries + browser).
</work_done>

<technical_details>
**Feature 3968524 "Tab - Documentation" (RevenueTransactionPage, parent 3968028):**
- Tab: Documentation, ID `a1e89906-890a-426a-9277-a7cb987e1a1a` (story 3968525)
- **Set A — non-order section** (visible `=Not CBool(Page.Fields!ISORDER)`): Section ID `1d6d5998-fbe1-4213-9a05-5058852255ba`, Data List `562c3680-8b4d-4c7d-a29e-ef7f2986593c`, Grouped View 1 level by Documentation type. Stories 3968526–3968542: Open file (type "0": 3968527, type "2": 3968528), Action Group Notification (3968529; items Add 3968530 / Edit 3968531 / Delete 3968532), Action Group Add (3968533; items Note 3968534 / Media link 3968535 / Attachment 3968536), Edit type 0/1/2 (3968537/3968538/3968539), Delete type 0/1/2 (3968540/3968541/3968542). Note: Set A conditions compare STRING codes (`= "0"`).
- **Set B — order section** (visible `=CBool(Page.Fields!ISORDER)`): Section ID `16c24872-9eeb-4769-a66c-89b414954834`, Data List `8584feb5-3c80-4594-8829-39907975cf36`, Grouped 3 levels (DOCUMENTATIONTYPE > TYPE > AUTHOR), data source field `SALESORDERID`. Stories 3968543–3968555: Open file type 0 (3968544), Open file Conditional (3968545), Action Group Add (3968546; Note 3968547 / Media link 3968548 / Attachment 3968549), Edit type 0/1/2 (3968550/3968551/3968552), Delete type 0/1/2 (3968553/3968554/3968555). Set B conditions compare NUMERIC codes (`= 0`). No Notification group in Set B.
- **Delete Record Operation IDs**: Set A — Note `7ca24f25-d82a-4cb7-a84d-661c95fc9709`, Media link `0eeb0580-4872-4c05-9268-a5e89fd0e3ba`, Attachment `df9f3658-d073-450e-9804-681bb309b428`. Set B — Note `d953134a-1950-4309-b42e-76a842201d17`, Media link `835036d3-df5b-4326-8bad-85f16367333c`, Attachment `77e07849-411e-49c8-9573-2205e67a2f16`. All Execute Business Process, context `=Fields!ID`, refresh page after (Set A type 0).
- DocumentationTypeCode: 0=Note, 1=Media link, 2=Attachment.
- Delete action IDs (XML IDs): Set A 0398a249/946450ee/6db086bd; Set B e9330458/f0205ba9/7c2ccdaf.

**Test URLs:**
- Classic: `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux#pageType=p&pageId={pageId}&recordId={recordId}`
- New UI: `https://app.blackbaud.com/infinity/ecrm/pages/{pageId}/records/{recordId}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`
- RevenueTransactionPage pageId: `387f861b-6c03-486c-9ff5-9cc5bb7a5275`
- Set A test record: recurring gift `58B53EA7-3DE4-4AB8-9C60-8A9D9AF8A4A3` (Mark D. Adamson, $500)
- Set B needs a sales-order revenue record (ISORDER=true) — SEARCH IN PROGRESS. Plan: use webshell "Transaction search" (in Recent searches on home page) which may filter by transaction/order type; alternatively Altru-style Sales Orders may be findable via Revenue functional area or a Sales Order search list. If UI search fails, could try a Data List HTTP call or ask user.
- Playwright browser session: logged in (user did interactive login 2026-07-21 ~13:26 IST). Snapshots are large (~45KB) — save to file and grep rather than reading whole.
- Webshell home snapshot refs (probably stale after any navigation): "Transaction search" button ref f13e493/f13e1039; page is iframe-based (refs like f13eNNN inside iframe f13e2).
- ADO MCP has intermittent TLS timeouts — retry once.
- Merge-train/stack work fully done (see checkpoints 030/031); loose ends: obsolete origin branch `users/akshat/WL-activity-all-test` (deletion unconfirmed), stale local `WL-activity-section` checkout in main repo.
</technical_details>

<important_files>
- `C:\Users\Akshat.Dalmia\.copilot\skills\resolve-story\SKILL.md`
  - Active skill for resolving verified stories; contains test URL patterns, record IDs, RevenueTransactionPage pageId — will be used again once Documentation stories are verified
- `C:\Users\Akshat.Dalmia\.copilot\skills\allowlist-stories\SKILL.md`
  - Allowlist workflow skill (stacked PRs, users/akshat/ prefix, hidden-registration rule) — will be needed when 3968524's stories get allowlisted
- `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-17.md`
  - Source-of-truth log with merge-train completion; new activity for 3968524 testing should be logged in today's notes (2026-07-21)
- `src/app/shared/access-resolver/revenue/activity-tab.ts` (skyux-spa-infinity master)
  - Prior feature's merged allowlist file; the Documentation tab will likely become a sibling file (e.g., documentation-tab.ts) when allowlisting starts
- `C:\Users\AKSHAT~1.DAL\AppData\Local\Temp\1784620603727-copilot-tool-output-ir7hrm.txt`
  - Saved webshell home snapshot (likely stale; re-snapshot after navigation)
</important_files>

<next_steps>
Immediate (active task — find sales order record for Set B):
1. In Playwright browser (logged into webshell), click "Transaction search" (or navigate to Revenue functional area → Sales Orders search list). Search for any sales order record in DB 5740ux.
2. Capture the record ID (GUID) of a sales order — e.g., from the search result link href or by opening the record and reading the URL hash.
3. Verify the record opens on RevenueTransactionPage and shows the order-variant Documentation section (grouped 3 levels).
4. Give user both URLs (Classic + New UI) with that recordId for Set B testing.
5. Note: if Transaction search has no order-type filter, try Sales Order search via functional area (Sales/Revenue), or query the Data List `8584feb5` prerequisites.

Outstanding (low priority):
- User hasn't answered whether to delete obsolete origin branch `users/akshat/WL-activity-all-test`
- Stale local `WL-activity-section` checkout in main repo (user action)
- Log 3968524 locate-and-test activity to today's daily notes (2026-07-21) once task completes
</next_steps>