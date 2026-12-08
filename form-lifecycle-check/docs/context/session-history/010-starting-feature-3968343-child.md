<overview>
Akshat is verifying ADO stories for BBCRM UI Model action/tab conversions using Playwright MCP browser automation against classic UI (crm5740ux UAT webshell) and new UI (app.blackbaud.com SKY shell). Four stories are fully complete: 3968323, 3968317, 3968422 (all verified + reports delivered), plus the "Edit designations" dead-code deep-dive concluded with a PM-friendly ADO comment tagging Deepinder Kaur. NEW TASK (2026-07-14, just started): test ALL child stories of feature **3968343 "Tab - Activity"** (RevenueTransactionPage) against their testing checklists in both UIs, showing proper FAIL status on any checklist item that fails.
</overview>

<history>
1. (Prior segments, complete) Stories 3968323 (PASS both UIs), 3968317 (classic PASS / new UI not implemented), 3968422 (PASS parity — action hidden both UIs) verified with full reports; daily notes 2026-07-10 and 2026-07-13 created; all 14 SQL todos done.

2. User asked to see "Edit designations" rendered visible in classic UI
   - Found it lives on legacy "Revenue Page" (29990DD9), visible only for UNPOSTED revenue
   - Created a fresh unposted payment via Revenue FA → "Add a payment": $25.00 Cash, constituent "Ben Smith", designation "test1" (1235), attribute "Revenue Test1"="Test"
   - KEY FIX: JS-set values don't propagate to ExtJS model — had to click the "Add" button (#ext-gen1083) to add the application row to the grid, then Save succeeded
   - New record ID: `db7a0788-b90f-4f75-aa6b-9b65fb79005b` (auto-navigated to modern page 387f861b)
   - Navigated to legacy page 29990DD9 with that record → **HTTP 500: "No page found with ID 29990dd9"** — legacy Revenue Page is NOT INSTALLED in this environment
   - CONCLUSION: action is fully orphaned — legacy page gone, modern page copy is dead code (section requires ISAUCTIONDONATION, action requires NOT ISAUCTIONDONATION — mutually exclusive)

3. User asked to add a PM-friendly comment on story 3968422 tagging Deepinder, explaining the contradiction, with the XML snippet
   - Resolved identity: "Deepinder Kaur", ID `598fdf7d-bd92-6ec4-9d51-c4ea0a19c7c3`
   - Drafted comment, user approved via ask_user
   - Posted comment 5709312 (HTML format) with @mention (`data-vss-mention="version:2.0,{id}"`), bullet explanation of section-vs-action visibility contradiction, escaped XML snippet in pre/code, impact statement
   - Appended finding to daily notes 2026-07-13.md (Completed section)

4. (2026-07-14, NEW) User asked to test all child stories within feature 3968343, "properly", showing proper FAIL on any checklist item that fails
   - Fetched feature 3968343 "Tab - Activity" (RevenueTransactionPage tag, parent 3519895, state Ready)
   - Child stories identified: **3968344, 3968345, 3968346, 3968347, 3968348, 3968349, 3968350** (7 children)
   - Confirmed daily notes for 2026-07-14 do NOT exist yet (Test-Path returned True — wait, it returned True, notes DO exist)
   - COMPACTION occurred here — child story details not yet fetched
</history>

