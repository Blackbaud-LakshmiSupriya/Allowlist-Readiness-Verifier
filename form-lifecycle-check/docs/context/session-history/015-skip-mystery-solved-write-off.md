<overview>
Akshat is verifying ADO stories for BBCRM UI Model conversions using Playwright MCP browser automation against classic UI (crm5740ux UAT webshell) and new UI (app.blackbaud.com SKY shell). Current task: test ALL 7 child stories of feature **3968343 "Tab - Activity"** (RevenueTransactionPage, stories 3968344-3968350) against their checklists in BOTH UIs with explicit per-item PASS/FAIL ("If it's failing on any of the checklisted things show a proper fail on it"). Classic UI passive tests are complete/passing; this segment resolved the "skip save mystery" and attempted the write-off positive path, which just failed with a 400 fault that needs diagnosis.
</overview>

<history>
1. (Prior segments) Stories 3968323, 3968317, 3968422 fully verified; PM comment posted on 3968422 tagging Deepinder. Feature 3968343 children identified, checklists extracted, specs verified against RevenueTransaction.Page.xml lines 122-215. Classic UI passive tests all PASS. User approved reversible mutations on the $0 UAT recurring gift. Three skip-save attempts all returned 200 (attempt 3 created record 86FD9EC5-6D20-4415-9BCD-5687C3461AD1) yet grid showed no change.

2. This segment — resolving the skip mystery:
   - Parsed grid response 1315 (post-reload): all 11 rows unchanged — installments 1-10 STATUSCODE=0 "Expected", A-row STATUS=99; installment 8 HIDESKIP=1, installments 9/10 HIDESKIP=0
   - Scanned page for RG status: still "Active" (not "Held")
   - Re-opened Skip dialog on installment 9 → found explanation text: **"Skipping installment(s) will set the balance(s) to 0 and change the recurring gift status to Held"** — on a $0 RG, balances are already $0, so skip is effectively a visual no-op; dialog header confirmed "Installment 9 is currently: Expected"
   - NOTE: dialog's internal activity preview grid showed "Installment 9 - **Skipped**" while header said "currently: Expected" — ambiguous (preview of pending action vs. live data from a different query); main grid + RG status say not skipped
   - Concluded: backend business logic, identical for both UIs, NOT a UI conversion failure. Cancelled dialog via real click (getByRole Cancel worked)

3. Write-off positive test on installment 8 (past-due 7/3/2026):
   - Synthetic row click worked (x-grid3-row-selected confirmed true)
   - First button scan showed "Add a write-off" hidden — discovered TWO toolbar instances in DOM (stale + live); after re-click + 1.5s wait, live toolbar showed: Skip hidden, Undo skip hidden, **Add a write-off visible+enabled**, Manage write-offs hidden, Write-off installments visible-but-disabled — exactly matching spec for installment 8
   - Clicked visible Add a write-off → dialog opened correctly bound to installment 8 (date 7/3/2026, number 8, amounts $0.00, write-off date pre-filled 7/15/2026)
   - Filled Reason code combo via proven recipe (real click ref → ArrowDown ×2 → Enter) → selected "10034191 - 10034191Desc"
   - Real-clicked Save → network shows request 1383 confirmFormSession → **400 fault** (formSessionId 57efd43a). Console errors went 44→45. Was about to read the fault body when compaction hit.
</history>

<work_done>
Classic UI evidence (for final report):
- 3968344 Tab: PASS (visible+default on RG; absent on payment)
- 3968345 Section grid: PASS (renders, correct data, QueryViewID c84219c7)
- 3968346 Skip installment: PASS visibility/enablement per row states; form opens; save POSTs 200 + record ID — but on $0 RG produces no visible state change (balance already 0; RG never flips to Held). Documented as UAT-data/backend behavior, not UI failure
- 3968347 Undo skip: hidden on all STATUSCODE=0 rows (spec-consistent); positive test BLOCKED — no Skipped row obtainable on this $0 RG
- 3968348 Write-off installments: PASS (toolbar placement, visible, disabled per PASTDUEBYDATE)
- 3968349 Add a write-off: PASS visibility (visible only on past-due rows); form opens bound to correct installment; save FAILED 400 — cause not yet read
- 3968350 Manage write-offs: hidden everywhere (no write-off rows); positive test blocked pending a successful write-off

