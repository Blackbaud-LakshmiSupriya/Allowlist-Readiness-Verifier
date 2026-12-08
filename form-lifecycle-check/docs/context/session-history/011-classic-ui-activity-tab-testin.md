<overview>
Akshat is verifying ADO stories for BBCRM UI Model conversions using Playwright MCP browser automation against classic UI (crm5740ux UAT webshell) and new UI (app.blackbaud.com SKY shell). Prior segments completed stories 3968323, 3968317, 3968422. CURRENT TASK: test ALL 7 child stories of feature **3968343 "Tab - Activity"** (RevenueTransactionPage) against their checklists in BOTH UIs, showing explicit PASS/FAIL per checklist item ("If it's failing on any of the checklisted things show a proper fail on it"). Classic UI testing is ~60% done and passing; new UI testing not yet started.
</overview>

<history>
1. (Prior segments, complete) Stories 3968323 (PASS both UIs), 3968317 (classic PASS / new UI not implemented), 3968422 (Edit designations = dead code, hidden both UIs, parity PASS) verified with full reports; PM comment 5709312 posted on 3968422 tagging Deepinder Kaur; daily notes 2026-07-10 and 2026-07-13 maintained.

2. User asked to test all child stories of feature 3968343 "properly" with proper FAILs shown
   - Fetched feature 3968343 "Tab - Activity" → 7 children: 3968344 (Tab - Activity), 3968345 (Section - Activity), 3968346 (Action - Skip installment), 3968347 (Action - Undo skip), 3968348 (Action - Write-off installments), 3968349 (Action - Add a write-off), 3968350 (Action - Manage write-offs). All state=New, sprint B5S2, tag RevenueTransactionPage
   - Batch-fetched all 7 story descriptions containing full spec details (IDs, captions, visibility/enabled conditions, form IDs, action context expressions)
   - Verified spec source: RevenueTransaction.Page.xml lines 122-215 — **all 7 story descriptions match the XML exactly**
   - Created 5 SQL todos: spec-verify-activity (done), find-rg-record (in_progress), classic-activity-test, newui-activity-test, report-activity
   - Navigated to classic UI → SSO expired overnight → user signed in manually (confirmed via ask_user)
   - Found recurring gift in recents: "12/3/2025 Recurring gift: $0.00 - ABC Learning Center-Downtown Branch" → recordId `5a534499-3be9-41ac-91b7-871ecff83b6a`
   - Opened RG record in classic: **Activity tab VISIBLE + active (default tab)** — 3968344 classic PASS. Tabs shown: Activity, Details, Benefits, Recognition, Solicitors, Letters, Attributes, Documentation, Campaigns, Business Units, Currency Revaluations
   - Activity section grid confirmed: 10 installment rows, columns Activity/Date/Amount/Balance/Details — 3968345 classic PASS (grid renders with listbuilder data)
   - Grid hidden data per row: format `M:{REVENUEID}:{YYYYMMDD} | STATUSCODE | ? | HIDESKIP(Yes/No) | currencyid | SEQ | ... | Activity | Date | Amount | Balance`. Row 1 = Installment 9, 8/3/2026, STATUSCODE=0, HIDESKIP=No; rows 2-8 = installments 8→2, HIDESKIP=Yes
   - Toolbar scan: "Write-off installments" VISIBLE but DISABLED (spec: Enabled=`NOT ISPENDING AndAlso PASTDUEBYDATE > 0` — record has $0 balance so PASTDUEBYDATE=0) — 3968348 classic visibility PASS, enabled-condition behaves per spec
   - Clicked row 1 (future installment, HIDESKIP=No): **Skip installment=visible+enabled, Undo skip=hidden, Add a write-off=hidden, Manage write-offs=hidden** — all match spec expressions (STATUSCODE=0 + DATE>today → Add a write-off hidden; STATUSCODE≠3 → Undo skip hidden; WRITEOFFTYPECODE≠0 → Manage write-offs hidden)
   - Clicked row 2 (installment 8, 7/3/2026 = past-due, HIDESKIP=Yes, STATUSCODE=0) — action re-scan after this click NOT yet done (compaction hit here). Expected: Skip hidden (HIDESKIP=Yes), Add a write-off VISIBLE (STATUSCODE=0 AND DATE<=today)
</history>

