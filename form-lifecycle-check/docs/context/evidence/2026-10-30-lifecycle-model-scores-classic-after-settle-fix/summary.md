# Checklist results — 2026-10-30 06:11

| Story | Component | Classic UI | New UI | Outcome |
|---|---|---|---|---|
| 4017421 | Action — Add (deep) | ✅ PASS | — | ✅ PASS |
| 4017422 | Action — Edit (deep) | ✅ PASS | — | ✅ PASS |
| 4017423 | Action — Delete (deep) | ✅ PASS | — | ✅ PASS |

## [4017421] Action — Add (deep) — ✅ PASS

- Feature: Wealth and Ratings Page — Model scores and ratings actions
- Component ID: `5faff0ee-25af-426d-9367-72872d7438ca`
- Classic UI record: Eric A. Adamson

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Wealth and Ratings Page" loads for record | ✅ PASS <sub>title="Eric A. Adamson - Wealth and Ratings - Model Scores - Blackbaud CRM"</sub> | — |
| 2 | Baseline: data rows before lifecycle | ℹ️ INFO <sub>0</sub> | — |
| 3 | "Add" opens "Add a model scores and ratings attribute" | ✅ PASS <sub>observed "Add a model scores and ratings attribute"</sub> | — |
| 4 | Open: service calls (in order) | ℹ️ INFO <sub>WebShellService:getPageDataListSectionAction(200) → UIModelingService:createDataFormSession(200) → htmlform:platform/attribute/attributeaddform.html(200)</sub> | — |
| 5 | Open: WebShell section-action call carries actionId=5faff0ee… → 200 | ✅ PASS <sub>getPageDataListSectionAction contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 pageRecordId=389b82ec-c3e6-47b3-829e-11358a842137 sectionId=72c19d9c… tabId=1d27a18e…</sub> | — |
| 6 | Open: UIModel createDataFormSession carries dataFormInstanceId=77e2beb6… → 200 | ✅ PASS <sub>contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 recordId=—</sub> | — |
| 7 | Open: record ids — action call vs form session | ✅ PASS <sub>both use contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137</sub> | — |
| 8 | Open: action-metadata response | ℹ️ INFO <sub>201 bytes</sub> | — |
| 9 | Open: createDataFormSession response | ℹ️ INFO <sub>3235 bytes</sub> | — |
| 10 | Open: createDataFormSession request | ℹ️ INFO <sub>4 bytes</sub> | — |
| 11 | Open: no duplicate service calls | ✅ PASS <sub>2 distinct service calls (+1 form HTML/module fetch)</sub> | — |
| 12 | Custom JS in form HTML | ℹ️ INFO <sub>none — platform/attribute/attributeaddform.html has no <script> tags</sub> | — |
| 13 | Form fields (ordered) | ℹ️ INFO <sub>Category*〔combobox〕 → Value*〔textarea〕 → Start date〔date〕 → End date〔date〕 → Comment〔textarea〕</sub> | — |
| 14 | Required markers on: Category | ✅ PASS <sub>marked required: Category, Value</sub> | — |
| 15 | Empty save: rejected — dialog stays open and an error is shown | ✅ PASS <sub>Required field missing:  Category</sub> | — |
| 16 | Empty save: flags the required field(s) Category | ✅ PASS <sub>flagged: Category</sub> | — |
| 17 | Empty save: validation messages | ℹ️ INFO <sub>Required field missing:  Category</sub> | — |
| 18 | Empty save: validation round-trip | ℹ️ INFO <sub>server-side — confirmFormSession → HTTP 400</sub> | — |
| 19 | Empty save: nothing was saved | ✅ PASS <sub>no successful save call</sub> | — |
| 20 | Invalid-value save: enter Category={"option":"PlannedGivingLikelihood"} | ✅ PASS | — |
| 21 | Invalid-value save: enter Value="CHKTEST ukrg5q invalid" | ✅ PASS | — |
| 22 | Invalid-value save: enter Start date="99/99/9999" | ✅ PASS <sub>rejected on entry: ""99/99/9999" is not a valid value for Start date."</sub> | — |
| 23 | Invalid-value save: rejected — dialog stays open and an error is shown | ✅ PASS <sub>field-level (modal on leaving Start date): "99/99/9999" is not a valid value for Start date.</sub> | — |
| 24 | Invalid-value save: validation messages | ℹ️ INFO <sub>"99/99/9999" is not a valid value for Start date.</sub> | — |
| 25 | Invalid-value save: validation round-trip | ℹ️ INFO <sub>field-level — rejected on entry, before any save call</sub> | — |
| 26 | Invalid-value save: nothing was saved | ✅ PASS <sub>Save not attempted — the invalid value was rejected on entry</sub> | — |
| 27 | Add: keyboard focus path | ℹ️ INFO <sub>Category → (focus → body) → Start date → (Shift+Tab) → Value → Start date → End date → Comment → [Save]</sub> | — |
| 28 | Add: A11y — dialog takes focus when it opens | ✅ PASS <sub>focus was inside the dialog on open</sub> | — |
| 29 | Add: A11y — focus stays inside the dialog while filling | ⚠️ WARN <sub>focus dropped to <body> after Category — a keyboard user must press Tab to get back in</sub> | — |
| 30 | Add: A11y — form completed and saved using only the keyboard | ✅ PASS <sub>2 field(s) entered by Tab/typing, Save activated with Enter</sub> | — |
| 31 | Add: A11y — Tab order follows the visual field order | ⚠️ WARN <sub>visited: Category → Start date → Value → End date → Comment vs visual: Category → Value → Start date → End date → Comment</sub> | — |
| 32 | Add: Save closes the dialog | ✅ PASS | — |
| 33 | Add save: service calls (in order) | ℹ️ INFO <sub>UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:updateField(200) → UIModelingService:updateField(200) → UIModelingService:confirmFormSession(200) → UIModelingService:closeFormSession(200) → WebShellService:getPage(200) → htmlform:wealthpoint/consolidatedwealthview/wealthsummarytab.html(200) → htmlform:wealthpoint/givingsummarytab.html(200) → htmlform:wealthpoint/affiliationssummarytab.html(200) → UIModelingService:createDataFormSession(200) → WebShellDataListService:GET(200) → htmlform:wealthpoint/consolidatedwealthview/prospectsideprofileviewform.html(200) → UIModelingService:getFieldImage(200) → UIModelingService:getFieldImage(200) → UIModelingService:getFieldImage(200) → UIModelingService:getFieldImage(200) → WebShellService:evaluateDataFormSectionActions(200)</sub> | — |
| 34 | Add: save POST (confirmFormSession) → 200 | ✅ PASS <sub>formSessionId=1e2a2b94… request 4 bytes, response 90 bytes</sub> | — |
| 35 | Add save: request body | ℹ️ INFO <sub>null</sub> | — |
| 36 | Add save: response body | ℹ️ INFO <sub>{"formUpdateResult":{"modelUpdateResults":[]},"id":"779eefa8-57bd-4041-aae5-f045d61f620d"}</sub> | — |
| 37 | Add: post-save — section data list refreshed | ✅ PASS <sub>WebShellDataListService reload HTTP 200</sub> | — |
| 38 | Add: row with "CHKTEST ukrg5q" appears; row count = 1 | ✅ PASS <sub>row: "PlannedGivingLikelihood CHKTEST ukrg5q 10/30/2026 Custom"</sub> | — |
| 39 | Integrity: data-row count back to baseline (only the test row was created/deleted) | ✅ PASS <sub>0 rows, no run-token rows left</sub> | — |
| 40 | No new console errors during the lifecycle | ✅ PASS <sub>none (2 expected 4xx entries from the rejected-save probes excluded)</sub> | — |
| 41 | Timing (wall clock per phase) | ℹ️ INFO <sub>Page load + baseline 52.6 s · Add: open form + field inventory 4.8 s · Add: empty-save probe 6.7 s · Add: invalid-save probe 6.6 s · Add: re-open clean form 5.3 s · Add: keyboard fill + save + verify row 17.3 s · Integrity + console check 0.2 s · lifecycle total 114.6 s</sub> | — |

