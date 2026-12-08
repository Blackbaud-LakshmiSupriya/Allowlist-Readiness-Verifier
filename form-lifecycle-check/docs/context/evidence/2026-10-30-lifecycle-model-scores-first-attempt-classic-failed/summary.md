# Checklist results — 2026-10-30 06:01

| Story | Component | Classic UI | New UI | Outcome |
|---|---|---|---|---|
| 4017421 | Action — Add (deep) | ❌ FAIL | ✅ PASS | ⚠️ PARTIAL |
| 4017422 | Action — Edit (deep) | ❌ FAIL | ✅ PASS | ⚠️ PARTIAL |
| 4017423 | Action — Delete (deep) | ⛔ BLOCKED | ✅ PASS | ⚠️ PARTIAL |

## [4017421] Action — Add (deep) — ⚠️ PARTIAL

- Feature: Wealth and Ratings Page — Model scores and ratings actions
- Component ID: `5faff0ee-25af-426d-9367-72872d7438ca`
- Classic UI record: Eric A. Adamson
- New UI record: Eric A. Adamson

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Wealth and Ratings Page" loads for record | ✅ PASS <sub>title="Eric A. Adamson - Wealth and Ratings - Model Scores - Blackbaud CRM"</sub> | ✅ PASS <sub>title="Eric A. Adamson - Wealth and Ratings - Blackbaud CRM"</sub> |
| 2 | Baseline: data rows before lifecycle | ℹ️ INFO <sub>0</sub> | ℹ️ INFO <sub>0</sub> |
| 3 | "Add" opens "Add a model scores and ratings attribute" | ✅ PASS <sub>observed "Add a model scores and ratings attribute"</sub> | ✅ PASS <sub>observed "Add a model scores and ratings attribute"</sub> |
| 4 | Open: service calls (in order) | ℹ️ INFO <sub>WebShellService:getPageDataListSectionAction(200) → UIModelingService:createDataFormSession(200) → htmlform:platform/attribute/attributeaddform.html(200)</sub> | ℹ️ INFO <sub>WebShellService:getPageDataListSectionAction(200) → UIModelingService:createDataFormSession(200) → module:browser_htmlforms_platform_attribute_attributeaddform.html(200) → module:browser_htmlforms_platform_attribute_attributeaddform.html(200) → module:browser_htmlforms_platform_attribute_attributeaddform.html(200) → module:browser_htmlforms_platform_attribute_attributeaddform.html(200)</sub> |
| 5 | Open: WebShell section-action call carries actionId=5faff0ee… → 200 | ✅ PASS <sub>getPageDataListSectionAction contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 pageRecordId=389b82ec-c3e6-47b3-829e-11358a842137 sectionId=72c19d9c… tabId=1d27a18e…</sub> | ✅ PASS <sub>getPageDataListSectionAction contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 pageRecordId=389b82ec-c3e6-47b3-829e-11358a842137 sectionId=72c19d9c… tabId=1d27a18e…</sub> |
| 6 | Open: UIModel createDataFormSession carries dataFormInstanceId=77e2beb6… → 200 | ✅ PASS <sub>contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 recordId=—</sub> | ✅ PASS <sub>contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 recordId=—</sub> |
| 7 | Open: record ids — action call vs form session | ✅ PASS <sub>both use contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137</sub> | ✅ PASS <sub>both use contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137</sub> |
| 8 | Open: action-metadata response | ℹ️ INFO <sub>201 bytes</sub> | ℹ️ INFO <sub>201 bytes</sub> |
| 9 | Open: createDataFormSession response | ℹ️ INFO <sub>3235 bytes</sub> | ℹ️ INFO <sub>3235 bytes</sub> |
| 10 | Open: createDataFormSession request | ℹ️ INFO <sub>4 bytes</sub> | ℹ️ INFO <sub>empty body</sub> |
| 11 | Open: no duplicate service calls | ✅ PASS <sub>2 distinct service calls (+1 form HTML/module fetch)</sub> | ✅ PASS <sub>2 distinct service calls (+4 form HTML/module fetches)</sub> |
| 12 | Custom JS in form HTML | ℹ️ INFO <sub>none — platform/attribute/attributeaddform.html has no <script> tags</sub> | ℹ️ INFO <sub>new UI: form implemented as remote module browser_htmlforms_platform_attribute_attributeaddform.html — custom-JS scan applies to classic; parity judged in the comparison</sub> |
| 13 | Form fields (ordered) | ℹ️ INFO <sub>Category*〔combobox〕 → Value*〔textarea〕 → Start date〔date〕 → End date〔date〕 → Comment〔textarea〕</sub> | ℹ️ INFO <sub>Category*〔combobox〕 → Value*〔textarea〕 → Start date〔text〕 → End date〔text〕 → Comment〔textarea〕</sub> |
| 14 | Required markers on: Category | ✅ PASS <sub>marked required: Category, Value</sub> | ✅ PASS <sub>marked required: Category, Value</sub> |
| 15 | Empty save: rejected — dialog stays open and an error is shown | ✅ PASS <sub>Required field missing:  Category</sub> | ✅ PASS <sub>Error: Category is required. ‖ Error: Value is required.</sub> |
| 16 | Empty save: flags the required field(s) Category | ✅ PASS <sub>flagged: Category</sub> | ✅ PASS <sub>flagged: Category, Value</sub> |
| 17 | Empty save: validation messages | ℹ️ INFO <sub>Required field missing:  Category</sub> | ℹ️ INFO <sub>Error: Category is required. ‖ Error: Value is required.</sub> |
| 18 | Empty save: validation round-trip | ℹ️ INFO <sub>server-side — confirmFormSession → HTTP 400</sub> | ℹ️ INFO <sub>client-side — no confirmFormSession call issued</sub> |
| 19 | Empty save: nothing was saved | ✅ PASS <sub>no successful save call</sub> | ✅ PASS <sub>no successful save call</sub> |
| 20 | Invalid-value save: enter Category={"option":"PlannedGivingLikelihood"} | ✅ PASS | ✅ PASS |
| 21 | Invalid-value save: enter Value="CHKTEST ukdsr6 invalid" | ✅ PASS | — |
| 22 | Invalid-value save: enter Start date="99/99/9999" | ✅ PASS <sub>rejected on entry: ""99/99/9999" is not a valid value for Start date."</sub> | ✅ PASS |
| 23 | Invalid-value save: rejected — dialog stays open and an error is shown | ✅ PASS <sub>field-level (modal on leaving Start date): "99/99/9999" is not a valid value for Start date.</sub> | ✅ PASS <sub>Error: Start date is required. ‖ Error: Select or enter a valid date. ‖ Error: "99/99/9999" is not a valid value for Start date.</sub> |
| 24 | Invalid-value save: validation messages | ℹ️ INFO <sub>"99/99/9999" is not a valid value for Start date.</sub> | ℹ️ INFO <sub>Error: Start date is required. ‖ Error: Select or enter a valid date. ‖ Error: "99/99/9999" is not a valid value for Start date.</sub> |
| 25 | Invalid-value save: validation round-trip | ℹ️ INFO <sub>field-level — rejected on entry, before any save call</sub> | ℹ️ INFO <sub>client-side — no confirmFormSession call issued</sub> |
| 26 | Invalid-value save: nothing was saved | ✅ PASS <sub>Save not attempted — the invalid value was rejected on entry</sub> | ✅ PASS <sub>no successful save call</sub> |
| 27 | Add: keyboard focus path | ℹ️ INFO <sub>Category → Value → Start date → End date → Comment → [Save]</sub> | ℹ️ INFO <sub>Category → Value → Start date → [Open calendar for Start date] → End date → [Open calendar for End date] → Comment → [Save]</sub> |
| 28 | Add: A11y — dialog takes focus when it opens | ✅ PASS <sub>focus was inside the dialog on open</sub> | ✅ PASS <sub>focus was inside the dialog on open</sub> |
| 29 | Add: A11y — focus stays inside the dialog while filling | ✅ PASS <sub>focus never left the dialog</sub> | ✅ PASS <sub>focus never left the dialog</sub> |
| 30 | Add: A11y — form completed and saved using only the keyboard | ❌ FAIL <sub>Save button not reached/activated via keyboard. (Enter on Save did not close the dialog (validation error or button did not react))</sub> | ✅ PASS <sub>2 field(s) entered by Tab/typing, Save activated with Enter</sub> |
| 31 | Add: A11y — Tab order follows the visual field order | ✅ PASS <sub>5 controls visited in visual order</sub> | ✅ PASS <sub>5 controls visited in visual order</sub> |
| 32 | Add: message box after keyboard Save | ℹ️ INFO <sub>Required field missing:  Value</sub> | — |
| 33 | Add: Save closes the dialog | ❌ FAIL <sub>[2mexpect([22m[31mlocator[39m[2m).[22mtoBeHidden[2m([22m[2m)[22m failed Locator:  locator('.x-window.bbui-dialog:not(.bbui-dialog-msgbox)').visible().last() Expected: hidden Received: visible</sub> | ✅ PASS |
| 34 | Add save: service calls (in order) | ℹ️ INFO <sub>UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:updateField(200) → UIModelingService:updateField(200) → UIModelingService:confirmFormSession(400) → UIModelingService:confirmFormSession</sub> | ℹ️ INFO <sub>UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:updateField(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:updateField(200) → UIModelingService:confirmFormSession(200) → UIModelingService:closeFormSession(200) → WebShellService:getPage(200) → module:A6C2FFFB_2DF0_44C9_8238_2AE74443F1DE(200) → UIModelingService:closeFormSession(200) → WebShellService:getPageTab(200) → module:browser_catalogimages_blackbaud_appfx_constituent_catalog_--small_individual.png(404) → module:browser_catalogimages_blackbaud_appfx_constituent_catalog_--small_individual.png(404) → module:browser_catalogimages_blackbaud_appfx_eventmanagement_catalog_--small_fa-events.png(404) → module:browser_catalogimages_blackbaud_appfx_fundraising_catalog_--small_fa-revenue.png(404) → module:browser_catalogimages_blackbaud_appfx_marketing_catalog_--small_fa-mailings.png(404) → module:browser_catalogimages_blackbaud_appfx_constituent_catalog_--small_interactions.png(404) → module:browser_catalogimages_blackbaud_appfx_survey_catalog_--small_survey-32.png(404) → module:browser_catalogimages_blackbaud_appfx_constituent_catalog_--small_doc-summary.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_dashboard.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_print.png(404) → UIModelingService:createDataFormSession(200) → UIModelingService:createDataFormSession(200) → module:d7a0cadb-7648-4a19-90e8-ce85b4d5677a(404) → UIModelingService:GetFieldImage(200) → module:browser_htmlforms_wealthpoint_consolidatedwealthview_prospectsideprofileviewform.html(200) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_newitem.png(404) → WebShellDataListService:GET(200) → module:browser_htmlforms_wealthpoint_consolidatedwealthview_prospectsideprofileviewform.html(200) → WebShellService:evaluateDataFormSectionActions(200)</sub> |
| 35 | Add: save POST (confirmFormSession) → 200 | ❌ FAIL <sub>[2mexpect([22m[31mreceived[39m[2m).[22mtoBe[2m([22m[32mexpected[39m[2m) // Object.is equality[22m Expected: [32m200[39m Received: [31mundefined[39m</sub> | ✅ PASS <sub>formSessionId=1331217d… request 0 bytes, response 90 bytes</sub> |
| 36 | Add save: request body | ℹ️ INFO <sub>null</sub> | ℹ️ INFO <sub>(empty)</sub> |
| 37 | Add save: response body | ℹ️ INFO <sub>(empty)</sub> | ℹ️ INFO <sub>{"formUpdateResult":{"modelUpdateResults":[]},"id":"b07ca2a7-b9f4-41f2-81af-70cec659c7c3"}</sub> |
| 38 | Add: post-save — section data list refreshed | ❌ FAIL <sub>no data list reload after save</sub> | ✅ PASS <sub>WebShellDataListService reload HTTP 200</sub> |
| 39 | Add: row with "CHKTEST ukdsr6" appears; row count = 1 | ❌ FAIL <sub>[2mexpect([22m[31mreceived[39m[2m).[22mtoBe[2m([22m[32mexpected[39m[2m) // Object.is equality[22m Expected: [32mtrue[39m Received: [31mfalse[39m Call Log:</sub> | — |
| 40 | Integrity: data-row count back to baseline (only the test row was created/deleted) | ✅ PASS <sub>0 rows, no run-token rows left</sub> | ✅ PASS <sub>0 rows, no run-token rows left</sub> |
| 41 | No new console errors during the lifecycle | ⚠️ WARN <sub>1 new: Failed to load resource: the server responded with a status of 400 (See fault object for more inform</sub> | ✅ PASS <sub>none (2 expected 4xx entries from the rejected-save probes excluded)</sub> |
| 42 | Timing (wall clock per phase) | ℹ️ INFO <sub>Page load + baseline 66.7 s · Add: open form + field inventory 4.3 s · Add: empty-save probe 4.4 s · Add: invalid-save probe 9.6 s · Add: re-open clean form 5.3 s · Add: keyboard fill + save + verify row 114.5 s · Integrity + console check 0.2 s · lifecycle total 240.4 s</sub> | ℹ️ INFO <sub>Page load + baseline 22.1 s · Add: open form + field inventory 13.1 s · Add: empty-save probe 4.7 s · Add: invalid-save probe 10.8 s · Add: re-open clean form 9.4 s · Add: keyboard fill + save + verify row 18.1 s · Integrity + console check 0.6 s · lifecycle total 113.2 s</sub> |
| 43 | Invalid-value save: enter Value="CHKTEST ukjf2b invalid" | — | ✅ PASS |
| 44 | Add: row with "CHKTEST ukjf2b" appears; row count = 1 | — | ✅ PASS <sub>row: "PlannedGivingLikelihood CHKTEST ukjf2b 10/30/2026 Custom"</sub> |

### Cross-UI comparison — 13 match · 6 differ · 16 info

| Aspect | Result | Detail |
|---|---|---|
| Field count | 🟢 MATCH | classic 5 · new UI 5 |
| Field set | 🟢 MATCH | 5 labels identical |
| Field order (common fields) | 🟢 MATCH | 5 common fields in the same order |
| Required markers | 🟢 MATCH | classic: Category, Value · new UI: Category, Value |
| Control types (common fields) | 🟠 DIFF | Start date: date → text, End date: date → text |
| Empty save: flagged fields | 🟠 DIFF | classic: Category · new UI: Category, Value |
| Empty save: message wording | ℹ️ INFO | classic: "Required field missing:  Category" · new UI: "Error: Category is required. ‖ Error: Value is required." |
| Empty save: where validation runs | 🟠 DIFF | classic: server-side — confirmFormSession → HTTP 400 · new UI: client-side — no confirmFormSession call issued |
| Invalid-value save: flagged fields | 🟢 MATCH | classic: Start date · new UI: Start date |
| Invalid-value save: message wording | ℹ️ INFO | classic: ""99/99/9999" is not a valid value for Start date." · new UI: "Error: Start date is required. ‖ Error: Select or enter a valid date. ‖ Error: "99/99/9999" is not a valid value for Start date." |
| Invalid-value save: where validation runs | 🟠 DIFF | classic: field-level — rejected on entry, before any save call · new UI: client-side — no confirmFormSession call issued |
| Open: service calls | 🟢 MATCH | same 2 call type(s): WebShellService:getPageDataListSectionAction, UIModelingService:createDataFormSession |
| Open: repeated calls | ℹ️ INFO | classic repeats: 0 · new UI repeats: 0 · new UI remote-module fetches: 4 |
| Open: getPageDataListSectionAction (5faff0ee…) ids | 🟢 MATCH | actionid, pageid, tabid, sectionid, contextrecordid, pagerecordid identical |
| Open: createDataFormSession (77e2beb6…) ids | 🟢 MATCH | dataforminstanceid, contextrecordid identical |
| Add save: service calls | 🟠 DIFF | classic-only: — · new-UI-only (extra): UIModelingService:closeFormSession, WebShellService:getPage, WebShellService:getPageTab, UIModelingService:createDataFormSession, UIModelingService:GetFieldImage, WebShellDataListService:, WebShellService:evaluateDataFormSectionActions · common: UIModelingService:getFieldDataSource, UIModelingService:updateField, UIModelingService:confirmFormSession |
| Add save: repeated calls | ℹ️ INFO | classic repeats: 15 · new UI repeats: 5 · new UI remote-module fetches: 15 |
| Add save: getFieldDataSource fields | 🟢 MATCH | same fields: attributecategoryid |
| Add save: updateField fields | 🟠 DIFF | classic: attributecategoryid, memovalue · new UI: attributecategoryid, stringvalue |
| Add save: confirmFormSession ids | 🟢 MATCH | no ids identical (status 400 vs 200) |
| Add save: confirmFormSession ids | 🟢 MATCH | no ids identical (status undefined vs 200) |
| Open: action-metadata response | 🟢 MATCH | identical after normalisation (session ids / timestamps / per-UI row ids ignored) |
| Open: createDataFormSession response | 🟢 MATCH | identical after normalisation (session ids / timestamps / per-UI row ids ignored) |
| Open: createDataFormSession request | ℹ️ INFO | not comparable (classic: ok · new UI: no JSON) |
| Add save: request body | ℹ️ INFO | not comparable (classic: ok · new UI: no JSON) |
| Custom JS → SKY UX implementation | ℹ️ INFO | classic form has no custom JS — nothing to re-implement |
| Timing — Page load + baseline | ℹ️ INFO | classic 66.7 s · new UI 22.1 s (−44.6 s) |
| Timing — Add: open form + field inventory | ℹ️ INFO | classic 4.3 s · new UI 13.1 s (+8.8 s) |
| Timing — Add: empty-save probe | ℹ️ INFO | classic 4.4 s · new UI 4.7 s (+0.3 s) |
| Timing — Add: invalid-save probe | ℹ️ INFO | classic 9.6 s · new UI 10.8 s (+1.2 s) |
| Timing — Add: re-open clean form | ℹ️ INFO | classic 5.3 s · new UI 9.4 s (+4.2 s) |
| Timing — Add: keyboard fill + save + verify row | ℹ️ INFO | classic 114.5 s · new UI 18.1 s (−96.4 s) |
| Timing — Integrity + console check | ℹ️ INFO | classic 0.2 s · new UI 0.6 s (+0.4 s) |
| Timing — lifecycle total | ℹ️ INFO | classic 240.4 s · new UI 113.2 s (−127.2 s) |
| Add: Tab stops | ℹ️ INFO | classic (6): Category → Value → Start date → End date → Comment → [Save] · new UI (8): Category → Value → Start date → [Open calendar for Start date] → End date → [Open calendar for End date] → Comment → [Save] |

## [4017422] Action — Edit (deep) — ⚠️ PARTIAL

- Feature: Wealth and Ratings Page — Model scores and ratings actions
- Component ID: `8e85fb8a-0845-4a67-b1b0-8d34d16f9ee3`
- Condition: =(Fields!ATTRIBUTEKEY).Length() > 0
- Classic UI record: Eric A. Adamson
- New UI record: Eric A. Adamson

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Row actions on the created "PlannedGivingLikelihood" row include "Edit"; it opens "Edit a model scores and ratings attribute" | ❌ FAIL <sub>row matching marker "CHKTEST ukdsr6" not found</sub> | ✅ PASS <sub>observed "Edit a model scores and ratings attribute"</sub> |
| 2 | Edit checks | ⛔ BLOCKED <sub>blocked by earlier failure</sub> | — |
| 3 | Open: service calls (in order) | — | ℹ️ INFO <sub>WebShellService:getPageDataListSectionAction(200) → UIModelingService:createDataFormSession(200) → module:browser_htmlforms_platform_attribute_attributeeditform2.html(200) → module:browser_htmlforms_platform_attribute_attributeeditform2.html(200) → module:browser_htmlforms_platform_attribute_attributeeditform2.html(200) → module:browser_htmlforms_platform_attribute_attributeeditform2.html(200)</sub> |
| 4 | Open: WebShell section-action call carries actionId=8e85fb8a… → 200 | — | ✅ PASS <sub>getPageDataListSectionAction contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 pageRecordId=389b82ec-c3e6-47b3-829e-11358a842137 sectionId=72c19d9c… tabId=1d27a18e…</sub> |
| 5 | Open: UIModel createDataFormSession carries dataFormInstanceId=06a16a9c… → 200 | — | ✅ PASS <sub>contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 recordId=0d17999f-e6cb-4aef-8abd-9e51048ec90f_b07ca2a7-b9f4-41f2-81af-70cec659c7c3</sub> |
| 6 | Open: record ids — action call vs form session | — | ✅ PASS <sub>both use contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137</sub> |
| 7 | Open: action-metadata response | — | ℹ️ INFO <sub>289 bytes</sub> |
| 8 | Open: createDataFormSession response | — | ℹ️ INFO <sub>2740 bytes</sub> |
| 9 | Open: createDataFormSession request | — | ℹ️ INFO <sub>empty body</sub> |
| 10 | Open: no duplicate service calls | — | ✅ PASS <sub>2 distinct service calls (+4 form HTML/module fetches)</sub> |
| 11 | Custom JS in form HTML | — | ℹ️ INFO <sub>new UI: form implemented as remote module browser_htmlforms_platform_attribute_attributeeditform2.html — custom-JS scan applies to classic; parity judged in the comparison</sub> |
| 12 | Form fields (ordered) | — | ℹ️ INFO <sub>Value*〔text〕 → Start date〔text〕 → End date〔text〕 → Comment〔textarea〕</sub> |
| 13 | Edit form is pre-filled with the values saved by Add (round-trip) | — | ✅ PASS <sub>Value="CHKTEST ukjf2b"</sub> |
| 14 | Edit: keyboard focus path | — | ℹ️ INFO <sub>Value → Start date → [Open calendar for Start date] → End date → [Open calendar for End date] → Comment → [Save]</sub> |
| 15 | Edit: A11y — dialog takes focus when it opens | — | ✅ PASS <sub>focus was inside the dialog on open</sub> |
| 16 | Edit: A11y — focus stays inside the dialog while filling | — | ✅ PASS <sub>focus never left the dialog</sub> |
| 17 | Edit: A11y — form completed and saved using only the keyboard | — | ✅ PASS <sub>1 field(s) entered by Tab/typing, Save activated with Enter</sub> |
| 18 | Edit: A11y — Tab order follows the visual field order | — | ✅ PASS <sub>4 controls visited in visual order</sub> |
| 19 | Edit: Save closes the dialog | — | ✅ PASS |
| 20 | Edit save: service calls (in order) | — | ℹ️ INFO <sub>UIModelingService:updateField(200) → UIModelingService:confirmFormSession(200) → UIModelingService:closeFormSession(200) → WebShellService:getPage(200) → module:A6C2FFFB_2DF0_44C9_8238_2AE74443F1DE(200) → UIModelingService:closeFormSession(200) → WebShellService:getPageTab(200) → module:browser_catalogimages_blackbaud_appfx_constituent_catalog_--small_individual.png(404) → module:browser_catalogimages_blackbaud_appfx_constituent_catalog_--small_individual.png(404) → module:browser_catalogimages_blackbaud_appfx_eventmanagement_catalog_--small_fa-events.png(404) → module:browser_catalogimages_blackbaud_appfx_fundraising_catalog_--small_fa-revenue.png(404) → module:browser_catalogimages_blackbaud_appfx_marketing_catalog_--small_fa-mailings.png(404) → module:browser_catalogimages_blackbaud_appfx_constituent_catalog_--small_interactions.png(404) → module:browser_catalogimages_blackbaud_appfx_survey_catalog_--small_survey-32.png(404) → module:browser_catalogimages_blackbaud_appfx_constituent_catalog_--small_doc-summary.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_dashboard.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_print.png(404) → UIModelingService:createDataFormSession(200) → UIModelingService:createDataFormSession(200) → module:d7a0cadb-7648-4a19-90e8-ce85b4d5677a(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_newitem.png(404) → WebShellDataListService:GET(200) → module:browser_htmlforms_wealthpoint_consolidatedwealthview_prospectsideprofileviewform.html(200) → UIModelingService:GetFieldImage(200) → module:browser_htmlforms_wealthpoint_consolidatedwealthview_prospectsideprofileviewform.html(200) → WebShellService:evaluateDataFormSectionActions(200)</sub> |
| 21 | Edit: save POST (confirmFormSession) → 200 | — | ✅ PASS <sub>formSessionId=48da7022… request 0 bytes, response 127 bytes</sub> |
| 22 | Edit save: request body | — | ℹ️ INFO <sub>(empty)</sub> |
| 23 | Edit save: response body | — | ℹ️ INFO <sub>{"formUpdateResult":{"modelUpdateResults":[]},"id":"0d17999f-e6cb-4aef-8abd-9e51048ec90f_b07ca2a7-b9f4-41f2-81af-70cec659c7c3"}</sub> |
| 24 | Edit: post-save — section data list refreshed | — | ✅ PASS <sub>WebShellDataListService reload HTTP 200</sub> |
| 25 | Edit: row with "CHKTEST ukjf2b edited" appears; row count = 1 | — | ✅ PASS <sub>row: "PlannedGivingLikelihood CHKTEST ukjf2b edited 10/30/2026 Custom"</sub> |
| 26 | Timing (wall clock per phase) | — | ℹ️ INFO <sub>Edit: open form + inventory + pre-fill check 8.3 s · Edit: keyboard fill + save + verify row 14.6 s</sub> |

### Cross-UI comparison — 0 match · 2 differ · 2 info

| Aspect | Result | Detail |
|---|---|---|
| Open: service calls | 🟠 DIFF | classic-only: — · new-UI-only (extra): WebShellService:getPageDataListSectionAction, UIModelingService:createDataFormSession · common:  |
| Open: repeated calls | ℹ️ INFO | classic repeats: 0 · new UI repeats: 0 · new UI remote-module fetches: 4 |
| Edit save: service calls | 🟠 DIFF | classic-only: — · new-UI-only (extra): UIModelingService:updateField, UIModelingService:confirmFormSession, UIModelingService:closeFormSession, WebShellService:getPage, WebShellService:getPageTab, UIModelingService:createDataFormSession, WebShellDataListService:, UIModelingService:GetFieldImage, WebShellService:evaluateDataFormSectionActions · common:  |
| Edit save: repeated calls | ℹ️ INFO | classic repeats: 0 · new UI repeats: 2 · new UI remote-module fetches: 15 |

## [4017423] Action — Delete (deep) — ⚠️ PARTIAL

- Feature: Wealth and Ratings Page — Model scores and ratings actions
- Component ID: `6eecafa3-428c-4ddc-804a-93f3ecfe74ec`
- Condition: =(Fields!ATTRIBUTEKEY).Length() > 0
- Classic UI record: Eric A. Adamson
- New UI record: Eric A. Adamson

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Delete "CHKTEST ukdsr6" row | ⛔ BLOCKED <sub>row not found</sub> | — |
| 2 | Timing (wall clock per phase) | ℹ️ INFO <sub>Delete: prompt + confirm + verify row gone 15.2 s</sub> | ℹ️ INFO <sub>Delete: prompt + confirm + verify row gone 11.5 s</sub> |
| 3 | Row actions include "Delete"; prompt "Are you sure you want to delete this model scores and ratings attribute?" appears | — | ✅ PASS <sub>buttons: Delete / No; focused: Delete</sub> |
| 4 | Delete: service calls (in order) | — | ℹ️ INFO <sub>WebShellService:evaluateDataListSectionActions(200) → WebShellService:getPageDataListSectionAction(200) → WebShellService:recordOperationPerform(200) → WebShellService:getPage(200) → module:A6C2FFFB_2DF0_44C9_8238_2AE74443F1DE(200) → UIModelingService:closeFormSession(200) → WebShellService:getPageTab(200) → module:browser_catalogimages_blackbaud_appfx_constituent_catalog_--small_individual.png(404) → module:browser_catalogimages_blackbaud_appfx_constituent_catalog_--small_individual.png(404) → module:browser_catalogimages_blackbaud_appfx_eventmanagement_catalog_--small_fa-events.png(404) → module:browser_catalogimages_blackbaud_appfx_fundraising_catalog_--small_fa-revenue.png(404) → module:browser_catalogimages_blackbaud_appfx_marketing_catalog_--small_fa-mailings.png(404) → module:browser_catalogimages_blackbaud_appfx_constituent_catalog_--small_interactions.png(404) → module:browser_catalogimages_blackbaud_appfx_survey_catalog_--small_survey-32.png(404) → module:browser_catalogimages_blackbaud_appfx_constituent_catalog_--small_doc-summary.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_dashboard.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_print.png(404) → UIModelingService:createDataFormSession(200) → UIModelingService:createDataFormSession(200) → module:d7a0cadb-7648-4a19-90e8-ce85b4d5677a(404) → UIModelingService:GetFieldImage(200) → module:browser_htmlforms_wealthpoint_consolidatedwealthview_prospectsideprofileviewform.html(200) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_newitem.png(404) → WebShellDataListService:GET(200) → module:browser_htmlforms_wealthpoint_consolidatedwealthview_prospectsideprofileviewform.html(200) → WebShellService:evaluateDataFormSectionActions(200)</sub> |
| 5 | Delete: record operation executed → 200 | — | ✅ PASS <sub>recordOperationPerform recordOperationId=01791462-7b5f-4a4c-8c19-d818d129dd3a recordId=0d17999f-e6cb-4aef-8abd-9e51048ec90f_b07ca2a7-b9f4-41f2-81af-70cec659c7c3</sub> |
| 6 | Delete: record operation id matches the spec (01791462…) | — | ✅ PASS <sub>recordOperationPerform=01791462-7b5f-4a4c-8c19-d818d129dd3a</sub> |
| 7 | Delete: perform request | — | ℹ️ INFO <sub>2 bytes</sub> |
| 8 | Delete: perform response | — | ℹ️ INFO <sub>2 bytes</sub> |
| 9 | Delete: "CHKTEST ukjf2b edited" row is gone | — | ✅ PASS |

### Cross-UI comparison — 0 match · 1 differ · 2 info

| Aspect | Result | Detail |
|---|---|---|
| Delete: service calls | 🟠 DIFF | classic-only: — · new-UI-only (extra): WebShellService:evaluateDataListSectionActions, WebShellService:getPageDataListSectionAction, WebShellService:recordOperationPerform, WebShellService:getPage, UIModelingService:closeFormSession, WebShellService:getPageTab, UIModelingService:createDataFormSession, UIModelingService:GetFieldImage, WebShellDataListService:, WebShellService:evaluateDataFormSectionActions · common:  |
| Delete: repeated calls | ℹ️ INFO | classic repeats: 0 · new UI repeats: 1 · new UI remote-module fetches: 15 |
| Timing — Delete: prompt + confirm + verify row gone | ℹ️ INFO | classic 15.2 s · new UI 11.5 s (−3.7 s) |
