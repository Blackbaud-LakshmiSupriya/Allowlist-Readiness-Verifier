<overview>
Akshat is working feature **3968524 "Tab - Documentation"** (RevenueTransactionPage) through the whitelist-stories skill. Testing is DONE; 14 stories are Resolved with `WL:` titles; Set B (12 order-variant stories) already tagged `Deferred release`. The consolidated **test branch `users/akshat/WL-documentation-all-test` is pushed and user-approved** ("looks good let's begin the prs"). Active task: create **14 stacked branches + 14 PRs** (one per story) exactly like the previous Activity-tab round (PRs 555637–555643), then Slack approval message, then later a merge train.
</overview>

<history>
1. (Prior compacted context) Set A testing complete on auction donation record; Set B tagged `Deferred release`; 14 Resolved WL: stories identified (3968525–28, 3968533–42); all whitelist GUIDs extracted from story descriptions; 5 stories excluded (3968529–32 Notification group + 3968544, all reset to "Unfinished:"/New).

2. User asked for a consolidated test branch first, then individual PRs after his confirmation.
   - Read master versions of `revenue/activity-tab.ts`, `revenue-transaction-page.ts`, listed all access-resolver files
   - Grepped all 14 GUIDs across access-resolver → **zero matches** → no `context.sectionId` needed anywhere
   - Read `interaction/documentation-tab.ts` → naming precedent confirmed: 'Add', 'Note', 'Media link', 'Attachment', 'Open file note and media link', 'Open file attachment', 'Edit note/media link/attachment', 'Delete note/media link/attachment'
   - Read `.github/instructions/access-resolver.instructions.md` (leaf nodes omit `descendants`; duplicate-GUID context rule; register in page file)
   - Created scratch clone `wl-doc-tab` in cwd (blob:none, sparse-checkout `src/app/shared/access-resolver`), master @ `32f008b1`
   - Created branch `users/akshat/WL-documentation-all-test`; wrote new `revenue/documentation-tab.ts` (Tab → Section → 12 actions); registered `documentationTab` in `revenue-transaction-page.ts` (import + descendants, alphabetical after detailsTab); did NOT touch `allowed-features.ts`
   - Committed as `c374b0c` (2 files, 78 insertions) and pushed to origin
   - Gave user preview URL + test record link

3. User: **"looks good let's begin the prs"**
   - Re-read checkpoints 027 + 028 to recover exact previous-round procedure (branch stacking, PR creation params, description format, Slack message)
   - Compaction hit before creating stacked branches — NOTHING of the PR phase has been done yet
</history>

<work_done>
Completed:
- [x] Consolidated test branch `users/akshat/WL-documentation-all-test` pushed (commit `c374b0c` on master `32f008b1`) — **user approved**
- [x] Duplicate-GUID check: all 14 GUIDs unique in access-resolver → no `context` blocks needed
- [x] Naming precedent locked (matches `interaction/documentation-tab.ts`)
- [x] Procedure recovered from checkpoints 027/028

