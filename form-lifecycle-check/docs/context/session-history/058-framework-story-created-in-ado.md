<overview>
Akshat's Playwright checklist-testing workflow for CRM verification stories reached full completion: all 3 Lockbox stories (3968677, 3968678, 3968679) on the Revenue Transaction page were tested in both classic and new UI (all PASS), commented with HTML test-case tables, and transitioned to Closed. The conversation then evolved into planning a reusable config-driven Playwright framework to automate this pattern, culminating in the creation of ADO User Story **4106182** documenting that framework in detail. The framework itself has NOT been built yet — only the story exists.
</overview>

<history>
1. (From prior compacted context) All 3 Lockbox stories tested via Playwright in both UIs on payment rev-10001863 — Tab visible/activates, Section fields render (Lockbox/Batch number/Batch sequence=0), Edit dialog "Edit lockbox revenue" matches; negative test confirmed Lockbox tab hidden on pledge records; new UI network evidence captured (DataForm sessions 200 OK). Comments already posted to 3968677 (id 5831155) and 3968678 (id 5831156).

2. Completing the wrap-up (autopilot):
   - Posted HTML test-case comment (OUTCOME: PASS) to 3968679 (comment id 5831157)
   - Transitioned all 3 stories New → Closed in one direct update each (ADO accepted direct transition, reason auto-set "Acceptance tests pass")
   - Appended closure log to daily notes 2026-08-25.md
   - Called task_complete with summary

3. User asked to see all checked parameters in tables for all stories
   - Rendered 3 markdown tables (one per story) showing every test case with Classic UI / New UI PASS status, test records, environments

4. User asked how testing was done and how to replicate manually
   - Provided step-by-step manual guide: classic navigation (Revenue → Transaction search → Payment type → open record), tab/section/action checks, negative pledge test, new UI repetition, F12 network verification with expected DataForm GUIDs, plus gotchas (console error baselines, async title, ExtJS combos)

5. User wanted to start building a Playwright framework for common testing scenarios
   - Proposed design: config-driven `crm-checklist-tests/` repo with generic tab/section/action specs, per-feature config files, auth via storageState, classic/new-ui Playwright projects, network-evidence utility
   - Asked where it should live (ask_user errored — no answer received)

6. (6 days later, 2026-08-31) User asked to create a detailed ADO story for the framework and give the link
   - Created User Story **4106182** in Products, area `Products\RDO\BBCRM\BBCRM UI\Comet`, iteration `Products\2026`, tag `CRM Refine`, with full HTML description (overview, problem, solution, framework structure, scenarios, learnings, usage, in/out-of-scope, reference to Lockbox stories) and 8 acceptance criteria
   - Story created successfully; link not yet delivered to user (compaction hit)
</history>

<work_done>
Completed:
- [x] ADO comment on 3968679 (OUTCOME: PASS HTML table, comment id 5831157)
- [x] All 3 Lockbox stories (3968677/3968678/3968679) transitioned New → Closed (direct transition worked; reason "Acceptance tests pass")
- [x] Daily notes 2026-08-25.md appended with closure log
- [x] Parameter tables displayed to user for all 3 stories
- [x] Manual replication guide delivered in chat
- [x] Framework design proposed (structure + example config)
- [x] **User Story 4106182 created**: "Checklist Testing Framework - Config-driven Playwright automation for CRM page component verification"
  - URL: https://dev.azure.com/blackbaud/Products/_workitems/edit/4106182
  - Area: Products\RDO\BBCRM\BBCRM UI\Comet · Iteration: Products\2026 · Tag: CRM Refine · State: New · Priority 2

