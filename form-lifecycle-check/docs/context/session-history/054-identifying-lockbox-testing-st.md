<overview>
Akshat's current task (2026-08-25): execute Playwright-based checklist testing for **3 Lockbox stories** on his board (3968677 Tab, 3968678 Section, 3968679 Edit Action — all under feature 4014417 "Revenue Transaction Page - Lockbox tab - View and Edit"), using "the same parameters" as prior checklist-testing runs (e.g., story 3968323 from checkpoint 003: adapted checklist, both new UI + classic UI verification, chat-summary-only results). Prior work in this session: raised spouse WL PR 562579. Compaction hit right after identifying the 3 target stories and reading the prior testing procedure — no browser automation has started yet.
</overview>

<history>
1. (Prior compacted context) Spouse allowlist work: found Add spouse (CA1E8797-56A1-4E61-B4A5-096F69F7D724, 2EDD8FA8-624A-4D91-BF05-537DE3E8FDCD) and Remove spouse (6DB354B6-6D29-461A-BEB5-38209E889DC9, 6DC1180A-1E0E-4D83-A59A-E4A04800637B) action GUIDs in `Constituent.Page.xml` under Tasks group 6459A910-09AE-44BD-9240-31D2EBBAFA7C. No duplicates in access-resolver. Created branch `users/akshat/WL-constituent-spouse-tasks`, appended 4 actions to Tasks descendants in `constituent/constituent-page.ts`, pushed (commit 1fcb48d1).

2. User (2026-08-18): "I've commented out the naming recognition part and I want you to raise a PR now"
   - Found user's own commit b33ed54b on the branch: commented out Named recognition Add/Edit/Delete actions (GUIDs 35d0c5a0/37e30d69/955858ff) in `revenue/recognition-tab.ts`
   - Created **PR 562579** "WL: Add/Remove spouse tasks on Constituent page" (both commits included; description documents 4 spouse GUIDs + recognition comment-out)
   - Linked stories 4009914 (Add Spouse) + 4002927 (Remove Spouse); gave user Slack approval message. PR merge status unknown — user never asked to merge it in this conversation.

3. User (2026-08-25, ACTIVE): "3 more stories on my board, we need to do testing let's use playwright and begin doing it. Check the same parameters."
   - Fetched my work items → batch-fetched details → identified the 3 testing stories: **3968677** (Unfinished: Tab - Lockbox), **3968678** (Unfinished: Section - Lockbox), **3968679** (Unfinished: Action - Edit), all New state, B6S2 (Aug 17-30), parent feature 4014417, tag RevenueTransactionPage
   - Fetched all 3 story descriptions (got allowlist GUIDs + visibility conditions + data form IDs)
   - Read checkpoint 003 for the prior testing procedure/parameters
   - Compaction hit before starting any browser work
</history>

<work_done>
Completed this session:
- [x] PR 562579 raised and work items 4009914/4002927 linked (spouse WL + recognition comment-out)
- [x] Identified 3 Lockbox testing stories + fetched full descriptions
- [x] Retrieved prior testing methodology from checkpoint 003

