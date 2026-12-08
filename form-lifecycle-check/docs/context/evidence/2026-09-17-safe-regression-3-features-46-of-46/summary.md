# Checklist results — 2026-09-17 09:20

| Story | Component | Classic UI | New UI | Outcome |
|---|---|---|---|---|
| 4042040 | Action — Add > Address | ✅ PASS | ✅ PASS | ✅ PASS |
| 4042041 | Action — Add > Email address | ✅ PASS | ✅ PASS | ✅ PASS |
| 4042042 | Action — Add > Phone number | ✅ PASS | ✅ PASS | ✅ PASS |
| 4042043 | Action — Edit address | ✅ PASS | ✅ PASS | ✅ PASS |
| 4042044 | Action — Edit email address | ✅ PASS | ✅ PASS | ✅ PASS |
| 4042045 | Action — Edit phone number | ✅ PASS | ✅ PASS | ✅ PASS |
| 4042046 | Action — Delete address | ✅ PASS | ✅ PASS | ✅ PASS |
| 4042047 | Action — Delete email address | ✅ PASS | ✅ PASS | ✅ PASS |
| 4042048 | Action — Delete phone number | ✅ PASS | ✅ PASS | ✅ PASS |
| 4042049 | Action — Write a letter | ✅ PASS | ✅ PASS | ✅ PASS |
| 4042053 | Action — Add > Address | ✅ PASS | ✅ PASS | ✅ PASS |
| 4042054 | Action — Add > Email address | ✅ PASS | ✅ PASS | ✅ PASS |
| 4042055 | Action — Add > Phone number | ✅ PASS | ✅ PASS | ✅ PASS |
| 4042056 | Action — Edit address | ✅ PASS | ✅ PASS | ✅ PASS |
| 4042057 | Action — Edit email address | ✅ PASS | ✅ PASS | ✅ PASS |
| 4042058 | Action — Edit phone number | ✅ PASS | ✅ PASS | ✅ PASS |
| 4042059 | Action — Delete address | ✅ PASS | ✅ PASS | ✅ PASS |
| 4042060 | Action — Delete email address | ✅ PASS | ✅ PASS | ✅ PASS |
| 4042061 | Action — Delete phone number | ✅ PASS | ✅ PASS | ✅ PASS |
| 3968677 | Tab — Tab - Lockbox | ✅ PASS | ✅ PASS | ✅ PASS |
| 3968677 | Tab — Tab - Lockbox (negative) | ✅ PASS | ✅ PASS | ✅ PASS |
| 3968678 | Section — Section - Lockbox | ✅ PASS | ✅ PASS | ✅ PASS |
| 3968679 | Action — Edit (Lockbox) | ✅ PASS | ✅ PASS | ✅ PASS |

## [4042040] Action — Add > Address — ✅ PASS

- Feature: Update Contact Information — Contact information section actions
- Component ID: `a129fe9e-4ac0-42df-9b0c-0d4cc0dda2a9`
- Classic UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)
- New UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Update contact information" loads for record | ✅ PASS <sub>title="Update contact information - Eric A. Adamson - Blackbaud CRM"</sub> | ✅ PASS <sub>title="Update contact information - Blackbaud CRM"</sub> |
| 2 | Tab under test is selected | ✅ PASS <sub>tab="Eric A. Adamson"</sub> | ✅ PASS <sub>tab="Eric A. Adamson"</sub> |
| 3 | Section "Contact information" renders | ✅ PASS <sub>heading="Contact information"</sub> | ✅ PASS <sub>heading="Contact information (17)"</sub> |
| 4 | "Add" menu in section toolbar contains "Address" | ✅ PASS <sub>menu item "Address" visible</sub> | ✅ PASS <sub>menu item "Address" visible</sub> |
| 5 | "Address" opens a form dialog | ✅ PASS | ✅ PASS |
| 6 | Dialog title is "Add an address" | ✅ PASS <sub>observed "Add an address"</sub> | ✅ PASS <sub>observed "Add an address"</sub> |
| 7 | Form renders ≥ 8 field(s) | ✅ PASS <sub>19 visible controls</sub> | ✅ PASS <sub>18 visible controls</sub> |
| 8 | Expected field labels present (classic ↔ new UI parity subset) | ✅ PASS <sub>all present: Type, Country, Address, City, State, ZIP, Start date</sub> | ✅ PASS <sub>all present: Type, Country, Address, City, State, ZIP, Start date</sub> |
| 9 | Rendered field labels | ℹ️ INFO <sub>Type, Country, Address, City, State, Omit this address from validation, ZIP, Start date, Recently moved/changed from this address?, Old address, Set as primary address, Do not send mail to this address, Reason, Copy address to household and members, This address is confidential, End date, Information source, Comments</sub> | ℹ️ INFO <sub>Type, Country, Address, City, State, ZIP, Start date, Set as primary address, This address is confidential, Copy address to household and members, Do not send mail to this address, Reason, Recently moved/changed from this address?, Old address, End date, Information source, Comments</sub> |
| 10 | A11y: focus moves into the dialog on open | ✅ PASS <sub>first control focused: "Type:"</sub> | ✅ PASS <sub>div focused: "Add an addressShow help content for"</sub> |
| 11 | Network: section action actionId=a129fe9e… → 200 | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> |
| 12 | Network: createDataFormSession dataFormInstanceId=c31a23ff… → 200 | ✅ PASS <sub>createDataFormSession HTTP 200</sub> | ✅ PASS <sub>createDataFormSession HTTP 200</sub> |
| 13 | A11y: Escape closes the dialog | ✅ PASS | ✅ PASS |
| 14 | Cancel closes the dialog without saving | 🚫 N/A <sub>already closed via Escape</sub> | 🚫 N/A <sub>already closed via Escape</sub> |
| 15 | Page intact after flow (section still rendered) | ✅ PASS | ✅ PASS |
| 16 | No new console errors during the flow | ⚠️ WARN <sub>9 new: af.toUpperCase is not a function ‖ ad.data.indexOf is not a function ‖ ad.indexOf is not a function ‖ af.toUpperCase is not a function ‖ ad.data.indexOf is not a function ‖ ad.indexOf is not a function ‖ af.toUpperCase is not a function ‖ ad.data.indexOf is not a function ‖ ad.indexOf is not a function</sub> | ✅ PASS <sub>none</sub> |
| 17 | SAFETY: no data-form save issued | ✅ PASS <sub>no save/submit call on any CRM service</sub> | ✅ PASS <sub>no save/submit call on any CRM service</sub> |
| 18 | SAFETY: no record operation performed | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> |

## [4042041] Action — Add > Email address — ✅ PASS

- Feature: Update Contact Information — Contact information section actions
- Component ID: `185d31c6-dc72-4a74-bdd4-11f6bbb163fc`
- Classic UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)
- New UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Update contact information" loads for record | ✅ PASS <sub>title="Update contact information - Eric A. Adamson - Blackbaud CRM"</sub> | ✅ PASS <sub>title="Update contact information - Blackbaud CRM"</sub> |
| 2 | Tab under test is selected | ✅ PASS <sub>tab="Eric A. Adamson"</sub> | ✅ PASS <sub>tab="Eric A. Adamson"</sub> |
| 3 | Section "Contact information" renders | ✅ PASS <sub>heading="Contact information"</sub> | ✅ PASS <sub>heading="Contact information (17)"</sub> |
| 4 | "Add" menu in section toolbar contains "Email address" | ✅ PASS <sub>menu item "Email address" visible</sub> | ✅ PASS <sub>menu item "Email address" visible</sub> |
| 5 | "Email address" opens a form dialog | ✅ PASS | ✅ PASS |
| 6 | Dialog title is "Add an email address" | ✅ PASS <sub>observed "Add an email address"</sub> | ✅ PASS <sub>observed "Add an email address"</sub> |
| 7 | Form renders ≥ 3 field(s) | ✅ PASS <sub>10 visible controls</sub> | ✅ PASS <sub>10 visible controls</sub> |
| 8 | Expected field labels present (classic ↔ new UI parity subset) | ✅ PASS <sub>all present: Type, Email address</sub> | ✅ PASS <sub>all present: Type, Email address</sub> |
| 9 | Rendered field labels | ℹ️ INFO <sub>Type, Email address, Start date, Set as primary email address, Do not send email to this address, Reason, This email is confidential, Copy email address to household and members, Information source, Comments</sub> | ℹ️ INFO <sub>Type, Email address, Start date, Set as primary email address, This email is confidential, Do not send email to this address, Reason, Copy email address to household and members, Information source, Comments</sub> |
| 10 | A11y: focus moves into the dialog on open | ✅ PASS <sub>first control focused: "Type:"</sub> | ✅ PASS <sub>div focused: "Add an email addressShow help content for"</sub> |
| 11 | Network: section action actionId=185d31c6… → 200 | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> |
| 12 | Network: createDataFormSession dataFormInstanceId=adc0ddba… → 200 | ✅ PASS <sub>createDataFormSession HTTP 200</sub> | ✅ PASS <sub>createDataFormSession HTTP 200</sub> |
| 13 | A11y: Escape closes the dialog | ✅ PASS | ✅ PASS |
| 14 | Cancel closes the dialog without saving | 🚫 N/A <sub>already closed via Escape</sub> | 🚫 N/A <sub>already closed via Escape</sub> |
| 15 | Page intact after flow (section still rendered) | ✅ PASS | ✅ PASS |
| 16 | No new console errors during the flow | ⚠️ WARN <sub>9 new: af.toUpperCase is not a function ‖ ad.data.indexOf is not a function ‖ ad.indexOf is not a function ‖ af.toUpperCase is not a function ‖ ad.data.indexOf is not a function ‖ ad.indexOf is not a function ‖ af.toUpperCase is not a function ‖ ad.data.indexOf is not a function ‖ ad.indexOf is not a function</sub> | ✅ PASS <sub>none</sub> |
| 17 | SAFETY: no data-form save issued | ✅ PASS <sub>no save/submit call on any CRM service</sub> | ✅ PASS <sub>no save/submit call on any CRM service</sub> |
| 18 | SAFETY: no record operation performed | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> |

