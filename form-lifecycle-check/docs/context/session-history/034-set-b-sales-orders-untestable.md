<overview>
Akshat is testing feature **3968524 "Tab - Documentation"** (RevenueTransactionPage, 31 child stories) so its "Unfinished:" stories can eventually be resolved (`#resolve` skill) and whitelisted (`#whitelist` skill), same lifecycle as the previously completed Activity-tab feature. Set A (non-order Documentation section) already has test URLs with an existing recurring gift record. The active task was finding a **sales order record (ISORDER=true)** in test DB 5740ux to test Set B (order Documentation section, 13 stories). After exhausting the UI (transaction search, nav, ad-hoc query designer), the investigation has now **conclusively determined that sales orders cannot exist in this environment** — the final confirmation (reading the FINANCIALTRANSACTION table spec enum) had just completed when compaction hit. Next step: report the Set B blockage verdict to the user.
</overview>

<history>
1. (Prior compacted context) All 7 Activity-tab stories (feature 3968343) resolved, whitelisted via 7 stacked PRs, merge-trained to master. `revenueTransactionPage` registration in `allowed-features.ts` commented out (production-safe).

2. User: "3968524 - Find me where these are located i want to test them give me urls as well."
   - Mapped feature 3968524 → Documentation tab on RevenueTransactionPage with two conditional section variants: **Set A** (non-order, 17 stories 3968526–3968542) and **Set B** (order, 13 stories 3968543–3968555)
   - Gave Set A test URLs (Classic + New UI) using recurring gift `58B53EA7-3DE4-4AB8-9C60-8A9D9AF8A4A3`

3. User: "Check both delete" / "Where are they located" — detailed all 6 Delete row actions (3 per set, differentiated by DocumentationTypeCode row conditions).

4. User: "Yes" → find a sales order record for Set B. Browser session expired; user re-logged in interactively.
   - **Transaction search**: ExtJS combo lists only 9 types — no "Order"
   - **Top nav**: no Sales/Tickets functional area
   - **Ad-hoc query** (Information Library → Add an ad-hoc query): source-view picker had NO "Sales Order" view; selected **Revenue** source view
   - In query designer: searched "Is order" → field does not exist in the Revenue query view (only "Standing order" fields matched)
   - Searched "Transaction type" → opened its Apply Criteria dialog → enumerated the value combo via JS: same 9 types, **no "Order"**
   - Pivoted to spec-level proof: found ISORDER defined in `RevenueTransactionPageData.View.xml` as `case when FINANCIALTRANSACTION.TYPECODE = 5 then 1 else 0 end`
   - Read `FinancialTransaction.Table.xml` enum: TYPECODE 5 = "Order" exists in the table spec (Altru/Tickets module type), but is absent from every BBCRM query/search surface in 5740ux — compaction hit right after this final confirmation
</history>

<work_done>
Completed:
- [x] Feature 3968524 fully mapped (Set A / Set B sections, all 31 stories, 6 Delete actions)
- [x] Set A test URLs delivered to user
- [x] **Proved Set B untestable in 5740ux**: no Order in transaction search combo, no Sales/Tickets nav area, no Sales Order query source view, no "Is order" query field, no "Order" value in Revenue query Transaction type enum, and spec-level proof that ISORDER ⇔ FINANCIALTRANSACTION.TYPECODE=5 ("Order" — a Tickets/Altru-module type not exposed anywhere in this BBCRM environment)

In progress (interrupted):
- [ ] **Report verdict to user** (not yet done!): Set B's 13 stories (3968543–3968555) cannot be tested with real data in 5740ux; discuss options (ask DB team to inject a TYPECODE=5 row, mark Set B blocked, or test only the section's *absence* on non-order records)
- [ ] **Cleanup**: the ad-hoc query designer is still open in the browser with an Apply Criteria dialog ("Transaction type", value combo dropdown triggered) — must Cancel the dialog and close/cancel the query designer WITHOUT saving

No file changes this segment (read-only ADO, browser automation, local spec greps).
</work_done>

