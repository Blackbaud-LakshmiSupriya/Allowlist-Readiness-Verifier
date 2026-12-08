<overview>
Akshat is verifying and closing out ADO "Unfinished" UI Model stories for BBCRM feature 3968343 ("Tab - Activity" on RevenueTransactionPage). The established resolve flow (post test-case comment → close child Testing task → set story Resolved → rename title "Unfinished:" → "WL:") has now been codified into a new personal skill `resolve-story` at his request. The most recent action was fixing the title rename step that was initially missed on stories 3968349 and 3968350, and the skill file still needs that step added.
</overview>

<history>
1. (Prior compacted segments) Playwright MCP chosen for browser automation. Verified stories 3968323, 3968317, 3968422 (spec contradiction on 3968422 → PM comment tagging Deepinder). Tested all 7 child stories of feature 3968343 in both UIs per Akshat's Excel checklist. Network-verified all 4 Activity-tab DataFormInstanceIds on a NEW $500 recurring gift in BOTH UIs. Resolved story 3968349 (Add a write-off): comment 5716888 posted, task 4048547 closed (3h), story Resolved. User deferred the WL code-change PR ("Only part A"). Daily notes 2026-07-17 updated.

2. User: "this is also done: 3968350" (Manage write-offs)
   - Fetched story 3968350 + child task 4048549 (task was already Closed, 3h)
   - Posted test-case comment 5716896 (his dash-bullet HTML format, form ID `901112ff-91c8-43b9-8602-d8ce46ae8808` network-verified, both UIs, OUTCOME: PASS)
   - Story → Resolved (rev 9, reason auto-set "Code complete and unit tests pass")
   - Logged to daily notes; reported with summary table

3. User: "create a skill that does this"
   - Inspected `~/.copilot/skills/` structure and whitelist-stories SKILL.md frontmatter format
   - Created folder + `~/.copilot/skills/resolve-story/SKILL.md` (6947 chars) — trigger `#resolve [story-id]`, 7-step workflow, comment template, task-close gotchas, batch mode, reference context, checklist

4. User: "You missed one thing — 'Unfinished' needs to be changed to 'WL' in the story title. Add that to the skill as well."
   - Verified pattern on his closed WL stories 3895257/3895263: titles are `WL: Action - X (Tab: Y > Section: Z)` — so "Unfinished:" → "WL:"
   - Renamed both stories: 3968349 → "WL: Action - Add a write-off (Tab: Activity > Section: Activity)" (rev 10) and 3968350 → "WL: Action - Manage write-offs (Tab: Activity > Section: Activity)" (rev 10) — both succeeded
   - **SKILL.md not yet updated with the title-rename step** (compaction hit before edit)
</history>

<work_done>
ADO mutations (all successful):
- [x] Story 3968350: comment 5716896 posted, State=Resolved, title renamed to "WL: Action - Manage write-offs (Tab: Activity > Section: Activity)" (rev 10). Child task 4048549 was already Closed.
- [x] Story 3968349: title renamed to "WL: Action - Add a write-off (Tab: Activity > Section: Activity)" (rev 10). (Comment/task/resolve done in prior segment.)

Files created/modified:
- [x] Created `C:\Users\Akshat.Dalmia\.copilot\skills\resolve-story\SKILL.md` — full resolve-story skill
- [x] Appended to `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-17.md` — 3968349 + 3968350 resolve entries in Agent Activity Log

IN PROGRESS (immediate task):
- [ ] **Edit SKILL.md to add the title-rename step** — change "Unfinished:" prefix to "WL:" as part of the resolve flow (user explicitly requested; both live stories already fixed). Should go into the workflow (e.g., new step between Resolve Story and Log to Daily Notes, or combined into the story update ops) + update the checklist + the "What This Does" list.
- [ ] Optionally log title renames to daily notes.
- [ ] Report completion to user.
</work_done>

<technical_details>
**Title rename rule (NEW - user correction):** When resolving these stories, `System.Title` prefix must change from `Unfinished:` to `WL:` — verified against his closed stories 3895257 ("WL: Action - Open file (Tab: Documentation > Section: Documentation)") and 3895263 ("WL: Action - Edit ..."). Rest of title stays identical. Can be included in the same update as State=Resolved or as a separate replace op on `/fields/System.Title`.

**Akshat's test-case comment format:** one `<div><span>-</span><span> step…</span></div>` per step, `<div><br></div>` blank line, then `<div>OUTCOME: PASS</div>`. Steps: navigate Constituent → Revenue tab → open transaction (with preconditions) → Activity tab → click action → form opens → "Verified via the browser Network tab that the form load request uses DataFormInstanceId {guid}, matching the ID in this story" → "Verified the above in both Classic UI (webshell) and the New UI (SKY shell)".

