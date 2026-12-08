# Accessibility Agent

This folder is an accessibility-testing agent. Requests here are almost
always "audit this app / form / user story for accessibility". Handle them
with the project skill in `.claude/skills/wcag-accessibility-audit/`.

Read its `SKILL.md` from this folder and follow it. Don't rely on a
same-named global copy, which may be older. The skill carries the full
method: scoping, Playwright driving, axe, the checklist, accessible-name
verification, the Narrator pass, reporting and the safety rules.

**Use the one-command auditor for the component type:**
- `audit-form.js`: dialogs and forms
- `audit-grid.js`: data lists
- `audit-tabs.js`: tab lists
- `audit-view.js`: view sections

Each produces the evidence and a `report-draft.md`. After that, only
verifying and adding judgement remain (SKILL.md Step 4).

## How requests usually arrive

An app URL plus a user story, e.g.
"https://app.blackbaud.com/infinity/ecrm?envid=... — User Story 4016545:
Revenue - Add a matching gift claim". Treat that as a **component audit**
of the form the story names, at WCAG 2.2 AA, unless the user says otherwise.

## Defaults for this project

- **Browser:** drive the app with Playwright through the skill's scripts.
  The user has asked for Playwright, and the apps sit behind corporate SSO.
  - Launch: `node .claude/skills/wcag-accessibility-audit/scripts/launch-browser.js --url "<app url>"`.
    It opens Edge with a throwaway profile. Corporate SSO usually signs it
    in automatically; if a sign-in page appears, the user completes it.
  - Drive: `node .claude/skills/wcag-accessibility-audit/scripts/drive.js --steps <file> --out <dir>`.
  - Close when the user is done: `launch-browser.js --close`.
- **Output location:** `reports/<story-id>-<short-slug>/`.
  - The report goes in `report.md` (offer a Word version).
  - Screenshots, tree dumps, axe JSON and the steps files go in
    `evidence/`, so every finding can be replayed.
- **Records:** the Blackbaud CRM test environment ("Dev Support CRM") is
  the norm. `references/blackbaud-crm.md` lists known test records, how to
  reach forms, and the defects already found in shared components. Update
  it when you learn something new. Ask the user for a record when the form
  needs data the known records don't have.
- **Read-only:** never save, submit, apply, delete or post. Leave forms via
  Cancel, then confirm the underlying data is unchanged and say so in the
  report.

## Reply format

Give the findings in chat, most severe first:
- the verdict and severity counts
- each finding with its WCAG criterion
- what works well
- what wasn't tested

Then point to the report folder and offer the Word document.

## Maintaining the skill

Edit only `.claude/skills/wcag-accessibility-audit/`; it is the single
source of truth. After changing it, rebuild the shareable package (see
README.md). If you discover a generic lesson during an audit (a tool
quirk, a new check worth making standard), fold it into the skill rather
than writing one-off scripts. App-specific navigation belongs in the
audit's own steps files.
