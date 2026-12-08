<overview>
Akshat's new task (2026-08-18): allowlist the **Add Spouse** and **Remove Spouse** forms he converted, in the skyux-spa-infinity access-resolver. Current phase is investigation — find where the actions belong in the access-resolver structure and report back before making changes. Prior sessions in this conversation completed the Named Recognition allowlist merge train (3 PRs merged, stories 3968485/86/87 commented + closed) and earlier the 14 Documentation-tab allowlist PRs.
</overview>

<history>
1. (Prior compacted context) July-Aug 2026: 14 Documentation tab WL PRs merged via cherry-pick merge train; `pr-merge-train` skill created/updated (exit-code-aware ls-remote polling). 2026-08-13/14: Named Recognition batch for feature 4015022 — 3 stacked PRs (561477 Add / 561478 Edit / 561479 Delete) merged to master (tip 902651d9), verified.

2. User: "add the testcases in the comments for all 3 then mark them closed" (completed this session):
   - Verified child Testing tasks 4084667/4084668/4084671 were already Closed (3h CompletedWork each)
   - Posted HTML test-case comments (OUTCOME: PASS) on 3968485 (Add, DataFormInstanceId 22b8eb84-0cc7-4e52-8367-12cf057a500e), 3968486 (Edit, 535aefb5-5ed1-4a6e-a705-3b8b7556b21b), 3968487 (Delete, RecordOperationId 4f7709ff-e4a1-4033-95f1-36b4340aa445)
   - Comment on 3968487 got malformed mid-call (truncated tool call rendered as markdown); fixed via `ado-wit_update_work_item_comment` on comment ID 5815696 with format Html
   - Batch-closed all 3 stories (reason "Acceptance tests pass"), appended entry to daily notes 2026-08-14.md Agent Activity Log

3. User (2026-08-18, current active request): "allowlist the add and remove spouse forms that I worked on — find where it is to be put within infinity and come back to me"
   - ADO text search for "spouse" assigned to me returned 0; WIQL title-contains query found stories **4009914** (Add Spouse) and **4002927** (Remove Spouse), both Closed
   - Fetched details: Add Spouse launched from "Add spouse" item under **Tasks action group on Constituent page**; Remove Spouse repro-steps field confirms "Constituent Page > Tasks (Action Group) > Remove Spouse (Action Group Item)"
   - Grepped access-resolver: found existing Tasks group in `constituent/constituent-page.ts` (line 53-79) with 4 allowlisted actions; also found unrelated spouse mentions in contact-information-page/ and marriage-options/ folders
   - skyux-mcp-server catalog tools are BROKEN (better-sqlite3 NODE_MODULE_VERSION mismatch) — fell back to planning direct grep of `C:\Projects\Infinity\DEV\MAIN` for the classic spec GUIDs
   - Compaction hit before finding the actual Add/Remove Spouse action GUIDs in the Infinity page spec XML
</history>

