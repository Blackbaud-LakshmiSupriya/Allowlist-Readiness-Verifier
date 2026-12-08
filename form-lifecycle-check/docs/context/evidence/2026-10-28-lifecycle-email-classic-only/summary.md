# Checklist results — 2026-10-28 11:51

| Story | Component | Classic UI | New UI | Outcome |
|---|---|---|---|---|
| 4042041 | Action — Add > Email address (deep) | ✅ PASS | — | ✅ PASS |
| 4042044 | Action — Edit email address (deep) | ✅ PASS | — | ✅ PASS |
| 4042047 | Action — Delete email address (deep) | ✅ PASS | — | ✅ PASS |

## [4042041] Action — Add > Email address (deep) — ✅ PASS

- Feature: Update Contact Information — Contact information section actions
- Component ID: `185d31c6-dc72-4a74-bdd4-11f6bbb163fc`
- Classic UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Update contact information" loads for record | ✅ PASS <sub>title="Update contact information - Eric A. Adamson - Blackbaud CRM"</sub> | — |
| 2 | Baseline: data rows before lifecycle | ℹ️ INFO <sub>17</sub> | — |
| 3 | "Email address" opens "Add an email address" | ✅ PASS <sub>observed "Add an email address"</sub> | — |
| 4 | Open: service calls (in order) | ℹ️ INFO <sub>WebShellService:getPageDataListSectionAction(200) → UIModelingService:createDataFormSession(200) → htmlform:constituent/emailaddressaddform.html(200)</sub> | — |
| 5 | Open: WebShell section-action call carries actionId=185d31c6… → 200 | ✅ PASS <sub>getPageDataListSectionAction contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 pageRecordId=970a952b-5838-46ca-a3a6-2385459947df sectionId=5f7b65b3… tabId=f6aa1d8e…</sub> | — |
| 6 | Open: UIModel createDataFormSession carries dataFormInstanceId=adc0ddba… → 200 | ✅ PASS <sub>contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 recordId=—</sub> | — |
| 7 | Open: record ids — action call vs form session | ✅ PASS <sub>both use contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137</sub> | — |
| 8 | Open: action-metadata response | ℹ️ INFO <sub>202 bytes</sub> | — |
| 9 | Open: createDataFormSession response | ℹ️ INFO <sub>2903 bytes</sub> | — |
| 10 | Open: createDataFormSession request | ℹ️ INFO <sub>4 bytes</sub> | — |
| 11 | Open: no duplicate service calls | ✅ PASS <sub>2 distinct service calls (+1 form HTML/module fetch)</sub> | — |
| 12 | Custom JS in form HTML | ℹ️ INFO <sub>none — constituent/emailaddressaddform.html has no <script> tags</sub> | — |
| 13 | Form fields (ordered) | ℹ️ INFO <sub>Type〔combobox〕 → Email address*〔text〕 → Start date〔date〕 → Set as primary email address〔checkbox〕 → Do not send email to this address〔checkbox〕 → Reason〔combobox〕 → This email is confidential〔checkbox〕 → Copy email address to household and members〔checkbox〕 → Information source〔combobox〕 → Comments〔text〕</sub> | — |
| 14 | Required markers on: Email address | ✅ PASS <sub>marked required: Email address</sub> | — |
| 15 | Empty save: propagation options unchecked | ℹ️ INFO <sub>"Copy email address to household and members"</sub> | — |
| 16 | Empty save: enter Copy email address to household and members=false | ✅ PASS | — |
| 17 | Empty save: rejected — dialog stays open and an error is shown | ✅ PASS <sub>Required field missing:  Email address</sub> | — |
| 18 | Empty save: flags the required field(s) Email address | ✅ PASS <sub>flagged: Email address</sub> | — |
| 19 | Empty save: validation messages | ℹ️ INFO <sub>Required field missing:  Email address</sub> | — |
| 20 | Empty save: validation round-trip | ℹ️ INFO <sub>server-side — confirmFormSession → HTTP 400</sub> | — |
| 21 | Empty save: nothing was saved | ✅ PASS <sub>no successful save call</sub> | — |
| 22 | Invalid-value save: enter Email address="chktest.s20xan.invalid-no-at-sign" | ✅ PASS | — |
| 23 | Invalid-value save: rejected — dialog stays open and an error is shown | ✅ PASS <sub>Invalid email address: Email address</sub> | — |
| 24 | Invalid-value save: validation messages | ℹ️ INFO <sub>Invalid email address: Email address</sub> | — |
| 25 | Invalid-value save: validation round-trip | ℹ️ INFO <sub>server-side — confirmFormSession → HTTP 400</sub> | — |
| 26 | Invalid-value save: nothing was saved | ✅ PASS <sub>no successful save call</sub> | — |
| 27 | Add: keyboard focus path | ℹ️ INFO <sub>Type → Email address → Start date → Set as primary email address → Do not send email to this address → This email is confidential → Copy email address to household and members → Information source → Comments → [Save]</sub> | — |
| 28 | Add: A11y — form completed and saved using only the keyboard | ✅ PASS <sub>2 field(s) entered by Tab/typing, Save activated with Enter</sub> | — |
| 29 | Add: A11y — Tab order follows the visual field order | ✅ PASS <sub>9 controls visited in visual order</sub> | — |
| 30 | Add: Save closes the dialog | ✅ PASS | — |
| 31 | Add save: service calls (in order) | ℹ️ INFO <sub>UIModelingService:getFieldDataSource(200) → UIModelingService:updateField(200) → UIModelingService:updateField(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:confirmFormSession(200) → WebShellDataListService:GET(200)</sub> | — |
| 32 | Add: save POST (confirmFormSession) → 200 | ✅ PASS <sub>formSessionId=5c69a526… request 4 bytes, response 90 bytes</sub> | — |
| 33 | Add save: request body | ℹ️ INFO <sub>null</sub> | — |
| 34 | Add save: response body | ℹ️ INFO <sub>{"formUpdateResult":{"modelUpdateResults":[]},"id":"F0718FCB-74AC-4527-BB38-6F09C5D679EB"}</sub> | — |
| 35 | Add: post-save — section data list refreshed | ✅ PASS <sub>WebShellDataListService reload HTTP 200</sub> | — |
| 36 | Add: row with "chktest.s20xan@example.com" appears; row count = 18 | ✅ PASS <sub>row: "Email chktest.s20xan@example.com (Current)"</sub> | — |
| 37 | Integrity: data-row count back to baseline (only the test row was created/deleted) | ✅ PASS <sub>17 rows, no run-token rows left</sub> | — |
| 38 | No new console errors during the lifecycle | ✅ PASS <sub>none (2 expected 4xx entries from the rejected-save probes excluded)</sub> | — |

## [4042044] Action — Edit email address (deep) — ✅ PASS

- Feature: Update Contact Information — Contact information section actions
- Component ID: `3f762089-b139-4630-8469-8c3c7eddd5af`
- Condition: =Fields!CONTACTTYPECODE = 1 (Email rows only)
- Classic UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Open: service calls (in order) | ℹ️ INFO <sub>htmlform:constituent/emailaddressviewform.html(200) → htmlform:address/contacts_16.png(200) → htmlform:constituent/addressdeleteaction.js(200) → WebShellService:getPageDataListSectionAction(200) → UIModelingService:createDataFormSession(200) → htmlform:constituent/emailaddresseditform2.html(200)</sub> | — |
| 2 | Open: WebShell section-action call carries actionId=3f762089… → 200 | ✅ PASS <sub>getPageDataListSectionAction contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 pageRecordId=970a952b-5838-46ca-a3a6-2385459947df sectionId=5f7b65b3… tabId=f6aa1d8e…</sub> | — |
| 3 | Open: UIModel createDataFormSession carries dataFormInstanceId=14c40226… → 200 | ✅ PASS <sub>contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137 recordId=f0718fcb-74ac-4527-bb38-6f09c5d679eb</sub> | — |
| 4 | Open: record ids — action call vs form session | ✅ PASS <sub>both use contextRecordId=389b82ec-c3e6-47b3-829e-11358a842137</sub> | — |
| 5 | Open: action-metadata response | ℹ️ INFO <sub>249 bytes</sub> | — |
| 6 | Open: createDataFormSession response | ℹ️ INFO <sub>3723 bytes</sub> | — |
| 7 | Open: createDataFormSession request | ℹ️ INFO <sub>4 bytes</sub> | — |
| 8 | Open: no duplicate service calls | ✅ PASS <sub>2 distinct service calls (+4 form HTML/module fetches)</sub> | — |
| 9 | Row actions on the created "Email" row include "Edit"; it opens "Edit email address" | ✅ PASS <sub>observed "Edit email address"</sub> | — |
| 10 | Custom JS in form HTML | ℹ️ INFO <sub>none — constituent/emailaddresseditform2.html has no <script> tags</sub> | — |
| 11 | Form fields (ordered) | ℹ️ INFO <sub>Type〔combobox〕 → Email address〔text〕 → Start date〔date〕 → End date〔date〕 → Set as primary email address〔checkbox〕 → Do not send email to this address〔checkbox〕 → Reason〔combobox〕 → This email is confidential〔checkbox〕 → Information source〔combobox〕 → Comments〔text〕</sub> | — |
| 12 | Edit form is pre-filled with the values saved by Add (round-trip) | ✅ PASS <sub>Email address="chktest.s20xan@example.com"</sub> | — |
| 13 | Edit: keyboard focus path | ℹ️ INFO <sub>Email address → Start date → End date → Set as primary email address → Do not send email to this address → This email is confidential → Information source → Comments → [Save]</sub> | — |
| 14 | Edit: A11y — form completed and saved using only the keyboard | ✅ PASS <sub>1 field(s) entered by Tab/typing, Save activated with Enter</sub> | — |
| 15 | Edit: A11y — Tab order follows the visual field order | ✅ PASS <sub>8 controls visited in visual order</sub> | — |
| 16 | Edit: Save closes the dialog | ✅ PASS | — |
| 17 | Edit save: service calls (in order) | ℹ️ INFO <sub>UIModelingService:updateField(200) → UIModelingService:getFieldDataSource(200) → UIModelingService:confirmFormSession(200) → WebShellDataListService:GET(200) → UIModelingService:closeFormSession(200)</sub> | — |
| 18 | Edit: save POST (confirmFormSession) → 200 | ✅ PASS <sub>formSessionId=1be8592c… request 4 bytes, response 90 bytes</sub> | — |
| 19 | Edit save: request body | ℹ️ INFO <sub>null</sub> | — |
| 20 | Edit save: response body | ℹ️ INFO <sub>{"formUpdateResult":{"modelUpdateResults":[]},"id":"f0718fcb-74ac-4527-bb38-6f09c5d679eb"}</sub> | — |
| 21 | Edit: post-save — section data list refreshed | ✅ PASS <sub>WebShellDataListService reload HTTP 200</sub> | — |
| 22 | Edit: row with "chktest.s20xan.edited@example.com" appears; row count = 18 | ✅ PASS <sub>row: "Email chktest.s20xan.edited@example.com (Current)"</sub> | — |

## [4042047] Action — Delete email address (deep) — ✅ PASS

- Feature: Update Contact Information — Contact information section actions
- Component ID: `8c8bc399-b871-41b6-bd82-cd45007c1cd1`
- Condition: =Fields!CONTACTTYPECODE = 1 — record operation 2A7DE962 (Email Address: Delete)
- Classic UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Row actions include "Delete"; prompt "Are you sure you want to delete this email address?" appears | ✅ PASS <sub>buttons: Yes / No; focused: No</sub> | — |
| 2 | Delete: service calls (in order) | ℹ️ INFO <sub>UIModelingService:createDataFormSession(200) → WebShellService:evaluateDataListSectionActions(200) → htmlform:constituent/emailaddressviewform.html(200) → WebShellService:getPageDataListSectionAction(200) → WebShellService:recordOperationPerform(200) → WebShellDataListService:GET(200) → UIModelingService:closeFormSession(200)</sub> | — |
| 3 | Delete: record operation executed → 200 | ✅ PASS <sub>recordOperationPerform recordOperationId=2a7de962-ceae-44a2-9f5d-c064096433be recordId=f0718fcb-74ac-4527-bb38-6f09c5d679eb</sub> | — |
| 4 | Delete: record operation id matches the spec (2a7de962…) | ✅ PASS <sub>recordOperationPerform=2a7de962-ceae-44a2-9f5d-c064096433be</sub> | — |
| 5 | Delete: perform request | ℹ️ INFO <sub>4 bytes</sub> | — |
| 6 | Delete: perform response | ℹ️ INFO <sub>2 bytes</sub> | — |
| 7 | Delete: "chktest.s20xan.edited@example.com" row is gone | ✅ PASS | — |
