<overview>
Akshat is running an adapted Excel testing checklist against ADO stories for BBCRM UI Model action conversions, verifying BOTH the new UI (hosted SKY shell at app.blackbaud.com) and classic UI (crm5740ux UAT webshell) via Playwright MCP browser automation. Story 3968323 ("Item name" action) was **completed with a full PASS verdict** earlier in this conversation. The user then asked to repeat the same process for story 3968317 ("Post process ID" action, PAYMENTGLBATCHID field) AND explicitly asked me to "show me the steps how did you verify all of it" — so the final report must include a step-by-step methodology walkthrough, not just results. Constraints from prior sessions: adapt checklist (mark form-only items N/A since these are navigation actions, not data forms), results as chat summary only (no file reports).
</overview>

<history>
1. (From compacted prior context) User completed story 3968323 testing: all checklist items verified in both UIs, PASS verdict, results delivered as chat table, completion logged to daily notes 2026-07-09. Key learnings carried forward: pageIds map 1:1 between classic and new UI; new UI URL pattern is `https://app.blackbaud.com/infinity/ecrm/pages/{pageId}/records/{recordId}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`; keyboard test pattern = evaluate element.focus() then press Enter.

2. User asked "What's this sql thing you're doing" — I explained it's the session-scoped scratch SQLite DB for todo tracking, zero connection to CRM/ADO/repos.

3. User said "continue" — I finished story 3968323:
   - Pressed Enter on focused classic link → navigated to AnonymousAuctionItem page (pageId 7a24dd64, recordId a493d720) ✅
   - Marked all 8 todos done, appended completion entry to daily notes 2026-07-09
   - Delivered final 17-item checklist results table in chat: PASS, no defects; 7 items N/A (form-only); minor non-defect observation (classic shows "VAT amount: $0.00" where new UI shows "Type: Auction donation")

