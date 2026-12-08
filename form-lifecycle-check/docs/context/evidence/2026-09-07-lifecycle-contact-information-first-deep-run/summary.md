# Checklist results — 2026-09-07 20:23

| Story | Component | Classic UI | New UI | Outcome |
|---|---|---|---|---|
| 4042040 | Action — Add > Address (deep) | ❌ FAIL | ❌ FAIL | ❌ FAIL |
| 4042041 | Action — Add > Email address (deep) | ✅ PASS | ✅ PASS | ✅ PASS |
| 4042042 | Action — Add > Phone number (deep) | ✅ PASS | ✅ PASS | ✅ PASS |
| 4042043 | Action — Edit address (deep) | ✅ PASS | ✅ PASS | ✅ PASS |
| 4042044 | Action — Edit email address (deep) | ✅ PASS | ✅ PASS | ✅ PASS |
| 4042045 | Action — Edit phone number (deep) | ✅ PASS | ✅ PASS | ✅ PASS |
| 4042046 | Action — Delete address (deep) | ✅ PASS | ✅ PASS | ✅ PASS |
| 4042047 | Action — Delete email address (deep) | ✅ PASS | ✅ PASS | ✅ PASS |
| 4042048 | Action — Delete phone number (deep) | ✅ PASS | ✅ PASS | ✅ PASS |

## [4042040] Action — Add > Address (deep) — ❌ FAIL

