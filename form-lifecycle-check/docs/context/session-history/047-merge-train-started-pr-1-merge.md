<overview>
Akshat is completing the **allowlist-stories** workflow for feature **3968524 "Tab - Documentation"** (RevenueTransactionPage) in `skyux-spa-infinity`. After 14 stacked PRs (556854–556867) were created, a CodeRabbit comment revealed the Add action group needed Note/Media link/Attachment nested in its `descendants` — that fix was completed (branches rebuilt + force-pushed, thread resolved). Approvals then arrived and the user said "time to merge" — I am now running the **merge train**: PR 1 merged, PR 2 cherry-picked/pushed/autocomplete-set, 12 more to go.
</overview>

<history>
1. (Prior compacted context) All 14 stacked PRs 556854–556867 created for the Documentation tab allowlist, work items linked, Slack approval message delivered. CodeRabbit comment on PR 556859 found the Add-group nesting error; `fix_stack.js` was written but not yet run.

2. User: "fix everywhere / multiple PRs need fixing" (continuation of fix work):
   - Ran `node fix_stack.js` — rebuilt branches 4–14 with Note/Media link/Attachment nested inside Add's `descendants`, rebuilt test branch. Output verified: "DIFF tip vs test branch: EMPTY - OK", "Commits master..tip: 14"
   - Verified tip file content: Add block correctly contains 3 nested children; other 8 actions remain section-level siblings
   - Force-pushed all 12 rebuilt refs (11 PR branches + test branch) — new SHAs: note=8a574de, media-link=2c88910, attachment=7f44a89, open-file-nml=0c7f1c1, open-file-att=54dc374, edit-note=8cf7618, edit-ml=9bab507, edit-att=1e7e01a, delete-note=00a4586, delete-ml=0f97a9a, delete-att=3405953, test=d8da1be
   - Replied to CodeRabbit thread 4655978 on PR 556859 and set status Fixed
   - Scanned all other 13 PRs for active threads — none found (only 556859 had the comment; one TLS error on 556861, retried OK)
   - Appended fix log to daily notes 2026-07-23.md
   - Reported summary table to user

3. User: "We have gotten the approvals time to merge"
   - Fetched PR 556854 — approved (3 individual approvals: Shubham Singhal, Amith Bhushan, Praveen Kumar Yadavalli; required group [Products]\INF SCS Contributors vote=10), mergeStatus clean
   - Set autocomplete on 556854 (Squash + delete source + transitionWorkItems:false) → merged ✅ status=3, merge commit `dafbe985390b596f5e2a66bf8ae4c9cf7ddeb4aa`
   - PR 2 (556855): fetched origin/master, cherry-picked `3751b0a` onto it → new commit `7c7ddf5`, reset branch `users/akshat/WL-documentation-section`, force-pushed
   - Set autocomplete on 556855 (Squash + delete source) — response received, merge completion NOT yet confirmed (this is where compaction hit)
</history>

<work_done>
Completed this segment:
- [x] `fix_stack.js` executed — 11 branches + test branch rebuilt with correct nested Add structure
- [x] All 12 refs force-pushed to origin
- [x] CodeRabbit thread 4655978 (PR 556859) replied + marked Fixed
- [x] All 14 PRs scanned for other active threads — none
- [x] Daily notes 2026-07-23.md appended (fix log entry)
- [x] **Merge train PR 1/14 (556854) MERGED** — squash, source deleted, merge commit dafbe985
- [x] PR 2/14 (556855): commit 7c7ddf5 cherry-picked onto post-PR1 master, force-pushed, autocomplete set