<work_done>
Completed:
- [x] Feature 3968343 children identified & checklists extracted (3968344-3968350)
- [x] Spec verified: RevenueTransaction.Page.xml lines 122-215 match all 7 ADO story descriptions exactly
- [x] SQL todos created (spec-verify-activity=done, find-rg-record=in_progress→effectively done, classic-activity-test/newui-activity-test/report-activity=pending)
- [x] RG test record found: `5a534499-3be9-41ac-91b7-871ecff83b6a` (12/3/2025 Recurring gift $0.00, ABC Learning Center-Downtown Branch, 10 installments, $0 amounts, active/open)
- [x] Classic UI: 3968344 Tab PASS (visible+default), 3968345 Section PASS (grid renders), 3968348 toolbar action visible/disabled per spec
- [x] Classic UI row 1 (future, HIDESKIP=No): Skip visible+enabled; Undo/Add write-off/Manage all hidden — per spec
- [ ] IN PROGRESS: just clicked row 2 (past-due installment 8, HIDESKIP=Yes) — need to re-scan action buttons to verify Skip hidden + Add a write-off visible
- [ ] Classic: need a row with STATUSCODE=3 (skipped) for Undo skip positive test, and WRITEOFFTYPECODE=0 row for Manage write-offs positive test — may need to actually Skip an installment to create one (then Undo it to restore)
- [ ] Classic negative test: payment record db7a0788-b90f-4f75-aa6b-9b65fb79005b (ISRECURRINGGIFT=false → Activity tab must be absent)
- [ ] New UI: all 7 stories untested
- [ ] Final report with per-story per-checklist-item PASS/FAIL
- [ ] Housekeeping: append to daily-notes 2026-07-14.md (EXISTS — read before appending); pending ADO state updates 3968422/3968323→Resolved; $25 test payment fate undecided
</work_done>

<technical_details>
**Feature 3968343 checklist specs (from ADO descriptions, all confirmed = XML)**:
- 3968344 Tab Activity `44111E42-8C9C-4D5A-B486-E8A23F5C06A5`, Visible=`=Page.Fields!ISRECURRINGGIFT`
- 3968345 Section Activity `37062B93-D5A3-478C-A29A-87374CF95053`, ListBuilder QueryViewID=`c84219c7-05bf-4379-a132-501744c11489`, AllowSave=false, DetailViewForm=`c2d871db-9c42-4a42-8a33-19e09ff154c3` RecordIDField=DETAILID, required cols: ID, DETAILID, STATUSCODE, INSTALLMENTNUMBER, WRITEOFFTYPECODE, DATE, ACTIVITY, AMOUNT, BALANCE, DETAILS, SEQ, HIDESKIP
- 3968346 Skip installment `3EE25901`, DefaultAction=true, Visible=`RGISOPEN AndAlso Not Cbool(Fields!HIDESKIP) AndAlso SPONSORSHIPID Is Nothing`, Enabled=`Not ISPENDING`, AddForm `7489a82b-f41e-4089-b979-2b576f2c50cc`, context `REVENUEID|DATE(10)|ID`
- 3968347 Undo skip `3A26B723`, Visible=`Fields!STATUSCODE = 3 AndAlso Fields!DATE >= DateAdd(Day,-5,Now.Date)` (only skipped-within-5-days rows!), Enabled=`Not ISPENDING`, RecordOperation `091bc2db-60e5-420b-8ca0-d45f6ffc701b`
- 3968348 Write-off installments `DA65F5EF`, Visible=`RGISOPEN` (page-level → toolbar), Enabled=`Not ISPENDING AndAlso PASTDUEBYDATE > 0`, AddForm `b29bfc1b-6d89-4dd0-a8b5-e850bbf41d3d`, context=PageContextID
- 3968349 Add a write-off `8E8601D4`, Visible=`RGISOPEN AndAlso (STATUSCODE=1 OrElse (STATUSCODE=0 AndAlso DATE<=Now.Date))`, AddForm `3396b73a-1111-4bb7-9ae4-08506fa3be76`, context `DETAILID|INSTALLMENTNUMBER`
- 3968350 Manage write-offs `149212A5`, Visible=`Fields!WRITEOFFTYPECODE = 0`, EditForm `901112ff-91c8-43b9-8602-d8ce46ae8808`, context `ID|INSTALLMENTNUMBER`
- STATUSCODE semantics: 0=Expected, 1=Past due(?), 3=Skipped. WRITEOFFTYPECODE=0 means row HAS a standard write-off (so Manage write-offs appears)