<technical_details>
**Feature 3968524 "Tab - Documentation" (RevenueTransactionPage, parent 3968028):**
- Tab: Documentation, ID `a1e89906-890a-426a-9277-a7cb987e1a1a` (story 3968525)
- **Set A — non-order section** (`=Not CBool(Page.Fields!ISORDER)`): Section `1d6d5998-fbe1-4213-9a05-5058852255ba`, Data List `562c3680-8b4d-4c7d-a29e-ef7f2986593c`, grouped 1 level. Stories 3968526–3968542: Open file (type "0" 3968527, type "2" 3968528), Notification group (3968529; Add 3968530/Edit 3968531/Delete 3968532), Add group (3968533; Note 3968534/Media link 3968535/Attachment 3968536), Edit 0/1/2 (3968537/38/39), Delete 0/1/2 (3968540/41/42). Set A conditions compare STRING codes (`= "0"`).
- **Set B — order section** (`=CBool(Page.Fields!ISORDER)`): Section `16c24872-9eeb-4769-a66c-89b414954834`, Data List `8584feb5-3c80-4594-8829-39907975cf36` (grouped 3 levels), data source field `SALESORDERID`. Stories 3968543–3968555: Open file type 0 (3968544), Open file Conditional (3968545), Add group (3968546; Note 3968547/Media link 3968548/Attachment 3968549), Edit 0/1/2 (3968550/51/52), Delete 0/1/2 (3968553/54/55). Set B conditions compare NUMERIC codes (`= 0`). No Notification group in Set B.
- **Delete Record Operation IDs**: Set A — Note `7ca24f25-d82a-4cb7-a84d-661c95fc9709`, Media link `0eeb0580-4872-4c05-9268-a5e89fd0e3ba`, Attachment `df9f3658-d073-450e-9804-681bb309b428`. Set B — Note `d953134a-1950-4309-b42e-76a842201d17`, Media link `835036d3-df5b-4326-8bad-85f16367333c`, Attachment `77e07849-411e-49c8-9573-2205e67a2f16`. Delete action XML IDs: Set A 0398a249/946450ee/6db086bd; Set B e9330458/f0205ba9/7c2ccdaf.
- DocumentationTypeCode: 0=Note, 1=Media link, 2=Attachment.

**ISORDER evidence chain (why Set B is untestable in 5740ux):**
- `RevenueTransactionPageData.View.xml` line 271: `@ISORDER = case when FINANCIALTRANSACTION.TYPECODE = 5 then 1 else 0 end` (form field "Is order" line 1314; page ExpressionDataFormID `d00e6c42-2434-4d85-8a04-2323ca6bb2e7`, spec at line 10 of RevenueTransaction.Page.xml)
- `FinancialTransaction.Table.xml` EnumField TYPECODE: 0=Payment, 1=Pledge, 2=Recurring gift, 3=Matching gift claim, 4=Planned gift, **5=Order**, 6=Grant award, 7=Auction donation, 8=Donor challenge claim, 15=Membership installment plan, plus AP/GL types (101–106, 254, 255) and adjustment types (9–14, 20–28)
- UI surfaces in 5740ux expose only the 9 standard revenue types (no Order): transaction search combo, Revenue ad-hoc query "Transaction type" criteria combo. No "Is order" query field, no Sales Order source view, no Tickets/Sales functional area. Type 5 belongs to the Tickets (Altru) module — not part of this BBCRM install.

**Test URLs:**
- Classic: `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux#pageType=p&pageId={pageId}&recordId={recordId}`
- New UI: `https://app.blackbaud.com/infinity/ecrm/pages/{pageId}/records/{recordId}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`
- RevenueTransactionPage pageId: `387f861b-6c03-486c-9ff5-9cc5bb7a5275`
- Set A record: recurring gift `58B53EA7-3DE4-4AB8-9C60-8A9D9AF8A4A3` (Mark D. Adamson, $500)

