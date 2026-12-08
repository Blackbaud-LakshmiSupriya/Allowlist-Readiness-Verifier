<overview>
Akshat is executing the **Named Recognition whitelist workflow** for feature 4015022 on skyux-spa-infinity: 3 stacked PRs (561477 Add, 561478 Edit, 561479 Delete) whitelisting action GUIDs in the Named recognition section of the Recognition tab on the Revenue Transaction Page. All 3 PRs were created yesterday (2026-08-13), got approvals, and he just said **"Merge all of them"** — the merge train is starting now. The proven cherry-pick merge train procedure (used successfully ×14 in July for the Documentation tab) governs this work, codified in the `pr-merge-train` skill.
</overview>

<history>
1. (Prior compacted context, July 2026) Documentation tab whitelist for feature 3968524: 14 stacked PRs all squash-merged via cherry-pick merge train; all 14 stories closed; created `pr-merge-train` skill with 3-strategy vote-reset handling.

2. User (2026-08-13): "Raise 3 PRs to whitelist the ids for the actions in feature 4015022, they go under revenue > recognition tab I think — check and let me know, then create 3 PRs"
   - Batch-fetched 7 children of feature 4015022; identified the 3 whitelist stories: 3968485 (Add, was Active), 3968486 (Edit, was Active), 3968487 (Delete, Resolved)
   - Fetched full descriptions → extracted action GUIDs: Add `35d0c5a0-12fd-4399-ae5d-717dfff9cef3`, Edit `37e30d69-0437-43e0-b26a-aaa449701e88`, Delete `955858ff-76c8-4f82-a987-3699e95d358d`
   - Verified on master: `recognition-tab.ts` exists, Named recognition section (`80456052-b7ee-41be-80af-da21663b9e42`) exists with empty `descendants: []`; grep confirmed no duplicate GUIDs in access-resolver → no `context.sectionId` needed; no allowed-features.ts changes needed
   - Confirmed with user: actions belong under Revenue > Recognition tab (his hunch was right); flagged that PRs must be stacked (same array in same file) and 2 stories were still Active

