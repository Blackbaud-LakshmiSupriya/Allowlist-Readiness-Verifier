# Blackbaud CRM (Infinity / SKY UX) — test records and known defects

Read this when the target is Blackbaud CRM (`app.blackbaud.com/infinity/ecrm`).
Facts below were true when last verified (dates given). The app changes, so
confirm each record still fits before relying on it, and re-test known defects
instead of assuming them.

## Test environment

"Dev Support CRM": `https://app.blackbaud.com/infinity/ecrm?envid=t-NAN3JMC3rkCLUbzZyHNnPQ`.
SSO normally signs the launch-browser.js profile in automatically. A cookie
banner appears in fresh profiles; it can't always be dismissed by role and can
be ignored unless it covers the form.

## Known test records

Append `?envid=t-NAN3JMC3rkCLUbzZyHNnPQ&svcid=ecrmsky` to each URL.

| Record | URL | Reaches | Verified |
|---|---|---|---|
| Constituent Mark D. Adamson (Lookup ID 315222) | `https://app.blackbaud.com/infinity/ecrm/pages/88159265-2b7e-4c7b-82a2-119d01ecd40f/records/9f5d5a07-325f-4d58-8608-10e9cab49518` | **Has a spouse since 2026-10-27** (Autumn Smith, saved during the US 4009914 re-test), so "Add spouse" no longer shows here; use a constituent without a spouse for that form. Still good for Revenue → Recognition / Tributes sub-tabs | 2026-10-27 |
| Constituent John Smith (Lookup ID 8-10003242, no spouse) | `https://app.blackbaud.com/infinity/ecrm/pages/88159265-2b7e-4c7b-82a2-119d01ecd40f/records/386abb82-66fa-4c2b-9409-567a59df8183` | Add a spouse: Overview → Primary Relationships → **"Add spouse"**. Run audit-form.js **without** `--allow-save` to keep it spouse-free; afterwards find another via Home → Constituent search → Last name "Smith" | 2026-10-27 |
| Payment 9/17/2026 $5,000.00 (rev-10002278) | `https://app.blackbaud.com/infinity/ecrm/pages/387f861b-6c03-486c-9ff5-9cc5bb7a5275/records/6a64e2f0-aa91-4441-84d4-e0d7e28ff175` | Add a matching gift claim: Matching Gifts tab → Add. Edit recognition credits: Application details → ••• "Donation" → Go to revenue → Recognition tab → Edit recognition credits. Has **no** tributes | 2026-09-29 |
| Pledge 6/25/2026 $10.00 (rev-10002001) | `https://app.blackbaud.com/infinity/ecrm/pages/387f861b-6c03-486c-9ff5-9cc5bb7a5275/records/28ce5e78-5894-4bbf-9e10-403cf0794436` | Edit tribute: Tributes tab (exact name — "Attributes" also matches "Tributes") → row ••• "Context menu" → Edit | 2026-10-20 |

Navigation notes:
- Record side navigation items are `tab`.
- Overview tiles hold `button`s.
- Row menus are a button named "Context menu" with `menuitem`s.
- Lazy tiles load as the page settles, so `waitFor` the trigger rather than
  sleeping.
- The same tab name exists at different record levels. The constituent's
  Revenue → Recognition is not the revenue record's Recognition tab.

## Known cross-form defects (SKY UX modal / lookup components)

Seen on several converted forms, which suggests shared components. When one
reproduces, say so in the report and recommend one component-level fix.

1. **Stacked-modal `aria-hidden` leftover — Critical, 4.1.2.**
   - Repro: open a nested search or add form from the form, close it, then
     close the form.
   - Effect: `APP-ROOT` keeps `aria-hidden="true"` and the page AX tree drops
     to 0 nodes until reload.
   - Seen on: Add a matching gift claim (US 4016545), Add a spouse
     (US 4009914).
2. **SKY autocomplete lookups and dropdowns:**
   - Escape with any popup open closes the whole dialog (2.1.1). Seen on the
     Spouse lookup, relationship-type dropdowns and the datepicker calendar.
   - The popup renders outside the dialog and its container has no listbox
     role. Items do have `role=option` once there are results; the "No
     matches" state has none. The visually highlighted option isn't exposed
     (no `aria-activedescendant`, `aria-selected` false), so Enter picks an
     option the screen-reader user never heard (4.1.2).
   - Relationship-type lists start with a blank, unnamed option.
   - "No matches found" isn't announced (4.1.3).
   - Typing filters by substring ("Hus" → Ex-husband first), so press
     ArrowDown before Enter when filling test data.
3. **Focus to `<body>` when an add form closes (2.4.3)**, including closing
   nested "Add an individual". Edit tribute returned focus correctly, so this
   varies.
4. **Initial focus on the modal scroll region**, with `aria-describedby`
   covering the whole form.
5. **Help-button text in the dialog name**, e.g. "Add a spouse Show help
   content for Add a spouse".
6. **Required not exposed on lookup fields that show an asterisk.** On Add a
   spouse (2026-10-27), errors set `aria-invalid` and `aria-errormessage` but
   not `aria-describedby`, so Narrator gets no error text on the field. The
   error is announced once via an alert, and focus moves to the field. The
   error stays on screen after the field is fixed.
7. **Grids and menus:**
   - ag-Grid header button nested in a button, with `aria-sort` on the
     button (axe `nested-interactive`, `aria-allowed-attr`).
   - Row "Context menu" doesn't name its row.
   - Menu items wrap a focusable button, so they're announced as "button".
   - The actions column header reads "CONTEXT".
8. **Jargon names:** "Close modal", "CURRENCYACTION", lowercase "add X".
9. **Row "Context menu" doesn't load by keyboard (Serious, 2.1.1).**
   - Repro: on a freshly loaded page, focus the row ••• button and press
     Enter.
   - Effect: the menu stays on "Loading..." forever. A mouse click loads
     Edit/Delete, and only after that does Enter work.
   - Seen on the Tributes grids (pledge record, and constituent Revenue →
     Tributes) on 2026-10-26.
   - Always test row menus on a freshly reloaded page, keyboard first.
     `audit-grid.js` does this.
10. **Sorting a grid column with Enter drops focus to the page body
    (Serious, 2.4.3).** Seen on Tributes grids on 2026-10-26.
11. **SKY datepicker calendar (Serious, 4.1.2).** On open, focus goes to an
    unnamed container `DIV` (Narrator: "group"), and arrow keys move only the
    visual highlight, so dates are never announced. Weekday column headers
    are named "7777", "1111"… Picking a date with Enter returns focus to
    the calendar button (correct). Seen on Add a spouse, 2026-10-27.

Fixed since first found:
- "+ Spouse" entry point was named only "Spouse" → now "Add spouse"
  (2026-10-26).

## Past audits (for comparison)

| Story | Form | Result |
|---|---|---|
| 4016545 | Add a matching gift claim | 1 Critical, 4 Serious, 4 Moderate, 3 Minor |
| 4009865 | Edit tribute | 2 Serious (grid headers; row menu not keyboard-operable on a fresh page, added on re-test), 3 Moderate, 2 Minor; dialog itself clean |
| 4009914 | Add a spouse | 1 Critical, 3 Serious, 4 Moderate, 2 Minor. Re-test 2026-10-27, all fields filled, validation and a real save: 1 Critical, 5 Serious, 6 Moderate, 5 Minor. Fixed: entry-point name, `aria-invalid` on errors. New: Escape closes the form from the dropdowns and the calendar, calendar dates not announced |
