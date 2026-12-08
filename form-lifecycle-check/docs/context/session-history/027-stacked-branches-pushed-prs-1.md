<overview>
Akshat has verified and Resolved all 7 ADO "Unfinished" UI Model stories under feature 3968343 ("Tab - Activity" on RevenueTransactionPage), each renamed to "WL:" prefix via the codified `resolve-story` skill. The current active task (Part B, per the `allowlist-stories` skill) is raising **7 separate conflict-free PRs** in `skyux-spa-infinity` — one per story — for the actual allowlist code changes. A stacked-branch strategy was chosen and executed via a delegated project session; PR creation is now in progress: **2 of 7 PRs are created, 5 remain**.
</overview>

<history>
1. (Prior compacted segments) Playwright MCP chosen for browser automation. All 7 child stories of feature 3968343 tested in both Classic UI (webshell) and New UI (SKY shell) per Akshat's Excel checklist; component IDs network-verified using a new $500 recurring gift. Created/refined the `resolve-story` skill (comment → close task → rename Unfinished:→WL: + Resolve → log). Resolved all 7 stories one at a time: 3968349, 3968350, 3968348, 3968346, 3968347, 3968345, 3968344.

2. User: "Alright use the allowlist skill and raise 7 different PRs making sure we don't get conflicts."
   - Loaded allowlist-stories skill; batch-fetched all story descriptions to extract the 7 allowlist entries (GUIDs + names + types)
   - Explored repo: globbed access-resolver folder (exists at `src/app/shared/access-resolver/`), read `allowed-features.ts`, `revenue/revenue-functional-area.ts`, `interaction/interaction-page.ts` (page-file pattern), `constituent/attribute-tab.ts` (Tab→Section→Actions pattern), `component-type.ts` (enum)
   - Grep confirmed NONE of the 7 GUIDs (nor pageId) exist anywhere in access-resolver → no `context.sectionId` needed
   - Checked real branch convention via git: `users/akshat/WL-…` (NOT `users/akshat.dalmia/…`)
   - Decided stacked branches (all 7 changes nest into one tree; independent branches would conflict; PRs all target master, merge in order 1→7)
   - Created project session "WL activity stacked branches" (id `d8e72008-78e4-4ff4-b63a-43561239a784`) in autopilot with fully-specified file contents per branch
   - Session reported back: ALL 7 branches created and pushed successfully with verified final file content

3. PR creation started (sequential, so each description references predecessor PR ID):
   - PR 1 created: **555637** — "WL: Activity tab on Revenue Transaction page" (branch WL-activity-tab, workItems 3968344)
   - PR 2 created: **555638** — "WL: Activity section in Activity tab (Revenue Transaction page)" (branch WL-activity-section, workItems 3968345)
   - COMPACTION HIT — PRs 3–7 not yet created
</history>

<work_done>
Completed this segment:
- [x] Repo structure verified: access-resolver folder layout, existing `revenue/` folder (functional-area file only, commented out in allowed-features.ts), no revenue-transaction page node existed
- [x] Duplicate GUID check: clean — none of the 7 GUIDs exist in access-resolver
- [x] Delegated session created all 7 stacked branches, pushed to origin (commits: 76eff5a2, 7b425158, c3e19f01, ae03af20, 33fd67a2, 18700138, 94131810); verified `git log origin/master..WL-manage-write-offs` = exactly 7 commits
- [x] Branch 1 created `revenue/activity-tab.ts` + `revenue/revenue-transaction-page.ts` + registered `revenueTransactionPage` in `allowed-features.ts` Fundraising Catalog
- [x] PR 555637 created (story 3968344, Tab) — via `ado-repo_create_pull_request` with `workItems: "3968344"` param
- [x] PR 555638 created (story 3968345, Section) — `workItems: "3968345"`

