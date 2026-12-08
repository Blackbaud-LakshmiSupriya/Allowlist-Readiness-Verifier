# Checklist results — 2026-10-28 12:18

| Story | Component | Classic UI | New UI | Outcome |
|---|---|---|---|---|
| 4042041 | Action — Add > Email address (deep) | ✅ PASS | ✅ PASS | ✅ PASS |
| 4042044 | Action — Edit email address (deep) | ✅ PASS | ✅ PASS | ✅ PASS |
| 4042047 | Action — Delete email address (deep) | ✅ PASS | ✅ PASS | ✅ PASS |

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
| 12 | Custom JS in form HTML | ℹ️ INFO <sub>none — constituent/emailaddressaddform.html has no <script> tags</sub> | ℹ️ INFO <sub>new UI: form implemented as remote module browser_htmlforms_constituent_emailaddressaddform.html — custom-JS scan applies to classic; parity judged in the comparison</sub> |
| 13 | Form fields (ordered) | ℹ️ INFO <sub>Type〔combobox〕 → Email address*〔text〕 → Start date〔date〕 → Set as primary email address〔checkbox〕 → Do not send email to this address〔checkbox〕 → Reason〔combobox〕 → This email is confidential〔checkbox〕 → Copy email address to household and members〔checkbox〕 → Information source〔combobox〕 → Comments〔text〕</sub> | ℹ️ INFO <sub>Type〔combobox〕 → Email address*〔text〕 → Start date〔text〕 → Set as primary email address〔checkbox〕 → This email is confidential〔checkbox〕 → Do not send email to this address〔checkbox〕 → Reason〔combobox〕 → Copy email address to household and members〔checkbox〕 → Information source〔combobox〕 → Comments〔textarea〕</sub> |
| 14 | Required markers on: Email address | ✅ PASS <sub>marked required: Email address</sub> | ✅ PASS <sub>marked required: Email address</sub> |
| 15 | Empty save: propagation options unchecked | ℹ️ INFO <sub>"Copy email address to household and members"</sub> | ℹ️ INFO <sub>"Copy email address to household and members"</sub> |
| 16 | Empty save: enter Copy email address to household and members=false | ✅ PASS | ✅ PASS |
| 17 | Empty save: rejected — dialog stays open and an error is shown | ✅ PASS <sub>Required field missing:  Email address</sub> | ✅ PASS <sub>Error: Email address is required.</sub> |
| 18 | Empty save: flags the required field(s) Email address | ✅ PASS <sub>flagged: Email address</sub> | ✅ PASS <sub>flagged: Email address</sub> |
| 19 | Empty save: validation messages | ℹ️ INFO <sub>Required field missing:  Email address</sub> | ℹ️ INFO <sub>Error: Email address is required.</sub> |
| 20 | Empty save: validation round-trip | ℹ️ INFO <sub>server-side — confirmFormSession → HTTP 400</sub> | ℹ️ INFO <sub>client-side — no confirmFormSession call issued</sub> |
| 21 | Empty save: nothing was saved | ✅ PASS <sub>no successful save call</sub> | ✅ PASS <sub>no successful save call</sub> |
| 22 | Invalid-value save: enter Email address="chktest.s2ze09.invalid-no-at-sign" | ✅ PASS | — |
| 23 | Invalid-value save: rejected — dialog stays open and an error is shown | ✅ PASS <sub>Invalid email address: Email address</sub> | ✅ PASS <sub>Error: Email address is required. ‖ Error: Enter an email address with a valid format.</sub> |
| 24 | Invalid-value save: validation messages | ℹ️ INFO <sub>Invalid email address: Email address</sub> | ℹ️ INFO <sub>Error: Email address is required. ‖ Error: Enter an email address with a valid format.</sub> |
| 25 | Invalid-value save: validation round-trip | ℹ️ INFO <sub>server-side — confirmFormSession → HTTP 400</sub> | ℹ️ INFO <sub>client-side — no confirmFormSession call issued</sub> |
| 26 | Invalid-value save: nothing was saved | ✅ PASS <sub>no successful save call</sub> | ✅ PASS <sub>no successful save call</sub> |
| 27 | Add: keyboard focus path | ℹ️ INFO <sub>Type → Email address → Start date → Set as primary email address → Do not send email to this address → This email is confidential → Copy email address to household and members → Information source → Comments → [Save]</sub> | ℹ️ INFO <sub>Type → [Show all search results] → Email address → Start date → [Open calendar for Start date] → Set as primary email address → This email is confidential → Do not send email to this address → Copy email address to household and members → Information source → [Show all search results] → Comments → [Save]</sub> |
| 28 | Add: A11y — form completed and saved using only the keyboard | ✅ PASS <sub>2 field(s) entered by Tab/typing, Save activated with Enter</sub> | ✅ PASS <sub>2 field(s) entered by Tab/typing, Save activated with Enter</sub> |
| 29 | Add: A11y — Tab order follows the visual field order | ✅ PASS <sub>9 controls visited in visual order</sub> | ✅ PASS <sub>9 controls visited in visual order</sub> |
| 30 | Add: Save closes the dialog | ✅ PASS | ✅ PASS |
| 31 | Add save: service calls (in order) | ℹ️ INFO <sub>UIModelingService:getFieldDataSource(200) → UIModelingService:updateField(200) → UIModelingService:updateField(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:confirmFormSession(200) → WebShellDataListService:GET(200)</sub> | ℹ️ INFO <sub>UIModelingService:updateField(200) → UIModelingService:updateField(200) → UIModelingService:confirmFormSession(200) → UIModelingService:closeFormSession(200) → WebShellDataListService:GET(200) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_padlock.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404)</sub> |
| 32 | Add: save POST (confirmFormSession) → 200 | ✅ PASS <sub>formSessionId=3068d23f… request 4 bytes, response 90 bytes</sub> | ✅ PASS <sub>formSessionId=64fe3342… request 0 bytes, response 90 bytes</sub> |
| 33 | Add save: request body | ℹ️ INFO <sub>null</sub> | ℹ️ INFO <sub>(empty)</sub> |
| 34 | Add save: response body | ℹ️ INFO <sub>{"formUpdateResult":{"modelUpdateResults":[]},"id":"A17BDE5C-72D3-4ED1-953E-37AC6E59D9F6"}</sub> | ℹ️ INFO <sub>{"formUpdateResult":{"modelUpdateResults":[]},"id":"7CE627BC-96AA-47BC-A07F-523A2951B1E2"}</sub> |
| 35 | Add: post-save — section data list refreshed | ✅ PASS <sub>WebShellDataListService reload HTTP 200</sub> | ✅ PASS <sub>WebShellDataListService reload HTTP 200</sub> |
| 36 | Add: row with "chktest.s2ze09@example.com" appears; row count = 18 | ✅ PASS <sub>row: "Email chktest.s2ze09@example.com (Current)"</sub> | — |
| 37 | Integrity: data-row count back to baseline (only the test row was created/deleted) | ✅ PASS <sub>17 rows, no run-token rows left</sub> | ✅ PASS <sub>17 rows, no run-token rows left</sub> |
| 38 | No new console errors during the lifecycle | ✅ PASS <sub>none (2 expected 4xx entries from the rejected-save probes excluded)</sub> | ✅ PASS <sub>none</sub> |
| 39 | Timing (wall clock per phase) | ℹ️ INFO <sub>Page load + baseline 15.6 s · Add: open form + field inventory 3.1 s · Add: empty-save probe 4.1 s · Add: invalid-save probe 4.3 s · Add: re-open clean form 4.7 s · Add: keyboard fill + save + verify row 9.3 s · Integrity + console check 0.2 s · lifecycle total 62.3 s</sub> | ℹ️ INFO <sub>Page load + baseline 16.5 s · Add: open form + field inventory 7.2 s · Add: empty-save probe 6.3 s · Add: invalid-save probe 6.4 s · Add: re-open clean form 6.5 s · Add: keyboard fill + save + verify row 23.6 s · Integrity + console check 1.0 s · lifecycle total 115.2 s</sub> |
| 40 | Invalid-value save: enter Email address="chktest.s30w37.invalid-no-at-sign" | — | ✅ PASS |
| 41 | Add: row with "chktest.s30w37@example.com" appears; row count = 18 | — | ✅ PASS <sub>row: "Email chktest.s30w37@example.com (Current)"</sub> |

