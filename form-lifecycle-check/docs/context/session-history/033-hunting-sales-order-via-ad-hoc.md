<overview>
Akshat previously completed the full lifecycle of 7 "Unfinished" Activity-tab stories (feature 3968343) — resolved, allowlisted via 7 stacked PRs, and merge-trained to master. He then moved to the next feature: **3968524 "Tab - Documentation"** on RevenueTransactionPage (31 child stories). He asked me to locate its items in CRM for testing; I mapped both conditional Documentation sections (Set A non-order / Set B order) and provided Set A URLs. The active task is finding a **sales order record** (ISORDER=true) in test DB 5740ux so Set B can be tested. Transaction search proved to have no "Order" type, so I pivoted to building an **ad-hoc query in the Information Library** filtered on Revenue "Is order = Yes" — the query designer record-type selection screen just opened when compaction hit.
</overview>

<history>
1. (Prior compacted context) All 7 Activity-tab stories resolved via `resolve-story` skill, 7 stacked WL PRs created and merged to master via merge train. `revenueTransactionPage` registration in `allowed-features.ts` commented out (production-safe).

2. User: "3968524 - Find me where these are located i want to test them give me urls as well."
   - Fetched 3968524: Feature "Tab - Documentation", tags RevenueTransactionPage, parent 3968028, 31 child stories (3968525–3968555), all "New"/"Unfinished:"
   - Determined two conditional Documentation sections: **Set A** (non-order, `=Not CBool(Page.Fields!ISORDER)`) and **Set B** (order, `=CBool(Page.Fields!ISORDER)`)
   - Gave user Classic + New UI URLs for Set A using the known recurring gift record

3. User: "Check both delete" — fetched all 6 Delete story descriptions (3 per set). All are Execute Business Process record operations, differentiated by row DocumentationTypeCode (0=Note, 1=Media link, 2=Attachment).

4. User: "Where are they located" — explained all 6 Delete actions are row actions inside the Documentation section grid (expand row → Delete). Noted Set B needs a sales order record; offered to find one.

5. User: "Yes" → find a sales order record. Browser session had expired; user re-logged in interactively ("Open the window again" → "Done").

6. Active work — searching for a sales order in the webshell (Playwright):
   - Clicked "Transaction search" from Recent searches → search dialog opened with type "Recurring gift" pre-filled
   - Cleared the Transaction type field via JS evaluate, typed "Order", searched → results ignored the invalid type and returned recurring gifts
   - Inspected the ExtJS combo dropdown via evaluate on the element: **valid transaction types are only** Payment, Pledge, Recurring gift, Matching gift claim, Planned gift, Grant award, Auction donation, Donor challenge claim, Membership installment plan — **no "Order"**
   - No Sales/Tickets functional area in top nav (Home, Constituents, Marketing and Communications, Revenue, Sponsorship, Fundraising, Web, Analysis, ...)
   - Pivoted to ad-hoc query: dialog mask blocked clicks → pressed Escape ×2 → clicked "Information library" (page a5b552bc-d387-47a3-8c35-e36cc2f1af4e, 70 queries) → clicked "Add an ad-hoc query" → record-type selection UI opened (find results with "Revenue" matches saved to temp file, not yet parsed) — compaction hit here.
</history>

<work_done>
Completed:
- [x] Identified 3968524 as Feature "Tab - Documentation" with 31 child stories, all mapped
- [x] Located items: Revenue Transaction page → Documentation tab → two conditional section variants (A/B)
- [x] Detailed all 6 Delete actions (XML IDs + Record Operation IDs + type-code conditions)
- [x] Provided Set A test URLs (Classic + New UI) with existing recurring gift record
- [x] Proved Transaction search cannot find orders (dropdown has no Order type)
- [x] Confirmed no Tickets/Sales functional area in nav (module possibly not enabled in 5740ux)

