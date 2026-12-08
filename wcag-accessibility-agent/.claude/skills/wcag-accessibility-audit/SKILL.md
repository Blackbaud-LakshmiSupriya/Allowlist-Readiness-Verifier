---
name: wcag-accessibility-audit
description: "Audit a web app, page, form, dialog, data grid, tab list, read-only record view, or user-story feature against WCAG 2.2 A/AA. Combines an automated axe-core scan with a hands-on keyboard, focus, and accessible-name review driven through Playwright (including SSO/MFA-gated internal apps via a CDP-attached browser) or Claude in Chrome, and produces a findings report with severities and fixes. Use this whenever the user asks to check accessibility or a11y, test WCAG/ADA/Section 508 compliance, audit a form or modal from a user story (e.g. an Azure DevOps story ID), check whether labels will be read correctly by screen readers (including Windows Narrator testing via UI Automation), verify keyboard navigation or focus order, or review a site for accessibility issues, even if they don't say 'audit' or 'WCAG' explicitly."
---

# WCAG 2.2 Accessibility Audit

WCAG 2.2 (A/AA) is the current W3C Recommendation: 86 success criteria,
including the 2.2 additions for focus not obscured, target size, dragging,
consistent help, redundant entry, and accessible authentication (4.1.1
Parsing is retired).

No single tool does a WCAG audit. axe-core reliably catches roughly a third
of issues, mostly markup and ARIA correctness. Keyboard operability, focus
behaviour, label quality, and reading order all require driving the UI and
judging what happens. This skill runs both passes, verifies names against
the browser's real accessibility tree, and merges everything into one
report.

## Defaults (unless the user or a project CLAUDE.md says otherwise)

- **Scope:** a component audit of the one form or dialog the user story
  names, at WCAG 2.2 AA.
- **Browser:** Playwright via `scripts/launch-browser.js` + `drive.js`,
  even if other browser tools exist.
- **Narrator pass:** on by default on Windows.
- **Read-only:**
  - never Save, Submit or Delete;
  - leave forms via Cancel;
  - confirm afterwards that the data is unchanged.
- **Output:** `reports/<story-id>-<short-slug>/` under the current working
  folder (create it). It holds `report.md` and `evidence/`. Offer a Word
  version via the `docx` skill.
- **Reply in chat:** the verdict and severity counts first, then the
  findings most severe first, each with its WCAG criterion. Then what
  works well, what wasn't tested, and the report path.
- **Blackbaud CRM targets:** read `references/blackbaud-crm.md` first. It
  has test records, how to reach known forms, and the defects already
  found in shared components.
- **First run on a machine:** if `scripts/node_modules` is missing, run
  `npm install` in `scripts/`.

## Step 1: Scope the audit

Settle these before touching the browser (ask only for what isn't already
given):

- **Scope level.** Pick one of:
  - *Component*: one form or dialog, usually from a user story like
    "Recognition tab > Recognition credits > Edit Recognition Credit form".
  - *Page*: a single page.
  - *Flow*: a sequence such as signup to checkout.
  - *Crawl*: N pages from a start URL.

  A component audit is deep and narrow; a crawl is broad and mostly
  automated.
- **Target and environment.** The URL, plus the UI path for component
  scope. Prefer a test or dev environment. If it's production, confirm with
  the user and keep the whole pass read-only (see Safety).
- **Conformance target.** WCAG 2.2 AA by default (the ADA/Section 508
  expectation). Ask only if AAA or a narrower set is wanted.
- **How to reach it.** Pick the access path:

| Situation | Path |
|---|---|
| Public, no login | `scripts/scan.js` headless (Step 3A) plus Claude in Chrome or drive.js for the manual pass |
| SSO/MFA app, and Playwright requested or Claude in Chrome unavailable | `scripts/launch-browser.js` + `scripts/drive.js` over CDP. Read `references/playwright-cdp.md` first |
| SSO/MFA app, and the user prefers their own Chrome | Claude in Chrome tools on a tab they've signed into |
| Unattended or CI gate | `scan.js --storage-state auth.json --fail-on serious` |

Never type credentials. If a sign-in page appears, the user completes it
in the window. Never point automation at the user's everyday browser
profile to borrow a session (it crashes if the browser is open, and
`launch-browser.js` refuses it).

## Step 2: Locate the target (component and flow scope)

User stories describe a UI path, not a URL, and the path is easy to get
subtly wrong. Walk it by discovery:

1. Take an aria snapshot of the page, click by the *real* role and name
   you see in it, `waitFor` the next level, and repeat.
2. Beware same-named tabs or sections at different record levels. Confirm
   the heading and controls match the story before testing, and note which
   record you used.
3. If a suitable record is hard to find, ask the user for one rather than
   browsing through real data.

`references/playwright-cdp.md` §3 covers the mechanics and the pitfalls
that cost time in practice.

## Step 3: Automated scan (axe-core)

Tags: `wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa`.