### Cross-UI comparison — 12 match · 7 differ · 16 info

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
| Custom JS → SKY UX implementation | ℹ️ INFO | classic form has no custom JS — nothing to re-implement |
| Timing — Page load + baseline | ℹ️ INFO | classic 15.6 s · new UI 16.5 s (+0.8 s) |
| Timing — Add: open form + field inventory | ℹ️ INFO | classic 3.1 s · new UI 7.2 s (+4.1 s) |
| Timing — Add: empty-save probe | ℹ️ INFO | classic 4.1 s · new UI 6.3 s (+2.2 s) |
| Timing — Add: invalid-save probe | ℹ️ INFO | classic 4.3 s · new UI 6.4 s (+2.0 s) |
| Timing — Add: re-open clean form | ℹ️ INFO | classic 4.7 s · new UI 6.5 s (+1.8 s) |
| Timing — Add: keyboard fill + save + verify row | ℹ️ INFO | classic 9.3 s · new UI 23.6 s (+14.3 s) |
| Timing — Integrity + console check | ℹ️ INFO | classic 0.2 s · new UI 1.0 s (+0.8 s) |
| Timing — lifecycle total | ℹ️ INFO | classic 62.3 s · new UI 115.2 s (+53.0 s) |
| Add: Tab stops | ℹ️ INFO | classic (10): Type → Email address → Start date → Set as primary email address → Do not send email to this address → This email is confidential → Copy email address to household and members → Information source → Comments → [Save] · new UI (13): Type → [Show all search results] → Email address → Start date → [Open calendar for Start date] → Set as primary email address → This email is confidential → Do not send email to this address → Copy email address to household and members → Information source → [Show all search results] → Comments → [Save] |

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
| 3 | Open: UIModel createDataFormSession carries dataFormInstanceId=14c40226… → 200 | ✅ PASS <sub>contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 recordId=a17bde5c-72d3-4ed1-953e-37ac6e59d9f6</sub> | ✅ PASS <sub>contextRecordId=970a952b-5838-46ca-a3a6-2385459947df recordId=7ce627bc-96aa-47bc-a07f-523a2951b1e2</sub> |
| 4 | Open: record ids — action call vs form session | ✅ PASS <sub>both use contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137</sub> | ✅ PASS <sub>both use contextRecordId=970a952b-5838-46ca-a3a6-2385459947df</sub> |
| 5 | Open: action-metadata response | ℹ️ INFO <sub>249 bytes</sub> | ℹ️ INFO <sub>249 bytes</sub> |
| 6 | Open: createDataFormSession response | ℹ️ INFO <sub>3723 bytes</sub> | ℹ️ INFO <sub>3723 bytes</sub> |
| 7 | Open: createDataFormSession request | ℹ️ INFO <sub>4 bytes</sub> | ℹ️ INFO <sub>empty body</sub> |
| 8 | Open: no duplicate service calls | ✅ PASS <sub>2 distinct service calls (+4 form HTML/module fetches)</sub> | ✅ PASS <sub>2 distinct service calls (+5 form HTML/module fetches)</sub> |
| 9 | Row actions on the created "Email" row include "Edit"; it opens "Edit email address" | ✅ PASS <sub>observed "Edit email address"</sub> | ✅ PASS <sub>observed "Edit email address"</sub> |
| 10 | Custom JS in form HTML | ℹ️ INFO <sub>none — constituent/emailaddresseditform2.html has no <script> tags</sub> | ℹ️ INFO <sub>new UI: form implemented as remote module browser_htmlforms_constituent_addressdeleteaction.js, browser_htmlforms_constituent_emailaddresseditform2.html — custom-JS scan applies to classic; parity judged in the comparison</sub> |
| 11 | Form fields (ordered) | ℹ️ INFO <sub>Type〔combobox〕 → Email address〔text〕 → Start date〔date〕 → End date〔date〕 → Set as primary email address〔checkbox〕 → Do not send email to this address〔checkbox〕 → Reason〔combobox〕 → This email is confidential〔checkbox〕 → Information source〔combobox〕 → Comments〔text〕</sub> | ℹ️ INFO <sub>Type〔combobox〕 → Email address*〔text〕 → Start date〔text〕 → End date〔text〕 → Set as primary email address〔checkbox〕 → This email is confidential〔checkbox〕 → Do not send email to this address〔checkbox〕 → Reason〔combobox〕 → Information source〔combobox〕 → Comments〔textarea〕</sub> |
| 12 | Edit form is pre-filled with the values saved by Add (round-trip) | ✅ PASS <sub>Email address="chktest.s2ze09@example.com"</sub> | ✅ PASS <sub>Email address="chktest.s30w37@example.com"</sub> |
| 13 | Edit: keyboard focus path | ℹ️ INFO <sub>Email address → Start date → End date → Set as primary email address → Do not send email to this address → This email is confidential → Information source → Comments → [Save]</sub> | ℹ️ INFO <sub>Type → [Show all search results] → Email address → Start date → [Open calendar for Start date] → End date → [Open calendar for End date] → Set as primary email address → This email is confidential → Do not send email to this address → Information source → [Show all search results] → Comments → [Save]</sub> |
| 14 | Edit: A11y — form completed and saved using only the keyboard | ✅ PASS <sub>1 field(s) entered by Tab/typing, Save activated with Enter</sub> | ✅ PASS <sub>1 field(s) entered by Tab/typing, Save activated with Enter</sub> |
| 15 | Edit: A11y — Tab order follows the visual field order | ✅ PASS <sub>8 controls visited in visual order</sub> | ✅ PASS <sub>9 controls visited in visual order</sub> |
| 16 | Edit: Save closes the dialog | ✅ PASS | ✅ PASS |
| 17 | Edit save: service calls (in order) | ℹ️ INFO <sub>UIModelingService:updateField(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:confirmFormSession(200) → WebShellDataListService:GET(200) → UIModelingService:closeFormSession(200)</sub> | ℹ️ INFO <sub>UIModelingService:updateField(200) → UIModelingService:confirmFormSession(200) → UIModelingService:closeFormSession(200) → WebShellDataListService:GET(200) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_padlock.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404) → module:browser_catalogimages_blackbaud_appfx_browser_imagelibrary_--small_lv-spacer.png(404)</sub> |
| 18 | Edit: save POST (confirmFormSession) → 200 | ✅ PASS <sub>formSessionId=de3502b5… request 4 bytes, response 90 bytes</sub> | ✅ PASS <sub>formSessionId=2099f43c… request 0 bytes, response 90 bytes</sub> |
| 19 | Edit save: request body | ℹ️ INFO <sub>null</sub> | ℹ️ INFO <sub>(empty)</sub> |
| 20 | Edit save: response body | ℹ️ INFO <sub>{"formUpdateResult":{"modelUpdateResults":[]},"id":"a17bde5c-72d3-4ed1-953e-37ac6e59d9f6"}</sub> | ℹ️ INFO <sub>{"formUpdateResult":{"modelUpdateResults":[]},"id":"7ce627bc-96aa-47bc-a07f-523a2951b1e2"}</sub> |
| 21 | Edit: post-save — section data list refreshed | ✅ PASS <sub>WebShellDataListService reload HTTP 200</sub> | ✅ PASS <sub>WebShellDataListService reload HTTP 200</sub> |
| 22 | Edit: row with "chktest.s2ze09.edited@example.com" appears; row count = 18 | ✅ PASS <sub>row: "Email chktest.s2ze09.edited@example.com (Current)"</sub> | — |
| 23 | Timing (wall clock per phase) | ℹ️ INFO <sub>Edit: open form + inventory + pre-fill check 5.9 s · Edit: keyboard fill + save + verify row 8.7 s</sub> | ℹ️ INFO <sub>Edit: open form + inventory + pre-fill check 7.6 s · Edit: keyboard fill + save + verify row 25.9 s</sub> |
| 24 | Edit: row with "chktest.s30w37.edited@example.com" appears; row count = 18 | — | ✅ PASS <sub>row: "Email chktest.s30w37.edited@example.com (Current)"</sub> |

