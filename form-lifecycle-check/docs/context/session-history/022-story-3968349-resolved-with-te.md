<overview>
Akshat is verifying and closing out ADO stories for BBCRM UI Model conversions (feature 3968343 "Tab - Activity" on RevenueTransactionPage), using Playwright MCP browser automation against classic UI (crm5740ux UAT) and new UI (app.blackbaud.com SKY shell). The active task was: resolve story 3968349 ("Add a write-off") which the user verified himself, add a test-case comment matching his previously closed WL stories, close the child Testing task, and optionally allowlist the action. Part A (comment + task close + resolve) is now COMPLETE; the user explicitly declined Part B (the WL code change/PR) for now.
</overview>

<history>
1. (Prior compacted segments) Researched browser automation (Playwright MCP chosen). Verified stories 3968323, 3968317, 3968422 (spec contradiction on 3968422 → PM comment tagging Deepinder posted). Tested all 7 child stories of feature 3968343 in both UIs against Akshat's Excel checklist. Network-verified all 4 Activity-tab DataFormInstanceIds on a NEW $500 recurring gift in BOTH UIs (identical form IDs, no data mutated). User verified the Add-a-write-off form himself.

2. User asked: "3968349 resolve it and add the test case similar to other testing stories i've closed. make it wl as well check the procedure there must be a skill or something somewhere documented."
   - Loaded allowlist-stories skill; investigated resolve patterns (3968434 by Snehaja, task 4044541 close pattern).
   - Read `.github/instructions/access-resolver.instructions.md` (mandatory pre-WL read), `revenue-functional-area.ts`, `constituent-page.ts`, `feature-definitions.ts`.
   - Confirmed no revenue-transaction structure exists in access-resolver; GUID `8e8601d4…` not allowlisted anywhere; remote has many `WL-*` branches (incl. `users/akshat/WL-interaction-documentation` — his branch naming uses `users/akshat/`).
   - Presented 2-part plan (A: ADO resolve flow; B: WL PR via project session since local repo is read-only).

3. User responded: **"Only part A"** — and the test comment must match his previous WL stories' comments ("more of a testcase of what i've done"), not a summary sentence.
   - WIQL'd his Resolved/Closed User Stories → found his InteractionPage WL series (3895255–3895268, all Closed).
   - Pulled comments from 3895257 & 3895263 → discovered his format: step-by-step dash-bulleted test case in HTML divs ending with "OUTCOME: PASS".
   - Drafted matching test case for 3968349; user approved via ask_user ("Post it + close task + resolve story").

4. Executed Part A:
   - Posted test-case comment (comment id 5716888) on 3968349.
   - Closed Task 4048547 — first attempt failed (RemainingWork rule error), second attempt failed (remove op needs null value), third succeeded with just State=Closed + CompletedWork=3 (ADO auto-cleared RemainingWork).
   - Resolved story 3968349 (rev 9, reason "Code complete and unit tests pass", Resolved 2026-07-17T05:57Z).
</history>

<work_done>
ADO mutations completed (no local files modified):
- [x] Comment 5716888 posted on story 3968349 — step-by-step test case: navigate Constituent → Revenue tab → recurring gift → Activity tab → click "Add a write-off" → form opens → network-verified form ID `3396b73a-1111-4bb7-9ae4-08506fa3be76` → both Classic & New UI → OUTCOME: PASS.
- [x] Task 4048547 "Testing" → Closed/Completed, CompletedWork=3, RemainingWork auto-cleared, OriginalEstimate=3.
- [x] Story 3968349 → Resolved (rev 9), tags unchanged (`RevenueTransactionPage`), 0.5 pts.
- [ ] Part B (WL code change + PR) — explicitly deferred by user ("Only part A").
- [ ] Daily notes for 2026-07-17 not yet created/updated — should log: 3968349 resolved + comment + task closed.
- [ ] Success summary not yet given to user after the resolve call (last tool result just returned).

Most recent action: story resolve returned success — need to confirm completion to user.
</work_done>

<technical_details>
**Akshat's test-case comment format (from 3895257/3895263):** HTML `<div><span>-</span><span> step…</span></div>` per step, blank line, then `OUTCOME: PASS`. Steps are imperative navigation + expected behavior. This is THE pattern for future story resolves.

**ADO task-close gotcha:** Cannot set RemainingWork=0 when closing (TF401320 InvalidNotEmpty — field must be empty on Closed). MCP `remove` op fails ("Remove requires Value to be null" — tool schema forces a value string). Solution: just set State=Closed + CompletedWork; ADO clears RemainingWork automatically.