**A. Page or crawl scope:** `node scripts/scan.js --url <url> --max-pages 5 --output results/scan.json`.
Useful flags are `--storage-state`, `--wait-for`, `--exclude`, and
`--fail-on`; run `--help` for the rest. `npm install` in `scripts/` needs
npm registry access. scan.js needs `npx playwright install chromium`
first, or `--channel msedge` (or `chrome`) to use the installed browser.
Some managed Edge installs refuse a Playwright-launched instance; if
`--channel` fails, install Chromium instead (launch-browser.js is
unaffected and always uses the installed Edge or Chrome). If the sandbox can't reach npm, hand the user the `scripts/`
folder to run locally.

**B. Component scope, or an authenticated live tab:** scope axe to the
component so page-level noise doesn't bury the relevant results. With
drive.js, use `{"action":"axe","selector":"[role=dialog]"}`. With Claude in
Chrome, inject axe and call `axe.run(element, …)`.

Treat `incomplete` results as a to-do list, not a footnote: each one needs
a manual verdict (typically contrast over layered backgrounds). Record its
target so you can follow it up.

## Step 4: Manual review

**Fast path: one command per component type.** Pick the auditor that
matches what the story is about:

| Story is about… | Script | Key flags |
|---|---|---|
| An Add/Edit form that opens as a dialog | `audit-form.js` | `--open open.json` (steps that open it; mark `"trigger": true` on the button focus should return to) |
| A data list / grid on a tab or tile | `audit-grid.js` | `--page-url`, `--open` (steps to reach the tab), `--grid "<grid name>"` |
| A record's tab list (side navigation, tabs) | `audit-tabs.js` | `--page-url`, `--tablist "<name>"` (default: first visible) |
| A read-only view (tiles, Details panel, a tab's content) | `audit-view.js` | `--page-url`, `--open`, `--scope "<region or tab panel name>"` |

All four:
- reuse the same evidence layout;
- read Narrator (UIA) at every keyboard step;
- refuse Save/Delete (click, Enter or Space);
- write `audit-summary.json` and a `report-draft.md` with classified
  candidate findings.

They take about 1–5 minutes each. A story that touches several
components, such as a tab holding a grid whose row menu opens an edit
form, gets one run per component, merged into one report.

Details for the modal form auditor (the others follow the same idea).
Once you know how to open the form (Step 2), put those steps in a file.
For example, `open.json`:
`[{"action":"waitFor","role":"button","name":"Add spouse","exact":true,"timeout":90000},{"action":"click","role":"button","name":"Add spouse","exact":true}]`.
Then run one command:
```
node scripts/audit-form.js --open open.json --out reports/<id>-<slug> --story "<id>: <title>"
```
It reloads the page between scenarios and runs everything below in about
3–5 minutes:
- page baseline;
- initial focus, screenshot, aria tree, scoped axe and AX tree with name
  flags;
- visual-required vs `aria-required` per field;
- Narrator tree, and a Tab trace with a Narrator reading per stop;
- close paths (Cancel, Escape, Escape inside the first autocomplete, each
  nested search/add/calendar control), each checked for focus return and
  page restore;
- autocomplete popup exposure (listbox/options, inside the modal, live
  region, active option);
- **fields that start disabled:** it fills the enabled fields in order
  until the disabled ones enable, then tests each newly enabled field.
  - How it fills: lookups by typing `--seed` text (default "Smith") and
    picking the first real option, dates with today, and text with a
    sample value.
  - What it tests: dropdown exposure and keyboard selection, the calendar
    by keyboard, Escape inside each popup, and a Tab trace, axe and AX tree
    of the filled form, with Narrator readings.
- **validation:** it clears a required field and presses Save. Validation
  blocks that save, so nothing is written, and the script checks the
  announcement, focus, `aria-invalid`, error text and whether the error
  clears.

Never ask the user whether to fill dependent fields: the script does it by
default. A real save happens only with `--allow-save`, which writes data.
Pass it only when the user has said saving is fine (test environments). It
may use up the test record; for example, a constituent with a spouse no
longer shows "Add spouse". Opt out with `--no-fill` or `--no-validate`.

It writes `evidence/`, `audit-summary.json` and **`report-draft.md`**,
with candidate findings already classified (WCAG criterion and severity).

Then do the judgement part, which the script can't:
- **Verify** every candidate against its evidence. Look at the screenshots.
- **Add** what needs eyes:
  - visual headings not marked up;
  - label quality and wording;
  - axe "needs review" verdicts;
  - the entry point (trigger name, row menus, grid headers);
  - disabled fields with no explanation.
- **Compare** against the known defects in `references/blackbaud-crm.md`.
- **Finish** the placeholders and save the draft as `report.md`.

Use `drive.js` batches for anything outside the fast path: non-modal
forms, grids, menus, flows, or a defect that needs closer inspection.

Work through `manual-checklist.md` against the live UI. For component
scope the minimum is sections 1, 2, 5, 8, 9, 11 (dialogs), 12 (grids, if
present), and 13 (accessible-name verification). For page, flow and crawl
scope, add section 14, which covers the A/AA criteria that neither axe nor
the auditors test. With drive.js, the
"standard component pass" batch in `references/playwright-cdp.md` §4
captures focus-on-open, the aria tree, axe, the real AX tree, and forward
and backward tab traces in one run. Follow it with small interaction
batches (arrow keys, Enter/F2, Escape in editors, Escape on the dialog,
focus return) and screenshot after each.

**Windows Narrator pass** (whenever the user asks for Narrator or
screen-reader testing, and by default on Windows):
`scripts/uia-narrator.ps1` reads Windows UI Automation from the launched
browser. UI Automation is the API Narrator itself reads.
- `-Mode tree -Scope "<dialog name>"` lists every element in Narrator scan
  order.
- `-Mode focus` returns the announcement for the focused element. Run it
  after each Tab or arrow press to build a focus transcript.
- Repeat on open, on every close path, and after Escape.

Save the transcripts to evidence. Each announcement is assembled from
name, control type, value, states and description. That is the data
Narrator speaks, but its exact wording and verbosity can differ, so finish
with the short listen-along script in `references/playwright-cdp.md` §7
when the user can listen.

Record each finding as `{criterion, location, element, observation,
severity, steps to reproduce}`. Reproduction steps matter: developers fix
what they can replay.

Also note what works well. Correct focus trapping or working arrow-key
navigation tells the team what to preserve, and it makes the report
credible.

## Step 5: Report

Merge and deduplicate the automated and manual findings. Group them by
POUR principle, then by success criterion. Each finding needs its
severity, where it occurs, what's wrong, who it affects, and a concrete
fix.

- **Inline or document.** If the user asks for "the findings", give a
  structured summary in chat, most severe first, then offer the Word
  report. For stakeholder, legal, or QA sharing, produce the document with
  the `docx` skill, following `templates/report-template.md` (rendered
  example: `templates/sample-report.docx`). Save it under the project's
  `reports/` folder if one exists.
- **Component reports** add: user story ID and title, UI path, the record
  used, environment, and "No data was modified during testing" (when true).
- **Verdict.** Per WCAG's own conformance levels, any unmet AA criterion
  means *Partially Conformant*. Conformance is never a percentage.
- **Residual risk.** State plainly what wasn't tested (see the next
  section).
