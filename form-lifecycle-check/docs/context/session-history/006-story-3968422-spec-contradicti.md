<overview>
Akshat is running an adapted Excel testing checklist against ADO stories for BBCRM UI Model action conversions, verifying BOTH the new UI (hosted SKY shell at app.blackbaud.com) and classic UI (crm5740ux UAT webshell) via Playwright MCP browser automation. Stories 3968323 (PASS both UIs) and 3968317 (classic PASS / new UI not implemented) are complete with results delivered. Current story is **3968422 "Unfinished: Action - Edit designations"** — user asked "Let's do this story next and again give me steps for everything." Deliverable must be chat-only: numbered step-by-step methodology + checklist results table. Spec analysis phase is done with a major finding: the action appears to be **dead code** in the current MAIN spec (mutually exclusive section/action visibility conditions).
</overview>

<history>
1. (Prior compacted sessions) Story 3968323 "Item name" action — PASS both UIs. Story 3968317 "Post process ID (PAYMENTGLBATCHID)" — classic PASS (render/click/keyboard, compound context verified), new UI NOT IMPLEMENTED (renders plain text; custom Status component returns [] actions; expected since story is "Unfinished"/New). Target GL page 500s in BOTH UIs (missing SSRS report — env infra issue).

2. Start of this segment: completed 3968317 wrap-up
   - Navigated new UI to target GL batch page URL → confirmed identical 500-equivalent failure ("The specified page could not be loaded") — parity in error between UIs
   - Marked SQL todos done (newui-verify, newui-api, newui-nav, context-expr, compile-results)
   - Appended 3968317 completion entry to daily notes 2026-07-09.md
   - Delivered final chat deliverable: 17-item checklist results table + 10-step numbered methodology + verdict (Classic PASS / New UI NOT IMPLEMENTED, root cause: custom RevenueTransactionProfileStatusViewFormComponent doesn't wire section actions)

3. User (new day, 2026-07-10): "Let's do this story next and again give me steps for everything: 3968422"
   - Fetched ADO story 3968422: "Unfinished: Action - Edit designations (Tab: Designations / Order Details / Details > Section: Details)", State=New, assigned Akshat, 0.5 pts, iteration B5S2 (Jul 06–19), parent Feature 3965135 (Revenue Transaction page (Auction Donation)), tag RevenueTransactionPage
   - Key metadata: Action ID `7c8c17b3-569e-4684-9743-4e3980056802`, caption "Edit designations", icon RES:Edit, **Edit via Data Form** (not navigation!), DataFormID `f9a41804-e194-4c06-806e-1dcc35d4bf7d`, context expression `=Page.Fields!REVENUEID`, post-action RefreshPage, visible condition `= not ISPOSTED AndAlso SPONSORSHIPID Is Nothing AndAlso not ISAUCTIONDONATION`
   - Inserted 6 SQL todos (3968422-spec, -record, -classic, -classic-form, -newui, -compile)
   - Verified spec in RevenueTransaction.Page.xml line 758 → **CONTRADICTION FOUND**: containing Section "Details" (b51d3011, line 755) has `Visible="=Page.Fields!ISAUCTIONDONATION"` but action requires `not ISAUCTIONDONATION` — mutually exclusive; action can never render on this page per current spec
   - Searched ALL Infinity XML for the action ID (search took >120s, stopped after getting results): found in 7 files across MiscellaneousPayment, Revenue.Page, RevenueDetail.Page, RevenueTransaction.Page, V1_1 catalog, and two ServiceRevisions AlteredSpecs
   - Checked historical versions: V1_1 and Specs1020 AlteredSpec show the action under a **"Designations" section** (visible for ISRECURRINGGIFT in AlteredSpec) with simpler `Visible="= not ISPOSTED"` + sibling "Edit posted designations" action (EED3C47A, form 776504EC) — spec evolved over revisions
   - Found form spec: RevenueSplit.Edit.xml (DataFormInstanceID F9A41804); also found RevenueTransactionProfile.View.xml line 2022 references ShowDataForm f9a41804 (new UI custom view form wiring!)
   - Pulled test records from yesterday's notes: rev-10001996 (auction donation, from 3968323), rev-10002007/REVENUEID 2b41e328-a0a9-46a6-81a3-884e787ff51e (POSTED payment, from 3968317) — neither satisfies all three visible conditions
</history>

<work_done>
**Story 3968317: COMPLETE** ✅ — results table + methodology delivered in chat, daily notes updated, todos done.

**Story 3968422: spec analysis phase done (~30%)**
- [x] ADO story fetched, action metadata extracted
- [x] 6 SQL todos created
- [x] Spec verified in MAIN RevenueTransaction.Page.xml line 755-771 — contradiction documented
- [x] Cross-referenced all 7 spec files containing action 7c8c17b3
- [x] Historical spec versions checked (V1_1, ServiceRevisions Specs1020)
- [x] Form identified: RevenueSplit.Edit.xml (F9A41804)
- [ ] Decide test approach given dead-code contradiction (likely ask user OR run negative test: verify action correctly ABSENT in both UIs on auction donation record + check API evaluateDataFormSectionActions for visible:false)
- [ ] Find suitable test record (need unposted auction donation rev-10001996 status check; may reuse it since page section requires ISAUCTIONDONATION=true)
- [ ] Classic UI verification
- [ ] New UI verification
- [ ] Compile results table + numbered step methodology (chat only)
- [ ] Append completion to NEW daily notes file 2026-07-10.md (doesn't exist yet — no morning routine run today)

**SQL todos state**: 7 done (prior stories) + 1 old pending (unknown — query to identify) + 6 new pending for 3968422.

**Browser state**: last on new UI failed GL batch page (from 3968317 wrap-up); needs navigation for 3968422 testing.
</work_done>

<technical_details>
**Story 3968422 spec findings (CRITICAL for verdict):**
- MAIN spec RevenueTransaction.Page.xml line 755: Section b51d3011 "Details" `Visible="=Page.Fields!ISAUCTIONDONATION"`, contains DataForm 51024df6 + the action at line 758
- Action visible: `= not ISPOSTED AndAlso SPONSORSHIPID Is Nothing AndAlso not ISAUCTIONDONATION`; DefaultAction: `= (not ISPOSTED) AndAlso (not ISAUCTIONDONATION)` — **mutually exclusive with section visibility → action is dead code on this page in current spec**
- Story's parent feature 3965135 is "Revenue Transaction page (Auction Donation)" — so the story exists because the conversion inventory walked the auction-donation view of this page; correct expected behavior on an auction donation record = section visible, action hidden
- Same action ID on OTHER pages: Revenue.Page.xml line 331 (visible uses POSTSTATUSCODE, context PageContextID, same form F9A41804), RevenueDetail.Page.xml line 324 (different form B6D83DF4-968A-446b-9C77-2635CFE4FA17)
- Historical: V1_1 (line 284) and ServiceRevisions Specs1020 AlteredSpec (line 495) show action under "Designations" section (AlteredSpec section visible=ISRECURRINGGIFT) with `Visible="= not ISPOSTED"` + sibling "Edit posted designations" (EED3C47A/form 776504EC) — visibility narrowed over releases
- Tab containing section: line 216, ID 7bbf6797-c043-49d7-8a36-74cf675340ed, caption switch: ISMGPLEDGE|ISPENDINGGIFT→"Designations", ISORDER→"Order Details", else→"Details" — matches story title
- Form: RevenueSplit.Edit.xml, DataFormInstanceID F9A41804-E194-4c06-806E-1DCC35D4BF7D
- New UI wiring hint: RevenueTransactionProfile.View.xml line 2022 has `<ShowDataForm DataFormInstanceID="f9a41804...">` — the custom new-UI profile view references this form somewhere
- This is a **ShowDataForm (modal edit form) action** — unlike prior 2 stories (navigation), form checklist items APPLY: form opens, fields populate from REVENUEID context, cancel works. Avoid actually SAVING to prevent data mutation (or confirm with user first)

**Test records available:**
- rev-10001996 = auction donation (ISAUCTIONDONATION=true) → section visible, action should be HIDDEN (negative test)
- rev-10002007 / REVENUEID 2b41e328-a0a9-46a6-81a3-884e787ff51e = POSTED payment → fails not-ISPOSTED; also ISAUCTIONDONATION=false → section hidden entirely
- For positive test of the action, would need Revenue.Page (different page) — but story is scoped to RevenueTransaction page

**Environment (carried forward):**
- Classic: https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux
- New UI: https://app.blackbaud.com/infinity/ecrm/pages/{pageId}/records/{recordId}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky ; RevenueTransaction pageId = 387f861b-6c03-486c-9ff5-9cc5bb7a5275; BFF proxy inf-pusa01.app.blackbaud.net/uxbff/proxy/ecrm/
- Classic record URL hash pattern: #pageType=p&pageId={id}&recordId={REVENUEID}

**Playwright/env quirks (accumulated):**
- Refs regenerate after ANY navigation — re-snapshot; snapshots >20KB → save with filename: then grep
- Classic titles update async (~5-8s); leftover ExtJS dialogs block clicks — close via `dlg.querySelector('.x-tool-close').click()` in evaluate; duplicate stale DOM field instances — filter by offsetParent !== null
- Keyboard test pattern: evaluate getElementById().focus() → verify activeElement → press_key Enter
- Network bodies: browser_network_request with index + part:response-body + filename
- Classic baseline ~40 console errors (noise); new UI ~11 errors 4 warnings
- Python NOT installed — use PowerShell ConvertFrom-Json
- Recursive Infinity XML grep is SLOW (>120s) — use targeted dirs (Blackbaud.AppFx.Fundraising.Catalog) or built-in grep tool instead
- ADO evaluateDataFormSectionActions returns ALL actions with enabled/visible flags — use to verify server-side visibility evaluation matches spec conditions

**Checklist adaptation for THIS story:** form items apply (edit form action). Prior N/A rationale (navigation-only) does NOT carry over.

**Open question:** whether to ask user about the dead-code contradiction before testing, or proceed with negative verification (action absent in both UIs + API returns visible:false). User earlier said "If you need clarification for anything ask me before you begin" — leaning toward flagging the contradiction and asking whether to proceed as negative test.
</technical_details>

<important_files>
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml`
  - THE spec for story 3968422 (read-only). Line 755: Section b51d3011 (Visible=ISAUCTIONDONATION); lines 758-768: action 7c8c17b3 with contradictory visible condition, ShowDataForm f9a41804, context =REVENUEID, RefreshPage; line 216: containing Tab 7bbf6797 with switch caption
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueSplit.Edit.xml`
  - The edit form (DataFormInstanceID F9A41804) the action opens — needed for form-field verification phase
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransactionProfile.View.xml`
  - New UI custom profile view; line 2022 references ShowDataForm f9a41804 — clue for how new UI should wire this action
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\Revenue.Page.xml` (line 331) & `RevenueDetail.Page.xml` (line 324)
  - Same action ID on other pages with different conditions/context — comparison evidence for report
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Galileo.ServiceRevisions.Specs1020\AlteredSpec.RevenueTransaction.Page.xml` (line 495) & `Blackbaud.AppFx.Fundraising.Catalog.V1_1\RevenueTransaction.Page.1.1.xml` (line 284)
  - Historical versions showing spec evolution (Designations section, simpler visibility, sibling "Edit posted designations" action)
- `~/.copilot/fractal/data/daily-notes/2026-07-09.md`
  - Yesterday's notes with completed 3968323 + 3968317 entries and test record IDs. Today's file 2026-07-10.md NOT yet created
- Session SQL todos table
  - 6 pending todos for 3968422 (spec ✅ effectively done but not marked; record, classic, classic-form, newui, compile pending) + 1 unknown old pending todo
</important_files>

<next_steps>
Immediate:
1. Mark 3968422-spec todo done; query the 1 unknown old pending todo
2. **Flag the spec contradiction to user** (section requires ISAUCTIONDONATION, action requires NOT it → action can never render on this page) and confirm test approach: negative verification (expect action ABSENT in both UIs on auction donation record rev-10001996, backed by API evaluateDataFormSectionActions visible:false) — per user's standing instruction to ask before starting when clarification is needed
3. Classic UI: open rev-10001996 (auction donation), go to Details tab (auction variant), verify Details section shows but "Edit designations" action absent; capture network/API evidence
4. New UI: same record, same negative verification + API captures (evaluateDataFormSectionActions should return action with visible:false, or absent)
5. Optional context: demonstrate action works on Revenue.Page (where conditions CAN be satisfied) if user wants positive-path evidence of the form opening
6. Compile chat deliverable: numbered step-by-step methodology (user explicitly asked "give me steps for everything") + checklist results table + verdict (likely: dead code on RevenueTransaction page / correct-by-spec absence, story may need PM decision on whether conversion is even applicable)
7. Create today's daily notes 2026-07-10.md and log completion
</next_steps>