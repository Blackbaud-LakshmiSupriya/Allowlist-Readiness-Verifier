<overview>
Akshat is running the **allowlist-stories** workflow for feature **3968524 "Tab - Documentation"** (RevenueTransactionPage) in `skyux-spa-infinity`. Testing was already complete (14 stories Resolved with `WL:` titles; 12 order-variant stories tagged `Deferred release`). This segment executed the PR phase: after user approved the consolidated test branch, I built **14 stacked branches** (one allowlist entry per branch) and created **all 14 stacked PRs** (556854–556867) targeting master, mirroring the previous Activity-tab round's procedure exactly.
</overview>

<history>
1. (From prior compacted context) Test branch `users/akshat/WL-documentation-all-test` (commit `c374b0c` on master `32f008b1`) pushed and user-approved with "looks good let's begin the prs". All 14 GUIDs confirmed unique in access-resolver (no `context` blocks needed).

2. Built the 14 stacked branches in the scratch clone `wl-doc-tab`:
   - Wrote a Python generator script (`build_stack.py`) — failed: Python not installed on this machine (`python`/`py` both missing)
   - Ported to Node (`build_stack.js`) — first run FAILED silently on the page-file descendants insertion because `revenue-transaction-page.ts` in the working copy has CRLF line endings and the string `.replace('    detailsTab,\n    recognitionTab,')` didn't match; tip diff vs test branch showed missing `documentationTab,` registration
   - Fixed script with regex `/(    detailsTab,\r?\n)(    recognitionTab,)/` + a throw-if-missing guard; deleted all 14 bad branches; re-ran → SUCCESS
   - Verification: `git diff WL-documentation-all-test WL-doc-delete-attachment` = EMPTY; `git rev-list --count master..tip` = 14
   - Pushed all 14 branches to origin in one `git push` command — all succeeded

3. Created all 14 PRs sequentially via `ado-repo_create_pull_request` (each description references its predecessor PR ID with stacked-merge warning; `workItems` param per story). All 14 created successfully: PRs 556854–556867.

4. Compaction hit immediately after PR 14 (556867) was created — remaining: work-item link spot-check, summary table + Slack message for user, daily notes.
</history>

<work_done>
Completed:
- [x] 14 stacked branches built, verified (tip == test branch content), and pushed
- [x] All 14 PRs created (sequential, predecessor references correct)

Branch/commit/PR map (in merge order 1→14):

| # | Story | Branch (users/akshat/…) | Commit | PR |
|---|---|---|---|---|
| 1 | 3968525 | WL-documentation-tab | dbc3cca | **556854** |
| 2 | 3968526 | WL-documentation-section | 3751b0a | **556855** |
| 3 | 3968533 | WL-doc-add | 06ca38f | **556856** |
| 4 | 3968534 | WL-doc-note | bd1cf75 | **556857** |
| 5 | 3968535 | WL-doc-media-link | 02fae6b | **556858** |
| 6 | 3968536 | WL-doc-attachment | ff6944b | **556859** |
| 7 | 3968527 | WL-doc-open-file-note-media-link | 15128be | **556860** |
| 8 | 3968528 | WL-doc-open-file-attachment | ec42afc | **556861** |
| 9 | 3968537 | WL-doc-edit-note | 1cbaeac | **556862** |
| 10 | 3968538 | WL-doc-edit-media-link | d373cf9 | **556863** |
| 11 | 3968539 | WL-doc-edit-attachment | d05612d | **556864** |
| 12 | 3968540 | WL-doc-delete-note | 43d6e22 | **556865** |
| 13 | 3968541 | WL-doc-delete-media-link | 69f96c2 | **556866** |
| 14 | 3968542 | WL-doc-delete-attachment | 1ee5dfd | **556867** |

