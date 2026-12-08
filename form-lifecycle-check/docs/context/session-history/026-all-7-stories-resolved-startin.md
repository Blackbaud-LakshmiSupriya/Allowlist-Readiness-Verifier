<overview>
Akshat has been verifying and closing out ADO "Unfinished" UI Model stories under feature 3968343 ("Tab - Activity" on RevenueTransactionPage). All 7 child stories are now Resolved via the codified `resolve-story` skill. The current active task is Part B: using the `allowlist-stories` skill to raise **7 separate PRs** (one per story) in `skyux-spa-infinity` for the actual allowlist code changes, with the explicit user requirement that the PRs must not conflict with each other.
</overview>

<history>
1. (Prior compacted segments) Playwright MCP chosen for browser automation. All 7 child stories of feature 3968343 tested in both Classic UI (webshell) and New UI (SKY shell) per Akshat's Excel checklist; network-verified component IDs using a new $500 recurring gift. Created and refined the `resolve-story` skill (comment → close task → rename Unfinished:→WL: + Resolve → log). Resolved 3968349, 3968350, 3968348, 3968346, 3968347, 3968345 one at a time as the user confirmed each.

2. User: "Do that also" (referring to the last remaining story 3968344)
   - Loaded resolve-story skill; fetched story 3968344 "Unfinished: Tab - Activity" — the Tab component itself, ID `44111e42-8c9c-4d5a-b486-e8a23f5c06a5`, visible condition `=Page.Fields!ISRECURRINGGIFT`, child task 4048548 (Active, 3h)
   - Posted comment 5716941 (adapted for Tab: tab visible on recurring gift, hidden on non-RG, tab ID network-verified, both UIs, OUTCOME: PASS)
   - Closed task 4048548 (rev 4, CompletedWork=3)
   - Single update: title → "WL: Tab - Activity" + State=Resolved (rev 9)
   - Logged to daily notes; reported ALL 7 stories now resolved with full table
   - Offered to kick off the batch WL PR

3. User: "Alright use the allowlist skill and raise 7 different PRs making sure we don't get conflicts."
   - Loaded allowlist-stories skill (already in context)
   - Batch-fetched descriptions for 3968346–3968350 to extract allowlist blocks (all obtained — see technical details)
   - Globbed `src/app/shared/access-resolver/**/*.ts` in local repo → **No files matched** (needs re-check with different path/pattern)
   - Read `.github/instructions/access-resolver.instructions.md` in full — file map, templates, rules captured
   - COMPACTION HIT HERE — no branches/PRs created yet, no session created yet
</history>

<work_done>
ADO mutations this segment (all successful):
- [x] Story 3968344 (Tab - Activity): comment 5716941, task 4048548 closed (3h), title → "WL: Tab - Activity", Resolved rev 9, daily notes logged
- [x] Feature 3968343: ALL 7 stories now Resolved+WL (3968344–3968350)

Files modified:
- `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-17.md` — appended resolve entries for 3968345 and 3968344 (all 7 now logged)

In-progress (Part B — allowlist PRs):
- [x] Fetched all 5 action story descriptions with allowlist TypeScript blocks
- [x] Read access-resolver instructions
- [ ] Glob for access-resolver files returned nothing — MUST verify repo structure (try `glob pattern: "**/access-resolver/**"` or check path exists; the instructions file exists so repo path is right, maybe the src path differs)
- [ ] Check for duplicate action GUIDs across access-resolver files
- [ ] Decide/confirm stacked-branch strategy for 7 conflict-free PRs
- [ ] Create project session for code changes (local repo is READ-ONLY to this chat session)
- [ ] Create 7 PRs via ADO MCP + link work items + Slack message
</work_done>

<technical_details>
**All 7 allowlist entries (from story descriptions, ready to copy):**
- 3968344 Tab: `name: 'Activity', id: '44111e42-8c9c-4d5a-b486-e8a23f5c06a5', type: ComponentType.Tab`
- 3968345 Section: `name: 'Activity', id: '37062b93-d5a3-478c-a29a-87374cf95053', type: ComponentType.Section`
- 3968346 Action: `name: 'Skip installment', id: '3ee25901-c599-4966-bef2-d6f984c58441'`
- 3968347 Action: `name: 'Undo skip', id: '3a26b723-9e92-4ae2-8290-8358db1e2c6b'`
- 3968348 Action: `name: 'Write-off installments', id: 'da65f5ef-c801-449c-a397-b9891f40069e'`
- 3968349 Action: `name: 'Add a write-off', id: '8e8601d4-c6df-44cc-b46b-53376865ffe3'`
- 3968350 Action: `name: 'Manage write-offs', id: '149212a5-aab9-4753-87bb-1c3a42db21dc'`
Hierarchy: Tab Activity → Section Activity → 5 actions. All tagged RevenueTransactionPage (pageId `387f861b-6c03-486c-9ff5-9cc5bb7a5275`).

**Access-resolver rules (from `.github/instructions/access-resolver.instructions.md`):**
- File map: `src/app/shared/access-resolver/` with `allowed-features.ts` (root tree), `component-type.ts`, `feature-definitions.ts`, `feature-filter.service.ts` (never edit), `constituent/` folder with per-tab files registered in `constituent-page.ts`
- NOTE: only a `constituent/` folder documented — RevenueTransactionPage likely needs a NEW page node (e.g. `revenue/` folder + revenue-transaction-page.ts registered in `allowed-features.ts`) — verify actual structure first
- Tab file template: export `camelCaseName + Tab` const with nested descendants; omit `descendants` key entirely for leaf nodes (never empty array)
- Duplicate action GUID rule: search all access-resolver files first; if GUID exists elsewhere, new entry needs `context: { sectionId: '<current-section-GUID>' }`
- GUIDs kept as provided (runtime lowercases)
- Verify with `npm test` (feature-filter.service.spec.ts)
- Register new tab: import + add to descendants before `// Add more tabs here...` comment, alphabetical imports

