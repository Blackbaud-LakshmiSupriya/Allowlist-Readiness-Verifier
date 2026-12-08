# Checklist results — 2026-10-30 07:06

| Story | Component | Classic UI | New UI | Outcome |
|---|---|---|---|---|
| 4017421 | Action — Add (deep) | ✅ PASS | ✅ PASS | ✅ PASS |
| 4017422 | Action — Edit (deep) | ✅ PASS | ✅ PASS | ✅ PASS |
| 4017423 | Action — Delete (deep) | ✅ PASS | ✅ PASS | ✅ PASS |

## [4017421] Action — Add (deep) — ✅ PASS

- Feature: Wealth and Ratings Page — Model scores and ratings actions
- Component ID: `5faff0ee-25af-426d-9367-72872d7438ca`
- Classic UI record: Eric A. Adamson
- New UI record: Eric A. Adamson

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Wealth and Ratings Page" loads for record | ✅ PASS <sub>title="Eric A. Adamson - Wealth and Ratings - Model Scores - Blackbaud CRM"</sub> | ✅ PASS <sub>title="Eric A. Adamson - Wealth and Ratings - Blackbaud CRM"</sub> |
| 2 | Baseline: data rows before lifecycle | ℹ️ INFO <sub>0</sub> | ℹ️ INFO <sub>0</sub> |
| 3 | "Add" opens "Add a model scores and ratings attribute" | ✅ PASS <sub>observed "Add a model scores and ratings attribute"</sub> | ✅ PASS <sub>observed "Add a model scores and ratings attribute"</sub> |
| 4 | Open: service calls (in order) | ℹ️ INFO <sub>WebShellService:getPageDataListSectionAction(200) → UIModelingService:createDataFormSession(200) → htmlform:wealthpoint/consolidatedwealthview/prospectsideprofileviewform.html(200) → htmlform:constituent/common/ConstituentProfileViewForm.js(200) → htmlform:platform/attribute/attributeaddform.html(200) → UIModelingService:getFieldImage(200) → UIModelingService:getFieldImage(200) → UIModelingService:getFieldImage(200) → UIModelingService:getFieldImage(200) → WebShellService:evaluateDataFormSectionActions(200)</sub> | ℹ️ INFO <sub>WebShellService:getPageDataListSectionAction(200) → UIModelingService:createDataFormSession(200) → module:browser_htmlforms_platform_attribute_attributeaddform.html(200) → module:browser_htmlforms_platform_attribute_attributeaddform.html(200) → module:browser_htmlforms_platform_attribute_attributeaddform.html(200) → module:browser_htmlforms_platform_attribute_attributeaddform.html(200)</sub> |
| 5 | Open: WebShell section-action call carries actionId=5faff0ee… → 200 | ✅ PASS <sub>getPageDataListSectionAction contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 pageRecordId=389b82ec-c3e6-47b3-829e-11358a842137 sectionId=72c19d9c… tabId=1d27a18e…</sub> | ✅ PASS <sub>getPageDataListSectionAction contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 pageRecordId=389b82ec-c3e6-47b3-829e-11358a842137 sectionId=72c19d9c… tabId=1d27a18e…</sub> |
| 6 | Open: UIModel createDataFormSession carries dataFormInstanceId=77e2beb6… → 200 | ✅ PASS <sub>contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 recordId=—</sub> | ✅ PASS <sub>contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 recordId=—</sub> |
| 7 | Open: record ids — action call vs form session | ✅ PASS <sub>both use contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137</sub> | ✅ PASS <sub>both use contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137</sub> |
| 8 | Open: action-metadata response | ℹ️ INFO <sub>201 bytes</sub> | ℹ️ INFO <sub>201 bytes</sub> |
| 9 | Open: createDataFormSession response | ℹ️ INFO <sub>3235 bytes</sub> | ℹ️ INFO <sub>3235 bytes</sub> |
| 10 | Open: createDataFormSession request | ℹ️ INFO <sub>4 bytes</sub> | ℹ️ INFO <sub>empty body</sub> |
| 11 | Open: no duplicate service calls | ⚠️ WARN <sub>UIModelingService getFieldImage ×4 (+3 form HTML/module fetches)</sub> | ✅ PASS <sub>2 distinct service calls (+4 form HTML/module fetches)</sub> |
| 12 | Custom JS in form HTML | ℹ️ INFO <sub>none — platform/attribute/attributeaddform.html has no <script> tags</sub> | ℹ️ INFO <sub>new UI: form implemented as remote module browser_htmlforms_platform_attribute_attributeaddform.html — custom-JS scan applies to classic; parity judged in the comparison</sub> |
| 13 | Form fields (ordered) | ℹ️ INFO <sub>Category*〔combobox〕 → Value*〔textarea〕 → Start date〔date〕 → End date〔date〕 → Comment〔textarea〕</sub> | ℹ️ INFO <sub>Category*〔combobox〕 → Value*〔textarea〕 → Start date〔text〕 → End date〔text〕 → Comment〔textarea〕</sub> |
| 14 | Required markers on: Category | ✅ PASS <sub>marked required: Category, Value</sub> | ✅ PASS <sub>marked required: Category, Value</sub> |
| 15 | Empty save: rejected — dialog stays open and an error is shown | ✅ PASS <sub>Required field missing:  Category</sub> | ✅ PASS <sub>Error: Category is required. ‖ Error: Value is required.</sub> |
| 16 | Empty save: flags the required field(s) Category | ✅ PASS <sub>flagged: Category</sub> | ✅ PASS <sub>flagged: Category, Value</sub> |
| 17 | Empty save: validation messages | ℹ️ INFO <sub>Required field missing:  Category</sub> | ℹ️ INFO <sub>Error: Category is required. ‖ Error: Value is required.</sub> |
| 18 | Empty save: validation round-trip | ℹ️ INFO <sub>server-side — confirmFormSession → HTTP 400</sub> | ℹ️ INFO <sub>client-side — no confirmFormSession call issued</sub> |
| 19 | Empty save: nothing was saved | ✅ PASS <sub>no successful save call</sub> | ✅ PASS <sub>no successful save call</sub> |
| 20 | Invalid-value save: enter Category={"option":"PlannedGivingLikelihood"} | ✅ PASS | ✅ PASS |
| 21 | Invalid-value save: enter Value="CHKTEST umpov7 invalid" | ✅ PASS | — |
| 22 | Invalid-value save: enter Start date="99/99/9999" | ✅ PASS <sub>rejected on entry: ""99/99/9999" is not a valid value for Start date."</sub> | ✅ PASS |
| 23 | Invalid-value save: rejected — dialog stays open and an error is shown | ✅ PASS <sub>field-level (modal on leaving Start date): "99/99/9999" is not a valid value for Start date.</sub> | ✅ PASS <sub>Error: Start date is required. ‖ Error: Select or enter a valid date. ‖ Error: "99/99/9999" is not a valid value for Start date.</sub> |
| 24 | Invalid-value save: validation messages | ℹ️ INFO <sub>"99/99/9999" is not a valid value for Start date.</sub> | ℹ️ INFO <sub>Error: Start date is required. ‖ Error: Select or enter a valid date. ‖ Error: "99/99/9999" is not a valid value for Start date.</sub> |
| 25 | Invalid-value save: validation round-trip | ℹ️ INFO <sub>field-level — rejected on entry, before any save call</sub> | ℹ️ INFO <sub>client-side — no confirmFormSession call issued</sub> |
| 26 | Invalid-value save: nothing was saved | ✅ PASS <sub>Save not attempted — the invalid value was rejected on entry</sub> | ✅ PASS <sub>no successful save call</sub> |
| 27 | Add: keyboard focus path | ℹ️ INFO <sub>Category → Value → Start date → End date → Comment → [Save]</sub> | ℹ️ INFO <sub>Category → Value → Start date → [Open calendar for Start date] → End date → [Open calendar for End date] → Comment → [Save]</sub> |
| 28 | Add: A11y — dialog takes focus when it opens | ✅ PASS <sub>focus was inside the dialog on open</sub> | ✅ PASS <sub>focus was inside the dialog on open</sub> |
| 29 | Add: A11y — focus stays inside the dialog while filling | ✅ PASS <sub>focus never left the dialog</sub> | ✅ PASS <sub>focus never left the dialog</sub> |
| 30 | Add: A11y — form completed and saved using only the keyboard | ✅ PASS <sub>2 field(s) entered by Tab/typing, Save activated with Enter</sub> | ✅ PASS <sub>2 field(s) entered by Tab/typing, Save activated with Enter</sub> |
| 31 | Add: A11y — Tab order follows the visual field order | ✅ PASS <sub>5 controls visited in visual order</sub> | ✅ PASS <sub>5 controls visited in visual order</sub> |
| 32 | Add: Save closes the dialog | ✅ PASS | ✅ PASS |
| 33 | Add save: service calls (in order) | ℹ️ INFO <sub>UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:updateField(200) → UIModelingService:updateField(200) → UIModelingService:confirmFormSession(200) → UIModelingService:closeFormSession(200) → WebShellService:getPage(200) → htmlform:wealthpoint/consolidatedwealthview/wealthsummarytab.html(200) → htmlform:wealthpoint/givingsummarytab.html(200) → htmlform:wealthpoint/affiliationssummarytab.html(200) → UIModelingService:createDataFormSession(200) → WebShellDataListService:GET(200) → htmlform:wealthpoint/consolidatedwealthview/prospectsideprofileviewform.html(200) → UIModelingService:getFieldImage(200) → UIModelingService:getFieldImage(200) → UIModelingService:getFieldImage(200) → UIModelingService:getFieldImage(200) → WebShellService:evaluateDataFormSectionActions(200)</sub> | ℹ️ INFO <sub>UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:updateField(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:updateField(200) → UIModelingService:confirmFormSession(200) → UIModelingService:closeFormSession(200) → WebShellService:getPage(200) → module:A6C2FFFB_2DF0_44C9_8238_2AE74443F1DE(200) → UIModelingService:closeFormSession(200) → WebShellService:getPageTab(200) → module:browser_catalogimages_blackbaud_appfx_constituent_catalog_--small_individual.png(404) → module:browser_catalogimages_blackbaud_appfx_constituent_catalog_--small_individual.png(404) → module:browser_catalogimages_blackbaud_appfx_eventmanagement_catalog_--small_fa-events.png(404) → module:browser_catalogimages_blackbaud_appfx_fundraising_catalog_--small_fa-revenue.png(404) → module:browser_catalogimages_blackbaud_appfx_marketing_catalog_--small_fa-mailings.png(404) → module:browser_catalogimages_blackbaud_appfx_constituent_catalog_--small_interactions.png(404) → module:browser_catalogimages_blackbaud_appfx_survey_catalog_--small_survey-32.png(404) → module:browser_catalogimages_blackbaud_appfx_constituent_catalog_--small_doc-summary.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_dashboard.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_print.png(404) → UIModelingService:createDataFormSession(200) → UIModelingService:createDataFormSession(200) → module:browser_htmlforms_wealthpoint_consolidatedwealthview_prospectsideprofileviewform.html(200) → module:d7a0cadb-7648-4a19-90e8-ce85b4d5677a(404) → UIModelingService:GetFieldImage(200) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_newitem.png(404) → WebShellDataListService:GET(200) → module:browser_htmlforms_wealthpoint_consolidatedwealthview_prospectsideprofileviewform.html(200) → WebShellService:evaluateDataFormSectionActions(200)</sub> |
| 34 | Add: save POST (confirmFormSession) → 200 | ✅ PASS <sub>formSessionId=30f568a3… request 4 bytes, response 90 bytes</sub> | ✅ PASS <sub>formSessionId=424eaba7… request 0 bytes, response 90 bytes</sub> |
| 35 | Add save: request body | ℹ️ INFO <sub>null</sub> | ℹ️ INFO <sub>(empty)</sub> |
| 36 | Add save: response body | ℹ️ INFO <sub>{"formUpdateResult":{"modelUpdateResults":[]},"id":"4c519aaf-709c-4552-9e31-a48e04170f72"}</sub> | ℹ️ INFO <sub>{"formUpdateResult":{"modelUpdateResults":[]},"id":"e0e00143-62f6-46e4-9273-4927ae598836"}</sub> |
| 37 | Add: post-save — section data list refreshed | ✅ PASS <sub>WebShellDataListService reload HTTP 200</sub> | ✅ PASS <sub>WebShellDataListService reload HTTP 200</sub> |
| 38 | Add: row with "CHKTEST umpov7" appears; row count = 1 | ✅ PASS <sub>row: "PlannedGivingLikelihood CHKTEST umpov7 10/30/2026 Custom"</sub> | — |
| 39 | Integrity: data-row count back to baseline (only the test row was created/deleted) | ✅ PASS <sub>0 rows, no run-token rows left</sub> | ✅ PASS <sub>0 rows, no run-token rows left</sub> |
| 40 | No new console errors during the lifecycle | ✅ PASS <sub>none (2 expected 4xx entries from the rejected-save probes excluded)</sub> | ✅ PASS <sub>none (2 expected 4xx entries from the rejected-save probes excluded)</sub> |
| 41 | Timing (wall clock per phase) | ℹ️ INFO <sub>Page load + baseline 16.5 s · Add: open form + field inventory 4.4 s · Add: empty-save probe 3.1 s · Add: invalid-save probe 5.7 s · Add: re-open clean form 4.6 s · Add: keyboard fill + save + verify row 21.8 s · Integrity + console check 0.1 s · lifecycle total 79.6 s</sub> | ℹ️ INFO <sub>Page load + baseline 16.6 s · Add: open form + field inventory 5.9 s · Add: empty-save probe 3.3 s · Add: invalid-save probe 10.1 s · Add: re-open clean form 5.1 s · Add: keyboard fill + save + verify row 17.9 s · Integrity + console check 0.3 s · lifecycle total 93.2 s</sub> |
| 42 | Invalid-value save: enter Value="CHKTEST umrhn4 invalid" | — | ✅ PASS |
| 43 | Add: row with "CHKTEST umrhn4" appears; row count = 1 | — | ✅ PASS <sub>row: "PlannedGivingLikelihood CHKTEST umrhn4 10/30/2026 Custom"</sub> |

### Cross-UI comparison — 18 match · 6 differ · 18 info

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
| Open: service calls | 🟠 DIFF | classic-only: UIModelingService:getFieldImage, WebShellService:evaluateDataFormSectionActions · new-UI-only (extra): — · common: WebShellService:getPageDataListSectionAction, UIModelingService:createDataFormSession |
| Open: repeated calls | ℹ️ INFO | classic repeats: 3 · new UI repeats: 0 · new UI remote-module fetches: 4 |
| Open: getPageDataListSectionAction (5faff0ee…) ids | 🟢 MATCH | actionid, pageid, tabid, sectionid, contextrecordid, pagerecordid identical |
| Open: createDataFormSession (77e2beb6…) ids | 🟢 MATCH | dataforminstanceid, contextrecordid identical |
| Add save: service calls | 🟠 DIFF | classic-only: UIModelingService:getFieldImage · new-UI-only (extra): WebShellService:getPageTab, UIModelingService:GetFieldImage · common: UIModelingService:getFieldDataSource, UIModelingService:updateField, UIModelingService:confirmFormSession, UIModelingService:closeFormSession, WebShellService:getPage, UIModelingService:createDataFormSession, WebShellDataListService:, WebShellService:evaluateDataFormSectionActions |
| Add save: repeated calls | ℹ️ INFO | classic repeats: 27 · new UI repeats: 6 · new UI remote-module fetches: 15 |
| Add save: getFieldDataSource fields | 🟢 MATCH | same fields: attributecategoryid |
| Add save: updateField fields | 🟢 MATCH | same fields: attributecategoryid, stringvalue |
| Add save: confirmFormSession ids | 🟢 MATCH | no ids identical |
| Add save: closeFormSession ids | 🟢 MATCH | no ids identical |
| Add save: closeFormSession ids | ℹ️ INFO | new-UI-only instance:  |
| Add save: getPage ids | 🟢 MATCH | pageid, tabid, contextrecordid identical |
| Add save: createDataFormSession (c57f4a42…) ids | 🟢 MATCH | dataforminstanceid identical (recordid is each UI’s own row) |
| Add save: createDataFormSession (c57f4a42…) ids | ℹ️ INFO | new-UI-only instance: dataforminstanceid=c57f4a42… recordid=389b82ec… |
| Add save:  (d7a0cadb…) ids | 🟢 MATCH | pageid, tabid, sectionid, datalistid, pagerecordid identical (recordid is each UI’s own row) |
| Add save: evaluateDataFormSectionActions ids | 🟢 MATCH | pageid, sectionid, contextrecordid identical |
| Open: action-metadata response | 🟢 MATCH | identical after normalisation (session ids / timestamps / per-UI row ids ignored) |
| Open: createDataFormSession response | 🟢 MATCH | identical after normalisation (session ids / timestamps / per-UI row ids ignored) |
| Open: createDataFormSession request | ℹ️ INFO | not comparable (classic: ok · new UI: no JSON) |
| Add save: request body | ℹ️ INFO | not comparable (classic: ok · new UI: no JSON) |
| Add save: response body | 🟢 MATCH | identical after normalisation (session ids / timestamps / per-UI row ids ignored) |
| Custom JS → SKY UX implementation | ℹ️ INFO | classic form has no custom JS — nothing to re-implement |
| Timing — Page load + baseline | ℹ️ INFO | classic 16.5 s · new UI 16.6 s (+0.1 s) |
| Timing — Add: open form + field inventory | ℹ️ INFO | classic 4.4 s · new UI 5.9 s (+1.4 s) |
| Timing — Add: empty-save probe | ℹ️ INFO | classic 3.1 s · new UI 3.3 s (+0.2 s) |
| Timing — Add: invalid-save probe | ℹ️ INFO | classic 5.7 s · new UI 10.1 s (+4.4 s) |
| Timing — Add: re-open clean form | ℹ️ INFO | classic 4.6 s · new UI 5.1 s (+0.5 s) |
| Timing — Add: keyboard fill + save + verify row | ℹ️ INFO | classic 21.8 s · new UI 17.9 s (−3.9 s) |
| Timing — Integrity + console check | ℹ️ INFO | classic 0.1 s · new UI 0.3 s (+0.2 s) |
| Timing — lifecycle total | ℹ️ INFO | classic 79.6 s · new UI 93.2 s (+13.5 s) |
| Add: Tab stops | ℹ️ INFO | classic (6): Category → Value → Start date → End date → Comment → [Save] · new UI (8): Category → Value → Start date → [Open calendar for Start date] → End date → [Open calendar for End date] → Comment → [Save] |

## [4017422] Action — Edit (deep) — ✅ PASS

- Feature: Wealth and Ratings Page — Model scores and ratings actions
- Component ID: `8e85fb8a-0845-4a67-b1b0-8d34d16f9ee3`
- Condition: =(Fields!ATTRIBUTEKEY).Length() > 0
- Classic UI record: Eric A. Adamson
- New UI record: Eric A. Adamson

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Open: service calls (in order) | ℹ️ INFO <sub>WebShellService:getPageDataListSectionAction(200) → UIModelingService:createDataFormSession(200) → htmlform:prospectresearch/modelingandpropensity/modelscoresandratingsdetailviewform.html(200) → htmlform:platform/attribute/attributeeditform2.html(200)</sub> | ℹ️ INFO <sub>WebShellService:getPageDataListSectionAction(200) → UIModelingService:createDataFormSession(200) → module:browser_htmlforms_platform_attribute_attributeeditform2.html(200) → module:browser_htmlforms_platform_attribute_attributeeditform2.html(200) → module:browser_htmlforms_platform_attribute_attributeeditform2.html(200) → module:browser_htmlforms_platform_attribute_attributeeditform2.html(200)</sub> |
| 2 | Open: WebShell section-action call carries actionId=8e85fb8a… → 200 | ✅ PASS <sub>getPageDataListSectionAction contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 pageRecordId=389b82ec-c3e6-47b3-829e-11358a842137 sectionId=72c19d9c… tabId=1d27a18e…</sub> | ✅ PASS <sub>getPageDataListSectionAction contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 pageRecordId=389b82ec-c3e6-47b3-829e-11358a842137 sectionId=72c19d9c… tabId=1d27a18e…</sub> |
| 3 | Open: UIModel createDataFormSession carries dataFormInstanceId=06a16a9c… → 200 | ✅ PASS <sub>contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 recordId=0d17999f-e6cb-4aef-8abd-9e51048ec90f_4c519aaf-709c-4552-9e31-a48e04170f72</sub> | ✅ PASS <sub>contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 recordId=0d17999f-e6cb-4aef-8abd-9e51048ec90f_e0e00143-62f6-46e4-9273-4927ae598836</sub> |
| 4 | Open: record ids — action call vs form session | ✅ PASS <sub>both use contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137</sub> | ✅ PASS <sub>both use contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137</sub> |
| 5 | Open: action-metadata response | ℹ️ INFO <sub>289 bytes</sub> | ℹ️ INFO <sub>289 bytes</sub> |
| 6 | Open: createDataFormSession response | ℹ️ INFO <sub>2740 bytes</sub> | ℹ️ INFO <sub>2740 bytes</sub> |
| 7 | Open: createDataFormSession request | ℹ️ INFO <sub>4 bytes</sub> | ℹ️ INFO <sub>empty body</sub> |
| 8 | Open: no duplicate service calls | ✅ PASS <sub>2 distinct service calls (+2 form HTML/module fetches)</sub> | ✅ PASS <sub>2 distinct service calls (+4 form HTML/module fetches)</sub> |
| 9 | Row actions on the created "PlannedGivingLikelihood" row include "Edit"; it opens "Edit a model scores and ratings attribute" | ✅ PASS <sub>observed "Edit a model scores and ratings attribute"</sub> | ✅ PASS <sub>observed "Edit a model scores and ratings attribute"</sub> |
| 10 | Custom JS in form HTML | ℹ️ INFO <sub>none — platform/attribute/attributeeditform2.html has no <script> tags</sub> | ℹ️ INFO <sub>new UI: form implemented as remote module browser_htmlforms_platform_attribute_attributeeditform2.html — custom-JS scan applies to classic; parity judged in the comparison</sub> |
| 11 | Form fields (ordered) | ℹ️ INFO <sub>Value〔text〕 → Start date〔date〕 → End date〔date〕 → Comment〔textarea〕</sub> | ℹ️ INFO <sub>Value*〔text〕 → Start date〔text〕 → End date〔text〕 → Comment〔textarea〕</sub> |
| 12 | Edit form is pre-filled with the values saved by Add (round-trip) | ✅ PASS <sub>Value="CHKTEST umpov7"</sub> | ✅ PASS <sub>Value="CHKTEST umrhn4"</sub> |
| 13 | Edit: keyboard focus path | ℹ️ INFO <sub>Value → Start date → End date → Comment → [Save]</sub> | ℹ️ INFO <sub>Value → Start date → [Open calendar for Start date] → End date → [Open calendar for End date] → Comment → Value → Start date → [Open calendar for Start date] → End date → [Open calendar for End date] → Comment → [Save]</sub> |
| 14 | Edit: A11y — dialog takes focus when it opens | ⚠️ WARN <sub>focus stayed on the page behind the dialog — 3 Tab press(es) needed to reach it</sub> | ✅ PASS <sub>focus was inside the dialog on open</sub> |
| 15 | Edit: A11y — focus stays inside the dialog while filling | ✅ PASS <sub>focus never left the dialog</sub> | ✅ PASS <sub>focus never left the dialog</sub> |
| 16 | Edit: A11y — form completed and saved using only the keyboard | ✅ PASS <sub>1 field(s) entered by Tab/typing, Save activated with Enter</sub> | ✅ PASS <sub>1 field(s) entered by Tab/typing, Save activated with Enter</sub> |
| 17 | Edit: A11y — Tab order follows the visual field order | ✅ PASS <sub>4 controls visited in visual order</sub> | ✅ PASS <sub>4 controls visited in visual order</sub> |
| 18 | Edit: Save closes the dialog | ✅ PASS | ✅ PASS |
| 19 | Edit save: service calls (in order) | ℹ️ INFO <sub>UIModelingService:updateField(200) → UIModelingService:confirmFormSession(200) → UIModelingService:closeFormSession(200) → UIModelingService:closeFormSession(200) → WebShellService:getPage(200) → htmlform:wealthpoint/consolidatedwealthview/wealthsummarytab.html(200) → htmlform:wealthpoint/givingsummarytab.html(200) → htmlform:wealthpoint/affiliationssummarytab.html(200) → UIModelingService:createDataFormSession(200) → WebShellDataListService:GET(200) → htmlform:wealthpoint/consolidatedwealthview/prospectsideprofileviewform.html(200) → UIModelingService:getFieldImage(200) → UIModelingService:getFieldImage(200) → UIModelingService:getFieldImage(200) → UIModelingService:getFieldImage(200) → WebShellService:evaluateDataFormSectionActions(200)</sub> | ℹ️ INFO <sub>UIModelingService:updateField(200) → UIModelingService:confirmFormSession(200) → UIModelingService:closeFormSession(200) → WebShellService:getPage(200) → module:A6C2FFFB_2DF0_44C9_8238_2AE74443F1DE(200) → UIModelingService:closeFormSession(200) → WebShellService:getPageTab(200) → module:browser_catalogimages_blackbaud_appfx_constituent_catalog_--small_individual.png(404) → module:browser_catalogimages_blackbaud_appfx_constituent_catalog_--small_individual.png(404) → module:browser_catalogimages_blackbaud_appfx_eventmanagement_catalog_--small_fa-events.png(404) → module:browser_catalogimages_blackbaud_appfx_fundraising_catalog_--small_fa-revenue.png(404) → module:browser_catalogimages_blackbaud_appfx_marketing_catalog_--small_fa-mailings.png(404) → module:browser_catalogimages_blackbaud_appfx_constituent_catalog_--small_interactions.png(404) → module:browser_catalogimages_blackbaud_appfx_survey_catalog_--small_survey-32.png(404) → module:browser_catalogimages_blackbaud_appfx_constituent_catalog_--small_doc-summary.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_dashboard.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_print.png(404) → UIModelingService:createDataFormSession(200) → UIModelingService:createDataFormSession(200) → module:d7a0cadb-7648-4a19-90e8-ce85b4d5677a(404) → module:browser_htmlforms_wealthpoint_consolidatedwealthview_prospectsideprofileviewform.html(200) → UIModelingService:GetFieldImage(200) → module:browser_htmlforms_wealthpoint_consolidatedwealthview_prospectsideprofileviewform.html(200) → WebShellService:evaluateDataFormSectionActions(200) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_newitem.png(404) → WebShellDataListService:GET(200)</sub> |
| 20 | Edit: save POST (confirmFormSession) → 200 | ✅ PASS <sub>formSessionId=2e911c8c… request 4 bytes, response 127 bytes</sub> | ✅ PASS <sub>formSessionId=ec4542b8… request 0 bytes, response 127 bytes</sub> |
| 21 | Edit save: request body | ℹ️ INFO <sub>null</sub> | ℹ️ INFO <sub>(empty)</sub> |
| 22 | Edit save: response body | ℹ️ INFO <sub>{"formUpdateResult":{"modelUpdateResults":[]},"id":"0d17999f-e6cb-4aef-8abd-9e51048ec90f_4c519aaf-709c-4552-9e31-a48e04170f72"}</sub> | ℹ️ INFO <sub>{"formUpdateResult":{"modelUpdateResults":[]},"id":"0d17999f-e6cb-4aef-8abd-9e51048ec90f_e0e00143-62f6-46e4-9273-4927ae598836"}</sub> |
| 23 | Edit: post-save — section data list refreshed | ✅ PASS <sub>WebShellDataListService reload HTTP 200</sub> | ✅ PASS <sub>WebShellDataListService reload HTTP 200</sub> |
| 24 | Edit: row with "CHKTEST umpov7 edited" appears; row count = 1 | ✅ PASS <sub>row: "PlannedGivingLikelihood CHKTEST umpov7 edited 10/30/2026 Custom"</sub> | — |
| 25 | Timing (wall clock per phase) | ℹ️ INFO <sub>Edit: open form + inventory + pre-fill check 4.6 s · Edit: keyboard fill + save + verify row 9.7 s</sub> | ℹ️ INFO <sub>Edit: open form + inventory + pre-fill check 6.9 s · Edit: keyboard fill + save + verify row 18.7 s</sub> |
| 26 | Edit: row with "CHKTEST umrhn4 edited" appears; row count = 1 | — | ✅ PASS <sub>row: "PlannedGivingLikelihood CHKTEST umrhn4 edited 10/30/2026 Custom"</sub> |

### Cross-UI comparison — 17 match · 3 differ · 10 info

| Aspect | Result | Detail |
|---|---|---|
| Field count | 🟢 MATCH | classic 4 · new UI 4 |
| Field set | 🟢 MATCH | 4 labels identical |
| Field order (common fields) | 🟢 MATCH | 4 common fields in the same order |
| Required markers | 🟠 DIFF | classic: none · new UI: Value |
| Control types (common fields) | 🟠 DIFF | Start date: date → text, End date: date → text |
| Open: service calls | 🟢 MATCH | same 2 call type(s): WebShellService:getPageDataListSectionAction, UIModelingService:createDataFormSession |
| Open: repeated calls | ℹ️ INFO | classic repeats: 0 · new UI repeats: 0 · new UI remote-module fetches: 4 |
| Open: getPageDataListSectionAction (8e85fb8a…) ids | 🟢 MATCH | actionid, pageid, tabid, sectionid, contextrecordid, pagerecordid identical |
| Open: createDataFormSession (06a16a9c…) ids | 🟢 MATCH | dataforminstanceid, contextrecordid identical (recordid is each UI’s own row) |
| Edit save: service calls | 🟠 DIFF | classic-only: UIModelingService:getFieldImage · new-UI-only (extra): WebShellService:getPageTab, UIModelingService:GetFieldImage · common: UIModelingService:updateField, UIModelingService:confirmFormSession, UIModelingService:closeFormSession, WebShellService:getPage, UIModelingService:createDataFormSession, WebShellDataListService:, WebShellService:evaluateDataFormSectionActions |
| Edit save: repeated calls | ℹ️ INFO | classic repeats: 4 · new UI repeats: 2 · new UI remote-module fetches: 15 |
| Edit save: updateField fields | 🟢 MATCH | same fields: stringvalue |
| Edit save: confirmFormSession ids | 🟢 MATCH | no ids identical |
| Edit save: closeFormSession ids | 🟢 MATCH | no ids identical |
| Edit save: closeFormSession ids | 🟢 MATCH | no ids identical |
| Edit save: closeFormSession ids | ℹ️ INFO | new-UI-only instance:  |
| Edit save: getPage ids | 🟢 MATCH | pageid, tabid, contextrecordid identical |
| Edit save: createDataFormSession (c57f4a42…) ids | 🟢 MATCH | dataforminstanceid identical (recordid is each UI’s own row) |
| Edit save: createDataFormSession (c57f4a42…) ids | ℹ️ INFO | new-UI-only instance: dataforminstanceid=c57f4a42… recordid=389b82ec… |
| Edit save:  (d7a0cadb…) ids | 🟢 MATCH | pageid, tabid, sectionid, datalistid, pagerecordid identical (recordid is each UI’s own row) |
| Edit save: evaluateDataFormSectionActions ids | 🟢 MATCH | pageid, sectionid, contextrecordid identical |
| Open: action-metadata response | 🟢 MATCH | identical after normalisation (session ids / timestamps / per-UI row ids ignored) |
| Open: createDataFormSession response | 🟢 MATCH | identical after normalisation (session ids / timestamps / per-UI row ids ignored) |
| Open: createDataFormSession request | ℹ️ INFO | not comparable (classic: ok · new UI: no JSON) |
| Edit save: request body | ℹ️ INFO | not comparable (classic: ok · new UI: no JSON) |
| Edit save: response body | 🟢 MATCH | identical after normalisation (session ids / timestamps / per-UI row ids ignored) |
| Custom JS → SKY UX implementation | ℹ️ INFO | classic form has no custom JS — nothing to re-implement |
| Timing — Edit: open form + inventory + pre-fill check | ℹ️ INFO | classic 4.6 s · new UI 6.9 s (+2.3 s) |
| Timing — Edit: keyboard fill + save + verify row | ℹ️ INFO | classic 9.7 s · new UI 18.7 s (+9.0 s) |
| Edit: Tab stops | ℹ️ INFO | classic (5): Value → Start date → End date → Comment → [Save] · new UI (13): Value → Start date → [Open calendar for Start date] → End date → [Open calendar for End date] → Comment → Value → Start date → [Open calendar for Start date] → End date → [Open calendar for End date] → Comment → [Save] |

## [4017423] Action — Delete (deep) — ✅ PASS

- Feature: Wealth and Ratings Page — Model scores and ratings actions
- Component ID: `6eecafa3-428c-4ddc-804a-93f3ecfe74ec`
- Condition: =(Fields!ATTRIBUTEKEY).Length() > 0
- Classic UI record: Eric A. Adamson
- New UI record: Eric A. Adamson

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Row actions include "Delete"; prompt "Are you sure you want to delete this model scores and ratings attribute?" appears | ✅ PASS <sub>buttons: Yes / No; focused: No</sub> | ✅ PASS <sub>buttons: Delete / No; focused: Delete</sub> |
| 2 | Delete: service calls (in order) | ℹ️ INFO <sub>UIModelingService:createDataFormSession(200) → WebShellService:evaluateDataListSectionActions(200) → htmlform:prospectresearch/modelingandpropensity/modelscoresandratingsdetailviewform.html(200) → WebShellService:getPageDataListSectionAction(200) → WebShellService:recordOperationPerform(200) → UIModelingService:closeFormSession(200) → UIModelingService:closeFormSession(200) → WebShellService:getPage(200) → htmlform:wealthpoint/consolidatedwealthview/wealthsummarytab.html(200) → htmlform:wealthpoint/givingsummarytab.html(200) → htmlform:wealthpoint/affiliationssummarytab.html(200) → UIModelingService:createDataFormSession(200) → WebShellDataListService:GET(200) → htmlform:wealthpoint/consolidatedwealthview/prospectsideprofileviewform.html(200) → UIModelingService:getFieldImage(200) → UIModelingService:getFieldImage(200) → UIModelingService:getFieldImage(200) → UIModelingService:getFieldImage(200) → WebShellService:evaluateDataFormSectionActions(200)</sub> | ℹ️ INFO <sub>WebShellService:evaluateDataListSectionActions(200) → WebShellService:getPageDataListSectionAction(200) → WebShellService:recordOperationPerform(200) → WebShellService:getPage(200) → module:A6C2FFFB_2DF0_44C9_8238_2AE74443F1DE(200) → UIModelingService:closeFormSession(200) → WebShellService:getPageTab(200) → module:browser_catalogimages_blackbaud_appfx_constituent_catalog_--small_individual.png(404) → module:browser_catalogimages_blackbaud_appfx_constituent_catalog_--small_individual.png(404) → module:browser_catalogimages_blackbaud_appfx_eventmanagement_catalog_--small_fa-events.png(404) → module:browser_catalogimages_blackbaud_appfx_fundraising_catalog_--small_fa-revenue.png(404) → module:browser_catalogimages_blackbaud_appfx_marketing_catalog_--small_fa-mailings.png(404) → module:browser_catalogimages_blackbaud_appfx_constituent_catalog_--small_interactions.png(404) → module:browser_catalogimages_blackbaud_appfx_survey_catalog_--small_survey-32.png(404) → module:browser_catalogimages_blackbaud_appfx_constituent_catalog_--small_doc-summary.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_dashboard.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_print.png(404) → UIModelingService:createDataFormSession(200) → UIModelingService:createDataFormSession(200) → module:d7a0cadb-7648-4a19-90e8-ce85b4d5677a(404) → module:browser_htmlforms_wealthpoint_consolidatedwealthview_prospectsideprofileviewform.html(200) → UIModelingService:GetFieldImage(200) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_newitem.png(404) → WebShellDataListService:GET(200) → module:browser_htmlforms_wealthpoint_consolidatedwealthview_prospectsideprofileviewform.html(200) → WebShellService:evaluateDataFormSectionActions(200)</sub> |
| 3 | Delete: record operation executed → 200 | ✅ PASS <sub>recordOperationPerform recordOperationId=01791462-7b5f-4a4c-8c19-d818d129dd3a recordId=0d17999f-e6cb-4aef-8abd-9e51048ec90f_4c519aaf-709c-4552-9e31-a48e04170f72</sub> | ✅ PASS <sub>recordOperationPerform recordOperationId=01791462-7b5f-4a4c-8c19-d818d129dd3a recordId=0d17999f-e6cb-4aef-8abd-9e51048ec90f_e0e00143-62f6-46e4-9273-4927ae598836</sub> |
| 4 | Delete: record operation id matches the spec (01791462…) | ✅ PASS <sub>recordOperationPerform=01791462-7b5f-4a4c-8c19-d818d129dd3a</sub> | ✅ PASS <sub>recordOperationPerform=01791462-7b5f-4a4c-8c19-d818d129dd3a</sub> |
| 5 | Delete: perform request | ℹ️ INFO <sub>4 bytes</sub> | ℹ️ INFO <sub>2 bytes</sub> |
| 6 | Delete: perform response | ℹ️ INFO <sub>2 bytes</sub> | ℹ️ INFO <sub>2 bytes</sub> |
| 7 | Delete: "CHKTEST umpov7 edited" row is gone | ✅ PASS | — |
| 8 | Timing (wall clock per phase) | ℹ️ INFO <sub>Delete: prompt + confirm + verify row gone 9.1 s</sub> | ℹ️ INFO <sub>Delete: prompt + confirm + verify row gone 8.3 s</sub> |
| 9 | Delete: "CHKTEST umrhn4 edited" row is gone | — | ✅ PASS |

### Cross-UI comparison — 11 match · 1 differ · 4 info

| Aspect | Result | Detail |
|---|---|---|
| Delete: service calls | 🟠 DIFF | classic-only: UIModelingService:getFieldImage · new-UI-only (extra): WebShellService:getPageTab, UIModelingService:GetFieldImage · common: UIModelingService:createDataFormSession, WebShellService:evaluateDataListSectionActions, WebShellService:getPageDataListSectionAction, WebShellService:recordOperationPerform, UIModelingService:closeFormSession, WebShellService:getPage, WebShellDataListService:, WebShellService:evaluateDataFormSectionActions |
| Delete: repeated calls | ℹ️ INFO | classic repeats: 5 · new UI repeats: 1 · new UI remote-module fetches: 15 |
| Delete: createDataFormSession (f112c1dd…) ids | ℹ️ INFO | classic-only instance: dataforminstanceid=f112c1dd… recordid=00000000… |
| Delete: createDataFormSession (c57f4a42…) ids | 🟢 MATCH | dataforminstanceid identical (recordid is each UI’s own row) |
| Delete: createDataFormSession (c57f4a42…) ids | ℹ️ INFO | new-UI-only instance: dataforminstanceid=c57f4a42… recordid=389b82ec… |
| Delete: evaluateDataListSectionActions ids | 🟢 MATCH | pageid, tabid, sectionid, contextrecordid, pagerecordid identical |
| Delete: getPageDataListSectionAction (6eecafa3…) ids | 🟢 MATCH | actionid, pageid, tabid, sectionid, contextrecordid, pagerecordid identical |
| Delete: recordOperationPerform (01791462…) ids | 🟢 MATCH | recordoperationid identical (recordid is each UI’s own row) |
| Delete: closeFormSession ids | 🟢 MATCH | no ids identical |
| Delete: closeFormSession ids | 🟢 MATCH | no ids identical |
| Delete: getPage ids | 🟢 MATCH | pageid, tabid, contextrecordid identical |
| Delete:  (d7a0cadb…) ids | 🟢 MATCH | pageid, tabid, sectionid, datalistid, pagerecordid identical (recordid is each UI’s own row) |
| Delete: evaluateDataFormSectionActions ids | 🟢 MATCH | pageid, sectionid, contextrecordid identical |
| Delete: perform request | 🟢 MATCH | both empty |
| Delete: perform response | 🟢 MATCH | both empty |
| Timing — Delete: prompt + confirm + verify row gone | ℹ️ INFO | classic 9.1 s · new UI 8.3 s (−0.8 s) |