### Cross-UI comparison — 9 match · 7 differ · 8 info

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
| Custom JS → SKY UX implementation | ℹ️ INFO | classic form has no custom JS — nothing to re-implement |
| Timing — Edit: open form + inventory + pre-fill check | ℹ️ INFO | classic 5.9 s · new UI 7.6 s (+1.7 s) |
| Timing — Edit: keyboard fill + save + verify row | ℹ️ INFO | classic 8.7 s · new UI 25.9 s (+17.2 s) |
| Edit: Tab stops | ℹ️ INFO | classic (9): Email address → Start date → End date → Set as primary email address → Do not send email to this address → This email is confidential → Information source → Comments → [Save] · new UI (14): Type → [Show all search results] → Email address → Start date → [Open calendar for Start date] → End date → [Open calendar for End date] → Set as primary email address → This email is confidential → Do not send email to this address → Information source → [Show all search results] → Comments → [Save] |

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
| 3 | Delete: record operation executed → 200 | ✅ PASS <sub>recordOperationPerform recordOperationId=2a7de962-ceae-44a2-9f5d-c064096433be recordId=a17bde5c-72d3-4ed1-953e-37ac6e59d9f6</sub> | ✅ PASS <sub>recordOperationPerform recordOperationId=2a7de962-ceae-44a2-9f5d-c064096433be recordId=7ce627bc-96aa-47bc-a07f-523a2951b1e2</sub> |
| 4 | Delete: record operation id matches the spec (2a7de962…) | ✅ PASS <sub>recordOperationPerform=2a7de962-ceae-44a2-9f5d-c064096433be</sub> | ✅ PASS <sub>recordOperationPerform=2a7de962-ceae-44a2-9f5d-c064096433be</sub> |
| 5 | Delete: perform request | ℹ️ INFO <sub>4 bytes</sub> | ℹ️ INFO <sub>2 bytes</sub> |
| 6 | Delete: perform response | ℹ️ INFO <sub>2 bytes</sub> | ℹ️ INFO <sub>2 bytes</sub> |
| 7 | Delete: "chktest.s2ze09.edited@example.com" row is gone | ✅ PASS | — |
| 8 | Timing (wall clock per phase) | ℹ️ INFO <sub>Delete: prompt + confirm + verify row gone 6.4 s</sub> | ℹ️ INFO <sub>Delete: prompt + confirm + verify row gone 14.3 s</sub> |
| 9 | Delete: "chktest.s30w37.edited@example.com" row is gone | — | ✅ PASS |

