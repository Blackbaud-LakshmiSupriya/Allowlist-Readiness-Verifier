<overview>
Akshat asked (1) for research on the best browser automation approach (needs: fast + strong page understanding), and (2) to locate a specific CRM "Action" from ADO story 3968323 — first in the XML catalog specs, then live in the classic BBCRM web UI using Playwright MCP. The approach: web research → verdict (Playwright MCP), then ADO work item lookup → CRM spec index queries → local Infinity repo XML extraction → live Playwright browser navigation through the CRM test environment webshell to visually locate the action.
</overview>

<history>
1. User asked to research the best way to do browser automation ("fast and understands well")
   - Read today's daily notes (2026-07-09) for session context — sprint B5S2 Day 4, 2 items assigned
   - Ran 6 parallel web searches covering Playwright/Puppeteer/Selenium, AI agents (browser-use, Stagehand, Skyvern), Playwright MCP a11y-tree approach, Chrome DevTools MCP, and Playwright Agents (planner/generator/healer)
   - Verified against official microsoft/playwright-mcp README (search results contained some garbled "MCP" definitions — the real one is Model Context Protocol using accessibility snapshots, not "multi-channel parallelization")
   - Delivered verdict: **Playwright MCP** is the sweet spot (a11y-tree snapshots = fast + semantic, already available in this environment as `playwright-browser_*` tools); recommended pattern: AI explores via MCP → generate deterministic Playwright scripts for repeatable runs
   - Logged the research verdict to daily notes

2. User sent fragmented message "That… that's a story id" → clarified via ask_user → "find me this action in the story 3968323"
   - Fetched ADO work item 3968323: User Story "Unfinished: Action - Item name (Summary Section) - AUCTIONITEMNAME", state New, iteration B5S2, parent feature 3965135, tag `RevenueTransactionPage`, story points 0.5
   - Queried skyux-mcp-server (query_action_config + lookup_spec_by_id): found action `11EC7F0F-C267-49f4-BBD5-B4703153719F` "Item name" in `RevenueTransaction.Page.xml` (Transaction summary section), ShowPage → Auction Item Page (`7a24dd64-7d18-431a-92d2-fc4809430979`), LinkFieldID=AUCTIONITEMNAME, context SectionField=AUCTIONITEMID; same action ID also reused in `MiscellaneousPayment.Page.xml`

3. User asked "find me this action: 3968323" (wanted the actual XML)
   - Located local spec at `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml`
   - Extracted the `<Action>` XML block (line ~115), inside `<SummarySection>` → `<Actions>`
   - Also surfaced the TS allowlist block from the story description: `name: 'Item name', id: '11ec7f0f-c267-49f4-bbd5-b4703153719f', type: ComponentType.Action`

4. User asked "where do i find this in the ui, use playwright navigate there and let me know when done"
   - Navigated Playwright browser to CRM test env webshell (`https://crm5740ux.nxt.blackbaud-test.com/5740ux/webui/webshellpage.aspx?databaseName=5740ux`)
   - Hit Blackbaud sign-in redirect, but SSO was already cached — auto-signed in as "Akshat Dalmia"
   - Home page loaded; took deep snapshot, found functional-area nav (Home, Constituents, Marketing and Communications, Revenue, Events, Memberships, Prospects, Volunteers, Foundations, Sponsorship, Fundraising)
   - Clicked **Revenue** functional area → landed on Revenue page (`#pageType=fa&faId=4165d14f-fb47-40a0-a4a3-056c6193a42f`)
   - Saved snapshot to file (`revenue-fa.md`, ended up at `C:\Users\Akshat.Dalmia\.copilot\revenue-fa.md`); grep for "Transaction search" link only matched "Post to GL" links so far — was mid-search for the Transaction search task link when compaction occurred
</history>

<work_done>
Files updated:
- `~/.copilot/fractal/data/daily-notes/2026-07-09.md`: appended research verdict note (Playwright MCP recommendation)

Artifacts/snapshots:
- `C:\Users\Akshat.Dalmia\.copilot\revenue-fa.md` — Playwright a11y snapshot of the Revenue functional-area page (only partially grepped)

Work completed:
- [x] Browser automation research + recommendation (Playwright MCP)
- [x] ADO story 3968323 fetched and decoded
- [x] Action found in CRM specs + local XML extracted
- [ ] **In progress**: Live UI navigation — signed into webshell, on Revenue functional-area page, need to find "Transaction search" task, locate an auction donation revenue transaction, and show the "Item name" link in the Transaction summary section
</work_done>