In progress / NOT yet done:
- [ ] Poll PR 556855 until status=3 (merged) — autocomplete was just set
- [ ] Repeat train for PRs 3–14 (each: fetch master → detach → cherry-pick branch tip → checkout -B branch → force-push with lease → set autocomplete Squash+deleteSourceBranch+transitionWorkItems:false → poll ~45s until status=3)
- [ ] After all 14 merged: report summary, append daily notes entry, consider resolving stories (user may invoke #resolve), cleanup scratch scripts (build_stack.js, build_stack.py, fix_stack.js) and test branches (WL-documentation-all-test, stale WL-activity-all-test)
</work_done>

<technical_details>
**Merge-train procedure (proven, checkpoint 031):** For each PR in order: `git fetch origin master` → `git checkout --detach origin/master` → `git -c core.autocrlf=true cherry-pick {branch-tip-sha}` → `git checkout -B users/akshat/{branch}` → `git push --force-with-lease origin users/akshat/{branch}` → `ado-repo_update_pull_request` with autoComplete:true, mergeStrategy:Squash, deleteSourceBranch:true, transitionWorkItems:false → wait ~45s → `ado-repo_get_pull_request_by_id` check `status:3` (= completed; status:1 = active). Approvals PERSIST through force-pushes (proven). ADO MCP has intermittent TLS errors — retry once.

**PR/branch/story/SHA map (merge order, current tips after fix):**
| # | PR | Branch (users/akshat/…) | Story | Tip SHA |
|---|---|---|---|---|
| 1 | 556854 | WL-documentation-tab | 3968525 | dbc3cca — **MERGED** (dafbe985) |
| 2 | 556855 | WL-documentation-section | 3968526 | 7c7ddf5 (rebased; was 3751b0a) — autocomplete set, poll pending |
| 3 | 556856 | WL-doc-add | 3968533 | 06ca38f |
| 4 | 556857 | WL-doc-note | 3968534 | 8a574de |
| 5 | 556858 | WL-doc-media-link | 3968535 | 2c88910 |
| 6 | 556859 | WL-doc-attachment | 3968536 | 7f44a89 |
| 7 | 556860 | WL-doc-open-file-note-media-link | 3968527 | 0c7f1c1 |
| 8 | 556861 | WL-doc-open-file-attachment | 3968528 | 54dc374 |
| 9 | 556862 | WL-doc-edit-note | 3968537 | 8cf7618 |
| 10 | 556863 | WL-doc-edit-media-link | 3968538 | 9bab507 |
| 11 | 556864 | WL-doc-edit-attachment | 3968539 | 1e7e01a |
| 12 | 556865 | WL-doc-delete-note | 3968540 | 00a4586 |
| 13 | 556866 | WL-doc-delete-media-link | 3968541 | 0f97a9a |
| 14 | 556867 | WL-doc-delete-attachment | 3968542 | 3405953 |

**IMPORTANT cherry-pick caveat for train:** Each branch tip commit's diff is relative to its predecessor branch, so cherry-picking the TIP sha onto new master applies only that PR's single-entry delta — correct. But after each squash-merge, master content already includes predecessors, so cherry-pick should apply cleanly. If a cherry-pick conflicts (shouldn't — sequential adjacent insertions in same file may still conflict!), resolve by taking the branch's file content only for that PR's delta. Watch for conflicts especially since squash commits rewrite history — the cherry-pick of tip N+1 expects parent content matching branch N, which master now has (squashed but identical content). Content-identical = clean pick.

**Fixed structure (canonical, per master's step/documentation-tab.ts):** Add action `873fb047-932d-42e3-8560-a848458d07e0` has `descendants:[Note 6ac9164f-7127-45d1-8e61-449d1180df78, Media link a63db6d1-9214-4c40-9628-f39f7f433ed3, Attachment 0a14e9b9-617c-49ef-bdc3-b12e9e3a9057]`. Section-level siblings: Open file note and media link e40bf47f, Open file attachment 39d30b37, Edit note 76b08492, Edit media link 3d614de7, Edit attachment 2c9725bc, Delete note 0398a249, Delete media link 946450ee, Delete attachment 6db086bd. Tab a1e89906-890a-426a-9277-a7cb987e1a1a, Section 1d6d5998-fbe1-4213-9a05-5058852255ba.

**Environment:** Scratch clone `C:\Users\Akshat.Dalmia\.copilot\chats\97af01dc-8bdc-4fce-99e0-afab32519010\wl-doc-tab` (blob:none, sparse access-resolver). origin `https://blackbaud@dev.azure.com/blackbaud/Products/_git/skyux-spa-infinity`; repo GUID d50dc6ab-727e-4fa7-8691-0ad1f350e9ce; project GUID f565481a-7bc9-4083-95d5-4f953da6d499. Akshat ADO ID 050de5de-e3c5-6826-b2ef-18e424034959. No Python — use Node. CRLF: use `\r?\n` regexes, commit with `-c core.autocrlf=true`. Local `C:\Projects\SkyUX\skyux-spa-infinity` is READ-ONLY reference. Deferred-release tagged order stories: 3968543–3968555.

**Reviewers who approved 556854:** Shubham Singhal, Amith Bhushan, Praveen Kumar Yadavalli (all vote 10, counted for required group INF SCS Contributors). Assume same approvals on other PRs (user said "we have gotten the approvals") but each autocomplete will enforce policy — if a PR lacks approval, autocomplete simply waits; check reviewers if a PR stalls.
</technical_details>

<important_files>
- `C:\Users\Akshat.Dalmia\.copilot\chats\97af01dc-8bdc-4fce-99e0-afab32519010\wl-doc-tab\` (scratch clone)
   - All git train operations happen here; currently on branch users/akshat/WL-documentation-section (detached-then-reset at 7c7ddf5)
- `C:\Users\Akshat.Dalmia\.copilot\chats\97af01dc-8bdc-4fce-99e0-afab32519010\fix_stack.js` + `build_stack.js` + `build_stack.py`
   - Scratch generators — DELETE after train completes
- `wl-doc-tab\src\app\shared\access-resolver\revenue\documentation-tab.ts`
   - The allowlist file; final content = tip of WL-doc-delete-attachment (3405953)
- `wl-doc-tab\src\app\shared\access-resolver\revenue\revenue-transaction-page.ts`
   - Modified only in PR 1 (documentationTab import + registration) — already merged
- `~/.copilot/fractal/data/daily-notes/2026-07-23.md`
   - Has PR-creation + fix log entries; needs merge-train completion entry
- `C:\Users\Akshat.Dalmia\.copilot\skills\allowlist-stories\SKILL.md`
   - Governing skill; candidate updates after round: nested action-group pattern, stacked-branch exception, users/akshat/ prefix
</important_files>

<next_steps>
**IMMEDIATE — continue merge train (PR 2 in flight):**
1. Poll PR 556855: `ado-repo_get_pull_request_by_id` until `"status":3`. (Autocomplete already set; if it stalls >2min, check mergeStatus/policies.)
2. For PRs 3–14 in exact order (556856→556867), repeat per-PR loop using tip SHAs from the map above:
   ```
   cd ...\wl-doc-tab
   git fetch origin master; git checkout --detach origin/master
   git -c core.autocrlf=true cherry-pick {tipSha}
   git checkout -B users/akshat/{branch}
   git push --force-with-lease origin users/akshat/{branch}
   ```
   then set autocomplete (Squash, deleteSourceBranch, transitionWorkItems:false), poll ~45s until merged.
3. After 14/14: verify master contains full documentation-tab.ts (diff vs test branch content), report summary table with merge commits to user.
4. Append merge-train entry to daily notes 2026-07-23.md.
5. Cleanup: delete scratch scripts (build_stack.js, build_stack.py, fix_stack.js), delete remote test branches `users/akshat/WL-documentation-all-test` and stale `users/akshat/WL-activity-all-test` (confirm with user first).
6. Optional follow-ups user may request: #resolve for the 14 stories (3968525–3968528, 3968533–3968542 — note some may already be Resolved; allowlisting completes them), skill doc updates.
</next_steps>