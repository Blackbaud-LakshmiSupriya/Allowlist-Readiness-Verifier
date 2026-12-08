<overview>
Akshat is verifying ADO stories for BBCRM UI Model action conversions using Playwright MCP browser automation against classic UI (crm5740ux UAT webshell) and new UI (app.blackbaud.com SKY shell). Three stories are COMPLETE and delivered: 3968323 (PASS both UIs), 3968317 (classic PASS / new UI not implemented), 3968422 (PASS parity — action is dead code on Revenue Transaction page). CURRENT task: user wants to actually SEE "Edit designations" rendered VISIBLE in the classic UI. I found it lives on legacy "Revenue Page" (29990DD9), visible only for UNPOSTED revenue. Since all existing search results are old posted payments, I'm mid-flow creating a fresh unposted payment ("Add a payment" dialog) — fresh payments default to "Not posted".
</overview>

<history>
1. (Prior segments, complete) Stories 3968323, 3968317, 3968422 verified with full reports delivered in chat; daily notes 2026-07-10.md created; all 14 SQL todos done.

2. User asked: "Just find me the edit designations action, where is it, in which revenue transaction page — let's first do it in the old UI"
   - Spec search: action 7C8C17B3 exists on legacy page 29990DD9 (Revenue.Page.xml line 331 + RevenueDetail.Page.xml line 324 — both declare SAME page ID, different edit forms), visible when `Not (POSTSTATUSCODE = 0)` i.e., unposted
   - Classic UI Transaction search (empty search = 100 rows): DOM-extracted all rows — ALL old Payments/Gift (2002-2007), all presumably posted
   - Sorted by Date desc via header clicks — newest rows still 2007 posted payments; no pledges/unposted found
   - PIVOT: decided to CREATE a fresh unposted payment via Revenue FA → "Add a payment" task (same pattern as story 3968317; new payments default "Not posted")
   - Closed search dialog (it reopened later — still listed in dialogs), clicked "Add a payment" (ref f18e669)
   - Filled form via JS + Playwright typing: Amount $25.00; Application defaulted "Donation"
   - Constituent: typed "Hernandez, Robert" + Tab → opened "Revenue Constituent Search" → 0 records (name doesn't exist in this DB!) → searched "Smith" (13 records) → double-clicked "Smith, Ben" → field = "Ben Smith" ✓
   - Designation: typed "Annual" + Tab → "Designation Search" dialog → "Annual" = 0 records → cleared criteria, wildcard search (100+ records) → double-clicked "Campaign for Excellence \ Scholarships Initiative \ test1" → field shows "1235" ✓
   - Payment method: set to "Cash" via JS (avoid check-number requirement)
   - Save attempt #1 → error "Required field missing: Revenue Test1" → dismissed OK, set attribute field (ctrl_5b0e60fb..._ATTRIBUTECATEGORYVALUE0_value) = "Test" via JS
   - Save attempt #2 → error "You must have at least one application." → dismissed OK (JS-set amount didn't propagate to ExtJS applied-amount model)
   - IN PROGRESS: need to re-enter Amount with real keystrokes so the Applied amount auto-populates, then re-save
</history>

<work_done>
- [x] Stories 3968323, 3968317, 3968422 fully complete (prior segments); reports delivered
- [x] Located where "Edit designations" CAN be visible: legacy Revenue Page 29990DD9, tab C866F676, section 52781635 "Designations", visible when unposted
- [x] Confirmed UAT search has NO unposted/pledge records among 100 results (all 2002-2007 posted payments)
- [x] "Add a payment" dialog open and mostly filled: Constituent="Ben Smith", Amount field shows "$25.00" (but NOT propagated to application model), Designation="1235" (test1), Payment method="Cash", Revenue Test1 attr="Test" (JS-set — may have same propagation issue)
- [ ] IN PROGRESS: fix "must have at least one application" — re-type Amount with real keystrokes (click field, select-all, type "25.00", Tab), verify "Applied:" shows $25.00, then Save
- [ ] After save: capture new revenue record ID (watch for record page opening or grab from response), navigate to legacy page: `...webshellpage.aspx?databaseName=5740ux#pageType=p&pageId=29990DD9-15B0-4be0-B552-2B29B112EF85&recordId={REVENUEID}`
- [ ] Show "Edit designations" VISIBLE on Designations tab/section; optionally click it to resolve which form is live (F9A41804 vs B6D83DF4)
- [ ] Then likely repeat in new UI (user said "let's FIRST do it in the old UI")
- [ ] Daily notes for 2026-07-13 not yet created

**Browser state**: Classic UI, Revenue FA (faId 4165d14f). Open dialogs: "Transaction Search" (stale, behind) + "Add a payment" (active, filled as above). Second validation error just dismissed. User signed in fresh today (2026-07-13).
</work_done>

<technical_details>
**Add a payment form (classic) — field IDs** (prefix `ctrl_120d1d96_be13_4c3e_a306_15d153650fbf_`):
- CONSTITUENTID_value, AMOUNT_value, DATE_value, APPLICATIONCODE_value (="Donation"), DONATIONAPPLIED_value (Applied), DONATIONDESIGNATIONID_value, PAYMENTMETHODCODE_value, CHECKNUMBER_value
- Required attribute: `ctrl_5b0e60fb_8887_443b_9eea_ae56fb9ca1e3_ATTRIBUTECATEGORYVALUE0_value` (label "Revenue Test1")
- **GOTCHA**: setting input.value via JS + dispatching input/change events updates the DOM but NOT ExtJS's internal model for derived fields — Amount set via JS didn't populate "Applied:" → "You must have at least one application" error. FIX: use real keystrokes (playwright click + type + Tab). The Revenue Test1 field may have the same issue — verify after re-typing amount (validation passed it though: error #2 was application, not attribute... actually attribute error came first and was cleared, so JS set may have worked for plain text field).
- Lookup fields: type text + Tab → opens search dialog if no exact match. Search dialogs: fill criteria inputs, click "Search" button, double-click result row (dispatch mousedown/mouseup/click then dblclick on `.x-grid3-cell-inner`)
- "Hernandez, Robert" does NOT exist in this UAT DB (0 records). "Smith" → 13 records incl. **Smith, Ben** (8-10001801, GUID bead8024-2596-423b-a0ff-6ba4f8b454cf)
- Designation "Annual" doesn't exist; wildcard search works (clear all text inputs, Search). Picked "Campaign for Excellence \ Scholarships Initiative \ test1" (lookup 1235, GUID c70041d2-6935-430f-9ee7-3fe239f5d8be)
- Validation errors appear as modal `.x-window` titled "Blackbaud CRM" with OK button

**Where "Edit designations" (7C8C17B3-569E-4684-9743-4E3980056802) exists — 3 pages:**
1. RevenueTransaction.Page.xml (387f861b, modern page): DEAD CODE (story 3968422 — verified hidden both UIs, server visible:false)
2. **Revenue.Page.xml line 331** — page 29990DD9 "Revenue Page": Tab C866F676 (line 306, caption `=iif(ISPAYMENT,"Details","Designations")`), Section 52781635 (line 321, visible `TYPECODE <> 6`). Action visible `= Not (Page.Fields!POSTSTATUSCODE = 0)`, DefaultAction (row double-click), opens form **F9A41804** (RevenueSplit.Edit)
3. **RevenueDetail.Page.xml line 324** — SAME page 29990DD9: opens form **B6D83DF4** instead. ⚠️ UNRESOLVED which spec is live — clicking the action will tell
- POSTSTATUSCODE: 0=Posted, 1=Not posted, 2=Do not post → action visible for 1 or 2. Fresh uncommitted/unbatched payments default to Not posted
- For a PAYMENT record, ISPAYMENT=true → tab caption will read "**Details**" not "Designations" on legacy page

**URL patterns**:
- Classic page: `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux#pageType=p&pageId={PAGEID}&recordId={RECORDID}`; legacy pageId `29990DD9-15B0-4be0-B552-2B29B112EF85`
- New UI: `https://app.blackbaud.com/infinity/ecrm/pages/{pageId}/records/{recordId}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`
- Revenue FA: `#pageType=fa&faId=4165d14f-fb47-40a0-a4a3-056c6193a42f`

**Env quirks (carried forward)**: classic SSO expires between days (user signs in manually via ask_user); Playwright MCP saves land in `C:\Users\Akshat.Dalmia\.copilot\`; classic baseline ~41-43 console errors (harmless); refs regenerate after nav — use browser_find or evaluate instead of stale refs; empty transaction search caps at 100 rows; no direct SQL access to UAT DB; no Python — use PowerShell; `evaluateDataFormSectionActions` network response is definitive server-side visibility evidence; new UI omits visible:false actions from DOM entirely, classic renders them hidden (`x-hide-display`)
</technical_details>

<important_files>
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\Revenue.Page.xml`
  - Legacy Revenue Page spec (29990DD9) where action IS reachable: tab line 306, section line 321, action lines 330-337 (form F9A41804, visible unposted)
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueDetail.Page.xml`
  - Second spec for SAME page 29990DD9; action lines 324-330 opens form B6D83DF4. Which is live = unresolved
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml`
  - Modern page (387f861b) where action is dead code (section line 755, action line 758) — story 3968422
- `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-10.md`
  - Story 3968422 completion log. Today is 2026-07-13 — new notes not yet created
- Evidence files in `C:\Users\Akshat.Dalmia\.copilot\`: `newui-3968422.md`, `newui-3968422-network.md`, `classic-3968422-initial.md`, `classic-3968422-network.md`
</important_files>

<next_steps>
Active: get the fresh payment saved, then show "Edit designations" visible on legacy Revenue Page (classic UI).

1. **Fix application error**: click Amount field (`#ctrl_120d1d96_be13_4c3e_a306_15d153650fbf_AMOUNT_value`), select all (Ctrl+A), type "25.00" with real keystrokes, press Tab; verify DONATIONAPPLIED_value/"Applied:" auto-fills $25.00. Also re-verify Revenue Test1 field still = "Test" (re-type with keystrokes if validation complains again)
2. **Save** (Save button in "Add a payment" `.x-window`); watch for dialog close + likely auto-navigation to new payment record page; capture new revenueId from URL hash or page
3. **Navigate to legacy page**: `...#pageType=p&pageId=29990DD9-15B0-4be0-B552-2B29B112EF85&recordId={newRevenueId}` 
4. **Show the action**: find tab (caption "Details" for payments per iif) → Designations section datalist → "Edit designations" button should be VISIBLE (record is Not posted). Snapshot as proof for user with step-by-step navigation instructions
5. Optionally click action → note which edit form opens (resolves F9A41804 vs B6D83DF4 spec question)
6. Likely follow-up: same demo in new UI (pageId 29990DD9 URL pattern)
7. Housekeeping: create daily notes 2026-07-13.md logging this work
8. Cleanup: stale "Transaction Search" dialog still open behind — close when convenient
</next_steps>