<technical_details>
- **The target action** (story 3968323): `<Action ID="11EC7F0F-C267-49f4-BBD5-B4703153719F" Caption="Item name" LinkFieldID="AUCTIONITEMNAME" CaptionResourceKey="$$item_name">` containing `<common:ShowPage PageID="7a24dd64-7d18-431a-92d2-fc4809430979"><common:ActionContext><common:SectionField>AUCTIONITEMID</common:SectionField></common:ActionContext></common:ShowPage>`. It lives in `<SummarySection>` of the Revenue Transaction page — renders the AUCTIONITEMNAME summary field as a hyperlink navigating to the **Auction Item Page** with AUCTIONITEMID as context. **Only visible on Auction Donation transactions** (parent feature 3965135 = "Revenue Transaction page (Auction Donation)").
- Revenue Transaction page spec ID: `387f861b-6c03-486c-9ff5-9cc5bb7a5275`; Auction Item Page spec: `Blackbaud\AppFx\Auction\Catalog\AuctionItem.Page.xml`, ContextRecordType "Auction Item".
- Allowlist TS block (from story description): `name: 'Item name', id: '11ec7f0f-c267-49f4-bbd5-b4703153719f', type: ComponentType.Action`
- **Webshell navigation**: URL hash routing works like `#pageType=fa&faId=...` for functional areas; direct page navigation possible via pageId/recordId hash params (e.g., `#pageType=p&pageId=387f861b-6c03-486c-9ff5-9cc5bb7a5275&recordId=<GUID>`) — could shortcut record lookup if a transaction GUID is known.
- SSO to the test env was already cached in the Playwright browser profile — no credentials needed.
- Webshell content is inside iframes; a11y snapshots are large (25KB+) — save to file (`filename:` param) and grep, rather than inline snapshots.
- Playwright MCP snapshot files save relative to `C:\Users\Akshat.Dalmia\.copilot\` (not the chat cwd) — `revenue-fa.md` landed there, while auto-snapshots go to `.playwright-mcp\` under that same root.
- Research verdict details: Playwright MCP uses accessibility-tree snapshots (structured semantic data, no vision model) = fast + understands; browser-use (Python, ~89% WebVoyager) best for full autonomy but slow (LLM call per step); Stagehand (TypeScript, act/extract/observe hybrid) good middle ground; Playwright v1.56 Agents = planner/generator/healer for test-gen workflows.
- Beware: several web-search results mis-defined "MCP" (e.g., "multi-channel parallelization") — corrected against the official microsoft/playwright-mcp repo.
- ADO quirk (known): `ado-work_list_team_iterations timeframe:"current"` returns empty for team BBCRM - Firebolt; parse sprint from work item IterationPath instead.
</technical_details>

<important_files>
- `C:\Projects\Infinity\DEV\MAIN\Blackbaud.AppFx.Fundraising.Catalog\RevenueTransaction.Page.xml`
  - Source spec containing the target action; read-only reference
  - Action block at ~line 115, inside `<SummarySection>` → `<Actions>`
- `~/.copilot/fractal/data/daily-notes/2026-07-09.md`
  - Session source of truth; appended browser-automation research verdict
- `C:\Users\Akshat.Dalmia\.copilot\revenue-fa.md`
  - Saved a11y snapshot of Revenue functional-area page; grep it for task links ("Transaction search")
</important_files>

<next_steps>
Remaining work (active task — user asked to find the action in the UI via Playwright and report when done):
1. Grep `revenue-fa.md` more broadly (pattern like `link "` or `Transaction search|Auction`) to find the Transaction search task ref on the Revenue page — earlier narrow grep only matched "Post to GL" links
2. Click "Transaction search" → search for an **auction donation** transaction (transaction type filter if available); alternative shortcut: find an auction item purchase via Events/Auctions area, or navigate directly via URL hash with pageId `387f861b-6c03-486c-9ff5-9cc5bb7a5275` + a known transaction recordId
3. Open the revenue transaction record → confirm the **"Item name"** link appears in the Transaction summary section (link on AUCTIONITEMNAME value)
4. Optionally click it to verify navigation to the Auction Item Page
5. Report back to user with where it appears (screenshot would help), then log completion to daily notes
</next_steps>