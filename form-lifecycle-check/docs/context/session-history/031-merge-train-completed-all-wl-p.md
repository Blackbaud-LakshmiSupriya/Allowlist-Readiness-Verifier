<overview>
Akshat completed the full lifecycle of 7 ADO "Unfinished" UI Model stories under feature 3968343 ("Tab - Activity" on RevenueTransactionPage): verified, resolved with "WL:" titles, raised as 7 stacked allowlist PRs (555637–555643), and — after his manual squash-merge of PR 1 broke the stack — I ran a **merge train** that successfully rebased and merged all remaining 6 PRs to master. That work is fully done and verified. A new request just arrived: work item **3968524** — the user wants me to find where the items in that story are located in CRM so he can test them, and provide test URLs (Classic + New UI).
</overview>

<history>
1. (Prior compacted context) All 7 stories resolved via `resolve-story` skill; 7 stacked PRs created; `revenueTransactionPage` registration in `allowed-features.ts` commented out for production safety; `allowlist-stories` skill updated with permanent hidden-registration rule; explainer comment added and stack rebased (tip 645f2682 pre-merge).

2. User merged PR 555637 (Activity tab) via ADO UI → PRs 2–7 got merge conflicts. After explaining the plan and safety guarantees, user said "merge all of them for me safely" (approvals already existed):
   - Created scratch clone `wl-merge-train` (blob:none) in the chat scratch dir
   - **Merge train executed for PRs 555638–555643**, each iteration: cherry-pick the PR's single original commit onto fresh `origin/master` → `git push --force-with-lease=<ref>:<exact-old-SHA>` → `ado-repo_update_pull_request` with `autoComplete: true, mergeStrategy: "Squash", deleteSourceBranch: false` → poll `git ls-remote origin refs/heads/master` every 30s until master moved
   - PR 555638 took ~3.5 min to auto-complete (policies); PRs 555639–555643 each completed within ~30s of auto-complete being set
   - One hiccup: first force-push of WL-skip-installment failed ("stale info") because I used a wrong lease SHA (c63ed851**ea09...** instead of actual c63ed851**b6d4...**) — fixed by `git ls-remote` for the real SHA and retrying
   - Verified final master: `activity-tab.ts` contains full hierarchy (Tab Activity → Section Activity → 5 actions); `allowed-features.ts` still has registration commented out (production-safe)
   - Deleted scratch clone; appended merge-train completion entry to daily notes 2026-07-17.md
   - Reported summary table to user with loose ends: obsolete test branch `users/akshat/WL-activity-all-test` on origin (offered deletion, no answer yet), stale local `WL-activity-section` checkout in main repo

3. (2026-07-20, new request, not yet started) User: "3968524 - Find me where these are located i want to test them give me urls as well." — need to fetch work item 3968524 from ADO, parse its description for component/action/form details, locate in CRM UI, and provide Classic + New UI test URLs.
</history>

<work_done>
Completed (merge train — all verified):
- [x] PR 555638 (WL-activity-section, story 3968345) → master 370ef43
- [x] PR 555639 (WL-skip-installment, story 3968346) → master 9b8ce0f
- [x] PR 555640 (WL-undo-skip, story 3968347) → master 98da9f9
- [x] PR 555641 (WL-write-off-installments, story 3968348) → master 107d617
- [x] PR 555642 (WL-add-a-write-off, story 3968349) → master ee4d963
- [x] PR 555643 (WL-manage-write-offs, story 3968350) → master 227c03f
- [x] (PR 555637 Activity tab was merged by Akshat himself as b1ff923)
- [x] Verified master state: activity-tab.ts full hierarchy + commented-out registration
- [x] Scratch clone `wl-merge-train` deleted
- [x] Daily notes 2026-07-17.md updated with merge-train completion entry

Files updated:
- `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-17.md`: appended merge-train completion table + agent activity log entry

Not started:
- [ ] NEW REQUEST: work item 3968524 — find where its items are located in CRM + provide test URLs
</work_done>

<technical_details>
**Merge train procedure (proven, reusable):** for stacked PRs broken by a squash-merge of the base PR — per PR: (1) `git fetch origin master`, `git checkout -B train origin/master`; (2) `git cherry-pick <original-commit>` (clean because master content is identical after prior squash); (3) `git push --force-with-lease=refs/heads/<branch>:<exact-current-remote-SHA> origin HEAD:refs/heads/<branch>` — get the lease SHA via `git ls-remote`, don't trust memory (a wrong SHA caused one "stale info" rejection); (4) set auto-complete Squash via `ado-repo_update_pull_request`; (5) poll `git ls-remote origin refs/heads/master` until it moves.

