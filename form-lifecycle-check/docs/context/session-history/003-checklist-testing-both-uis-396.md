<overview>
Akshat is executing an Excel testing checklist against ADO story 3968323 ("Unfinished: Action - Item name (Summary Section) - AUCTIONITEMNAME"), verifying BOTH the new UI (hosted SKY shell at app.blackbaud.com) and classic UI (crm5740ux UAT webshell) via Playwright MCP browser automation. User chose: adapt the checklist (mark form-only items N/A since this is a navigation *action*, not a data form) and deliver results as a **chat summary only** (no file/xlsx report). Testing is ~85% complete — only the classic UI keyboard Enter activation and final results compilation remain.
</overview>

<history>
1. (Prior compacted context) User researched browser automation (verdict: Playwright MCP), located story 3968323's action in spec XML + classic UI, parsed testing checklist xlsx, gave clarifications: target = story 3968323, new UI URL provided, classic = same crm5740ux DB.

2. Asked user two final clarifications via ask_user:
   - Adapt checklist for action story? → **"Adapt it — mark form-only items N/A"**
   - Results delivery? → **"Just a chat summary"**

3. Set up 8 todos in session SQL DB, then began testing:
   - Navigated to user-provided new UI URL → loaded "Update contact information" (constituent page) — the user's URL was a template with wrong pageId/recordId
   - **Discovered pageIds map 1:1 between UIs** via "Switch to Classic experience" link; derived correct new UI URL: `https://app.blackbaud.com/infinity/ecrm/pages/387f861b-6c03-486c-9ff5-9cc5bb7a5275/records/9779cac1-9636-4004-939d-b32c87abb65d?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky` → loaded "6/25/2026 Auction donation: $2,500.00" (same record as classic tests: rev-10001996)

4. New UI verification (all passed):
   - Snapshot: **Item name: AnonymousAuctionItem** renders as `<button class="sky-btn sky-btn-link-inline uim-link-field-viewable-wrap">` in Summary section (vs `<a href="#">` in classic)
   - Network capture: WebShellService `evaluateDataFormSectionActions` response contains exact action `{"caption":"Item name","enabled":true,"fieldName":"AUCTIONITEMNAME","id":"11ec7f0f-c267-49f4-bbd5-b4703153719f","visible":true}`
   - UIModelingService `createDataFormSession` (dataFormInstanceId=74f1a311) payload contains `AUCTIONITEMNAME="AnonymousAuctionItem"` (fieldType 24) + hidden `AUCTIONITEMID=a493d720-10ba-4e75-8c81-da5d3a7a80af`
   - Verified spec XML mapping: section d2b859cc = Transaction summary (contains action), DataForm 74f1a311 = summary view form
   - Click test: clicked button → SPA-routed to `pages/7a24dd64-7d18-431a-92d2-fc4809430979/records/a493d720-10ba-4e75-8c81-da5d3a7a80af` = exact spec ShowPage PageID + AUCTIONITEMID context — no full page reload; screenshot saved
   - Keyboard test: focused button via evaluate (tabIndex=0, real BUTTON), pressed Enter → navigated correctly ✅

5. Classic UI verification (in progress):
   - Navigated back, then to classic same record → loaded fine
   - Snapshot: Summary table has "Item name: AnonymousAuctionItem" link (href="#", ref f34e621); full Summary + Status field values captured for parity
   - Focused classic link via evaluate: `{focusedCorrectly: true, tabIndex: 0, tag: "A", href: "#"}` — **was about to press Enter when compaction hit**
</history>