Not started (current task):
- [ ] Verify Lockbox tab/section/action are allowlisted in access-resolver (were these ever WL'd? These stories are "Unfinished:" titled — same pattern as earlier WL stories; may need to check if a WL PR already merged for Lockbox, or if testing is against classic + new UI regardless)
- [ ] Find a payment record (visibility: `=Fields!ISPAYMENT and Not Fields!ISMISCELLANEOUSPAYMENT`) on Revenue Transaction page
- [ ] Playwright testing new UI + classic UI per adapted checklist
- [ ] Results as chat summary; then presumably story comments + close (per prior pattern: HTML test-case comments with OUTCOME: PASS, then mark Resolved/Closed — confirm with user)
</work_done>

<technical_details>
**The 3 Lockbox stories (all parent 4014417, tag RevenueTransactionPage, B6S2, state New):**
- **3968677 Tab - Lockbox**: id `3df7bbd7-6ba9-496d-ac14-033bc3527738`, ComponentType.Tab. Visible: `=Fields!ISPAYMENT and Not Fields!ISMISCELLANEOUSPAYMENT` (payment but NOT misc payment)
- **3968678 Section - Lockbox**: id `ab57eeda-b7ba-417d-be56-f33429bd4e68`, ComponentType.Section, under Lockbox tab. Data Form section, **DataFormID f7afaa09-ee3d-43d1-950e-2c402e8888d1** (view form), uses page context ID
- **3968679 Action - Edit**: id `b2329e02-86c8-4010-b2a6-efe2f56fd3ca`, ComponentType.Action. Edit via Data Form, **DataFormID 1fc17b20-ab0e-4b92-9b85-396aca270ad5**, uses page context ID, post-action refreshes current section only, HelpKey RPLockboxTab.html
- Spec source: `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml` (Revenue Transaction page — same page as prior test story 3968323)

**Prior testing parameters (from checkpoint 003, user-approved then):** Adapt checklist per component type (form-only items = N/A for non-form components; here the Section IS a data form view + Edit action IS a form, so MORE checklist items apply than the pure-navigation story). Results = chat summary only. Test BOTH UIs.

**URL patterns:**
- New UI: `https://app.blackbaud.com/infinity/ecrm/pages/{classicPageId}/records/{recordId}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky` — pageIds identical between UIs
- Classic: crm5740ux UAT webshell `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux` with `#pageType=p&pageId=...&recordId=...`
- Revenue Transaction pageId: `387f861b-6c03-486c-9ff5-9cc5bb7a5275`. Prior test record rev-10001996 (9779cac1-9636-4004-939d-b32c87abb65d) is an AUCTION DONATION — NOT a payment, so Lockbox tab won't show there. **Need to find a payment record** (search classic UI for a payment, e.g. via Revenue search or Transaction search).

**Playwright quirks (from prior runs):** refs regenerate after navigation (must re-snapshot); new UI title updates async (~8s waits); snapshots >20KB → use `filename:` param + grep; classic pages log ~38-41 console errors baseline; keyboard test = evaluate element.focus() then press_key Enter; SSO cached in Playwright profile for blackbaud.com + blackbaud-test.com (may have expired since July — re-auth may be needed, user does SSO manually if prompted).

**API verification patterns:** WebShellService `evaluateDataFormSectionActions` (action enabled/visible), UIModelingService `createDataFormSession` (form payload), `getPage` via inf-pusa01.app.blackbaud.net/uxbff/proxy/ecrm/. For section: expect createDataFormSession with f7afaa09; for Edit action: expect form session 1fc17b20.

**Allowlist check needed:** grep `C:\Projects\SkyUX\skyux-spa-infinity\src\app\shared\access-resolver\` for `3df7bbd7`/`ab57eeda`/`b2329e02` to see if Lockbox is already allowlisted (revenue/ folder has revenue-transaction page files). If not allowlisted, new UI tab won't render — testing may then be the precursor to WL PRs (the "Unfinished:" story descriptions contain ready-to-paste allowlist blocks, same as earlier WL stories).

**ADO/env:** Project Products f565481a-7bc9-4083-95d5-4f953da6d499; repo skyux-spa-infinity d50dc6ab-727e-4fa7-8691-0ad1f350e9ce. Scratch clone `C:\Users\Akshat.Dalmia\.copilot\chats\97af01dc-8bdc-4fce-99e0-afab32519010\wl-doc-tab` (on branch users/akshat/WL-constituent-spouse-tasks). Local repo C:\Projects\SkyUX\skyux-spa-infinity READ-ONLY. ADO MCP intermittent TLS errors — retry once. Malformed comment fix: ado-wit_update_work_item_comment with format Html. Today 2026-08-25 (Monday, B6S2 day 6). Backlog cleanup: delete remote branches WL-documentation-all-test + WL-activity-all-test; scratch scripts build_stack.js/py, fix_stack.js; skyux-mcp-server broken (better-sqlite3 NODE_MODULE_VERSION mismatch — needs npm rebuild).
</technical_details>

<important_files>
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml`
  - Spec source for Lockbox tab/section/action — verify GUIDs, visibility conditions, DataForm IDs before testing
- `C:\Projects\SkyUX\skyux-spa-infinity\src\app\shared\access-resolver\revenue\` (READ-ONLY)
  - Check whether Lockbox GUIDs (3df7bbd7, ab57eeda, b2329e02) are already allowlisted — determines if new UI testing is even possible
- `C:/Users/Akshat.Dalmia/.copilot/session-state/d19a3bed-f4f4-4118-b74d-7fe9a982f9e7/checkpoints/003-checklist-testing-both-uis-396.md` (+ 001, 002, 004, 005)
  - Full prior testing methodology, checklist adaptation rules, URL patterns, Playwright evidence-gathering patterns
- `C:\Users\Akshat.Dalmia\.copilot\chats\97af01dc-8bdc-4fce-99e0-afab32519010\wl-doc-tab`
  - Scratch clone for any WL work that may follow testing
- `~/.copilot/fractal/data/daily-notes/2026-08-25.md`
  - Today's notes (existence unchecked) — log testing activity
</important_files>

<next_steps>
Immediate:
1. Grep access-resolver (local read-only repo) for `3df7bbd7|ab57eeda|b2329e02` — determine Lockbox allowlist status; also check revenue-transaction page file structure (which file holds the Revenue Transaction page tabs)
2. Check the Excel testing checklist params (prior run adapted it per component type; the 3 stories = 1 Tab + 1 Section(view form) + 1 Edit Action(form) — more items testable than prior navigation-action run)
3. Find a payment record on the test DB (classic UI Revenue search) satisfying `ISPAYMENT and Not ISMISCELLANEOUSPAYMENT`
4. Playwright: open new UI Revenue Transaction page for that record → verify Lockbox tab visible/renders, section loads (createDataFormSession f7afaa09), Edit action opens form (1fc17b20), keyboard a11y; then classic UI parity on same record
5. Compile chat-summary results table per story; ask user about story state transitions (Resolved? comments? — prior pattern was HTML test-case comments + close)
6. Log to daily notes 2026-08-25
</next_steps>