<overview>
Akshat has been verifying ADO stories for BBCRM UI Model action conversions via Playwright MCP browser automation against both the classic UI (crm5740ux UAT webshell) and new UI (app.blackbaud.com SKY shell). Three stories are fully COMPLETE and delivered: 3968323 (PASS both UIs), 3968317 (classic PASS / new UI not implemented), 3968422 (PASS parity — action is dead code on Revenue Transaction page). The CURRENT task is different: the user wants to actually SEE the "Edit designations" action visible somewhere in the UI — starting with the classic (old) UI. I found it lives on the legacy "Revenue Page" (29990DD9), visible only for UNPOSTED revenue, and I'm mid-hunt for an unposted test record via Transaction search.
</overview>

<history>
1. (Carry-over) Completed story 3968422 new UI verification
   - DOM evaluate: 0 elements with "Edit designations" (new UI omits hidden actions entirely, unlike classic's render-then-hide); visible headings Summary/Status/Details; only Refresh + expand buttons in Details section toolbar
   - Network: new UI calls same `evaluateDataFormSectionActions` via BFF proxy (request #251, same pageId 387f861b / tabId 7bbf6797 / sectionId b51d3011 / record 9779cac1) → response byte-identical to classic: `[{"caption":"Edit designations","enabled":true,"id":"7c8c17b3-...","visible":false}]`
   - Marked all SQL todos done (14/14 including stale ones); created daily notes `2026-07-10.md` with completion entry
   - Delivered full chat report: 15-step numbered methodology + 14-row checklist table + **PASS (parity)** verdict + recommendation to flag the spec dead-code contradiction to PM

2. User asked: "How do I navigate to this page where is the action — in the new UI step by step"
   - Browser had reset to about:blank; recovered exact URL pattern from session checkpoints via grep
   - Gave: direct URL `https://app.blackbaud.com/infinity/ecrm/pages/387f861b-6c03-486c-9ff5-9cc5bb7a5275/records/9779cac1-9636-4004-939d-b32c87abb65d?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky` + manual path (app.blackbaud.com → CRM → Revenue → Transaction search → record → Details tab → Details section toolbar) + caveat that the action can NEVER be visible on this page per current spec (mutually exclusive section/action visibility)

3. User asked (CURRENT, IN PROGRESS): "Just find me the edit designations action, where is it, in which revenue transaction page — let's first do it in the old UI"
   - Goal: actually SEE the action rendered visible in classic UI
   - Spec search: action 7C8C17B3 also exists on **Revenue.Page.xml line 331** and **RevenueDetail.Page.xml line 324** — BOTH files declare the SAME page: `29990DD9-15B0-4be0-B552-2B29B112EF85` "Revenue Page" (legacy revenue page, ContextRecordType=Revenue)
   - There, visibility is simply `= Not (Page.Fields!POSTSTATUSCODE = 0)` → **visible for UNPOSTED revenue** (0 = Posted)
   - No direct SQL access (confirmed from checkpoint) → must find unposted record via UI
   - Navigated classic UI → session expired (weekend) → user signed in manually via ask_user → home → Revenue functional area (faId 4165d14f) → Transaction search → empty Search → 100 results
   - DOM-extracted 25 of 100 result rows: ALL Payments/Gift type so far (likely posted) — no Pledge seen yet; need to scan remaining rows or filter
</history>

<work_done>
- [x] Story 3968422 fully complete: new UI DOM + API evidence captured, verdict PASS parity, report delivered in chat
- [x] Daily notes created: `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-10.md` (3968422 completion + dead-code finding + methodology notes)
- [x] All session SQL todos done (14/14)
- [x] Located where "Edit designations" CAN be visible: legacy Revenue Page 29990DD9 (both Revenue.Page.xml and RevenueDetail.Page.xml), section "Designations" (52781635), tab C866F676, visible when unposted
- [ ] IN PROGRESS: finding an unposted revenue record in UAT via classic Transaction search (100 rows loaded, first 25 all Payments — no pledge/unposted candidate identified yet)
- [ ] Navigate to legacy Revenue Page with unposted record and show the action visible

**Browser state**: Classic UI, Revenue functional area, Transaction Search dialog open with 100 results rendered. User signed in (fresh session today 2026-07-13).
</work_done>

<technical_details>
**Where "Edit designations" (7C8C17B3-569E-4684-9743-4E3980056802) exists — 3 pages:**
1. RevenueTransaction.Page.xml (387f861b, the modern page) — tab 7bbf6797 / section b51d3011: DEAD CODE (section requires ISAUCTIONDONATION, action requires NOT — verified hidden in both UIs, server visible:false; story 3968422's coordinates)
2. **Revenue.Page.xml line 331** — page 29990DD9 "Revenue Page": Tab C866F676 (line 306, caption `=iif(ISPAYMENT,"Details","Designations")`), Section 52781635 "Designations" (line 321, visible `TYPECODE <> 6`), also Section 707C9EA6 "Details" (line 308, ISPAYMENT). Action in DataList's Actions, `Visible="= Not (Page.Fields!POSTSTATUSCODE = 0)"`, also DefaultAction (double-click row). Opens form **F9A41804** (RevenueSplit.Edit) with `PageContextID` context. HelpKey RPEditDesignationInfo.html
3. **RevenueDetail.Page.xml line 324** — SAME page ID 29990DD9: Tab C866F676 "Designations" (line 312, visible `TYPECODE <> 6`), Section 52781635 (line 314). Same visibility, but opens form **B6D83DF4-968A-446b-9C77-2635CFE4FA17** instead
   - ⚠️ UNRESOLVED: two spec files declare the same page ID with different action forms — which one is live in UAT? Determine by opening the page and checking which form the action launches (or check evaluateDataFormSectionActions / getPage response)

**POSTSTATUSCODE semantics**: 0 = Posted, 1 = Not posted, 2 = Do not post → action visible for unposted/do-not-post records

**Record knowledge**: known records are all POSTED (auction donation 9779cac1 / rev-10001996; payment 2b41e328 in batch gl-10000008 "Posted Revenue Transactions"). Need unposted — pledges are best candidates. First 25 of 100 search results all "Payment"/Gift type. Search result row DOM: `.x-grid3-row` → `.x-grid3-cell-inner` cells = [REVENUEID guid, constituent lookupId, name, transaction type, amount, payment method, date, revenue type, details, rev-lookup, extra guid, sort name].

**URL patterns**:
- Classic page: `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux#pageType=p&pageId={PAGEID}&recordId={RECORDID}` → for legacy page use pageId `29990DD9-15B0-4be0-B552-2B29B112EF85`
- New UI: `https://app.blackbaud.com/infinity/ecrm/pages/{pageId}/records/{recordId}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky` (pageIds 1:1 with classic)
- Revenue FA: `#pageType=fa&faId=4165d14f-fb47-40a0-a4a3-056c6193a42f`

**Session/env quirks (carried forward)**:
- Classic SSO expires between days → user signs in manually in Playwright window (ask_user pattern; worked again today)
- Playwright MCP `filename:` saves land in `C:\Users\Akshat.Dalmia\.copilot\` (MCP cwd), not session cwd
- Classic baseline ~41 console errors; refs regenerate after navigation; snapshot big pages to file + grep
- Empty transaction search returns max 100 rows
- No direct SQL access to UAT DB
- `evaluateDataFormSectionActions` (classic direct, new UI via BFF `inf-pusa01.app.blackbaud.net/uxbff/proxy/ecrm/`) is the definitive server-side action-visibility evidence: params pageId/tabId/sectionId/contextRecordId
- New UI omits visible:false actions from DOM; classic renders them hidden (`x-hide-display`, `display:none`)
- No Python on machine — use PowerShell for parsing
</technical_details>

<important_files>
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\Revenue.Page.xml`
  - Legacy Revenue Page spec (page 29990DD9) — the page where the action IS reachable. Tab line 306, Designations section line 321, action lines 330-337 (form F9A41804, visible unposted)
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueDetail.Page.xml`
  - Second spec for SAME page 29990DD9; action line 324-330 opens DIFFERENT form B6D83DF4. Need to determine which is live
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml`
  - Modern page (387f861b) where action is dead code (line 755 section, 758 action) — story 3968422 context
- `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-10.md`
  - Completion log for story 3968422 (created this segment). Today is 2026-07-13 — new notes not yet created
- `C:\Users\Akshat.Dalmia\.copilot\newui-3968422.md`, `newui-3968422-network.md`, `classic-3968422-initial.md`, `classic-3968422-network.md`
  - Evidence files for completed story 3968422
</important_files>

<next_steps>
Active task: show the user "Edit designations" visible in the classic UI.

1. **Find an unposted revenue record**: scan all 100 loaded search rows for Transaction type "Pledge" (DOM evaluate on `.x-grid3-row`, filter cells[3]==='Pledge' or type !== 'Payment'); if none, re-search with criteria (search dialog may have transaction type filter) or check pledges via a constituent's revenue history
2. **Open legacy Revenue Page** with candidate record: `...webshellpage.aspx?databaseName=5740ux#pageType=p&pageId=29990DD9-15B0-4be0-B552-2B29B112EF85&recordId={REVENUEID}`
3. **Verify action visible**: find "Designations" tab (caption is "Details" for payments per iif) → Designations section datalist toolbar → "Edit designations" button should be VISIBLE (unposted record); confirm via snapshot + optionally evaluateDataFormSectionActions network response
4. If record turns out posted (action hidden), iterate with another candidate
5. Optionally click the action to show which edit form opens (also resolves which of the two spec files is live: F9A41804 vs B6D83DF4)
6. Then user will likely want the same shown in the new UI (same pageId 29990DD9 URL pattern) — that was their "let's FIRST do it in the old UI" framing
7. Housekeeping: create daily notes for 2026-07-13 if more work gets logged today
</next_steps>