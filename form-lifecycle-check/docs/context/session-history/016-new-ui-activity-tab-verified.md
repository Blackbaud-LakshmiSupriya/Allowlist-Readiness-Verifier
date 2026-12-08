<overview>
Akshat is verifying ADO stories for BBCRM UI Model conversions using Playwright MCP browser automation against classic UI (crm5740ux UAT webshell) and new UI (app.blackbaud.com SKY shell). Current task: test ALL 7 child stories of feature **3968343 "Tab - Activity"** (RevenueTransactionPage, stories 3968344-3968350) against their checklists in BOTH UIs with explicit per-item PASS/FAIL reporting ("If it's failing on any of the checklisted things show a proper fail on it"). Classic UI testing is COMPLETE; new UI testing on the RG record is COMPLETE and all matched classic exactly; the final negative test (Activity tab absent on payment record in new UI) was just loading when compaction hit.
</overview>

<history>
1. (Prior segments) Stories 3968323, 3968317, 3968422 fully verified; PM comment posted on 3968422 tagging Deepinder. Feature 3968343 children identified, checklists extracted, specs verified against RevenueTransaction.Page.xml lines 122-215. Classic UI passive tests all PASS. Skip-save mystery resolved: on the $0 UAT recurring gift, skip saves return 200 + record ID but produce no visible change because balances are already $0 and RG never flips to Held (dialog text confirms: "Skipping installment(s) will set the balance(s) to 0 and change the recurring gift status to Held") — backend behavior identical for both UIs, not a conversion failure.

2. This segment — write-off 400 diagnosis (classic UI):
   - Read fault body of request 1383: `invalidFieldName: WRITEOFFAMOUNT, message: "The write-off amount must be greater than zero."` ($0.00 default rejected)
   - Dismissed error alert (OK button via getByRole), changed amount to $0.01, real-clicked Save → request 1392 → second 400: "The specified write-off amount is greater than the installment balance." (balance is $0)
   - Conclusion: write-off is mathematically impossible on a $0 RG — $0 fails "must be > 0", any positive amount fails "exceeds balance". Server-side validation; the UI dialog, field binding, validation display all work perfectly. 3968349 save-path and 3968350 positive test = BLOCKED by UAT data, not FAIL
   - Dismissed second alert, cancelled write-off dialog cleanly. Classic UI testing concluded.

3. New UI testing (RG record 5a534499-3be9-41ac-91b7-871ecff83b6a via app.blackbaud.com):
   - Navigated + 8s wait → page loaded "12/3/2025 Recurring gift: $0.00 - Blackbaud CRM"
   - **3968344 Tab**: "Activity" tab present AND selected (first in tablist) ✅
   - **3968345 Grid**: heading "Activity (11)" — full tabpanel snapshot saved; all 11 rows match classic exactly (installments 1-10 "Expected" + "Added" 12/3/2025 row); columns CONTEXT/Activity/Date/Amount/Balance/Details ✅
   - **3968348**: section toolbar shows "Write-off installments" [disabled] — matches classic (PASTDUEBYDATE=0 rows... actually visible-but-disabled matches) ✅
   - **Row actions via per-row "Context menu" buttons** (new UI pattern vs classic toolbar):
     - Installment 8 (past-due 7/3/2026): menu = ONLY "Add a write-off" → Skip/Undo/Manage all hidden — exact match with classic live toolbar ✅ (3968349 visibility PASS)
     - Installment 9 (future 8/3/2026): menu = ONLY "Skip installment" ✅ (3968346 visibility PASS)
     - "Added" row (STATUS=99): menu = "There are no available actions for this item." [disabled] ✅ (all actions hidden, matches classic)
   - **3968346 form-open**: clicked "Skip installment" on installment 9 → SKY UX modal opened: heading "Skip installment", help button, "Installment 9 (8/3/2026) is currently: Expected", "Current balance on this installment: $0.00", same Held explanation text, "Total number of installments to skip"=1, reason code combobox, "(Recurring gifts can skip a maximum of 12 consecutive installments)", preview grid showing "Installment 9 - Skipped" (SAME preview behavior as classic — confirms that inner grid is an action preview in both UIs), Save/Cancel buttons ✅
   - Cancelled modal cleanly
   - Navigated to payment record db7a0788-b90f-4f75-aa6b-9b65fb79005b in new UI for the 3968344 negative test (tab should be ABSENT since ISRECURRINGGIFT=false) — page was still loading ("Blackbaud" title) when compaction hit
</history>

