<overview>
Akshat is testing feature **3968524 "Tab - Documentation"** (RevenueTransactionPage, 31 child stories) toward eventual `#resolve` + `#allowlist` of its "Unfinished:" stories. Set A (non-order Documentation section, 17 stories) has test URLs delivered with an existing recurring gift record. Set B (order Documentation section, 13 stories) was proven to have **zero existing order records** in test DB 5740ux. The current active task: user asked "Check if we can add an order type revenue transaction" — i.e., can we *create* a sales order in 5740ux to unblock Set B testing. Spec research found the Add form exists but is product-gated; a live browser test of the Advance Sales page was just initiated when the webshell session bounced to the Blackbaud sign-in page (session expired).
</overview>

<history>
1. (Prior compacted context) All 7 Activity-tab stories (feature 3968343) resolved, allowlisted via 7 stacked PRs, merge-trained to master. `revenueTransactionPage` registration in `allowed-features.ts` commented out (production-safe). Feature 3968524 mapped: Set A/Set B sections, all 31 stories, 6 Delete actions; Set A test URLs delivered.

2. Searched for an existing sales order record (ISORDER=true) for Set B — exhaustively proven none exist:
   - Transaction search combo: only 9 standard revenue types, no "Order"
   - No Sales/Tickets functional area in nav; no Sales Order ad-hoc query source view; no "Is order" field in Revenue query view
   - Built an ad-hoc Revenue query with criteria "Transaction type NOT one of [all 9 types] or is blank" → **Preview results: "No records found"** — data-level proof of zero non-standard-type FINANCIALTRANSACTION rows
   - Cancelled the query designer cleanly (no save prompt), browser back on Information Library
   - Reported verdict to user with options (test Set A now / ask DB team / flag to Lakshmi as blocked)