This segment:
- [x] Skip mystery resolved: grid 1315 parsed (no changes), RG still Active, dialog text explains Held/balance semantics — $0 RG makes skip a no-op visually
- [x] Skip dialog cancelled cleanly (real Cancel click)
- [x] Add a write-off dialog opened on installment 8, reason code filled, Save clicked
- [ ] Write-off save returned 400 fault (request 1383) — need fault body to know why (likely $0 write-off amount invalid); dialog probably still open with error
- [ ] Undo skip + Manage write-offs positive paths blocked on $0 record
- [ ] New UI: all 7 stories untested
- [ ] Final per-story per-checklist-item PASS/FAIL report
- [ ] Housekeeping: daily notes 2026-07-15.md, ADO states 3968422/3968323→Resolved pending, $25 test payment fate

Browser state: classic RG Activity tab, installment 8 selected, Add a write-off dialog LIKELY STILL OPEN (possibly with validation error visible). Up to 3 skip records may exist server-side (only 86FD9EC5 known).
</work_done>

<technical_details>
**Skip on $0 RG = visual no-op (RESOLVED)**: Skip dialog states "Skipping installment(s) will set the balance(s) to 0 and change the recurring gift status to Held". On $0 RG: balances already 0; despite 3× confirmFormSession 200 (one record ID 86FD9EC5 proven), main grid rows stay STATUSCODE=0 and RG status stays "Active" (never Held). Ambiguity: skip dialog's internal activity grid showed "Installment 9 - Skipped" while its header said "currently: Expected" — either a pre-computed preview or a different data source; main grid is authoritative. Same backend for both UIs → not a conversion issue.

**TWO toolbar instances in DOM**: section toolbar buttons exist twice (stale + live). A single-hit scan may find the stale one and report wrong hidden state. Fix: scan ALL matches, filter by NOT having `.x-hide-display` ancestor AND not disabled; or re-click row, wait 1.5s, then scan all and use the visible instance. Live toolbar for installment 8 (past-due, $0): Skip hidden, Undo hidden, Add a write-off visible+enabled, Manage hidden, Write-off installments visible-but-disabled.

**Write-off save 400**: request 1383 confirmFormSession (formSessionId 57efd43a-e831-4150-820d-0051ebfca54b) → 400 fault, unread. Likely $0 write-off amount validation. Write-off reason codes are a DIFFERENT code table than skip reasons — combo selected "10034191 - 10034191Desc" (skip table had "test - testd").

**Real vs synthetic clicks (stable recipe)**: grid row cells + toolbar buttons = synthetic 3-event dispatch (mousedown/mouseup/click) on `.x-grid3-cell-inner` / `table.x-btn button`. Dialog combos + Save/Cancel buttons = REAL Playwright clicks. Find dialog buttons via `browser_find` plain text ("Save", "Cancel" — regex /^Save$/ fails); real click via ref uses getByRole successfully. Combo recipe (proven 3×): real click combo textbox ref → ArrowDown (open) → ArrowDown (select first) → Enter (commit; does NOT submit dialog).

**Save mechanics**: UIModel dialog saves POST `UIModelingService.ashx?action=confirmFormSession&formSessionId=...`. Success = `{"formUpdateResult":...,"id":"<GUID>"}`; validation failure = 400 with fault object. Flow: createDataFormSession (skip form dataFormInstanceId=7489a82b, context `REVENUEID|yyyy-MM-dd|installmentGUID`) → updateField → confirmFormSession → closeFormSession → RefreshPage → WebShellListBuilderService grid re-fetch. Always filter network broadly on `ashx` — WebShellService-only filters miss UIModelingService.