## [4042042] Action — Add > Phone number — ✅ PASS

- Feature: Update Contact Information — Contact information section actions
- Component ID: `90577373-504a-4af3-87b0-f2959d436dfb`
- Classic UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)
- New UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Update contact information" loads for record | ✅ PASS <sub>title="Update contact information - Eric A. Adamson - Blackbaud CRM"</sub> | ✅ PASS <sub>title="Update contact information - Blackbaud CRM"</sub> |
| 2 | Tab under test is selected | ✅ PASS <sub>tab="Eric A. Adamson"</sub> | ✅ PASS <sub>tab="Eric A. Adamson"</sub> |
| 3 | Section "Contact information" renders | ✅ PASS <sub>heading="Contact information"</sub> | ✅ PASS <sub>heading="Contact information (17)"</sub> |
| 4 | "Add" menu in section toolbar contains "Phone number" | ✅ PASS <sub>menu item "Phone number" visible</sub> | ✅ PASS <sub>menu item "Phone number" visible</sub> |
| 5 | "Phone number" opens a form dialog | ✅ PASS | ✅ PASS |
| 6 | Dialog title is "Add a phone number" | ✅ PASS <sub>observed "Add a phone number"</sub> | ✅ PASS <sub>observed "Add a phone number"</sub> |
| 7 | Form renders ≥ 3 field(s) | ✅ PASS <sub>16 visible controls</sub> | ✅ PASS <sub>16 visible controls</sub> |
| 8 | Expected field labels present (classic ↔ new UI parity subset) | ✅ PASS <sub>all present: Type, Number</sub> | ✅ PASS <sub>all present: Type, Number</sub> |
| 9 | Rendered field labels | ℹ️ INFO <sub>Type, Number, Country, hh:mm AM, Start date, Set as primary phone number, Do not call this phone number, Reason, Do not text message this phone number, Copy phone number to household and members, This phone number is confidential, End date, Information source, Comments</sub> | ℹ️ INFO <sub>Type, Number, Country, Call after, Call before, Start date, Set as primary phone number, This phone number is confidential, Do not text message this phone number, Do not call this phone number, Reason, Copy phone number to household and members, End date, Information source, Comments</sub> |
| 10 | A11y: focus moves into the dialog on open | ✅ PASS <sub>first control focused: "Type:"</sub> | ✅ PASS <sub>div focused: "Add a phone numberShow help content for"</sub> |
| 11 | Network: section action actionId=90577373… → 200 | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> |
| 12 | Network: createDataFormSession dataFormInstanceId=61e266b8… → 200 | ✅ PASS <sub>createDataFormSession HTTP 200</sub> | ✅ PASS <sub>createDataFormSession HTTP 200</sub> |
| 13 | A11y: Escape closes the dialog | ✅ PASS | ✅ PASS |
| 14 | Cancel closes the dialog without saving | 🚫 N/A <sub>already closed via Escape</sub> | 🚫 N/A <sub>already closed via Escape</sub> |
| 15 | Page intact after flow (section still rendered) | ✅ PASS | ✅ PASS |
| 16 | No new console errors during the flow | ⚠️ WARN <sub>9 new: af.toUpperCase is not a function ‖ ad.data.indexOf is not a function ‖ ad.indexOf is not a function ‖ af.toUpperCase is not a function ‖ ad.data.indexOf is not a function ‖ ad.indexOf is not a function ‖ af.toUpperCase is not a function ‖ ad.data.indexOf is not a function ‖ ad.indexOf is not a function</sub> | ✅ PASS <sub>none</sub> |
| 17 | SAFETY: no data-form save issued | ✅ PASS <sub>no save/submit call on any CRM service</sub> | ✅ PASS <sub>no save/submit call on any CRM service</sub> |
| 18 | SAFETY: no record operation performed | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> |

## [4042043] Action — Edit address — ✅ PASS

- Feature: Update Contact Information — Contact information section actions
- Component ID: `c2168297-1de2-4845-ac23-f42ee218a866`
- Condition: =Fields!CONTACTTYPECODE = 0 (Address rows only)
- Classic UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)
- New UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Update contact information" loads for record | ✅ PASS <sub>title="Update contact information - Eric A. Adamson - Blackbaud CRM"</sub> | ✅ PASS <sub>title="Update contact information - Blackbaud CRM"</sub> |
| 2 | Tab under test is selected | ✅ PASS <sub>tab="Eric A. Adamson"</sub> | ✅ PASS <sub>tab="Eric A. Adamson"</sub> |
| 3 | Section "Contact information" renders | ✅ PASS <sub>heading="Contact information"</sub> | ✅ PASS <sub>heading="Contact information (17)"</sub> |
| 4 | Data list has a "Address" row | ✅ PASS <sub>17 data rows; using first "Address" row</sub> | ✅ PASS <sub>17 data rows; using first "Address" row</sub> |
| 5 | Row actions for "Address" row include "Edit" | ✅ PASS <sub>"Edit" available on "Address" row</sub> | ✅ PASS <sub>"Edit" available on "Address" row</sub> |
| 6 | "Edit" opens a form dialog | ✅ PASS | ✅ PASS |
| 7 | Dialog title is "Edit address" | ✅ PASS <sub>observed "Edit address"</sub> | ✅ PASS <sub>observed "Edit address"</sub> |
| 8 | Form renders ≥ 8 field(s) | ✅ PASS <sub>17 visible controls</sub> | ✅ PASS <sub>16 visible controls</sub> |
| 9 | Expected field labels present (classic ↔ new UI parity subset) | ✅ PASS <sub>all present: Type, Country, Address, City, State, ZIP, Start date</sub> | ✅ PASS <sub>all present: Type, Country, Address, City, State, ZIP, Start date</sub> |
| 10 | Rendered field labels | ℹ️ INFO <sub>Type, Country, Address, City, State, Omit this address from validation, ZIP, Start date, End date, Set as primary address, Do not send mail to this address, Reason, This address is confidential, Information source, Comments</sub> | ℹ️ INFO <sub>Type, Country, Address, City, State, ZIP, Start date, End date, Set as primary address, This address is confidential, Do not send mail to this address, Reason, Information source, Comments</sub> |
| 11 | A11y: focus moves into the dialog on open | ✅ PASS <sub>first control focused: "Address:"</sub> | ✅ PASS <sub>div focused: "Edit addressShow help content for"</sub> |
| 12 | Network: section action actionId=c2168297… → 200 | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> |
| 13 | Network: createDataFormSession dataFormInstanceId=9bef22ab… → 200 | ✅ PASS <sub>createDataFormSession HTTP 200</sub> | ✅ PASS <sub>createDataFormSession HTTP 200</sub> |
| 14 | A11y: Escape closes the dialog | ✅ PASS | ✅ PASS |
| 15 | Cancel closes the dialog without saving | 🚫 N/A <sub>already closed via Escape</sub> | 🚫 N/A <sub>already closed via Escape</sub> |
| 16 | Page intact after flow (section still rendered) | ✅ PASS | ✅ PASS |
| 17 | No new console errors during the flow | ✅ PASS <sub>none</sub> | ✅ PASS <sub>none</sub> |
| 18 | SAFETY: no data-form save issued | ✅ PASS <sub>no save/submit call on any CRM service</sub> | ✅ PASS <sub>no save/submit call on any CRM service</sub> |
| 19 | SAFETY: no record operation performed | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> |

## [4042044] Action — Edit email address — ✅ PASS

- Feature: Update Contact Information — Contact information section actions
- Component ID: `3f762089-b139-4630-8469-8c3c7eddd5af`
- Condition: =Fields!CONTACTTYPECODE = 1 (Email rows only)
- Classic UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)
- New UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Update contact information" loads for record | ✅ PASS <sub>title="Update contact information - Eric A. Adamson - Blackbaud CRM"</sub> | ✅ PASS <sub>title="Update contact information - Blackbaud CRM"</sub> |
| 2 | Tab under test is selected | ✅ PASS <sub>tab="Eric A. Adamson"</sub> | ✅ PASS <sub>tab="Eric A. Adamson"</sub> |
| 3 | Section "Contact information" renders | ✅ PASS <sub>heading="Contact information"</sub> | ✅ PASS <sub>heading="Contact information (17)"</sub> |
| 4 | Data list has a "Email" row | ✅ PASS <sub>17 data rows; using first "Email" row</sub> | ✅ PASS <sub>17 data rows; using first "Email" row</sub> |
| 5 | Row actions for "Email" row include "Edit" | ✅ PASS <sub>"Edit" available on "Email" row</sub> | ✅ PASS <sub>"Edit" available on "Email" row</sub> |
| 6 | "Edit" opens a form dialog | ✅ PASS | ✅ PASS |
| 7 | Dialog title is "Edit email address" | ✅ PASS <sub>observed "Edit email address"</sub> | ✅ PASS <sub>observed "Edit email address"</sub> |
| 8 | Form renders ≥ 3 field(s) | ✅ PASS <sub>10 visible controls</sub> | ✅ PASS <sub>10 visible controls</sub> |
| 9 | Expected field labels present (classic ↔ new UI parity subset) | ✅ PASS <sub>all present: Type, Email address</sub> | ✅ PASS <sub>all present: Type, Email address</sub> |
| 10 | Rendered field labels | ℹ️ INFO <sub>Type, Email address, Start date, End date, Set as primary email address, Do not send email to this address, Reason, This email is confidential, Information source, Comments</sub> | ℹ️ INFO <sub>Type, Email address, Start date, End date, Set as primary email address, This email is confidential, Do not send email to this address, Reason, Information source, Comments</sub> |
| 11 | A11y: focus moves into the dialog on open | ✅ PASS <sub>first control focused: "Email address:"</sub> | ✅ PASS <sub>div focused: "Edit email addressShow help content for"</sub> |
| 12 | Network: section action actionId=3f762089… → 200 | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> |
| 13 | Network: createDataFormSession dataFormInstanceId=14c40226… → 200 | ✅ PASS <sub>createDataFormSession HTTP 200</sub> | ✅ PASS <sub>createDataFormSession HTTP 200</sub> |
| 14 | A11y: Escape closes the dialog | ✅ PASS | ✅ PASS |
| 15 | Cancel closes the dialog without saving | 🚫 N/A <sub>already closed via Escape</sub> | 🚫 N/A <sub>already closed via Escape</sub> |
| 16 | Page intact after flow (section still rendered) | ✅ PASS | ✅ PASS |
| 17 | No new console errors during the flow | ✅ PASS <sub>none</sub> | ✅ PASS <sub>none</sub> |
| 18 | SAFETY: no data-form save issued | ✅ PASS <sub>no save/submit call on any CRM service</sub> | ✅ PASS <sub>no save/submit call on any CRM service</sub> |
| 19 | SAFETY: no record operation performed | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> |