3. User: "Check if we can add a order type revenue transaction" (current task)
   - Searched Infinity source: no top-level Tickets/Sales catalog dir; found `OrderPayment.Edit2.xml` (RecordType "Sales Order Payment") in Fundraising catalog
   - Found core specs: `SalesOrder.Table.xml` + `USP_SALESORDER_*` sprocs in `Blackbaud\AppFx\Programming\Catalog\`, and `SalesOrder.Add.xml` in `Blackbaud\AppFx\Programming\Catalog\SalesOrder\`
   - Also found BBIS online sales-order item forms under `Blackbaud\AppFx\ContentManagement\Catalog\SalesOrder\`
   - Read `SalesOrder.Add.xml`: DataFormInstanceID `3B2319AB-2592-469d-B0E9-B4A46E689BAA`, gated by InstalledProductList (products `f238e8fe-06ae-4fdc-beaf-fdf6637e1982` and `bb1c17bc-9e0b-4683-b490-ee40d511fa05`); sproc `USP_SALESORDER_ADD_ORDERCREATE` takes only SALESMETHODTYPECODE (required TinyInt) + CONSTITUENTID
   - Product GUID identification searches (Platform, Altru, Core dirs) came up empty — GUIDs still unidentified (likely Tickets/Altru product)
   - Read `AdvanceSales.Page.xml`: pageId `63cf88c0-e7f1-49b4-9628-3762bb495b0f`, ContextRecordType "Sales Order", gated on product `bb1c17bc-9e0b-4683-b490-ee40d511fa05`
   - Navigated browser to the Advance Sales page URL as a live installed-product test → **redirected to Blackbaud sign-in page (webshell session expired)** — test incomplete
</history>

<work_done>
Completed:
- [x] Set B "no existing orders" verdict finalized with data-level proof (ad-hoc query returned zero rows) and reported to user
- [x] Ad-hoc query designer cancelled cleanly (no clutter left in Information Library)
- [x] Spec research for "can we add an order": found SalesOrder.Add form, its sproc, its product gating, and the Advance Sales page ID

In progress (interrupted):
- [ ] **Live test whether Tickets product is installed in 5740ux**: navigation to Advance Sales page (`pageId=63cf88c0-e7f1-49b4-9628-3762bb495b0f`) hit the sign-in redirect. Need user to re-login interactively (as done before), then retry the URL. Outcomes: page loads → orders CAN be created via Advance Sales UI; "page not found / feature not installed" error → product not installed, Set B remains blocked.
- [ ] Alternative check if page test is ambiguous: Administration → Catalog Browser, search "SalesOrder.Add.xml" to see if spec is loaded in DB

No file changes this segment (read-only spec greps + browser automation).
</work_done>

<technical_details>
**Feature 3968524 "Tab - Documentation" (RevenueTransactionPage, parent 3968028):**
- Tab: Documentation, ID `a1e89906-890a-426a-9277-a7cb987e1a1a` (story 3968525)
- **Set A — non-order section** (`=Not CBool(Page.Fields!ISORDER)`): Section `1d6d5998-fbe1-4213-9a05-5058852255ba`, Data List `562c3680-8b4d-4c7d-a29e-ef7f2986593c`. Stories 3968526–3968542: Open file (type "0" 3968527, type "2" 3968528), Notification group (3968529; Add 3968530/Edit 3968531/Delete 3968532), Add group (3968533; Note 3968534/Media link 3968535/Attachment 3968536), Edit 0/1/2 (3968537/38/39), Delete 0/1/2 (3968540/41/42). Set A conditions compare STRING codes (`= "0"`).
- **Set B — order section** (`=CBool(Page.Fields!ISORDER)`): Section `16c24872-9eeb-4769-a66c-89b414954834`, Data List `8584feb5-3c80-4594-8829-39907975cf36` (grouped 3 levels), data source field `SALESORDERID`. Stories 3968543–3968555: Open file type 0 (3968544), Open file Conditional (3968545), Add group (3968546; Note 3968547/Media link 3968548/Attachment 3968549), Edit 0/1/2 (3968550/51/52), Delete 0/1/2 (3968553/54/55). Numeric code comparisons (`= 0`). No Notification group in Set B.
- Delete Record Operation IDs: Set A — Note `7ca24f25-d82a-4cb7-a84d-661c95fc9709`, Media link `0eeb0580-4872-4c05-9268-a5e89fd0e3ba`, Attachment `df9f3658-d073-450e-9804-681bb309b428`. Set B — Note `d953134a-1950-4309-b42e-76a842201d17`, Media link `835036d3-df5b-4326-8bad-85f16367333c`, Attachment `77e07849-411e-49c8-9573-2205e67a2f16`.
- DocumentationTypeCode: 0=Note, 1=Media link, 2=Attachment.

**ISORDER / sales order facts:**
- `RevenueTransactionPageData.View.xml` line 271: `ISORDER = case when FINANCIALTRANSACTION.TYPECODE = 5 then 1 else 0 end`
- `FinancialTransaction.Table.xml` TYPECODE enum: 5 = "Order" (Tickets/Altru module type); 9 standard revenue types are 0–4, 6–8, 15
- **Data-level proof**: Revenue ad-hoc query "Transaction type NOT one of [all 9] or is blank" → No records found. Zero TYPECODE=5 rows in 5740ux.
- `SalesOrder.Add.xml` (`Blackbaud\AppFx\Programming\Catalog\SalesOrder\`): DataFormInstanceID `3B2319AB-2592-469d-B0E9-B4A46E689BAA`, ID `A6FF048D-9162-4d46-B18E-EB3F373A01D4`, RecordType "Sales Order", SecurityUIFolder `Sales\Order`. Save sproc `USP_SALESORDER_ADD_ORDERCREATE(@ID out, @CHANGEAGENTID, @SALESMETHODTYPECODE tinyint required, @CONSTITUENTID)`. Gated by InstalledProducts `f238e8fe-06ae-4fdc-beaf-fdf6637e1982` + `bb1c17bc-9e0b-4683-b490-ee40d511fa05` (names unidentified; grep of Platform/Altru/Core dirs found nothing — likely defined in Programming/Tickets product spec elsewhere).
- `AdvanceSales.Page.xml` (same catalog): pageId `63cf88c0-e7f1-49b4-9628-3762bb495b0f`, "Sell tickets with a sales screen optimized for future ticket sales", ContextRecordType "Sales Order", gated on `bb1c17bc-9e0b-4683-b490-ee40d511fa05`. **If this page loads in webshell, Tickets product is installed and orders can be created; if "page not found" error, product absent.**
- `OrderPayment.Edit2.xml` in Fundraising catalog: DataFormInstanceID `a2ea619d-e0ac-4816-88ad-8a4a82ff517e`, RecordType "Sales Order Payment" (edit form only, not order creation).
- BBIS/online order item forms live in `Blackbaud\AppFx\ContentManagement\Catalog\SalesOrder\` (not useful for direct order creation).

**Test URLs:**
- Classic: `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux#pageType=p&pageId={pageId}&recordId={recordId}`
- New UI: `https://app.blackbaud.com/infinity/ecrm/pages/{pageId}/records/{recordId}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`
- RevenueTransactionPage pageId: `387f861b-6c03-486c-9ff5-9cc5bb7a5275`
- Set A record: recurring gift `58B53EA7-3DE4-4AB8-9C60-8A9D9AF8A4A3` (Mark D. Adamson, $500)
- Information Library pageId: `a5b552bc-d387-47a3-8c35-e36cc2f1af4e`