<work_done>
Classic UI final results (all evidence captured):
- 3968344 Tab: PASS (visible+default on RG; absent on payment)
- 3968345 Section grid: PASS (renders, 11 correct rows, QueryViewID c84219c7)
- 3968346 Skip: PASS — visibility/enablement per row state; form opens bound correctly; save POSTs 200 + record ID (86FD9EC5 proven); $0 RG = no visible change (backend, documented)
- 3968347 Undo skip: visibility spec-consistent (hidden on all STATUSCODE=0 rows); positive path BLOCKED ($0 RG cannot produce a visibly-Skipped row)
- 3968348 Write-off installments: PASS (toolbar placement, visible, disabled per PASTDUEBYDATE)
- 3968349 Add a write-off: PASS — visibility (only past-due rows), form binding (installment 8, dates, amounts), validation UX works; save BLOCKED by data ($0: "must be greater than zero" / $0.01: "greater than the installment balance" — faults 1383, 1392)
- 3968350 Manage write-offs: hidden everywhere (spec-consistent, no write-off rows); positive path BLOCKED (cannot create write-off on $0 RG)

New UI results on RG record (all PASS, exact match with classic):
- 3968344: Activity tab present + selected ✅
- 3968345: "Activity (11)" grid, 11 matching rows ✅
- 3968346: Skip visible only on installment 9/10-type rows; form opens as SKY UX modal with identical content ✅
- 3968347: Undo skip hidden on all rows (consistent) ✅
- 3968348: "Write-off installments" disabled in section toolbar ✅
- 3968349: Add a write-off visible only on past-due installment 8 ✅
- 3968350: Manage write-offs hidden everywhere ✅
- Added row: no actions ✅

Remaining:
- [ ] New UI negative test: Activity tab ABSENT on payment record db7a0788 (page was loading — needs wait + tablist check)
- [ ] Final per-story per-checklist-item PASS/FAIL report to user
- [ ] Housekeeping: daily notes 2026-07-15.md (may not exist), ADO states 3968422/3968323→Resolved pending user decision, $25 test payment fate, skip records cleanup consideration (86FD9EC5 + possibly 2 more server-side)

Browser state: new UI, payment record page loading at `https://app.blackbaud.com/infinity/ecrm/pages/387f861b-6c03-486c-9ff5-9cc5bb7a5275/records/db7a0788-b90f-4f75-aa6b-9b65fb79005b?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`
</work_done>

<technical_details>
**Write-off on $0 RG mathematically impossible (RESOLVED)**: $0.00 → 400 "The write-off amount must be greater than zero." (invalidFieldName WRITEOFFAMOUNT, fault 1383); $0.01 → 400 "The specified write-off amount is greater than the installment balance." (fault 1392). Server-side validation → 3968349 save + 3968350 positive test = BLOCKED (not FAIL). Validation alert dialog shows message + OK button (getByRole 'OK' click works).

**New UI row-action pattern**: actions live in per-row "Context menu" dropdown buttons (first gridcell of each row), NOT a section toolbar like classic. Hidden actions are simply absent from the menu; a row with no actions shows disabled menuitem "There are no available actions for this item." Section-level actions (Write-off installments) DO appear in the section toolbar above the grid, disabled state preserved. Menu opens on click; Escape closes; refs like f103e715/721/727 (menu appears at end of snapshot tree as sibling of main content).

**Skip dialog preview grid ambiguity RESOLVED**: new UI skip modal shows the SAME "Installment 9 - Skipped" preview row while header says "currently: Expected" — identical to classic. It's a pre-computed action preview, present in both UIs; main grid is authoritative.

**New UI navigation**: `https://app.blackbaud.com/infinity/ecrm/pages/{pageId}/records/{recordId}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`. Direct goto works; needs ~8s wait for full render (title changes from "Blackbaud" to record title). New UI baseline: ~11 console errors, 9 warnings. Ref prefix f103e (main), f104e/f107e (nav iframes).