## [4042045] Action — Edit phone number — ✅ PASS

- Feature: Update Contact Information — Contact information section actions
- Component ID: `61e4a5eb-303b-42c7-a06d-ac615a7a30ee`
- Condition: =Fields!CONTACTTYPECODE = 2 (Phone number rows only)
- Classic UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)
- New UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Update contact information" loads for record | ✅ PASS <sub>title="Update contact information - Eric A. Adamson - Blackbaud CRM"</sub> | ✅ PASS <sub>title="Update contact information - Blackbaud CRM"</sub> |
| 2 | Tab under test is selected | ✅ PASS <sub>tab="Eric A. Adamson"</sub> | ✅ PASS <sub>tab="Eric A. Adamson"</sub> |
| 3 | Section "Contact information" renders | ✅ PASS <sub>heading="Contact information"</sub> | ✅ PASS <sub>heading="Contact information (17)"</sub> |
| 4 | Data list has a "Phone number" row | ✅ PASS <sub>17 data rows; using first "Phone number" row</sub> | ✅ PASS <sub>17 data rows; using first "Phone number" row</sub> |
| 5 | Row actions for "Phone number" row include "Edit" | ✅ PASS <sub>"Edit" available on "Phone number" row</sub> | ✅ PASS <sub>"Edit" available on "Phone number" row</sub> |
| 6 | "Edit" opens a form dialog | ✅ PASS | ✅ PASS |
| 7 | Dialog title is "Edit phone number" | ✅ PASS <sub>observed "Edit phone number"</sub> | ✅ PASS <sub>observed "Edit phone number"</sub> |
| 8 | Form renders ≥ 3 field(s) | ✅ PASS <sub>16 visible controls</sub> | ✅ PASS <sub>16 visible controls</sub> |
| 9 | Expected field labels present (classic ↔ new UI parity subset) | ✅ PASS <sub>all present: Type, Number</sub> | ✅ PASS <sub>all present: Type, Number</sub> |
| 10 | Rendered field labels | ℹ️ INFO <sub>Type, Number, Country, hh:mm AM, Start date, End date, Set as primary phone number, Do not call this phone number, Reason, Do not text message this phone number, This phone number is confidential, Information source, Comments</sub> | ℹ️ INFO <sub>Type, Number, Country, Call after, Call before, Start date, End date, Set as primary phone number, This phone number is confidential, Do not text message this phone number, Do not call this phone number, Reason, Information source, Comments</sub> |
| 11 | A11y: focus moves into the dialog on open | ✅ PASS <sub>first control focused: "Number:"</sub> | ✅ PASS <sub>div focused: "Edit phone numberShow help content for"</sub> |
| 12 | Network: section action actionId=61e4a5eb… → 200 | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> |
| 13 | Network: createDataFormSession dataFormInstanceId=debc671c… → 200 | ✅ PASS <sub>createDataFormSession HTTP 200</sub> | ✅ PASS <sub>createDataFormSession HTTP 200</sub> |
| 14 | A11y: Escape closes the dialog | ✅ PASS | ✅ PASS |
| 15 | Cancel closes the dialog without saving | 🚫 N/A <sub>already closed via Escape</sub> | 🚫 N/A <sub>already closed via Escape</sub> |
| 16 | Page intact after flow (section still rendered) | ✅ PASS | ✅ PASS |
| 17 | No new console errors during the flow | ✅ PASS <sub>none</sub> | ✅ PASS <sub>none</sub> |
| 18 | SAFETY: no data-form save issued | ✅ PASS <sub>no save/submit call on any CRM service</sub> | ✅ PASS <sub>no save/submit call on any CRM service</sub> |
| 19 | SAFETY: no record operation performed | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> |

## [4042046] Action — Delete address — ✅ PASS

- Feature: Update Contact Information — Contact information section actions
- Component ID: `d2592adf-99dd-474c-ab22-e630ae3e4327`
- Condition: =(Fields!CONTACTTYPECODE = 0) AndAlso CurrentAppUserGrantedRecordOperation(0C2D6552 Address: Delete) — CLR action BBUI.customactions.constituent.AddressDeleteAction
- Classic UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)
- New UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Update contact information" loads for record | ✅ PASS <sub>title="Update contact information - Eric A. Adamson - Blackbaud CRM"</sub> | ✅ PASS <sub>title="Update contact information - Blackbaud CRM"</sub> |
| 2 | Tab under test is selected | ✅ PASS <sub>tab="Eric A. Adamson"</sub> | ✅ PASS <sub>tab="Eric A. Adamson"</sub> |
| 3 | Section "Contact information" renders | ✅ PASS <sub>heading="Contact information"</sub> | ✅ PASS <sub>heading="Contact information (17)"</sub> |
| 4 | Data list has a "Address" row | ✅ PASS <sub>17 data rows; using first "Address" row</sub> | ✅ PASS <sub>17 data rows; using first "Address" row</sub> |
| 5 | Row actions for "Address" row include "Delete" | ✅ PASS <sub>"Delete" available on "Address" row</sub> | ✅ PASS <sub>"Delete" available on "Address" row</sub> |
| 6 | "Delete" shows a confirmation prompt | ✅ PASS | ✅ PASS |
| 7 | Prompt text is "Are you sure you want to delete this address?" | ✅ PASS <sub>observed "Are you sure you want to delete this address?"</sub> | ✅ PASS <sub>observed "Are you sure you want to delete this address?"</sub> |
| 8 | Prompt offers a confirm and a decline button | ✅ PASS <sub>Yes / No</sub> | ✅ PASS <sub>Delete / No</sub> |
| 9 | A11y: default focus on the safe (decline) button | ⚠️ WARN <sub>"Yes" is focused by default — destructive default; Enter would delete</sub> | ⚠️ WARN <sub>"Delete" is focused by default — destructive default; Enter would delete</sub> |
| 10 | Network: section action actionId=d2592adf… → 200 | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> |
| 11 | Network: record operation 0c2d6552… referenced (prompt call or action metadata) | ✅ PASS <sub>recordOperationGetPrompt HTTP 200</sub> | ✅ PASS <sub>recordOperationGetPrompt HTTP 200</sub> |
| 12 | Network: CLR script module "addressdeleteaction" loaded | 🚫 N/A <sub>classic loads CLR scripts from the webshell bundle</sub> | ✅ PASS <sub>HTTP 200</sub> |
| 13 | Decline ("No") closes the prompt | ✅ PASS | ✅ PASS |
| 14 | SAFETY: row count unchanged — nothing deleted | ✅ PASS <sub>17 rows before and after</sub> | ✅ PASS <sub>17 rows before and after</sub> |
| 15 | Page intact after flow (section still rendered) | ✅ PASS | ✅ PASS |
| 16 | No new console errors during the flow | ✅ PASS <sub>none</sub> | ✅ PASS <sub>none</sub> |
| 17 | SAFETY: no data-form save issued | ✅ PASS <sub>no save/submit call on any CRM service</sub> | ✅ PASS <sub>no save/submit call on any CRM service</sub> |
| 18 | SAFETY: no record operation performed | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> |

## [4042047] Action — Delete email address — ✅ PASS