**Browser/webshell automation learnings:**
- **Webshell session expires periodically** — redirect to `app.blackbaud.com/signin/`; user must log in interactively, then retry navigation
- Webshell content is in an iframe (refs f13eNNN); page-level evaluate can't see iframe elements — use element-targeted evaluate with a ref
- ExtJS combo enumeration/selection: element-targeted evaluate, dispatch mousedown/mouseup/click on `img.x-form-trigger`, wait ~600-800ms, read/click `.x-combo-list-item` (filter by `offsetParent` for visible)
- ExtJS dual-list (add all) buttons are nested button refs inside table cells
- Modal dialogs leave `.ext-el-mask`; Escape (possibly twice) dismisses
- Snapshots huge (~45KB) — use `playwright-browser_find` with regex; large find output saves to temp file, grep it
- Cancelling query designer produced NO unsaved-changes prompt — closed cleanly
- ADO MCP intermittent TLS timeouts — retry once. 85 console errors on webshell pages = normal noise
- Recursive dir/grep over `C:\Projects\Infinity\DEV\MAIN` root is slow (>120s); `cmd /c dir /s /b` with filename pattern works well; scope greps to specific catalog dirs
- PowerShell grep chains: piping to `head` can kill grep with "pipe is being closed" errors (exit code 1 but partial output still usable)

**Outstanding loose ends (low priority):** obsolete origin branch `users/akshat/WL-activity-all-test` (deletion unconfirmed); stale local `WL-activity-section` checkout in main repo; daily notes for 2026-07-21 not yet created (last notes 2026-07-17) — should log 3968524 testing + Set B verdict + order-creation investigation.
</technical_details>

<important_files>
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud\AppFx\Programming\Catalog\SalesOrder\SalesOrder.Add.xml`
  - The Add Sales Order form spec — proves order creation is possible IF product installed; contains DataFormInstanceID, product gates, minimal sproc params (lines 1–40 read)
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud\AppFx\Programming\Catalog\AdvanceSales\AdvanceSales.Page.xml`
  - Advance Sales page (pageId `63cf88c0-e7f1-49b4-9628-3762bb495b0f`) — the live installed-product test vehicle (lines 1–20 read)
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransactionPageData.View.xml`
  - ISORDER definition (line 271, TYPECODE=5); basis of Set B verdict
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml`
  - RevenueTransactionPage spec; Documentation tab/sections for feature 3968524
- `C:\Users\Akshat.Dalmia\.copilot\skills\resolve-story\SKILL.md`
  - Active skill for resolving verified stories (needed once Documentation Set A stories verified)
- `C:\Users\Akshat.Dalmia\.copilot\skills\allowlist-stories\SKILL.md`
  - Allowlist stacked-PR workflow skill (needed when 3968524 stories get allowlisted)
</important_files>

<next_steps>
Immediate (answering "can we add an order type revenue transaction"):
1. **Ask user to re-login** (browser sitting on Blackbaud sign-in page) — user has done interactive login before when session expired
2. After login, **retry Advance Sales page**: `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux#pageType=p&pageId=63cf88c0-e7f1-49b4-9628-3762bb495b0f`
   - Loads → Tickets product installed; explore selling a minimal order (Advance Sales screen) to create a TYPECODE=5 record for Set B testing
   - "Page not found"/feature error → product NOT installed; order creation impossible via UI; report final verdict (options: DB team injects row, or Set B flagged blocked to Lakshmi/PM)
3. If ambiguous, secondary check: Administration → Catalog Browser → search "SalesOrder.Add.xml" to confirm whether spec is loaded in 5740ux
4. Note: even if form spec loaded, `SalesOrder.Add` requires only Sales Method (tinyint) + optional constituent — could potentially be invoked; sales method type enum values would need checking (SALESMETHODTYPECODE in SalesOrder.Table.xml)

Then:
- Await user's Set A testing feedback → `#resolve` verified stories (batch, sequential)
- Create daily notes 2026-07-21 and log all 3968524 activity
- Low-priority: obsolete `users/akshat/WL-activity-all-test` branch deletion (unconfirmed); stale local `WL-activity-section` checkout
</next_steps>