**New UI targeted snapshot**: `browser_snapshot` with `target` ref + `filename` param — file saves to `C:\Users\Akshat.Dalmia\.copilot\` (NOT .playwright-mcp subfolder when filename given explicitly). Small targeted snapshots (menu ref) return inline YAML.

**Classic UI recipes (stable, proven)**: grid row cells + toolbar buttons = synthetic 3-event dispatch on `.x-grid3-cell-inner` / `table.x-btn button`; dialog combos + Save/Cancel/OK = REAL Playwright clicks via browser_find refs (plain text search; regex /^Save$/ fails). Combo recipe: real click textbox ref → ArrowDown ×2 → Enter. TWO toolbar instances in DOM (stale + live) — scan ALL matches, filter by `.x-hide-display` ancestor.

**Save mechanics**: UIModel saves POST `UIModelingService.ashx?action=confirmFormSession&formSessionId=...`. Success = `{"formUpdateResult":...,"id":"<GUID>"}`; validation failure = 400 with `{invalidFieldName, message, modelInstanceId}`. Filter network on `ashx` broadly or `confirmFormSession`.

**Feature 3968343 spec conditions (RevenueTransaction.Page.xml lines 122-215)**:
- 3968344 Tab: Visible=`ISRECURRINGGIFT`
- 3968345 grid: ListBuilder QueryViewID c84219c7-05bf-4379-a132-501744c11489
- 3968346 Skip `3EE25901`: Visible=`RGISOPEN AndAlso Not HIDESKIP AndAlso SPONSORSHIPID Is Nothing`, Enabled=`Not ISPENDING`, AddForm 7489a82b
- 3968347 Undo skip `3A26B723`: Visible=`STATUSCODE=3 AndAlso DATE>=DateAdd(Day,-5,Now.Date)`, RecordOperation 091bc2db
- 3968348 Write-off installments `DA65F5EF`: Visible=`RGISOPEN`, Enabled=`Not ISPENDING AndAlso PASTDUEBYDATE>0`, AddForm b29bfc1b
- 3968349 Add a write-off `8E8601D4`: Visible=`RGISOPEN AndAlso (STATUSCODE=1 OrElse (STATUSCODE=0 AndAlso DATE<=Now.Date))`, AddForm 3396b73a
- 3968350 Manage write-offs `149212A5`: Visible=`WRITEOFFTYPECODE=0`, EditForm 901112ff

**Records**: RG `5a534499-3be9-41ac-91b7-871ecff83b6a` ($0 monthly from 12/3/2025; inst 8 past-due 7/3/2026, inst 9 8/3/2026, inst 10 9/3/2026). Payment (negative test) `db7a0788-b90f-4f75-aa6b-9b65fb79005b`. Page ID `387f861b-6c03-486c-9ff5-9cc5bb7a5275`.

**Classic URL**: `...webshellpage.aspx?databaseName=5740ux#pageType=p&pageId={pageId}&recordId={ID}` (hash nav needs `window.location.reload()`).

**Env quirks**: date 2026-07-15 (Wed), sprint B5S2; SSO expired twice earlier (user signs in manually); classic baseline ~44-46 console errors; no UAT SQL access; ADO MCP TLS errors — retry once; ADO mention HTML `<a href="#" data-vss-mention="version:2.0,{id}">@Name</a>`, Deepinder Kaur=598fdf7d-bd92-6ec4-9d51-c4ea0a19c7c3.
</technical_details>

<important_files>
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml`
  - Source of truth for feature 3968343; Activity tab spec lines 122-215
- `C:\Users\Akshat.Dalmia\.copilot\newui-activity-tabpanel.yml`
  - Full new UI Activity tab snapshot: 11 rows, toolbar, grid structure (KEY new UI evidence, 177 lines)
- `C:\Users\Akshat.Dalmia\.copilot\wo-fault-1383.json` / `wo-fault-1392.json`
  - Write-off validation faults proving $0 RG blocks write-offs ("must be greater than zero" / "greater than the installment balance")
- `C:\Users\Akshat.Dalmia\.copilot\grid-1315.json`
  - Classic grid server state proving skip saves caused no row changes
- `C:\Users\Akshat.Dalmia\.copilot\confirm1178.json`
  - Proof skip save succeeded: `{"formUpdateResult":...,"id":"86FD9EC5-..."}`
- `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-15.md`
  - May not exist yet — check before appending results (2026-07-14.md exists)
- Session SQL todos: spec-verify-activity(done), find-rg-record(in_progress), classic-activity-test(in_progress), newui-activity-test(pending), report-activity(pending)
</important_files>

<next_steps>
IMMEDIATE:
1. Wait ~8s for payment record page load in new UI (db7a0788), then check tablist — verify "Activity" tab ABSENT (3968344 negative test). Use browser_find "Activity" or snapshot of tablist region. (Classic showed tabs like Details/Benefits etc. without Activity on payment.)
2. Update session SQL todos: classic-activity-test→done, newui-activity-test→done, report-activity→in_progress
3. Deliver final report to user: per-story (3968344-3968350) table with per-checklist-item PASS/FAIL for BOTH UIs. All items PASS or spec-consistent; no FAILs found; clearly mark BLOCKED items (3968347 undo-skip positive, 3968349 save-path, 3968350 manage positive — all blocked by $0 UAT record limitations, with classic UI as reference showing identical backend behavior). Include evidence citations (network request IDs, fault messages, snapshots).
4. Housekeeping (ask user or handle): create/append daily notes 2026-07-15.md with feature 3968343 results; pending ADO state changes 3968422/3968323→Resolved; $25 test payment fate; note skip records left server-side (86FD9EC5 + possibly 2 more) on the $0 RG.
</next_steps>