<work_done>
Completed:
- [x] Stories 3968323, 3968317, 3968422 fully verified (prior segments); reports delivered in chat
- [x] "Edit designations" investigation closed: created test payment db7a0788-b90f-4f75-aa6b-9b65fb79005b; proved legacy page 29990DD9 returns server 500 (not installed); action orphaned everywhere
- [x] ADO comment 5709312 posted on story 3968422 tagging Deepinder Kaur (PM-friendly, XML snippet included)
- [x] Daily notes 2026-07-13.md updated with comment + dead-code finding
- [ ] IN PROGRESS: Feature 3968343 "Tab - Activity" testing — children are 3968344–3968350 (7 stories); need to batch-fetch their details/descriptions/checklists next
- [ ] Daily notes 2026-07-14.md EXISTS already (Test-Path=True) — read it before appending
- [ ] Leftover from user's todo list: ADO state updates for #3968422 & #3968323 → Resolved still pending
- [ ] $25 test payment still in UAT (user hasn't decided delete vs keep as evidence)

Browser state at compaction: classic UI webshell open, last on error page for legacy 29990DD9 URL. Signed in as of 2026-07-13; may need fresh sign-in today (2026-07-14) — SSO expires between days.
</work_done>

<technical_details>
**Feature 3968343 (current task)**: "Tab - Activity", tag RevenueTransactionPage, area Products\RDO\BBCRM\BBCRM UI\Fire Bolt, iteration Block 5, state Ready, parent 3519895. Children: 3968344, 3968345, 3968346, 3968347, 3968348, 3968349, 3968350. This is the Revenue Transaction page (387f861b-6c03-486c-9ff5-9cc5bb7a5275) Activity tab — same page as prior stories.

**Testing methodology (established over prior stories)**:
- Parse story description/AC for the testing checklist (typically: action/section/tab visibility, caption, behavior parity classic vs new UI)
- Spec evidence: `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml` is the page spec source of truth
- Classic UI: `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux#pageType=p&pageId={PAGEID}&recordId={RECORDID}`
- New UI: `https://app.blackbaud.com/infinity/ecrm/pages/{pageId}/records/{recordId}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`
- `evaluateDataFormSectionActions` network response = definitive server-side visibility evidence; new UI omits visible:false actions from DOM entirely; classic renders them hidden (`x-hide-display`)
- Report per-checklist-item PASS/FAIL verdicts; user explicitly wants "proper fail" shown on failing items

**Test records available**: fresh unposted payment `db7a0788-b90f-4f75-aa6b-9b65fb79005b` ($25 Cash, Ben Smith, designation test1/1235, Not posted); old posted payments findable via Transaction search (empty search = 100 rows, all 2002-2007). Pledges exist in recents (e.g., "7/13/2026 Pledge: $0.00 - First 1014-1203NewHHMember", "7/3/2026 Pledge: $10.00 - ABC Learning Center"). For auction-donation-specific tests, need an auction donation record (not yet located).

**ExtJS form gotchas**: JS-set input values don't propagate to ExtJS internal model — use real keystrokes, or for application rows click the "Add" button next to Applied field. Lookup fields: type + Tab opens search dialog; wildcard search = clear criteria + Search; double-click row via dispatched mousedown/mouseup/click + dblclick on `.x-grid3-cell-inner`. Validation errors = modal `.x-window` titled "Blackbaud CRM" with OK button.

**Env quirks**: classic SSO expires between days (user signs in manually via ask_user pause); Playwright MCP artifacts land in `C:\Users\Akshat.Dalmia\.copilot\.playwright-mcp\`; classic baseline ~41-45 console errors (harmless); refs regenerate after nav — prefer browser_find/evaluate over stale refs; hash-only navigation doesn't re-render — use `window.location.reload()` after changing hash; no SQL access to UAT DB; no Python — PowerShell only; TLS errors intermittent on ADO MCP — retry once; `ado-work_list_team_iterations timeframe:current` returns empty for team — parse from work item IterationPath instead.

**ADO mention syntax (HTML comments)**: `<a href="#" data-vss-mention="version:2.0,{identityId}">@Display Name</a>`; Deepinder Kaur = `598fdf7d-bd92-6ec4-9d51-c4ea0a19c7c3`. Identity lookup needs full name ("Deepinder" alone returned nothing).

**Prior story verdicts (context for feature testing)**: 3968323 Item name action PASS both UIs; 3968317 Post process ID — classic PASS, new UI gap (not implemented); 3968422 Edit designations — dead code, hidden both UIs = parity PASS, PM comment filed.

**Sprint context**: B5S2 (Jul 06 - Jul 19), Block 5. Today 2026-07-14 = Tuesday, sprint day 7 of 10.
</technical_details>

<important_files>
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml`
  - Modern Revenue Transaction page spec (387f861b) — source of truth for feature 3968343 "Tab - Activity" testing; Activity tab spec sections need locating (search for Activity tab/sections); known dead-code action at line 758 (Edit designations, section line 755)
- `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-14.md`
  - EXISTS (morning routine ran) — read before appending today's feature-testing work
- `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-13.md`
  - Yesterday's notes: PR #62 conflict resolution, story 3968422 comment, dead-code finding, pending todos (state updates for 3968422/3968323)
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\Revenue.Page.xml` + `RevenueDetail.Page.xml`
  - Legacy page 29990DD9 specs (both declare same page ID) — page NOT installed in UAT (server 500), relevant only as historical evidence
- Evidence files in `C:\Users\Akshat.Dalmia\.copilot\`: `newui-3968422.md`, `newui-3968422-network.md`, `classic-3968422-initial.md`, `classic-3968422-network.md`
</important_files>

<next_steps>
Active task: test all 7 child stories of feature 3968343 "Tab - Activity" against their checklists in BOTH UIs, with explicit PASS/FAIL per checklist item.

1. **Batch-fetch children**: `ado-wit_get_work_items_batch_by_ids` ids [3968344, 3968345, 3968346, 3968347, 3968348, 3968349, 3968350] with System.Title, System.State, System.Description, Microsoft.VSTS.Common.AcceptanceCriteria (or expand:all per item if checklist is in description HTML)
2. **Parse checklists** from each story; create SQL todos per story/checklist item for tracking
3. **Locate Activity tab in spec**: grep RevenueTransaction.Page.xml for the Activity tab, its sections, datalists, actions, visibility expressions
4. **Plan test records**: unposted payment db7a0788... available; may need posted payment, pledge, auction donation depending on visibility conditions
5. **Test classic UI first** (verify sign-in still valid; if expired, ask user to sign in), then new UI; capture evaluateDataFormSectionActions network evidence where relevant
6. **Report**: per-story, per-checklist-item PASS/FAIL table; explicit FAIL callouts as user demanded
7. Housekeeping: read + append to daily-notes 2026-07-14.md; pending ADO state updates for 3968422/3968323; decide on deleting $25 test payment
</next_steps>