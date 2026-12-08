# Accessibility Agent

A Claude Code agent that tests web apps — including SSO-protected internal
apps like Blackbaud CRM — against **WCAG 2.2 AA**. Give it an app URL and a
user story; it opens the app in a real browser through Playwright, runs an
automated axe-core scan, tests keyboard, focus and screen-reader names by
hand, and writes a findings report with severities and fixes.

## Folder structure

```
AccessibilityAgent/
├── CLAUDE.md                     # tells Claude to act as the accessibility agent in this folder
├── README.md
├── .claude/
│   └── skills/
│       └── wcag-accessibility-audit/     # the skill — single source of truth
│           ├── SKILL.md                  # the audit method Claude follows
│           ├── manual-checklist.md       # keyboard / focus / dialog / grid / name checks
│           ├── references/
│           │   ├── playwright-cdp.md     # driving SSO apps with Playwright, known gotchas
│           │   └── blackbaud-crm.md      # CRM test records, how to reach forms, known shared defects
│           ├── scripts/
│           │   ├── launch-browser.js     # opens Edge/Chrome with a throwaway profile
│           │   ├── audit-form.js         # one-command audit: Add/Edit dialog forms
│           │   ├── audit-grid.js         # one-command audit: data lists / grids
│           │   ├── audit-tabs.js         # one-command audit: tab lists (record navigation)
│           │   ├── audit-view.js         # one-command audit: read-only view sections
│           │   ├── audit-common.js       # shared engine for the auditors (Narrator, findings, report draft)
│           │   ├── drive.js              # runs steps: click, keys, axe, AX tree, tab traces
│           │   ├── uia-narrator.ps1      # Windows Narrator view: what UI Automation exposes per element / focus stop
│           │   ├── scan.js               # headless multi-page axe crawl (public pages / CI)
│           │   └── package.json
│           └── templates/
│               ├── report-template.md
│               └── sample-report.docx
├── reports/                      # audit outputs: reports/<story-id>-<slug>/report.md + evidence/
└── dist/
    └── wcag-accessibility-audit.skill   # packaged skill for sharing (built from .claude/skills/…)
```

## Setup (once per machine)

1. Install **Node.js 18+** and have **Microsoft Edge** (or Chrome)
   installed. No separate browser download is needed for SSO audits.
2. Install the script dependencies:
   ```bash
   cd .claude/skills/wcag-accessibility-audit/scripts
   npm install
   ```
3. Optional: `scan.js` uses Playwright's bundled browser. Only if you'll
   crawl public pages or run it in CI:
   ```bash
   npx playwright install chromium
   ```

## Running an audit

Open Claude Code in this folder and ask, for example:

> https://app.blackbaud.com/infinity/ecrm?envid=… — do accessibility
> testing for User Story 4016545: Revenue - Add a matching gift claim

Claude will:
1. **Launch the browser.** It opens an Edge window with its own profile;
   corporate SSO normally signs in automatically. If a sign-in page
   appears, complete it in that window. Claude never types credentials.
2. **Find the form.** It navigates to the form the story describes,
   working from the UI rather than guessing.
3. **Run the checks.** Scoped axe-core, then keyboard and focus traces,
   dialog and grid behavior, and the accessible names and reading order
   that screen readers receive. Fields that start disabled are enabled
   automatically by filling the fields they depend on, then tested.
   Validation is checked by pressing Save with a required field empty;
   that save is blocked, so nothing is written. A real save happens only
   if you ask for it (`--allow-save`, test environments only).
4. **Report.** Findings go in chat, and `report.md` plus evidence go under
   `reports/<story-id>-<slug>/`. Ask for a Word version if you need one.

Close the automation browser afterwards with:

```bash
node .claude/skills/wcag-accessibility-audit/scripts/launch-browser.js --close
```

## Sharing with the team

- **As a repo (recommended).** Share this whole folder, ideally in git.
  Anyone who opens Claude Code here gets the agent automatically. Don't
  commit `node_modules/`, `dist/`, or `.claude/settings.local.json`
  (`.gitignore` handles this).
- **As a single skill.** Send `dist/wcag-accessibility-audit.skill`. The
  recipient installs it at `C:\Users\<name>\.claude\skills\wcag-accessibility-audit\`
  (to use it from any folder), then runs `npm install` in its `scripts\`
  folder.

Rebuild the package after changing the skill (PowerShell, run from this
folder):

```powershell
$src = ".claude\skills\wcag-accessibility-audit"
$stage = Join-Path $env:TEMP "wcag-skill-stage"
Remove-Item $stage -Recurse -Force -ErrorAction SilentlyContinue
robocopy $src $stage /E /XD node_modules | Out-Null
Compress-Archive -Path "$stage\*" -DestinationPath "dist\wcag-accessibility-audit.zip" -Force
Move-Item "dist\wcag-accessibility-audit.zip" "dist\wcag-accessibility-audit.skill" -Force
```

## What the audits do and don't cover

- **Covered:**
  - axe-core rules (WCAG 2.0/2.1/2.2 A and AA)
  - keyboard operability, focus order and visibility
  - dialogs and nested popups, data grids, form labels and errors
  - fields enabled by other fields: dropdowns, date calendars, Escape
    inside each popup, and required-field validation
  - the exact names, roles, states and reading order exposed to screen
    readers, read from the browser's own accessibility tree
- **Not covered:**
  - how NVDA, JAWS or VoiceOver actually *speak* those names. A short
    NVDA spot-check of the top findings is recommended before release.
  - a successful save, unless you allow one (`--allow-save`)
  - anything the chosen test record can't reach
