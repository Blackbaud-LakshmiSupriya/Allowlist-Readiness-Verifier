<overview>
Akshat is working feature **3968524 "Tab - Documentation"** (RevenueTransactionPage) through the whitelist-stories flow. Testing is DONE and 14 stories are Resolved with `WL:` titles. Set B (12 order-variant stories) was already tagged `Deferred release`. Current active task: **whitelist the 14 Resolved stories into `skyux-spa-infinity` access-resolver** — user explicitly wants (1) FIRST a single consolidated **test branch containing ALL changes** that he will verify, then (2) after his confirmation, individual conflict-free stacked PRs like the previous Activity-tab round (PRs 555637–555643). All story GUIDs have just been fetched; no code/branches created yet.
</overview>

<history>
1. (Prior compacted context) Set A testing on auction donation record `c0a8e73c-3767-44f0-9239-cd643ec204ff` completed through notification Edit/Delete; Set B (order stories) proven untestable in 5740ux.

2. User: "Mark them with the existing tag called deferred release: 3968543 3968545–3968555 (12 IDs)"
   - Verified exact tag casing via WIQL + sample item 3892705 → tag is **`Deferred release`**
   - Batch-fetched current tags on all 12 (all had `Documentation; RevenueTransactionPage`)
   - Single `ado-wit_update_work_items_batch` Replace on System.Tags with combined string → all 12 HTTP 200, verified final tags `Deferred release; Documentation; RevenueTransactionPage`
   - Reported summary table ✅

3. User: "we shall test later i've finished that part... I want multiple PRs like we did before with the whitelisting skill for all the resolved ones conflict free. First create a test branch with all the ids, I shall check that, then we start the individual ones once I confirm."
   - Re-read `whitelist-stories/SKILL.md`
   - Batch-fetched states of 3968525–3968542 + 3968544: **14 Resolved WL: stories** (3968525–28, 3968533–42); **excluded**: Notification group 3968529/30/31/32 still "Unfinished:"/New, and 3968544 reset to "Unfinished:"/New
   - Read checkpoints 028 + 031 for the proven Activity-tab stacked-PR + merge-train procedure
   - Fetched all 14 story descriptions → extracted every component GUID (see technical details)
   - Checked local repo: `C:\Projects\SkyUX\skyux-spa-infinity` on master @ 32f008b1 (= origin/master) — READ-ONLY, must use scratch clone
   - Compaction hit before creating the test branch
</history>

<work_done>
Completed this segment:
- [x] Tagged 12 Set B stories (3968543, 3968545–3968555) with `Deferred release` — verified, all 200
- [x] Confirmed the 14 Resolved WL: stories for whitelisting; identified 5 excluded stories (3968529–32, 3968544)
- [x] Extracted all whitelist GUIDs/names from the 14 story descriptions (complete matrix below)
- [x] Recovered prior branch/PR/merge-train procedure from checkpoints 028/031

NOT started:
- [ ] Consolidated test branch with all 14 whitelist entries (IMMEDIATE next action)
- [ ] After user confirms: 14 individual stacked branches/PRs
- [ ] Set A leftovers: delete 3 test rows in UI (user said "test later — I've finished that part", so likely obsolete), classic parity, Excel report, daily notes backfill (2026-07-21/22/23 missing)
</work_done>

<technical_details>
**Whitelist entry matrix (14 stories, all GUIDs verified from descriptions):**

