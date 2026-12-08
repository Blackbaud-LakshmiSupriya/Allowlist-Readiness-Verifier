# Checklist results — 2026-10-27 13:23

| Story | Component | Classic UI | New UI | Outcome |
|---|---|---|---|---|
| 4017421 | Action — Add | ✅ PASS | ✅ PASS | ✅ PASS |

## [4017421] Action — Add — ✅ PASS

- Feature: Wealth and Ratings Page — Model scores and ratings actions
- Component ID: `5faff0ee-25af-426d-9367-72872d7438ca`
- Classic UI record: Eric A. Adamson (constituent)
- New UI record: Eric A. Adamson (constituent)

| # | Check | Classic UI | New UI |
|---|---|---|---|
| 1 | Page "Wealth and Ratings Page" loads for record | ✅ PASS <sub>title="Eric A. Adamson - Wealth and Ratings - Model Scores - Blackbaud CRM"</sub> | ✅ PASS <sub>title="Eric A. Adamson - Wealth and Ratings - Blackbaud CRM"</sub> |
| 2 | Tab under test is selected | ✅ PASS <sub>tab="Model Scores"</sub> | ✅ PASS <sub>tab="Model Scores"</sub> |
| 3 | Section "Model scores and ratings" renders | ✅ PASS <sub>heading="Model scores and ratings"</sub> | ✅ PASS <sub>heading="Model scores and ratings (0)"</sub> |
| 4 | Section header shows "Add" button | ✅ PASS | ✅ PASS |
| 5 | "Add" opens a form dialog | ✅ PASS | ✅ PASS |
| 6 | Dialog title is "Add a model scores and ratings attribute" | ✅ PASS <sub>observed "Add a model scores and ratings attribute"</sub> | ✅ PASS <sub>observed "Add a model scores and ratings attribute"</sub> |
| 7 | Form renders ≥ 1 field(s) | ✅ PASS <sub>5 visible controls</sub> | ✅ PASS <sub>5 visible controls</sub> |
| 8 | Rendered field labels | ℹ️ INFO <sub>Category, Value, Start date, End date, Comment</sub> | ℹ️ INFO <sub>Category, Value, Start date, End date, Comment</sub> |
| 9 | A11y: focus moves into the dialog on open | ✅ PASS <sub>first control focused: "Category:"</sub> | ✅ PASS <sub>div focused: "Add a model scores and ratings attributeShow help content fo"</sub> |
| 10 | Network: section action actionId=5faff0ee… → 200 | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> | ✅ PASS <sub>getPageDataListSectionAction HTTP 200</sub> |
| 11 | Network: createDataFormSession dataFormInstanceId=77e2beb6… → 200 | ✅ PASS <sub>createDataFormSession HTTP 200</sub> | ✅ PASS <sub>createDataFormSession HTTP 200</sub> |
| 12 | A11y: Escape closes the dialog | ✅ PASS | ✅ PASS |
| 13 | Cancel closes the dialog without saving | 🚫 N/A <sub>already closed via Escape</sub> | 🚫 N/A <sub>already closed via Escape</sub> |
| 14 | Page intact after flow (section still rendered) | ✅ PASS | ✅ PASS |
| 15 | No new console errors during the flow | ✅ PASS <sub>none</sub> | ✅ PASS <sub>none</sub> |
| 16 | SAFETY: no data-form save issued | ✅ PASS <sub>no save/submit call on any CRM service</sub> | ✅ PASS <sub>no save/submit call on any CRM service</sub> |
| 17 | SAFETY: no record operation performed | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> | ✅ PASS <sub>no perform/execute/delete call on any CRM service</sub> |