**RG test record**: `5a534499-3be9-41ac-91b7-871ecff83b6a` — $0.00 monthly, 10 installments Dec2025-Aug2026(+), all $0 balance, RGISOPEN=true (actions render), ISPENDING=false (Skip enabled), no sponsorship. Row layout: row 1=Installment 9 (8/3/2026, future, HIDESKIP=No — only NEXT installment is skippable), rows 2+=earlier installments HIDESKIP=Yes. NOTE: HIDESKIP=No only on the next upcoming installment; past ones have HIDESKIP=Yes.
**Negative record**: payment `db7a0788-b90f-4f75-aa6b-9b65fb79005b` (unposted $25 Cash payment, Ben Smith) — Activity tab must NOT render.

**Classic UI DOM extraction patterns (working JS, reuse via playwright-browser_evaluate)**:
- Tabs: scan all docs+iframes for `.x-tab-strip span.x-tab-strip-text`, check parent `li` for `x-hide-display` (hidden) / `x-tab-strip-active`
- Buttons: `table.x-btn button` — disabled = table has `x-item-disabled`; hidden = ancestor `.x-hide-display`; row-level actions appear in section toolbar only after selecting a grid row
- Grid rows: `.x-grid3-row` cells `.x-grid3-cell-inner`; hidden columns included in text dump (ID format `M:{REVENUEID}:{YYYYMMDD}`)
- Row select: dispatch mousedown/mouseup/click MouseEvents on first `.x-grid3-cell-inner` of row
- evaluateDataFormSectionActions network response = definitive server-side row-action visibility evidence (new UI omits hidden actions from DOM; classic renders with x-hide-display)

**Classic UI**: `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux#pageType=p&pageId=387f861b-6c03-486c-9ff5-9cc5bb7a5275&recordId={ID}` — page 387f861b = Revenue Transaction page. New UI: `https://app.blackbaud.com/infinity/ecrm/pages/387f861b-6c03-486c-9ff5-9cc5bb7a5275/records/{ID}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`

**Env quirks (persistent)**: classic SSO expires daily (ask user to sign in); hash-only nav needs `window.location.reload()`; refs regenerate after nav — prefer browser_evaluate/find; snapshots >20KB land in temp files — grep them; ~38-45 console errors are baseline noise; no UAT SQL access; PowerShell only; ADO MCP TLS errors — retry once; ADO mention HTML: `<a href="#" data-vss-mention="version:2.0,{id}">@Name</a>`, Deepinder Kaur=`598fdf7d-bd92-6ec4-9d51-c4ea0a19c7c3`.

**Sprint**: B5S2 (Jul 06-19), today 2026-07-14 Tuesday. Daily notes 2026-07-14.md EXISTS (morning routine ran).
</technical_details>

<important_files>
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml`
  - Source of truth for feature 3968343; Activity tab spec at lines 122-215 (tab 122, section 125, listbuilder 126-146, Skip 148, Undo 159, Write-off installments 170, Add write-off 181, Manage write-offs 191, commented-out "Go to payment" 202-211)
- `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-14.md`
  - EXISTS — read before appending today's feature-testing results
- `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-13.md`
  - Yesterday's context: 3968422 comment, dead-code finding, pending todos (state updates 3968422/3968323)
- Session SQL todos table: spec-verify-activity(done), find-rg-record(in_progress), classic-activity-test, newui-activity-test, report-activity(pending)
</important_files>

<next_steps>
Active: classic UI testing of feature 3968343 on RG record 5a534499-3be9-41ac-91b7-871ecff83b6a.

1. **Immediate**: re-run action-button scan (same JS as row 1) after row 2 click just dispatched — verify: Skip installment HIDDEN (HIDESKIP=Yes), Add a write-off VISIBLE (STATUSCODE=0, DATE 7/3/2026 <= today), Undo skip hidden, Manage write-offs hidden
2. For Undo skip positive test: no STATUSCODE=3 row exists — actually execute "Skip installment" on row 1 (creates skipped row, then Undo skip should appear on it within 5 days), then use Undo skip to restore state. Confirm with user before mutating if unsure
3. For Manage write-offs positive test: need WRITEOFFTYPECODE=0 row — execute "Add a write-off" on past-due row then verify Manage write-offs appears, then remove write-off via Manage write-offs form to restore. Confirm with user before mutating
4. Negative test: navigate to payment db7a0788-b90f-4f75-aa6b-9b65fb79005b → Activity tab must be ABSENT
5. Mark classic-activity-test done; switch to new UI (same record IDs), capture evaluateDataFormSectionActions network evidence, repeat all checks incl. negative
6. Final report: per-story (3968344-3968350) per-checklist-item PASS/FAIL table with explicit FAILs as user demanded
7. Housekeeping: append results to daily-notes 2026-07-14.md; ADO state updates 3968422/3968323→Resolved still pending from prior days; $25 test payment keep/delete decision
</next_steps>