3. User: "They are resolved, I forgot to mark them"
   - Checked documentation-tab.ts Add group pattern → these are single flat actions (no group nesting needed, unlike July's Add dropdown)
   - Batch-updated: 3968485 & 3968486 → Resolved; all 3 titles renamed `Unfinished:` → `WL:`
   - Built 3 stacked branches in scratch clone from fresh master (3bb3606a): `users/akshat/WL-named-recognition-add` (commit 2ff67db0), `-edit` (c81ebff8, stacked on add), `-delete` (cb41827e, stacked on edit) — each adds one action to the Named recognition descendants array; pushed all 3
   - Created PRs 561477/561478/561479 (all target master, titled `WL: <Action> action in Named recognition (Recognition tab)`), linked work items 3968485/86/87 respectively
   - Logged to daily notes 2026-08-13.md; provided Slack approval message

4. User (2026-08-14): "Merge all of them"
   - Fetched all 3 PRs: **all approved** (Koruprolu Vinod, Lakshmi Supriya Yarramareddy, Praveen Kumar Yadavalli all vote 10 on all 3 PRs; required reviewer group INF SCS Contributors satisfied), all status Active, mergeStatus 3 (succeeded — no conflicts yet since none merged)
   - **Compaction hit before starting the merge train** — next step is to autocomplete PR 561477, then cherry-pick train 561478 and 561479
</history>

<work_done>
Completed (this task):
- [x] 3 whitelist stories verified, resolved, and renamed to `WL:` (3968485, 3968486, 3968487)
- [x] 3 stacked branches pushed: WL-named-recognition-add/edit/delete (tips: 2ff67db0, c81ebff8, cb41827e)
- [x] 3 PRs created + work items linked: 561477 (Add), 561478 (Edit), 561479 (Delete)
- [x] Daily notes 2026-08-13.md logged
- [x] Approvals verified on all 3 PRs (3 human reviewers vote 10 each; required group satisfied)

In progress — MERGE TRAIN (user said "Merge all of them"):
- [ ] PR 561477: set autocomplete (Squash, deleteSourceBranch: true, transitionWorkItems: false) — its base IS current master (3bb3606a) so no cherry-pick needed; poll `git ls-remote` for branch deletion
- [ ] PR 561478: after 561477 merges → fetch master → detach at origin/master → `git -c core.autocrlf=true cherry-pick c81ebff8` → `checkout -B users/akshat/WL-named-recognition-edit` → `push --force-with-lease` → autocomplete → poll deletion
- [ ] PR 561479: same with cherry-pick of cb41827e onto new master
- [ ] After all merged: verify recognition-tab.ts on master has all 3 actions; update daily notes 2026-08-14.md
- [ ] Likely follow-up: user may ask to close the 3 stories (Resolved → Closed)

Pending cleanup from July (user never confirmed):
- [ ] Delete remote branches `users/akshat/WL-documentation-all-test` + stale `users/akshat/WL-activity-all-test`
- [ ] Delete scratch scripts `build_stack.js`, `build_stack.py`, `fix_stack.js` in chats folder
</work_done>

<technical_details>
**PR details for merge train:**
- PR 561477 (Add): source tip 2ff67db0, target master, base 3bb3606a = current master → autocomplete directly, NO push needed (votes safe)
- PR 561478 (Edit): source tip c81ebff8 (parent 2ff67db0) → after 561477 merges, cherry-pick c81ebff8 onto new master, force-push
- PR 561479 (Delete): source tip cb41827e (parent c81ebff8) → cherry-pick onto master after 561478 merges
- All 3: status Active, mergeStatus 3, approvals vote 10 from Koruprolu Vinod, Lakshmi Supriya Yarramareddy, Praveen Kumar Yadavalli; required group [Products]\INF SCS Contributors satisfied
- CodeRabbit bot appended release-notes sections to PR descriptions (harmless)

**Proven merge-train procedure (×14 in July, in pr-merge-train skill):** per PR: `git fetch origin master` → `git checkout -q --detach origin/master` → `git -c core.autocrlf=true cherry-pick {branch-tip}` → `git checkout -B {branch}` → `git push --force-with-lease origin {branch}` → `ado-repo_update_pull_request` autoComplete: true, mergeStrategy: "Squash", deleteSourceBranch: true, transitionWorkItems: false → poll `git ls-remote origin {branch}` until gone (≤15s typical). TF401181 error = PR already merged/completed. **skyux-spa-infinity does NOT reset votes on source push** (verified ×14). Retargeting a PR DOES reset votes — never retarget.

**IDs:** Project Products `f565481a-7bc9-4083-95d5-4f953da6d499`; repo skyux-spa-infinity `d50dc6ab-727e-4fa7-8691-0ad1f350e9ce`. Feature 4015022. Stories: 3968485 (Add), 3968486 (Edit), 3968487 (Delete). Action GUIDs: Add `35d0c5a0-12fd-4399-ae5d-717dfff9cef3`, Edit `37e30d69-0437-43e0-b26a-aaa449701e88`, Delete `955858ff-76c8-4f82-a987-3699e95d358d`. Recognition tab `d5f7bbea-c37e-4149-9528-4f5fcbdffb8b`, Named recognition section `80456052-b7ee-41be-80af-da21663b9e42`.

**recognition-tab.ts final state (on delete branch):** Named recognition section descendants = [Add, Edit, Delete] flat actions in that order, standard `{ name, id, type: ComponentType.Action }` entries. No group nesting (unlike July's documentation Add dropdown which had nested Note/Media link/Attachment).

**Environment:** Scratch clone `C:\Users\Akshat.Dalmia\.copilot\chats\97af01dc-8bdc-4fce-99e0-afab32519010\wl-doc-tab` currently on branch users/akshat/WL-named-recognition-delete (tip cb41827e); origin/master = 3bb3606a locally. Local `C:\Projects\SkyUX\skyux-spa-infinity` is READ-ONLY. ADO MCP has intermittent TLS errors — retry once. Use `Select-Object -Last N` on git push output; `-q` flags to keep output small. Large MCP outputs get saved to temp files. `$env:ADO_PAT` not set. Today is 2026-08-14 — daily notes go to `2026-08-14.md` (may not exist yet; create with standard header if absent). Commits include Co-authored-by Copilot App trailer.

**Story states:** 3968485/86/87 all Resolved with WL: titles. User will likely want them Closed after merge (July pattern: `ado-wit_update_work_items_batch` → Closed, reason auto-sets "Acceptance tests pass").
</technical_details>

<important_files>
- `wl-doc-tab\src\app\shared\access-resolver\revenue\recognition-tab.ts` (scratch clone)
  - The only file changed across all 3 PRs; Named recognition section descendants array gets Add/Edit/Delete actions
  - Currently at delete-branch state (all 3 actions present)
- `C:\Users\Akshat.Dalmia\.copilot\skills\pr-merge-train\SKILL.md`
  - Governs the merge procedure — Strategy A (cherry-pick train) applies to this repo
- `C:\Users\Akshat.Dalmia\.copilot\skills\whitelist-stories\SKILL.md`
  - Governing skill for whitelist workflow (loaded)
- `~/.copilot/fractal/data/daily-notes/2026-08-14.md`
  - Today's notes — must log merge results here (create if missing)
- Scratch clone `C:\Users\Akshat.Dalmia\.copilot\chats\97af01dc-8bdc-4fce-99e0-afab32519010\wl-doc-tab`
  - Working repo for all git operations (fetch/cherry-pick/push)
</important_files>

<next_steps>
Execute the merge train immediately (user already said "Merge all of them", approvals verified):

1. **PR 561477 (Add)**: base is current master → `ado-repo_update_pull_request` with autoComplete: true, mergeStrategy: "Squash", deleteSourceBranch: true, transitionWorkItems: false. Poll `git ls-remote origin users/akshat/WL-named-recognition-add` until branch deleted (~15s).
2. **PR 561478 (Edit)**: `git fetch origin master` → `git checkout -q --detach origin/master` → `git -c core.autocrlf=true cherry-pick c81ebff8` → `git checkout -B users/akshat/WL-named-recognition-edit` → `git push --force-with-lease origin users/akshat/WL-named-recognition-edit` → autocomplete same params → poll deletion.
3. **PR 561479 (Delete)**: repeat with cherry-pick of cb41827e onto fresh master.
4. **Verify**: `git fetch origin master && git show origin/master:src/app/shared/access-resolver/revenue/recognition-tab.ts` — confirm all 3 actions present.
5. **Log** to daily notes 2026-08-14.md (create file if missing) + report merged PR list to user.
6. Offer to close stories 3968485/86/87 (Resolved → Closed) as in July pattern.
7. (Backlog) Cleanup: old test branches + scratch scripts from July.
</next_steps>