**Resolve pattern:** comment first → close child Testing task (CompletedWork=OriginalEstimate) → story State=Resolved (reason auto-set). No tag changes. Do NOT add "WL Pending"/"PM Review Required" (Lakshmi's reset markers).

**Story 3968349 facts:** "Unfinished: Action - Add a write-off (Tab: Activity > Section: Activity)", parent 3968343, iteration B5S2 (Jul 06–19), area `Products\RDO\BBCRM\BBCRM UI\Fire Bolt`. WL block in description: name 'Add a write-off', id `8e8601d4-c6df-44cc-b46b-53376865ffe3`, ComponentType.Action. Form ID `3396b73a-1111-4bb7-9ae4-08506fa3be76`, context expression `DETAILID|INSTALLMENTNUMBER`. Test record: $500 RG `58B53EA7-3DE4-4AB8-9C60-8A9D9AF8A4A3` (Mark D. Adamson).

**WL knowledge (for when user asks later):**
- access-resolver instructions file read in full: AllowListingComp needs name/id/type; omit `descendants` if empty; duplicate action GUIDs elsewhere need `context: { sectionId }`; new tab file + register in page file.
- No revenue-transaction folder exists; Fundraising Catalog in `allowed-features.ts` has empty descendants, `revenueFunctionalArea` commented out (lines 44-51).
- Would need: `revenue-transaction/activity-tab.ts` (Tab `44111E42-8C9C-4D5A-B486-E8A23F5C06A5` → Section `37062B93-D5A3-478C-A29A-87374CF95053` → Action `8E8601D4…`), `revenue-transaction/revenue-transaction-page.ts` (Page `387f861b-6c03-486c-9ff5-9cc5bb7a5275`, ComponentType.Page — model on constituent-page.ts), register under Fundraising Catalog.
- GUIDs `8e8601d4`, `37062b93`, `44111e42` all NEW to access-resolver — no `context` needed.
- Branch naming precedent: `users/akshat/WL-<kebab>`; remote WL branches confirmed via list_branches.
- Local `C:\Projects\SkyUX\skyux-spa-infinity` is READ-ONLY for me; WL change requires create_session (project_id `48842edc-73d1-4021-8e2e-224076533de3`).

**ADO IDs:** Akshat `050de5de-e3c5-6826-b2ef-18e424034959` (Akshat.Dalmia@blackbaud.me); project Products `f565481a-7bc9-4083-95d5-4f953da6d499`; repo skyux-spa-infinity `d50dc6ab-727e-4fa7-8691-0ad1f350e9ce`; Deepinder Kaur `598fdf7d-bd92-6ec4-9d51-c4ea0a19c7c3`. Mention HTML: `<a href="#" data-vss-mention="version:2.0,{id}">@Name</a>`.

**Spec IDs (RevenueTransaction.Page.xml, Activity tab):** Tab `44111E42…`; Section `37062B93…`; DetailViewForm `c2d871db…`; Skip `3EE25901…`→form `7489a82b…`; Undo skip `3A26B723…`→record op `091bc2db…`; WO-installments `DA65F5EF…`→`b29bfc1b…`; Add WO `8E8601D4…`→`3396b73a…`; Manage WO `149212A5…`→`901112ff…`.

**Env:** date 2026-07-17 (Thu), sprint B5S2 ends Jul 19 (Friday tomorrow = timesheet reminder). ADO MCP intermittent TLS timeouts — retry once. WIQL results wrapped in untrusted-content markers (normal). URLs: classic `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux#pageType=p&pageId={pageId}&recordId={id}`; new `https://app.blackbaud.com/infinity/ecrm/pages/{pageId}/records/{recordId}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`.

**Sibling stories 3968344–3968350** (other Activity-tab stories, all network-verified by me) remain Active — candidates for the same resolve flow if user requests.
</technical_details>

<important_files>
- `C:\Projects\SkyUX\skyux-spa-infinity\.github\instructions\access-resolver.instructions.md`
  - Mandatory WL procedure — READ in full this segment. Template + duplicate-GUID rule + register-in-page-file steps.
- `C:\Projects\SkyUX\skyux-spa-infinity\src\app\shared\access-resolver\allowed-features.ts`
  - Root allowlist tree; Fundraising Catalog empty, revenueFunctionalArea commented (44-51). Target for future WL registration.
- `C:\Projects\SkyUX\skyux-spa-infinity\src\app\shared\access-resolver\constituent\constituent-page.ts`
  - Page-node pattern to copy for a future revenue-transaction-page.ts (ComponentType.Page + descendants array).
- `C:\Users\Akshat.Dalmia\.copilot\skills\allowlist-stories\SKILL.md`
  - WL branch/PR/link/Slack procedure (skill still active in context).
- `C:\Users\Akshat.Dalmia\.copilot\fractal\data\daily-notes\2026-07-17.md`
  - NOT yet created — should log today's resolve + agent activity.
</important_files>

<next_steps>
Immediate:
1. Report completion to user: comment posted (5716888), task 4048547 closed (3h), story 3968349 Resolved — with links (`https://dev.azure.com/blackbaud/f565481a-7bc9-4083-95d5-4f953da6d499/_workitems/edit/3968349`).
2. Append to daily notes `2026-07-17.md` (create if missing): resolved 3968349, test-case comment, task closed; Agent Activity Log entry.

Likely follow-ups (not yet requested):
- Part B WL PR for 3968349 (deferred — user said "Only part A"). All prep knowledge captured in technical_details.
- Same resolve flow for sibling Activity-tab stories 3968344–3968350 (all already network-verified; comments would follow the same OUTCOME: PASS test-case format).
- Friday tomorrow → timesheet reminder if a morning routine runs.
</next_steps>