**ADO task-close gotcha:** Never set RemainingWork=0 (TF401320 InvalidNotEmpty) and never use `remove` op (MCP schema forces value). Just set State=Closed + CompletedWork={OriginalEstimate}; ADO auto-clears RemainingWork.

**Resolve pattern order:** comment → close task → resolve story → rename title (Unfinished:→WL:). Reason auto-sets to "Code complete and unit tests pass". No tag changes; never add "WL Pending"/"PM Review Required" (Lakshmi's reset markers).

**Skill file format:** YAML frontmatter with `name` + `description` (description includes the `#trigger` syntax), then markdown body. Skills live at `~/.copilot/skills/<name>/SKILL.md`.

**Story facts:** 3968349 (Add a write-off, form `3396b73a-1111-4bb7-9ae4-08506fa3be76`, task 4048547) and 3968350 (Manage write-offs, form `901112ff-91c8-43b9-8602-d8ce46ae8808`, task 4048549) — both Resolved + renamed. Parent feature 3968343; iteration B5S2 (Jul 06–19); area `Products\RDO\BBCRM\BBCRM UI\Fire Bolt`; tags `RevenueTransactionPage`; 0.5 pts each. Test record: $500 RG `58B53EA7-3DE4-4AB8-9C60-8A9D9AF8A4A3` (Mark D. Adamson). RevenueTransactionPage pageId `387f861b-6c03-486c-9ff5-9cc5bb7a5275`.

**Remaining Active siblings:** 3968344–3968348 (detail view form, skip, undo skip, write off remaining installments, etc.) — all network-verified earlier; candidates for `#resolve` once user eyeballs them. Their titles will also need Unfinished:→WL:.

**ADO IDs:** Akshat `050de5de-e3c5-6826-b2ef-18e424034959`; project Products `f565481a-7bc9-4083-95d5-4f953da6d499`; repo skyux-spa-infinity `d50dc6ab-727e-4fa7-8691-0ad1f350e9ce`. Story link pattern: `https://dev.azure.com/blackbaud/Products/_workitems/edit/{id}`.

**WL code-change (Part B, still deferred):** whitelist-stories skill loaded in context; would need new `revenue-transaction/` structure in access-resolver (page `387f861b…`, tab `44111E42…`, section `37062B93…`) under Fundraising Catalog; local repo read-only — needs create_session (project_id `48842edc-73d1-4021-8e2e-224076533de3`). Suggested batching all 7 sibling stories into one WL PR.

**Env:** date 2026-07-17 (Thu); tomorrow Friday = timesheet reminder; ADO MCP intermittent TLS timeouts — retry once.
</technical_details>

<important_files>
- `C:\Users\Akshat.Dalmia\.copilot\skills\resolve-story\SKILL.md`
  - The new skill created this segment (6947 chars). **NEEDS EDIT**: add title-rename step (Unfinished:→WL:). Current structure: frontmatter → Trigger → What This Does (4-item list) → Prerequisites → Workflow Steps 1-7 (Fetch Story / Check Child Task / Post Comment / Close Task / Resolve Story / Log Daily Notes / Report) → Order of Operations → Batch Mode → Reference (test record + URLs) → Checklist. Insert rename either into Step 5's update ops or as a new step; also update "What This Does", "Order of Operations", and Checklist.
- `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-17.md`
  - Today's daily notes; Agent Activity Log has entries for 3968349 + 3968350 resolves. Could append title-rename note.
- `C:\Users\Akshat.Dalmia\.copilot\skills\whitelist-stories\SKILL.md`
  - Template for skill file format (frontmatter style); also the companion skill for the deferred WL PR work.
</important_files>

<next_steps>
Immediate (user's active request):
1. Edit `resolve-story/SKILL.md` to add the title rename step: after (or with) resolving, `replace /fields/System.Title` swapping the `Unfinished:` prefix for `WL:` (keep rest of title verbatim; pattern verified from stories 3895257/3895263). Update: "What This Does" list (add item 4/renumber), Workflow (new step or fold into Step 5's ops array), Order of Operations line, and Checklist (add "Title renamed Unfinished: → WL:").
2. Confirm to user: both story titles already renamed (3968349, 3968350 → rev 10 each) + skill updated.
3. Optionally append title-rename note to daily notes.

Likely follow-ups:
- `#resolve` for siblings 3968344–3968348 when user verifies them (all pre-network-verified).
- Deferred WL PR (Part B) — batch all Activity-tab stories into one PR via project session.
</next_steps>