### Cross-UI comparison — 4 match · 3 differ · 2 info

| Aspect | Result | Detail |
|---|---|---|
| Delete: service calls | 🟠 DIFF | classic-only: UIModelingService:createDataFormSession, UIModelingService:closeFormSession · new-UI-only (extra): — · common: WebShellService:evaluateDataListSectionActions, WebShellService:getPageDataListSectionAction, WebShellService:recordOperationPerform, WebShellDataListService: |
| Delete: repeated calls | ℹ️ INFO | classic repeats: 0 · new UI repeats: 0 · new UI remote-module fetches: 18 |
| Delete: evaluateDataListSectionActions ids | 🟠 DIFF | contextrecordid: classic=389b82ec-c3e6-47b3-829e-11358a842137 · new UI=970a952b-5838-46ca-a3a6-2385459947df |
| Delete: getPageDataListSectionAction (8c8bc399…) ids | 🟠 DIFF | contextrecordid: classic=389b82ec-c3e6-47b3-829e-11358a842137 · new UI=970a952b-5838-46ca-a3a6-2385459947df |
| Delete: recordOperationPerform (2a7de962…) ids | 🟢 MATCH | recordoperationid identical (recordid is each UI’s own row) |
| Delete:  (5df92861…) ids | 🟢 MATCH | pageid, tabid, sectionid, datalistid, pagerecordid identical (recordid is each UI’s own row) |
| Delete: perform request | 🟢 MATCH | both empty |
| Delete: perform response | 🟢 MATCH | both empty |
| Timing — Delete: prompt + confirm + verify row gone | ℹ️ INFO | classic 6.4 s · new UI 14.3 s (+7.9 s) |