- Feature: Update Contact Information — Contact information section actions
- Component ID: `a129fe9e-4ac0-42df-9b0c-0d4cc0dda2a9`
- Classic UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)
- New UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Update contact information" loads for record | ✅ PASS <sub>title="Update contact information - Eric A. Adamson - Blackbaud CRM"</sub> | ✅ PASS <sub>title="Update contact information - Blackbaud CRM"</sub> |
| 2 | Baseline: data rows before lifecycle | ℹ️ INFO <sub>17</sub> | ℹ️ INFO <sub>17</sub> |
| 3 | "Address" opens "Add an address" | ✅ PASS <sub>observed "Add an address"</sub> | ✅ PASS <sub>observed "Add an address"</sub> |
| 4 | Open: service calls (in order) | ℹ️ INFO <sub>WebShellService:getPageDataListSectionAction(200) → UIModelingService:createDataFormSession(200) → htmlform:address/addressaddform2.html(200)</sub> | ℹ️ INFO <sub>WebShellService:getPageDataListSectionAction(200) → UIModelingService:createDataFormSession(200) → module:browser_htmlforms_address_addressaddform2.html(200) → module:browser_htmlforms_address_addressaddform2.html(200) → module:browser_htmlforms_address_addressaddform2.html(200) → module:browser_htmlforms_address_addressaddform2.html(200)</sub> |
| 5 | Open: WebShell section-action call carries actionId=a129fe9e… → 200 | ✅ PASS <sub>getPageDataListSectionAction contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 pageRecordId=970a952b-5838-46ca-a3a6-2385459947df sectionId=5f7b65b3… tabId=f6aa1d8e…</sub> | ✅ PASS <sub>getPageDataListSectionAction contextRecordId=970a952b-5838-46ca-a3a6-2385459947df pageRecordId=970a952b-5838-46ca-a3a6-2385459947df sectionId=5f7b65b3… tabId=f6aa1d8e…</sub> |
| 6 | Open: UIModel createDataFormSession carries dataFormInstanceId=c31a23ff… → 200 | ✅ PASS <sub>contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 recordId=—</sub> | ✅ PASS <sub>contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 recordId=—</sub> |
| 7 | Open: record ids — action call vs form session | ✅ PASS <sub>both use contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137</sub> | ℹ️ INFO <sub>action call contextRecordId=970a952b-5838-46ca-a3a6-2385459947df · form session contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 (differs — compare across UIs)</sub> |
| 8 | Open: action-metadata response | ℹ️ INFO <sub>197 bytes</sub> | ℹ️ INFO <sub>197 bytes</sub> |
| 9 | Open: createDataFormSession response | ℹ️ INFO <sub>7915 bytes</sub> | ℹ️ INFO <sub>7915 bytes</sub> |
| 10 | Open: createDataFormSession request | ℹ️ INFO <sub>4 bytes</sub> | ℹ️ INFO <sub>empty body</sub> |
| 11 | Open: no duplicate service calls | ✅ PASS <sub>2 distinct service calls (+1 form HTML/module fetch)</sub> | ✅ PASS <sub>2 distinct service calls (+4 form HTML/module fetches)</sub> |
| 12 | Custom JS in form HTML | ℹ️ INFO <sub>none — address/addressaddform2.html has no <script> tags</sub> | 🚫 N/A <sub>new UI loads the form as remote module browser_htmlforms_address_addressaddform2.html — scan applies to classic</sub> |
| 13 | Form fields (ordered) | ℹ️ INFO <sub>Type〔combobox〕 → Country〔combobox〕 → Address〔textarea〕 → City〔text〕 → State〔combobox〕 → Omit this address from validation〔checkbox〕 → ZIP〔lookup〕 → Start date〔date〕 → Recently moved/changed from this address?〔checkbox〕 → Old address〔combobox〕 → Set as primary address〔checkbox〕 → Do not send mail to this address〔checkbox〕 → Reason〔combobox〕 → Copy address to household and members〔checkbox〕 → This address is confidential〔checkbox〕 → Start date〔text〕 → End date〔text〕 → Information source〔combobox〕 → Comments〔text〕</sub> | ℹ️ INFO <sub>Type〔combobox〕 → Country*〔combobox〕 → Address〔textarea〕 → City〔text〕 → State〔combobox〕 → ZIP〔text〕 → Start date〔text〕 → Set as primary address〔checkbox〕 → This address is confidential〔checkbox〕 → Copy address to household and members〔checkbox〕 → Do not send mail to this address〔checkbox〕 → Reason〔combobox〕 → Recently moved/changed from this address?〔checkbox〕 → Old address〔combobox〕 → Start date〔text〕 → End date〔text〕 → Information source〔combobox〕 → Comments〔textarea〕</sub> |
| 14 | Form tabs | ℹ️ INFO <sub>Address \| Details</sub> | ℹ️ INFO <sub>Address \| Details</sub> |
| 15 | A11y: every control has an accessible label (screen reader) | ✅ PASS <sub>19 controls labelled</sub> | ✅ PASS <sub>18 controls labelled</sub> |
| 16 | Required markers on: Address | ⚠️ WARN <sub>not marked required in the DOM: Address (rendered required: none)</sub> | ⚠️ WARN <sub>not marked required in the DOM: Address (rendered required: Country)</sub> |
| 17 | A11y: dialog exposes role="dialog" with an accessible name | ⚠️ WARN <sub>role=none aria-modal=none name=no</sub> | ✅ PASS <sub>role=dialog aria-modal=true name=yes</sub> |
| 18 | Empty save: seeded | ℹ️ INFO <sub>required field(s) Address left empty; marker seeded into City for traceability</sub> | ℹ️ INFO <sub>required field(s) Address left empty; marker seeded into City for traceability</sub> |
| 19 | Empty save: enter City="CHKTEST rotyaw EmptyCity" | ✅ PASS | — |
| 20 | Empty save: rejected — dialog stays open and an error is shown | ❌ FAIL <sub>dialog closed; confirmFormSession HTTP 200</sub> | ❌ FAIL <sub>dialog closed; confirmFormSession HTTP 200</sub> |
| 21 | Empty save: flags the required field(s) Address | ❌ FAIL <sub>not flagged: Address — flagged: none; messages:</sub> | ❌ FAIL <sub>not flagged: Address — flagged: none; messages:</sub> |
| 22 | Empty save: validation messages | ℹ️ INFO <sub>(none)</sub> | ℹ️ INFO <sub>(none)</sub> |
| 23 | Empty save: validation round-trip | ℹ️ INFO <sub>server-side — confirmFormSession → HTTP 200</sub> | ℹ️ INFO <sub>server-side — confirmFormSession → HTTP 200</sub> |
| 24 | Empty save: nothing was saved | ❌ FAIL <sub>confirmFormSession returned 200 (1×)</sub> | ❌ FAIL <sub>confirmFormSession returned 200 (1×)</sub> |
| 25 | Row actions include "Delete"; prompt "Are you sure you want to delete this address?" appears | ✅ PASS <sub>buttons: Yes / No; focused: Yes</sub> | ✅ PASS <sub>buttons: Delete / No; focused: Delete</sub> |
| 26 | Delete: service calls (in order) | ℹ️ INFO <sub>UIModelingService:createDataFormSession(200) → WebShellService:evaluateDataListSectionActions(200) → htmlform:address/addressviewform2.html(200) → WebShellService:getPageDataListSectionAction(200) → WebShellService:simpleDataListLoad(200) → WebShellService:recordOperationGetPrompt(200) → WebShellService:recordOperationPerform(200) → UIModelingService:closeFormSession(200) → UIModelingService:closeFormSession(200) → WebShellService:getPage(200) → UIModelingService:createDataListFilterFormSession(200) → WebShellDataListService:GET(200)</sub> | ℹ️ INFO <sub>WebShellService:evaluateDataListSectionActions(200) → module:browser_htmlforms_constituent_addressdeleteaction.js(200) → WebShellService:getPageDataListSectionAction(200) → module:browser_htmlforms_constituent_addressdeleteaction.js(200) → WebShellService:recordOperationGetPrompt(200) → WebShellService:recordOperationPerform(200) → WebShellService:getPage(200) → module:D82C4E5C_A28A_48A1_963A_86CD6FDC6C0C(404) → UIModelingService:closeFormSession(200) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_goto-round.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_goto-round.png(404) → module:5df92861-001a-4b67-800f-d598f9cf334b(404) → UIModelingService:createDataListFilterFormSession(200) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_newitem.png(404) → WebShellDataListService:GET(200) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_padlock.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404)</sub> |
| 27 | Delete: record operation executed → 200 | ✅ PASS <sub>recordOperationPerform recordOperationId=0C2D6552-EC7F-4923-A4AF-AFC53114C32B recordId=34821089-ee35-4074-8eea-0e98d32533e9</sub> | ✅ PASS <sub>recordOperationPerform recordOperationId=0C2D6552-EC7F-4923-A4AF-AFC53114C32B recordId=02f40fea-9b48-4dfb-82be-c84d3dd65671</sub> |
| 28 | Delete: perform request/response | ℹ️ INFO <sub>4 / 2 bytes</sub> | ℹ️ INFO <sub>2 / 2 bytes</sub> |
| 29 | Delete: "CHKTEST rotyaw EmptyCity" row is gone | ✅ PASS | — |
| 30 | Empty save: cleanup of unexpectedly saved validation row | ⚠️ WARN <sub>"CHKTEST rotyaw EmptyCity" was deleted</sub> | ⚠️ WARN <sub>"CHKTEST roxvpy EmptyCity" was deleted</sub> |
| 31 | Invalid-value save: enter Address="CHKTEST rotyaw 100 Test St" | ✅ PASS | — |
| 32 | Invalid-value save: enter End date="99/99/9999" | ✅ PASS | ✅ PASS |
| 33 | Invalid-value save: rejected — dialog stays open and an error is shown | ❌ FAIL <sub>dialog closed; confirmFormSession HTTP 200</sub> | ✅ PASS <sub>Error: End date is required. ‖ Error: "99/99" is not a valid value for End date.</sub> |
| 34 | Invalid-value save: validation messages | ℹ️ INFO <sub>"99/99" is not a valid value for End date.</sub> | ℹ️ INFO <sub>Error: End date is required. ‖ Error: "99/99" is not a valid value for End date.</sub> |
| 35 | Invalid-value save: validation round-trip | ℹ️ INFO <sub>server-side — confirmFormSession → HTTP 200</sub> | ℹ️ INFO <sub>client-side — no confirmFormSession call issued</sub> |
| 36 | Invalid-value save: nothing was saved | ❌ FAIL <sub>confirmFormSession returned 200 (1×)</sub> | ✅ PASS <sub>no successful save call</sub> |
| 37 | Delete: "CHKTEST rotyaw 100 Test St" row is gone | ✅ PASS | — |
| 38 | Invalid-value save: cleanup of unexpectedly saved validation row | ⚠️ WARN <sub>"CHKTEST rotyaw 100 Test St" was deleted</sub> | — |
| 39 | Add: keyboard focus path | ℹ️ INFO <sub>Type → Country → Address → City → State → Omit this address from validation → ZIP → [Validate] → Start date → Recently moved/changed from this address? → Set as primary address → Do not send mail to this address → Copy address to household and members → This address is confidential → Start date → End date → Information source → Comments → [Save]</sub> | ℹ️ INFO <sub>Type → [Show all search results] → Country → Address → City → State → ZIP → Start date → [Open calendar for Start date] → Set as primary address → This address is confidential → Copy address to household and members → Do not send mail to this address → Recently moved/changed from this address? → Start date → End date → Information source → [Show all search results] → Comments → [Save]</sub> |
| 40 | Add: A11y — form completed and saved using only the keyboard | ✅ PASS <sub>4 field(s) entered by Tab/typing, Save activated with Enter</sub> | ✅ PASS <sub>4 field(s) entered by Tab/typing, Save activated with Enter</sub> |
| 41 | Add: A11y — Tab order follows the visual field order | ✅ PASS <sub>16 controls visited in visual order</sub> | ✅ PASS <sub>15 controls visited in visual order</sub> |
| 42 | Add: Save closes the dialog | ✅ PASS | ✅ PASS |
| 43 | Add save: service calls (in order) | ℹ️ INFO <sub>UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:updateField(200) → UIModelingService:updateField(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:updateField(200) → UIModelingService:updateField(200) → UIModelingService:updateField(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:confirmFormSession(200) → WebShellDataListService:GET(200)</sub> | ℹ️ INFO <sub>UIModelingService:getFieldDataSource(200) → UIModelingService:updateField(200) → UIModelingService:updateField(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:updateField(200) → UIModelingService:updateField(200) → UIModelingService:confirmFormSession(200) → UIModelingService:closeFormSession(200) → WebShellDataListService:GET(200) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_padlock.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404)</sub> |
| 44 | Add: save POST (confirmFormSession) → 200 | ✅ PASS <sub>formSessionId=dcad52a5… request 4 bytes, response 90 bytes</sub> | ✅ PASS <sub>formSessionId=4e47728f… request 0 bytes, response 90 bytes</sub> |
| 45 | Add save: request body | ℹ️ INFO <sub>null</sub> | ℹ️ INFO <sub>(empty)</sub> |
| 46 | Add save: response body | ℹ️ INFO <sub>{"formUpdateResult":{"modelUpdateResults":[]},"id":"F457733A-E516-48FD-95DE-F5F2A511F39E"}</sub> | ℹ️ INFO <sub>{"formUpdateResult":{"modelUpdateResults":[]},"id":"8EE5BE9B-8199-4560-A0E8-EC8771C2BDD7"}</sub> |
| 47 | Add: post-save — section data list refreshed | ✅ PASS <sub>WebShellDataListService reload HTTP 200</sub> | ✅ PASS <sub>WebShellDataListService reload HTTP 200</sub> |
| 48 | Add: row with "CHKTEST rotyaw 100 Test St" appears; row count = 18 | ✅ PASS <sub>row: "Address CHKTEST rotyaw 100 Test St Charleston, 29401 (Current)"</sub> | — |
| 49 | Integrity: data-row count back to baseline (only the test row was created/deleted) | ✅ PASS <sub>17 rows, no run-token rows left</sub> | ✅ PASS <sub>17 rows, no run-token rows left</sub> |
| 50 | No new console errors during the lifecycle | ⚠️ WARN <sub>2 new: Failed to load resource: the server responded with a status of 400 (See fault object for more inform ‖ Cannot read properties of null (reading '185b6ad1-8df9-4a7d-ab02-199220158b07')</sub> | ⚠️ WARN <sub>1 new: Failed to load resource: the server responded with a status of 400 ()</sub> |
| 51 | Empty save: enter City="CHKTEST roxvpy EmptyCity" | — | ✅ PASS |
| 52 | Delete: "CHKTEST roxvpy EmptyCity" row is gone | — | ✅ PASS |
| 53 | Invalid-value save: enter Address="CHKTEST roxvpy 100 Test St" | — | ✅ PASS |
| 54 | Add: row with "CHKTEST roxvpy 100 Test St" appears; row count = 18 | — | ✅ PASS <sub>row: "Address CHKTEST roxvpy 100 Test St Charleston, 29401 (Current)"</sub> |

### Cross-UI comparison — 18 match · 14 differ · 7 info

| Aspect | Result | Detail |
|---|---|---|
| Field count | 🟠 DIFF | classic 19 · new UI 18 |
| Field set | 🟠 DIFF | classic-only: Omit this address from validation · new-UI-only: — |
| Field order (common fields) | 🟠 DIFF | classic: Type → Country → Address → City → State → ZIP → Start date → Recently moved/changed from this address? → Old address → Set as primary address → Do not send mail to this address → Reason → Copy address to household and members → This address is confidential → Start date → End date → Information source → Comments · new UI: Type → Country → Address → City → State → ZIP → Start date → Set as primary address → This address is confidential → Copy address to household and members → Do not send mail to this address → Reason → Recently moved/changed from this address? → Old address → Start date → End date → Information source → Comments |
| Required markers | 🟠 DIFF | classic: none · new UI: Country |
| Control types (common fields) | 🟠 DIFF | ZIP: lookup → text, Start date: date → text, Start date: date → text |
| Form tabs | 🟢 MATCH | classic: Address \| Details · new UI: Address \| Details |
| Empty save: flagged fields | 🟢 MATCH | classic: none · new UI: none |
| Empty save: message wording | 🟢 MATCH | classic: "" · new UI: "" |
| Empty save: where validation runs | 🟢 MATCH | classic: server-side — confirmFormSession → HTTP 200 · new UI: server-side — confirmFormSession → HTTP 200 |
| Invalid-value save: flagged fields | 🟠 DIFF | classic: none · new UI: End date |
| Invalid-value save: message wording | ℹ️ INFO | classic: ""99/99" is not a valid value for End date." · new UI: "Error: End date is required. ‖ Error: "99/99" is not a valid value for End date." |
| Invalid-value save: where validation runs | 🟠 DIFF | classic: server-side — confirmFormSession → HTTP 200 · new UI: client-side — no confirmFormSession call issued |
| Open: service calls | 🟢 MATCH | same 2 call type(s): WebShellService:getPageDataListSectionAction, UIModelingService:createDataFormSession |
| Open: repeated calls | ℹ️ INFO | classic repeats: 0 · new UI repeats: 0 · new UI remote-module fetches: 4 |
| Open: getPageDataListSectionAction (a129fe9e…) ids | 🟠 DIFF | contextrecordid: classic=389b82ec-c3e6-47b3-829e-11358a842137 · new UI=970a952b-5838-46ca-a3a6-2385459947df |
| Open: createDataFormSession (c31a23ff…) ids | 🟢 MATCH | dataforminstanceid, contextrecordid identical |
| Delete: service calls | 🟠 DIFF | classic-only: UIModelingService:createDataFormSession, WebShellService:simpleDataListLoad · new-UI-only (extra): — · common: WebShellService:evaluateDataListSectionActions, WebShellService:getPageDataListSectionAction, WebShellService:recordOperationGetPrompt, WebShellService:recordOperationPerform, UIModelingService:closeFormSession, WebShellService:getPage, UIModelingService:createDataListFilterFormSession, WebShellDataListService: |
| Delete: repeated calls | ℹ️ INFO | classic repeats: 1 · new UI repeats: 0 · new UI remote-module fetches: 24 |
| Delete: evaluateDataListSectionActions ids | 🟠 DIFF | contextrecordid: classic=389b82ec-c3e6-47b3-829e-11358a842137 · new UI=970a952b-5838-46ca-a3a6-2385459947df |
| Delete: getPageDataListSectionAction (d2592adf…) ids | 🟠 DIFF | contextrecordid: classic=389b82ec-c3e6-47b3-829e-11358a842137 · new UI=970a952b-5838-46ca-a3a6-2385459947df |
| Delete: recordOperationGetPrompt (0c2d6552…) ids | 🟢 MATCH | recordoperationid identical (recordid is each UI’s own row) |
| Delete: recordOperationPerform (0c2d6552…) ids | 🟢 MATCH | recordoperationid identical (recordid is each UI’s own row) |
| Delete: closeFormSession ids | 🟢 MATCH | no ids identical |
| Delete: closeFormSession ids | 🟢 MATCH | no ids identical |
| Delete: getPage ids | 🟢 MATCH | pageid, contextrecordid identical |
| Delete: createDataListFilterFormSession (5df92861…) ids | 🟢 MATCH | datalistid, contextrecordid identical |
| Delete:  (5df92861…) ids | 🟢 MATCH | pageid, tabid, sectionid, datalistid, pagerecordid identical (recordid is each UI’s own row) |
| Add save: service calls | 🟠 DIFF | classic-only: — · new-UI-only (extra): UIModelingService:closeFormSession · common: UIModelingService:getFieldDataSource, UIModelingService:updateField, UIModelingService:confirmFormSession, WebShellDataListService: |
| Add save: repeated calls | ℹ️ INFO | classic repeats: 7 · new UI repeats: 4 · new UI remote-module fetches: 18 |
| Add save: getFieldDataSource fields | 🟠 DIFF | classic: addresstypecodeid, countryid, infosourcecodeid, stateid · new UI: countryid, stateid |
| Add save: updateField fields | 🟠 DIFF | classic: addressblock, city, postcode, stateid, updatematchinghouseholdaddresses · new UI: addressblock, city, postcode, updatematchinghouseholdaddresses |
| Add save: confirmFormSession ids | 🟢 MATCH | no ids identical |
| Add save:  (5df92861…) ids | 🟢 MATCH | pageid, tabid, sectionid, datalistid, pagerecordid identical (recordid is each UI’s own row) |
| Open: action-metadata response | 🟢 MATCH | identical after normalisation (session ids / timestamps / per-UI row ids ignored) |
| Open: createDataFormSession response | 🟢 MATCH | identical after normalisation (session ids / timestamps / per-UI row ids ignored) |
| Open: createDataFormSession request | ℹ️ INFO | not comparable (classic: ok · new UI: no JSON) |
| Add save: request body | ℹ️ INFO | not comparable (classic: ok · new UI: no JSON) |
| Add save: response body | 🟢 MATCH | identical after normalisation (session ids / timestamps / per-UI row ids ignored) |
| Add: Tab stops | ℹ️ INFO | classic (19): Type → Country → Address → City → State → Omit this address from validation → ZIP → [Validate] → Start date → Recently moved/changed from this address? → Set as primary address → Do not send mail to this address → Copy address to household and members → This address is confidential → Start date → End date → Information source → Comments → [Save] · new UI (20): Type → [Show all search results] → Country → Address → City → State → ZIP → Start date → [Open calendar for Start date] → Set as primary address → This address is confidential → Copy address to household and members → Do not send mail to this address → Recently moved/changed from this address? → Start date → End date → Information source → [Show all search results] → Comments → [Save] |

## [4042041] Action — Add > Email address (deep) — ✅ PASS

- Feature: Update Contact Information — Contact information section actions
- Component ID: `185d31c6-dc72-4a74-bdd4-11f6bbb163fc`
- Classic UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)
- New UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Update contact information" loads for record | ✅ PASS <sub>title="Update contact information - Eric A. Adamson - Blackbaud CRM"</sub> | ✅ PASS <sub>title="Update contact information - Blackbaud CRM"</sub> |
| 2 | Baseline: data rows before lifecycle | ℹ️ INFO <sub>17</sub> | ℹ️ INFO <sub>17</sub> |
| 3 | "Email address" opens "Add an email address" | ✅ PASS <sub>observed "Add an email address"</sub> | ✅ PASS <sub>observed "Add an email address"</sub> |
| 4 | Open: service calls (in order) | ℹ️ INFO <sub>WebShellService:getPageDataListSectionAction(200) → UIModelingService:createDataFormSession(200) → htmlform:constituent/emailaddressaddform.html(200)</sub> | ℹ️ INFO <sub>WebShellService:getPageDataListSectionAction(200) → UIModelingService:createDataFormSession(200) → module:browser_htmlforms_constituent_emailaddressaddform.html(200) → module:browser_htmlforms_constituent_emailaddressaddform.html(200) → module:browser_htmlforms_constituent_emailaddressaddform.html(200) → module:browser_htmlforms_constituent_emailaddressaddform.html(200)</sub> |
| 5 | Open: WebShell section-action call carries actionId=185d31c6… → 200 | ✅ PASS <sub>getPageDataListSectionAction contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 pageRecordId=970a952b-5838-46ca-a3a6-2385459947df sectionId=5f7b65b3… tabId=f6aa1d8e…</sub> | ✅ PASS <sub>getPageDataListSectionAction contextRecordId=970a952b-5838-46ca-a3a6-2385459947df pageRecordId=970a952b-5838-46ca-a3a6-2385459947df sectionId=5f7b65b3… tabId=f6aa1d8e…</sub> |
| 6 | Open: UIModel createDataFormSession carries dataFormInstanceId=adc0ddba… → 200 | ✅ PASS <sub>contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 recordId=—</sub> | ✅ PASS <sub>contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 recordId=—</sub> |
| 7 | Open: record ids — action call vs form session | ✅ PASS <sub>both use contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137</sub> | ℹ️ INFO <sub>action call contextRecordId=970a952b-5838-46ca-a3a6-2385459947df · form session contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 (differs — compare across UIs)</sub> |
| 8 | Open: action-metadata response | ℹ️ INFO <sub>202 bytes</sub> | ℹ️ INFO <sub>202 bytes</sub> |
| 9 | Open: createDataFormSession response | ℹ️ INFO <sub>2903 bytes</sub> | ℹ️ INFO <sub>2903 bytes</sub> |
| 10 | Open: createDataFormSession request | ℹ️ INFO <sub>4 bytes</sub> | ℹ️ INFO <sub>empty body</sub> |
| 11 | Open: no duplicate service calls | ✅ PASS <sub>2 distinct service calls (+1 form HTML/module fetch)</sub> | ✅ PASS <sub>2 distinct service calls (+4 form HTML/module fetches)</sub> |
| 12 | Custom JS in form HTML | ℹ️ INFO <sub>none — constituent/emailaddressaddform.html has no <script> tags</sub> | 🚫 N/A <sub>new UI loads the form as remote module browser_htmlforms_constituent_emailaddressaddform.html — scan applies to classic</sub> |
| 13 | Form fields (ordered) | ℹ️ INFO <sub>Type〔combobox〕 → Email address*〔text〕 → Start date〔date〕 → Set as primary email address〔checkbox〕 → Do not send email to this address〔checkbox〕 → Reason〔combobox〕 → This email is confidential〔checkbox〕 → Copy email address to household and members〔checkbox〕 → Information source〔combobox〕 → Comments〔text〕</sub> | ℹ️ INFO <sub>Type〔combobox〕 → Email address*〔text〕 → Start date〔text〕 → Set as primary email address〔checkbox〕 → This email is confidential〔checkbox〕 → Do not send email to this address〔checkbox〕 → Reason〔combobox〕 → Copy email address to household and members〔checkbox〕 → Information source〔combobox〕 → Comments〔textarea〕</sub> |
| 14 | A11y: every control has an accessible label (screen reader) | ✅ PASS <sub>10 controls labelled</sub> | ✅ PASS <sub>10 controls labelled</sub> |
| 15 | Required markers on: Email address | ✅ PASS <sub>marked required: Email address</sub> | ✅ PASS <sub>marked required: Email address</sub> |
| 16 | A11y: dialog exposes role="dialog" with an accessible name | ⚠️ WARN <sub>role=none aria-modal=none name=no</sub> | ✅ PASS <sub>role=dialog aria-modal=true name=yes</sub> |
| 17 | Empty save: rejected — dialog stays open and an error is shown | ✅ PASS <sub>Required field missing:  Email address</sub> | ✅ PASS <sub>Error: Email address is required.</sub> |
| 18 | Empty save: flags the required field(s) Email address | ✅ PASS <sub>flagged: Email address</sub> | ✅ PASS <sub>flagged: Email address</sub> |
| 19 | Empty save: validation messages | ℹ️ INFO <sub>Required field missing:  Email address</sub> | ℹ️ INFO <sub>Error: Email address is required.</sub> |
| 20 | Empty save: validation round-trip | ℹ️ INFO <sub>server-side — confirmFormSession → HTTP 400</sub> | ℹ️ INFO <sub>client-side — no confirmFormSession call issued</sub> |
| 21 | Empty save: nothing was saved | ✅ PASS <sub>no successful save call</sub> | ✅ PASS <sub>no successful save call</sub> |
| 22 | Invalid-value save: enter Email address="chktest.rotyaw.invalid-no-at-sign" | ✅ PASS | — |
| 23 | Invalid-value save: rejected — dialog stays open and an error is shown | ✅ PASS <sub>Invalid email address: Email address</sub> | ✅ PASS <sub>Error: Email address is required. ‖ Error: Enter an email address with a valid format.</sub> |
| 24 | Invalid-value save: validation messages | ℹ️ INFO <sub>Invalid email address: Email address</sub> | ℹ️ INFO <sub>Error: Email address is required. ‖ Error: Enter an email address with a valid format.</sub> |
| 25 | Invalid-value save: validation round-trip | ℹ️ INFO <sub>server-side — confirmFormSession → HTTP 400</sub> | ℹ️ INFO <sub>client-side — no confirmFormSession call issued</sub> |
| 26 | Invalid-value save: nothing was saved | ✅ PASS <sub>no successful save call</sub> | ✅ PASS <sub>no successful save call</sub> |
| 27 | Add: keyboard focus path | ℹ️ INFO <sub>Type → Email address → Start date → Set as primary email address → Do not send email to this address → This email is confidential → Copy email address to household and members → Information source → Comments → [Save]</sub> | ℹ️ INFO <sub>Type → [Show all search results] → Email address → Start date → [Open calendar for Start date] → Set as primary email address → This email is confidential → Do not send email to this address → Copy email address to household and members → Information source → [Show all search results] → Comments → [Save]</sub> |
| 28 | Add: A11y — form completed and saved using only the keyboard | ✅ PASS <sub>2 field(s) entered by Tab/typing, Save activated with Enter</sub> | ✅ PASS <sub>2 field(s) entered by Tab/typing, Save activated with Enter</sub> |
| 29 | Add: A11y — Tab order follows the visual field order | ✅ PASS <sub>9 controls visited in visual order</sub> | ✅ PASS <sub>9 controls visited in visual order</sub> |
| 30 | Add: Save closes the dialog | ✅ PASS | ✅ PASS |
| 31 | Add save: service calls (in order) | ℹ️ INFO <sub>UIModelingService:getFieldDataSource(200) → UIModelingService:updateField(200) → UIModelingService:updateField(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:confirmFormSession(200) → WebShellDataListService:GET(200)</sub> | ℹ️ INFO <sub>UIModelingService:updateField(200) → UIModelingService:updateField(200) → UIModelingService:confirmFormSession(200) → UIModelingService:closeFormSession(200) → WebShellDataListService:GET(200) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_padlock.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404)</sub> |
| 32 | Add: save POST (confirmFormSession) → 200 | ✅ PASS <sub>formSessionId=f6bfa8a8… request 4 bytes, response 90 bytes</sub> | ✅ PASS <sub>formSessionId=7919f8c6… request 0 bytes, response 90 bytes</sub> |
| 33 | Add save: request body | ℹ️ INFO <sub>null</sub> | ℹ️ INFO <sub>(empty)</sub> |
| 34 | Add save: response body | ℹ️ INFO <sub>{"formUpdateResult":{"modelUpdateResults":[]},"id":"8D2B4571-55DF-4D63-B3CE-78A327C56368"}</sub> | ℹ️ INFO <sub>{"formUpdateResult":{"modelUpdateResults":[]},"id":"20C18CE9-CBC6-4472-9C38-A0F496FA323D"}</sub> |
| 35 | Add: post-save — section data list refreshed | ✅ PASS <sub>WebShellDataListService reload HTTP 200</sub> | ✅ PASS <sub>WebShellDataListService reload HTTP 200</sub> |
| 36 | Add: row with "chktest.rotyaw@example.com" appears; row count = 18 | ✅ PASS <sub>row: "Email chktest.rotyaw@example.com (Current)"</sub> | — |
| 37 | Integrity: data-row count back to baseline (only the test row was created/deleted) | ✅ PASS <sub>17 rows, no run-token rows left</sub> | ✅ PASS <sub>17 rows, no run-token rows left</sub> |
| 38 | No new console errors during the lifecycle | ⚠️ WARN <sub>2 new: Failed to load resource: the server responded with a status of 400 (See fault object for more inform ‖ Failed to load resource: the server responded with a status of 400 (See fault object for more inform</sub> | ✅ PASS <sub>none</sub> |
| 39 | Invalid-value save: enter Email address="chktest.roxvpy.invalid-no-at-sign" | — | ✅ PASS |
| 40 | Add: row with "chktest.roxvpy@example.com" appears; row count = 18 | — | ✅ PASS <sub>row: "Email chktest.roxvpy@example.com (Current)"</sub> |

### Cross-UI comparison — 12 match · 7 differ · 7 info

| Aspect | Result | Detail |
|---|---|---|
| Field count | 🟢 MATCH | classic 10 · new UI 10 |
| Field set | 🟢 MATCH | 10 labels identical |
| Field order (common fields) | 🟠 DIFF | classic: Type → Email address → Start date → Set as primary email address → Do not send email to this address → Reason → This email is confidential → Copy email address to household and members → Information source → Comments · new UI: Type → Email address → Start date → Set as primary email address → This email is confidential → Do not send email to this address → Reason → Copy email address to household and members → Information source → Comments |
| Required markers | 🟢 MATCH | classic: Email address · new UI: Email address |
| Control types (common fields) | 🟠 DIFF | Start date: date → text |
| Empty save: flagged fields | 🟢 MATCH | classic: Email address · new UI: Email address |
| Empty save: message wording | ℹ️ INFO | classic: "Required field missing:  Email address" · new UI: "Error: Email address is required." |
| Empty save: where validation runs | 🟠 DIFF | classic: server-side — confirmFormSession → HTTP 400 · new UI: client-side — no confirmFormSession call issued |
| Invalid-value save: flagged fields | 🟠 DIFF | classic: none · new UI: Email address |
| Invalid-value save: message wording | ℹ️ INFO | classic: "Invalid email address: Email address" · new UI: "Error: Email address is required. ‖ Error: Enter an email address with a valid format." |
| Invalid-value save: where validation runs | 🟠 DIFF | classic: server-side — confirmFormSession → HTTP 400 · new UI: client-side — no confirmFormSession call issued |
| Open: service calls | 🟢 MATCH | same 2 call type(s): WebShellService:getPageDataListSectionAction, UIModelingService:createDataFormSession |
| Open: repeated calls | ℹ️ INFO | classic repeats: 0 · new UI repeats: 0 · new UI remote-module fetches: 4 |
| Open: getPageDataListSectionAction (185d31c6…) ids | 🟠 DIFF | contextrecordid: classic=389b82ec-c3e6-47b3-829e-11358a842137 · new UI=970a952b-5838-46ca-a3a6-2385459947df |
| Open: createDataFormSession (adc0ddba…) ids | 🟢 MATCH | dataforminstanceid, contextrecordid identical |
| Add save: service calls | 🟠 DIFF | classic-only: UIModelingService:getFieldDataSource · new-UI-only (extra): UIModelingService:closeFormSession · common: UIModelingService:updateField, UIModelingService:confirmFormSession, WebShellDataListService: |
| Add save: repeated calls | ℹ️ INFO | classic repeats: 2 · new UI repeats: 1 · new UI remote-module fetches: 18 |
| Add save: updateField fields | 🟢 MATCH | same fields: emailaddress, updatematchinghouseholdemailaddress |
| Add save: confirmFormSession ids | 🟢 MATCH | no ids identical |
| Add save:  (5df92861…) ids | 🟢 MATCH | pageid, tabid, sectionid, datalistid, pagerecordid identical (recordid is each UI’s own row) |
| Open: action-metadata response | 🟢 MATCH | identical after normalisation (session ids / timestamps / per-UI row ids ignored) |
| Open: createDataFormSession response | 🟢 MATCH | identical after normalisation (session ids / timestamps / per-UI row ids ignored) |
| Open: createDataFormSession request | ℹ️ INFO | not comparable (classic: ok · new UI: no JSON) |
| Add save: request body | ℹ️ INFO | not comparable (classic: ok · new UI: no JSON) |
| Add save: response body | 🟢 MATCH | identical after normalisation (session ids / timestamps / per-UI row ids ignored) |
| Add: Tab stops | ℹ️ INFO | classic (10): Type → Email address → Start date → Set as primary email address → Do not send email to this address → This email is confidential → Copy email address to household and members → Information source → Comments → [Save] · new UI (13): Type → [Show all search results] → Email address → Start date → [Open calendar for Start date] → Set as primary email address → This email is confidential → Do not send email to this address → Copy email address to household and members → Information source → [Show all search results] → Comments → [Save] |

## [4042042] Action — Add > Phone number (deep) — ✅ PASS

- Feature: Update Contact Information — Contact information section actions
- Component ID: `90577373-504a-4af3-87b0-f2959d436dfb`
- Classic UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)
- New UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Update contact information" loads for record | ✅ PASS <sub>title="Update contact information - Eric A. Adamson - Blackbaud CRM"</sub> | ✅ PASS <sub>title="Update contact information - Blackbaud CRM"</sub> |
| 2 | Baseline: data rows before lifecycle | ℹ️ INFO <sub>17</sub> | ℹ️ INFO <sub>17</sub> |
| 3 | "Phone number" opens "Add a phone number" | ✅ PASS <sub>observed "Add a phone number"</sub> | ✅ PASS <sub>observed "Add a phone number"</sub> |
| 4 | Open: service calls (in order) | ℹ️ INFO <sub>WebShellService:getPageDataListSectionAction(200) → UIModelingService:createDataFormSession(200) → htmlform:constituent/phoneaddform.html(200)</sub> | ℹ️ INFO <sub>WebShellService:getPageDataListSectionAction(200) → UIModelingService:createDataFormSession(200) → module:browser_htmlforms_constituent_phoneaddform.html(200) → module:browser_htmlforms_constituent_phoneaddform.html(200) → module:browser_htmlforms_constituent_phoneaddform.html(200) → module:browser_htmlforms_constituent_phoneaddform.html(200)</sub> |
| 5 | Open: WebShell section-action call carries actionId=90577373… → 200 | ✅ PASS <sub>getPageDataListSectionAction contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 pageRecordId=970a952b-5838-46ca-a3a6-2385459947df sectionId=5f7b65b3… tabId=f6aa1d8e…</sub> | ✅ PASS <sub>getPageDataListSectionAction contextRecordId=970a952b-5838-46ca-a3a6-2385459947df pageRecordId=970a952b-5838-46ca-a3a6-2385459947df sectionId=5f7b65b3… tabId=f6aa1d8e…</sub> |
| 6 | Open: UIModel createDataFormSession carries dataFormInstanceId=61e266b8… → 200 | ✅ PASS <sub>contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 recordId=—</sub> | ✅ PASS <sub>contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 recordId=—</sub> |
| 7 | Open: record ids — action call vs form session | ✅ PASS <sub>both use contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137</sub> | ℹ️ INFO <sub>action call contextRecordId=970a952b-5838-46ca-a3a6-2385459947df · form session contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 (differs — compare across UIs)</sub> |
| 8 | Open: action-metadata response | ℹ️ INFO <sub>201 bytes</sub> | ℹ️ INFO <sub>201 bytes</sub> |
| 9 | Open: createDataFormSession response | ℹ️ INFO <sub>5610 bytes</sub> | ℹ️ INFO <sub>5610 bytes</sub> |
| 10 | Open: createDataFormSession request | ℹ️ INFO <sub>4 bytes</sub> | ℹ️ INFO <sub>empty body</sub> |
| 11 | Open: no duplicate service calls | ✅ PASS <sub>2 distinct service calls (+1 form HTML/module fetch)</sub> | ✅ PASS <sub>2 distinct service calls (+4 form HTML/module fetches)</sub> |
| 12 | Custom JS in form HTML | ℹ️ INFO <sub>none — constituent/phoneaddform.html has no <script> tags</sub> | 🚫 N/A <sub>new UI loads the form as remote module browser_htmlforms_constituent_phoneaddform.html — scan applies to classic</sub> |
| 13 | Form fields (ordered) | ℹ️ INFO <sub>Type〔combobox〕 → Number*〔text〕 → Country〔combobox〕 → hh:mm AM〔text〕 → hh:mm AM〔text〕 → Start date〔date〕 → Set as primary phone number〔checkbox〕 → Do not call this phone number〔checkbox〕 → Reason〔combobox〕 → Do not text message this phone number〔checkbox〕 → Copy phone number to household and members〔checkbox〕 → This phone number is confidential〔checkbox〕 → Start date〔text〕 → End date〔text〕 → Information source〔combobox〕 → Comments〔text〕</sub> | ℹ️ INFO <sub>Type〔combobox〕 → Number*〔text〕 → Country〔combobox〕 → Call after〔text〕 → Call before〔text〕 → Start date〔text〕 → Set as primary phone number〔checkbox〕 → This phone number is confidential〔checkbox〕 → Do not text message this phone number〔checkbox〕 → Do not call this phone number〔checkbox〕 → Reason〔combobox〕 → Copy phone number to household and members〔checkbox〕 → Start date〔text〕 → End date〔text〕 → Information source〔combobox〕 → Comments〔textarea〕</sub> |
| 14 | A11y: every control has an accessible label (screen reader) | ⚠️ WARN <sub>2 labelled only via placeholder: "hh:mm AM"〔text〕, "hh:mm AM"〔text〕</sub> | ✅ PASS <sub>16 controls labelled</sub> |
| 15 | Required markers on: Number | ✅ PASS <sub>marked required: Number</sub> | ✅ PASS <sub>marked required: Number</sub> |
| 16 | A11y: dialog exposes role="dialog" with an accessible name | ⚠️ WARN <sub>role=none aria-modal=none name=no</sub> | ✅ PASS <sub>role=dialog aria-modal=true name=yes</sub> |
| 17 | Empty save: rejected — dialog stays open and an error is shown | ✅ PASS <sub>Required field missing:  Number</sub> | ✅ PASS <sub>Error: Number is required.</sub> |
| 18 | Empty save: flags the required field(s) Number | ✅ PASS <sub>flagged: Number</sub> | ✅ PASS <sub>flagged: Number</sub> |
| 19 | Empty save: validation messages | ℹ️ INFO <sub>Required field missing:  Number</sub> | ℹ️ INFO <sub>Error: Number is required.</sub> |
| 20 | Empty save: validation round-trip | ℹ️ INFO <sub>server-side — confirmFormSession → HTTP 400</sub> | ℹ️ INFO <sub>client-side — no confirmFormSession call issued</sub> |
| 21 | Empty save: nothing was saved | ✅ PASS <sub>no successful save call</sub> | ✅ PASS <sub>no successful save call</sub> |
| 22 | Invalid-value save: enter Start date="99/99/9999" | ✅ PASS | ✅ PASS |
| 23 | Invalid-value save: rejected — dialog stays open and an error is shown | ✅ PASS <sub>Required field missing:  Number</sub> | ✅ PASS <sub>Error: Number is required. ‖ Error: Select or enter a valid date. ‖ Error: "99/99/9999" is not a valid value for Start date.</sub> |
| 24 | Invalid-value save: validation messages | ℹ️ INFO <sub>Required field missing:  Number</sub> | ℹ️ INFO <sub>Error: Number is required. ‖ Error: Select or enter a valid date. ‖ Error: "99/99/9999" is not a valid value for Start date.</sub> |
| 25 | Invalid-value save: validation round-trip | ℹ️ INFO <sub>server-side — confirmFormSession → HTTP 400</sub> | ℹ️ INFO <sub>client-side — no confirmFormSession call issued</sub> |
| 26 | Invalid-value save: nothing was saved | ✅ PASS <sub>no successful save call</sub> | ✅ PASS <sub>no successful save call</sub> |
| 27 | Add: keyboard focus path | ℹ️ INFO <sub>Type → Number → Country → (unlabelled text) → (unlabelled text) → Start date → Set as primary phone number → Do not call this phone number → Do not text message this phone number → Copy phone number to household and members → This phone number is confidential → Start date → End date → Information source → Comments → [Save]</sub> | ℹ️ INFO <sub>Type → [Show all search results] → Number → Country → Call after → [Open time picker for Call after] → Call before → [Open time picker for Call before] → Start date → [Open calendar for Start date] → Set as primary phone number → This phone number is confidential → Do not text message this phone number → Do not call this phone number → Copy phone number to household and members → Start date → End date → Information source → [Show all search results] → Comments → [Save]</sub> |
| 28 | Add: A11y — form completed and saved using only the keyboard | ✅ PASS <sub>2 field(s) entered by Tab/typing, Save activated with Enter</sub> | ✅ PASS <sub>2 field(s) entered by Tab/typing, Save activated with Enter</sub> |
| 29 | Add: A11y — Tab order follows the visual field order | ✅ PASS <sub>12 controls visited in visual order</sub> | ✅ PASS <sub>14 controls visited in visual order</sub> |
| 30 | Add: Save closes the dialog | ✅ PASS | ✅ PASS |
| 31 | Add save: service calls (in order) | ℹ️ INFO <sub>UIModelingService:getFieldDataSource(200) → UIModelingService:updateField(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:updateField(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:confirmFormSession(200) → WebShellDataListService:GET(200)</sub> | ℹ️ INFO <sub>UIModelingService:updateField(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:updateField(200) → UIModelingService:updateField(200) → UIModelingService:updateField(200) → UIModelingService:confirmFormSession(200) → UIModelingService:closeFormSession(200) → WebShellDataListService:GET(200) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_padlock.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404)</sub> |
| 32 | Add: save POST (confirmFormSession) → 200 | ✅ PASS <sub>formSessionId=69404ce1… request 4 bytes, response 90 bytes</sub> | ✅ PASS <sub>formSessionId=0d935001… request 0 bytes, response 90 bytes</sub> |
| 33 | Add save: request body | ℹ️ INFO <sub>null</sub> | ℹ️ INFO <sub>(empty)</sub> |
| 34 | Add save: response body | ℹ️ INFO <sub>{"formUpdateResult":{"modelUpdateResults":[]},"id":"6E5986BC-BA5B-4B8D-AE74-7054366EB53C"}</sub> | ℹ️ INFO <sub>{"formUpdateResult":{"modelUpdateResults":[]},"id":"D9FDC3C8-C300-4981-8C46-CD7B6C0EF73A"}</sub> |
| 35 | Add: post-save — section data list refreshed | ✅ PASS <sub>WebShellDataListService reload HTTP 200</sub> | ✅ PASS <sub>WebShellDataListService reload HTTP 200</sub> |
| 36 | Add: row with "8435592872" appears; row count = 18 | ✅ PASS <sub>row: "Phone number +1 (843) 559-2872 (Current)"</sub> | — |
| 37 | Integrity: data-row count back to baseline (only the test row was created/deleted) | ✅ PASS <sub>17 rows, no run-token rows left</sub> | ✅ PASS <sub>17 rows, no run-token rows left</sub> |
| 38 | No new console errors during the lifecycle | ⚠️ WARN <sub>3 new: Failed to load resource: the server responded with a status of 400 (See fault object for more inform ‖ Failed to load resource: the server responded with a status of 400 (See fault object for more inform ‖ Failed to load resource: the server responded with a status of 400 (See fault object for more inform</sub> | ⚠️ WARN <sub>1 new: Failed to load resource: the server responded with a status of 400 ()</sub> |
| 39 | Add: row with "8435776150" appears; row count = 18 | — | ✅ PASS <sub>row: "Phone number +1 (843) 577-6150 (Current)"</sub> |

### Cross-UI comparison — 10 match · 10 differ · 7 info

| Aspect | Result | Detail |
|---|---|---|
| Field count | 🟢 MATCH | classic 16 · new UI 16 |
| Field set | 🟠 DIFF | classic-only: hh:mm AM, hh:mm AM · new-UI-only: Call after, Call before |
| Field order (common fields) | 🟠 DIFF | classic: Type → Number → Country → Start date → Set as primary phone number → Do not call this phone number → Reason → Do not text message this phone number → Copy phone number to household and members → This phone number is confidential → Start date → End date → Information source → Comments · new UI: Type → Number → Country → Start date → Set as primary phone number → This phone number is confidential → Do not text message this phone number → Do not call this phone number → Reason → Copy phone number to household and members → Start date → End date → Information source → Comments |
| Required markers | 🟢 MATCH | classic: Number · new UI: Number |
| Control types (common fields) | 🟠 DIFF | Start date: date → text, Start date: date → text |
| Empty save: flagged fields | 🟢 MATCH | classic: Number · new UI: Number |
| Empty save: message wording | ℹ️ INFO | classic: "Required field missing:  Number" · new UI: "Error: Number is required." |
| Empty save: where validation runs | 🟠 DIFF | classic: server-side — confirmFormSession → HTTP 400 · new UI: client-side — no confirmFormSession call issued |
| Invalid-value save: flagged fields | 🟠 DIFF | classic: Number · new UI: Number, Start date |
| Invalid-value save: message wording | ℹ️ INFO | classic: "Required field missing:  Number" · new UI: "Error: Number is required. ‖ Error: Select or enter a valid date. ‖ Error: "99/99/9999" is not a valid value for Start date." |
| Invalid-value save: where validation runs | 🟠 DIFF | classic: server-side — confirmFormSession → HTTP 400 · new UI: client-side — no confirmFormSession call issued |
| Open: service calls | 🟢 MATCH | same 2 call type(s): WebShellService:getPageDataListSectionAction, UIModelingService:createDataFormSession |
| Open: repeated calls | ℹ️ INFO | classic repeats: 0 · new UI repeats: 0 · new UI remote-module fetches: 4 |
| Open: getPageDataListSectionAction (90577373…) ids | 🟠 DIFF | contextrecordid: classic=389b82ec-c3e6-47b3-829e-11358a842137 · new UI=970a952b-5838-46ca-a3a6-2385459947df |
| Open: createDataFormSession (61e266b8…) ids | 🟢 MATCH | dataforminstanceid, contextrecordid identical |
| Add save: service calls | 🟠 DIFF | classic-only: — · new-UI-only (extra): UIModelingService:closeFormSession · common: UIModelingService:getFieldDataSource, UIModelingService:updateField, UIModelingService:confirmFormSession, WebShellDataListService: |
| Add save: repeated calls | ℹ️ INFO | classic repeats: 3 · new UI repeats: 3 · new UI remote-module fetches: 18 |
| Add save: getFieldDataSource fields | 🟠 DIFF | classic: countryid, infosourcecodeid, phonetypecodeid · new UI: countryid |
| Add save: updateField fields | 🟠 DIFF | classic: number, updatematchinghouseholdphone · new UI: endtime, number, starttime, updatematchinghouseholdphone |
| Add save: confirmFormSession ids | 🟢 MATCH | no ids identical |
| Add save:  (5df92861…) ids | 🟢 MATCH | pageid, tabid, sectionid, datalistid, pagerecordid identical (recordid is each UI’s own row) |
| Open: action-metadata response | 🟢 MATCH | identical after normalisation (session ids / timestamps / per-UI row ids ignored) |
| Open: createDataFormSession response | 🟢 MATCH | identical after normalisation (session ids / timestamps / per-UI row ids ignored) |
| Open: createDataFormSession request | ℹ️ INFO | not comparable (classic: ok · new UI: no JSON) |
| Add save: request body | ℹ️ INFO | not comparable (classic: ok · new UI: no JSON) |
| Add save: response body | 🟢 MATCH | identical after normalisation (session ids / timestamps / per-UI row ids ignored) |
| Add: Tab stops | ℹ️ INFO | classic (16): Type → Number → Country → (unlabelled text) → (unlabelled text) → Start date → Set as primary phone number → Do not call this phone number → Do not text message this phone number → Copy phone number to household and members → This phone number is confidential → Start date → End date → Information source → Comments → [Save] · new UI (21): Type → [Show all search results] → Number → Country → Call after → [Open time picker for Call after] → Call before → [Open time picker for Call before] → Start date → [Open calendar for Start date] → Set as primary phone number → This phone number is confidential → Do not text message this phone number → Do not call this phone number → Copy phone number to household and members → Start date → End date → Information source → [Show all search results] → Comments → [Save] |

## [4042043] Action — Edit address (deep) — ✅ PASS

- Feature: Update Contact Information — Contact information section actions
- Component ID: `c2168297-1de2-4845-ac23-f42ee218a866`
- Condition: =Fields!CONTACTTYPECODE = 0 (Address rows only)
- Classic UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)
- New UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Open: service calls (in order) | ℹ️ INFO <sub>htmlform:address/addressviewform2.html(200) → WebShellService:getPageDataListSectionAction(200) → UIModelingService:createDataFormSession(200) → htmlform:address/addresseditform4.html(200)</sub> | ℹ️ INFO <sub>module:browser_htmlforms_constituent_addressdeleteaction.js(200) → WebShellService:getPageDataListSectionAction(200) → UIModelingService:createDataFormSession(200) → module:browser_htmlforms_address_addresseditform4.html(200) → module:browser_htmlforms_address_addresseditform4.html(200) → module:browser_htmlforms_address_addresseditform4.html(200) → module:browser_htmlforms_address_addresseditform4.html(200)</sub> |
| 2 | Open: WebShell section-action call carries actionId=c2168297… → 200 | ✅ PASS <sub>getPageDataListSectionAction contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 pageRecordId=970a952b-5838-46ca-a3a6-2385459947df sectionId=5f7b65b3… tabId=f6aa1d8e…</sub> | ✅ PASS <sub>getPageDataListSectionAction contextRecordId=970a952b-5838-46ca-a3a6-2385459947df pageRecordId=970a952b-5838-46ca-a3a6-2385459947df sectionId=5f7b65b3… tabId=f6aa1d8e…</sub> |
| 3 | Open: UIModel createDataFormSession carries dataFormInstanceId=9bef22ab… → 200 | ✅ PASS <sub>contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 recordId=f457733a-e516-48fd-95de-f5f2a511f39e</sub> | ✅ PASS <sub>contextRecordId=970a952b-5838-46ca-a3a6-2385459947df recordId=8ee5be9b-8199-4560-a0e8-ec8771c2bdd7</sub> |
| 4 | Open: record ids — action call vs form session | ✅ PASS <sub>both use contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137</sub> | ✅ PASS <sub>both use contextRecordId=970a952b-5838-46ca-a3a6-2385459947df</sub> |
| 5 | Open: action-metadata response | ℹ️ INFO <sub>244 bytes</sub> | ℹ️ INFO <sub>244 bytes</sub> |
| 6 | Open: createDataFormSession response | ℹ️ INFO <sub>9477 bytes</sub> | ℹ️ INFO <sub>9477 bytes</sub> |
| 7 | Open: createDataFormSession request | ℹ️ INFO <sub>4 bytes</sub> | ℹ️ INFO <sub>empty body</sub> |
| 8 | Open: no duplicate service calls | ✅ PASS <sub>2 distinct service calls (+2 form HTML/module fetches)</sub> | ✅ PASS <sub>2 distinct service calls (+5 form HTML/module fetches)</sub> |
| 9 | Row actions on the created "Address" row include "Edit"; it opens "Edit address" | ✅ PASS <sub>observed "Edit address"</sub> | ✅ PASS <sub>observed "Edit address"</sub> |
| 10 | Custom JS in form HTML | ℹ️ INFO <sub>none — address/addresseditform4.html has no <script> tags</sub> | 🚫 N/A <sub>new UI loads the form as remote module browser_htmlforms_address_addressaddform2.html, browser_htmlforms_constituent_addressdeleteaction.js, browser_htmlforms_address_addresseditform4.html — scan applies to classic</sub> |
| 11 | Form fields (ordered) | ℹ️ INFO <sub>Type〔combobox〕 → Country〔combobox〕 → Address〔textarea〕 → City〔text〕 → State〔combobox〕 → Omit this address from validation〔checkbox〕 → ZIP〔lookup〕 → Start date〔date〕 → End date〔date〕 → Set as primary address〔checkbox〕 → Do not send mail to this address〔checkbox〕 → Reason〔combobox〕 → This address is confidential〔checkbox〕 → Start date〔text〕 → End date〔text〕 → Information source〔combobox〕 → Comments〔text〕</sub> | ℹ️ INFO <sub>Type〔combobox〕 → Country*〔combobox〕 → Address〔textarea〕 → City〔text〕 → State〔combobox〕 → ZIP〔text〕 → Start date〔text〕 → End date〔text〕 → Set as primary address〔checkbox〕 → This address is confidential〔checkbox〕 → Do not send mail to this address〔checkbox〕 → Reason〔combobox〕 → Start date〔text〕 → End date〔text〕 → Information source〔combobox〕 → Comments〔textarea〕</sub> |
| 12 | Form tabs | ℹ️ INFO <sub>Address \| Details</sub> | ℹ️ INFO <sub>Address \| Details</sub> |
| 13 | A11y: every control has an accessible label (screen reader) | ✅ PASS <sub>17 controls labelled</sub> | ✅ PASS <sub>16 controls labelled</sub> |
| 14 | A11y: dialog exposes role="dialog" with an accessible name | ⚠️ WARN <sub>role=none aria-modal=none name=no</sub> | ✅ PASS <sub>role=dialog aria-modal=true name=yes</sub> |
| 15 | Edit form is pre-filled with the values saved by Add (round-trip) | ✅ PASS <sub>Address="CHKTEST rotyaw 100 Test St", City="Charleston", ZIP="29401"</sub> | ✅ PASS <sub>Address="CHKTEST roxvpy 100 Test St", City="Charleston", ZIP="29401"</sub> |
| 16 | Edit: keyboard focus path | ℹ️ INFO <sub>Address → City → State → Omit this address from validation → ZIP → [Validate] → Start date → End date → Set as primary address → Do not send mail to this address → This address is confidential → Start date → End date → Information source → Comments → [Save]</sub> | ℹ️ INFO <sub>Type → [Show all search results] → Country → Address → City → State → ZIP → Start date → [Open calendar for Start date] → End date → [Open calendar for End date] → Set as primary address → This address is confidential → Do not send mail to this address → Start date → End date → Information source → [Show all search results] → Comments → [Save]</sub> |
| 17 | Edit: A11y — form completed and saved using only the keyboard | ✅ PASS <sub>1 field(s) entered by Tab/typing, Save activated with Enter</sub> | ✅ PASS <sub>1 field(s) entered by Tab/typing, Save activated with Enter</sub> |
| 18 | Edit: A11y — Tab order follows the visual field order | ✅ PASS <sub>12 controls visited in visual order</sub> | ✅ PASS <sub>13 controls visited in visual order</sub> |
| 19 | Edit: Save closes the dialog | ✅ PASS | ✅ PASS |
| 20 | Edit save: service calls (in order) | ℹ️ INFO <sub>UIModelingService:updateField(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:updateField(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:confirmFormSession(200) → WebShellDataListService:GET(200) → UIModelingService:closeFormSession(200)</sub> | ℹ️ INFO <sub>UIModelingService:getFieldDataSource(200) → UIModelingService:updateField(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:confirmFormSession(200) → UIModelingService:closeFormSession(200) → WebShellDataListService:GET(200) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_padlock.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404)</sub> |
| 21 | Edit: save POST (confirmFormSession) → 200 | ✅ PASS <sub>formSessionId=a6ed4ba2… request 4 bytes, response 90 bytes</sub> | ✅ PASS <sub>formSessionId=e3716a33… request 0 bytes, response 90 bytes</sub> |
| 22 | Edit save: request body | ℹ️ INFO <sub>null</sub> | ℹ️ INFO <sub>(empty)</sub> |
| 23 | Edit save: response body | ℹ️ INFO <sub>{"formUpdateResult":{"modelUpdateResults":[]},"id":"f457733a-e516-48fd-95de-f5f2a511f39e"}</sub> | ℹ️ INFO <sub>{"formUpdateResult":{"modelUpdateResults":[]},"id":"8ee5be9b-8199-4560-a0e8-ec8771c2bdd7"}</sub> |
| 24 | Edit: post-save — section data list refreshed | ✅ PASS <sub>WebShellDataListService reload HTTP 200</sub> | ✅ PASS <sub>WebShellDataListService reload HTTP 200</sub> |
| 25 | Edit: row with "CHKTEST rotyaw 200 Edited Ave" appears; row count = 18 | ✅ PASS <sub>row: "Address CHKTEST rotyaw 200 Edited Ave Charleston, 29401 (Current)"</sub> | — |
| 26 | Edit: row with "CHKTEST roxvpy 200 Edited Ave" appears; row count = 18 | — | ✅ PASS <sub>row: "Address CHKTEST roxvpy 200 Edited Ave Charleston, 29401 (Current)"</sub> |

### Cross-UI comparison — 8 match · 10 differ · 5 info

| Aspect | Result | Detail |
|---|---|---|
| Field count | 🟠 DIFF | classic 17 · new UI 16 |
| Field set | 🟠 DIFF | classic-only: Omit this address from validation · new-UI-only: — |
| Field order (common fields) | 🟠 DIFF | classic: Type → Country → Address → City → State → ZIP → Start date → End date → Set as primary address → Do not send mail to this address → Reason → This address is confidential → Start date → End date → Information source → Comments · new UI: Type → Country → Address → City → State → ZIP → Start date → End date → Set as primary address → This address is confidential → Do not send mail to this address → Reason → Start date → End date → Information source → Comments |
| Required markers | 🟠 DIFF | classic: none · new UI: Country |
| Control types (common fields) | 🟠 DIFF | ZIP: lookup → text, Start date: date → text, End date: date → text, Start date: date → text, End date: date → text |
| Form tabs | 🟢 MATCH | classic: Address \| Details · new UI: Address \| Details |
| Open: service calls | 🟢 MATCH | same 2 call type(s): WebShellService:getPageDataListSectionAction, UIModelingService:createDataFormSession |
| Open: repeated calls | ℹ️ INFO | classic repeats: 0 · new UI repeats: 0 · new UI remote-module fetches: 5 |
| Open: getPageDataListSectionAction (c2168297…) ids | 🟠 DIFF | contextrecordid: classic=389b82ec-c3e6-47b3-829e-11358a842137 · new UI=970a952b-5838-46ca-a3a6-2385459947df |
| Open: createDataFormSession (9bef22ab…) ids | 🟠 DIFF | contextrecordid: classic=389b82ec-c3e6-47b3-829e-11358a842137 · new UI=970a952b-5838-46ca-a3a6-2385459947df |
| Edit save: service calls | 🟢 MATCH | same 5 call type(s): UIModelingService:updateField, UIModelingService:getFieldDataSource, UIModelingService:confirmFormSession, WebShellDataListService:, UIModelingService:closeFormSession |
| Edit save: repeated calls | ℹ️ INFO | classic repeats: 2 · new UI repeats: 1 · new UI remote-module fetches: 18 |
| Edit save: updateField fields | 🟠 DIFF | classic: addressblock, stateid · new UI: addressblock |
| Edit save: getFieldDataSource fields | 🟠 DIFF | classic: infosourcecodeid, stateid · new UI: countryid, stateid |
| Edit save: confirmFormSession ids | 🟢 MATCH | no ids identical |
| Edit save:  (5df92861…) ids | 🟢 MATCH | pageid, tabid, sectionid, datalistid, pagerecordid identical (recordid is each UI’s own row) |
| Edit save: closeFormSession ids | 🟢 MATCH | no ids identical |
| Open: action-metadata response | 🟠 DIFF | 1 differing path(s): contextRecordId [389b82ec-c3e6-47b3-829e-11358a842137 → 970a952b-5838-46ca-a3a6-2385459947df] |
| Open: createDataFormSession response | 🟢 MATCH | identical after normalisation (session ids / timestamps / per-UI row ids ignored) |
| Open: createDataFormSession request | ℹ️ INFO | not comparable (classic: ok · new UI: no JSON) |
| Edit save: request body | ℹ️ INFO | not comparable (classic: ok · new UI: no JSON) |
| Edit save: response body | 🟢 MATCH | identical after normalisation (session ids / timestamps / per-UI row ids ignored) |
| Edit: Tab stops | ℹ️ INFO | classic (16): Address → City → State → Omit this address from validation → ZIP → [Validate] → Start date → End date → Set as primary address → Do not send mail to this address → This address is confidential → Start date → End date → Information source → Comments → [Save] · new UI (20): Type → [Show all search results] → Country → Address → City → State → ZIP → Start date → [Open calendar for Start date] → End date → [Open calendar for End date] → Set as primary address → This address is confidential → Do not send mail to this address → Start date → End date → Information source → [Show all search results] → Comments → [Save] |

## [4042044] Action — Edit email address (deep) — ✅ PASS

- Feature: Update Contact Information — Contact information section actions
- Component ID: `3f762089-b139-4630-8469-8c3c7eddd5af`
- Condition: =Fields!CONTACTTYPECODE = 1 (Email rows only)
- Classic UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)
- New UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Open: service calls (in order) | ℹ️ INFO <sub>htmlform:constituent/addressdeleteaction.js(200) → htmlform:constituent/emailaddressviewform.html(200) → htmlform:address/contacts_16.png(200) → WebShellService:getPageDataListSectionAction(200) → UIModelingService:createDataFormSession(200) → htmlform:constituent/emailaddresseditform2.html(200)</sub> | ℹ️ INFO <sub>module:browser_htmlforms_constituent_addressdeleteaction.js(200) → WebShellService:getPageDataListSectionAction(200) → UIModelingService:createDataFormSession(200) → module:browser_htmlforms_constituent_emailaddresseditform2.html(200) → module:browser_htmlforms_constituent_emailaddresseditform2.html(200) → module:browser_htmlforms_constituent_emailaddresseditform2.html(200) → module:browser_htmlforms_constituent_emailaddresseditform2.html(200)</sub> |
| 2 | Open: WebShell section-action call carries actionId=3f762089… → 200 | ✅ PASS <sub>getPageDataListSectionAction contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 pageRecordId=970a952b-5838-46ca-a3a6-2385459947df sectionId=5f7b65b3… tabId=f6aa1d8e…</sub> | ✅ PASS <sub>getPageDataListSectionAction contextRecordId=970a952b-5838-46ca-a3a6-2385459947df pageRecordId=970a952b-5838-46ca-a3a6-2385459947df sectionId=5f7b65b3… tabId=f6aa1d8e…</sub> |
| 3 | Open: UIModel createDataFormSession carries dataFormInstanceId=14c40226… → 200 | ✅ PASS <sub>contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 recordId=8d2b4571-55df-4d63-b3ce-78a327c56368</sub> | ✅ PASS <sub>contextRecordId=970a952b-5838-46ca-a3a6-2385459947df recordId=20c18ce9-cbc6-4472-9c38-a0f496fa323d</sub> |
| 4 | Open: record ids — action call vs form session | ✅ PASS <sub>both use contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137</sub> | ✅ PASS <sub>both use contextRecordId=970a952b-5838-46ca-a3a6-2385459947df</sub> |
| 5 | Open: action-metadata response | ℹ️ INFO <sub>249 bytes</sub> | ℹ️ INFO <sub>249 bytes</sub> |
| 6 | Open: createDataFormSession response | ℹ️ INFO <sub>3723 bytes</sub> | ℹ️ INFO <sub>3723 bytes</sub> |
| 7 | Open: createDataFormSession request | ℹ️ INFO <sub>4 bytes</sub> | ℹ️ INFO <sub>empty body</sub> |
| 8 | Open: no duplicate service calls | ✅ PASS <sub>2 distinct service calls (+4 form HTML/module fetches)</sub> | ✅ PASS <sub>2 distinct service calls (+5 form HTML/module fetches)</sub> |
| 9 | Row actions on the created "Email" row include "Edit"; it opens "Edit email address" | ✅ PASS <sub>observed "Edit email address"</sub> | ✅ PASS <sub>observed "Edit email address"</sub> |
| 10 | Custom JS in form HTML | ℹ️ INFO <sub>none — constituent/emailaddresseditform2.html has no <script> tags</sub> | 🚫 N/A <sub>new UI loads the form as remote module browser_htmlforms_constituent_emailaddressaddform.html, browser_htmlforms_constituent_addressdeleteaction.js, browser_htmlforms_constituent_emailaddresseditform2.html — scan applies to classic</sub> |
| 11 | Form fields (ordered) | ℹ️ INFO <sub>Type〔combobox〕 → Email address〔text〕 → Start date〔date〕 → End date〔date〕 → Set as primary email address〔checkbox〕 → Do not send email to this address〔checkbox〕 → Reason〔combobox〕 → This email is confidential〔checkbox〕 → Information source〔combobox〕 → Comments〔text〕</sub> | ℹ️ INFO <sub>Type〔combobox〕 → Email address*〔text〕 → Start date〔text〕 → End date〔text〕 → Set as primary email address〔checkbox〕 → This email is confidential〔checkbox〕 → Do not send email to this address〔checkbox〕 → Reason〔combobox〕 → Information source〔combobox〕 → Comments〔textarea〕</sub> |
| 12 | A11y: every control has an accessible label (screen reader) | ✅ PASS <sub>10 controls labelled</sub> | ✅ PASS <sub>10 controls labelled</sub> |
| 13 | A11y: dialog exposes role="dialog" with an accessible name | ⚠️ WARN <sub>role=none aria-modal=none name=no</sub> | ✅ PASS <sub>role=dialog aria-modal=true name=yes</sub> |
| 14 | Edit form is pre-filled with the values saved by Add (round-trip) | ✅ PASS <sub>Email address="chktest.rotyaw@example.com"</sub> | ✅ PASS <sub>Email address="chktest.roxvpy@example.com"</sub> |
| 15 | Edit: keyboard focus path | ℹ️ INFO <sub>Email address → Start date → End date → Set as primary email address → Do not send email to this address → This email is confidential → Information source → Comments → [Save]</sub> | ℹ️ INFO <sub>Type → [Show all search results] → Email address → Start date → [Open calendar for Start date] → End date → [Open calendar for End date] → Set as primary email address → This email is confidential → Do not send email to this address → Information source → [Show all search results] → Comments → [Save]</sub> |
| 16 | Edit: A11y — form completed and saved using only the keyboard | ✅ PASS <sub>1 field(s) entered by Tab/typing, Save activated with Enter</sub> | ✅ PASS <sub>1 field(s) entered by Tab/typing, Save activated with Enter</sub> |
| 17 | Edit: A11y — Tab order follows the visual field order | ✅ PASS <sub>8 controls visited in visual order</sub> | ✅ PASS <sub>9 controls visited in visual order</sub> |
| 18 | Edit: Save closes the dialog | ✅ PASS | ✅ PASS |
| 19 | Edit save: service calls (in order) | ℹ️ INFO <sub>UIModelingService:updateField(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:confirmFormSession(200) → WebShellDataListService:GET(200) → UIModelingService:closeFormSession(200)</sub> | ℹ️ INFO <sub>UIModelingService:updateField(200) → UIModelingService:confirmFormSession(200) → UIModelingService:closeFormSession(200) → WebShellDataListService:GET(200) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_padlock.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404)</sub> |
| 20 | Edit: save POST (confirmFormSession) → 200 | ✅ PASS <sub>formSessionId=dbc1f35d… request 4 bytes, response 90 bytes</sub> | ✅ PASS <sub>formSessionId=22a27219… request 0 bytes, response 90 bytes</sub> |
| 21 | Edit save: request body | ℹ️ INFO <sub>null</sub> | ℹ️ INFO <sub>(empty)</sub> |
| 22 | Edit save: response body | ℹ️ INFO <sub>{"formUpdateResult":{"modelUpdateResults":[]},"id":"8d2b4571-55df-4d63-b3ce-78a327c56368"}</sub> | ℹ️ INFO <sub>{"formUpdateResult":{"modelUpdateResults":[]},"id":"20c18ce9-cbc6-4472-9c38-a0f496fa323d"}</sub> |
| 23 | Edit: post-save — section data list refreshed | ✅ PASS <sub>WebShellDataListService reload HTTP 200</sub> | ✅ PASS <sub>WebShellDataListService reload HTTP 200</sub> |
| 24 | Edit: row with "chktest.rotyaw.edited@example.com" appears; row count = 18 | ✅ PASS <sub>row: "Email chktest.rotyaw.edited@example.com (Current)"</sub> | — |
| 25 | Edit: row with "chktest.roxvpy.edited@example.com" appears; row count = 18 | — | ✅ PASS <sub>row: "Email chktest.roxvpy.edited@example.com (Current)"</sub> |

### Cross-UI comparison — 9 match · 7 differ · 5 info

| Aspect | Result | Detail |
|---|---|---|
| Field count | 🟢 MATCH | classic 10 · new UI 10 |
| Field set | 🟢 MATCH | 10 labels identical |
| Field order (common fields) | 🟠 DIFF | classic: Type → Email address → Start date → End date → Set as primary email address → Do not send email to this address → Reason → This email is confidential → Information source → Comments · new UI: Type → Email address → Start date → End date → Set as primary email address → This email is confidential → Do not send email to this address → Reason → Information source → Comments |
| Required markers | 🟠 DIFF | classic: none · new UI: Email address |
| Control types (common fields) | 🟠 DIFF | Start date: date → text, End date: date → text |
| Open: service calls | 🟢 MATCH | same 2 call type(s): WebShellService:getPageDataListSectionAction, UIModelingService:createDataFormSession |
| Open: repeated calls | ℹ️ INFO | classic repeats: 0 · new UI repeats: 0 · new UI remote-module fetches: 5 |
| Open: getPageDataListSectionAction (3f762089…) ids | 🟠 DIFF | contextrecordid: classic=389b82ec-c3e6-47b3-829e-11358a842137 · new UI=970a952b-5838-46ca-a3a6-2385459947df |
| Open: createDataFormSession (14c40226…) ids | 🟠 DIFF | contextrecordid: classic=389b82ec-c3e6-47b3-829e-11358a842137 · new UI=970a952b-5838-46ca-a3a6-2385459947df |
| Edit save: service calls | 🟠 DIFF | classic-only: UIModelingService:getFieldDataSource · new-UI-only (extra): — · common: UIModelingService:updateField, UIModelingService:confirmFormSession, WebShellDataListService:, UIModelingService:closeFormSession |
| Edit save: repeated calls | ℹ️ INFO | classic repeats: 0 · new UI repeats: 0 · new UI remote-module fetches: 18 |
| Edit save: updateField fields | 🟢 MATCH | same fields: emailaddress |
| Edit save: confirmFormSession ids | 🟢 MATCH | no ids identical |
| Edit save:  (5df92861…) ids | 🟢 MATCH | pageid, tabid, sectionid, datalistid, pagerecordid identical (recordid is each UI’s own row) |
| Edit save: closeFormSession ids | 🟢 MATCH | no ids identical |
| Open: action-metadata response | 🟠 DIFF | 1 differing path(s): contextRecordId [389b82ec-c3e6-47b3-829e-11358a842137 → 970a952b-5838-46ca-a3a6-2385459947df] |
| Open: createDataFormSession response | 🟢 MATCH | identical after normalisation (session ids / timestamps / per-UI row ids ignored) |
| Open: createDataFormSession request | ℹ️ INFO | not comparable (classic: ok · new UI: no JSON) |
| Edit save: request body | ℹ️ INFO | not comparable (classic: ok · new UI: no JSON) |
| Edit save: response body | 🟢 MATCH | identical after normalisation (session ids / timestamps / per-UI row ids ignored) |
| Edit: Tab stops | ℹ️ INFO | classic (9): Email address → Start date → End date → Set as primary email address → Do not send email to this address → This email is confidential → Information source → Comments → [Save] · new UI (14): Type → [Show all search results] → Email address → Start date → [Open calendar for Start date] → End date → [Open calendar for End date] → Set as primary email address → This email is confidential → Do not send email to this address → Information source → [Show all search results] → Comments → [Save] |

## [4042045] Action — Edit phone number (deep) — ✅ PASS

- Feature: Update Contact Information — Contact information section actions
- Component ID: `61e4a5eb-303b-42c7-a06d-ac615a7a30ee`
- Condition: =Fields!CONTACTTYPECODE = 2 (Phone number rows only)
- Classic UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)
- New UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Open: service calls (in order) | ℹ️ INFO <sub>htmlform:constituent/phoneviewform.html(200) → htmlform:address/contacts_16.png(200) → htmlform:constituent/addressdeleteaction.js(200) → WebShellService:getPageDataListSectionAction(200) → UIModelingService:createDataFormSession(200) → htmlform:constituent/phoneeditform3.html(200)</sub> | ℹ️ INFO <sub>module:browser_htmlforms_constituent_addressdeleteaction.js(200) → WebShellService:getPageDataListSectionAction(200) → UIModelingService:createDataFormSession(200) → module:browser_htmlforms_constituent_phoneeditform3.html(200) → module:browser_htmlforms_constituent_phoneeditform3.html(200) → module:browser_htmlforms_constituent_phoneeditform3.html(200) → module:browser_htmlforms_constituent_phoneeditform3.html(200)</sub> |
| 2 | Open: WebShell section-action call carries actionId=61e4a5eb… → 200 | ✅ PASS <sub>getPageDataListSectionAction contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 pageRecordId=970a952b-5838-46ca-a3a6-2385459947df sectionId=5f7b65b3… tabId=f6aa1d8e…</sub> | ✅ PASS <sub>getPageDataListSectionAction contextRecordId=970a952b-5838-46ca-a3a6-2385459947df pageRecordId=970a952b-5838-46ca-a3a6-2385459947df sectionId=5f7b65b3… tabId=f6aa1d8e…</sub> |
| 3 | Open: UIModel createDataFormSession carries dataFormInstanceId=debc671c… → 200 | ✅ PASS <sub>contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 recordId=6e5986bc-ba5b-4b8d-ae74-7054366eb53c</sub> | ✅ PASS <sub>contextRecordId=970a952b-5838-46ca-a3a6-2385459947df recordId=d9fdc3c8-c300-4981-8c46-cd7b6c0ef73a</sub> |
| 4 | Open: record ids — action call vs form session | ✅ PASS <sub>both use contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137</sub> | ✅ PASS <sub>both use contextRecordId=970a952b-5838-46ca-a3a6-2385459947df</sub> |
| 5 | Open: action-metadata response | ℹ️ INFO <sub>247 bytes</sub> | ℹ️ INFO <sub>247 bytes</sub> |
| 6 | Open: createDataFormSession response | ℹ️ INFO <sub>6201 bytes</sub> | ℹ️ INFO <sub>6201 bytes</sub> |
| 7 | Open: createDataFormSession request | ℹ️ INFO <sub>4 bytes</sub> | ℹ️ INFO <sub>empty body</sub> |
| 8 | Open: no duplicate service calls | ✅ PASS <sub>2 distinct service calls (+4 form HTML/module fetches)</sub> | ✅ PASS <sub>2 distinct service calls (+5 form HTML/module fetches)</sub> |
| 9 | Row actions on the created "Phone number" row include "Edit"; it opens "Edit phone number" | ✅ PASS <sub>observed "Edit phone number"</sub> | ✅ PASS <sub>observed "Edit phone number"</sub> |
| 10 | Custom JS in form HTML | ℹ️ INFO <sub>none — constituent/phoneeditform3.html has no <script> tags</sub> | 🚫 N/A <sub>new UI loads the form as remote module browser_htmlforms_constituent_phoneaddform.html, browser_htmlforms_constituent_addressdeleteaction.js, browser_htmlforms_constituent_phoneeditform3.html — scan applies to classic</sub> |
| 11 | Form fields (ordered) | ℹ️ INFO <sub>Type〔combobox〕 → Number〔text〕 → Country〔combobox〕 → hh:mm AM〔text〕 → hh:mm AM〔text〕 → Start date〔date〕 → End date〔date〕 → Set as primary phone number〔checkbox〕 → Do not call this phone number〔checkbox〕 → Reason〔combobox〕 → Do not text message this phone number〔checkbox〕 → This phone number is confidential〔checkbox〕 → Start date〔text〕 → End date〔text〕 → Information source〔combobox〕 → Comments〔text〕</sub> | ℹ️ INFO <sub>Type〔combobox〕 → Number*〔text〕 → Country〔combobox〕 → Call after〔text〕 → Call before〔text〕 → Start date〔text〕 → End date〔text〕 → Set as primary phone number〔checkbox〕 → This phone number is confidential〔checkbox〕 → Do not text message this phone number〔checkbox〕 → Do not call this phone number〔checkbox〕 → Reason〔combobox〕 → Start date〔text〕 → End date〔text〕 → Information source〔combobox〕 → Comments〔textarea〕</sub> |
| 12 | A11y: every control has an accessible label (screen reader) | ⚠️ WARN <sub>2 labelled only via placeholder: "hh:mm AM"〔text〕, "hh:mm AM"〔text〕</sub> | ✅ PASS <sub>16 controls labelled</sub> |
| 13 | A11y: dialog exposes role="dialog" with an accessible name | ⚠️ WARN <sub>role=none aria-modal=none name=no</sub> | ✅ PASS <sub>role=dialog aria-modal=true name=yes</sub> |
| 14 | Edit form is pre-filled with the values saved by Add (round-trip) | ✅ PASS <sub>Number="(843) 559-2872"</sub> | ✅ PASS <sub>Number="(843) 577-6150"</sub> |
| 15 | Edit: keyboard focus path | ℹ️ INFO <sub>Number → Country → (unlabelled text) → (unlabelled text) → Start date → End date → Set as primary phone number → Do not call this phone number → Do not text message this phone number → This phone number is confidential → Start date → End date → Information source → Comments → [Save]</sub> | ℹ️ INFO <sub>Type → [Show all search results] → Number → Country → Call after → [Open time picker for Call after] → Call before → [Open time picker for Call before] → Start date → [Open calendar for Start date] → End date → [Open calendar for End date] → Set as primary phone number → This phone number is confidential → Do not text message this phone number → Do not call this phone number → Start date → End date → Information source → [Show all search results] → Comments → [Save]</sub> |
| 16 | Edit: A11y — form completed and saved using only the keyboard | ✅ PASS <sub>1 field(s) entered by Tab/typing, Save activated with Enter</sub> | ✅ PASS <sub>1 field(s) entered by Tab/typing, Save activated with Enter</sub> |
| 17 | Edit: A11y — Tab order follows the visual field order | ✅ PASS <sub>10 controls visited in visual order</sub> | ✅ PASS <sub>13 controls visited in visual order</sub> |
| 18 | Edit: Save closes the dialog | ✅ PASS | ✅ PASS |
| 19 | Edit save: service calls (in order) | ℹ️ INFO <sub>UIModelingService:updateField(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:confirmFormSession(200) → WebShellDataListService:GET(200) → UIModelingService:closeFormSession(200)</sub> | ℹ️ INFO <sub>UIModelingService:updateField(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:updateField(200) → UIModelingService:updateField(200) → UIModelingService:confirmFormSession(200) → UIModelingService:closeFormSession(200) → WebShellDataListService:GET(200) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_padlock.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404)</sub> |
| 20 | Edit: save POST (confirmFormSession) → 200 | ✅ PASS <sub>formSessionId=ca0c6acc… request 4 bytes, response 90 bytes</sub> | ✅ PASS <sub>formSessionId=6ec456d5… request 0 bytes, response 90 bytes</sub> |
| 21 | Edit save: request body | ℹ️ INFO <sub>null</sub> | ℹ️ INFO <sub>(empty)</sub> |
| 22 | Edit save: response body | ℹ️ INFO <sub>{"formUpdateResult":{"modelUpdateResults":[]},"id":"6e5986bc-ba5b-4b8d-ae74-7054366eb53c"}</sub> | ℹ️ INFO <sub>{"formUpdateResult":{"modelUpdateResults":[]},"id":"d9fdc3c8-c300-4981-8c46-cd7b6c0ef73a"}</sub> |
| 23 | Edit: post-save — section data list refreshed | ✅ PASS <sub>WebShellDataListService reload HTTP 200</sub> | ✅ PASS <sub>WebShellDataListService reload HTTP 200</sub> |
| 24 | Edit: row with "8436592872" appears; row count = 18 | ✅ PASS <sub>row: "Phone number +1 (843) 659-2872 (Current)"</sub> | — |
| 25 | Edit: row with "8436776150" appears; row count = 18 | — | ✅ PASS <sub>row: "Phone number +1 (843) 677-6150 (Current)"</sub> |

### Cross-UI comparison — 7 match · 10 differ · 5 info

| Aspect | Result | Detail |
|---|---|---|
| Field count | 🟢 MATCH | classic 16 · new UI 16 |
| Field set | 🟠 DIFF | classic-only: hh:mm AM, hh:mm AM · new-UI-only: Call after, Call before |
| Field order (common fields) | 🟠 DIFF | classic: Type → Number → Country → Start date → End date → Set as primary phone number → Do not call this phone number → Reason → Do not text message this phone number → This phone number is confidential → Start date → End date → Information source → Comments · new UI: Type → Number → Country → Start date → End date → Set as primary phone number → This phone number is confidential → Do not text message this phone number → Do not call this phone number → Reason → Start date → End date → Information source → Comments |
| Required markers | 🟠 DIFF | classic: none · new UI: Number |
| Control types (common fields) | 🟠 DIFF | Start date: date → text, End date: date → text, Start date: date → text, End date: date → text |
| Open: service calls | 🟢 MATCH | same 2 call type(s): WebShellService:getPageDataListSectionAction, UIModelingService:createDataFormSession |
| Open: repeated calls | ℹ️ INFO | classic repeats: 0 · new UI repeats: 0 · new UI remote-module fetches: 5 |
| Open: getPageDataListSectionAction (61e4a5eb…) ids | 🟠 DIFF | contextrecordid: classic=389b82ec-c3e6-47b3-829e-11358a842137 · new UI=970a952b-5838-46ca-a3a6-2385459947df |
| Open: createDataFormSession (debc671c…) ids | 🟠 DIFF | contextrecordid: classic=389b82ec-c3e6-47b3-829e-11358a842137 · new UI=970a952b-5838-46ca-a3a6-2385459947df |
| Edit save: service calls | 🟢 MATCH | same 5 call type(s): UIModelingService:updateField, UIModelingService:getFieldDataSource, UIModelingService:confirmFormSession, WebShellDataListService:, UIModelingService:closeFormSession |
| Edit save: repeated calls | ℹ️ INFO | classic repeats: 1 · new UI repeats: 2 · new UI remote-module fetches: 18 |
| Edit save: updateField fields | 🟠 DIFF | classic: number · new UI: endtime, number, starttime |
| Edit save: getFieldDataSource fields | 🟠 DIFF | classic: countryid, infosourcecodeid · new UI: countryid |
| Edit save: confirmFormSession ids | 🟢 MATCH | no ids identical |
| Edit save:  (5df92861…) ids | 🟢 MATCH | pageid, tabid, sectionid, datalistid, pagerecordid identical (recordid is each UI’s own row) |
| Edit save: closeFormSession ids | 🟢 MATCH | no ids identical |
| Open: action-metadata response | 🟠 DIFF | 1 differing path(s): contextRecordId [389b82ec-c3e6-47b3-829e-11358a842137 → 970a952b-5838-46ca-a3a6-2385459947df] |
| Open: createDataFormSession response | 🟠 DIFF | 1 differing path(s): formComponent.model.fields[2].value [(843) 559-2872 → (843) 577-6150] |
| Open: createDataFormSession request | ℹ️ INFO | not comparable (classic: ok · new UI: no JSON) |
| Edit save: request body | ℹ️ INFO | not comparable (classic: ok · new UI: no JSON) |
| Edit save: response body | 🟢 MATCH | identical after normalisation (session ids / timestamps / per-UI row ids ignored) |
| Edit: Tab stops | ℹ️ INFO | classic (15): Number → Country → (unlabelled text) → (unlabelled text) → Start date → End date → Set as primary phone number → Do not call this phone number → Do not text message this phone number → This phone number is confidential → Start date → End date → Information source → Comments → [Save] · new UI (22): Type → [Show all search results] → Number → Country → Call after → [Open time picker for Call after] → Call before → [Open time picker for Call before] → Start date → [Open calendar for Start date] → End date → [Open calendar for End date] → Set as primary phone number → This phone number is confidential → Do not text message this phone number → Do not call this phone number → Start date → End date → Information source → [Show all search results] → Comments → [Save] |

## [4042046] Action — Delete address (deep) — ✅ PASS

- Feature: Update Contact Information — Contact information section actions
- Component ID: `d2592adf-99dd-474c-ab22-e630ae3e4327`
- Condition: =(Fields!CONTACTTYPECODE = 0) AndAlso CurrentAppUserGrantedRecordOperation(0C2D6552 Address: Delete) — CLR action BBUI.customactions.constituent.AddressDeleteAction
- Classic UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)
- New UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Row actions include "Delete"; prompt "Are you sure you want to delete this address?" appears | ✅ PASS <sub>buttons: Yes / No; focused: Yes</sub> | ✅ PASS <sub>buttons: Delete / No; focused: Delete</sub> |
| 2 | Delete: service calls (in order) | ℹ️ INFO <sub>UIModelingService:createDataFormSession(200) → WebShellService:evaluateDataListSectionActions(200) → htmlform:address/addressviewform2.html(200) → WebShellService:getPageDataListSectionAction(200) → WebShellService:simpleDataListLoad(200) → WebShellService:recordOperationGetPrompt(200) → WebShellService:recordOperationPerform(200) → UIModelingService:closeFormSession(200) → UIModelingService:closeFormSession(200) → WebShellService:getPage(200) → UIModelingService:createDataListFilterFormSession(200) → WebShellDataListService:GET(200)</sub> | ℹ️ INFO <sub>WebShellService:evaluateDataListSectionActions(200) → module:browser_htmlforms_constituent_addressdeleteaction.js(200) → WebShellService:getPageDataListSectionAction(200) → module:browser_htmlforms_constituent_addressdeleteaction.js(200) → WebShellService:recordOperationGetPrompt(200) → WebShellService:recordOperationPerform(200) → WebShellService:getPage(200) → module:D82C4E5C_A28A_48A1_963A_86CD6FDC6C0C(404) → UIModelingService:closeFormSession(200) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_goto-round.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_goto-round.png(404) → module:5df92861-001a-4b67-800f-d598f9cf334b(404) → UIModelingService:createDataListFilterFormSession(200) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_newitem.png(404) → WebShellDataListService:GET(200) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_padlock.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404)</sub> |
| 3 | Delete: record operation executed → 200 | ✅ PASS <sub>recordOperationPerform recordOperationId=0C2D6552-EC7F-4923-A4AF-AFC53114C32B recordId=f457733a-e516-48fd-95de-f5f2a511f39e</sub> | ✅ PASS <sub>recordOperationPerform recordOperationId=0C2D6552-EC7F-4923-A4AF-AFC53114C32B recordId=8ee5be9b-8199-4560-a0e8-ec8771c2bdd7</sub> |
| 4 | Delete: perform request/response | ℹ️ INFO <sub>4 / 2 bytes</sub> | ℹ️ INFO <sub>2 / 2 bytes</sub> |
| 5 | Delete: "CHKTEST rotyaw 200 Edited Ave" row is gone | ✅ PASS | — |
| 6 | Delete: "CHKTEST roxvpy 200 Edited Ave" row is gone | — | ✅ PASS |

### Cross-UI comparison — 7 match · 3 differ · 1 info

| Aspect | Result | Detail |
|---|---|---|
| Delete: service calls | 🟠 DIFF | classic-only: UIModelingService:createDataFormSession, WebShellService:simpleDataListLoad · new-UI-only (extra): — · common: WebShellService:evaluateDataListSectionActions, WebShellService:getPageDataListSectionAction, WebShellService:recordOperationGetPrompt, WebShellService:recordOperationPerform, UIModelingService:closeFormSession, WebShellService:getPage, UIModelingService:createDataListFilterFormSession, WebShellDataListService: |
| Delete: repeated calls | ℹ️ INFO | classic repeats: 1 · new UI repeats: 0 · new UI remote-module fetches: 24 |
| Delete: evaluateDataListSectionActions ids | 🟠 DIFF | contextrecordid: classic=389b82ec-c3e6-47b3-829e-11358a842137 · new UI=970a952b-5838-46ca-a3a6-2385459947df |
| Delete: getPageDataListSectionAction (d2592adf…) ids | 🟠 DIFF | contextrecordid: classic=389b82ec-c3e6-47b3-829e-11358a842137 · new UI=970a952b-5838-46ca-a3a6-2385459947df |
| Delete: recordOperationGetPrompt (0c2d6552…) ids | 🟢 MATCH | recordoperationid identical (recordid is each UI’s own row) |
| Delete: recordOperationPerform (0c2d6552…) ids | 🟢 MATCH | recordoperationid identical (recordid is each UI’s own row) |
| Delete: closeFormSession ids | 🟢 MATCH | no ids identical |
| Delete: closeFormSession ids | 🟢 MATCH | no ids identical |
| Delete: getPage ids | 🟢 MATCH | pageid, contextrecordid identical |
| Delete: createDataListFilterFormSession (5df92861…) ids | 🟢 MATCH | datalistid, contextrecordid identical |
| Delete:  (5df92861…) ids | 🟢 MATCH | pageid, tabid, sectionid, datalistid, pagerecordid identical (recordid is each UI’s own row) |

## [4042047] Action — Delete email address (deep) — ✅ PASS

- Feature: Update Contact Information — Contact information section actions
- Component ID: `8c8bc399-b871-41b6-bd82-cd45007c1cd1`
- Condition: =Fields!CONTACTTYPECODE = 1 — record operation 2A7DE962 (Email Address: Delete)
- Classic UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)
- New UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Row actions include "Delete"; prompt "Are you sure you want to delete this email address?" appears | ✅ PASS <sub>buttons: Yes / No; focused: No</sub> | ✅ PASS <sub>buttons: Delete / No; focused: Delete</sub> |
| 2 | Delete: service calls (in order) | ℹ️ INFO <sub>UIModelingService:createDataFormSession(200) → WebShellService:evaluateDataListSectionActions(200) → htmlform:constituent/emailaddressviewform.html(200) → WebShellService:getPageDataListSectionAction(200) → WebShellService:recordOperationPerform(200) → WebShellDataListService:GET(200) → UIModelingService:closeFormSession(200)</sub> | ℹ️ INFO <sub>WebShellService:evaluateDataListSectionActions(200) → module:browser_htmlforms_constituent_addressdeleteaction.js(200) → WebShellService:getPageDataListSectionAction(200) → WebShellService:recordOperationPerform(200) → WebShellDataListService:GET(200) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_padlock.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404)</sub> |
| 3 | Delete: record operation executed → 200 | ✅ PASS <sub>recordOperationPerform recordOperationId=2a7de962-ceae-44a2-9f5d-c064096433be recordId=8d2b4571-55df-4d63-b3ce-78a327c56368</sub> | ✅ PASS <sub>recordOperationPerform recordOperationId=2a7de962-ceae-44a2-9f5d-c064096433be recordId=20c18ce9-cbc6-4472-9c38-a0f496fa323d</sub> |
| 4 | Delete: perform request/response | ℹ️ INFO <sub>4 / 2 bytes</sub> | ℹ️ INFO <sub>2 / 2 bytes</sub> |
| 5 | Delete: "chktest.rotyaw.edited@example.com" row is gone | ✅ PASS | — |
| 6 | Delete: "chktest.roxvpy.edited@example.com" row is gone | — | ✅ PASS |

### Cross-UI comparison — 2 match · 3 differ · 1 info

| Aspect | Result | Detail |
|---|---|---|
| Delete: service calls | 🟠 DIFF | classic-only: UIModelingService:createDataFormSession, UIModelingService:closeFormSession · new-UI-only (extra): — · common: WebShellService:evaluateDataListSectionActions, WebShellService:getPageDataListSectionAction, WebShellService:recordOperationPerform, WebShellDataListService: |
| Delete: repeated calls | ℹ️ INFO | classic repeats: 0 · new UI repeats: 0 · new UI remote-module fetches: 18 |
| Delete: evaluateDataListSectionActions ids | 🟠 DIFF | contextrecordid: classic=389b82ec-c3e6-47b3-829e-11358a842137 · new UI=970a952b-5838-46ca-a3a6-2385459947df |
| Delete: getPageDataListSectionAction (8c8bc399…) ids | 🟠 DIFF | contextrecordid: classic=389b82ec-c3e6-47b3-829e-11358a842137 · new UI=970a952b-5838-46ca-a3a6-2385459947df |
| Delete: recordOperationPerform (2a7de962…) ids | 🟢 MATCH | recordoperationid identical (recordid is each UI’s own row) |
| Delete:  (5df92861…) ids | 🟢 MATCH | pageid, tabid, sectionid, datalistid, pagerecordid identical (recordid is each UI’s own row) |

## [4042048] Action — Delete phone number (deep) — ✅ PASS

- Feature: Update Contact Information — Contact information section actions
- Component ID: `d51ac03e-d0da-4462-bbb7-74f9cdbffad4`
- Condition: =Fields!CONTACTTYPECODE = 2 — record operation 9607C710 (Phone: Delete)
- Classic UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)
- New UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Row actions include "Delete"; prompt "Are you sure you want to delete this phone number?" appears | ✅ PASS <sub>buttons: Yes / No; focused: No</sub> | ✅ PASS <sub>buttons: Delete / No; focused: Delete</sub> |
| 2 | Delete: service calls (in order) | ℹ️ INFO <sub>UIModelingService:createDataFormSession(200) → WebShellService:evaluateDataListSectionActions(200) → htmlform:constituent/phoneviewform.html(200) → WebShellService:getPageDataListSectionAction(200) → WebShellService:recordOperationPerform(200) → WebShellDataListService:GET(200) → UIModelingService:closeFormSession(200)</sub> | ℹ️ INFO <sub>WebShellService:evaluateDataListSectionActions(200) → module:browser_htmlforms_constituent_addressdeleteaction.js(200) → WebShellService:getPageDataListSectionAction(200) → WebShellService:recordOperationPerform(200) → WebShellDataListService:GET(200) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_padlock.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404)</sub> |
| 3 | Delete: record operation executed → 200 | ✅ PASS <sub>recordOperationPerform recordOperationId=9607c710-462b-42a1-bf62-9b435786b3f6 recordId=6e5986bc-ba5b-4b8d-ae74-7054366eb53c</sub> | ✅ PASS <sub>recordOperationPerform recordOperationId=9607c710-462b-42a1-bf62-9b435786b3f6 recordId=d9fdc3c8-c300-4981-8c46-cd7b6c0ef73a</sub> |
| 4 | Delete: perform request/response | ℹ️ INFO <sub>4 / 2 bytes</sub> | ℹ️ INFO <sub>2 / 2 bytes</sub> |
| 5 | Delete: "8436592872" row is gone | ✅ PASS | — |
| 6 | Delete: "8436776150" row is gone | — | ✅ PASS |

### Cross-UI comparison — 2 match · 3 differ · 1 info

| Aspect | Result | Detail |
|---|---|---|
| Delete: service calls | 🟠 DIFF | classic-only: UIModelingService:createDataFormSession, UIModelingService:closeFormSession · new-UI-only (extra): — · common: WebShellService:evaluateDataListSectionActions, WebShellService:getPageDataListSectionAction, WebShellService:recordOperationPerform, WebShellDataListService: |
| Delete: repeated calls | ℹ️ INFO | classic repeats: 0 · new UI repeats: 0 · new UI remote-module fetches: 18 |
| Delete: evaluateDataListSectionActions ids | 🟠 DIFF | contextrecordid: classic=389b82ec-c3e6-47b3-829e-11358a842137 · new UI=970a952b-5838-46ca-a3a6-2385459947df |
| Delete: getPageDataListSectionAction (d51ac03e…) ids | 🟠 DIFF | contextrecordid: classic=389b82ec-c3e6-47b3-829e-11358a842137 · new UI=970a952b-5838-46ca-a3a6-2385459947df |
| Delete: recordOperationPerform (9607c710…) ids | 🟢 MATCH | recordoperationid identical (recordid is each UI’s own row) |
| Delete:  (5df92861…) ids | 🟢 MATCH | pageid, tabid, sectionid, datalistid, pagerecordid identical (recordid is each UI’s own row) |
