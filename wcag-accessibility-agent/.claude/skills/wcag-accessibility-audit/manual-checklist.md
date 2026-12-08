# Guided Manual WCAG 2.2 Checklist

Automated tools (axe-core) reliably catch roughly a third of WCAG failures —
mostly Robust (4.x) and some Perceivable (1.x) issues. Everything below
requires driving the actual browser (Claude in Chrome tools, or
`scripts/drive.js` over CDP) or visual/DOM judgment. Run through each
section against the target app. Record every finding as:
`{criterion, page/URL, element, what you observed, severity, steps to reproduce}`.

For a **component/form-scoped audit** (a single user story), sections 1, 2,
5, 8, 9, 11, 12 (if the form has a grid), and 13 are the minimum. Skip
sections that don't apply, and say so in the report rather than silently
omitting them.

Tool names: steps mention Claude in Chrome tools (`read_page`, `find`,
`javascript_tool`, `computer`). With drive.js, the equivalents are `aria` /
`axTree` for the tree, `inspect` for ARIA wiring, `press` + `focus` /
`tabTrace` for keyboard, and `screenshot`. For computed styles or sizes,
run the same JavaScript through Playwright in an ad-hoc script.

Severity scale: **Critical** (blocks task completion for AT/keyboard users) ·
**Serious** (major friction/confusion) · **Moderate** (usable but non-compliant)
· **Minor** (cosmetic/edge case).

## 1. Keyboard operability (2.1.1, 2.1.2, 2.4.3, 2.4.7, 2.4.11)

