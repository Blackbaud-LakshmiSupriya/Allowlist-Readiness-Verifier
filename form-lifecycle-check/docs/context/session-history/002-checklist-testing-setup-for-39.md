<overview>
Akshat's session had three phases: (1) research the best browser automation approach (verdict: Playwright MCP), (2) locate the CRM "Item name" action from ADO story 3968323 in specs and live classic BBCRM UI via Playwright (completed), and (3) — the active task — execute an Excel testing checklist against story 3968323, testing and verifying BOTH the new UI (hosted SKY shell) and classic UI (crm5740ux UAT webshell) for all checklist conditions. Clarifications were just gathered; actual checklist testing has NOT yet started.
</overview>

<history>
1. User asked to research the best browser automation approach ("fast and understands well")
   - Ran parallel web searches (Playwright/Puppeteer/Selenium, browser-use, Stagehand, Playwright MCP, Chrome DevTools MCP)
   - Delivered verdict: Playwright MCP (accessibility-tree snapshots = fast + semantic, already available as `playwright-browser_*` tools)
   - Logged verdict to daily notes 2026-07-09

2. User asked to find the action from ADO story 3968323
   - Fetched work item: User Story "Unfinished: Action - Item name (Summary Section) - AUCTIONITEMNAME", iteration B5S2, parent feature 3965135 ("Revenue Transaction page (Auction Donation)"), tag RevenueTransactionPage
   - Found action XML in `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml` (~line 115): `<Action ID="11EC7F0F-C267-49f4-BBD5-B4703153719F" Caption="Item name" LinkFieldID="AUCTIONITEMNAME">` with `ShowPage PageID="7a24dd64-7d18-431a-92d2-fc4809430979"` (Auction Item Page), ActionContext SectionField=AUCTIONITEMID

