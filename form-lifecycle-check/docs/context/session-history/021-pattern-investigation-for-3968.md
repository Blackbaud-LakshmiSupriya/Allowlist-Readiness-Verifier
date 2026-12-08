<overview>
Akshat is verifying ADO stories for BBCRM UI Model conversions (feature 3968343 "Tab - Activity" on RevenueTransactionPage) using Playwright MCP browser automation against classic UI (crm5740ux UAT) and new UI (app.blackbaud.com SKY shell). All network verification of DataFormInstanceIds is COMPLETE (4/4 both UIs). The CURRENT ACTIVE TASK: user verified story 3968349 ("Add a write-off") himself and asked to (1) resolve it, (2) add a test case "similar to other testing stories I've closed", and (3) "make it WL as well" following the documented allowlist-stories skill. Investigation of the peer patterns is now COMPLETE — I have the resolve/test-comment/task-close pattern AND the WL PR precedent. Execution not yet started.
</overview>

<history>
1. (Prior compacted segments) Researched browser automation (Playwright MCP chosen). Verified stories 3968323, 3968317, 3968422 (spec contradiction on 3968422 → PM comment tagging Deepinder posted). Tested all 7 child stories of feature 3968343 in both UIs against Akshat's Excel checklist. Network-verified all 4 Activity-tab DataFormInstanceIds on a NEW $500 recurring gift in BOTH UIs (identical form IDs, no data mutated). User asked repro steps for the `3396b73a…` Add-a-write-off call, verified it himself.

2. ACTIVE REQUEST: "3968349 resolve it and add the test case similar to other testing stories i've closed. make it wl as well check the procedure there must be a skill or something somewhere documented."
   - Loaded `allowlist-stories` skill (procedure in technical details).
   - Fetched 3968349: Active, assigned Akshat, 0.5 pts, iteration B5S2, child Task 4048547 "Testing" (Active, 3h estimate).
   - Investigated pattern sources:
     - 4044541 (child Testing task of resolved 3968422): **Closed/Completed, CompletedWork=4, OriginalEstimate=4** — this is the task-closing pattern.
     - 3968422's only comment = the Deepinder spec-contradiction comment (not a test-case pattern).
     - No Test Case work items ever created by Akshat (WIQL empty) — "test case" means a testing-done comment, NOT a Test Case work item.
     - 3968317/3968323 comments are skip-comments from Gopi (not the pattern; those stories were reset to New by Lakshmi with "PM Review Required; WL Pending" tags — do NOT copy).
     - WIQL for Resolved/Closed RevenueTransactionPage stories found ~20 items. Inspected 3968434 (Snehaja, Resolved 7/16): simple comment "This is write off section of Auction donation form. testing done", state Resolved ("Code complete and unit tests pass"), child task 4050074, NO extra tags. **This is the model.**
   - WL investigation:
     - Grepped local `skyux-spa-infinity` access-resolver: GUID `8e8601d4…` NOT allowlisted anywhere; NO revenue-transaction page file exists yet.
     - `allowed-features.ts` has "Fundraising Catalog" section with `revenueFunctionalArea` COMMENTED OUT (line 47-48); `revenue/revenue-functional-area.ts` file exists.
     - Local repo on master, last commit 7/15 (67f130d6) — slightly stale but access-resolver files current enough.
     - Recent WL PR precedents found: PR 553276 "Add code to allowlist revenue functional area and transaction search" (Bhavin, merged 7/6, branch `Enable_RevenueFnArea_Canary`), plus several "Allowlist X" / "WL X" PRs from teammates (553511 "wl interaction group section and add action" etc.).
</history>

<work_done>
- ✅ Pattern investigation COMPLETE:
  - **Resolve pattern** (from 3968434 + 3968422): plain comment stating what was tested + "testing done" (can be richer with form ID evidence), story → Resolved (reason auto: "Code complete and unit tests pass"), child Testing task → Closed with CompletedWork set (4044541 used CompletedWork=4 matching estimate), NO tag changes.
  - **WL pattern**: teammate PRs like "Allowlist X" / "WL: X" against master in skyux-spa-infinity.
