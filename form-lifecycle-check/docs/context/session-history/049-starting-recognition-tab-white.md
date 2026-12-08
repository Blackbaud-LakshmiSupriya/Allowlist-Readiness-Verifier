<overview>
Akshat's session spans the completed **Documentation tab allowlist workflow** (14 PRs merged, 14 stories closed) and now a **NEW task just starting**: allowlisting action IDs for feature **4015022** ("Revenue Transaction Page - Recognition tab - Named recognition subtab - Add a naming opportunity recognition / Edit / Delete") via **3 PRs**. He asked me to verify the actions go under Revenue > Recognition tab, confirm with him, then create the 3 PRs. The allowlist-stories skill is loaded and governs the procedure.
</overview>

<history>
1. (Prior compacted context) Documentation tab allowlist for feature 3968524: 14 stacked PRs (556854–556867) all squash-merged to master via cherry-pick merge train; master tip 7f127ac; `documentation-tab.ts` verified byte-identical to approved test branch; solicitorsTab on master confirmed from another dev's PR 556838 (intact, not a problem). Daily notes updated.

2. User: "Mark all stories to closed"
   - Batch-fetched all 14 stories → all were `Resolved` with `WL:` titles
   - `ado-wit_update_work_items_batch` set all 14 to `Closed` (3968525, 3968526, 3968527, 3968528, 3968533–3968542) — all returned 200, reason auto-set "Acceptance tests pass"
   - Logged to daily notes 2026-07-23.md

3. User: "Create a skill that does this train of PRs non-conflicting, but think about vote reset on branches"
   - Attempted live policy check via REST (`$env:ADO_PAT` not set — documented API pattern instead)
   - Created `C:\Users\Akshat.Dalmia\.copilot\skills\pr-merge-train\SKILL.md` with 3-strategy design:
     - **Strategy A** — cherry-pick train (votes survive push; proven ×14 on this repo)
     - **Strategy B** — no-push cumulative stack (for `resetOnSourcePush: true` repos; all PRs target master, merge = autocomplete in order, zero pushes so votes never reset)
     - **Strategy C** — re-approval fallback (cherry-pick + per-PR re-approval ping; suggest rebuilding as B when N > 3)
   - Phase 0 policy detection via `git/policy/configurations` API + empirical fallback (test force-push one approved PR)
   - Logged to daily notes

4. User (2026-08-13, ~3 weeks later): "Raise 3 PRs to allowlist the ids for the actions present in feature 4015022, they go under revenue > recognition tab I think — check it and let me know. If it seems right create 3 PRs"
   - Loaded allowlist-stories skill
   - Fetched feature 4015022 (first call failed with TLS error, retry succeeded)
   - Feature: "Revenue Transaction Page - Recognition tab - Named recognition subtab - Add a naming opportunity recognition/ Edit/ Delete", assigned to Akshat, state Execution, tags "Revenue; September", parent 4072163
   - Child work items found: **4017785, 4017786, 4010022, 3968485, 3968486, 3968487, 4087130** (7 children)
   - **Compaction hit before fetching the children** — next step is to fetch them, identify the 3 allowlist-relevant stories/actions, extract GUIDs, and confirm the Recognition tab structure
</history>

<work_done>
Completed:
- [x] All 14 Documentation tab stories closed (Resolved → Closed, "Acceptance tests pass")
- [x] Created skill `~/.copilot/skills/pr-merge-train/SKILL.md` (trigger `#merge-train`)
- [x] Daily notes 2026-07-23.md updated (merge train completion, stories closed, skill created)
- [x] Feature 4015022 fetched — children IDs identified

In progress (current task):
- [ ] Fetch child work items 4017785, 4017786, 4010022, 3968485, 3968486, 3968487, 4087130 (batch fetch with State/Title/Description/AssignedTo)
- [ ] Identify which are the allowlist stories (likely 3 for Add/Edit/Delete "naming opportunity recognition" actions) — check states (need Resolved or user-confirmed-done)
- [ ] Extract action GUIDs from story descriptions
- [ ] Verify target location in code: Revenue > Recognition tab — check `wl-doc-tab` scratch clone or local read-only repo for `src/app/shared/access-resolver/revenue/recognition-tab.ts` (or similar) — does the Recognition tab / Named recognition subtab already exist?
- [ ] Report findings to user for confirmation
- [ ] Create 3 branches + 3 PRs per allowlist-stories skill

Pending cleanup from previous task (user never confirmed):
- [ ] Delete remote branches `users/akshat/WL-documentation-all-test` + stale `users/akshat/WL-activity-all-test`
- [ ] Delete scratch scripts `build_stack.js`, `build_stack.py`, `fix_stack.js` in chats folder
</work_done>