## [4017422] Action — Edit (deep) — ✅ PASS

- Feature: Wealth and Ratings Page — Model scores and ratings actions
- Component ID: `8e85fb8a-0845-4a67-b1b0-8d34d16f9ee3`
- Condition: =(Fields!ATTRIBUTEKEY).Length() > 0
- Classic UI record: Eric A. Adamson

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Open: service calls (in order) | ℹ️ INFO <sub>WebShellService:getPageDataListSectionAction(200) → UIModelingService:createDataFormSession(200) → htmlform:prospectresearch/modelingandpropensity/modelscoresandratingsdetailviewform.html(200) → htmlform:platform/attribute/attributeeditform2.html(200)</sub> | — |
| 2 | Open: WebShell section-action call carries actionId=8e85fb8a… → 200 | ✅ PASS <sub>getPageDataListSectionAction contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 pageRecordId=389b82ec-c3e6-47b3-829e-11358a842137 sectionId=72c19d9c… tabId=1d27a18e…</sub> | — |
| 3 | Open: UIModel createDataFormSession carries dataFormInstanceId=06a16a9c… → 200 | ✅ PASS <sub>contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 recordId=0d17999f-e6cb-4aef-8abd-9e51048ec90f_779eefa8-57bd-4041-aae5-f045d61f620d</sub> | — |
| 4 | Open: record ids — action call vs form session | ✅ PASS <sub>both use contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137</sub> | — |
| 5 | Open: action-metadata response | ℹ️ INFO <sub>289 bytes</sub> | — |
| 6 | Open: createDataFormSession response | ℹ️ INFO <sub>2740 bytes</sub> | — |
| 7 | Open: createDataFormSession request | ℹ️ INFO <sub>4 bytes</sub> | — |
| 8 | Open: no duplicate service calls | ✅ PASS <sub>2 distinct service calls (+2 form HTML/module fetches)</sub> | — |
| 9 | Row actions on the created "PlannedGivingLikelihood" row include "Edit"; it opens "Edit a model scores and ratings attribute" | ✅ PASS <sub>observed "Edit a model scores and ratings attribute"</sub> | — |
| 10 | Custom JS in form HTML | ℹ️ INFO <sub>none — platform/attribute/attributeeditform2.html has no <script> tags</sub> | — |
| 11 | Form fields (ordered) | ℹ️ INFO <sub>Value〔text〕 → Start date〔date〕 → End date〔date〕 → Comment〔textarea〕</sub> | — |
| 12 | Edit form is pre-filled with the values saved by Add (round-trip) | ✅ PASS <sub>Value="CHKTEST ukrg5q"</sub> | — |
| 13 | Edit: keyboard focus path | ℹ️ INFO <sub>Value → Start date → End date → Comment → [Save]</sub> | — |
| 14 | Edit: A11y — dialog takes focus when it opens | ⚠️ WARN <sub>focus stayed on the page behind the dialog — 3 Tab press(es) needed to reach it</sub> | — |
| 15 | Edit: A11y — focus stays inside the dialog while filling | ✅ PASS <sub>focus never left the dialog</sub> | — |
| 16 | Edit: A11y — form completed and saved using only the keyboard | ✅ PASS <sub>1 field(s) entered by Tab/typing, Save activated with Enter</sub> | — |
| 17 | Edit: A11y — Tab order follows the visual field order | ✅ PASS <sub>4 controls visited in visual order</sub> | — |
| 18 | Edit: Save closes the dialog | ✅ PASS | — |
| 19 | Edit save: service calls (in order) | ℹ️ INFO <sub>UIModelingService:updateField(200) → UIModelingService:confirmFormSession(200) → UIModelingService:closeFormSession(200) → UIModelingService:closeFormSession(200) → WebShellService:getPage(200) → htmlform:wealthpoint/consolidatedwealthview/wealthsummarytab.html(200) → htmlform:wealthpoint/givingsummarytab.html(200) → htmlform:wealthpoint/affiliationssummarytab.html(200) → UIModelingService:createDataFormSession(200) → WebShellDataListService:GET(200) → htmlform:wealthpoint/consolidatedwealthview/prospectsideprofileviewform.html(200) → UIModelingService:getFieldImage(200) → UIModelingService:getFieldImage(200) → UIModelingService:getFieldImage(200) → UIModelingService:getFieldImage(200) → WebShellService:evaluateDataFormSectionActions(200)</sub> | — |
| 20 | Edit: save POST (confirmFormSession) → 200 | ✅ PASS <sub>formSessionId=80a84097… request 4 bytes, response 127 bytes</sub> | — |
| 21 | Edit save: request body | ℹ️ INFO <sub>null</sub> | — |
| 22 | Edit save: response body | ℹ️ INFO <sub>{"formUpdateResult":{"modelUpdateResults":[]},"id":"0d17999f-e6cb-4aef-8abd-9e51048ec90f_779eefa8-57bd-4041-aae5-f045d61f620d"}</sub> | — |
| 23 | Edit: post-save — section data list refreshed | ✅ PASS <sub>WebShellDataListService reload HTTP 200</sub> | — |
| 24 | Edit: row with "CHKTEST ukrg5q edited" appears; row count = 1 | ✅ PASS <sub>row: "PlannedGivingLikelihood CHKTEST ukrg5q edited 10/30/2026 Custom"</sub> | — |
| 25 | Timing (wall clock per phase) | ℹ️ INFO <sub>Edit: open form + inventory + pre-fill check 4.6 s · Edit: keyboard fill + save + verify row 9.8 s</sub> | — |