**Snapshot/response file locations**: Playwright MCP saves snapshots to `C:\Users\Akshat.Dalmia\.copilot\.playwright-mcp\` (NOT session cwd `.playwright-mcp` relative path shown in output). Network response bodies with filename param land in `C:\Users\Akshat.Dalmia\.copilot\`. Older request bodies become unretrievable after traffic. Refs regenerate after interactions — current prefix f96e.

**Grid row values layout** (`.rows[].values[]`): [0]=GUID, [1]=I:/A: prefixed ID, [2]=STATUSCODE (0=Expected, 3=Skipped, 99=Added), [3]=seq, [4]=HIDESKIP (0/1 in raw JSON), [5]=collectionGUID, [6]=installment#, [8]=label, [9]=date, [10-11]=amounts.

**Feature 3968343 spec conditions (RevenueTransaction.Page.xml lines 122-215)**:
- 3968344 Tab: Visible=`ISRECURRINGGIFT`
- 3968345 grid: ListBuilder QueryViewID c84219c7-05bf-4379-a132-501744c11489
- 3968346 Skip `3EE25901`: Visible=`RGISOPEN AndAlso Not HIDESKIP AndAlso SPONSORSHIPID Is Nothing`, Enabled=`Not ISPENDING`, AddForm 7489a82b
- 3968347 Undo skip `3A26B723`: Visible=`STATUSCODE=3 AndAlso DATE>=DateAdd(Day,-5,Now.Date)`, RecordOperation 091bc2db
- 3968348 Write-off installments `DA65F5EF`: Visible=`RGISOPEN`, Enabled=`Not ISPENDING AndAlso PASTDUEBYDATE>0`, AddForm b29bfc1b
- 3968349 Add a write-off `8E8601D4`: Visible=`RGISOPEN AndAlso (STATUSCODE=1 OrElse (STATUSCODE=0 AndAlso DATE<=Now.Date))`, AddForm 3396b73a, context `DETAILID|INSTALLMENTNUMBER`
- 3968350 Manage write-offs `149212A5`: Visible=`WRITEOFFTYPECODE=0`, EditForm 901112ff

**Records**: RG `5a534499-3be9-41ac-91b7-871ecff83b6a` ($0 monthly from 12/3/2025; inst 8 GUID e601bb9e-dc1c-4b9b-aa1c-c97210ec011a date 7/3/2026 past-due; inst 9 56a2ccb6 date 8/3/2026; inst 10 ff5646ee 9/3/2026). Negative-test payment `db7a0788-b90f-4f75-aa6b-9b65fb79005b`.

**URLs**: classic `...webshellpage.aspx?databaseName=5740ux#pageType=p&pageId=387f861b-6c03-486c-9ff5-9cc5bb7a5275&recordId={ID}` (hash nav needs `window.location.reload()`); new UI `https://app.blackbaud.com/infinity/ecrm/pages/387f861b-6c03-486c-9ff5-9cc5bb7a5275/records/{ID}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`. Activity tab tabId=44111e42, sectionId=37062b93.

**Working JS scan patterns**: recurse iframes with try/catch; buttons `table.x-btn button` (disabled=closest `x-item-disabled`, hidden=closest `.x-hide-display`); row click 3-event dispatch; window visibility via getComputedStyle.

**Env quirks**: date 2026-07-15 (Wed), sprint B5S2; SSO expired twice (user signs in manually); ~44-45 console errors baseline; no UAT SQL access; ADO MCP TLS errors — retry once; ADO mention HTML `<a href="#" data-vss-mention="version:2.0,{id}">@Name</a>`, Deepinder Kaur=598fdf7d-bd92-6ec4-9d51-c4ea0a19c7c3.
</technical_details>

<important_files>
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml`
  - Source of truth for feature 3968343; Activity tab spec lines 122-215
- `C:\Users\Akshat.Dalmia\.copilot\grid-1315.json`
  - Latest parsed grid server state (post-reload, post-skip): proves all rows unchanged
- `C:\Users\Akshat.Dalmia\.copilot\confirm1178.json`
  - Proof skip save succeeded: `{"formUpdateResult":...,"id":"86FD9EC5-..."}`
- `C:\Users\Akshat.Dalmia\.copilot\.playwright-mcp\page-2026-07-15T12-06-09-785Z.yml`
  - Skip dialog snapshot: "will set balance(s) to 0 and change status to Held" text (line ~1017), preview grid "Installment 9 - Skipped" contradiction
- `C:\Users\Akshat.Dalmia\.copilot\.playwright-mcp\page-2026-07-15T12-10-32-157Z.yml`
  - Add a write-off dialog structure (installment 8 binding, field refs)
- `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-15.md`
  - May not exist yet — check before appending results (2026-07-14.md exists)
- Session SQL todos: spec-verify-activity(done), find-rg-record(in_progress), classic-activity-test(in_progress), newui-activity-test(pending), report-activity(pending)
</important_files>

<next_steps>
IMMEDIATE:
1. Read fault body of request 1383 (`playwright-browser_network_request` index 1383, part response-body, filename param) — determine why write-off save failed (likely $0 amount invalid)
2. Check current dialog state (snapshot or browser_find for error text) — dialog likely still open with validation alert; cancel it cleanly
3. If $0 write-off is invalid: document 3968349 save-path and 3968350 positive test as "untestable on $0 UAT record" (blocked, not FAIL — classic UI is reference behavior); optionally try write-off with a small non-zero amount ONLY if user approves (would change RG balance)
4. Conclude classic UI mutation testing: skip saves work (200 + record ID) but $0 RG shows no visible change; Undo skip and Manage write-offs positive paths blocked by UAT data
5. New UI testing (both records via app.blackbaud.com): tab presence/absence, grid render, row-action visibility per row states (select rows, check action bar); capture network evidence
6. Final report: per-story (3968344-3968350) per-checklist-item PASS/FAIL table with explicit FAILs and blocked items clearly marked
7. Housekeeping: create/append daily notes 2026-07-15.md; pending ADO updates 3968422/3968323→Resolved; $25 test payment decision; cleanup consideration for skip records (86FD9EC5 + possibly 2 more)
</next_steps>