- Feature: Update Contact Information — Contact information section actions
- Component ID: `8c8bc399-b871-41b6-bd82-cd45007c1cd1`
- Condition: =Fields!CONTACTTYPECODE = 1 — record operation 2A7DE962 (Email Address: Delete)
- Classic UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)
- New UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Update contact information" loads for record | ✅ PASS <sub>title="Update contact information - Eric A. Adamson - Blackbaud CRM"</sub> | ✅ PASS <sub>title="Update contact information - Blackbaud CRM"</sub> |
| 2 | Tab under test is selected | ✅ PASS <sub>tab="Eric A. Adamson"</sub> | ✅ PASS <sub>tab="Eric A. Adamson"</sub> |
| 3 | Section "Contact information" renders | ✅ PASS <sub>heading="Contact information"</sub> | ✅ PASS <sub>heading="Contact information (17)"</sub> |
| 4 | Data list has a "Email" row | ✅ PASS <sub>17 data rows; using first "Email" row</sub> | ✅ PASS <sub>17 data rows; using first "Email" row</sub> |
| 5 | Row actions for "Email" row include "Delete" | ✅ PASS <sub>"Delete" available on "Email" row</sub> | ✅ PASS <sub>"Delete" available on "Email" row</sub> |
| 6 | "Delete" shows a confirmation prompt | ✅ PASS | ✅ PASS |
| 7 | Prompt text is "Are you sure you want to delete this email address?" | ✅ PASS <sub>observed "Are you sure you want to delete this email address?"</sub> | ✅ PASS <sub>observed "Are you sure you want to delete this email address?"</sub> |
| 8 | Prompt offers a confirm and a decline button | ✅ PASS <sub>Yes / No</sub> | ✅ PASS <sub>Delete / No</sub> |
| 9 | A11y: default focus on the safe (decline) button | ✅ PASS <sub>"No" is focused by default</sub> | ⚠️ WARN <sub>"Delete" is focused by default — destructive default; Enter would delete</sub> |
| 10 | Network: section action actionId=8c8bc399… → 200 | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> |
| 11 | Network: record operation 2a7de962… referenced (prompt call or action metadata) | ✅ PASS <sub>getPageDataListSectionAction metadata references recordOperationId (HTTP 200)</sub> | ✅ PASS <sub>getPageDataListSectionAction metadata references recordOperationId (HTTP 200)</sub> |
| 12 | Decline ("No") closes the prompt | ✅ PASS | ✅ PASS |
| 13 | SAFETY: row count unchanged — nothing deleted | ✅ PASS <sub>17 rows before and after</sub> | ✅ PASS <sub>17 rows before and after</sub> |
| 14 | Page intact after flow (section still rendered) | ✅ PASS | ✅ PASS |
| 15 | No new console errors during the flow | ✅ PASS <sub>none</sub> | ✅ PASS <sub>none</sub> |
| 16 | SAFETY: no data-form save issued | ✅ PASS <sub>no save/submit call on any CRM service</sub> | ✅ PASS <sub>no save/submit call on any CRM service</sub> |
| 17 | SAFETY: no record operation performed | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> |

## [4042048] Action — Delete phone number — ✅ PASS

- Feature: Update Contact Information — Contact information section actions
- Component ID: `d51ac03e-d0da-4462-bbb7-74f9cdbffad4`
- Condition: =Fields!CONTACTTYPECODE = 2 — record operation 9607C710 (Phone: Delete)
- Classic UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)
- New UI record: Relationship: Eric A. Adamson ↔ Anne Adamson (constituent 389b82ec…, 4 addresses / 1 email / 12 phones)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Update contact information" loads for record | ✅ PASS <sub>title="Update contact information - Eric A. Adamson - Blackbaud CRM"</sub> | ✅ PASS <sub>title="Update contact information - Blackbaud CRM"</sub> |
| 2 | Tab under test is selected | ✅ PASS <sub>tab="Eric A. Adamson"</sub> | ✅ PASS <sub>tab="Eric A. Adamson"</sub> |
| 3 | Section "Contact information" renders | ✅ PASS <sub>heading="Contact information"</sub> | ✅ PASS <sub>heading="Contact information (17)"</sub> |
| 4 | Data list has a "Phone number" row | ✅ PASS <sub>17 data rows; using first "Phone number" row</sub> | ✅ PASS <sub>17 data rows; using first "Phone number" row</sub> |
| 5 | Row actions for "Phone number" row include "Delete" | ✅ PASS <sub>"Delete" available on "Phone number" row</sub> | ✅ PASS <sub>"Delete" available on "Phone number" row</sub> |
| 6 | "Delete" shows a confirmation prompt | ✅ PASS | ✅ PASS |
| 7 | Prompt text is "Are you sure you want to delete this phone number?" | ✅ PASS <sub>observed "Are you sure you want to delete this phone number?"</sub> | ✅ PASS <sub>observed "Are you sure you want to delete this phone number?"</sub> |
| 8 | Prompt offers a confirm and a decline button | ✅ PASS <sub>Yes / No</sub> | ✅ PASS <sub>Delete / No</sub> |
| 9 | A11y: default focus on the safe (decline) button | ✅ PASS <sub>"No" is focused by default</sub> | ⚠️ WARN <sub>"Delete" is focused by default — destructive default; Enter would delete</sub> |
| 10 | Network: section action actionId=d51ac03e… → 200 | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> |
| 11 | Network: record operation 9607c710… referenced (prompt call or action metadata) | ✅ PASS <sub>getPageDataListSectionAction metadata references recordOperationId (HTTP 200)</sub> | ✅ PASS <sub>getPageDataListSectionAction metadata references recordOperationId (HTTP 200)</sub> |
| 12 | Decline ("No") closes the prompt | ✅ PASS | ✅ PASS |
| 13 | SAFETY: row count unchanged — nothing deleted | ✅ PASS <sub>17 rows before and after</sub> | ✅ PASS <sub>17 rows before and after</sub> |
| 14 | Page intact after flow (section still rendered) | ✅ PASS | ✅ PASS |
| 15 | No new console errors during the flow | ✅ PASS <sub>none</sub> | ✅ PASS <sub>none</sub> |
| 16 | SAFETY: no data-form save issued | ✅ PASS <sub>no save/submit call on any CRM service</sub> | ✅ PASS <sub>no save/submit call on any CRM service</sub> |
| 17 | SAFETY: no record operation performed | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> |

## [4042049] Action — Write a letter — ✅ PASS

- Feature: Constituent Spouse Update — Contact information actions
- Component ID: `44a12728-2d8e-4f54-976d-b381da2cd4de`
- Condition: =(Fields!CONTACTTYPECODE = 0) AndAlso (Not CBool(Fields!IsFormer))
- Classic UI record: Relationship: Eric A. Adamson - Anne Adamson (Spouse tab = Anne)
- New UI record: Relationship: Eric A. Adamson - Anne Adamson (Spouse tab = Anne)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Constituent Spouse Update" loads for record | ✅ PASS <sub>title="Update contact information - Anne Adamson - Blackbaud CRM"</sub> | ✅ PASS <sub>title="Update contact information - Blackbaud CRM"</sub> |
| 2 | Tab under test is selected | ✅ PASS <sub>tab="Anne Adamson"</sub> | ✅ PASS <sub>tab="Anne Adamson"</sub> |
| 3 | Section "Contact information" renders | ✅ PASS <sub>heading="Contact information"</sub> | ✅ PASS <sub>heading="Contact information (16)"</sub> |
| 4 | Data list has a "Address" row | ✅ PASS <sub>16 data rows; using first "Address" row</sub> | ✅ PASS <sub>16 data rows; using first "Address" row</sub> |
| 5 | Row actions for "Address" row include "Write a letter" | ✅ PASS <sub>"Write a letter" available on "Address" row</sub> | ✅ PASS <sub>"Write a letter" available on "Address" row</sub> |
| 6 | "Write a letter" opens a form dialog | ✅ PASS | ✅ PASS |
| 7 | Dialog title is "Write a letter" | ✅ PASS <sub>observed "Write a letter"</sub> | ✅ PASS <sub>observed "Write a letter"</sub> |
| 8 | Form renders ≥ 1 field(s) | ✅ PASS <sub>13 visible controls</sub> | ✅ PASS <sub>12 visible controls</sub> |
| 9 | Rendered field labels | ℹ️ INFO <sub>Letter name, Letter template, Addressee, Address, Salutation, Mail date, Owner, Interaction type, Category, Subcategory, Comment</sub> | ℹ️ INFO <sub>Letter name, Letter template, Addressee, Address, Salutation, Mail date, Owner, Interaction type, Category, Subcategory, Column with Header Selection, Comment</sub> |
| 10 | A11y: focus moves into the dialog on open | ✅ PASS <sub>first control focused: "Letter name:"</sub> | ✅ PASS <sub>div focused: "Write a letterShow help content for"</sub> |
| 11 | Network: section action actionId=44a12728… → 200 | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> |
| 12 | Network: createDataFormSession dataFormInstanceId=a040bcef… → 200 | ✅ PASS <sub>createDataFormSession HTTP 200</sub> | ✅ PASS <sub>createDataFormSession HTTP 200</sub> |
| 13 | A11y: Escape closes the dialog | ✅ PASS | ✅ PASS |
| 14 | Cancel closes the dialog without saving | 🚫 N/A <sub>already closed via Escape</sub> | 🚫 N/A <sub>already closed via Escape</sub> |
| 15 | Page intact after flow (section still rendered) | ✅ PASS | ✅ PASS |
| 16 | No new console errors during the flow | ✅ PASS <sub>none</sub> | ✅ PASS <sub>none</sub> |
| 17 | SAFETY: no data-form save issued | ✅ PASS <sub>no save/submit call on any CRM service</sub> | ✅ PASS <sub>no save/submit call on any CRM service</sub> |
| 18 | SAFETY: no record operation performed | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> |

## [4042053] Action — Add > Address — ✅ PASS