Remaining (in-progress):
- [ ] PR 3: branch `users/akshat/WL-skip-installment` → story 3968346
- [ ] PR 4: branch `users/akshat/WL-undo-skip` → story 3968347
- [ ] PR 5: branch `users/akshat/WL-write-off-installments` → story 3968348
- [ ] PR 6: branch `users/akshat/WL-add-a-write-off` → story 3968349
- [ ] PR 7: branch `users/akshat/WL-manage-write-offs` → story 3968350
- [ ] Verify work-item links actually attached (workItems param used; response didn't confirm links — may need `ado-wit_link_work_item_to_pull_request` fallback per PR)
- [ ] Slack approval message with all 7 PR links
- [ ] Log PR activity to daily notes `2026-07-17.md`

Todos: all 19 done in session DB (predates PR phase).
</work_done>

<technical_details>
**The 7 allowlist entries (all pushed in code):**
- 3968344 Tab: `Activity` / `44111e42-8c9c-4d5a-b486-e8a23f5c06a5` / ComponentType.Tab → PR 555637 ✅
- 3968345 Section: `Activity` / `37062b93-d5a3-478c-a29a-87374cf95053` / ComponentType.Section → PR 555638 ✅
- 3968346 Action: `Skip installment` / `3ee25901-c599-4966-bef2-d6f984c58441` → PR pending
- 3968347 Action: `Undo skip` / `3a26b723-9e92-4ae2-8290-8358db1e2c6b` → PR pending
- 3968348 Action: `Write-off installments` / `da65f5ef-c801-449c-a397-b9891f40069e` → PR pending
- 3968349 Action: `Add a write-off` / `8e8601d4-c6df-44cc-b46b-53376865ffe3` → PR pending
- 3968350 Action: `Manage write-offs` / `149212a5-aab9-4753-87bb-1c3a42db21dc` → PR pending
- Page node: `Revenue Transaction` / `387f861b-6c03-486c-9ff5-9cc5bb7a5275` / ComponentType.Page (part of PR 1)

**Stack order (base→tip), all PRs target refs/heads/master, merge 1→7:**
WL-activity-tab → WL-activity-section → WL-skip-installment → WL-undo-skip → WL-write-off-installments → WL-add-a-write-off → WL-manage-write-offs

**PR creation pattern in use (proven for PRs 1–2):** `ado-repo_create_pull_request` with `project: "Products"`, `repositoryId: "skyux-spa-infinity"`, sourceRefName `refs/heads/users/akshat/WL-<name>`, targetRefName `refs/heads/master`, title `WL: <description>`, `workItems: "<story-id>"`, description containing: what's allowlisted (name/GUID/type), `**Story:** #<id>`, and stacked-PR warning line `⚠️ **Stacked PR N/7** — merge AFTER PR !<predecessor-id> (<predecessor name>). Diff shows predecessor commits until it merges.` (PR 1 says "merge FIRST").

**Remaining PR titles (follow the pattern):**
- PR 3: `WL: Skip installment action in Activity section (Revenue Transaction page)`
- PR 4: `WL: Undo skip action in Activity section (Revenue Transaction page)`
- PR 5: `WL: Write-off installments action in Activity section (Revenue Transaction page)`
- PR 6: `WL: Add a write-off action in Activity section (Revenue Transaction page)`
- PR 7: `WL: Manage write-offs action in Activity section (Revenue Transaction page)`
Each references predecessor: PR 3 → !555638, PR 4 → PR3's ID, etc. Create sequentially to capture IDs.

**Uncertainty:** the `workItems` param on create_pull_request — response JSON didn't echo work-item refs, so links unverified. If checking, use `ado-repo_get_pull_request_by_id` with `includeWorkItemRefs: true`; fallback `ado-wit_link_work_item_to_pull_request` (needs projectId GUID `f565481a-7bc9-4083-95d5-4f953da6d499`, repositoryId GUID `d50dc6ab-727e-4fa7-8691-0ad1f350e9ce`).

**Branch naming gotcha:** real convention is `users/akshat/WL-…` (verified from origin branches), not `users/akshat.dalmia/…` as the skill doc says.

**Skill deviation (justified):** allowlist-stories skill says "do NOT stack branches" — but that rule is for independent groups; user explicitly wanted 7 conflict-free PRs of dependent nested changes, so stacking was the only option. Consider updating the skill doc afterward to document this exception.

**Access-resolver rules applied:** leaf nodes omit `descendants` key entirely (never empty array); 2-space indent, single quotes, trailing commas; GUIDs lowercase as provided; existing commented-out `revenueFunctionalArea` lines in allowed-features.ts left untouched.

**Slack message format (Step 7 of skill):**
```
Hi everyone! 👋 Kindly approve these allowlisting PRs when you get a chance:
1. [PR Title](PR URL)
...
Thank you! 🙏
```
PR URL format: `https://dev.azure.com/blackbaud/Products/_git/skyux-spa-infinity/pullrequest/<id>`

**Env:** date 2026-07-17 (Thu); tomorrow Friday = timesheet reminder; ADO MCP intermittent TLS timeouts — retry once; Akshat ADO ID `050de5de-e3c5-6826-b2ef-18e424034959`; local repo `C:\Projects\SkyUX\skyux-spa-infinity` is READ-ONLY from this chat session; delegated session `d8e72008-78e4-4ff4-b63a-43561239a784` (branch WL-manage-write-offs) is idle and can be messaged via send_session_message if branch fixes are needed.

**Test record (for reference):** $500 RG `58B53EA7-3DE4-4AB8-9C60-8A9D9AF8A4A3` (Mark D. Adamson).
</technical_details>

<important_files>
- `C:\Projects\SkyUX\skyux-spa-infinity\src\app\shared\access-resolver\revenue\activity-tab.ts` (NEW, on branches — final content on branch 7 has Tab → Section → all 5 actions; verified correct)
- `C:\Projects\SkyUX\skyux-spa-infinity\src\app\shared\access-resolver\revenue\revenue-transaction-page.ts` (NEW, branch 1 — page node, imports activityTab)
- `C:\Projects\SkyUX\skyux-spa-infinity\src\app\shared\access-resolver\allowed-features.ts` (MODIFIED branch 1 — revenueTransactionPage import + registration in Fundraising Catalog)
- `C:\Users\Akshat.Dalmia\.copilot\skills\allowlist-stories\SKILL.md` — active skill driving this task (Steps 6–7 remain: PRs + Slack message); may need stacked-branch exception documented
- `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-17.md` — today's log; all 7 resolve entries present; PR activity still needs appending
- `C:\Users\Akshat.Dalmia\.copilot\skills\resolve-story\SKILL.md` — completed workflow (all 7 stories done)
</important_files>

<next_steps>
Immediate (continue PR creation, sequential):
1. Create PR 3: source `refs/heads/users/akshat/WL-skip-installment`, workItems 3968346, description references !555638 as predecessor; capture new PR ID
2. Create PR 4 (WL-undo-skip, 3968347, refs PR3), PR 5 (WL-write-off-installments, 3968348, refs PR4), PR 6 (WL-add-a-write-off, 3968349, refs PR5), PR 7 (WL-manage-write-offs, 3968350, refs PR6)
3. Optionally verify work-item links on all 7 PRs (`includeWorkItemRefs: true`); add missing links via `ado-wit_link_work_item_to_pull_request`
4. Output Slack approval message with all 7 numbered PR links (emphasize merge order 1→7)
5. Append PR summary to daily notes Agent Activity Log
6. Report final table to user: 7 stories × (Resolved ✅ / branch ✅ / PR # / linked ✅)
</next_steps>