## [4017423] Action — Delete (deep) — ✅ PASS

- Feature: Wealth and Ratings Page — Model scores and ratings actions
- Component ID: `6eecafa3-428c-4ddc-804a-93f3ecfe74ec`
- Condition: =(Fields!ATTRIBUTEKEY).Length() > 0
- Classic UI record: Eric A. Adamson

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Row actions include "Delete"; prompt "Are you sure you want to delete this model scores and ratings attribute?" appears | ✅ PASS <sub>buttons: Yes / No; focused: No</sub> | — |
| 2 | Delete: service calls (in order) | ℹ️ INFO <sub>UIModelingService:createDataFormSession(200) → WebShellService:evaluateDataListSectionActions(200) → htmlform:prospectresearch/modelingandpropensity/modelscoresandratingsdetailviewform.html(200) → WebShellService:getPageDataListSectionAction(200) → WebShellService:recordOperationPerform(200) → UIModelingService:closeFormSession(200) → UIModelingService:closeFormSession(200) → WebShellService:getPage(200) → htmlform:wealthpoint/consolidatedwealthview/wealthsummarytab.html(200) → htmlform:wealthpoint/givingsummarytab.html(200) → htmlform:wealthpoint/affiliationssummarytab.html(200) → UIModelingService:createDataFormSession(200) → WebShellDataListService:GET(200) → htmlform:wealthpoint/consolidatedwealthview/prospectsideprofileviewform.html(200) → UIModelingService:getFieldImage(200) → UIModelingService:getFieldImage(200) → UIModelingService:getFieldImage(200) → UIModelingService:getFieldImage(200) → WebShellService:evaluateDataFormSectionActions(200)</sub> | — |
| 3 | Delete: record operation executed → 200 | ✅ PASS <sub>recordOperationPerform recordOperationId=01791462-7b5f-4a4c-8c19-d818d129dd3a recordId=0d17999f-e6cb-4aef-8abd-9e51048ec90f_779eefa8-57bd-4041-aae5-f045d61f620d</sub> | — |
| 4 | Delete: record operation id matches the spec (01791462…) | ✅ PASS <sub>recordOperationPerform=01791462-7b5f-4a4c-8c19-d818d129dd3a</sub> | — |
| 5 | Delete: perform request | ℹ️ INFO <sub>4 bytes</sub> | — |
| 6 | Delete: perform response | ℹ️ INFO <sub>2 bytes</sub> | — |
| 7 | Delete: "CHKTEST ukrg5q edited" row is gone | ✅ PASS | — |
| 8 | Timing (wall clock per phase) | ℹ️ INFO <sub>Delete: prompt + confirm + verify row gone 6.7 s</sub> | — |
