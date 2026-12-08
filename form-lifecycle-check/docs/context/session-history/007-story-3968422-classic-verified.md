<overview>
Akshat is running an adapted Excel testing checklist against ADO stories for BBCRM UI Model action conversions, verifying BOTH the new UI (app.blackbaud.com SKY shell) and classic UI (crm5740ux UAT webshell) via Playwright MCP browser automation. Stories 3968323 (PASS both UIs) and 3968317 (classic PASS / new UI not implemented) are complete. Current story **3968422 "Unfinished: Action - Edit designations"** (Tab: Designations/Order Details/Details > Section: Details) is ~75% done — spec analysis and classic UI verification are COMPLETE with definitive evidence; new UI verification just started (page loaded, tabs identified). Deliverable must be chat-only: numbered step-by-step methodology + checklist results table, per user's "give me steps for everything" request.
</overview>

<history>
1. (Prior compacted work) Stories 3968323 and 3968317 completed and delivered. Story 3968422 fetched from ADO: action `7c8c17b3-569e-4684-9743-4e3980056802` "Edit designations", ShowDataForm `f9a41804` (RevenueSplit.Edit.xml), context `=Page.Fields!REVENUEID`, RefreshPage post-action, visible `= not ISPOSTED AndAlso SPONSORSHIPID Is Nothing AndAlso not ISAUCTIONDONATION`. **Spec contradiction found**: containing Section b51d3011 "Details" has `Visible="=Page.Fields!ISAUCTIONDONATION"` — mutually exclusive with action's `not ISAUCTIONDONATION` → dead code on this page in current MAIN spec.

2. This segment: verified RevenueTransactionProfile.View.xml wiring
   - Found `UIAction ActionID="EDITDESIGNATIONS"` (~line 2021) wired to same form f9a41804 with `ActionContext Fields!REVENUEID` — a SECOND wiring of the same action at profile-form level
   - Retrieved test record GUID from checkpoint 002: auction donation rev-10001996 = recordId `9779cac1-9636-4004-939d-b32c87abb65d`
   - Marked 3968422-spec + 3968422-record todos done

3. Classic UI verification (COMPLETE — PASS)
   - Navigated classic URL → session expired overnight → asked user to sign in manually via Playwright window → user confirmed signed in
   - Page loaded: "6/25/2026 Auction donation: $2,500.00 - Details" — Details tab active
   - Snapshot grep: "Edit designations" NOT visible anywhere; "Designation:" only as display field. Noted record is POSTED ("Edit posted auction donation" task present) → visible condition fails on TWO counts (ISPOSTED=true, ISAUCTIONDONATION=true)
   - DOM evaluate discovered header table CONTAINS "Edit designations" text but hidden → deeper inspection found **TWO renderings, both correctly hidden**: (a) `ctrl_6ffd9467..._EDITDESIGNATIONS_action` profile-form UIAction hidden via ancestor `div-badge revenue-type-field-group` display:none; (b) `ext-gen633` button in `x-toolbar-cell x-hide-display` TD (ext-gen632) — the story's section-toolbar action, rendered but hidden
   - Network capture: request #194 `evaluateDataFormSectionActions` with **tabId=7bbf6797 & sectionId=b51d3011** (exact story tab+section) → response: `[{"caption":"Edit designations","enabled":true,"id":"7c8c17b3-569e-4684-9743-4e3980056802","visible":false}]` — definitive server-side evidence
   - Marked 3968422-classic + 3968422-classic-form todos done (form-open N/A: action hidden by design)

4. New UI verification (IN PROGRESS)
   - Navigated to new UI URL for same record → loaded "6/25/2026 Auction donation: $2,500.00" after 12s wait (9 console errors, 9 warnings — near baseline)
   - Snapshot saved to newui-3968422.md; grep found 12 tabs with **Details tab [selected]** (ref f19e210) and "Designation" generic at line 165 (ref f19e338) — no "Edit designations" hit in grep yet (only checked pattern `designation|tab "`)
</history>

