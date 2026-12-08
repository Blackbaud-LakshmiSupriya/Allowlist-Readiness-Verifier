<overview>
Akshat is running an adapted Excel testing checklist against ADO stories for BBCRM UI Model action conversions, verifying BOTH the new UI (hosted SKY shell at app.blackbaud.com) and classic UI (crm5740ux UAT webshell) via Playwright MCP browser automation. Story 3968323 was completed earlier with full PASS. Current story 3968317 ("Unfinished: Action - Post process ID (Summary Section) - PAYMENTGLBATCHID") testing is ~85% complete with a **major finding: classic UI works fully, but the new UI does NOT render the action link at all** (plain text instead of button) — consistent with the story being in "New" state with "Unfinished:" title prefix, i.e., the conversion this story tracks has not been implemented yet. User explicitly asked "show me the steps how did you verify all of it" — final deliverable must include numbered step-by-step methodology alongside the results table, in chat only (no file reports).
</overview>

<history>
1. (Prior compacted context) Story 3968323 completed: PASS both UIs, results table delivered in chat, daily notes updated. Test record found for 3968317: Payment REVENUEID `2b41e328-a0a9-46a6-81a3-884e787ff51e` ("7/9/2026 Payment: $100.00 - Lokesh Ranjan Nath", posted, GL batch gl-10000008).

2. Continued 3968317 classic UI verification:
   - Payment record page loaded (title confirmed "7/9/2026 Payment: $100.00 - Details")
   - Found "Post process ID: gl-10000008" link in Status section; snapshot saved as classic-payment-rec.md
   - First click attempt blocked by leftover Transaction search dialog overlaying the link — Escape didn't close it; closed via `.x-tool-close` click through browser_evaluate
   - Click error log revealed link's DOM id contains `PAYMENTGLBATCHID_value` — confirming correct LinkField binding
   - Clicked link → URL hash changed to pageId 6401d068 + full compound recordId (pageId;REVENUEID;GLBATCHLINKID;display-label) exactly matching spec expression ✅
   - BUT target page rendered "Error — The specified page could not be loaded"
   - Network capture: req #22 `getPageDataFormSectionAction actionId=fbe83d70` → 200 OK (action pipeline works); req #24 `getPage pageId=6401d068` → **HTTP 500**
   - Response body: `ItemNotFoundException: The item '/Blackbaud/AppFx/5740ux/Business Process Reports/Post to General Ledger Detail Multicurrency Report' cannot be found` — **missing SSRS report in UAT env; infra gap, not an action defect**
   - Navigated back; keyboard test: found 2 PAYMENTGLBATCHID_value link instances ([0] stale/hidden/empty, [1] visible with gl-10000008); focused [1] via getElementById + el.focus(), pressed Enter → identical compound-context navigation ✅

