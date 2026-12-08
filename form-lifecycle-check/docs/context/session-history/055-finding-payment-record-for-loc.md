<overview>
Akshat's current task (2026-08-25, Monday, B6S2 day 6): Playwright checklist-testing of **3 Lockbox stories** on the Revenue Transaction page — 3968677 (Tab - Lockbox), 3968678 (Section - Lockbox, view form), 3968679 (Action - Edit, edit form) — all under feature 4014417, using "the same parameters" as prior checklist testing (story 3968323): adapted checklist per component type, test BOTH new UI + classic UI, chat-summary results. Progress so far: spec verified, allowlist status checked (NOT allowlisted), classic UI SSO'd in, and I'm mid-way through a classic Transaction Search to find a payment record (Lockbox tab requires `ISPAYMENT and Not ISMISCELLANEOUSPAYMENT`). Also: user announced he's now on **Comet team** (dictionary already up to date from 2026-08-19).
</overview>

<history>
1. (Prior compacted context) Spouse WL PR 562579 raised (Add/Remove spouse actions on Constituent page + user's own commit commenting out Named recognition actions); stories 4009914/4002927 linked. Then user asked to test 3 remaining board stories with Playwright — identified as the 3 Lockbox stories; fetched descriptions; read checkpoint 003 for prior methodology.

2. User: "I am in comet team now"
   - Checked `~/.copilot/fractal/dictionary/team-members.md` — already documents the Fire Bolt → Comet switch (2026-08-19); no ADO team "BBCRM - Comet" exists yet, only area path `Products\RDO\BBCRM\BBCRM UI\Comet`. No update needed.

3. Continued Lockbox testing setup (autopilot):
   - Verified all 3 GUIDs in `RevenueTransaction.Page.xml` (lines 2919–2930): Tab 3DF7BBD7 (Visible=`=Fields!ISPAYMENT and Not Fields!ISMISCELLANEOUSPAYMENT`), Section AB57EEDA (DataForm f7afaa09), Action B2329E02 Edit (ShowDataForm 1fc17b20 with PageContextID)
   - Grepped access-resolver: **NOT allowlisted** (no matches for any of the 3 GUIDs) — expected; testing precedes WL PRs
   - Created 6 session todos (lockbox-find-payment in_progress; classic tab/section/edit tests; new UI tests; compile results)
   - Playwright: navigated to classic UAT → SSO expired → clicked remembered "@blackbaud.me" button → auto-signed-in OK
   - Revenue functional area → Transaction search dialog opened
   - Typed "Payment" into Transaction type combo + clicked Search → **filter didn't apply** (results all Gift/Donation; free text in ExtJS combo isn't committed)
   - Re-opened dropdown via its arrow img → dropdown list appeared (Payment/Pledge/Recurring gift/…) → clicked "Payment" option
   - Just located the Search button again (ref f11e1017) — about to click it when compaction hit
</history>

<work_done>
Completed:
- [x] Team change acknowledged; dictionary confirmed current
- [x] Spec XML verified for all 3 Lockbox components
- [x] Allowlist status: none of 3df7bbd7/ab57eeda/b2329e02 in access-resolver
- [x] Session todos created (SQL todos table)
- [x] Classic UI SSO re-auth (auto via cached @blackbaud.me)
- [x] Transaction Search dialog open; "Payment" now properly selected from Transaction type dropdown

In progress:
- [ ] Click Search button (ref f11e1017 — may be stale, re-find with regex `/button "Search"/`) → pick a payment record from results
- [ ] All classic + new UI testing still ahead

Untested/not started: everything downstream (tab/section/edit verification in both UIs, results compilation, story comments/close, daily notes logging).
</work_done>

<technical_details>
**The 3 Lockbox stories (parent feature 4014417, tag RevenueTransactionPage, B6S2, state New):**
- **3968677 Tab - Lockbox**: GUID `3df7bbd7-6ba9-496d-ac14-033bc3527738`; Visible: `=Fields!ISPAYMENT and Not Fields!ISMISCELLANEOUSPAYMENT`
- **3968678 Section - Lockbox**: GUID `ab57eeda-b7ba-417d-be56-f33429bd4e68`; view DataForm `f7afaa09-ee3d-43d1-950e-2c402e8888d1`, PageContextID
- **3968679 Action - Edit**: GUID `b2329e02-86c8-4010-b2a6-efe2f56fd3ca`; edit DataForm `1fc17b20-ab0e-4b92-9b85-396aca270ad5`, PageContextID, post-action refreshes current section only, HelpKey RPLockboxTab.html
- Spec: `RevenueTransaction.Page.xml` lines 2919–2930. NOT in access-resolver → **new UI tab likely won't render** (allowlist gate). Test new UI anyway to document behavior; stories' descriptions contain ready-to-paste WL blocks for follow-up PRs (per "Unfinished:" story pattern).

