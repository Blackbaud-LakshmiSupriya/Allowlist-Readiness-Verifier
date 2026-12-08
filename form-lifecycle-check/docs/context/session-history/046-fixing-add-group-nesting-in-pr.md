<overview>
Akshat is running the **allowlist-stories** workflow for feature **3968524 "Tab - Documentation"** (RevenueTransactionPage) in `skyux-spa-infinity`. 14 stacked PRs (556854–556867) were created and delivered with a Slack approval message. Then a **CodeRabbit review comment on PR 556859** revealed a structural error: Note/Media link/Attachment actions were emitted as section-level siblings of Add, but the canonical pattern (master's `step/documentation-tab.ts`) nests them inside Add's `descendants`. The user said "fix everywhere" — I verified the finding is correct and was mid-fix (script written, not yet run) when compaction hit.
</overview>

<history>
1. (Prior compacted context) All 14 stacked PRs 556854–556867 created for the Documentation tab allowlist, one entry per branch, targeting master.

2. Post-PR wrap-up (completed this segment):
   - Spot-checked PRs 556854 + 556867 via `ado-repo_get_pull_request_by_id` with `includeWorkItemRefs: true` — work items 3968525/3968542 linked, reviewer [Products]\INF SCS Contributors auto-added, mergeStatus clean (against moved master `9d0244cc`)
   - Appended allowlist-stories activity entry to daily notes `2026-07-23.md` (file existed)
   - Delivered PR summary table + ready-to-paste Slack approval message to user

3. User: "https://dev.azure.com/.../pullrequest/556859 - Check this comment you've not done set up the add action group correctly fix everywhere … There should be multiple prs that need fixing"
   - Fetched active threads on PR 556859: CodeRabbit comment (thread 4655978) says Note/Media link/Attachment must be nested under Add's `descendants`, not siblings
   - Verified current tip content: our file has all 12 actions as flat siblings under the Section
   - Found canonical precedent on master: `C:\Projects\SkyUX\skyux-spa-infinity\src\app\shared\access-resolver\step\documentation-tab.ts` — Add action (line 54) has `descendants: [Note, Media link, Attachment]` → **CodeRabbit is correct**
   - Determined blast radius: branches/PRs 1–3 (556854–556856) are FINE (Add has no children yet); branches 4–14 (PRs 556857–556867) + test branch have wrong structure
   - Reviewed original generator `build_stack.js`, wrote corrected `fix_stack.js` (created, NOT yet executed) — compaction hit immediately after file creation
</history>

<work_done>
Completed this segment:
- [x] Work-item link spot-check on PRs 556854 + 556867 — all good
- [x] Daily notes 2026-07-23.md appended with full PR log (556854–556867 with story IDs)
- [x] Summary table + Slack message delivered to user
- [x] CodeRabbit finding on 556859 verified as legitimate against master precedent
- [x] `fix_stack.js` written in cwd (rebuilds branches 4–14 from untouched branch 3 + rebuilds test branch from master)

NOT yet done (in-flight fix):
- [ ] Run `node fix_stack.js` in cwd — verify output: 11 new commits + test branch, "DIFF tip vs test branch: EMPTY - OK", "Commits master..tip: 14"
- [ ] Manually diff rebuilt tip file against master's `step/documentation-tab.ts` structure to confirm nesting correct
- [ ] Force-push the 11 rebuilt branches + test branch: `git push --force-with-lease origin` for users/akshat/{WL-doc-note, WL-doc-media-link, WL-doc-attachment, WL-doc-open-file-note-media-link, WL-doc-open-file-attachment, WL-doc-edit-note, WL-doc-edit-media-link, WL-doc-edit-attachment, WL-doc-delete-note, WL-doc-delete-media-link, WL-doc-delete-attachment, WL-documentation-all-test}
- [ ] Reply to + resolve CodeRabbit thread 4655978 on PR 556859 (`ado-repo_reply_to_comment` then `ado-repo_update_pull_request_thread` status Fixed/Closed)
- [ ] Check other 13 PRs for similar active CodeRabbit threads (user said "multiple prs need fixing" — only 556859 checked so far; sibling PRs 556857/556858/556860+ may have same/related comments to reply/resolve)
- [ ] Report to user; append fix note to daily notes
- [ ] Cleanup scratch scripts build_stack.py / build_stack.js / fix_stack.js after round complete
</work_done>

<technical_details>
**The fix (core knowledge):** Correct structure per master's `step/documentation-tab.ts`: Add action `{name:'Add', id:'873fb047-…', type: ComponentType.Action, descendants:[Note, Media link, Attachment]}`; the other 8 actions (Open file ×2, Edit ×3, Delete ×3) stay as Section-level siblings. In our revenue version Add's GUID = `873fb047-932d-42e3-8560-a848458d07e0`, children: Note `6ac9164f-7127-45d1-8e61-449d1180df78`, Media link `a63db6d1-9214-4c40-9628-f39f7f433ed3`, Attachment `0a14e9b9-617c-49ef-bdc3-b12e9e3a9057`.

**fix_stack.js state model:** state 2–4 = Add + first (state−1) nested children; state 5–12 = Add(all 3 children) + first (state−4) of SECTION_ACTIONS [Open file note and media link `e40bf47f`, Open file attachment `39d30b37`, Edit note `76b08492`, Edit media link `3d614de7`, Edit attachment `2c9725bc`, Delete note `0398a249`, Delete media link `946450ee`, Delete attachment `6db086bd`]. Rebuild starts `git checkout users/akshat/WL-doc-add` then `git checkout -B` each successor. Test branch rebuilt from master with full content + page registration (import after detailsTab import; `documentationTab,` after `detailsTab,` in descendants — regex `/(    detailsTab,\r?\n)(    recognitionTab,)/` with throw-guard).

**Environment/repo facts:** Scratch clone `C:\Users\Akshat.Dalmia\.copilot\chats\97af01dc-8bdc-4fce-99e0-afab32519010\wl-doc-tab` (blob:none, sparse access-resolver only). origin `https://blackbaud@dev.azure.com/blackbaud/Products/_git/skyux-spa-infinity`; repo GUID d50dc6ab-727e-4fa7-8691-0ad1f350e9ce; project GUID f565481a-7bc9-4083-95d5-4f953da6d499; master has MOVED to `9d0244ccb72b54f4abda354a41b2196304a59066` (was 32f008b1 when branches were built — fetch before rebuilding test branch? Script uses local `master` ref; acceptable since stacked PRs merge later via cherry-pick train, but consider `git fetch` first). Akshat ADO ID 050de5de-e3c5-6826-b2ef-18e424034959. **No Python — use Node.** CRLF gotcha: use `\r?\n` regexes. Commits: `git -c core.autocrlf=true commit` + Co-authored-by Copilot trailer. Local `C:\Projects\SkyUX\skyux-spa-infinity` is READ-ONLY reference.

**PR/branch/story map (merge order):** 1=556854/WL-documentation-tab/3968525 (dbc3cca), 2=556855/WL-documentation-section/3968526 (3751b0a), 3=556856/WL-doc-add/3968533 (06ca38f) — these 3 UNCHANGED; 4=556857/WL-doc-note/3968534, 5=556858/WL-doc-media-link/3968535, 6=556859/WL-doc-attachment/3968536, 7=556860/WL-doc-open-file-note-media-link/3968527, 8=556861/WL-doc-open-file-attachment/3968528, 9=556862/WL-doc-edit-note/3968537, 10=556863/WL-doc-edit-media-link/3968538, 11=556864/WL-doc-edit-attachment/3968539, 12=556865/WL-doc-delete-note/3968540, 13=556866/WL-doc-delete-media-link/3968541, 14=556867/WL-doc-delete-attachment/3968542 — these 11 get NEW commits (old SHAs bd1cf75/02fae6b/ff6944b/15128be/ec42afc/1cbaeac/d373cf9/d05612d/43d6e22/69f96c2/1ee5dfd obsolete after force-push).

**CodeRabbit thread:** PR 556859, thread ID 4655978, file `/src/app/shared/access-resolver/revenue/documentation-tab.ts` lines 12–32, status Active. Force-pushing fixed content should be accompanied by a reply + thread resolution. Approvals on PRs reset/persist rules: approvals persist through force-pushes (learned prior round) — but no approvals yet this round.

**Merge-train procedure (for later, checkpoint 031):** per PR in order: cherry-pick commit onto fresh origin/master → force-push with lease → autoComplete Squash + delete source → poll. ADO MCP intermittent TLS timeouts — retry once.
</technical_details>

<important_files>
- `C:\Users\Akshat.Dalmia\.copilot\chats\97af01dc-8bdc-4fce-99e0-afab32519010\fix_stack.js`
   - The corrective generator — rebuilds branches 4–14 (WL-doc-note … WL-doc-delete-attachment) from untouched `users/akshat/WL-doc-add`, with Note/Media link/Attachment nested in Add's descendants; also rebuilds `users/akshat/WL-documentation-all-test` from master. Ends with tip-vs-test diff check + commit count check. **Created but NOT yet run.**
- `wl-doc-tab\src\app\shared\access-resolver\revenue\documentation-tab.ts`
   - The allowlist file being fixed; current tip has flat 12-sibling structure (wrong)
- `C:\Projects\SkyUX\skyux-spa-infinity\src\app\shared\access-resolver\step\documentation-tab.ts`
   - READ-ONLY canonical precedent: Add at line 54 with descendants [Note, Media link, Attachment] at lines 57–73
- `C:\Users\Akshat.Dalmia\.copilot\chats\97af01dc-8bdc-4fce-99e0-afab32519010\build_stack.js` + `build_stack.py`
   - Original (now-superseded) generators — delete after round completes
- `~/.copilot/fractal/data/daily-notes/2026-07-23.md`
   - Has PR-creation log entry; needs follow-up entry about the structure fix
- `C:\Users\Akshat.Dalmia\.copilot\skills\allowlist-stories\SKILL.md`
   - Active skill governing this workflow; candidate update: document nested action-group pattern
</important_files>

<next_steps>
**IMMEDIATE (was about to do):**
1. Run `node fix_stack.js` from cwd; verify console output — 11 branch lines + test branch line, "DIFF tip vs test branch: EMPTY - OK", "Commits master..tip: 14". If page-file regex throws, inspect `revenue-transaction-page.ts` on master for drift.
2. Sanity-diff rebuilt `WL-doc-attachment` file content — Add block must contain nested descendants with all 3 children; also `git diff users/akshat/WL-doc-add users/akshat/WL-doc-note` should show ONLY the Note child added inside Add.
3. Force-push all 12 rebuilt refs: `git push --force-with-lease origin users/akshat/WL-doc-note users/akshat/WL-doc-media-link users/akshat/WL-doc-attachment users/akshat/WL-doc-open-file-note-media-link users/akshat/WL-doc-open-file-attachment users/akshat/WL-doc-edit-note users/akshat/WL-doc-edit-media-link users/akshat/WL-doc-edit-attachment users/akshat/WL-doc-delete-note users/akshat/WL-doc-delete-media-link users/akshat/WL-doc-delete-attachment users/akshat/WL-documentation-all-test`
4. Reply to CodeRabbit thread 4655978 on PR 556859 (fixed + nested per step/documentation-tab.ts precedent) and set thread status Fixed. Then scan all other 13 PRs (`ado-repo_list_pull_request_threads` status Active) for similar comments — user expects "multiple prs" addressed; reply/resolve any same-issue threads (esp. 556857, 556858, 556860–556867).
5. Report fix summary to user (which PRs changed, new commit SHAs); append daily-notes entry.

**LATER:** merge train after approvals (checkpoint 031 procedure); cleanup scratch scripts + test branches (`WL-documentation-all-test`, stale `WL-activity-all-test`); skill doc updates (stacked-branch exception, `users/akshat/` prefix, nested action-group pattern).
</next_steps>