- **Pandoc fallback.** `pandoc report.md -o report.docx` works if docx-js
  isn't available. Avoid short 2-column pipe tables, which older pandoc and
  LibreOffice combinations render with a 0-width column.

## What DOM-level evidence can and can't prove

Users often ask whether the DOM testing means the labels "will be heard
correctly" without a screen reader pass. Answer precisely:

- **Proven** by `axTree` (Chromium's real tree, the same data the OS
  accessibility API hands to NVDA/JAWS/Narrator):
  - each control's exposed name, role, and state
  - duplicate, empty, or instruction-style names
  - virtual-cursor reading order
  - ARIA structure errors
  
  Findings in these categories are confirmed facts, not predictions, so
  the team can act on them without waiting for a screen reader session.
  `uia-narrator.ps1` goes one level further on Windows. It reads the
  properties after Chromium has mapped them to UI Automation, which is
  exactly what Narrator consumes, plus where keyboard focus actually lands.
- **Not proven:**
  - how a specific screen reader *verbalizes* those names (verbosity,
    punctuation, truncation)
  - browse/forms-mode switching in grid widgets
  - live-region timing
  - screen-reader- or browser-specific bugs in widget libraries

For custom grids and complex widgets, recommend a short NVDA spot-check of
the specific findings before release. Don't claim DOM testing replaces it,
and don't dismiss the DOM evidence either.

## Safety on live applications

An audit observes; it doesn't change records.

- Don't activate Save, Submit, Apply, Delete, Reset, Post, or similar.
  drive.js refuses these unless a step sets `"allowDestructive": true`,
  which only the user's explicit request justifies. Leave dialogs via
  Cancel.
- Transient UI state (a cell editor, a selection checkbox) is fine to
  touch. Restore it before closing.
- Afterwards, confirm the underlying data is unchanged (snapshot or
  screenshot the section) and say so in the report.
- Only manipulate the browser you launched. Size the window at launch with
  `--window-size`, never by resizing windows by process name, which also
  hits the user's own windows. Close it with `launch-browser.js --close`
  when the user is done.

## Ground rules

- An axe "pass" only means those rules found nothing. Never report it as
  "WCAG compliant."
- Don't claim full conformance from one audit. List what was and wasn't
  covered.
- Findings must come from observation in this session: a screenshot, a
  trace, or a tree dump. If something couldn't be checked, say so instead
  of inferring it.

## Troubleshooting

Common failures and fixes are in `references/playwright-cdp.md` §6:

- everyday-profile crashes
- `page.accessibility` removed in current Playwright
- Git-Bash paths inside JSON landing in `C:\c\…`
- strict-mode multiple-dialog errors
- screenshots hanging in background windows
- Escape closing the whole dialog

Keep `scripts/` generic. App-specific navigation belongs in steps files
under the audit's output folder, not in new scripts with hardcoded URLs or
personal paths.