- Force-pushes do NOT reset reviewer approvals in this repo (observed repeatedly); required reviewer [Products]\INF SCS Contributors vote 10 persisted through all rebases
- Auto-complete completes fast (~30s) once policies are green; first PR took ~3.5 min (build/policy)
- `completionOptions.transitionWorkItems` defaulted true — stories were already Resolved so no harm observed
- ADO squash merges here appear on master as "Merge pull request NNNN from <branch> into master" single-parent commits
- Repo GUID d50dc6ab-727e-4fa7-8691-0ad1f350e9ce; project GUID f565481a-7bc9-4083-95d5-4f953da6d499; PR URL format `https://dev.azure.com/blackbaud/Products/_git/skyux-spa-infinity/pullrequest/<id>`
- Main checkout `C:\Projects\SkyUX\skyux-spa-infinity` is READ-ONLY for me; local branch `users/akshat/WL-activity-section` there is STALE (user must reset/switch before use)
- Test branch `users/akshat/WL-activity-all-test` on origin is obsolete — user hasn't answered whether to delete
- **For the new 3968524 task — verification context (from resolve-story skill):**
  - Test record: $500 recurring gift `58B53EA7-3DE4-4AB8-9C60-8A9D9AF8A4A3` (Mark D. Adamson)
  - Classic UI URL: `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux#pageType=p&pageId={pageId}&recordId={recordId}`
  - New UI URL: `https://app.blackbaud.com/infinity/ecrm/pages/{pageId}/records/{recordId}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`
  - RevenueTransactionPage pageId: `387f861b-6c03-486c-9ff5-9cc5bb7a5275`
  - Typical story description fields: Action/component name, Data Form ID (DataFormInstanceId GUID), Action Type, Hierarchy (Tab > Section > Action), Visible/Enabled conditions
  - skyux-mcp-server tools available for XML spec lookup (`lookup_spec_by_id`, `find_elements`, `query_action_config`) to locate where components live in CRM page definitions
- ADO MCP has intermittent TLS timeouts — retry once
- Prior story batch pattern: stories are "Unfinished: Action/Section/Tab - X (Tab: Y > Section: Z)" with sibling stories under one feature; 3968524 is likely a similar story or feature — fetch with `expand: "relations"` to see children/parent
</technical_details>

<important_files>
- `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-17.md`
  - Source-of-truth log; contains full merge-train completion table and all prior stack history
- `src/app/shared/access-resolver/revenue/activity-tab.ts` (skyux-spa-infinity, now on master)
  - Final merged allowlist hierarchy: Tab Activity (44111e42-8c9c-4d5a-b486-e8a23f5c06a5) → Section Activity (37062b93-d5a3-478c-a29a-87374cf95053) → 5 actions: Skip installment (3ee25901), Undo skip (3a26b723), Write-off installments (da65f5ef), Add a write-off (8e8601d4), Manage write-offs (149212a5)
- `src/app/shared/access-resolver/allowed-features.ts` (on master)
  - Fundraising Catalog block has `//revenueFunctionalArea,` and `//revenueTransactionPage,` both commented with explainer lines; import removed — production-safe
- `C:\Users\Akshat.Dalmia\.copilot\skills\resolve-story\SKILL.md`
  - Active skill; contains test URLs/record IDs needed for the new 3968524 locate-and-test task
- `C:\Users\Akshat.Dalmia\.copilot\skills\allowlist-stories\SKILL.md`
  - Allowlist workflow skill (updated earlier with hidden-registration rule, stacking, users/akshat/ prefix)
</important_files>

<next_steps>
Immediate (new request, not started):
1. Fetch work item 3968524: `ado-wit_get_work_item` project "Products", `expand: "relations"` — determine if it's a story or feature; if feature, batch-fetch children
2. Parse description(s) for: action/component names, DataFormInstanceId GUIDs, hierarchy (Page > Tab > Section > Action), visible/enabled conditions
3. Locate components in CRM: use skyux-mcp-server tools (`lookup_spec_by_id` on the GUIDs, `find_elements`/`query_action_config` for page/tab/section placement) to find which page hosts them
4. Determine the pageId (+ record type needed) and build both test URLs:
   - Classic: `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux#pageType=p&pageId={pageId}&recordId={recordId}`
   - New UI: `https://app.blackbaud.com/infinity/ecrm/pages/{pageId}/records/{recordId}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`
   - Suggest a suitable test record (e.g., recurring gift 58B53EA7-3DE4-4AB8-9C60-8A9D9AF8A4A3 if it's revenue-related)
5. Present a table: item → location (Tab > Section) → how to reach it → URLs

Outstanding (low priority):
- User hasn't answered whether to delete obsolete origin branch `users/akshat/WL-activity-all-test`
- Stale local `WL-activity-section` checkout in main repo (user action)
- Friday timesheet reminders are a recurring morning-routine item
</next_steps>