---
name: allowlist-readiness
description: Decide whether an Azure DevOps story (a tab, section or action converted to SKY UX) is READY TO BE ALLOWLISTED, by running it in both the classic webshell and SKY UX on the developer's LOCAL CRM and judging the evidence with fixed rules. Takes a story id or a whole feature / epic id; sets itself up on a new machine; creates missing local test data through test-data-forge; renders the evidence comment and posts it automatically whatever the verdict is (standing go, recorded 2026-11-17/18/19: VERIFIED as evidence, FAILED with a blockers banner, REVIEW with a review banner; only ENV_MISMATCH never posts); a LEGACY-ONLY story is tagged Deferred with the standard comment automatically too (standing go 2026-12-02). It does NOT allowlist anything (that is the Infinity change + pull request).
---

# allowlist-readiness

Everything runs in a shell. Your job is to run the commands below, read the files they produce, relay what
they say, and ask the person only for the decisions the scripts ask for. You never type ids, captions, SQL,
URLs or results yourself: every value that reaches ADO comes from a script (resolve → runner → verify → post).
The ONLY comment that may reach a story is the one `src/post.ts` renders and uploads: never compose or post
a comment yourself through any other channel (the ADO REST API, an MCP tool, `gh`, a browser) — a short
hand-written summary on the story is a rule breach, not a shortcut, whatever the verdict says.

Words matter here. **VERIFIED means "ready to be allowlisted"**, nothing more. Allowlisting itself is a
change in the Infinity repo (the component GUID added to the allowlisted section) plus a pull request, and
this skill never does it.

## 0. Where things are

| Folder | Name | What it does |
|---|---|---|
| `readiness-verdict/` | Readiness Verdict | The entry point: one story (or feature) in, a verdict and the evidence comment out |
| `component-parity-check/` | Component Parity Check | Read-only comparison of a tab, section or action in both UIs |
| `form-lifecycle-check/` | Form Lifecycle Check | Add, edit and delete a marker row in both UIs (the only part that writes) |
| `readiness-evidence-poster/` | Readiness Evidence Poster | The one comment template (`src/templates.ts`); its own capture flow |
| `test-data-forge/` | Local Test Data Forge | Creates missing test data on the LOCAL database through the product's procedures |

## 1. Setup (new machine, or whenever something stops answering)

```powershell
cd readiness-verdict
.\setup.ps1            # checks every prerequisite, applies the safe fixes (npm ci, template copies), prints what is left
.\setup.ps1 -Check     # report only — changes nothing
```