<work_done>
Files created (evidence artifacts in `C:\Users\Akshat.Dalmia\.copilot\`):
- `newui-record-page.md` — snapshot of wrong URL (contact info page)
- `newui-rev-txn.md`, `newui-rev-txn-2.md` — new UI Revenue Transaction snapshots (Item name button at line ~113)
- `newui-pageload-requests.md` — filtered network log (27 API calls)
- `evalSectionActions-summary.json` — WebShell response w/ action id 11ec7f0f enabled+visible
- `evalSectionActions-b51d3011.json` — Details section actions response
- `createDataFormSession-74f1a311.json` — UIModelingService form session payload
- `newui-auction-item-page.png` — screenshot of new UI after action click
- `classic-rev-txn.md` — classic UI snapshot (Item name link at lines 546-550)

SQL todos state: env-new-ui ✅, data-validation ✅, api-payload ✅, click-nav-new ✅ done; env-classic 🔵 in_progress; parity, a11y, compile ⬜ pending (parity data already gathered, just needs write-up).

Playwright browser state: on classic UI Revenue Transaction page (rev-10001996), Item name link (ref f34e621 in classic-rev-txn.md snapshot) **currently focused** — next action is press Enter.

- [x] New UI: action renders, correct caption/value
- [x] New UI: API payloads verified (WebShell + UIModelingService)
- [x] New UI: click navigation verified (exact spec page + record)
- [x] New UI: keyboard-only activation verified
- [x] Classic UI: same record opened, parity fields captured
- [x] Classic UI: link focusable (tabIndex 0)
- [ ] Classic UI: press Enter → verify navigation to Auction Item page
- [ ] Compile full checklist results table (⬜/🚫/✅/❌) as chat summary
- [ ] Log completion to daily notes 2026-07-09
</work_done>

<technical_details>
**Target action (story 3968323)**: `<Action ID="11EC7F0F-C267-49f4-BBD5-B4703153719F" Caption="Item name" LinkFieldID="AUCTIONITEMNAME">` + `ShowPage PageID="7a24dd64-7d18-431a-92d2-fc4809430979"` + SectionField AUCTIONITEMID. In SummarySection ID=d2b859cc-4b69-4b81-a318-6dd14b7047b6 ("Transaction summary") of `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml`. Summary DataForm=74f1a311-2ed9-4c0b-b666-9bf318748d9b; Details section b51d3011 (DataForm 51024df6, Visible="=Page.Fields!ISAUCTIONDONATION").

**URL discovery**: New UI URLs = `https://app.blackbaud.com/infinity/ecrm/pages/{classicPageId}/records/{recordId}?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky` — pageIds are IDENTICAL between classic and new UI (user-provided URL was just a different page/record). "Switch to Classic experience" link on new UI confirms mapping.

**Test record**: rev-10001996 = recordId 9779cac1-9636-4004-939d-b32c87abb65d, auction donation $2,500 6/25/2026, constituent "1014-1203NewHHMember Household", item "AnonymousAuctionItem" (auction item recordId a493d720-10ba-4e75-8c81-da5d3a7a80af), Posted (gl-10000008).

**API verification results (new UI page load)**: ~27 dynamic API calls filtered on uimodel|webshell|infinity. Key: `sessionStart`, `getPage` (WebShellService.ashx via inf-pusa01.app.blackbaud.net/uxbff/proxy/ecrm/), 2× `createDataFormSession` (74f1a311 summary + 51024df6 details), 2× `evaluateDataFormSectionActions` (sections b51d3011 + d2b859cc). Summary section actions response (request index 255) = JSON array of 12 actions, ours: `{"caption":"Item name","enabled":true,"fieldName":"AUCTIONITEMNAME","id":"11ec7f0f-c267-49f4-bbd5-b4703153719f","visible":true}`. Several 404s on remote-modules container-aliases for legacy .png/htmlforms — baseline noise, auctiondonationdetailviewform.html 404'd but revenuetransactionprofileviewform.html 200'd.

**Rendering parity**: Classic = `<a href="#" tabIndex=0>` inside Summary table; New UI = `<button class="sky-btn sky-btn-link-inline uim-link-field-viewable-wrap" tabIndex=0>` in dt/dd description list. Field values identical: Item name AnonymousAuctionItem, Category Services, Subcategory empty ("None found." in new UI), Expiration date empty. Status section identical (Not acknowledged, Posted, 6/25/2026, gl-10000008). Minor diff: classic shows "VAT amount: $0.00" in txn summary, new UI shows "Type: Auction donation" instead — section view form difference, NOT action-related, doesn't fail parity for this story.

**Checklist adaptation (user-approved)**: N/A items = DataFormInstanceId verify (action has none — though 74f1a311 session hosts it), form submission (unaltered/invalid/error handling), DB write checks, customJS, post-submission event (navigation IS the behavior). Testable = env setup ×2, verify ID, API payload items, WebShell/UIModelingService responses, navigation, parity, keyboard a11y.

**Playwright quirks**: refs regenerate after navigation (f26e114 → f26e685 for same button — must re-snapshot). SPA click preserved console count (no reload); classic pages log ~38-41 console errors baseline. Keyboard test pattern: `evaluate` element.focus() then `press_key` Enter. New UI page title updates asynchronously (~8s waits needed). Snapshots >20KB — always `filename:` + grep.

**Environment**: Python NOT installed; Node v20.19.0; PowerShell for JSON parsing (ConvertFrom-Json). SSO cached in Playwright profile for both blackbaud.com and blackbaud-test.com.
</technical_details>

<important_files>
- `C:\Users\Akshat.Dalmia\.copilot\classic-rev-txn.md`
  - Classic UI snapshot; Item name link ref **f34e621** (lines 546-550), currently focused in live browser
  - Summary/Status parity data at lines 500-580
- `C:\Users\Akshat.Dalmia\.copilot\evalSectionActions-summary.json`
  - Primary API evidence: action 11ec7f0f enabled+visible in WebShell response
- `C:\Users\Akshat.Dalmia\.copilot\createDataFormSession-74f1a311.json`
  - UIModelingService payload evidence: AUCTIONITEMNAME + hidden AUCTIONITEMID
- `C:\Users\Akshat.Dalmia\.copilot\newui-pageload-requests.md`
  - Full API call inventory for "validate number of API calls" checklist item
- `C:\Users\Akshat.Dalmia\.copilot\newui-auction-item-page.png` + `item-name-action.png`
  - Screenshots: new UI post-click + classic UI action location
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml`
  - Spec source (read-only): action ~line 115, SummarySection line 29, sections/dataforms verified lines 29-30, 755-756
- `~/.copilot/fractal/data/daily-notes/2026-07-09.md`
  - Append final test completion log here
</important_files>

<next_steps>
Immediate (browser is mid-test — classic link focused):
1. Press Enter (`playwright-browser_press_key` key=Enter) → wait ~8s → verify classic navigated to Auction Item page (`#pageType=p&pageId=7a24dd64-7d18-431a-92d2-fc4809430979&recordId=a493d720-10ba-4e75-8c81-da5d3a7a80af`, title "AnonymousAuctionItem"). If Enter doesn't fire the ExtJS handler, fall back to verifying via the click test already done in prior session (classic click-nav was verified pre-compaction).
2. Mark todos env-classic/parity/a11y done in session SQL.
3. Compile final chat summary: checklist table with all 17 items → ✅/🚫 N/A per item with one-line evidence each (user wants CHAT SUMMARY ONLY, no file report). Structure: Environment Setup ✅✅, Data Validation (Verify ID ✅, DataFormInstanceId 🚫), API & Payload ✅×4, DB Checks 🚫×2, Form Submission 🚫×3, Post Submission ✅ (navigation), CustomJS 🚫, Parity ✅, A11y ✅ (both UIs), plus enablement/visibility conditions ✅ (enabled:true/visible:true from API + Visible="=Page.Fields!ISAUCTIONDONATION" spec).
4. Append completion entry to daily notes 2026-07-09 (checklist executed, verdict, artifacts list).
</next_steps>