<work_done>
**Story 3968422 progress:**
- [x] Spec analysis: contradiction documented (section auction-only vs action not-auction); 7 spec files cross-referenced; historical versions checked; both wirings identified (page section action + profile UIAction)
- [x] Test record: auction donation rev-10001996 / `9779cac1-9636-4004-939d-b32c87abb65d` (also POSTED — double disqualification for action visibility)
- [x] Classic UI: PASS — action rendered-but-hidden in both wirings; server API `evaluateDataFormSectionActions` returned `visible:false, enabled:true`
- [ ] New UI: page loaded, tabs found (Details selected); NEXT: grep/DOM-check for "Edit designations" absence, capture BFF API response for section actions
- [ ] Compile chat deliverable (numbered methodology + checklist table + verdict)
- [ ] Create daily notes 2026-07-10.md (doesn't exist — no morning routine today) + log completion

**SQL todos**: 3968422-spec/-record/-classic/-classic-form done; 3968422-newui + 3968422-compile pending; 1 unknown old pending todo never identified.

**Browser state**: New UI on auction donation record, Details tab selected, snapshot saved as newui-3968422.md.
</work_done>

<technical_details>
**Story 3968422 verdict shaping up**: This is a NEGATIVE test — per current MAIN spec the action can never be visible on RevenueTransaction page (section requires ISAUCTIONDONATION, action requires NOT it). Classic behaves correctly (renders hidden, server visible:false). New UI expected: action absent/hidden. UAT env runs current spec (server response matches MAIN spec conditions, not historical V1_1 behavior).

**Key evidence (classic)**:
- Server: `evaluateDataFormSectionActions?pageId=387f861b...&tabId=7bbf6797-c043-49d7-8a36-74cf675340ed&sectionId=b51d3011-74ac-4d15-bb49-b01b6b3e3fbc&contextRecordId=9779cac1...` → `[{"caption":"Edit designations","enabled":true,"id":"7c8c17b3-569e-4684-9743-4e3980056802","imageUrl":".../edit.png...","visible":false}]`
- DOM: section toolbar button `ext-gen633` inside `x-toolbar-cell x-hide-display`; profile action `ctrl_6ffd9467_1f19_40e6_9834_66a897e10a27_EDITDESIGNATIONS_action` inside hidden `div-badge revenue-type-field-group`
- getPage request: `action=getPage&pageId=387f861b...&contextRecordId=9779cac1...` (#129)

**Spec facts**: RevenueTransaction.Page.xml line 755 Section b51d3011 `Visible="=Page.Fields!ISAUCTIONDONATION"`; line 758 action 7c8c17b3 `Visible="= not ISPOSTED AndAlso SPONSORSHIPID Is Nothing AndAlso not ISAUCTIONDONATION"`; tab 7bbf6797 line 216 caption switch (MGPLEDGE|PENDINGGIFT→"Designations", ISORDER→"Order Details", else→"Details"). Same action on Revenue.Page.xml:331 (POSTSTATUSCODE visible) & RevenueDetail.Page.xml:324 (different form B6D83DF4). Historical V1_1:284 + Specs1020 AlteredSpec:495 had simpler `not ISPOSTED` under "Designations" section + sibling "Edit posted designations" (EED3C47A/form 776504EC). RevenueTransactionProfile.View.xml ~line 2021: UIAction EDITDESIGNATIONS → same form f9a41804, context Fields!REVENUEID.

**New quirks this segment**:
- Playwright MCP `filename:` saves land in `C:\Users\Akshat.Dalmia\.copilot\` (MCP cwd), NOT session cwd `...\.copilot\chats\97af01dc-...` — grep there
- Overnight session expiry → user must manually sign in via Playwright browser window (ask_user pattern worked)
- Classic renders visible:false actions in DOM then hides them (x-hide-display / display:none) — check for hidden elements, not just absence
- Record posted-status detectable via task list ("Edit posted auction donation" task = ISPOSTED true)

**Carried-forward env**: Classic baseline ~38-40 console errors; new UI ~9 errors 9 warnings. Refs regenerate after navigation. Classic titles async 5-8s. No Python — use PowerShell ConvertFrom-Json. BFF proxy: inf-pusa01.app.blackbaud.net/uxbff/proxy/ecrm/. New UI pageId map 1:1 with classic (387f861b = Revenue Transaction page).

**Checklist adaptation**: form-open items N/A (action hidden by design on this page/record). Prior stories' deliverable format: 17-item checklist results table + numbered methodology + verdict.
</technical_details>

<important_files>
- `C:\Users\Akshat.Dalmia\.copilot\newui-3968422.md`
  - Current new UI snapshot (Details tab selected ref f19e210; "Designation" field ref f19e338 line 165; 12 tabs listed lines 137-148). Next: grep for "Edit designations" and section action buttons
- `C:\Users\Akshat.Dalmia\.copilot\classic-3968422-initial.md` & `classic-3968422-network.md`
  - Classic evidence: snapshot (Details section rows 573-623, tasks incl. "Edit posted auction donation" line 292) + network log (getPage #129, evaluateDataFormSectionActions #194 story section, #205 summary section)
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml`
  - THE spec (read-only): line 755 section b51d3011, line 758 action 7c8c17b3, line 216 tab 7bbf6797
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransactionProfile.View.xml`
  - Profile form (~line 2021): UIAction EDITDESIGNATIONS → form f9a41804 — the second wiring (also present+hidden in classic DOM)
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueSplit.Edit.xml`
  - The edit form (F9A41804) the action would open — reference only now (form-open N/A)
- `~/.copilot/fractal/data/daily-notes/2026-07-09.md`
  - Yesterday's notes with 3968323 + 3968317 completions. Today's 2026-07-10.md NOT yet created — must create when logging 3968422 completion
- Session SQL todos
  - 3968422-newui + 3968422-compile pending; 1 unidentified old pending todo
</important_files>

<next_steps>
1. **New UI action check**: grep newui-3968422.md for `Edit designations|button` in Details tab region; DOM evaluate for hidden/absent action elements (check both section-level and profile-level wirings; recall prior finding that new UI custom Status component returned [] actions for 3968317 — similar custom profile handling likely here)
2. **New UI API evidence**: browser_network_requests filtered on `evaluateDataFormSectionActions|uxbff` → get response body for the story's tab/section → expect visible:false or absent
3. Optionally scroll/click through Details tab sections in new UI to confirm section "Details" renders (parity with classic) without the action
4. Mark 3968422-newui done; compile chat deliverable: numbered step-by-step methodology (spec → record → classic DOM+API → new UI DOM+API) + checklist results table + verdict (expected: PASS parity — action correctly hidden in both UIs; spec contradiction = dead code finding worth flagging to PM on the story)
5. Create daily notes 2026-07-10.md with completion entry; mark 3968422-compile done
6. Housekeeping: identify the 1 unknown old pending SQL todo
</next_steps>