| Story | Type | name | id (GUID) |
|---|---|---|---|
| 3968525 | Tab | 'Documentation' | a1e89906-890a-426a-9277-a7cb987e1a1a |
| 3968526 | Section | 'Documentation' | 1d6d5998-fbe1-4213-9a05-5058852255ba |
| 3968527 | Action | Open file (TC 0/1 → note & media link) | e40bf47f-80d6-4a5c-9b66-9c51312785a3 |
| 3968528 | Action | Open file (TC 2 → attachment) | 39d30b37-374a-40b6-b274-07d2ff927923 |
| 3968533 | Action (group) | 'Add' | 873fb047-932d-42e3-8560-a848458d07e0 |
| 3968534 | Action | 'Note' (Add sub) | 6ac9164f-7127-45d1-8e61-449d1180df78 |
| 3968535 | Action | 'Media link' (Add sub) | a63db6d1-9214-4c40-9628-f39f7f433ed3 |
| 3968536 | Action | 'Attachment' (Add sub) | 0a14e9b9-617c-49ef-bdc3-b12e9e3a9057 |
| 3968537 | Action | 'Edit' TC0 | 76b08492-89b5-4fbe-8e71-dad4e4c15425 |
| 3968538 | Action | 'Edit' TC1 | 3d614de7-2cea-4ac7-aa41-c883ff3ac854 |
| 3968539 | Action | 'Edit' TC2 | 2c9725bc-6e52-4772-b146-851a01c02a13 |
| 3968540 | Action | 'Delete' TC0 | 0398a249-f522-4894-b4f0-395058324b6a |
| 3968541 | Action | 'Delete' TC1 | 946450ee-8d84-4454-911d-0fa00f6e6fdc |
| 3968542 | Action | 'Delete' TC2 | 6db086bd-f9b7-4b3d-befc-6f1b64d94457 |

**Skill rules that apply (from whitelist-stories SKILL.md):**
- Naming: `'Open file note and media link'` (3968527) vs `'Open file attachment'` (3968528); duplicate names in same section need differentiation — 3 Edits and 3 Deletes will need distinct names (e.g. 'Edit note'/'Edit media link'/'Edit attachment', 'Delete note'/'Delete media link'/'Delete attachment') — **match the Activity-tab/constituent documentation-tab precedent; check existing constituent/documentation-tab.ts for naming pattern before writing**
- Search ALL access-resolver files for each action GUID; if found elsewhere add `context: { sectionId: '1d6d5998-fbe1-4213-9a05-5058852255ba' }` (these GUIDs may exist in constituent documentation-tab since Note/Media/Attachment forms are global)
- New tab file: `src/app/shared/access-resolver/revenue/documentation-tab.ts`; register in `revenue-transaction-page.ts` (already exists on master from Activity work, registration in allowed-features.ts is COMMENTED OUT — keep it that way)
- Branch prefix `users/akshat/WL-...`; stacked branches OK for dependent nested changes (Tab→Section→Actions same file), each PR 1 commit, merge in order
- Previous round: 7 stacked PRs 555637–555643, test branch `users/akshat/WL-activity-all-test` (still on origin, obsolete, user never approved deletion)

**Merge-train procedure (proven, checkpoint 031):** per PR: cherry-pick original commit onto fresh origin/master → `git push --force-with-lease=<ref>:<exact-remote-SHA>` (get SHA via ls-remote) → `ado-repo_update_pull_request` autoComplete Squash → poll master. Approvals persist through force-pushes in this repo.

**Repo state:** local `C:\Projects\SkyUX\skyux-spa-infinity` on master @ 32f008b18df143f540865bdb947be2895f97b35d (matches origin) — READ-ONLY from this session; use a scratch clone (blob:none) in cwd for branch work, like the merge train did. Repo GUID d50dc6ab-727e-4fa7-8691-0ad1f350e9ce; project GUID f565481a-7bc9-4083-95d5-4f953da6d499; Akshat ADO ID 050de5de-e3c5-6826-b2ef-18e424034959. PR URL format `https://dev.azure.com/blackbaud/Products/_git/skyux-spa-infinity/pullrequest/<id>`.

**Set B tag work:** exact tag = `Deferred release` (capital D, lowercase r). `ado-wit_update_work_items_batch` output >20KB → saved to temp file; parse with ConvertFrom-Json.

**ADO quirks:** intermittent TLS timeouts — retry once; batch update returns per-item HTTP codes in `.value[].code`.