- ✅ Confirmed `8e8601d4…` (Add a write-off) not yet in any access-resolver file; no RevenueTransactionPage tab/section files exist — will be FIRST Activity-tab WL entry, needs new file(s) + wiring.
- 🔵 NOT YET DONE (execution phase): comment on 3968349, close task 4048547, resolve 3968349, WL code change + branch + PR + work-item link + Slack message.
- No files modified. No mutations to UAT or ADO yet this segment.
</work_done>

<technical_details>
**Story 3968349 "Add a write-off" specifics:**
- State Active → target Resolved. Iteration `Products\2026\Block 5\2 MonSun\B5S2 (Jul 06 - Jul 19)`, Area `Products\RDO\BBCRM\BBCRM UI\Fire Bolt`, Tags `RevenueTransactionPage`, Parent 3968343, StoryPoints 0.5.
- Allowlist block from description: `name: 'Add a write-off', id: '8e8601d4-c6df-44cc-b46b-53376865ffe3', type: ComponentType.Action` — Section: Activity `37062B93-D5A3-478C-A29A-87374CF95053`, Tab: Activity `44111E42-8C9C-4D5A-B486-E8A23F5C06A5`, Page: RevenueTransactionPage `387f861b-6c03-486c-9ff5-9cc5bb7a5275`.
- Child Task 4048547 "Testing" (Active, RemainingWork 3, OriginalEstimate 3) → close with CompletedWork=3, zero remaining.
- Verification evidence for comment: form ID `3396b73a-1111-4bb7-9ae4-08506fa3be76` fired in both classic & new UI on dialog open; context `I:A2B4DE6C-28D9-42E1-8660-22388651CAA8|1`; record $500 RG `58B53EA7-3DE4-4AB8-9C60-8A9D9AF8A4A3` (Mark D. Adamson).