**Payment record search (current activity):** Classic ExtJS combo requires selecting from dropdown list — typing text + Search does NOT apply filter (first search returned Gifts). Payment option was clicked from dropdown; next: click Search (`page.getByRole('button', { name: 'Search', exact: true })` worked before). Results grid columns: Lookup ID, Name, Transaction type, Amount, Payment method, Date, Revenue type, Details, Revenue ID. Result rows are links with URL pattern `#pageType=p&pageId=387f861b-6c03-486c-9ff5-9cc5bb7a5275&recordId={GUID}`. Prior test record rev-10001996 / 9779cac1-9636-4004-939d-b32c87abb65d is an auction donation — NOT valid for Lockbox (also useful as negative test: Lockbox tab should be HIDDEN there).

**URLs:**
- Classic UAT: `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux` + `#pageType=p&pageId=387f861b-6c03-486c-9ff5-9cc5bb7a5275&recordId={id}`
- New UI: `https://app.blackbaud.com/infinity/ecrm/pages/387f861b-6c03-486c-9ff5-9cc5bb7a5275/records/{recordId}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`

**Playwright quirks:** refs regenerate after nav/clicks (re-find before each click); snapshots >20KB → saved to temp file, grep it; classic baseline ~41 console errors (normal); new UI title updates async (~8s waits); SSO: classic sign-in shows remembered "@blackbaud.me" button — click it, auto-completes (done this session; app.blackbaud.com may need same). Keyboard a11y test = evaluate element.focus() then press_key Enter.

**API verification patterns (from prior runs):** WebShellService `evaluateDataFormSectionActions`; UIModelingService `createDataFormSession` — expect f7afaa09 (section view form) and 1fc17b20 (Edit form session) in network requests on new UI.

**Prior testing parameters (checkpoint 003, user-approved):** adapt checklist per component type; form items apply here (section IS a view form; Edit IS a form); results = chat summary table per story; both UIs. After results: prior pattern was HTML test-case comments (OUTCOME: PASS) on stories then close — user confirmed that pattern for the last 3 stories ("add testcases in comments... then mark them closed"), likely same here but confirm.

**ADO/env:** Project Products `f565481a-7bc9-4083-95d5-4f953da6d499`; repo skyux-spa-infinity `d50dc6ab-727e-4fa7-8691-0ad1f350e9ce`. Local repo C:\Projects\SkyUX\skyux-spa-infinity is READ-ONLY. ADO MCP intermittent TLS errors — retry once. Team: user now on **Comet** (area path `Products\RDO\BBCRM\BBCRM UI\Comet`, no ADO team ID yet). Today 2026-08-25 Monday, B6S2 (Aug 17–30) day 6. Session todos live in SQL `todos` table (6 lockbox-* entries). Spouse PR 562579 merge status unknown. Scratch clone `wl-doc-tab` exists in chat dir for any WL follow-up.
</technical_details>

<important_files>
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml`
  - Spec source; lines 2919–2930 = Lockbox tab/section/Edit action definitions (verified this session)
- `C:\Projects\SkyUX\skyux-spa-infinity\src\app\shared\access-resolver\` (READ-ONLY)
  - Lockbox GUIDs absent → new UI allowlist gate; revenue/ folder will be target of future WL PRs
- `C:/Users/Akshat.Dalmia/.copilot/session-state/d19a3bed-f4f4-4118-b74d-7fe9a982f9e7/checkpoints/003-checklist-testing-both-uis-396.md` (+001–005)
  - Prior testing methodology: checklist adaptation, URL patterns, evidence gathering
- `~/.copilot/fractal/dictionary/team-members.md`
  - Confirmed current (Comet switch already recorded 2026-08-19)
- `~/.copilot/fractal/data/daily-notes/2026-08-25.md`
  - Log testing activity here when done (existence unchecked)
</important_files>

<next_steps>
Immediate (browser is live, mid-flow):
1. Re-find + click Search button in Transaction Search dialog (Payment type now selected); wait ~4s
2. From payment results, pick a payment record (prefer one with a real payment method, e.g. Check/Cash) — capture lookup ID + recordId GUID from its link href
3. Classic UI: open Revenue Transaction page for that record → verify Lockbox tab visible (3968677), open tab → section renders w/ form fields (3968678), click Edit → form 1fc17b20 opens, cancel or unaltered-save (3968679); keyboard a11y checks; negative test: auction donation record 9779cac1 should NOT show Lockbox tab
4. New UI: same record at app.blackbaud.com URL → document tab absent (not allowlisted) or present; capture network evidence (createDataFormSession f7afaa09/1fc17b20) if renderable
5. Compile per-story checklist results as chat summary; ask/confirm story transitions (HTML test-case comments + close, per prior pattern)
6. Update SQL todos as each completes; log to daily notes 2026-08-25
</next_steps>