- Feature: Constituent Spouse Update — Contact information actions
- Component ID: `49160f47-0db8-4cd3-8aff-f2d9fb76eaca`
- Classic UI record: Relationship: Eric A. Adamson - Anne Adamson (Spouse tab = Anne)
- New UI record: Relationship: Eric A. Adamson - Anne Adamson (Spouse tab = Anne)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Constituent Spouse Update" loads for record | ✅ PASS <sub>title="Update contact information - Anne Adamson - Blackbaud CRM"</sub> | ✅ PASS <sub>title="Update contact information - Blackbaud CRM"</sub> |
| 2 | Tab under test is selected | ✅ PASS <sub>tab="Anne Adamson"</sub> | ✅ PASS <sub>tab="Anne Adamson"</sub> |
| 3 | Section "Contact information" renders | ✅ PASS <sub>heading="Contact information"</sub> | ✅ PASS <sub>heading="Contact information (16)"</sub> |
| 4 | "Add" menu in section toolbar contains "Address" | ✅ PASS <sub>menu item "Address" visible</sub> | ✅ PASS <sub>menu item "Address" visible</sub> |
| 5 | "Address" opens a form dialog | ✅ PASS | ✅ PASS |
| 6 | Dialog title is "Add an address" | ✅ PASS <sub>observed "Add an address"</sub> | ✅ PASS <sub>observed "Add an address"</sub> |
| 7 | Form renders ≥ 1 field(s) | ✅ PASS <sub>19 visible controls</sub> | ✅ PASS <sub>18 visible controls</sub> |
| 8 | Rendered field labels | ℹ️ INFO <sub>Type, Country, Address, City, State, Omit this address from validation, ZIP, Start date, Recently moved/changed from this address?, Old address, Set as primary address, Do not send mail to this address, Reason, Copy address to household and members, This address is confidential, End date, Information source, Comments</sub> | ℹ️ INFO <sub>Type, Country, Address, City, State, ZIP, Start date, Set as primary address, This address is confidential, Copy address to household and members, Do not send mail to this address, Reason, Recently moved/changed from this address?, Old address, End date, Information source, Comments</sub> |
| 9 | A11y: focus moves into the dialog on open | ✅ PASS <sub>first control focused: "Type:"</sub> | ✅ PASS <sub>div focused: "Add an addressShow help content for"</sub> |
| 10 | Network: section action actionId=49160f47… → 200 | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> |
| 11 | Network: createDataFormSession dataFormInstanceId=c31a23ff… → 200 | ✅ PASS <sub>createDataFormSession HTTP 200</sub> | ✅ PASS <sub>createDataFormSession HTTP 200</sub> |
| 12 | A11y: Escape closes the dialog | ✅ PASS | ✅ PASS |
| 13 | Cancel closes the dialog without saving | 🚫 N/A <sub>already closed via Escape</sub> | 🚫 N/A <sub>already closed via Escape</sub> |
| 14 | Page intact after flow (section still rendered) | ✅ PASS | ✅ PASS |
| 15 | No new console errors during the flow | ⚠️ WARN <sub>9 new: af.toUpperCase is not a function ‖ ad.data.indexOf is not a function ‖ ad.indexOf is not a function ‖ af.toUpperCase is not a function ‖ ad.data.indexOf is not a function ‖ ad.indexOf is not a function ‖ af.toUpperCase is not a function ‖ ad.data.indexOf is not a function ‖ ad.indexOf is not a function</sub> | ✅ PASS <sub>none</sub> |
| 16 | SAFETY: no data-form save issued | ✅ PASS <sub>no save/submit call on any CRM service</sub> | ✅ PASS <sub>no save/submit call on any CRM service</sub> |
| 17 | SAFETY: no record operation performed | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> |

## [4042054] Action — Add > Email address — ✅ PASS

- Feature: Constituent Spouse Update — Contact information actions
- Component ID: `1c7ce240-64b0-4275-9619-92844522ff8d`
- Classic UI record: Relationship: Eric A. Adamson - Anne Adamson (Spouse tab = Anne)
- New UI record: Relationship: Eric A. Adamson - Anne Adamson (Spouse tab = Anne)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Constituent Spouse Update" loads for record | ✅ PASS <sub>title="Update contact information - Anne Adamson - Blackbaud CRM"</sub> | ✅ PASS <sub>title="Update contact information - Blackbaud CRM"</sub> |
| 2 | Tab under test is selected | ✅ PASS <sub>tab="Anne Adamson"</sub> | ✅ PASS <sub>tab="Anne Adamson"</sub> |
| 3 | Section "Contact information" renders | ✅ PASS <sub>heading="Contact information"</sub> | ✅ PASS <sub>heading="Contact information (16)"</sub> |
| 4 | "Add" menu in section toolbar contains "Email address" | ✅ PASS <sub>menu item "Email address" visible</sub> | ✅ PASS <sub>menu item "Email address" visible</sub> |
| 5 | "Email address" opens a form dialog | ✅ PASS | ✅ PASS |
| 6 | Dialog title is "Add an email address" | ✅ PASS <sub>observed "Add an email address"</sub> | ✅ PASS <sub>observed "Add an email address"</sub> |
| 7 | Form renders ≥ 1 field(s) | ✅ PASS <sub>10 visible controls</sub> | ✅ PASS <sub>10 visible controls</sub> |
| 8 | Rendered field labels | ℹ️ INFO <sub>Type, Email address, Start date, Set as primary email address, Do not send email to this address, Reason, This email is confidential, Copy email address to household and members, Information source, Comments</sub> | ℹ️ INFO <sub>Type, Email address, Start date, Set as primary email address, This email is confidential, Do not send email to this address, Reason, Copy email address to household and members, Information source, Comments</sub> |
| 9 | A11y: focus moves into the dialog on open | ✅ PASS <sub>first control focused: "Type:"</sub> | ✅ PASS <sub>div focused: "Add an email addressShow help content for"</sub> |
| 10 | Network: section action actionId=1c7ce240… → 200 | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> |
| 11 | Network: createDataFormSession dataFormInstanceId=adc0ddba… → 200 | ✅ PASS <sub>createDataFormSession HTTP 200</sub> | ✅ PASS <sub>createDataFormSession HTTP 200</sub> |
| 12 | A11y: Escape closes the dialog | ✅ PASS | ✅ PASS |
| 13 | Cancel closes the dialog without saving | 🚫 N/A <sub>already closed via Escape</sub> | 🚫 N/A <sub>already closed via Escape</sub> |
| 14 | Page intact after flow (section still rendered) | ✅ PASS | ✅ PASS |
| 15 | No new console errors during the flow | ✅ PASS <sub>none</sub> | ✅ PASS <sub>none</sub> |
| 16 | SAFETY: no data-form save issued | ✅ PASS <sub>no save/submit call on any CRM service</sub> | ✅ PASS <sub>no save/submit call on any CRM service</sub> |
| 17 | SAFETY: no record operation performed | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> |

## [4042055] Action — Add > Phone number — ✅ PASS

- Feature: Constituent Spouse Update — Contact information actions
- Component ID: `a7960c3a-dee5-4841-b937-960ea579883b`
- Classic UI record: Relationship: Eric A. Adamson - Anne Adamson (Spouse tab = Anne)
- New UI record: Relationship: Eric A. Adamson - Anne Adamson (Spouse tab = Anne)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Constituent Spouse Update" loads for record | ✅ PASS <sub>title="Update contact information - Anne Adamson - Blackbaud CRM"</sub> | ✅ PASS <sub>title="Update contact information - Blackbaud CRM"</sub> |
| 2 | Tab under test is selected | ✅ PASS <sub>tab="Anne Adamson"</sub> | ✅ PASS <sub>tab="Anne Adamson"</sub> |
| 3 | Section "Contact information" renders | ✅ PASS <sub>heading="Contact information"</sub> | ✅ PASS <sub>heading="Contact information (16)"</sub> |
| 4 | "Add" menu in section toolbar contains "Phone number" | ✅ PASS <sub>menu item "Phone number" visible</sub> | ✅ PASS <sub>menu item "Phone number" visible</sub> |
| 5 | "Phone number" opens a form dialog | ✅ PASS | ✅ PASS |
| 6 | Dialog title is "Add a phone number" | ✅ PASS <sub>observed "Add a phone number"</sub> | ✅ PASS <sub>observed "Add a phone number"</sub> |
| 7 | Form renders ≥ 1 field(s) | ✅ PASS <sub>16 visible controls</sub> | ✅ PASS <sub>16 visible controls</sub> |
| 8 | Rendered field labels | ℹ️ INFO <sub>Type, Number, Country, hh:mm AM, Start date, Set as primary phone number, Do not call this phone number, Reason, Do not text message this phone number, Copy phone number to household and members, This phone number is confidential, End date, Information source, Comments</sub> | ℹ️ INFO <sub>Type, Number, Country, Call after, Call before, Start date, Set as primary phone number, This phone number is confidential, Do not text message this phone number, Do not call this phone number, Reason, Copy phone number to household and members, End date, Information source, Comments</sub> |
| 9 | A11y: focus moves into the dialog on open | ✅ PASS <sub>first control focused: "Type:"</sub> | ✅ PASS <sub>div focused: "Add a phone numberShow help content for"</sub> |
| 10 | Network: section action actionId=a7960c3a… → 200 | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> |
| 11 | Network: createDataFormSession dataFormInstanceId=61e266b8… → 200 | ✅ PASS <sub>createDataFormSession HTTP 200</sub> | ✅ PASS <sub>createDataFormSession HTTP 200</sub> |
| 12 | A11y: Escape closes the dialog | ✅ PASS | ✅ PASS |
| 13 | Cancel closes the dialog without saving | 🚫 N/A <sub>already closed via Escape</sub> | 🚫 N/A <sub>already closed via Escape</sub> |
| 14 | Page intact after flow (section still rendered) | ✅ PASS | ✅ PASS |
| 15 | No new console errors during the flow | ✅ PASS <sub>none</sub> | ✅ PASS <sub>none</sub> |
| 16 | SAFETY: no data-form save issued | ✅ PASS <sub>no save/submit call on any CRM service</sub> | ✅ PASS <sub>no save/submit call on any CRM service</sub> |
| 17 | SAFETY: no record operation performed | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> |

## [4042056] Action — Edit address — ✅ PASS