In progress (interrupted by compaction):
- [ ] Find a sales order record (ISORDER=true) via ad-hoc query: "Add an ad-hoc query" clicked, record-type selection screen open. Last find output (70 "Revenue" matches) saved to `C:\Users\AKSHAT~1.DAL\AppData\Local\Temp\1784621056745-copilot-tool-output-5g5knd.txt` — need to pick the "Revenue" source view/record type, add filter `Is order equal to Yes`, add output field System record ID, run, grab GUID.

No file changes this segment (read-only ADO + browser automation).
</work_done>

<technical_details>
**Feature 3968524 "Tab - Documentation" (RevenueTransactionPage, parent 3968028):**
- Tab: Documentation, ID `a1e89906-890a-426a-9277-a7cb987e1a1a` (story 3968525)
- **Set A — non-order section** (visible `=Not CBool(Page.Fields!ISORDER)`): Section `1d6d5998-fbe1-4213-9a05-5058852255ba`, Data List `562c3680-8b4d-4c7d-a29e-ef7f2986593c`, grouped 1 level. Stories 3968526–3968542: Open file (type "0" 3968527, type "2" 3968528), Notification group (3968529; Add 3968530/Edit 3968531/Delete 3968532), Add group (3968533; Note 3968534/Media link 3968535/Attachment 3968536), Edit 0/1/2 (3968537/38/39), Delete 0/1/2 (3968540/41/42). Set A conditions compare STRING codes (`= "0"`).
- **Set B — order section** (visible `=CBool(Page.Fields!ISORDER)`): Section `16c24872-9eeb-4769-a66c-89b414954834`, Data List `8584feb5-3c80-4594-8829-39907975cf36` (grouped 3 levels: DOCUMENTATIONTYPE > TYPE > AUTHOR), data source field `SALESORDERID`. Stories 3968543–3968555: Open file type 0 (3968544), Open file Conditional (3968545), Add group (3968546; Note 3968547/Media link 3968548/Attachment 3968549), Edit 0/1/2 (3968550/51/52), Delete 0/1/2 (3968553/54/55). Set B conditions compare NUMERIC codes (`= 0`). No Notification group in Set B.
- **Delete Record Operation IDs**: Set A — Note `7ca24f25-d82a-4cb7-a84d-661c95fc9709`, Media link `0eeb0580-4872-4c05-9268-a5e89fd0e3ba`, Attachment `df9f3658-d073-450e-9804-681bb309b428`. Set B — Note `d953134a-1950-4309-b42e-76a842201d17`, Media link `835036d3-df5b-4326-8bad-85f16367333c`, Attachment `77e07849-411e-49c8-9573-2205e67a2f16`. Delete action XML IDs: Set A 0398a249/946450ee/6db086bd; Set B e9330458/f0205ba9/7c2ccdaf.
- DocumentationTypeCode: 0=Note, 1=Media link, 2=Attachment.

**Test URLs:**
- Classic: `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux#pageType=p&pageId={pageId}&recordId={recordId}`
- New UI: `https://app.blackbaud.com/infinity/ecrm/pages/{pageId}/records/{recordId}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`
- RevenueTransactionPage pageId: `387f861b-6c03-486c-9ff5-9cc5bb7a5275`
- Set A record: recurring gift `58B53EA7-3DE4-4AB8-9C60-8A9D9AF8A4A3` (Mark D. Adamson, $500)