1. Click into the page body (not on any control), then press `Tab`
   repeatedly (drive.js `tabTrace`, or the `computer` tool's `key` action),
   taking a screenshot after each press.
2. For each stop, confirm: a visible focus indicator is present (2.4.7); the
   focused element is not entirely hidden behind sticky headers/footers
   (2.4.11, new in WCAG 2.2; `tabTrace` flags `obscured` / `offscreen`, but
   confirm on the screenshot); the order matches the visual reading order
   (2.4.3).
3. Confirm every interactive element reachable by mouse is also reachable
   by keyboard, and every element can be both entered and exited with the
   keyboard alone — no keyboard trap (2.1.2). Pay special attention to
   modals, date pickers, and custom dropdowns/comboboxes.
4. Confirm `Enter`/`Space` activates buttons and links as expected, and
   `Esc` closes modals/menus and returns focus to the trigger element.

## 2. Focus & context changes (3.2.1, 3.2.2)

1. Tab into each form field and menu; confirm focus alone never triggers a
   navigation, submission, or unannounced content change.
2. Confirm changing a form field's value doesn't auto-submit or jump
   context without warning.

## 3. Document structure (1.3.1, 2.4.1, 2.4.6)

1. Pull the accessibility tree (`read_page` with filter "all", or drive.js
   `aria`) and extract the heading sequence (h1–h6). Confirm visual
   headings are marked up as headings and headings describe the content
   that follows (1.3.1, 2.4.6). A single `h1` and no skipped levels are
   best practice, not WCAG requirements: report a skipped level as Minor
   unless it misrepresents the structure.
2. Confirm landmark regions exist and are sensible: one `main`, `nav`,
   `header`/`banner`, `footer`/`contentinfo` — not more than one `main` per
   page, no interactive content orphaned outside any landmark.
3. Confirm there is a way to bypass repeated blocks (2.4.1). A "skip to
   main content" link is the usual technique, but landmarks or headings
   also satisfy 2.4.1, so a missing skip link alone is not a failure when
   those are in place.
4. Confirm the page has a descriptive `<title>` (2.4.2) and a valid `lang`
   on `<html>` (3.1.1). axe checks presence; judge whether the title is
   meaningful.

## 4. Images & non-text content (1.1.1)

1. List every `<img>`, icon-font, and SVG-as-button via `read_page`/`find`.
2. Judge alt text quality, not just presence: decorative images should have
   `alt=""` or `role="presentation"`; informative images need alt text that
   conveys the same information a sighted user gets; images that are also
   links/buttons need alt text describing the destination/action, not just
   the picture. Flag filler like `alt="image"` or the filename.

## 5. Color & contrast beyond axe (1.4.1, 1.4.3, 1.4.11)

1. Spot-check text over images/gradients, disabled-looking-but-actionable
   controls, and placeholder text using `javascript_tool` to read
   `getComputedStyle` color/background and compute contrast ratio.
2. Confirm color is never the only signal for state (error fields, required
   fields, links in body text) — look for an icon/underline/text label too.

## 6. Reflow & zoom (1.4.10, 1.4.4)

1. Resize the viewport to simulate 400% zoom on a 1280px design (≈320 CSS
   px wide) and to 200% text zoom. Screenshot the result.
2. Confirm no horizontal scrolling is required for body text, no content or
   functionality is lost or overlapping.

## 7. Target size & dragging (2.5.7, 2.5.8 — new in WCAG 2.2)

1. axe's `target-size` rule (tag `wcag22aa`) covers most of 2.5.8; review
   its `incomplete` results by hand. For anything axe can't judge, measure
   bounding boxes of interactive controls (buttons, links, icon-buttons,
   checkboxes). Flag any smaller than 24×24 CSS px that isn't exempt
   (inline text link, enough spacing around it, or an equivalent
   larger-target alternative).
2. Identify any drag-and-drop interaction (reordering, sliders) and confirm
   a single-pointer, non-dragging alternative exists (e.g., up/down buttons).

## 8. Forms (1.3.5, 3.3.1, 3.3.2, 3.3.7, 3.3.8, 4.1.2)

1. Confirm every input has a programmatically associated label
   (`<label for>`, `aria-label`, or `aria-labelledby`) — check via
   `read_page`, not just visual proximity.
2. Confirm required fields and input format expectations are stated in
   text, not color/placeholder alone; error messages are specific and
   programmatically associated with the field (`aria-describedby`).
3. Redundant entry (3.3.7, new in 2.2): in multi-step flows, confirm
   previously entered information is not asked for again without being
   pre-filled or offered as a selection.
4. Accessible authentication (3.3.8, new in 2.2): confirm login doesn't
   rely solely on a cognitive function test (e.g., puzzle, memorized
   password with no paste/password-manager support) without an alternative.

## 9. Custom widgets & ARIA (4.1.2, 1.3.1)

1. For any custom component (tabs, accordions, comboboxes, modals, toasts),
   confirm correct ARIA role/name/state via `read_page`, and that state
   changes (expanded/selected/checked) are exposed and update as the UI
   changes.
2. Confirm dynamic content updates (toasts, validation errors, live
   search results) are announced via an `aria-live` region or focus
   management — not silently inserted into the DOM.

## 10. Media (1.2.1–1.2.5)

1. For any audio/video, confirm captions and, where applicable, a
   transcript or audio description track is present or linked.

## 11. Modal dialogs (2.4.3, 2.1.2, 4.1.2)

Most "edit X form" user stories are modals, so run this section for every
dialog in scope.

1. **Name and role:** the dialog exposes `role=dialog` (or `alertdialog`)
   with a name, usually via `aria-labelledby` pointing at its heading, and
   `aria-modal=true` (or the background is `inert`).
2. **Initial focus:** immediately after opening, focus is inside the dialog
   on something meaningful: the heading, the first field, or the dialog
   itself. A finding if focus stays on the trigger outside the dialog, or
   lands on a generic container whose "name" is a run-on of all the text in
   the panel.
3. **Focus containment:** Tab and Shift+Tab cycle within the dialog and
   never reach the page behind it. (Trapping focus in a modal is correct.
   A 2.1.2 failure is being unable to get *out* by any keyboard means,
   including Escape/Cancel.)
4. **Escape closes the dialog** and **focus returns to the trigger** that
   opened it. A finding if focus drops to `<body>` or the top of the page.
5. **Close button** (×) has an accessible name ("Close", "Close dialog").
   Check where it sits in the tab order; last is acceptable, but note it.
6. **The page comes back after close.** Modals hide the rest of the page
   with `aria-hidden`/`inert` while open, and must undo it on close. Run
   `axTree` (roles: heading, tab, button) on the page before opening and
   again after closing, and compare the counts. Repeat for **every close
   path**: Cancel, ×, Escape, Escape from a nested popup, and especially
   *open a nested dialog (search/lookup) → close it → close the outer
   form*. Stacked modals are where the restore breaks. If the tree comes
   back empty, the page is invisible to screen readers until reload.
   Treat that as Critical.
7. **Nested popups (autocomplete, date pickers, lookups):** Escape closes
   the popup only, not the dialog. A popup rendered outside an
   `aria-modal` dialog is hidden from assistive tech, so check that its
   options are reachable (listbox/option roles or `aria-activedescendant`)
   and that "No matches" feedback is in a live region (4.1.3).
8. **Escape / focus logging rules.** Use these verdicts consistently:

   | Check | Verdict |
   |---|---|
   | Modal closes on Escape | ✅ expected, not a bug |
   | Focus returns to the trigger after closing | must pass, else ❌ **2.4.3** |
   | Escape closes an open dropdown/picker first, not the whole form | must pass, else ❌ **2.1.1** |
   | A non-modal or full-page form closes on Escape | ⚠️ log as unexpected behaviour |
   | Entered data lost with no warning | ⚠️ usability note (3.3.4 covers submissions, not unsaved input) |

## 12. Editable data grids (2.1.1, 2.4.7, 4.1.2, 1.3.1, 3.2.1)

Grid widgets (ag-Grid, SKY UX data grids, etc.) are the highest-risk
component type for keyboard and screen reader bugs. Test them the way the
ARIA grid pattern defines them:

1. **Tab treats the grid as one stop;** arrow keys move between cells.
   Tab skipping individual rows is expected in this pattern and is not a
   finding. It *is* a finding if arrow keys don't reach every row and cell
   either.
2. **Every stop is visible.** Look for focus proxies with zero width or
   height (`zeroSize: true` in `tabTrace`). A stop the user can't see fails
   2.4.7.
3. **Editing by keyboard:** Enter or F2 starts editing a cell; Enter or Tab
   commits it; **Escape cancels only that cell's edit.** If Escape in a cell
   editor closes the whole dialog, every unsaved change in the form is one
   keystroke from being lost. Record it (3.2.1 / predictability) with the
   exact steps.
4. **Selection checkboxes identify their row:** "Select Alex Group", not an
   identical "Press Space to toggle row selection (unchecked)" on every
   row. Duplicate or instruction-style names fail 4.1.2/2.4.6: the
   checked/unchecked state belongs in `aria-checked`, and the name should
   say *which* row. The header checkbox should read as "Select all rows".
5. **Structure:** controls placed in a grid row (an "Add row" button, for
   example) must sit inside a `gridcell`. axe reports `aria-required-children`
   when they don't. Empty `rowgroup`s are minor noise.
6. **Pointer parity:** if one click opens a cell editor, the keyboard route
   to the same editor has to exist too (item 3).

## 13. Accessible-name verification (4.1.2, 2.5.3, 1.3.2)

This pass is what lets you say "these labels will be announced as X" with
evidence rather than a guess.

1. Run `axTree` (drive.js) scoped to the component. It reads Chromium's
   real accessibility tree, which is what the OS accessibility API gives
   NVDA/JAWS/Narrator.
2. For every interactive control, check the computed name:
   - not empty (`flags.unnamed`)
   - unique within its context (`flags.duplicateNames`)
   - a label, not an instruction (`flags.instructionAsName`)
   - **contains the visible label text** (2.5.3 Label in Name). Voice-control
     users say what they see, so a visible "Distribute" needs a name that
     includes "Distribute".
3. Read `readingOrder` top to bottom: it is the order a screen reader's
   virtual cursor follows. Compare it with the visual layout; CSS
   reordering (flex/grid `order`, absolute positioning) makes them diverge
   (1.3.2 Meaningful Sequence).

What this proves, and what it doesn't: see "What DOM-level evidence can
and can't prove" in SKILL.md before writing conclusions about screen
readers.

## 14. Other A/AA criteria to spot-check (page, flow and crawl scope)

These are easy to miss because neither axe nor the scripted auditors test
them. For a component audit, list them under "Not tested" unless the
component is affected.

- **1.3.4 Orientation:** content works in portrait and landscape; nothing
  is locked to one.
- **1.4.12 Text spacing:** apply line-height 1.5, paragraph
  spacing 2×, letter spacing 0.12em, word spacing 0.16em (a bookmarklet or
  injected stylesheet). No text is clipped or overlapping.
- **1.4.13 Content on hover or focus:** tooltips and help popovers can be
  dismissed with Escape without moving focus, can be hovered without
  vanishing, and stay until dismissed. Truncated text revealed only by a
  mouse-only `title` tooltip also fails 2.1.1 for keyboard users.
- **2.2.1 Timing adjustable:** session timeouts warn the user and let them
  extend (at least 20 seconds to respond). Relevant for long CRM forms.
- **2.4.5 Multiple ways:** a page can be found by more than one route
  (navigation, search, site map).
- **3.2.3 / 3.2.4 Consistency:** navigation and repeated components keep
  the same order and names across pages.
- **3.2.6 Consistent help (new in 2.2):** help links or contact details
  appear in the same relative place on each page.
- **3.3.3 / 3.3.4 Errors:** error messages suggest a fix; legal, financial
  or data-changing submissions can be reviewed, corrected or reversed.
  This needs a submit, so test it only in a test environment with the
  user's explicit approval.

---

Compile every finding from this checklist alongside the automated axe-core
results (`scripts/scan.js` output) into the final report, grouped by WCAG
success criterion, with severity and a concrete fix recommendation.