- Feature: Constituent Spouse Update — Contact information actions
- Component ID: `f0508ad2-147b-4b2b-a54f-9def1edb78b9`
- Condition: =Fields!CONTACTTYPECODE = 0
- Classic UI record: Relationship: Eric A. Adamson - Anne Adamson (Spouse tab = Anne)
- New UI record: Relationship: Eric A. Adamson - Anne Adamson (Spouse tab = Anne)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Constituent Spouse Update" loads for record | ✅ PASS <sub>title="Update contact information - Anne Adamson - Blackbaud CRM"</sub> | ✅ PASS <sub>title="Update contact information - Blackbaud CRM"</sub> |
| 2 | Tab under test is selected | ✅ PASS <sub>tab="Anne Adamson"</sub> | ✅ PASS <sub>tab="Anne Adamson"</sub> |
| 3 | Section "Contact information" renders | ✅ PASS <sub>heading="Contact information"</sub> | ✅ PASS <sub>heading="Contact information (16)"</sub> |
| 4 | Data list has a "Address" row | ✅ PASS <sub>16 data rows; using first "Address" row</sub> | ✅ PASS <sub>16 data rows; using first "Address" row</sub> |
| 5 | Row actions for "Address" row include "Edit" | ✅ PASS <sub>"Edit" available on "Address" row</sub> | ✅ PASS <sub>"Edit" available on "Address" row</sub> |
| 6 | "Edit" opens a form dialog | ✅ PASS | ✅ PASS |
| 7 | Dialog title is "Edit address" | ✅ PASS <sub>observed "Edit address"</sub> | ✅ PASS <sub>observed "Edit address"</sub> |
| 8 | Form renders ≥ 1 field(s) | ✅ PASS <sub>18 visible controls</sub> | ✅ PASS <sub>17 visible controls</sub> |
| 9 | Rendered field labels | ℹ️ INFO <sub>Type, Country, Address, City, State, Omit this address from validation, ZIP, Start date, End date, Set as primary address, Do not send mail to this address, Reason, Copy address to household and members, This address is confidential, Information source, Comments</sub> | ℹ️ INFO <sub>Type, Country, Address, City, State, ZIP, Start date, End date, Set as primary address, This address is confidential, Copy address to household and members, Do not send mail to this address, Reason, Information source, Comments</sub> |
| 10 | A11y: focus moves into the dialog on open | ✅ PASS <sub>first control focused: "Address:"</sub> | ✅ PASS <sub>div focused: "Edit addressShow help content for"</sub> |
| 11 | Network: section action actionId=f0508ad2… → 200 | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> |
| 12 | Network: createDataFormSession dataFormInstanceId=9bef22ab… → 200 | ✅ PASS <sub>createDataFormSession HTTP 200</sub> | ✅ PASS <sub>createDataFormSession HTTP 200</sub> |
| 13 | A11y: Escape closes the dialog | ✅ PASS | ✅ PASS |
| 14 | Cancel closes the dialog without saving | 🚫 N/A <sub>already closed via Escape</sub> | 🚫 N/A <sub>already closed via Escape</sub> |
| 15 | Page intact after flow (section still rendered) | ✅ PASS | ✅ PASS |
| 16 | No new console errors during the flow | ✅ PASS <sub>none</sub> | ✅ PASS <sub>none</sub> |
| 17 | SAFETY: no data-form save issued | ✅ PASS <sub>no save/submit call on any CRM service</sub> | ✅ PASS <sub>no save/submit call on any CRM service</sub> |
| 18 | SAFETY: no record operation performed | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> |

## [4042057] Action — Edit email address — ✅ PASS

- Feature: Constituent Spouse Update — Contact information actions
- Component ID: `4c7d8eee-245d-41d1-9b61-8424edb4997f`
- Condition: =Fields!CONTACTTYPECODE = 1
- Classic UI record: Relationship: Eric A. Adamson - Anne Adamson (Spouse tab = Anne)
- New UI record: Relationship: Eric A. Adamson - Anne Adamson (Spouse tab = Anne)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Constituent Spouse Update" loads for record | ✅ PASS <sub>title="Update contact information - Anne Adamson - Blackbaud CRM"</sub> | ✅ PASS <sub>title="Update contact information - Blackbaud CRM"</sub> |
| 2 | Tab under test is selected | ✅ PASS <sub>tab="Anne Adamson"</sub> | ✅ PASS <sub>tab="Anne Adamson"</sub> |
| 3 | Section "Contact information" renders | ✅ PASS <sub>heading="Contact information"</sub> | ✅ PASS <sub>heading="Contact information (16)"</sub> |
| 4 | Data list has a "Email" row | ✅ PASS <sub>16 data rows; using first "Email" row</sub> | ✅ PASS <sub>16 data rows; using first "Email" row</sub> |
| 5 | Row actions for "Email" row include "Edit" | ✅ PASS <sub>"Edit" available on "Email" row</sub> | ✅ PASS <sub>"Edit" available on "Email" row</sub> |
| 6 | "Edit" opens a form dialog | ✅ PASS | ✅ PASS |
| 7 | Dialog title is "Edit email address" | ✅ PASS <sub>observed "Edit email address"</sub> | ✅ PASS <sub>observed "Edit email address"</sub> |
| 8 | Form renders ≥ 1 field(s) | ✅ PASS <sub>11 visible controls</sub> | ✅ PASS <sub>11 visible controls</sub> |
| 9 | Rendered field labels | ℹ️ INFO <sub>Type, Email address, Start date, End date, Set as primary email address, Do not send email to this address, Reason, This email is confidential, Copy email address to household and members, Information source, Comments</sub> | ℹ️ INFO <sub>Type, Email address, Start date, End date, Set as primary email address, This email is confidential, Do not send email to this address, Reason, Copy email address to household and members, Information source, Comments</sub> |
| 10 | A11y: focus moves into the dialog on open | ✅ PASS <sub>first control focused: "Email address:"</sub> | ✅ PASS <sub>div focused: "Edit email addressShow help content for"</sub> |
| 11 | Network: section action actionId=4c7d8eee… → 200 | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> |
| 12 | Network: createDataFormSession dataFormInstanceId=14c40226… → 200 | ✅ PASS <sub>createDataFormSession HTTP 200</sub> | ✅ PASS <sub>createDataFormSession HTTP 200</sub> |
| 13 | A11y: Escape closes the dialog | ✅ PASS | ✅ PASS |
| 14 | Cancel closes the dialog without saving | 🚫 N/A <sub>already closed via Escape</sub> | 🚫 N/A <sub>already closed via Escape</sub> |
| 15 | Page intact after flow (section still rendered) | ✅ PASS | ✅ PASS |
| 16 | No new console errors during the flow | ✅ PASS <sub>none</sub> | ✅ PASS <sub>none</sub> |
| 17 | SAFETY: no data-form save issued | ✅ PASS <sub>no save/submit call on any CRM service</sub> | ✅ PASS <sub>no save/submit call on any CRM service</sub> |
| 18 | SAFETY: no record operation performed | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> |

## [4042058] Action — Edit phone number — ✅ PASS

- Feature: Constituent Spouse Update — Contact information actions
- Component ID: `970a2de1-8d84-4753-8cdb-bfcbc25d4edc`
- Condition: =Fields!CONTACTTYPECODE = 2
- Classic UI record: Relationship: Eric A. Adamson - Anne Adamson (Spouse tab = Anne)
- New UI record: Relationship: Eric A. Adamson - Anne Adamson (Spouse tab = Anne)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Constituent Spouse Update" loads for record | ✅ PASS <sub>title="Update contact information - Anne Adamson - Blackbaud CRM"</sub> | ✅ PASS <sub>title="Update contact information - Blackbaud CRM"</sub> |
| 2 | Tab under test is selected | ✅ PASS <sub>tab="Anne Adamson"</sub> | ✅ PASS <sub>tab="Anne Adamson"</sub> |
| 3 | Section "Contact information" renders | ✅ PASS <sub>heading="Contact information"</sub> | ✅ PASS <sub>heading="Contact information (16)"</sub> |
| 4 | Data list has a "Phone number" row | ✅ PASS <sub>16 data rows; using first "Phone number" row</sub> | ✅ PASS <sub>16 data rows; using first "Phone number" row</sub> |
| 5 | Row actions for "Phone number" row include "Edit" | ✅ PASS <sub>"Edit" available on "Phone number" row</sub> | ✅ PASS <sub>"Edit" available on "Phone number" row</sub> |
| 6 | "Edit" opens a form dialog | ✅ PASS | ✅ PASS |
| 7 | Dialog title is "Edit phone number" | ✅ PASS <sub>observed "Edit phone number"</sub> | ✅ PASS <sub>observed "Edit phone number"</sub> |
| 8 | Form renders ≥ 1 field(s) | ✅ PASS <sub>16 visible controls</sub> | ✅ PASS <sub>16 visible controls</sub> |
| 9 | Rendered field labels | ℹ️ INFO <sub>Type, Number, Country, hh:mm AM, Start date, End date, Set as primary phone number, Do not call this phone number, Reason, Do not text message this phone number, This phone number is confidential, Information source, Comments</sub> | ℹ️ INFO <sub>Type, Number, Country, Call after, Call before, Start date, End date, Set as primary phone number, This phone number is confidential, Do not text message this phone number, Do not call this phone number, Reason, Information source, Comments</sub> |
| 10 | A11y: focus moves into the dialog on open | ✅ PASS <sub>first control focused: "Number:"</sub> | ✅ PASS <sub>div focused: "Edit phone numberShow help content for"</sub> |
| 11 | Network: section action actionId=970a2de1… → 200 | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> |
| 12 | Network: createDataFormSession dataFormInstanceId=debc671c… → 200 | ✅ PASS <sub>createDataFormSession HTTP 200</sub> | ✅ PASS <sub>createDataFormSession HTTP 200</sub> |
| 13 | A11y: Escape closes the dialog | ✅ PASS | ✅ PASS |
| 14 | Cancel closes the dialog without saving | 🚫 N/A <sub>already closed via Escape</sub> | 🚫 N/A <sub>already closed via Escape</sub> |
| 15 | Page intact after flow (section still rendered) | ✅ PASS | ✅ PASS |
| 16 | No new console errors during the flow | ✅ PASS <sub>none</sub> | ✅ PASS <sub>none</sub> |
| 17 | SAFETY: no data-form save issued | ✅ PASS <sub>no save/submit call on any CRM service</sub> | ✅ PASS <sub>no save/submit call on any CRM service</sub> |
| 18 | SAFETY: no record operation performed | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> |