4. User asked: "Let's do it for this story: 3968317 and show me the steps how did you verify all of it"
   - Fetched ADO story 3968317: "Unfinished: Action - Post process ID (Summary Section) - PAYMENTGLBATCHID" — action ID FBE83D70-D457-4967-8B5D-AD644F79A9C3, LinkField PAYMENTGLBATCHID, target page 6401D068-B656-4AE6-A126-8775CC17962D, compound context expression (PageID;REVENUEID;GLBATCHLINKID;formatted-display-label)
   - Verified spec XML (RevenueTransaction.Page.xml line 70-76): found action + discovered **6 sibling "Post process ID" actions** (one per revenue type: PAYMENT, PLEDGE, GRANTAWARD, ORDER, PLANNEDGIFT, AUCTIONDONATION GLBATCHID variants)
   - Checked prior API evidence: all 6 actions returned enabled+visible in section actions response (definitions are section-level), but only AUCTIONDONATIONGLBATCHID had a value on the old test record → **need a posted Payment record instead**
   - Reset session SQL todos with 8 new tasks for 3968317
   - Navigated classic UI → hit SSO re-auth (auto-recovered after ~10s wait) → known record loaded fine
   - Opened Transaction search, changed type to "Payment", searched → results grid was stale (ExtJS combo didn't commit), BUT the "recently accessed" sidebar revealed a GL batch link with full compound context from payment record REVENUEID `2b41e328-a0a9-46a6-81a3-884e787ff51e` ("7/9/2026 Payment: $100.00 - Lokesh Ranjan Nath")
   - Navigated to that payment's Revenue Transaction page — navigation issued, page title still showing old page (async title update pending) when compaction hit
</history>

<work_done>
**Story 3968323: COMPLETE ✅** — Full PASS delivered in chat (17-item table), daily notes updated.

**Story 3968317: IN PROGRESS (~25%)**
- [x] ADO story fetched, action identified (FBE83D70, PAYMENTGLBATCHID, target page 6401D068)
- [x] Spec XML verified (RevenueTransaction.Page.xml line 70)
- [x] Discovered 6-sibling-action architecture; confirmed old record won't work
- [x] Found suitable Payment test record: REVENUEID 2b41e328-a0a9-46a6-81a3-884e787ff51e ("7/9/2026 Payment: $100.00 - Lokesh Ranjan Nath")
- [x] SQL todos reset for new story (find-payment-record in_progress; classic-verify, classic-a11y, newui-verify, newui-api, newui-nav, context-expr, compile pending)
- [ ] Classic UI: waiting for payment record page load (navigation just issued)
- [ ] Classic UI: verify action renders + click nav + keyboard Enter
- [ ] New UI: same record — snapshot, API capture, click nav, keyboard
- [ ] Verify compound context expression lands correctly on GL batch page
- [ ] Compile results table + step-by-step methodology (user explicitly asked "show me the steps")
- [ ] Log completion to daily notes

**Playwright browser state at compaction:** Just navigated to `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux#pageType=p&pageId=387f861b-6c03-486c-9ff5-9cc5bb7a5275&recordId=2b41e328-a0a9-46a6-81a3-884e787ff51e` (payment record) — title hadn't updated yet (classic titles update async ~8s). Next: wait, snapshot, find "Post process ID" link.
</work_done>

<technical_details>
**Story 3968317 target action (spec: RevenueTransaction.Page.xml lines 70-76):**
```xml
<Action ID="FBE83D70-D457-4967-8B5D-AD644F79A9C3" Caption="Post process ID" LinkFieldID="PAYMENTGLBATCHID" CaptionResourceKey="$$post_process_id">
  <common:ShowPage PageID="6401D068-B656-4AE6-A126-8775CC17962D">
    <common:ActionContext>
      <common:Expression><![CDATA[= Globals.PageID.ToString() & ";" & Page.Fields!REVENUEID.ToString() & ";" & Fields!GLBATCHLINKID.ToString() & ";" & (String.Format("{0:d} {1}: {2:C} - {3}", Page.Fields!DATE, iif(Page.Fields!ISMISCELLANEOUSPAYMENT, "Miscellaneous " & Page.Fields!TYPE, Page.Fields!TYPE), Page.Fields!AMOUNT, Page.Fields!CONSTITUENTNAME))]]></common:Expression>
```
Unlike 3968323 (simple SectionField context), this action passes a **compound semicolon-delimited context**: pageId;REVENUEID;GLBATCHLINKID;display-label. Expected classic URL after click: `#pageType=p&pageId=6401d068...&recordId={urlencoded compound string}`. Observed real example from recently-visited link: `recordId=387f861b-6c03-486c-9ff5-9cc5bb7a5275%3B2b41e328-a0a9-46a6-81a3-884e787ff51e%3Be0c1ef62-d0e7-44d9-9eef-d6a88e49d53a%3B7%2F9%2F2026%20Payment%3A%20%24100.00%20-%20Lokesh%20Ranjan%20Nath`.

**6 sibling actions gotcha:** Page spec has 6 "Post process ID" actions (FBE83D70=PAYMENT, AB2B4A13=PLEDGE, 1436AF05=GRANTAWARD, DAB8B7C3=ORDER, 36518E38=PLANNEDGIFT, FE8985DE=AUCTIONDONATION). API returns ALL 6 as enabled+visible regardless of record type — which renders depends on which GLBATCHID field has a value in the form data. Must verify the rendered link is bound to PAYMENTGLBATCHID (check createDataFormSession payload has PAYMENTGLBATCHID with value AND the field's rendered position).

**Test record for 3968317:** REVENUEID `2b41e328-a0a9-46a6-81a3-884e787ff51e` = "7/9/2026 Payment: $100.00 - Lokesh Ranjan Nath", posted (GLBATCHLINKID e0c1ef62-d0e7-44d9-9eef-d6a88e49d53a, batch gl-10000008 — same batch as prior story's record). Classic page URL: pageId=387f861b-6c03-486c-9ff5-9cc5bb7a5275&recordId=2b41e328-a0a9-46a6-81a3-884e787ff51e. New UI URL: `https://app.blackbaud.com/infinity/ecrm/pages/387f861b-6c03-486c-9ff5-9cc5bb7a5275/records/2b41e328-a0a9-46a6-81a3-884e787ff51e?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`.

**Prior story (3968323) final results for reference:** Action 11EC7F0F "Item name" AUCTIONITEMNAME → PASS all applicable items. N/A items: DataFormInstanceId verify, DB write checks ×2, form submission ×3, customJS. Applicable+passed: env ×2, verify ID in API, API call count (27), WebShellService response, UIModelingService payload, post-click navigation, parity, keyboard a11y ×2.

**Environment/Playwright quirks (accumulated):**
- Classic page titles update async (~8s); wait_for before trusting title
- Playwright refs regenerate after ANY navigation — must re-snapshot
- Snapshots >20KB → always save with `filename:` param then grep
- ExtJS comboboxes are text inputs (not `<select>`) — fill_form with combobox type fails; use browser_type; typed values may not commit to search filter (search results were stale "Auction donation" despite typing "Payment")
- Classic pages log ~38-41 console errors baseline (noise)
- SSO session can expire mid-session → redirects to app.blackbaud.com/signin → auto-recovers via cached SSO in ~10s (just wait, don't interact)
- Keyboard test pattern: `browser_evaluate` el.focus() (getById using ExtJS ctrl ID or query) → `press_key` Enter
- Snapshot files land in `C:\Users\Akshat.Dalmia\.copilot\.playwright-mcp\` (NOT under chats dir)
- Network capture: `browser_network_requests` with filename, then grep for uimodel|webshell|infinity; `browser_network_request` with index for response bodies
- Python NOT installed; use PowerShell ConvertFrom-Json / regex for JSON parsing
- New UI evaluateDataFormSectionActions responses previously saved: summary section d2b859cc actions in evalSectionActions-summary.json (contains all 6 Post process ID actions enabled+visible — reusable evidence for 3968317 IF new UI page load re-verified on payment record)

**User's explicit new requirement for 3968317:** "show me the steps how did you verify all of it" — final deliverable must include a numbered step-by-step methodology (what was checked, how, with what tool/evidence) alongside the results table.
</technical_details>

<important_files>
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml`
  - Spec source (read-only). Action FBE83D70 at lines 70-76; all 6 sibling Post process ID actions lines 70-110+; SummarySection ID d2b859cc line 29; summary DataForm 74f1a311
- `C:\Users\Akshat.Dalmia\.copilot\evalSectionActions-summary.json`
  - Prior WebShell evaluateDataFormSectionActions response for section d2b859cc — contains FBE83D70 enabled:true visible:true (from auction record page load; may reuse or re-capture on payment record)
- `C:\Users\Akshat.Dalmia\.copilot\createDataFormSession-74f1a311.json`
  - Prior UIModelingService payload (auction record) — showed only AUCTIONDONATIONGLBATCHID populated; need NEW capture on payment record to show PAYMENTGLBATCHID populated
- `C:\Users\Akshat.Dalmia\.copilot\.playwright-mcp\page-2026-07-09T13-30-37-142Z.yml`
  - Transaction search snapshot; line 411 = the GL batch compound-context URL evidence; lines 861-899 = search result rows
- `~/.copilot/fractal/data/daily-notes/2026-07-09.md`
  - Daily notes; 3968323 completion already appended; append 3968317 completion when done
- Prior story evidence (complete, don't redo): `newui-auction-item-page.png`, `classic-auction-item-page.png`, `newui-pageload-requests.md`, `classic-rev-txn.md`, `newui-rev-txn-2.md`, `all-requests-final.md` in `C:\Users\Akshat.Dalmia\.copilot\`
</important_files>

<next_steps>
Immediate (browser mid-navigation to payment record classic page):
1. `playwright-browser_wait_for` ~8s → verify title becomes "7/9/2026 Payment: $100.00..." → snapshot with filename → grep for "Post process ID" link (expect value "gl-10000008") in Transaction summary section
2. Classic click test: click Post process ID link → verify URL hash = pageId 6401d068 + compound recordId (matches line-411 pattern: 387f861b;2b41e328;e0c1ef62;7/9/2026 Payment: $100.00 - Lokesh Ranjan Nath) → screenshot → navigate back
3. Classic keyboard test: focus link via evaluate, press Enter, verify same navigation → back
4. New UI: navigate to `https://app.blackbaud.com/infinity/ecrm/pages/387f861b-6c03-486c-9ff5-9cc5bb7a5275/records/2b41e328-a0a9-46a6-81a3-884e787ff51e?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky` → wait → snapshot → verify Post process ID renders as sky-btn-link-inline button with gl-10000008
5. New UI API capture: browser_network_requests → find evaluateDataFormSectionActions (section d2b859cc) response containing FBE83D70 enabled+visible; find createDataFormSession (74f1a311) payload containing PAYMENTGLBATCHID=gl-10000008 (+GLBATCHLINKID) — save both as JSON evidence files
6. New UI click test: click button → verify SPA route to pages/6401d068.../records/{compound} → screenshot; then keyboard Enter test
7. Verify target GL batch page displays the formatted display label (compound context 4th segment) as breadcrumb/title
8. Update SQL todos as each completes
9. Compile final deliverable: results table (⬜/🚫/✅/❌ per checklist item) PLUS numbered step-by-step "how I verified" methodology section (user explicitly requested the steps)
10. Append completion to daily notes 2026-07-09
</next_steps>