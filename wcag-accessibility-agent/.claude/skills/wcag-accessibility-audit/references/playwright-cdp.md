# Driving an authenticated app with Playwright over CDP

Use this when the target sits behind SSO/MFA and the audit has to run through
Playwright (the user asked for it, or Claude in Chrome isn't available). It
gives you a persistent, real browser window that you control in small
batches, so you can explore, look at the output, and decide the next move.

## Contents
1. How the session works
2. Setup
3. Finding the target component
4. The standard component pass
5. Safety on live data
6. Gotchas that cost time in real audits
7. Narrator listen-along (for the user)

## 1. How the session works

- `scripts/launch-browser.js` starts Edge (or Chrome) with a **dedicated,
  throwaway profile** and a remote-debugging port, then exits. The window
  stays open.
- `scripts/drive.js` connects to that port, runs a JSON batch of steps
  against the active tab, writes artifacts to `--out`, and disconnects
  without closing anything. Page state carries over between runs.
- `node launch-browser.js --close` shuts that browser down at the end.

Corporate SSO frequently signs the fresh profile in automatically through
the OS account (it did on Blackbaud CRM). If a sign-in page appears instead,
ask the user to complete it in that window; never type credentials yourself.

## 2. Setup

```bash
cd <skill>/scripts
npm install                      # once: playwright + axe-core (no browser download needed; this uses installed Edge/Chrome)
node launch-browser.js --url "https://app.example.com/..." --window-size 1500,900
```

Launch at a desktop width. Many apps collapse side navigation into a
"Tab list" button below ~1000px, which hides the path you're trying to
follow. Size the window with `--window-size` at launch. Never resize or
maximize windows by process name afterward: that also hits the user's own
browser windows.

## 3. Finding the target component

User stories name a UI path ("Recognition tab - Recognition credits section -
Edit Recognition Credit form"), not a URL. Discover the path; don't guess
at it:

1. `{"action":"aria","file":"nav.yml"}` on the current page. Read the real
   roles and names. Side navigation is often `tab`, home-page links are
   often `button`, and row menus are `menuitem`. Clicking by the wrong role
   just times out.
2. Click one level, `waitFor` the next level's role/name, then snapshot
   again. Prefer `waitFor` over `sleep`: SPAs load at unpredictable speeds.
3. Watch for **same-named tabs at different record levels.** In Blackbaud
   CRM, the constituent record has a "Recognition" tab (programs/levels),
   while the *revenue* record has a different "Recognition" tab holding the
   "Recognition credits" section. Before testing, confirm the section
   heading and controls match the user story.
4. If the path needs a specific record (a gift with recognition credits,
   for example), ask the user for a sample record or URL rather than
   browsing through real data at length. "Recently accessed" links on a
   home page are a fast shortcut.

## 4. The standard component pass

Prefer the one-command auditors (SKILL.md Step 4), each of which drafts
the report:
- `audit-form.js`: dialogs
- `audit-grid.js`: data lists
- `audit-tabs.js`: tab lists
- `audit-view.js`: view sections

Use the manual batch below for anything else, or when you need to dig
into one result. Test row menus and other lazy-loaded popups on a freshly
reloaded page, keyboard first: once the mouse has loaded them, keyboard
problems disappear (Blackbaud CRM defect #9).

Once the dialog/form is open, one batch captures most of the evidence:

```json
[
  {"action": "focus", "file": "01-initial-focus.json"},
  {"action": "screenshot", "file": "01-open.png"},
  {"action": "aria", "file": "02-aria.yml", "selector": "[role=dialog]"},
  {"action": "axe", "file": "03-axe.json", "selector": "[role=dialog]"},
  {"action": "axTree", "file": "04-axtree.json", "withinSelector": "[role=dialog]"},
  {"action": "tabTrace", "file": "05-tab.json", "count": 20},
  {"action": "tabTrace", "file": "06-shift-tab.json", "count": 5, "shift": true}
]
```

Then do targeted interaction checks, one small batch each, and screenshot
after every one: arrow keys inside grids, Enter/F2 to edit a cell, Escape
from a cell editor, Escape from the dialog, and whether focus returns to the
trigger after close. Checklist sections 11–13 list what to look for.

Reading the outputs:
- `focus` / `tabTrace`: `zeroSize: true` means a keyboard stop with nothing
  visible to see (2.4.7). `obscured: true` means the focused element is
  entirely covered by a fixed or sticky element, and `offscreen: true` means
  it is outside the viewport (both 2.4.11; confirm on a screenshot).
  `insideDialog: false` right after opening means focus never moved into
  the dialog (2.4.3).
- `axe`: `incomplete` entries keep their node targets. Follow each one up
  manually (usually contrast over layered backgrounds); don't just count them.
- `axTree`: this is Chromium's real accessibility tree, the data handed to
  Windows UI Automation that NVDA/JAWS read. `readingOrder` is the
  virtual-cursor order. `flags` lists unnamed controls, duplicate names
  within the scope, and names that are really instructions ("Press Space
  to…").

## 5. Safety on live data

An audit observes; it doesn't change records.
- `drive.js` refuses to click controls named Save/Submit/Delete/Apply/Reset/
  Post/etc. unless a step sets `"allowDestructive": true`. Only set it when
  the user explicitly asks for a submit flow to be tested, ideally in a
  non-production environment.
- Transient UI state is fine to touch (open a cell editor, tick a selection
  checkbox), but put it back (untick) and leave via Cancel.
- After closing, snapshot the underlying section and confirm the data is
  unchanged. State "no data was modified" in the report.
- Prefer test/dev environments. If the user points at production, confirm
  first and keep the pass strictly read-only.

## 6. Gotchas that cost time in real audits

- **Everyday browser profile:** pointing automation at the user's real
  `User Data` directory crashes if that browser is open ("Target page,
  context or browser has been closed" / "DevTools remote debugging requires
  a non-default data directory"). `launch-browser.js` refuses such paths.
- **Don't call `browser.close()`** on a CDP connection in ad-hoc scripts.
  It can close the user-visible window. `drive.js` just exits.
- **`page.accessibility` is gone** in current Playwright (1.4x+). Use
  `locator.ariaSnapshot()` (the `aria` action), or the CDP tree (`axTree`).
- **Git-Bash paths inside JSON aren't translated.** `/c/Users/...` in a
  steps file resolves to `C:\c\Users\...`. Use relative `file` names under
  `--out`, or Windows paths.
- **Strict-mode errors** such as `[role=dialog] resolved to 2 elements`:
  apps keep hidden dialogs in the DOM. The scoped actions default to the
  last match, which is the topmost dialog.
- **Background windows stop painting**, which makes screenshots hang.
  `launch-browser.js` passes the flags that prevent this. If you launched
  the browser some other way, bring the window to the front. Some SPA
  dialogs never "settle" for Playwright's screenshot either; drive.js then
  falls back to a raw CDP capture automatically.
- **An aria snapshot that comes back empty** after dialogs close isn't a
  tool bug. Check `inspect` on `app-root`/`body > *` for a leftover
  `aria-hidden="true"`: it means the page is invisible to screen readers
  (checklist §11 item 6).
- **Escape inside a nested editor may close the whole dialog.** Expect it,
  record it as a finding, then re-open the dialog to continue.
- **Role names match by substring.** `{"role":"tab","name":"Tributes"}`
  also matches "A*ttributes*". Add `"exact": true` when one name contains
  another. drive.js already ignores hidden duplicates of nav items.
- **UI Automation lags a moment behind the DOM.** If a `uia-narrator.ps1
  -Mode focus` reading disagrees with drive.js `focus`, wait about a
  second and read again before recording it.

## 7. Narrator listen-along (for the user, about 3 minutes)

The UI Automation transcripts prove what Narrator *receives*. To confirm
what it *says*:

1. Bring the automation Edge window to the front with the form's page
   open. Press **Ctrl + Win + Enter** to start Narrator.
2. Tab to the trigger and open the form with **Enter**. Listen for the
   dialog name and where focus lands.
3. Tab through every control. Compare what you hear with the transcript in
   the evidence folder (name, type, value, required).
4. Press **Escape**. Listen for where focus returns.
5. Stop Narrator by pressing **Ctrl + Win + Enter** again.

Record any mismatch as a finding: "Narrator says X; UIA exposes Y".