**Browser/webshell automation learnings:**
- Playwright session logged into Classic webshell (user did interactive login). Webshell content is inside iframe (refs f13eNNN); `playwright-browser_evaluate` with a page-level `function` runs on the TOP document and can't see iframe inputs — use element-targeted evaluate with a ref instead.
- Transaction search "Transaction type" is an ExtJS combo (`input#ctrl_..._TRANSACTIONTYPE_value` + `.x-form-arrow-trigger` img). Valid options (read from `.x-combo-list-item` after triggering dropdown): Payment, Pledge, Recurring gift, Matching gift claim, Planned gift, Grant award, Auction donation, Donor challenge claim, Membership installment plan — **no Order type**. Typing an invalid value gets ignored by the search.
- Modal dialogs leave an `.ext-el-mask` that intercepts clicks elsewhere — press Escape (possibly twice) to close before clicking behind.
- Snapshots are huge (~45KB) — use `playwright-browser_find` with regex, or save to file and grep.
- Information Library page: `pageId=a5b552bc-d387-47a3-8c35-e36cc2f1af4e`; "Add an ad-hoc query" button clicked; next screen is the source-view/record-type picker (search box for record type expected).
- Ad-hoc query plan: record type **Revenue**, filter **Is order = Yes** (field likely "Is order" from V_QUERY_REVENUE), output **System record ID** (+ name/amount/date), run, copy GUID.
- Fallback if no rows: sales orders (Tickets module, Altru-style) may not exist in 5740ux at all — then Set B can't be tested with real data; tell user and consider asking DB team / marking Set B blocked.
- ADO MCP has intermittent TLS timeouts — retry once.
- Console shows 85 errors on webshell pages — normal noise, ignore.

**Outstanding loose ends (low priority):** obsolete origin branch `users/akshat/WL-activity-all-test` (deletion unconfirmed); stale local `WL-activity-section` checkout in main repo; log 3968524 testing activity to daily notes 2026-07-21.
</technical_details>

<important_files>
- `C:\Users\Akshat.Dalmia\.copilot\skills\resolve-story\SKILL.md`
  - Active skill (invoked) for resolving verified stories; contains test URL patterns, Set A record ID, RevenueTransactionPage pageId — will be used for Documentation stories once verified
- `C:\Users\Akshat.Dalmia\.copilot\skills\allowlist-stories\SKILL.md`
  - Allowlist workflow skill (stacked PRs, users/akshat/ prefix, hidden-registration rule) — needed when 3968524's stories get allowlisted
- `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-17.md`
  - Last daily notes (merge-train completion); today's activity (2026-07-21) should be logged to a new 2026-07-21.md
- `C:\Users\AKSHAT~1.DAL\AppData\Local\Temp\1784621056745-copilot-tool-output-5g5knd.txt`
  - Saved find output from the ad-hoc query record-type screen (70 "Revenue" matches) — grep this to locate the Revenue record-type option refs (may be stale after any navigation)
- `src/app/shared/access-resolver/revenue/activity-tab.ts` (skyux-spa-infinity master)
  - Prior feature's merged allowlist file; Documentation tab will likely be a sibling file (e.g., documentation-tab.ts) when allowlisting starts
</important_files>

<next_steps>
Immediate (active task — find sales order record for Set B):
1. In the open "Add an ad-hoc query" screen, select record type **Revenue** (grep the saved temp file or re-find for the Revenue option; likely a list/search of source views).
2. In the query designer: add filter field "Is order" = Yes (browse Revenue fields; ExtJS UI — drag/double-click field, set criteria), add output field "System record ID" (+ Name/Amount/Date for context).
3. Preview results. If rows exist → copy a sales order GUID.
4. Verify the record opens on RevenueTransactionPage (`387f861b-...`) and shows the order-variant Documentation section (grouped 3 levels).
5. Give user both URLs (Classic + New UI) with that recordId for Set B testing.
6. If query returns 0 rows → sales orders don't exist in 5740ux; report to user that Set B (13 stories 3968543–3968555) can't be tested with real data and discuss options.
7. Cancel/close the ad-hoc query without saving when done (avoid cluttering the library).

Outstanding (low priority):
- Delete obsolete origin branch `users/akshat/WL-activity-all-test`? (user never answered)
- Stale local `WL-activity-section` checkout in main repo (user action)
- Log 3968524 locate-and-test activity to daily notes 2026-07-21
</next_steps>