3. New UI verification:
   - Navigated to new UI payment record page; waited for "Post process ID" text
   - **DEFECT/GAP FOUND**: gl-10000008 renders as plain text — DOM chain `SPAN < UIM-STRING-FIELD-VIEWABLE < UIM-FIELD-VALUE < ... < DD`, **no clickable ancestor** (classic renders `<a href="#">`)
   - Isolation check: OTHER link fields on same new UI page DO render as buttons (Constituent name "Lokesh Ranjan Nath", Gift Aid status) — link-action rendering works generally, just not for this field
   - API evidence: standard section d2b859cc `evaluateDataFormSectionActions` returns FBE83D70 `enabled:true, visible:true, fieldName:PAYMENTGLBATCHID` — server says action available
   - **Root cause evidence**: new UI renders Status tile via custom component (`RevenueTransactionProfileStatusViewFormComponent`); its own evaluateDataFormSectionActions (req #270, custom-section-74F1A311...) returned `[]` EMPTY — the custom component doesn't wire up section actions
   - Form data confirmed present: createDataFormSession 74f1a311 payload contains `"name":"PAYMENTGLBATCHID","value":"gl-10000008"`
   - Confirmed ADO story state: "New", title prefix "Unfinished:" → the new-UI gap is EXPECTED — it's precisely what this story exists to implement
</history>

<work_done>
**Story 3968317 status (~85%):**
- [x] Classic UI: action renders (link gl-10000008, DOM id `ctrl_8e6d0df2..._PAYMENTGLBATCHID_value`)
- [x] Classic UI: click navigation → correct pageId 6401d068 + compound context ✅ (target page 500s: missing SSRS report, env infra)
- [x] Classic UI: keyboard a11y (focus + Enter → identical navigation) ✅
- [x] New UI: page loads, value displays, but **NO link/button rendered** (gap confirmed, matches "Unfinished" story state)
- [x] New UI: API captures complete (d2b859cc actions has FBE83D70 enabled; custom Status component actions = []; form data has PAYMENTGLBATCHID=gl-10000008)
- [x] Confirmed story 3968317 state = "New" / "Unfinished:" prefix (gap is expected, story not yet implemented)
- [ ] New UI click/keyboard tests → N/A (no clickable element exists)
- [ ] Compile final results table + numbered step-by-step methodology (user explicitly requested "show me the steps")
- [ ] Update remaining SQL todos (newui-verify, newui-api, newui-nav, context-expr, compile)
- [ ] Append completion to daily notes 2026-07-09

**Evidence files saved (all in C:\Users\Akshat.Dalmia\.copilot\):**
- evalActions-d2b859cc-payment.json, evalActions-customStatus-payment.json, createDFS-74f1a311-payment.json, classic-payment-rec.md, classic-glbatch-nav-requests.md, all-reqs-3968317.md, newui-payment-requests.md

**Browser state:** On new UI payment record page (app.blackbaud.com/.../pages/387f861b.../records/2b41e328...), fully loaded.
</work_done>

<technical_details>
**Story 3968317 verdict shaping up:**
- Classic UI: PASS (renders, click nav, keyboard nav all work; correct compound context per spec)
- New UI: **NOT IMPLEMENTED** — this is the story's purpose, not a regression. Root cause chain: new UI Status tile uses custom component `RevenueTransactionProfileStatusViewFormComponent` → its evaluateDataFormSectionActions returns `[]` → PAYMENTGLBATCHID renders as `UIM-STRING-FIELD-VIEWABLE` plain text instead of action button. Server-side action IS available (standard section d2b859cc returns FBE83D70 enabled+visible) and data IS present (form payload has gl-10000008).
- Target page 6401d068 (GL batch/post process) fails with HTTP 500 in classic: `ItemNotFoundException` for SSRS report `/Blackbaud/AppFx/5740ux/Business Process Reports/Post to General Ledger Detail Multicurrency Report` — UAT env missing report deployment; affects both UIs equally; NOT an action defect. Action's own navigation (URL/context) verified correct despite this.

**Compound context verified:** Click and Enter both produced `#pageType=p&pageId=6401d068-...&recordId=387f861b...%3B2b41e328...%3Be0c1ef62...%3B7%2F9%2F2026%20Payment%3A%20%24100.00%20-%20Lokesh%20Ranjan%20Nath` — 4 segments (PageID;REVENUEID;GLBATCHLINKID;formatted-label) exactly per spec expression in RevenueTransaction.Page.xml line 70-76.

**Environment/Playwright quirks (accumulated across session):**
- Leftover modal dialogs block clicks; Escape may not close ExtJS dialogs — use `dlg.querySelector('.x-tool-close').click()` via evaluate
- Classic pages can have DUPLICATE stale DOM instances of same field (2× PAYMENTGLBATCHID_value; [0] hidden/empty, [1] live) — filter by `offsetParent !== null` or non-empty text before focusing
- Classic page titles update async (~5-8s); wait before trusting
- Playwright refs regenerate after ANY navigation — must re-snapshot
- Snapshots >20KB → save with `filename:` param then grep
- `playwright-browser_network_requests` with filename writes to `.playwright-mcp` dir sometimes, `.copilot` root other times — locate with Get-ChildItem -Recurse
- Response bodies via `browser_network_request` with index + part:response-body + filename
- Classic baseline ~40 console errors (noise); new UI ~11 errors 4 warnings baseline
- Keyboard test pattern: evaluate getElementById().focus() → verify activeElement match → press_key Enter
- New UI URL pattern: `https://app.blackbaud.com/infinity/ecrm/pages/{pageId}/records/{recordId}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`
- New UI BFF proxy: `inf-pusa01.app.blackbaud.net/uxbff/proxy/ecrm/...`
- Python NOT installed; use PowerShell ConvertFrom-Json / regex
- 6 sibling "Post process ID" actions exist in spec (one per revenue type); server returns ALL 6 enabled+visible regardless of record type; which renders depends on which GLBATCHID field has a value

**Checklist adaptation (carried from 3968323):** form-only items marked N/A (DataFormInstanceId verify, DB write checks, form submission, customJS) since these are navigation actions, not data forms.
</technical_details>

<important_files>
- `C:\Users\Akshat.Dalmia\.copilot\evalActions-d2b859cc-payment.json`
  - Standard summary section actions response on payment record — contains FBE83D70 `"caption":"Post process ID","enabled":true,"fieldName":"PAYMENTGLBATCHID","visible":true` — proves server-side action availability in new UI
- `C:\Users\Akshat.Dalmia\.copilot\evalActions-customStatus-payment.json`
  - Custom Status component's action eval response = `[]` (2 bytes) — the smoking gun for why new UI shows plain text
- `C:\Users\Akshat.Dalmia\.copilot\createDFS-74f1a311-payment.json`
  - New UI form session payload — contains `"name":"PAYMENTGLBATCHID","value":"gl-10000008"` proving data present
- `C:\Users\Akshat.Dalmia\.copilot\classic-glbatch-nav-requests.md`
  - Classic network log: req #22 getPageDataFormSectionAction actionId=fbe83d70 → 200; req #24 getPage 6401d068 → 500
- `C:\Users\Akshat.Dalmia\.copilot\classic-payment-rec.md`
  - Classic payment record snapshot; "Post process ID: gl-10000008" link in Status section (~line 573)
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml`
  - Spec source (read-only). Action FBE83D70 lines 70-76 with compound context expression; SummarySection d2b859cc line 29
- `~/.copilot/fractal/data/daily-notes/2026-07-09.md`
  - Daily notes; 3968323 completion appended; 3968317 completion pending append
- Session SQL todos: find-payment-record ✅, classic-verify ✅, classic-a11y ✅; newui-verify, newui-api, newui-nav, context-expr, compile — pending updates
</important_files>

<next_steps>
Immediate:
1. Mark SQL todos: newui-verify done (gap documented), newui-api done (3 evidence files), newui-nav done as N/A (no clickable element), context-expr done (compound context verified in classic)
2. Compile final chat deliverable — user explicitly asked "show me the steps how did you verify all of it":
   - **Numbered step-by-step methodology**: (1) fetched ADO story + extracted action ID/LinkField/target page; (2) verified spec XML in Infinity repo; (3) found posted Payment test record via recently-accessed sidebar; (4) classic render check via snapshot+grep; (5) classic click test → URL hash verify vs spec expression; (6) classic network capture proving actionId invoked; (7) classic keyboard test (focus+Enter); (8) new UI render check → found plain text; (9) DOM inspection proving no clickable ancestor; (10) isolation test (other fields do render buttons); (11) API captures proving server action enabled + custom component actions empty + data present; (12) confirmed story state "New"/"Unfinished" = gap is expected
   - **Results table** (17 checklist items): classic items PASS, new UI action-render items FAIL/NOT IMPLEMENTED (expected — story not yet worked), form-only items N/A, target page 500 flagged as env infra issue (missing SSRS report) affecting both UIs
   - **Verdict**: Classic PASS / New UI NOT YET IMPLEMENTED (story valid, work needed: custom Status component must wire PAYMENTGLBATCHID to section action FBE83D70)
3. Append 3968317 completion entry to daily notes 2026-07-09 (include defect/gap finding + env issue)
4. No file report (chat only, per prior constraint)
</next_steps>