**Browser/webshell automation learnings:**
- Playwright logged into Classic webshell (user did interactive login). Webshell content is in an iframe (refs f13eNNN); page-level `playwright-browser_evaluate` can't see iframe elements — use element-targeted evaluate with a ref.
- ExtJS combo enumeration trick: element-targeted evaluate on the combo input, dispatch mousedown/mouseup/click on sibling `img.x-form-trigger`, then read `.x-combo-list-item` textContent after ~800ms delay.
- Modal dialogs leave `.ext-el-mask` intercepting clicks — press Escape (possibly twice).
- Snapshots are huge (~45KB) — use `playwright-browser_find` with regex or save to file and grep.
- Information Library page: `pageId=a5b552bc-d387-47a3-8c35-e36cc2f1af4e`. Ad-hoc query flow: Add an ad-hoc query → source-view picker (grouped list; Revenue selected via cell click + OK) → designer with "Find field:" search (type + click go button `f13e7101`).
- **Browser current state**: query designer open, "Apply Criteria" dialog for Transaction type open (OK `f13e10999` / Cancel `f13e11022`), combo dropdown possibly still expanded. Refs may be stale after compaction — re-find before clicking.
- ADO MCP has intermittent TLS timeouts — retry once. Console shows 85 errors on webshell pages — normal noise.
- Recursive `Get-ChildItem` over `C:\Projects\Infinity\DEV\MAIN` is slow (>120s) — scope to specific catalog dirs (e.g., `Blackbaud.AppFx.Fundraising.Catalog`) or use `-Filter` with known filename.

**Outstanding loose ends (low priority):** obsolete origin branch `users/akshat/WL-activity-all-test` (deletion unconfirmed); stale local `WL-activity-section` checkout in main repo; log 3968524 testing activity to daily notes 2026-07-21 (file doesn't exist yet; last notes 2026-07-17).
</technical_details>

<important_files>
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransactionPageData.View.xml`
  - Source of ISORDER: line 271 `TYPECODE = 5`, form field defs ~line 1314. Proof for Set B verdict.
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml`
  - RevenueTransactionPage spec; ExpressionDataFormID at line 10; Documentation tab/sections for feature 3968524.
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud\...\FinancialTransaction.Table.xml` (found via recursive filter; exact dir not recorded — re-find with `-Filter 'FinancialTransaction.Table.xml'`)
  - TYPECODE enum proving 5="Order" (Tickets module type).
- `C:\Users\Akshat.Dalmia\.copilot\skills\resolve-story\SKILL.md`
  - Active skill for resolving verified stories (used next once Documentation stories are verified).
- `C:\Users\Akshat.Dalmia\.copilot\skills\whitelist-stories\SKILL.md`
  - Whitelist workflow skill (stacked PRs) — needed when 3968524's stories get whitelisted.
- `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-17.md`
  - Last daily notes; today's (2026-07-21) activity should be logged to a new file.
</important_files>

<next_steps>
Immediate:
1. **Clean up the browser**: Cancel the Apply Criteria dialog, then cancel/close the ad-hoc query designer WITHOUT saving (avoid cluttering the Information Library). Refs stale — use `playwright-browser_find` for Cancel buttons first; Escape key also works on ExtJS dialogs.
2. **Report the verdict to the user**: sales orders (TYPECODE=5, Tickets/Altru module) cannot be created or found in 5740ux — Set B's order-variant Documentation section (13 stories 3968543–3968555) can't be tested with real data. Present options:
   - Test Set A stories now (URLs already delivered) and handle Set B separately
   - Ask DB/environment team whether a sales order row can be injected or a Tickets-enabled DB exists
   - Consider whether Set B stories should be marked blocked/deferred (user's call; possibly discuss with PM/Lakshmi)
3. Await user's testing feedback on Set A items, then `#resolve` verified stories per the resolve-story skill (batch mode, sequential).

Outstanding (low priority):
- Delete obsolete origin branch `users/akshat/WL-activity-all-test`? (user never answered)
- Stale local `WL-activity-section` checkout in main repo (user action)
- Create daily notes 2026-07-21 and log the 3968524 locate-and-test + Set B verdict activity
</next_steps>