## [4042059] Action — Delete address — ✅ PASS

- Feature: Constituent Spouse Update — Contact information actions
- Component ID: `50252d2a-1644-4283-964e-0ff8ba1a540c`
- Condition: =(Fields!CONTACTTYPECODE = 0) AndAlso (Globals.CurrentAppUserGrantedRecordOperation("0C2D6552-EC7F-4923-A4AF-AFC53114C32B",Page.Fields!SPOUSEID.ToString(),"Constituent"))
- Classic UI record: Relationship: Eric A. Adamson - Anne Adamson (Spouse tab = Anne)
- New UI record: Relationship: Eric A. Adamson - Anne Adamson (Spouse tab = Anne)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Constituent Spouse Update" loads for record | ✅ PASS <sub>title="Update contact information - Anne Adamson - Blackbaud CRM"</sub> | ✅ PASS <sub>title="Update contact information - Blackbaud CRM"</sub> |
| 2 | Tab under test is selected | ✅ PASS <sub>tab="Anne Adamson"</sub> | ✅ PASS <sub>tab="Anne Adamson"</sub> |
| 3 | Section "Contact information" renders | ✅ PASS <sub>heading="Contact information"</sub> | ✅ PASS <sub>heading="Contact information (16)"</sub> |
| 4 | Data list has a "Address" row | ✅ PASS <sub>16 data rows; using first "Address" row</sub> | ✅ PASS <sub>16 data rows; using first "Address" row</sub> |
| 5 | Row actions for "Address" row include "Delete" | ✅ PASS <sub>"Delete" available on "Address" row</sub> | ✅ PASS <sub>"Delete" available on "Address" row</sub> |
| 6 | "Delete" shows a confirmation prompt | ✅ PASS | ✅ PASS |
| 7 | Prompt text is "Are you sure you want to delete this address?" | ✅ PASS <sub>observed "Are you sure you want to delete this address?"</sub> | ✅ PASS <sub>observed "Are you sure you want to delete this address?"</sub> |
| 8 | Prompt offers a confirm and a decline button | ✅ PASS <sub>Yes / No</sub> | ✅ PASS <sub>Delete / No</sub> |
| 9 | A11y: default focus on the safe (decline) button | ⚠️ WARN <sub>"Yes" is focused by default — destructive default; Enter would delete</sub> | ⚠️ WARN <sub>"Delete" is focused by default — destructive default; Enter would delete</sub> |
| 10 | Network: section action actionId=50252d2a… → 200 | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> |
| 11 | Network: record operation 0c2d6552… referenced (prompt call or action metadata) | ✅ PASS <sub>recordOperationGetPrompt HTTP 200</sub> | ✅ PASS <sub>recordOperationGetPrompt HTTP 200</sub> |
| 12 | Network: CLR script module "addressdeleteaction" loaded | 🚫 N/A <sub>classic loads CLR scripts from the webshell bundle</sub> | ✅ PASS <sub>HTTP 200</sub> |
| 13 | Decline ("No") closes the prompt | ✅ PASS | ✅ PASS |
| 14 | SAFETY: row count unchanged — nothing deleted | ✅ PASS <sub>16 rows before and after</sub> | ✅ PASS <sub>16 rows before and after</sub> |
| 15 | Page intact after flow (section still rendered) | ✅ PASS | ✅ PASS |
| 16 | No new console errors during the flow | ✅ PASS <sub>none</sub> | ✅ PASS <sub>none</sub> |
| 17 | SAFETY: no data-form save issued | ✅ PASS <sub>no save/submit call on any CRM service</sub> | ✅ PASS <sub>no save/submit call on any CRM service</sub> |
| 18 | SAFETY: no record operation performed | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> |

## [4042060] Action — Delete email address — ✅ PASS

- Feature: Constituent Spouse Update — Contact information actions
- Component ID: `c8c99fa8-7197-4089-9303-42c9cd3f6615`
- Condition: =Fields!CONTACTTYPECODE = 1
- Classic UI record: Relationship: Eric A. Adamson - Anne Adamson (Spouse tab = Anne)
- New UI record: Relationship: Eric A. Adamson - Anne Adamson (Spouse tab = Anne)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Constituent Spouse Update" loads for record | ✅ PASS <sub>title="Update contact information - Anne Adamson - Blackbaud CRM"</sub> | ✅ PASS <sub>title="Update contact information - Blackbaud CRM"</sub> |
| 2 | Tab under test is selected | ✅ PASS <sub>tab="Anne Adamson"</sub> | ✅ PASS <sub>tab="Anne Adamson"</sub> |
| 3 | Section "Contact information" renders | ✅ PASS <sub>heading="Contact information"</sub> | ✅ PASS <sub>heading="Contact information (16)"</sub> |
| 4 | Data list has a "Email" row | ✅ PASS <sub>16 data rows; using first "Email" row</sub> | ✅ PASS <sub>16 data rows; using first "Email" row</sub> |
| 5 | Row actions for "Email" row include "Delete" | ✅ PASS <sub>"Delete" available on "Email" row</sub> | ✅ PASS <sub>"Delete" available on "Email" row</sub> |
| 6 | "Delete" shows a confirmation prompt | ✅ PASS | ✅ PASS |
| 7 | Prompt text is "Are you sure you want to delete this email address?" | ✅ PASS <sub>observed "Are you sure you want to delete this email address?"</sub> | ✅ PASS <sub>observed "Are you sure you want to delete this email address?"</sub> |
| 8 | Prompt offers a confirm and a decline button | ✅ PASS <sub>Yes / No</sub> | ✅ PASS <sub>Delete / No</sub> |
| 9 | A11y: default focus on the safe (decline) button | ✅ PASS <sub>"No" is focused by default</sub> | ⚠️ WARN <sub>"Delete" is focused by default — destructive default; Enter would delete</sub> |
| 10 | Network: section action actionId=c8c99fa8… → 200 | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> |
| 11 | Network: record operation 2a7de962… referenced (prompt call or action metadata) | ✅ PASS <sub>getPageDataListSectionAction metadata references recordOperationId (HTTP 200)</sub> | ✅ PASS <sub>getPageDataListSectionAction metadata references recordOperationId (HTTP 200)</sub> |
| 12 | Decline ("No") closes the prompt | ✅ PASS | ✅ PASS |
| 13 | SAFETY: row count unchanged — nothing deleted | ✅ PASS <sub>16 rows before and after</sub> | ✅ PASS <sub>16 rows before and after</sub> |
| 14 | Page intact after flow (section still rendered) | ✅ PASS | ✅ PASS |
| 15 | No new console errors during the flow | ✅ PASS <sub>none</sub> | ✅ PASS <sub>none</sub> |
| 16 | SAFETY: no data-form save issued | ✅ PASS <sub>no save/submit call on any CRM service</sub> | ✅ PASS <sub>no save/submit call on any CRM service</sub> |
| 17 | SAFETY: no record operation performed | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> |

## [4042061] Action — Delete phone number — ✅ PASS

- Feature: Constituent Spouse Update — Contact information actions
- Component ID: `b6b3e68d-c733-4097-96f0-b7cab6a90efc`
- Condition: =Fields!CONTACTTYPECODE = 2
- Classic UI record: Relationship: Eric A. Adamson - Anne Adamson (Spouse tab = Anne)
- New UI record: Relationship: Eric A. Adamson - Anne Adamson (Spouse tab = Anne)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Constituent Spouse Update" loads for record | ✅ PASS <sub>title="Update contact information - Anne Adamson - Blackbaud CRM"</sub> | ✅ PASS <sub>title="Update contact information - Blackbaud CRM"</sub> |
| 2 | Tab under test is selected | ✅ PASS <sub>tab="Anne Adamson"</sub> | ✅ PASS <sub>tab="Anne Adamson"</sub> |
| 3 | Section "Contact information" renders | ✅ PASS <sub>heading="Contact information"</sub> | ✅ PASS <sub>heading="Contact information (16)"</sub> |
| 4 | Data list has a "Phone number" row | ✅ PASS <sub>16 data rows; using first "Phone number" row</sub> | ✅ PASS <sub>16 data rows; using first "Phone number" row</sub> |
| 5 | Row actions for "Phone number" row include "Delete" | ✅ PASS <sub>"Delete" available on "Phone number" row</sub> | ✅ PASS <sub>"Delete" available on "Phone number" row</sub> |
| 6 | "Delete" shows a confirmation prompt | ✅ PASS | ✅ PASS |
| 7 | Prompt text is "Are you sure you want to delete this phone number?" | ✅ PASS <sub>observed "Are you sure you want to delete this phone number?"</sub> | ✅ PASS <sub>observed "Are you sure you want to delete this phone number?"</sub> |
| 8 | Prompt offers a confirm and a decline button | ✅ PASS <sub>Yes / No</sub> | ✅ PASS <sub>Delete / No</sub> |
| 9 | A11y: default focus on the safe (decline) button | ✅ PASS <sub>"No" is focused by default</sub> | ⚠️ WARN <sub>"Delete" is focused by default — destructive default; Enter would delete</sub> |
| 10 | Network: section action actionId=b6b3e68d… → 200 | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> |
| 11 | Network: record operation 9607c710… referenced (prompt call or action metadata) | ✅ PASS <sub>getPageDataListSectionAction metadata references recordOperationId (HTTP 200)</sub> | ✅ PASS <sub>getPageDataListSectionAction metadata references recordOperationId (HTTP 200)</sub> |
| 12 | Decline ("No") closes the prompt | ✅ PASS | ✅ PASS |
| 13 | SAFETY: row count unchanged — nothing deleted | ✅ PASS <sub>16 rows before and after</sub> | ✅ PASS <sub>16 rows before and after</sub> |
| 14 | Page intact after flow (section still rendered) | ✅ PASS | ✅ PASS |
| 15 | No new console errors during the flow | ✅ PASS <sub>none</sub> | ✅ PASS <sub>none</sub> |
| 16 | SAFETY: no data-form save issued | ✅ PASS <sub>no save/submit call on any CRM service</sub> | ✅ PASS <sub>no save/submit call on any CRM service</sub> |
| 17 | SAFETY: no record operation performed | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> |