<technical_details>
**Feature 4015022 facts:** Title "Revenue Transaction Page - Recognition tab - Named recognition subtab - Add a naming opportunity recognition/ Edit/ Delete"; assigned Akshat; state Execution; iteration Products\2026\Block 6; parent 4072163; 3 "Fixed in Commit" artifact links (commits 91ce173, fc470b0, c5f2c1b on repo 8d9f789f-008c-4ec3-82c6-1b47606f8afb — note: this repo GUID is NOT skyux-spa-infinity's d50dc6ab…, likely a different repo, worth checking). Children: 4017785, 4017786, 4010022, 3968485, 3968486, 3968487, 4087130. The 3 PRs likely map to Add / Edit / Delete actions.

**Allowlist-stories skill essentials (loaded):** branches `users/akshat/WL-<kebab>` from clean master; one branch per group; NEVER stack unless dependent (then stack in order); check duplicate GUIDs across all access-resolver files → add `context: { sectionId: '<GUID>' }` if found elsewhere; if section GUID exists in file, ADD to its descendants (no dup section); new pages/functional areas in `allowed-features.ts` stay COMMENTED OUT; PR title `WL: <description>`; link work items via `ado-wit_link_work_item_to_pull_request`; generate Slack approval message. Project GUID f565481a-7bc9-4083-95d5-4f953da6d499, repo skyux-spa-infinity GUID d50dc6ab-727e-4fa7-8691-0ad1f350e9ce.

**Access-resolver file layout (from July work):** `src/app/shared/access-resolver/revenue/revenue-transaction-page.ts` registers tabs (activityTab, detailsTab, documentationTab, recognitionTab, solicitorsTab, summarySectionProfile — recognitionTab ALREADY EXISTS as of July). Tab files live in `src/app/shared/access-resolver/revenue/`. So the Recognition tab file exists — new actions likely get added to `recognition-tab.ts` (verify exact filename), possibly under a "Named recognition" subtab/section.

**Merge-train procedure (proven, now codified in pr-merge-train skill):** per PR: fetch master → detach → `git -c core.autocrlf=true cherry-pick {tip}` → `checkout -B` branch → `push --force-with-lease` → autocomplete (Squash, deleteSourceBranch, transitionWorkItems:false) → poll `git ls-remote` for branch deletion (≤15s). TF401181 = already merged. skyux-spa-infinity master does NOT reset votes on push (verified ×14). Retargeting a PR DOES reset votes.

**Environment:** Scratch clone `C:\Users\Akshat.Dalmia\.copilot\chats\97af01dc-8bdc-4fce-99e0-afab32519010\wl-doc-tab` (skyux-spa-infinity, ~3 weeks stale, HEAD on deleted branch ref users/akshat/WL-doc-delete-attachment) — reusable after `git fetch origin master`. Local `C:\Projects\SkyUX\skyux-spa-infinity` is READ-ONLY. ADO MCP intermittent TLS errors — retry once. No Python; use Node for scripts. CRLF: use `\r?\n` regexes, `-c core.autocrlf=true`. `$env:ADO_PAT` not set in shell sessions. Today is 2026-08-13 — daily notes go to `2026-08-13.md` now.

**Resolve-story skill (loaded earlier):** comment format dash-bullet HTML ending `OUTCOME: PASS`; close task WITHOUT touching RemainingWork; title `Unfinished:` → `WL:`; story → Resolved. May be needed after this allowlist round.
</technical_details>

<important_files>
- `C:\Users\Akshat.Dalmia\.copilot\skills\allowlist-stories\SKILL.md` — governing skill for current task (loaded; full text in context)
- `C:\Users\Akshat.Dalmia\.copilot\skills\pr-merge-train\SKILL.md` — NEW skill created this session; 3-strategy merge train with vote-reset handling
- `wl-doc-tab\` scratch clone (in chats dir) — reusable for the new branches; needs fetch; check `src/app/shared/access-resolver/revenue/` for recognition tab file
- `src/app/shared/access-resolver/revenue/revenue-transaction-page.ts` — already registers recognitionTab; may need no changes if tab/subtab exist
- `~/.copilot/fractal/data/daily-notes/2026-08-13.md` — today's notes (not yet created/checked)
- Scratch scripts `build_stack.js`, `build_stack.py`, `fix_stack.js` in chats folder — pending deletion
</important_files>

<next_steps>
1. **Batch-fetch children** of 4015022: `ado-wit_get_work_items_batch_by_ids` ids [4017785, 4017786, 4010022, 3968485, 3968486, 3968487, 4087130] with fields System.Id, System.Title, System.State, System.WorkItemType, System.AssignedTo — identify the 3 allowlist-relevant action stories (Add/Edit/Delete naming opportunity recognition) and check their descriptions for action GUIDs + hierarchy (Tab: Recognition > Section/Subtab: Named recognition).
2. **Verify code structure**: in scratch clone (`git fetch origin master` first) or read-only local repo, inspect `src/app/shared/access-resolver/revenue/` — find recognition tab file, check if "Named recognition" subtab/section GUID exists, search for duplicate action GUIDs across access-resolver files.
3. **Report to user**: confirm the actions belong under Revenue > Recognition tab (as he suspects) + proposed 3-PR grouping (likely Add / Edit / Delete, one per PR). Wait for confirmation.
4. **Create 3 branches + PRs** per allowlist-stories skill: from clean master (or stacked if same-file dependent — note the July pattern was stacked for same-file edits), title `WL: ...`, link work items, generate Slack message.
5. Log to daily notes `2026-08-13.md`.
6. (Backlog) Offer cleanup: delete remote test branches + scratch scripts from July work.
</next_steps>