3. User asked to find it in the live UI via Playwright
   - Navigated webshell at crm5740ux.nxt.blackbaud-test.com (SSO cached, auto-signed in as Akshat Dalmia)
   - Revenue functional area → Transaction search task → had to select "Auction donation" from Transaction type dropdown (typing alone didn't commit the value — needed dropdown img click f11e880 then option click)
   - Search returned 7 auction donation records; double-clicked first row → opened Revenue Transaction page `#pageType=p&pageId=387f861b-6c03-486c-9ff5-9cc5bb7a5275&recordId=9779cac1-9636-4004-939d-b32c87abb65d` (record rev-10001996, $2,500, 6/25/2026, "1014-1203NewHHMember Household")
   - Found **Item name: AnonymousAuctionItem** rendered as hyperlink in Transaction summary → Summary section; clicked it → navigated to Auction Item page (pageId=7a24dd64... exact spec match, recordId=a493d720-10ba-4e75-8c81-da5d3a7a80af)
   - Screenshot saved `C:\Users\Akshat.Dalmia\.copilot\item-name-action.png`; logged completion to daily notes

4. User attached Excel testing checklist and asked to test/verify BOTH new UI and classic UI for all conditions, asking clarifications first
   - Parsed xlsx via PowerShell (System.IO.Compression + XML parsing of sharedStrings/sheets — Python not installed)
   - Checklist structure captured (see technical_details)
   - Asked clarifying questions; user answered: target = story 3968323 (Item name action); new UI = hosted URL `https://app.blackbaud.com/infinity/ecrm/pages/d82c4e5c-a28a-48a1-963a-86cd6fdc6c0c/records/970a952b-5838-46ca-a3a6-2385459947df?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky`; classic UI = same crm5740ux UAT (user confirmed same DB as new UI envid)
   - Compaction occurred before testing began
</history>

<work_done>
Files updated:
- `~/.copilot/fractal/data/daily-notes/2026-07-09.md`: appended browser-automation research verdict + Playwright UI navigation completion log

Artifacts:
- `C:\Users\Akshat.Dalmia\.copilot\item-name-action.png` — screenshot of classic UI Revenue Transaction page showing Item name link
- Snapshots: `revenue-fa2.md`, `txn-search.md`, `txn-results.md`, `rev-txn-page.md` (all in `C:\Users\Akshat.Dalmia\.copilot\`)

Work completed:
- [x] Browser automation research (Playwright MCP verdict)
- [x] Story 3968323 action located in XML spec + classic UI, click-verified
- [x] Testing checklist xlsx parsed and understood
- [x] Clarifications gathered (target story, new UI URL, classic env)
- [ ] **NOT STARTED**: Execute checklist testing against both UIs for story 3968323

Playwright browser state at compaction: on classic UI Auction Item page (AnonymousAuctionItem) at crm5740ux, signed in.
</work_done>

<technical_details>
**Target action (story 3968323)**: `<Action ID="11EC7F0F-C267-49f4-BBD5-B4703153719F" Caption="Item name" LinkFieldID="AUCTIONITEMNAME" CaptionResourceKey="$$item_name">` with `<common:ShowPage PageID="7a24dd64-7d18-431a-92d2-fc4809430979">` + `<common:SectionField>AUCTIONITEMID</common:SectionField>`. Lives in `<SummarySection>` of RevenueTransaction.Page.xml. Whitelist TS entry: `name: 'Item name', id: '11ec7f0f-c267-49f4-bbd5-b4703153719f', type: ComponentType.Action`. Only visible on Auction Donation transactions.

**Test environments**:
- Classic: `https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux` — SSO cached in Playwright profile, no login needed. Revenue Transaction page = `#pageType=p&pageId=387f861b-6c03-486c-9ff5-9cc5bb7a5275&recordId=<GUID>`
- New UI: `https://app.blackbaud.com/infinity/ecrm/pages/d82c4e5c-a28a-48a1-963a-86cd6fdc6c0c/records/970a952b-5838-46ca-a3a6-2385459947df?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky` (user-provided; note pageId d82c4e5c differs from classic spec ID 387f861b — new UI uses its own page GUID mapping; recordId 970a952b is a different auction donation record than the classic one we used)
- User confirmed both point to the SAME database
- Known classic test records: 7 auction donations exist; rev-10001996 = recordId 9779cac1-9636-4004-939d-b32c87abb65d, item "AnonymousAuctionItem" (auction item recordId a493d720-10ba-4e75-8c81-da5d3a7a80af). New UI record 970a952b should also be openable in classic via `#pageType=p&pageId=387f861b-6c03-486c-9ff5-9cc5bb7a5275&recordId=970a952b-5838-46ca-a3a6-2385459947df` for true parity on the same record.

**Checklist structure** (from xlsx, sheet "Testing Checklist - Akshat", 17 items; sheet "Amith" has 20 incl. enablement/visibility condition checks): Sections = Environment Setup (open new UI SPA, open OG CRM UAT), Data Validation (Verify ID, Verify DataFormInstanceId), API & Payload Verification (inspect request payloads, validate number of API calls, verify response from WebShell, verify response from UIModelingService), Database Checks (confirm DB update, validate persisted values), New UI Form Submission (submit unaltered, submit invalid, error handling), New UI Post Submission (appropriate post-submission event / component vs page refresh), New UI Custom Logic (customJS check), Parity & Comparison (compare old vs new UI fields), Accessibility (keyboard-only completion), Functionality (enablement condition, visibility condition — Amith sheet only). Status values: ⬜ Pending / 🚫 Not Applicable / ✅ Passed / ❌ Failed. Bugs sheet exists with 3 sample bugs.

**Checklist adaptation for an ACTION story** (not a data form): Verify ID = action GUID in whitelist; DataFormInstanceId likely N/A (no form); form submission items likely N/A; post-submission = navigation to Auction Item page; parity = link presence/behavior in both UIs; a11y = keyboard reachability/activation of link.

**Playwright MCP quirks**: webshell content in iframes, snapshots 25KB+ — always save with `filename:` param and grep, never inline. Snapshot files land in `C:\Users\Akshat.Dalmia\.copilot\` (auto-snapshots in `.playwright-mcp\` subfolder). Classic ExtJS comboboxes: `fill()` sets text but doesn't commit value — must click dropdown arrow img then click the option element. Classic pages log ~41 console errors normally (baseline noise). Network inspection via `playwright-browser_network_requests`/`network_request` tools will be needed for API & Payload checks.

**Environment**: Python NOT installed (only WindowsApps stub); Node v20.19.0 available; xlsx parsed via PowerShell System.IO.Compression + XML. ADO quirk: `ado-work_list_team_iterations timeframe:"current"` returns empty for BBCRM - Firebolt.

**Open questions/assumptions**: DB checks — no direct SQL access confirmed; may need to mark N/A or verify persistence via UI refresh. CustomJS — likely N/A for this action (was N/A for all forms on Akshat's sheet). Whether user wants checklist results written back into a new xlsx/markdown report or just chat summary — not yet asked.
</technical_details>

<important_files>
- `C:\Users\Akshat.Dalmia\.copilot\attachments\2b7ddb8f-adee-463f-8f82-56388c4f7266-Testing_Checklist - Private Sheet.xlsx`
  - The testing checklist to execute; 3 sheets (Akshat 17-item, Amith 20-item, Bugs)
  - Fully parsed; content captured in technical_details
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml`
  - Source spec with the target action (~line 115, SummarySection → Actions); read-only reference
- `~/.copilot/fractal/data/daily-notes/2026-07-09.md`
  - Session log; append test results/completion here
- `C:\Users\Akshat.Dalmia\.copilot\item-name-action.png`
  - Evidence screenshot of classic UI action location
</important_files>

<next_steps>
Active task: execute the testing checklist for story 3968323 against BOTH UIs. Plan:

1. Open new UI URL (app.blackbaud.com link user gave) in Playwright; may hit Blackbaud SSO (likely cached). Snapshot to file + grep.
2. Verify "Item name" link renders in new UI Summary section for record 970a952b; click-verify navigation to Auction Item page equivalent; capture screenshot.
3. Open same record in classic (`#pageType=p&pageId=387f861b-6c03-486c-9ff5-9cc5bb7a5275&recordId=970a952b-5838-46ca-a3a6-2385459947df`) for true same-record parity; compare summary fields.
4. Data Validation: confirm action ID 11ec7f0f in whitelist (already have from story description).
5. API & Payload: use playwright-browser_network_requests on new UI page load / link click — check UIModelingService + WebShell responses, count calls.
6. Accessibility: keyboard-only — Tab to the Item name link, press Enter, verify navigation (both UIs).
7. Mark N/A items (form submission, DB writes, customJS) with rationale — this is a read-only navigation action, not a form.
8. Compile results into checklist-format report (⬜/🚫/✅/❌ per item), ask user if they want it written to a file/xlsx, log to daily notes.

Consider asking user whether results should be written back to the Excel file or a markdown report.
</next_steps>