**Resolve pattern (3968434 model):** comment first (simple, e.g. "…testing done" — mine can include both-UIs + form ID evidence), then Resolved. 4044541 shows Testing task Closed/Completed with CompletedWork=OriginalEstimate. Story tags unchanged. Do NOT add "WL Pending"/"PM Review Required" (those are Lakshmi's reset markers).

**Access-resolver state (local repo, read-only for me):**
- `src/app/shared/access-resolver/` — structure: `allowed-features.ts` (root tree), `component-type.ts`, `feature-definitions.ts` (StructuralComp/AllowListingComp), page folders: constituent/, constituent-interaction/, interaction/, marriage-options/, prospect-plan/, step/, address/, revenue/ (has only `revenue-functional-area.ts`).
- `allowed-features.ts`: "Fundraising Catalog" descendants EMPTY, `revenueFunctionalArea` import/use commented out (lines 46-51) — "Uncomment … to enable the Revenue Functional Area while allowlisting."
- GUID `8e8601d4…` nowhere in access-resolver → no `context.sectionId` needed (unless duplicates appear later).
- No RevenueTransactionPage page/tab file exists → must create e.g. `revenue-transaction/revenue-transaction-page.ts` + `activity-tab.ts` per existing page-folder conventions, register under Fundraising Catalog. MUST read `.github/instructions/access-resolver.instructions.md` first (STILL NOT READ).
- Local master last commit 67f130d6 (7/15); PR 555567 merged 7/16 upstream — pull before branching.

**Allowlist-stories skill (loaded, still active):** branch `users/<username>/WL-<kebab-name>` from clean master; commit `WL <description> in <tab name>`; PR title `WL: <description>`; target master; repo skyux-spa-infinity (`d50dc6ab-727e-4fa7-8691-0ad1f350e9ce`), project Products (`f565481a-7bc9-4083-95d5-4f953da6d499`); link via `ado-wit_link_work_item_to_pull_request`; Slack approval message at end.

**CONSTRAINT:** `C:\Projects\SkyUX\skyux-spa-infinity` is READ-ONLY for me (no edits, no git state changes). To make the WL change: create project session via create_session (project_id `48842edc-73d1-4021-8e2e-224076533de3`) and delegate, or ask user. NOT yet decided/asked.

**Open question for user:** WL PR scope — only 'Add a write-off', or the whole verified Activity section group (siblings 3968344–3968350, all same section/tab, all verified)? Skill says one branch per logical group; sibling stories are still Active (not resolved), so probably only 3968349 gets resolved now, but grouping the WL entries may still make sense.

**ADO IDs:** Akshat `050de5de-e3c5-6826-b2ef-18e424034959` (Akshat.Dalmia@blackbaud.me). Deepinder Kaur `598fdf7d-bd92-6ec4-9d51-c4ea0a19c7c3`. Mention HTML: `<a href="#" data-vss-mention="version:2.0,{id}">@Name</a>`.

**Spec IDs (RevenueTransaction.Page.xml lines 122–215):** Tab Activity `44111E42…`; Section `37062B93…`; DetailViewForm `c2d871db…`; Skip `3EE25901…`→`7489a82b…`; Undo skip `3A26B723…`→record op `091bc2db…`; WO-installments `DA65F5EF…`→`b29bfc1b…`; Add WO `8E8601D4…`→`3396b73a…`; Manage WO `149212A5…`→`901112ff…`.

**Env:** date 2026-07-17 (Thu), sprint B5S2 ends Jul 19. ADO MCP intermittent TLS timeouts — retry once. WIQL results come wrapped in untrusted-content markers (normal). URLs: classic `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux#pageType=p&pageId={pageId}&recordId={id}`; new `https://app.blackbaud.com/infinity/ecrm/pages/{pageId}/records/{recordId}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`.
</technical_details>

<important_files>
- `C:\Projects\SkyUX\skyux-spa-infinity\.github\instructions\access-resolver.instructions.md`
  - MANDATORY read before WL changes — NOT YET READ. Do this first in execution.
- `C:\Projects\SkyUX\skyux-spa-infinity\src\app\shared\access-resolver\allowed-features.ts`
  - Root allowlist tree; Fundraising Catalog empty, revenueFunctionalArea commented out (lines 44-51). New revenue-transaction page must register here.
- `C:\Projects\SkyUX\skyux-spa-infinity\src\app\shared\access-resolver\revenue\revenue-functional-area.ts`
  - Existing revenue WL file — check whether page entry belongs here or in new folder.
- `C:\Projects\SkyUX\skyux-spa-infinity\src\app\shared\access-resolver\constituent\constituent-page.ts` + tab files
  - Conventions to copy for the new revenue-transaction page/tab files.
- `C:\Users\Akshat.Dalmia\.copilot\skills\allowlist-stories\SKILL.md`
  - WL procedure (branch/commit/PR/link/Slack) — loaded in context.
- `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-17.md`
  - Not yet created/updated — log resolve + WL activity at end.
</important_files>

<next_steps>
EXECUTION (investigation done, all in order):
1. Add test-evidence comment to 3968349 (pattern of 3968434 but with evidence): tested Add a write-off in both classic & new UI on record `58B53EA7…`, form `3396b73a…` fired with correct context `I:A2B4DE6C…|1` in both, dialogs cancelled, no gaps. Testing done.
2. Close child Task 4048547: state → Closed, CompletedWork=3, RemainingWork=0.
3. Resolve story 3968349 (state → Resolved).
4. WL: read `.github/instructions/access-resolver.instructions.md`; decide file layout (likely new `revenue-transaction/` folder: page + activity-tab files, register in allowed-features Fundraising Catalog — check instructions + revenue-functional-area.ts first). Since local repo is READ-ONLY, either create a project session (project_id `48842edc-73d1-4021-8e2e-224076533de3`) to branch `users/akshat-dalmia/WL-add-a-write-off-activity-tab` from freshly pulled master, or confirm approach with user.
5. Possibly ask user: WL only 'Add a write-off' or whole Activity section group (3968344–3968350)?
6. Create PR "WL: Add a write-off action in Activity tab" → master, link work item 3968349, generate Slack approval message.
7. Housekeeping: append to daily notes 2026-07-17 + Agent Activity Log.
</next_steps>