PR titles: `WL: Documentation tab (Revenue Transaction page)`, `WL: Documentation section in Documentation tab (Revenue Transaction page)`, then `WL: <Action name> action in Documentation section (Revenue Transaction page)` (Open file ones: `WL: Open file action (note and media link) …` / `WL: Open file action (attachment) …`; #3 is `WL: Add action group …`).

NOT yet done:
- [ ] Spot-check work-item links on first + last PR (`ado-repo_get_pull_request_by_id` with `includeWorkItemRefs: true` on 556854 + 556867)
- [ ] Deliver summary table + ready-to-paste Slack approval message to user
- [ ] Daily notes: create `~/.copilot/fractal/data/daily-notes/2026-07-23.md` (doesn't exist; 21st/22nd also missing) with allowlist-stories activity log entry listing all PR IDs
- [ ] Cleanup scratch scripts `build_stack.py` / `build_stack.js` in cwd
</work_done>

<technical_details>
**Environment/repo facts:** origin `https://blackbaud@dev.azure.com/blackbaud/Products/_git/skyux-spa-infinity`; master @ `32f008b18df143f540865bdb947be2895f97b35d`; repo GUID d50dc6ab-727e-4fa7-8691-0ad1f350e9ce; project GUID f565481a-7bc9-4083-95d5-4f953da6d499; Akshat ADO ID 050de5de-e3c5-6826-b2ef-18e424034959. Local `C:\Projects\SkyUX\skyux-spa-infinity` is READ-ONLY. Scratch clone: `C:\Users\Akshat.Dalmia\.copilot\chats\97af01dc-8bdc-4fce-99e0-afab32519010\wl-doc-tab` (blob:none, sparse-checkout access-resolver only), currently on branch `users/akshat/WL-doc-delete-attachment`. **No Python on this machine — use Node for scripting.** CRLF gotcha: working-copy TS files have CRLF; string replaces with `\n` fail silently — use `\r?\n` regex. Commits made with `git -c core.autocrlf=true commit` + Co-authored-by Copilot trailer.

**Allowlist entries (file order in documentation-tab.ts):** Tab 'Documentation' `a1e89906-890a-426a-9277-a7cb987e1a1a`; Section 'Documentation' `1d6d5998-fbe1-4213-9a05-5058852255ba`; Actions: Add `873fb047-932d-42e3-8560-a848458d07e0`, Note `6ac9164f-7127-45d1-8e61-449d1180df78`, Media link `a63db6d1-9214-4c40-9628-f39f7f433ed3`, Attachment `0a14e9b9-617c-49ef-bdc3-b12e9e3a9057`, Open file note and media link `e40bf47f-80d6-4a5c-9b66-9c51312785a3`, Open file attachment `39d30b37-374a-40b6-b274-07d2ff927923`, Edit note `76b08492-89b5-4fbe-8e71-dad4e4c15425`, Edit media link `3d614de7-2cea-4ac7-aa41-c883ff3ac854`, Edit attachment `2c9725bc-6e52-4772-b146-851a01c02a13`, Delete note `0398a249-f522-4894-b4f0-395058324b6a`, Delete media link `946450ee-8d84-4454-911d-0fa00f6e6fdc`, Delete attachment `6db086bd-f9b7-4b3d-befc-6f1b64d94457`.

**Branch 1 changes:** new `revenue/documentation-tab.ts` (Tab only, no descendants key) + `revenue-transaction-page.ts` registration (import after detailsTab import; `documentationTab,` in descendants after `detailsTab,`). Branches 2–14 only grow documentation-tab.ts. `allowed-features.ts` untouched (revenueTransactionPage registration commented out on master).

**Merge-train procedure (checkpoint 031, for after approvals):** per PR in order: cherry-pick original commit onto fresh origin/master → `git push --force-with-lease=<ref>:<exact-remote-SHA>` (get SHA via ls-remote) → `ado-repo_update_pull_request` autoComplete Squash → poll master. Approvals persist through force-pushes. Reviewer auto-added: [Products]\INF SCS Contributors. CodeRabbit + preview-build comments auto-appear (not actionable). ADO MCP has intermittent TLS timeouts — retry once.

**Slack message format:**
```
Hi everyone! 👋 Kindly approve these allowlisting PRs when you get a chance:
1. [PR Title](https://dev.azure.com/blackbaud/Products/_git/skyux-spa-infinity/pullrequest/<id>)
...
Thank you! 🙏
```
Include note that they're stacked and must merge in order 1→14.

**Test URLs:** New UI auction donation record: `https://app.blackbaud.com/infinity/ecrm/pages/387f861b-6c03-486c-9ff5-9cc5bb7a5275/records/c0a8e73c-3767-44f0-9239-cd643ec204ff?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky&387f861b-6c03-486c-9ff5-9cc5bb7a5275-active-tab=a1e89906-890a-426a-9277-a7cb987e1a1a`; per-branch preview `https://app.blackbaud.com/infinity?_sp.spa=pr-users-akshat-<branch-with-dashes>`.

**Cleanup candidates (need user approval):** test branches `users/akshat/WL-documentation-all-test` (keep until merge train done) and stale `users/akshat/WL-activity-all-test` from previous round; scratch scripts build_stack.py/js; `fractal-test-attachment.txt` in cwd. Skill doc gaps noted: allowlist-stories SKILL.md lacks stacked-branch exception + `users/akshat/` prefix documentation.
</technical_details>

<important_files>
- `wl-doc-tab\src\app\shared\access-resolver\revenue\documentation-tab.ts` — the allowlist file; final content (14 entries) identical on tip branch and test branch
- `wl-doc-tab\src\app\shared\access-resolver\revenue\revenue-transaction-page.ts` — registration change (branch 1 only): import + descendants entry after detailsTab
- `C:\Users\Akshat.Dalmia\.copilot\chats\97af01dc-8bdc-4fce-99e0-afab32519010\build_stack.js` — working Node generator for the stacked branches (delete after round complete); build_stack.py is the dead Python version (delete)
- `C:\Users\Akshat.Dalmia\.copilot\skills\allowlist-stories\SKILL.md` — active skill; remaining steps = Slack message + daily notes + (later) merge train
- `~/.copilot/fractal/data/daily-notes/2026-07-23.md` — needs creation with activity log entry
- Session checkpoints 027/028 (PR procedure) and 031 (merge train) — previous round reference
</important_files>

<next_steps>
**IMMEDIATE (was about to do when compaction hit):**
1. Spot-check work-item links: `ado-repo_get_pull_request_by_id` with `includeWorkItemRefs: true` on PR 556854 and 556867 (project Products, repositoryId skyux-spa-infinity)
2. Present user with summary table (story × branch × PR # × link `https://dev.azure.com/blackbaud/Products/_git/skyux-spa-infinity/pullrequest/<id>`) + ready-to-paste Slack approval message (numbered list of all 14 PR links, stacked/merge-in-order warning)
3. Append/create daily notes 2026-07-23.md with allowlist-stories log entry (14 PRs 556854–556867 for feature 3968524)
4. Delete scratch scripts build_stack.py/js

**LATER (after teammate approvals — user will say "we have approvals" like last round):** run merge train per checkpoint 031: for each PR 1→14: cherry-pick onto fresh origin/master, force-push with lease, set autoComplete (Squash, delete source branch), wait for merge, repeat. Then propose deleting test branches `WL-documentation-all-test` + `WL-activity-all-test`.

**Outstanding low-priority:** missing daily notes 2026-07-21/22; `fractal-test-attachment.txt` cleanup; skill doc updates (stacked-branch exception, branch prefix `users/akshat/`).
</next_steps>