One ✓ / ✗ / ! line per step, each ✗ with the exact command to fix it: Node 24 (nvm), the two runners installed,
Google Chrome, the Infinity MCP index — which must hold BOTH spec repos, the Infinity checkout and the Products
(platform catalog) checkout (person's requirement 2026-12-14; a story whose spec lives in an unindexed repo exits 4) —
`ADO_PAT`, `local-crm.json` and its three live probes (local classic CRM,
`ng serve` of the SKY host SPA, the local BFF), `records.json`, `featureFilter.bypass` in the SPA, the sources, and
the test-data-forge config. **Run every fix it prints yourself, then run setup again, until it says "Ready".** That
includes starting the two local services when they are down: `ng serve` and the BFF `inf-uxbff-svc` are
long-running processes — start each in its own window with the `Start-Process` line setup prints (never with a
debugger attached), wait for ng serve's "Compiled successfully", then re-run `setup.ps1 -Check`. Do not hand
that back to the person; only the classic CRM site in IIS and the things setup lists as "install" are theirs.

`local-crm.json` is created from the template, whose values are the standard local setup (classic
`https://localhost/MAIN` / `BBInfinity`, the shared SKY env id, ng serve on 4200, the BFF on 5237). Do not ask the
person to confirm them: setup's live probes tell you when one is wrong, and it corrects the ng serve port itself
when the dev bundle runs on a neighbouring port. `records.json` starts with a placeholder; the resolver picks a
constituent from the local database on the first run and writes it back, so no record has to be typed.

A Chrome window during a run means the Blackbaud ID session expired: a person signs in once; say so and wait.

test-data-forge is set up the first time it is needed: follow `test-data-forge/SKILL.md` Phase 1 (it asks the
person once for the local SQL instance and database, and indexes the Infinity + Platform spec checkouts).

## 2. One story

```powershell
cd readiness-verdict
.\Verify-Readiness.ps1 -Story <id> -ResolveOnly  # FIRST: the pre-run data check — legacy gate, component GUID, record (seconds, no browser)
.\Verify-Readiness.ps1 -Story <id> -NoPost    # resolve → run both UIs → preliminary verdict; review both screenshots before final verification
.\Verify-Readiness.ps1 -Story <id> -DryRun    # … render runs\<id>\comment.html only (the evidence comment, nothing uploaded)
.\Verify-Readiness.ps1 -Story <id> -Accept    # record the person's confirmation of a REVIEW verdict, re-verify (then posts as usual)
```

**The story flow, in order (2026-12-08 — data is checked BEFORE the browsers open):**

1. `-ResolveOnly` — seconds, no browser, ng serve and the BFF are not needed. It applies the legacy gate and
   resolves the component GUID and the test record. Exit 6 → the story is deferred: tag it right away
   (section 4, standing go 2026-12-02) and stop. Exit 3 / 4 → section 4. Exit 0 → it prints the component
   GUID and whether the data check is still to do.
2. If it says "data check still to do": run the **test-data-forge** skill for that GUID now (existence check;
   it creates the data when missing — local-only, through the product's own procedures, audited; no go
   needed), then add a `story:<id>` entry to `records.json` for the record it found or created. If forge
   confirms the required data is absent and cannot safely create it, post the separate data-blocked status
   described below; do not start a browser run with a record that does not satisfy the rule.
3. Run both UIs without posting the preliminary verdict:
   `.\Verify-Readiness.ps1 -Story <id> -NoPost`. A fresh run clears any old `findings.json`; until the new
   screenshots are reviewed, `verify.ts` returns NOT_VERIFIED rather than allowing a pass.
4. Compare the screenshot files named in `runs\<id>\verdict.json`. Write
   `runs\<id>\findings.json` as a JSON array of `{ "area", "classic", "skyux", "severity" }` observations,
   using `[]` when the screenshots have no findings. Mark every graphical difference
   (including cosmetic changes) with `"graphical": true`; these block readiness. Minor non-graphical
   differences remain informational.
5. Re-run the verdict and post only the final result through the pipeline:
   ```powershell
   & ..\component-parity-check\node_modules\.bin\tsx.cmd src\verify.ts --story <id> --results runs\<id>\results\results.json
   & ..\component-parity-check\node_modules\.bin\tsx.cmd src\post.ts --story <id> --verdict runs\<id>\verdict.json --results runs\<id>\results\results.json
   ```
   The post step adds a comment for the final verdict; never edit or delete an earlier ADO comment.

**Missing local data before a run.** After test-data-forge has checked the resolved GUID, if its existence
check found no matching record and its safety or installed-product gates prevent creation, write
`runs\<id>\data-blocked.json` from that check as an object with `storyId`, `guid`, `checkedAt` (ISO timestamp),
`reason` (the observed data and creation blocker), and optionally `manualSteps` (an array of source-verified
UI creation steps). Do not infer that a product is required for every UI merely because it appears in an
installed-product list. Do not put credentials, record details, SQL or internal agent instructions in the
reason. Preview and post the **not tested** status using the same evidence-poster entry point:

```powershell
& ..\component-parity-check\node_modules\.bin\tsx.cmd src\post.ts --story <id> --data-blocked --dry-run
& ..\component-parity-check\node_modules\.bin\tsx.cmd src\post.ts --story <id> --data-blocked
```

This posts a separate status, not a verdict or screenshot evidence; it must not claim either UI was run.
It is for a confirmed data blocker only, not for environment failures, unsupported components, or an
unreviewed completed run. Existing comments are never edited or deleted. If the check later finds data,
run both UIs and post the final reviewed evidence normally.

`-Headed` shows the browsers, `-SkipAuth` trusts the saved sign-in. 1.5 to 3 minutes for a tab / section / action
story, 2.5 to 5 for an add / edit / delete story.

**Run a single story in the foreground**, not as a background task: the person then sees the command running
the whole time and you get its output and exit code directly. Before you start, say in one line what will happen:
"running story <id> now, about 3 minutes; a Chrome window means the Blackbaud ID sign-in expired — sign in once".

What the story's kind decides (from its component GUID in the spec):

| Kind | What runs |
|---|---|
| add / edit / delete action with an Add in its section | Form Lifecycle Check: add → edit → delete a `CHKTEST` marker row in both UIs; the story's own step is judged |
| edit / delete without an Add, any other action | Component Parity Check: the action is invoked in both UIs read-only (form cancelled, prompt declined, writes blocked) |
| section / tab | Component Parity Check: rendered content, server data, actions, both UIs |

The test record comes from `records.json` (`story:<id>` entry → page entry → `type:<record type>` default), else
one is picked from the local database and written back with a note.

## 3. A whole feature or epic

```powershell
.\Verify-Feature.ps1 -Feature <id> -ResolveOnly      # FIRST: the pre-run pass — legacy gate + data check per story (fast, foreground)
.\Verify-Feature.ps1 -Feature <id> -NoPost           # every open testing story, sections before actions; review each story's screenshots before final verdicts
.\Verify-Feature.ps1 -Feature <id> -Only <id>,<id>   # re-run a subset after a fix
.\Verify-Feature.ps1 -Epic <id>                      # every feature of the epic (hours — say so first)
```

**The pre-run pass comes first (2026-12-08).** Run `-ResolveOnly` in the foreground (seconds per story, no
browsers): its table says per story RESOLVED (with "data check still to do" or "already has a story entry"
in the Note), DEFERRED, NEEDS-INPUT or UNSUPPORTED, and logs to `runs\<story>\resolve.log`. Then, before the
full run: tag every DEFERRED row right away (standing go 2026-12-02), and run **test-data-forge** for every
RESOLVED row whose data check is still to do (one forge run usually covers all the stories of one section),
adding the `story:<id>` entries to `records.json` for records found or created. For every confirmed
pre-run data blocker, post the separate `--data-blocked` not-tested status from section 2. Run only the
stories with eligible records; do not treat a blocked status as a verdict.

Story-wise data only (person's decision, 2026-11-18): each story keeps everything under `runs\<story>\`
(verdict, results, snips, run.log); NOTHING is stored per feature. The summary table is printed at the end
of the window's output. After the pass (and after re-runs), post the feature's status table as ONE comment
on the FEATURE work item — no go needed (standing go 2026-11-17); it derives the table live from ADO's
story list plus each `runs\<story>\verdict.json`, and an unchanged table is never posted twice
(hash in `runs\feature-status-posted.json`):

```powershell
npx tsx src\post-feature-status.ts -- --feature <id>            # --dry-run previews the HTML
```

Before an epic, tell the person the count and the time (about 1.5 min per parity story, 3 min per lifecycle
story) and let them choose.

**Run a feature or epic in its own visible window, never in a hidden background shell.** An hour of silence
looks like nothing is happening. Start it so a console window opens on the desktop and streams every step:

```powershell
$p = Start-Process powershell -ArgumentList '-ExecutionPolicy','Bypass','-File','.\Verify-Feature.ps1','-Feature','<id>' -PassThru
```

The window closes ITSELF when the run completes (no `-NoExit` — the person asked, 2026-11-17, that no console
window be left behind after a run); everything it showed survives story-wise in `runs\<story>\run.log`.

Tell the person: how many stories, the expected time, and that the window is where to watch. Then poll
`runs\<story>\verdict.json` every few minutes (one appears per finished story — compare its LastWriteTime
with the run start) and report each story as it lands, one line each. The run is finished when the process
exits (`$p.HasExited` / `Wait-Process -Id $p.Id`). If no new verdict has appeared for more than ten
minutes and the process is still alive, the run is probably waiting for a sign-in in a Chrome window or the
window was closed: say so and ask the person to look at the window.

**After the first pass, finish the job before reporting.** Do not stop at the first table and ask which group
to start on. Work it in this order, then show the final table.

**Manual visual gate (2026-12-22).** Use `-NoPost` for each fresh run. Compare its two screenshots and create
`runs\<id>\findings.json` as a JSON array (`[]` means no findings). Set `"graphical": true` on any graphical
difference, including cosmetic ones; the verifier will fail that story. Non-graphical minor differences remain
informational. Re-run `src\verify.ts` with that story's `results.json`, then post its final comment via `src\post.ts`.
Do not post the preliminary NOT_VERIFIED verdict for a missing manual review.

1. Every REVIEW whose note is an empty list or a hidden component (rare after the pre-run data check — it is
   the fallback for data the pre-check could not see): run test-data-forge for each component GUID
   (one forge run usually covers all the stories of one section), add the `story:<id>` entries, re-run them
   together with `-Only <id>,<id>,…`.
2. Every NEEDS-INPUT: read the TODO the config names; if it is a value the spec gives (a row the rule names),
   set it and re-run; otherwise ask the person that one question.
3. Every FAILED and ENV: read the verdict (`runs\<id>\verdict.json`, `markdown` field) and put the first blocker in your report, word for word.
4. What is left for the person: hidden components whose rule needs a product the local CRM lacks (offer
   `-Accept` per story) and real failures. After manual review, re-verify and post every final story comment through
   `src/post.ts`. Then tag every DEFERRED story with the evidence poster's `-LegacyCheck` / `-Defer` flow yourself
   (standing go 2026-12-02), then post the feature status comment (`post-feature-status.ts`, standing go 2026-11-17).
   A feature run is finished only when all three are done — final story comments, Deferred tags, feature comment — in that order.

## 4. Exit codes — what to tell the person

Before reporting, finish the ADO writes (standing gos 2026-11-17/18/19 and 2026-12-02): for a UI run, manually
review both screenshots, write `findings.json`, re-verify and post the final story comment through `src/post.ts`;
for a confirmed pre-run data blocker, post the separate not-tested status from section 2. Add the Deferred
tag/comment for exit 6 when applicable. A feature run ends when every story has its applicable comment, every
DEFERRED story is tagged, and the feature status comment is posted. ENV_MISMATCH and exits 2 / 4 post nothing.
For exit 3, post only when the separate confirmed pre-run data-blocker conditions apply.

| Code | Verdict | What you say and do |
|---|---|---|
| 0 | VERIFIED | "ready to be allowlisted" — only after screenshot review is recorded; quote the final verdict (`runs\<id>\verdict.json`, `markdown` field) and post it through `src/post.ts` |
| 5 | REVIEW | both UIs pass, but something requires review before readiness. After final screenshot review and re-verification, post the final comment through `src/post.ts`. **Same fields, different names** → show the lines and run `-Accept` only on the person's yes. **Hidden in both UIs for the test record** (a Visible / Enabled rule) or **the list is empty** → run the **test-data-forge** skill for the component GUID from `resolve.json`, add a `story:<id>` entry to `records.json`, and re-run. Only offer `-Accept` if the rule needs a product the local CRM does not have. |
| 1 | FAILED / NOT_VERIFIED | "not ready" — quote the blockers. If the blocker is missing manual screenshot review, inspect both screenshots, write `findings.json`, re-verify and post the final comment; a `graphical: true` parity finding is a FAILED blocker. Never retry blindly. |
| 2 | environment | stop; relay the message (not the local CRM, ng serve or the BFF not answering, another run active, no index / PAT) |
| 3 | needs input | stop; ask for what the script asks (a record, or a TODO in a generated config — the file and line are printed) |
| 4 | unsupported kind | relay `kindReason` from `runs\<id>\resolve.json` |
| 6 | LEGACY-ONLY (deferred) | the component, or a section / tab above it, is visible only on the old page or outside the webshell (`Page.Fields!ISOLDPAGE`, `Not Globals.IsWebShell`, the FAF / RE7 flags). Nothing to verify in SKY UX. Report it as "deferred" with the matching condition from `resolve.json` — the run has already recorded the result there. Then tag the story Deferred with the standard comment yourself through the readiness evidence poster (`Run-EvidencePoster.ps1 -LegacyCheck` then `-Defer`) right away — the person's standing go (2026-12-02) covers this ADO write, no per-story go needed |

## 5. The files a person reads

- `runs\<id>\data-blocked.json` / `data-blocked-comment.html` — the recorded forge blocker and its not-tested
  status preview; `data-blocked-posted.json` records its latest post separately from tested evidence.
- `runs\<id>\comment.html` — the evidence comment exactly as it would be posted (snips, how to get there, test
  results, parity findings). This is the deliverable; the same template the evidence poster uses.
- `runs\<id>\verdict.json` — the verdict: its `markdown` field is the human-readable text (per-UI summary, blockers, review items, cross-UI differences, ids); a separate verdict.md / summary.md is no longer stored (consolidation, 2026-11-18).
- `runs\<id>\resolve.json` — what the story resolved to: kind, page / tab / section / action ids, record, URLs.
- `runs\<id>\results\results.json` — every check, both UIs (render it readable with `npx tsx src\report\rerender.ts runs\<id>\results` in the runner).

## 6. Rules

- Never hand-type ids, captions, SQL, URLs or results into ADO, configs, records or chat; relay what the files say. The standing go covers the final post through `src/post.ts`, never writing a comment through another channel (ADO REST, an MCP tool, `gh`, a browser). Post readiness evidence only after manual screenshot review and final verification; the separate data-blocked status above explicitly says that no test was run and is not a verdict. If a final evidence post failed or was skipped, say so and retry through `src/post.ts` without bypassing the review gate. Never substitute your own summary (it happened on story 4017407, 2026-12-07: two agent-written one-liners instead of the evidence comment).
- Never edit `results-*`, `verdict.*`, `resolve.json` or `comment.html`; a wrong value means re-running, not patching.
- Posting happens only through `src/post.ts`. A fresh UI run clears prior findings and cannot post evidence until manual screenshot review is recorded; re-run `src/verify.ts`, then post the final verdict. Never post the preliminary NOT_VERIFIED result from a missing review. A confirmed pre-run data blocker may instead post the separate `--data-blocked` not-tested status above. Existing comments are never considered or deleted, and `runs\<id>\posted.json` records the latest evidence post only. `-DryRun` previews, `-NoPost` skips posting, and `-Post` cannot bypass the review gate. The REVIEW decision flow (test-data-forge / `-Accept`) still runs.
- A LEGACY-ONLY story (exit 6) is tagged `Deferred` with the standard comment without asking (standing go 2026-12-02), through the evidence poster's `-LegacyCheck` then `-Defer` — always after the run has recorded the result (`resolve.json` / `manifest.legacy`), never before. The defer comment is the story's comment; nothing else is posted for it.
- Close-out is part of the run (2026-12-02): a story run is finished when its comment is posted (and its tag added, if deferred); a feature run is finished when every story's comment is posted, every DEFERRED story is tagged, and the feature status comment is posted — do all of it before reporting back.
- A `runs\<id>\data-note.html` (rendered into the comment when test-data-forge could NOT create what a rule
  needs) describes only the data: why it cannot be created locally and the manual UI steps — NEVER internal
  tool commands (`-Accept`, script names), agent decision options or anything else about this verifier
  (the comment's readers are the story's developer and testers, not the agent; person's instruction 2026-12-08).
- `-Accept` is the person's decision, never yours.
- Data is created only through test-data-forge (its gates, its audit log); never with ad-hoc SQL.
- Accessibility has two checks that differ in scope and in how they start:
  1. **Keyboard-only save** — part of every run, SKY UX only. The form lifecycle (add, edit, delete) saves
     using only the keyboard and checks focus and tab order. Classic is filled with the pointer and records
     one INFO row saying the accessibility checks were skipped; the verifier's keyboard rule (rule 3)
     applies to the new UI only. This check can affect the verdict.
  2. **WCAG 2.2 AA audit** — the **WCAG Accessibility Agent** (bundled in `wcag-accessibility-agent\`,
     nothing to install separately, its script dependencies npm-install on first use). It is **not started
     by `Verify-Readiness.ps1` or `Verify-Feature.ps1`**: run
     `.\Run-Accessibility.ps1 -Story <id>` yourself after a verify run has written `resolve.json`.
     Playwright auditors run against the story's SKY UX URL; the auditor follows the component kind:

     | Kind | Auditor |
     |---|---|
     | tab | `audit-tabs.js` |
     | section (list builder or data list) | `audit-grid.js` |
     | section (data form) | `audit-view.js` |
     | action that opens a form | `audit-form.js` |

     Keyboard-only by default (about 1.5–2 minutes); `-Narrator` adds a UI Automation (Narrator) reading
     for each keyboard step. The output `runs\<id>\a11y\report-draft.md` is a pre-classified DRAFT, not a
     verdict: a person (or you, on their ask) verifies each finding; it never changes the readiness verdict.
- The draft only reaches ADO if it exists when the comment is built, so run the audit **before** `-Post`
  (or `-DryRun` to preview); without it the comment has no WCAG findings. `-Post` splits the findings
  (2026-11-18): findings in shared SKY UX building blocks (modal shell, lookup/autocomplete, grid row
  menu — the APP_LEVEL patterns in `src/post.ts`) are APPLICATION-level and go into the attachment
  `accessibility-findings-application-level-<id>.html` linked from the comment; everything else is
  SPEC-level and lands word-for-word in the Accessibility checklist row as a WARN marked
  "draft — needs human verification".
- Local CRM only (`local-crm.json`); the script refuses any other classic host.
- `verify-policy.json` holds the team's decisions on which differences block; changing it is a team decision.
- Say "ready to be allowlisted", never "allowlisted".

## 7. When the tool is wrong, not the product

The verifier is generic: every rule keys off the spec (Visible expressions, tab nesting, list columns, link
fields), not off a product. It learned most of its rules on one epic, so a page it has not seen may still trip
it. Tell the two cases apart before you report anything:

| It is a **product gap** when | It is a **tool gap** when |
|---|---|
| the blocker names a difference between the UIs: a field missing in one, other ids or payloads, a component one UI does not render | exit 4 (unsupported kind) for a tab, section or action that the spec and both UIs plainly show |
| the component is hidden in both UIs by a rule the spec carries (that is REVIEW → test-data-forge, or DEFERRED) | exit 3 for a TODO whose answer the spec gives, or a generated config with the wrong placement, caption or key |
| | a row reads "(unlabelled)", a value from the wrong cell, or a missing sub-tab while the screenshot shows it |
| | an ENV message while setup says every service answers, or a verdict that blames both UIs the same way for a component you can see rendering |

A product gap goes to the story's developer through the verdict and the comment; never file it as a tool gap.
For a tool gap:

1. **Do not patch** `results-*`, `verdict.*`, `resolve.json` or a generated config to get the story through.
2. **Say so in one line**: the story, the file and line, and which column above it falls in.
3. **Report it on the person's go** (it leaves the machine): a GitHub issue on this repository with the
   "Tool gap" template — `gh issue create --repo Blackbaud-LakshmiSupriya/Allowlist-Readiness-Verifier --template tool-gap.md`
   or the issue page in a browser. Paste, word for word: the `Version` line from `setup.ps1` step 0, the story
   id and kind, the exit code, the first blocker from the verdict, the config file and line, and the step of the
   runner's results that went wrong. Attach `runs\<id>\` zipped without the screenshots and never `.auth\`.
4. **Fixing it yourself is allowed** (it is an ordinary code change, within the folder the gap names): branch
   `gap/<story id>`, add a row to the current run report in `readiness-verdict/docs/run-reports/`, `npx tsc
   --noEmit` in the package you touched, keep every `.ps1` UTF-8 with BOM, push and open a pull request to
   `main`. Never leave a fix only
   in a local clone: the next `git pull` loses it and every other machine keeps the gap.
5. **Never widen the rules to pass a story**: `verify-policy.json`, the legacy conditions in
   `readiness-evidence-poster/config.template.json` and the rules in `verify.ts` are team decisions.

**Updates**: `setup.ps1` step 0 prints the version and says when `origin/main` is ahead. `git pull` when no run
is active, then run setup again. Quote that version line in every report.