<work_done>
Completed this session:
- [x] Test-case comments posted on 3968485/86/87 (3968487's was fixed via comment update after a malformed call)
- [x] All 3 Named Recognition stories Closed; daily notes 2026-08-14.md updated
- [x] Identified spouse form stories: 4009914 (Add Spouse) + 4002927 (Remove Spouse)
- [x] Confirmed BOTH actions live under: Constituent page → Tasks action group
- [x] Located target allowlist file: `src/app/shared/access-resolver/constituent/constituent-page.ts` — Tasks group already exists (id 6459A910-09AE-44BD-9240-31D2EBBAFA7C) with 4 existing actions

IN PROGRESS (current task):
- [ ] Find the "Add spouse" and "Remove spouse" **action GUIDs** from the classic Constituent page spec XML in `C:\Projects\Infinity\DEV\MAIN` (grep for caption "Add spouse"/"Remove spouse" in ConstituentPage spec, likely under Blackbaud.AppFx.Constituent.Catalog)
- [ ] Check GUIDs for duplicates across access-resolver files (context.sectionId rule)
- [ ] Report findings to user BEFORE making changes (user said "come back to me")
- [ ] Then (after confirmation): create WL branch(es), PR(s), link work items — per allowlist-stories skill

Backlog: delete remote branches users/akshat/WL-documentation-all-test + WL-activity-all-test; delete scratch scripts build_stack.js/py, fix_stack.js in chats folder; skyux-mcp-server needs `npm rebuild better-sqlite3`.
</work_done>

<technical_details>
**Spouse story details:**
- **4009914 — Add Spouse** (Closed, B5S2, parent feature **3969087**): Launched by "Add spouse" action group item under **Tasks** action group on Constituent page. Spec: `Blackbaud.AppFx.Constituent.Catalog\ConstituentSpouse.Add.2.xml`, spec name "Constituent Spouse Add Form 2", **DataFormInstanceID 8D7B818D-BA39-489D-82BF-B5E241A3ABD0**, form header "Add a spouse", record type Relationship, security folder Constituent\Relationship.
- **4002927 — Remove Spouse** (Closed, B5S1, parent feature **3968801**): Description field is just "Updated"; real details in ReproSteps field: "Create Remove Spouse form for Constituent Page > Tasks (Action Group) > Remove Spouse (Action Group Item)". Form path/DataFormInstanceID marked TBD in story — must find the action GUID (and possibly form ID) from the Infinity spec. Linked PRs: 551291 (skyux-spa-infinity) + 551292 (repo 81d4844a-6d06-4ac0-8070-fb3ac0403017, likely skyux-lib-uimodel). Note: title says "Convert Edit Form" but it's the Remove Spouse task form.
- Note: Add Spouse likely relates to marriage-options too — access-resolver already has a whole `marriage-options/` page folder (marriage-options-page.ts with 'Go to Spouse' task) which is the post-add marriage options screen, already allowlisted separately.

**Current Tasks group in constituent-page.ts (lines 53-79):** Constituent page id `88159265-2b7e-4c7b-82a2-119d01ecd40f`; Tasks action group id `6459A910-09AE-44BD-9240-31D2EBBAFA7C` with existing actions: Edit lookup ID (0D006EC3-9FE6-4016-BCFC-7AFE257CECCE), Dissolve household (7EA3FCD4-A5E8-4727-8857-D19025F682E4), Reinstate household (58C71B15-A3FB-4BD2-947F-C95EB89A809F), '[Formatted Caption - See XML]' (323E58F2-A4DB-4378-9E18-EC681D6BC9AE). New spouse actions get ADDED to this existing descendants array (no new section needed).

**Tooling gotchas:**
- skyux-mcp-server (catalog index) broken: better-sqlite3 compiled for NODE_MODULE_VERSION 115, runtime needs 137 — all find_elements/query_specs calls fail. Fallback: grep `C:\Projects\Infinity\DEV\MAIN` directly (only subfolder of DEV is MAIN). The Constituent page spec XML should contain `<Action>` elements with captions "Add spouse"/"Remove spouse" — search Blackbaud.AppFx.Constituent.Catalog for the page spec (page ID 88159265-2b7e-4c7b-82a2-119d01ecd40f) or grep for caption text.
- ADO full-text search (`ado-search_workitem`) missed the spouse stories; WIQL `[System.Title] CONTAINS 'spouse'` worked.
- Malformed tool call risk: a truncated add_work_item_comment call posts garbage with format=markdown; fix with update_work_item_comment (keeps same comment ID, sets format Html properly).

**Allowlist workflow rules (allowlist-stories skill, active):** read `.github/instructions/access-resolver.instructions.md` first; check every action GUID for duplicates across all access-resolver files (if exists elsewhere → add `context: { sectionId: ... }`); branches `users/akshat/WL-<kebab>` from clean master; local repo `C:\Projects\SkyUX\skyux-spa-infinity` is READ-ONLY — do actual changes in scratch clone `C:\Users\Akshat.Dalmia\.copilot\chats\97af01dc-8bdc-4fce-99e0-afab32519010\wl-doc-tab` (currently on stale branch users/akshat/WL-named-recognition-delete; needs checkout master + pull). PR titles `WL: ...`, link work items via ado-wit_link_work_item_to_pull_request. Merge later via pr-merge-train skill (autocomplete Squash, deleteSourceBranch, transitionWorkItems false; exit-code-aware ls-remote poll).

**Key IDs:** Project Products `f565481a-7bc9-4083-95d5-4f953da6d499`; repo skyux-spa-infinity `d50dc6ab-727e-4fa7-8691-0ad1f350e9ce`. Stories are already Closed — user may want them reopened/marked WL or new WL stories created; ASK when reporting back (prior batches renamed Resolved stories to `WL:` titles, but these are Closed form-conversion stories, different situation — likely separate WL stories or just PRs linked to these).

**Environment:** Today Monday 2026-08-18. Daily notes exist for 2026-08-18 (not yet read). ADO MCP has intermittent TLS errors — retry once.
</technical_details>

<important_files>
- `C:\Projects\SkyUX\skyux-spa-infinity\src\app\shared\access-resolver\constituent\constituent-page.ts` (READ-ONLY local; edit in scratch clone)
  - THE target file: Tasks action group (lines 53-79) where Add spouse + Remove spouse actions must be appended to descendants
- `C:\Projects\Infinity\DEV\MAIN` (legacy Infinity codebase)
  - Where to find the classic Constituent page spec XML with the Add/Remove Spouse action GUIDs; also `ConstituentSpouse.Add.2.xml` in Blackbaud.AppFx.Constituent.Catalog
- `C:\Users\Akshat.Dalmia\.copilot\chats\97af01dc-8bdc-4fce-99e0-afab32519010\wl-doc-tab`
  - Scratch clone for git work; on stale branch, needs master sync before branching
- `C:\Users\Akshat.Dalmia\.copilot\skills\allowlist-stories\SKILL.md`
  - Active skill governing the allowlist workflow (grouping, GUID duplicate rule, branch/PR conventions)
- `C:\Projects\SkyUX\skyux-spa-infinity\.github\instructions\access-resolver.instructions.md`
  - Must read before making allowlist changes (per skill Step 4)
- `~/.copilot/fractal/data/daily-notes/2026-08-18.md`
  - Today's notes (exists, not yet read); log spouse WL activity here
- `C:\Users\Akshat.Dalmia\.copilot\skills\pr-merge-train\SKILL.md`
  - For the eventual merge phase
</important_files>

<next_steps>
Immediate (user waiting on findings — "find where it is to be put within infinity and come back to me"):
1. Grep `C:\Projects\Infinity\DEV\MAIN` for the Constituent page spec: search for page ID `88159265-2b7e-4c7b-82a2-119d01ecd40f` or captions "Add spouse"/"Remove spouse" in *.xml (likely Blackbaud.AppFx.Constituent.Catalog\ConstituentPage*.xml); extract the two Action GUIDs under the Tasks action group (6459A910-09AE-44BD-9240-31D2EBBAFA7C)
2. Grep all access-resolver files for those GUIDs (duplicate check → context.sectionId rule)
3. Report back to user: target file (constituent-page.ts Tasks group), action names + GUIDs, proposed grouping (likely ONE branch/PR "WL: Add/Remove spouse tasks on Constituent page" since both are 2 lines in the same existing group — confirm with user), and ask how to handle work-item linkage given both stories are already Closed (link closed stories vs create new WL stories like prior batches)
4. After user confirms: sync scratch clone to master, create branch `users/akshat/WL-constituent-spouse-tasks` (or per user preference), add the 2 actions to the Tasks descendants, commit `WL Add/Remove spouse tasks in Constituent page`, push, create PR(s), link work items, generate Slack approval message
</next_steps>