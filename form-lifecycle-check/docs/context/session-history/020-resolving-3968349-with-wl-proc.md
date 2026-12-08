<overview>
Akshat is verifying ADO stories for BBCRM UI Model conversions (feature 3968343 "Tab - Activity" on RevenueTransactionPage) using Playwright MCP browser automation against classic UI (crm5740ux UAT) and new UI (app.blackbaud.com SKY shell). All network verification of DataFormInstanceIds is COMPLETE (4/4 both UIs). The CURRENT ACTIVE TASK: user verified story 3968349 ("Add a write-off") himself and asked to (1) resolve it, (2) add a test case "similar to other testing stories I've closed", and (3) "make it WL as well" following the documented allowlist-stories skill procedure. I was mid-investigation of the pattern used on previously closed stories when compaction hit.
</overview>

<history>
1. (Prior compacted segments) Researched browser automation (verdict: Playwright MCP), verified stories 3968323, 3968317, 3968422 (spec contradiction on 3968422 → PM comment tagging Deepinder Kaur posted; 3968422 was later Resolved by Akshat). Tested all 7 child stories of feature 3968343 in both UIs against Akshat's Excel checklist; delivered per-story breakdown.

2. Network verification of DataFormInstanceIds on NEW $500 recurring gift (`58B53EA7-3DE4-4AB8-9C60-8A9D9AF8A4A3`, Mark D. Adamson):
   - Classic UI 4/4 verified: detail view `c2d871db-9c42-4a42-8a33-19e09ff154c3`, skip `7489a82b-f41e-4089-b979-2b576f2c50cc`, add-WO `3396b73a-1111-4bb7-9ae4-08506fa3be76`, WO-installments `b29bfc1b-6d89-4dd0-a8b5-e850bbf41d3d`.
   - New UI initially appeared to be MISSING the "Write-off installments" button — resolved as false alarm: the button WAS present (first unnamed toolbar button before Filter, ref f28e991); accessibility snapshot dropped its label (`sky-btn sky-btn-default` with no aria-label). Clicked it → correct form ID `b29bfc1b…` fired via BFF proxy ✅. Cancelled dialog.
   - New UI row click → detail view form `c2d871db…` fired with `recordId=I:A2B4DE6C…` ✅.
   - Final result: 4/4 verified in BOTH UIs, identical form IDs and context values. Delivered comparison table to user. No data mutated (all dialogs cancelled).

3. User asked for exact URL + clicks to reproduce the `3396b73a…` (Add a write-off) API call — provided step-by-step repro for both UIs (row context menu → "Add a write-off" in new UI; row select → grid action bar in classic; filter Network tab by `createDataFormSession`, call fires on dialog OPEN not save).

4. User found/verified it himself and issued the ACTIVE REQUEST: "3968349 resolve it and add the test case similar to other testing stories i've closed. make it wl as well check the procedure there must be a skill or something somewhere documented."
   - Loaded the `allowlist-stories` skill (full procedure captured in technical details).
   - Fetched 3968349: Active, assigned Akshat, StoryPoints 0.5, iteration B5S2, has child Task 4048547 "Testing" (Active, "Test the story in both Classic and New UI. Estimate: 3 hours", RemainingWork 3, OriginalEstimate 3).
   - Fetched siblings 3968344–3968350: ALL still Active (none resolved yet — so the "closed testing stories" pattern must come from elsewhere).
   - Fetched 3968317/3968323: both reset to New by Lakshmi Supriya Yarramareddy on 7/16, tags now "PM Review Required; RevenueTransactionPage; WL Pending" — NOT the model to copy.
   - WIQL for my Resolved/Closed stories (last 30 days): 3968422, 4006331, 4009914, 3626494, 3626455, 3981735, 3983309, 4002927, 4026723, 3989969.
   - Fetched 3968422 (Resolved 7/15 by me, "Code complete and unit tests pass"): has child 4044541 (name unknown — likely the Testing task pattern), tags just "RevenueTransactionPage". 4006331 + 4009914 are Closed but unrelated types (Help Feature, Form Conversion). Compaction hit before inspecting 4044541.
</history>