Remaining:
- [ ] Give the user the story link (immediate — compaction interrupted the reply)
- [ ] Story is unparented and unassigned — may want to assign to Akshat and/or parent under a feature (user didn't specify)
- [ ] Actually build the framework (location question unanswered: proposed C:\Projects\crm-checklist-tests vs Testing Forms vs skyux-dev-tools)
</work_done>

<technical_details>
**Story 4106182 content (framework design captured in ADO):**
- Config-driven: per-feature config files (page ID, positive/negative record IDs, tab/section/action GUIDs, captions, field lists, DataForm instance IDs); generic specs `tab.spec.ts` / `section.spec.ts` / `action.spec.ts`; fixtures for auth (storageState), classic-page (ExtJS helpers), newui-page (network capture); `network-evidence.ts` utility asserting createDataFormSession → 200 with expected dataFormInstanceId
- Two Playwright projects: `classic` + `new-ui`; usage `npx playwright test --project=classic {feature}`
- AC highlights: new batch = config only (no spec code); Lockbox reference config must reproduce manual results; HTML report as evidence

**Lockbox test data (reference config source):**
- Page: Revenue Transaction `387f861b-6c03-486c-9ff5-9cc5bb7a5275`
- Positive record: payment rev-10001863 `ef235396-9136-4272-ad44-edbe0f00c034`; Negative: pledge `4469da57-7ab9-45e2-9797-0983ed5529d5`
- Tab `3df7bbd7-6ba9-496d-ac14-033bc3527738` (Visible=`=Fields!ISPAYMENT and Not Fields!ISMISCELLANEOUSPAYMENT`); Section `ab57eeda-b7ba-417d-be56-f33429bd4e68` (view form `f7afaa09-ee3d-43d1-950e-2c402e8888d1`); Edit action `b2329e02-86c8-4010-b2a6-efe2f56fd3ca` (edit form `1fc17b20-ab0e-4b92-9b85-396aca270ad5`)
- Spec source: `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml` lines 2919–2930

**Playwright learnings (bake into framework):** storageState auth reuse; ExtJS combos need arrow-img click + option click (type-ahead doesn't filter); refs regenerate per navigation; console-error baselines normal (classic ~48, new UI ~10-15+5 warnings); new UI title updates async ~8s; snapshots >20KB → save to file and grep.

**ADO env:** Project Products `f565481a-7bc9-4083-95d5-4f953da6d499`; repo skyux-spa-infinity `d50dc6ab-727e-4fa7-8691-0ad1f350e9ce`; user now on **Comet team** (area path `Products\RDO\BBCRM\BBCRM UI\Comet` — the Lockbox stories were also in this area); direct New→Closed state transition works; ADO MCP intermittent TLS — retry once.

**Unresolved:** framework repo location (ask_user errored); story 4106182 unassigned/unparented; date is now 2026-08-31 (Sunday) — B6S2 ended Aug 30, likely new sprint.
</technical_details>

<important_files>
- ADO User Story 4106182 (just created)
  - The framework story; detailed HTML description + 8 ACs; New/unassigned/unparented; link needs to be shared: https://dev.azure.com/blackbaud/Products/_workitems/edit/4106182
- ADO stories 3968677 / 3968678 / 3968679
  - Lockbox verification stories — all Closed with PASS comments (ids 5831155/5831156/5831157); referenced in 4106182 as the manual pattern
- `~/.copilot/fractal/data/daily-notes/2026-08-25.md`
  - Full Lockbox testing results + closure log (note: today is 2026-08-31; no notes created for today)
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml` (lines 2919–2930)
  - Read-only spec source for all Lockbox GUIDs
- Chat-dir `.playwright-mcp/*.yml` + `.md` snapshots
  - Old test evidence from 2026-08-25; can be cleaned up
</important_files>

<next_steps>
Immediate:
1. Reply to the user with the story link: **[User Story 4106182](https://dev.azure.com/blackbaud/Products/_workitems/edit/4106182)** — "Checklist Testing Framework - Config-driven Playwright automation for CRM page component verification" (Comet area, Products\2026, CRM Refine tag, New state)
2. Offer follow-ups: assign to Akshat, parent under a feature, add story points, or begin building the framework
3. If user proceeds to build: resolve the location question (recommended C:\Projects\crm-checklist-tests as a new folder) then scaffold playwright.config.ts, fixtures, generic specs, and the Lockbox reference config per the design in the story description
</next_steps>