**Conflict-free 7-PR strategy (reasoned, not yet confirmed with user):** All 7 entries touch the same nested structure, so independent branches from master WILL conflict. Chosen approach: **stacked branches** — branch1 (Tab file + registration) from master, branch2 (Section) from branch1, branch3–7 (one action each) each from the previous branch. All PRs target master; merge in order 1→7 = zero conflicts (each branch contains predecessors' commits). Diffs are cumulative until predecessors merge. Note: the allowlist-stories skill says "do NOT stack branches" but that rule is for independent groups; user explicitly wants 7 conflict-free PRs of dependent changes so stacking is the only way. Branch naming: `users/akshat.dalmia/WL-<kebab>`. PR title: `WL: <description>`.

**Glob failure to investigate:** `glob src/app/shared/access-resolver/**/*.ts` on `C:\Projects\SkyUX\skyux-spa-infinity` returned no matches even though `.github/instructions/access-resolver.instructions.md` exists in the same repo. Retry with `**/access-resolver/**` pattern or list `src` structure — the app path may differ (e.g. `projects/` layout).

**Repo access constraint:** local repo `C:\Projects\SkyUX\skyux-spa-infinity` is READ-ONLY from this chat session (no edits, no git state changes, no builds). Code changes require create_session with project_id `48842edc-73d1-4021-8e2e-224076533de3`. Project session gets its own worktree; it can create all 7 stacked branches sequentially and push. PRs can then be created from THIS session via `ado-repo_create_pull_request` (proven working) + `ado-wit_link_work_item_to_pull_request` per PR (needs projectId `f565481a-7bc9-4083-95d5-4f953da6d499`, repositoryId `d50dc6ab-727e-4fa7-8691-0ad1f350e9ce`).

**resolve-story skill facts (complete, for reference):** comment format = `<div><span>-</span><span> step</span></div>` lines + `<div><br></div>` + `<div>OUTCOME: PASS</div>`; close task with ONLY State=Closed + CompletedWork=OriginalEstimate (never touch RemainingWork — TF401320); story update = one call with title rename + State=Resolved; Reason auto-sets.

**Story/task/comment IDs this feature:** 3968344/task 4048548/comment 5716941; 3968345/4048545/5716939; 3968346; 3968347/4048544/5716908; 3968348; 3968349; 3968350. All 0.5 pts, parent 3968343, iteration B5S2 (Jul 06–19), area `Products\RDO\BBCRM\BBCRM UI\Fire Bolt`.

**Test record:** $500 RG `58B53EA7-3DE4-4AB8-9C60-8A9D9AF8A4A3` (Mark D. Adamson). Test env base: `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux`.

**Env:** date 2026-07-17 (Thu); tomorrow Friday = timesheet reminder; ADO MCP has intermittent TLS timeouts — retry once; Akshat ADO ID `050de5de-e3c5-6826-b2ef-18e424034959`, username `Akshat.Dalmia@blackbaud.me`.

**Slack message step (allowlist skill Step 7):** after PRs, output formatted approval-request message with numbered PR links.
</technical_details>

<important_files>
- `C:\Projects\SkyUX\skyux-spa-infinity\.github\instructions\access-resolver.instructions.md`
  - The authoritative allowlist workflow — templates, duplicate-GUID rule, registration steps (fully read; content captured in technical details)
- `C:\Projects\SkyUX\skyux-spa-infinity\src\app\shared\access-resolver\` (structure unverified — glob failed)
  - Target of all code changes; must find actual layout, whether a revenue/RevenueTransactionPage node exists, and check GUID duplicates
- `C:\Users\Akshat.Dalmia\.copilot\skills\allowlist-stories\SKILL.md`
  - Active skill driving Part B — branch/PR conventions, ADO IDs, checklist
- `C:\Users\Akshat.Dalmia\.copilot\skills\resolve-story\SKILL.md`
  - Completed workflow reference (all 7 stories done)
- `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-17.md`
  - Today's log — all 7 resolve entries present; PR activity should be appended here too
</important_files>

<next_steps>
Immediate (active task — 7 conflict-free allowlist PRs):
1. Re-explore repo structure: `glob **/access-resolver/**` on `C:\Projects\SkyUX\skyux-spa-infinity`, view `allowed-features.ts`, check if a revenue page node/folder exists, grep the 5 action GUIDs + tab/section GUIDs for duplicates across access-resolver files
2. Confirm plan with user (or proceed): 7 stacked branches → 7 PRs targeting master, merge order 1(Tab)→2(Section)→3–7(actions); each PR linked to its story
3. Create project session (project_id `48842edc-73d1-4021-8e2e-224076533de3`) with comprehensive kickoff prompt: exact file contents/edits per branch, stacked branch creation (`users/akshat.dalmia/WL-…` from previous branch), commit messages `WL <component> in Activity tab (RevenueTransactionPage)`, push all 7
4. After session pushes branches: create 7 PRs via `ado-repo_create_pull_request` (title `WL: …`, description with component name/GUID/type), link each story via `ado-wit_link_work_item_to_pull_request`
5. Generate Slack approval message with 7 PR links
6. Log to daily notes
</next_steps>