## [3968677] Tab — Tab - Lockbox — ✅ PASS

- Feature: Revenue Transaction — Lockbox tab / section / Edit
- Component ID: `3df7bbd7-6ba9-496d-ac14-033bc3527738`
- Classic UI record: Payment rev-10001863 — Julie M. Bach, $33,333.00 Check, 12/10/2025
- New UI record: Payment rev-10001863 — Julie M. Bach, $33,333.00 Check, 12/10/2025

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Revenue Transaction" loads for record | ✅ PASS <sub>title="12/10/2025 Payment: $33,333.00 - Details - Blackbaud CRM"</sub> | ✅ PASS <sub>title="12/10/2025 Payment: $33,333.00 - Blackbaud CRM"</sub> |
| 2 | Tab "Lockbox" is visible in the tab strip | ✅ PASS <sub>tabs: Details \| Benefits \| Matching Gifts \| Letters \| Attributes \| Documentation \| GL Distributions \| Tributes \| Gift Aid Refunds \| Lockbox \| Adjustment History</sub> | ✅ PASS <sub>tabs: Details \| Benefits \| Matching Gifts \| Letters \| Attributes \| Documentation \| GL Distributions \| Tributes \| Gift Aid Refunds \| Lockbox \| Adjustment History</sub> |
| 3 | Clicking the tab selects it | ✅ PASS | ✅ PASS |
| 4 | URL reflects the tab id (3df7bbd7…) | ✅ PASS <sub>/5740ux/webui/webshellpage.aspx?databaseName=5740ux#pageType=p&pageId=387f861b-6c03-486c-9ff5-9cc5bb7a5275&tabId=3df7bbd7-6ba9-496d-ac14-033bc3527738&recordId=ef235396-9136-4272-ad44-edbe0f00c034</sub> | ✅ PASS <sub>/infinity/ecrm/pages/387f861b-6c03-486c-9ff5-9cc5bb7a5275/records/ef235396-9136-4272-ad44-edbe0f00c034?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky&387f861b-6c03-486c-9ff5-9cc5bb7a5275-active-tab=3df7bbd7-6ba9-496d-ac14-033bc3527738</sub> |
| 5 | Tab hosts section "Lockbox" | ✅ PASS | ✅ PASS |
| 6 | A11y: tab is keyboard reachable and focused after activation | ✅ PASS <sub>focused: <a> "Lockbox"</sub> | ✅ PASS <sub>focused: <a> "Lockbox"</sub> |
| 7 | No new console errors while switching tabs | ✅ PASS <sub>none</sub> | ✅ PASS <sub>none</sub> |

## [3968677] Tab — Tab - Lockbox (negative) — ✅ PASS

- Feature: Revenue Transaction — Lockbox tab / section / Edit
- Component ID: `3df7bbd7-6ba9-496d-ac14-033bc3527738`
- Classic UI record: Pledge 7/3/2026 $10.00 — ABC Learning Center (ISPAYMENT = false)
- New UI record: Pledge 7/3/2026 $10.00 — ABC Learning Center (ISPAYMENT = false)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Revenue Transaction" loads for negative record | ✅ PASS <sub>title="7/3/2026 Pledge: $10.00 - Details - Blackbaud CRM"</sub> | ✅ PASS <sub>title="7/3/2026 Pledge: $10.00 - Blackbaud CRM"</sub> |
| 2 | Tab "Lockbox" is ABSENT (Visible= condition false) | ✅ PASS <sub>tabs present: Details \| Installment/Write-off Activity \| Benefits \| Recognition \| Solicitors \| Letters \| Attributes \| Documentation \| GL Distributions \| Tributes \| Campaigns \| Business Units \| Currency Revaluations</sub> | ✅ PASS <sub>tabs present: Details \| Installment/Write-off Activity \| Benefits \| Recognition \| Solicitors \| Letters \| Attributes \| Documentation \| GL Distributions \| Tributes \| Campaigns \| Business Units \| Currency Revaluations</sub> |

## [3968678] Section — Section - Lockbox — ✅ PASS

- Feature: Revenue Transaction — Lockbox tab / section / Edit
- Component ID: `ab57eeda-b7ba-417d-be56-f33429bd4e68`
- Classic UI record: Payment rev-10001863 — Julie M. Bach, $33,333.00 Check, 12/10/2025
- New UI record: Payment rev-10001863 — Julie M. Bach, $33,333.00 Check, 12/10/2025

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Revenue Transaction" loads for record | ✅ PASS <sub>title="12/10/2025 Payment: $33,333.00 - Lockbox - Blackbaud CRM"</sub> | ✅ PASS <sub>title="12/10/2025 Payment: $33,333.00 - Blackbaud CRM"</sub> |
| 2 | Tab hosting the section can be activated | ✅ PASS | ✅ PASS |
| 3 | Section "Lockbox" renders with its caption | ✅ PASS <sub>heading="Lockbox"</sub> | ✅ PASS <sub>heading="Lockbox"</sub> |
| 4 | Expected fields render: Lockbox, Batch number, Batch sequence | ✅ PASS <sub>3 fields rendered</sub> | ✅ PASS <sub>3 fields rendered</sub> |
| 5 | Network: createDataFormSession (view form f7afaa09…) → 200 | ✅ PASS <sub>createDataFormSession HTTP 200</sub> | ✅ PASS <sub>createDataFormSession HTTP 200</sub> |
| 6 | No new console errors while rendering the section | ⚠️ WARN <sub>9 new: af.toUpperCase is not a function ‖ ad.data.indexOf is not a function ‖ ad.indexOf is not a function ‖ af.toUpperCase is not a function ‖ ad.data.indexOf is not a function ‖ ad.indexOf is not a function ‖ af.toUpperCase is not a function ‖ ad.data.indexOf is not a function ‖ ad.indexOf is not a function</sub> | ✅ PASS <sub>none</sub> |

## [3968679] Action — Edit (Lockbox) — ✅ PASS

- Feature: Revenue Transaction — Lockbox tab / section / Edit
- Component ID: `b2329e02-86c8-4010-b2a6-efe2f56fd3ca`
- Classic UI record: Payment rev-10001863 — Julie M. Bach, $33,333.00 Check, 12/10/2025
- New UI record: Payment rev-10001863 — Julie M. Bach, $33,333.00 Check, 12/10/2025

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Revenue Transaction" loads for record | ✅ PASS <sub>title="12/10/2025 Payment: $33,333.00 - Lockbox - Blackbaud CRM"</sub> | ✅ PASS <sub>title="12/10/2025 Payment: $33,333.00 - Blackbaud CRM"</sub> |
| 2 | Tab under test is selected | ✅ PASS <sub>tab="Lockbox"</sub> | ✅ PASS <sub>tab="Lockbox"</sub> |
| 3 | Section "Lockbox" renders | ✅ PASS <sub>heading="Lockbox"</sub> | ✅ PASS <sub>heading="Lockbox"</sub> |
| 4 | Section header shows "Edit" button | ✅ PASS | ✅ PASS |
| 5 | "Edit" opens a form dialog | ✅ PASS | ✅ PASS |
| 6 | Dialog title is "Edit lockbox revenue" | ✅ PASS <sub>observed "Edit lockbox revenue"</sub> | ✅ PASS <sub>observed "Edit lockbox revenue"</sub> |
| 7 | Form renders ≥ 3 field(s) | ✅ PASS <sub>3 visible controls</sub> | ✅ PASS <sub>3 visible controls</sub> |
| 8 | Expected field labels present (classic ↔ new UI parity subset) | ✅ PASS <sub>all present: Lockbox, Batch number, Batch sequence</sub> | ✅ PASS <sub>all present: Lockbox, Batch number, Batch sequence</sub> |
| 9 | Rendered field labels | ℹ️ INFO <sub>Lockbox, Batch number, Batch sequence</sub> | ℹ️ INFO <sub>Lockbox, Batch number, Batch sequence</sub> |
| 10 | A11y: focus moves into the dialog on open | ✅ PASS <sub>first control focused: "Lockbox:"</sub> | ✅ PASS <sub>div focused: "Edit lockbox revenueShow help content for"</sub> |
| 11 | Network: section action actionId=b2329e02… → 200 | ✅ PASS <sub>getPageDataFormSectionAction HTTP 200</sub> | ✅ PASS <sub>getPageDataFormSectionAction HTTP 200</sub> |
| 12 | Network: createDataFormSession dataFormInstanceId=1fc17b20… → 200 | ✅ PASS <sub>createDataFormSession HTTP 200</sub> | ✅ PASS <sub>createDataFormSession HTTP 200</sub> |
| 13 | A11y: Escape closes the dialog | ✅ PASS | ✅ PASS |
| 14 | Cancel closes the dialog without saving | 🚫 N/A <sub>already closed via Escape</sub> | 🚫 N/A <sub>already closed via Escape</sub> |
| 15 | Page intact after flow (section still rendered) | ✅ PASS | ✅ PASS |
| 16 | No new console errors during the flow | ✅ PASS <sub>none</sub> | ✅ PASS <sub>none</sub> |
| 17 | SAFETY: no data-form save issued | ✅ PASS <sub>no save/submit call on any CRM service</sub> | ✅ PASS <sub>no save/submit call on any CRM service</sub> |
| 18 | SAFETY: no record operation performed | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> |