**Test env (for user's verification of test branch):** New UI `https://app.blackbaud.com/infinity/ecrm/pages/387f861b-6c03-486c-9ff5-9cc5bb7a5275/records/c0a8e73c-3767-44f0-9239-cd643ec204ff?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky&387f861b-6c03-486c-9ff5-9cc5bb7a5275-active-tab=a1e89906-890a-426a-9277-a7cb987e1a1a` (auction donation, non-order). Preview builds: `https://app.blackbaud.com/infinity?_sp.spa=pr-users-akshat-WL-<branch-suffix>` per PR.

**Visible conditions worth noting in PR descriptions:** Section visible `=Not CBool(Page.Fields!ISORDER)`; Open-file/Edit/Delete visible per DocumentationTypeCode 0/1/2; Edit actions are default (double-click) actions.
</technical_details>

<important_files>
- `C:\Projects\SkyUX\skyux-spa-infinity\src\app\shared\access-resolver\revenue\activity-tab.ts` (master)
  - Pattern reference from previous round — Tab→Section→Actions structure to mirror for documentation-tab.ts
- `C:\Projects\SkyUX\skyux-spa-infinity\src\app\shared\access-resolver\revenue\revenue-transaction-page.ts` (master)
  - Must register the new Documentation tab import here
- `C:\Projects\SkyUX\skyux-spa-infinity\src\app\shared\access-resolver\constituent\documentation-tab.ts` (master)
  - Likely contains the SAME action GUIDs (global Note/Media/Attachment forms) → context.sectionId rule + naming precedent
- `C:\Projects\SkyUX\skyux-spa-infinity\src\app\shared\access-resolver\allowed-features.ts` (master)
  - revenueTransactionPage registration COMMENTED OUT — do not uncomment
- `C:\Users\Akshat.Dalmia\.copilot\skills\whitelist-stories\SKILL.md`
  - Active skill driving this work (naming, duplicates, stacking, branch prefix rules)
- `.github/instructions/access-resolver.instructions.md` (in skyux-spa-infinity)
  - MUST read before making changes (skill Step 4 requirement)
- Session checkpoints 028 & 031 — full prior-round procedure (PR creation params, merge train)
- `doc-section-actions-note-with-annotation.json` + `doc-section-actions-note.json` + `fractal-test-attachment.txt` (cwd) — test evidence; txt file marked for cleanup
- `~/.copilot/fractal/data/daily-notes/` — 2026-07-21/22/23.md all missing (backlog)
</important_files>

<next_steps>
**IMMEDIATE — build consolidated test branch:**
1. Create scratch clone of skyux-spa-infinity (blob:none) in cwd (local checkout is read-only)
2. Read `.github/instructions/access-resolver.instructions.md` + existing `constituent/documentation-tab.ts` (naming precedent + GUID duplicate check) + `revenue/activity-tab.ts` + `revenue-transaction-page.ts`
3. Grep all access-resolver files for each of the 12 action GUIDs → apply `context: { sectionId: '1d6d5998-...' }` where duplicated
4. Write `revenue/documentation-tab.ts` with full hierarchy (Tab a1e89906 → Section 1d6d5998 → 12 actions with differentiated names), register tab in `revenue-transaction-page.ts` (keep allowed-features.ts registration commented)
5. Push single branch e.g. `users/akshat/WL-documentation-all-test` to origin; give user checkout instructions + test URL
6. **WAIT for user confirmation** of the test branch
7. Then: split into stacked branches (Tab → Section → one per action/group following previous round's granularity — likely ~14 PRs, or grouped like before; confirm grouping with user), create PRs with work-item links, Slack approval message
8. Log to daily notes (create 2026-07-23.md)

Outstanding/low priority: delete obsolete `users/akshat/WL-activity-all-test` origin branch (never approved); Set A cleanup items (3 test rows in grid may still exist — user said he finished testing himself); missing daily notes 21st/22nd; cleanup fractal-test-attachment.txt copies.
</next_steps>