<work_done>
- ✅ Network verification COMPLETE: all 4 Activity-tab form IDs match spec in both classic and new UI (comparison table delivered). "Write-off installments" absence was a false alarm (unlabeled button).
- ✅ Repro instructions for `3396b73a…` call delivered; user independently verified story 3968349 works.
- ✅ All 19 SQL todos done.
- 🔵 IN PROGRESS — for story 3968349: (a) resolve it, (b) add test case matching pattern of previously closed testing stories, (c) allowlist the action per allowlist-stories skill. Investigation stage: need to inspect work item 4044541 (child of resolved 3968422) to see the finished testing-task/test-case pattern (title, description content, state=Closed?, RemainingWork zeroed?), and check 3968422's comment for the verification-evidence format.
- No files modified this segment. No mutations to UAT data.
</work_done>

<technical_details>
**ACTIVE TASK SPECIFICS (story 3968349 "Add a write-off"):**
- State Active → needs Resolved. Assigned to Akshat. Iteration `Products\2026\Block 5\2 MonSun\B5S2 (Jul 06 - Jul 19)`, Area `Products\RDO\BBCRM\BBCRM UI\Fire Bolt`, Tags `RevenueTransactionPage`, Parent 3968343.
- Allowlist block from its description: `name: 'Add a write-off', id: '8e8601d4-c6df-44cc-b46b-53376865ffe3', type: ComponentType.Action` — Section: Activity (`37062B93-D5A3-478C-A29A-87374CF95053`), Tab: Activity (`44111E42-8C9C-4D5A-B486-E8A23F5C06A5`), Page: RevenueTransactionPage.
- Existing child Task 4048547 "Testing" (Active, created by Akshat 7/15) — user may want this closed/updated rather than a new test case; the pattern on 3968422's child 4044541 will clarify.
- 3968422 precedent: Resolved with reason "Code complete and unit tests pass", has child 4044541, NO "WL Pending" tag (whereas Lakshmi's reset stories 3968317/3968323 got "PM Review Required; WL Pending" tags — possibly team lead applies these; do NOT copy those tags blindly).

**Allowlist-stories skill procedure (loaded from `C:\Users\Akshat.Dalmia\.copilot\skills\allowlist-stories\SKILL.md`):**
- Read `.github/instructions/access-resolver.instructions.md` in skyux-spa-infinity FIRST.
- Files at `src/app/shared/access-resolver/` (feature-definitions.ts, component-type.ts, constituent/ tab files — but this is RevenueTransactionPage, so check for a revenue-transaction page folder/file).
- Check ALL access-resolver files for duplicate GUID `8e8601d4…`; if found elsewhere add `context: { sectionId: '<section-GUID>' }`.
- If section GUID `37062B93…` exists in target file, MERGE actions into it (no duplicate sections).
- Branch from clean master: `users/<username>/WL-<kebab-name>`; commit `WL <description> in <tab name>`; PR title `WL: <description>`; target master; repo skyux-spa-infinity (`d50dc6ab-727e-4fa7-8691-0ad1f350e9ce`), project Products (`f565481a-7bc9-4083-95d5-4f953da6d499`); link work item via `ado-wit_link_work_item_to_pull_request`; generate Slack approval message.
- ⚠️ CONSTRAINT CONFLICT: environment rules say local repo `C:\Projects\SkyUX\skyux-spa-infinity` is READ-ONLY for me (no file changes, no git state changes). Options: create a project session (project_id `48842edc-73d1-4021-8e2e-224076533de3`) and delegate the WL code change, or ask user. Sibling stories 3968346/47/48/50 + 3968344/45 are all same section/tab and also verified — possibly ask user if WL PR should cover the whole Activity section group at once (skill says one branch per logical group).

**ADO IDs:** Akshat identity `050de5de-e3c5-6826-b2ef-18e424034959` (Akshat.Dalmia@blackbaud.me). Deepinder Kaur `598fdf7d-bd92-6ec4-9d51-c4ea0a19c7c3`. Mention HTML: `<a href="#" data-vss-mention="version:2.0,{id}">@Name</a>`.

**Spec IDs (RevenueTransaction.Page.xml lines 122–215):** Tab Activity `44111E42…`; Section `37062B93…`; ListBuilder QueryViewID `c84219c7…`; DetailViewForm `c2d871db…`; Skip action `3EE25901…`→form `7489a82b…`; Undo skip `3A26B723…`→record op `091bc2db-60e5-420b-8ca0-d45f6ffc701b` (NOT network-verified, needs skipped row); WO-installments `DA65F5EF…`→form `b29bfc1b…`; Add WO `8E8601D4-C6DF-44CC-B46B-53376865FFE3`→form `3396b73a…` (context DETAILID|INSTALLMENTNUMBER); Manage WO `149212A5…`→form `901112ff…` (needs written-off row). Page summary form `74f1a311…` fires on load.

**Browser/network recipes:** `browser_network_requests` filter `createDataFormSession`, static:false. Classic endpoint `crm5740ux…/uimodel/UIModelingService.ashx?action=createDataFormSession&dataFormInstanceId=…`; new UI proxied via `https://inf-pusa01.app.blackbaud.net/uxbff/proxy/ecrm/uimodel/UIModelingService.ashx?…&svcid=ecrmsky&envid=t-NAN3JMC3rkCLUbzZyHNnPQ`. New UI frame prefix f28; refs go stale after dialog cancel (re-find); unlabeled sky-btn buttons need `browser_evaluate` textContent check. Classic iframe prefix f21.

**Records:** $500 RG `58B53EA7-3DE4-4AB8-9C60-8A9D9AF8A4A3`, installment DETAILID `A2B4DE6C-28D9-42E1-8660-22388651CAA8`. Old $0 RG `5a534499…`. Page `387f861b-6c03-486c-9ff5-9cc5bb7a5275`. URLs: classic `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux#pageType=p&pageId={pageId}&recordId={id}`; new `https://app.blackbaud.com/infinity/ecrm/pages/{pageId}/records/{recordId}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`.

**Env:** date 2026-07-17 (Thu), sprint B5S2 (ends Jul 19). ADO MCP intermittent timeouts/TLS errors — retry once. WIQL results wrapped in untrusted-content markers (normal).
</technical_details>

<important_files>
- `C:\Users\Akshat.Dalmia\.copilot\skills\allowlist-stories\SKILL.md`
  - The documented WL procedure the user referred to; full workflow summarized in technical details.
- `C:\Projects\SkyUX\skyux-spa-infinity\.github\instructions\access-resolver.instructions.md`
  - MUST read before making WL changes (not yet read).
- `C:\Projects\SkyUX\skyux-spa-infinity\src\app\shared\access-resolver\`
  - Target for the WL entry (`8e8601d4…` Add a write-off under section `37062B93…`); need to locate revenue-transaction file + duplicate-GUID scan. READ-ONLY locally — delegate changes to a project session.
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml`
  - Spec source of truth (lines 122–215 Activity tab).
- `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-17.md`
  - Check/create for today's log (not yet touched).
</important_files>

<next_steps>
IMMEDIATE (in order):
1. Fetch work item 4044541 (child of resolved 3968422) — inspect the finished "Testing" task pattern: final state, description, remaining-work handling. Also check 3968422's single comment (`ado-wit_list_work_item_comments`) for the test-evidence comment format used when resolving.
2. Apply pattern to 3968349: add verification-evidence comment (Add a write-off — both UIs verified, form ID `3396b73a…`, context `I:A2B4DE6C…|1`, record `58B53EA7…`), update/close child Testing task 4048547 (zero RemainingWork), then set 3968349 → Resolved.
3. WL work per skill: read access-resolver.instructions.md, check for existing Activity section (`37062B93…`) and duplicate `8e8601d4…` GUID in access-resolver files (read-only inspection is OK locally). Since local repo is read-only for me, create a project session in skyux-spa-infinity (project_id `48842edc-73d1-4021-8e2e-224076533de3`) to make the change, branch `users/akshat-dalmia/WL-…`, PR to master, link work item 3968349, generate Slack approval message.
4. Consider asking user: should WL PR include ONLY 'Add a write-off' or the entire verified Activity section group (siblings 3968344–3968350) per skill's one-branch-per-group rule?
5. Housekeeping: append findings to daily notes 2026-07-17; add Agent Activity Log entry.
</next_steps>