NOT started (immediate work):
- [ ] 14 stacked branches (base→tip) off master `32f008b1`
- [ ] 14 PRs targeting master, sequential creation (each references predecessor PR ID)
- [ ] Slack approval message
- [ ] Daily notes log (2026-07-23.md — file likely doesn't exist yet; 21st/22nd also missing)

Scratch clone lives at `C:\Users\Akshat.Dalmia\.copilot\chats\97af01dc-8bdc-4fce-99e0-afab32519010\wl-doc-tab` (currently on WL-documentation-all-test branch) — reuse it for building stacked branches.
</work_done>

<technical_details>
**The 14 stories → whitelist entries (file order in documentation-tab.ts = stacking order for actions):**

| # | Story | Entry name | GUID | Type |
|---|---|---|---|---|
| 1 | 3968525 | 'Documentation' (Tab) | a1e89906-890a-426a-9277-a7cb987e1a1a | Tab |
| 2 | 3968526 | 'Documentation' (Section) | 1d6d5998-fbe1-4213-9a05-5058852255ba | Section |
| 3 | 3968533 | 'Add' | 873fb047-932d-42e3-8560-a848458d07e0 | Action |
| 4 | 3968534 | 'Note' | 6ac9164f-7127-45d1-8e61-449d1180df78 | Action |
| 5 | 3968535 | 'Media link' | a63db6d1-9214-4c40-9628-f39f7f433ed3 | Action |
| 6 | 3968536 | 'Attachment' | 0a14e9b9-617c-49ef-bdc3-b12e9e3a9057 | Action |
| 7 | 3968527 | 'Open file note and media link' | e40bf47f-80d6-4a5c-9b66-9c51312785a3 | Action |
| 8 | 3968528 | 'Open file attachment' | 39d30b37-374a-40b6-b274-07d2ff927923 | Action |
| 9 | 3968537 | 'Edit note' | 76b08492-89b5-4fbe-8e71-dad4e4c15425 | Action |
| 10 | 3968538 | 'Edit media link' | 3d614de7-2cea-4ac7-aa41-c883ff3ac854 | Action |
| 11 | 3968539 | 'Edit attachment' | 2c9725bc-6e52-4772-b146-851a01c02a13 | Action |
| 12 | 3968540 | 'Delete note' | 0398a249-f522-4894-b4f0-395058324b6a | Action |
| 13 | 3968541 | 'Delete media link' | 946450ee-8d84-4454-911d-0fa00f6e6fdc | Action |
| 14 | 3968542 | 'Delete attachment' | 6db086bd-f9b7-4b3d-befc-6f1b64d94457 | Action |

**Stacked branch plan (each = previous + one entry; branch names `users/akshat/WL-doc-...`):**
1. Branch 1 (Tab, 3968525): create `revenue/documentation-tab.ts` with Tab node ONLY (no descendants key) + register import/descendants in `revenue-transaction-page.ts`. Suggested: `WL-doc-tab`
2. Branch 2 (Section, 3968526): add Section under Tab (with `descendants` on Tab now). `WL-doc-section`
3. Branches 3–14: add one action at a time in the file-order above → `WL-doc-add`, `WL-doc-note`, `WL-doc-media-link`, `WL-doc-attachment`, `WL-doc-open-file-note-media`, `WL-doc-open-file-attachment`, `WL-doc-edit-note`, `WL-doc-edit-media-link`, `WL-doc-edit-attachment`, `WL-doc-delete-note`, `WL-doc-delete-media-link`, `WL-doc-delete-attachment`
- Final tip content MUST equal the test branch content (`c374b0c`) — diff tip vs test branch to verify
- Each branch exactly 1 commit ahead of predecessor; all PRs target `refs/heads/master`; merge order 1→14
- Note: previous round used prefix `users/akshat/WL-<name>` (e.g. WL-activity-tab). Since `WL-documentation-all-test` exists, avoid collision — `WL-doc-*` or `WL-documentation-tab` both fine, but branch names feed preview URLs `pr-users-akshat-<branch-with-dashes>`

**PR creation pattern (proven, checkpoint 027/028):** `ado-repo_create_pull_request` with `project: "Products"`, `repositoryId: "skyux-spa-infinity"`, sourceRefName `refs/heads/users/akshat/WL-...`, targetRefName `refs/heads/master`, title `WL: <Entry> action in Documentation section (Revenue Transaction page)` (Tab/Section variants accordingly), `workItems: "<story-id>"` (verified this param DOES attach links), description with: whitelisted name/GUID/type, `**Story:** #<id>`, stacked warning `⚠️ **Stacked PR N/14** — merge AFTER PR !<pred-id> (<pred name>). Diff shows predecessor commits until it merges.` (PR 1: "merge FIRST"). Create sequentially to capture predecessor IDs.

**Merge-train procedure (for later, checkpoint 031):** per PR: cherry-pick original commit onto fresh origin/master → `git push --force-with-lease=<ref>:<exact-remote-SHA>` (SHA via ls-remote) → `ado-repo_update_pull_request` autoComplete Squash → poll master. Approvals persist through force-pushes.

**Slack message format:**
```
Hi everyone! 👋 Kindly approve these whitelisting PRs when you get a chance:
1. [PR Title](https://dev.azure.com/blackbaud/Products/_git/skyux-spa-infinity/pullrequest/<id>)
...
Thank you! 🙏
```

**Repo/env facts:** origin `https://blackbaud@dev.azure.com/blackbaud/Products/_git/skyux-spa-infinity`; master @ `32f008b18df143f540865bdb947be2895f97b35d`; repo GUID d50dc6ab-727e-4fa7-8691-0ad1f350e9ce; project GUID f565481a-7bc9-4083-95d5-4f953da6d499; Akshat ADO ID 050de5de-e3c5-6826-b2ef-18e424034959. Local `C:\Projects\SkyUX\skyux-spa-infinity` is READ-ONLY. ADO MCP intermittent TLS timeouts — retry once. Reviewer auto-added: [Products]\INF SCS Contributors. CodeRabbit + preview-build comments appear automatically on PRs (not actionable).

**Content rules applied:** `allowed-features.ts` untouched (revenueTransactionPage registration commented out on master — keep); leaf nodes omit `descendants` key; 2-space indent, single quotes, trailing commas; GUIDs lowercase; import + descendants entry alphabetical (documentationTab after detailsTab, before recognitionTab).

**Commit convention:** used `git -c core.autocrlf=true commit` with Co-authored-by Copilot trailer.

**Test URLs (for PR descriptions/user):** New UI auction donation record: `https://app.blackbaud.com/infinity/ecrm/pages/387f861b-6c03-486c-9ff5-9cc5bb7a5275/records/c0a8e73c-3767-44f0-9239-cd643ec204ff?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky&387f861b-6c03-486c-9ff5-9cc5bb7a5275-active-tab=a1e89906-890a-426a-9277-a7cb987e1a1a`; preview per branch `https://app.blackbaud.com/infinity?_sp.spa=pr-users-akshat-<branch-dashes>`. Section visible condition `=Not CBool(Page.Fields!ISORDER)`; Open-file/Edit/Delete split by DocumentationTypeCode 0/1/2; Edit actions are default double-click actions — worth noting in PR descriptions.
</technical_details>

<important_files>
- `C:\Users\Akshat.Dalmia\.copilot\chats\97af01dc-8bdc-4fce-99e0-afab32519010\wl-doc-tab\` — scratch clone (sparse: access-resolver only); currently on `users/akshat/WL-documentation-all-test`; build all stacked branches here
- `wl-doc-tab\src\app\shared\access-resolver\revenue\documentation-tab.ts` — NEW file (full 14-entry content on test branch); stacked branches recreate it incrementally
- `wl-doc-tab\src\app\shared\access-resolver\revenue\revenue-transaction-page.ts` — MODIFIED: `import { documentationTab } from './documentation-tab';` after detailsTab import + `documentationTab,` in descendants after `detailsTab,` (change belongs to Branch 1)
- `C:\Projects\SkyUX\skyux-spa-infinity\src\app\shared\access-resolver\interaction\documentation-tab.ts` (master, read-only) — naming precedent source
- `C:\Users\Akshat.Dalmia\.copilot\skills\whitelist-stories\SKILL.md` — active skill (PR + Slack steps remain); known doc gaps: stacked-branch exception, prefix is `users/akshat/`
- Session checkpoints 027/028/031 — full previous-round procedure (PR params, description format, merge train)
- `~/.copilot/fractal/data/daily-notes/2026-07-23.md` — needs creation + activity log entry
</important_files>

<next_steps>
**IMMEDIATE — build 14 stacked branches + PRs:**
1. In `wl-doc-tab` clone: from master `32f008b1`, create branch chain (14 branches, each +1 commit adding one entry in the order listed in technical_details). Efficient approach: script the file content per step in PowerShell or write file incrementally with edit tool, commit, branch off, repeat. Verify `git diff users/akshat/WL-documentation-all-test <tip>` is empty and `git log origin/master..<tip>` = 14 commits, then push all branches.
2. Create 14 PRs sequentially via `ado-repo_create_pull_request` (params + description format in technical_details), capturing each PR ID for the next description's predecessor reference. workItems param per story ID.
3. Spot-check work-item links (`includeWorkItemRefs: true`) on first + last PR.
4. Deliver summary table (story × branch × PR # × link) + ready-to-paste Slack approval message with merge-order warning.
5. Append to daily notes (create 2026-07-23.md if missing) — whitelist-stories log entry with all PR IDs.
6. Later (after approvals): merge train per checkpoint 031 procedure; then optionally delete test branches `WL-documentation-all-test` + stale `WL-activity-all-test` (never approved for deletion).

Outstanding/low priority: missing daily notes 2026-07-21/22; cleanup `fractal-test-attachment.txt` in cwd; skill doc updates (stacked-branch exception, branch prefix).
</next_steps>