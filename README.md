# Allowlist Readiness Verifier

Decides whether a Blackbaud CRM story is **ready to be allowlisted** for SKY UX. A story names one page
component converted from the classic webshell (ExtJS) to SKY UX: a tab, a section, or an action. The verifier
runs that component in **both** UIs on the developer's **local** CRM, judges the evidence by fixed rules, and
writes the evidence comment on the Azure DevOps story.

It never allowlists anything. Allowlisting is the change in the Infinity repo (the component GUID added to the
allowlisted set) and its pull request. **VERIFIED here means "ready to be allowlisted."**

It is generic: every rule keys off the page spec (Visible expressions, tab nesting, list columns, link fields,
record operations), not off a product. It has been proven on the Wealth and Ratings pages; the next feature,
whatever page it sits on, runs the same way.

> Internal tooling. Contains test-environment URLs and record identifiers; keep this repository private.

## Quick start

```powershell
git clone https://github.com/Blackbaud-LakshmiSupriya/Allowlist-Readiness-Verifier.git
cd Allowlist-Readiness-Verifier\readiness-verdict
.\setup.ps1                                   # checks every prerequisite, applies the safe fixes, prints the fix for the rest
.\Verify-Readiness.ps1 -Story 4017411 -DryRun # one story → runs\4017411\verdict.json + comment.html (nothing posted)
.\Verify-Feature.ps1 -Feature 3610843         # every testing story of a feature → runs\feature-3610843\table.md
.\Verify-Readiness.ps1 -Story 4017411 -Post   # post the comment after a -DryRun / -NoPost run (every run adds its own comment; existing comments are never considered or deleted)
```

## Set up a new machine

Most people set this up through an AI agent. Both paths end in the same place: `setup.ps1` says **Ready**.

### Path A: let the agent do it

1. Clone the repository and open the folder in the agent you use: GitHub Copilot in VS Code (Chat, agent mode),
   Copilot CLI, Claude Code, or any agent that reads `AGENTS.md`.
2. Say: **"set up the allowlist readiness verifier on this machine, then check whether story `<id>` is ready to be allowlisted."**
   The skill is one file, `readiness-verdict/SKILL.md`; every harness finds it through its own entry point
   (`.github/copilot-instructions.md` and the `/allowlist-readiness` prompt for Copilot, `.claude/skills/` for
   Claude Code, `AGENTS.md` for the rest).
3. The agent runs `setup.ps1`, applies the safe fixes itself (`npm ci`, the template copies, starting `ng serve` and
   the BFF in their own windows), and hands you only what is yours: installing a program, the ADO token, the local
   CRM site, and one Blackbaud ID sign-in in the Chrome window it opens.
4. The agent runs the story, reads the verdict (`runs\<id>\verdict.json`, `markdown` field) and relays it word for word. It never posts, accepts a
   REVIEW or creates data outside the forge without your explicit go.

### Path B: by hand

**Before the repository.** These live outside it and are the developer's normal local stack:

| Need | What exactly |
|---|---|
| Local classic CRM | the site in IIS at `https://localhost/MAIN` with its database (`BBInfinity`). Other hosts are refused on purpose. |
| SKY UX host SPA | a checkout of `skyux-spa-infinity` (default `C:\Projects\SkyUX\skyux-spa-infinity`) with `featureFilter.bypass: true` in `skyuxconfig.serve.json`; served by `ng serve` (port 4200 by default; setup detects a neighbouring port) |
| Local BFF | `inf-uxbff-svc` running without a debugger attached (a debugger break pauses every proxied call) |
| Browser | Google Chrome. Playwright runs the installed Chrome; Chromium is never downloaded (the corporate network blocks it). |
| Node | Node 24 through nvm for Windows (`nvm install 24; nvm use 24`) |
| Git | on PATH; `setup.ps1` uses it for the version and the update check |
| ADO token | a personal access token with work-item read / write, in the `ADO_PAT` environment variable (never in a file) |
| Spec index | the Infinity checkout (`CRM_SPEC_ROOT`, default `C:\Projects\Infinity\DEV\MAIN`) and the Infinity MCP's `crm-config.db` index. Setup prints the exact indexing command when it is missing; the first build takes 30 to 60 minutes. |
| SQL access | only for test-data-forge: your local SQL instance, asked once on its first use |

**Then:**

1. Clone and run setup from `readiness-verdict\`:
   ```powershell
   git clone https://github.com/Blackbaud-LakshmiSupriya/Allowlist-Readiness-Verifier.git
   cd Allowlist-Readiness-Verifier\readiness-verdict
   .\setup.ps1
   ```
   One line per step, ✓ ready, ✗ blocking with the exact fix command under it, ! a note. Setup applies the safe
   fixes itself (`npm ci` in the two runners, copying `local-crm.template.json` and `records.template.json`) and
   describes the rest.
2. Run every fix it prints, then run `.\setup.ps1 -Check` again, until it ends with **Ready**. On a ready machine
   the check takes five seconds; a new person with the local stack is running stories in about an hour.
3. Run the first story with `-DryRun`. A Chrome window during the run means the Blackbaud ID session is new or
   expired: sign in once; the session is saved and reused.
4. Open `runs\<id>\verdict.json` (`markdown` field) and `runs\<id>\comment.html`.

`local-crm.json` starts from the template with the standard local values; setup's live probes tell you when one is
wrong. `records.json` starts with a placeholder; the resolver picks a constituent from the local database on the
first run and writes it back.

## Use it

| Command | What happens |
|---|---|
| `.\Verify-Readiness.ps1 -Story <id>` | resolve → run both UIs on the local CRM → verify. 1.5 to 3 minutes for a tab, section or action; 2.5 to 5 for an add, edit or delete |
| `… -Story <id> -DryRun` | the same, plus `runs\<id>\comment.html`: the evidence comment exactly as it would be posted, nothing uploaded |
| `… -Story <id> -Accept` | no new run: records the person's confirmation of a REVIEW verdict (same fields, other names) in `verify-policy.json` and verifies again |
| `… -Story <id> -Post` | posts the comment to the story after a `-DryRun` / `-NoPost` run; every run adds its own comment — existing comments are never considered or deleted (2026-12-08) |
| `… -Headed`, `-SkipAuth` | show the browsers; trust the saved sign-in |
| `.\Verify-Feature.ps1 -Feature <id>` | every open testing story of the feature, sections before actions; the table is printed, every artefact stays story-wise under `runs\<story>\` |
| `.\Verify-Feature.ps1 -Feature <id> -Only <id>,<id>` | a subset, after a fix |
| `.\Verify-Feature.ps1 -Epic <id>` | every feature of the epic (hours; the agent says the count and the time first) |

Run a feature or epic in its own visible PowerShell window; `runs\<story>\verdict.json` appears per finished story and
the run is over when the window closes (nothing is stored per feature).

### Talking to the agent

Once the setup says Ready, open the repository folder in Claude Code (or VS Code with Copilot) and ask in plain
words. The agent maps these onto the commands above, runs them in the foreground, and relays the files.

| You want | Say |
|---|---|
| The machine checked | "Run the setup check and tell me what is missing." |
| One story checked | "Check whether story 4017411 is ready to be allowlisted." |
| The comment before anything is posted | "Run story 4017411 as a dry run and show me the evidence comment." |
| A REVIEW, same fields with other names | "Show me the field names that differ on 4017487. If it is only a relabelling, accept it." (the agent runs `-Accept` only on that yes) |
| A REVIEW, hidden or empty for the test record | "Story 4017509 is hidden for the test record. Create the local test data it needs and run it again." |
| A failure explained | "Story 4017499 failed. Give me the first blocker word for word." |
| Post the evidence | "4017411 is VERIFIED. Post the comment to the story." (only VERIFIED, only on this sentence) |

The agent never types ids, captions or results itself, never posts without the sentence that says to post, and
never accepts a REVIEW or creates data outside test-data-forge on its own.

### Verdicts and exit codes

| Exit | Verdict | Meaning | What happens next |
|---|---|---|---|
| 0 | VERIFIED | ready to be allowlisted | post on an explicit go |
| 5 | REVIEW | both UIs agree but a person decides | same fields with other names → `-Accept` on a yes. Hidden in both UIs for the test record, or an empty list → missing local test data: the agent runs **test-data-forge** for the component GUID, points the story at the record in `records.json`, re-runs. Only a rule that needs a product the local CRM lacks stays with the person |
| 1 | FAILED / NOT_VERIFIED | not ready | the blockers in the verdict go to the story's developer |
| 2 | environment | a service is down, another run is active, no index or token | relay the message; `setup.ps1 -Check` |
| 3 | needs input | a record, or a TODO in a generated config (file and line printed) | a person answers, then re-run |
| 4 | unsupported kind | the resolver cannot place the component | relay `kindReason` from `resolve.json`; if the spec plainly shows it, that is a tool gap (below) |
| 6 | LEGACY-ONLY (deferred) | the component, or a tab / section above it, is visible only on the old page or outside the webshell | report as deferred with the condition from `resolve.json`; the evidence poster tags it `Deferred` with the standard comment right away (standing go 2026-12-02) |

### Evidence on disk

| File | What |
|---|---|
| `readiness-verdict\runs\<id>\comment.html` | the evidence comment as it would be posted: the deliverable |
| `readiness-verdict\runs\<id>\verdict.json` | the verdict (its `markdown` field is the human-readable text): blockers, review items, cross-UI differences |
| `readiness-verdict\runs\<id>\resolve.json` | what the story resolved to: kind, page, tab, section, action, record, both URLs |
| `readiness-verdict\runs\<id>\results\results.json` | every check in both UIs (render readable with `npx tsx src\report\rerender.ts <dir>` in the runner) |
| `readiness-verdict\runs\<id>\run.log` | the story's console log from a feature run |

Findings of each feature or epic run are written up in `readiness-verdict/docs/run-reports/`.

## How it works

```mermaid
flowchart LR
    ADO[(Azure DevOps<br/>story / feature)]
    SPEC[(Infinity spec index<br/>page · tab · section · action GUIDs)]
    DB[(Local CRM database<br/>BBInfinity)]

    subgraph RV["Readiness Verdict  (readiness-verdict/)"]
        direction TB
        R[Story Resolver<br/>src/resolve.ts]
        V[Verdict Rules<br/>src/verify.ts + verify-policy.json]
        A[Review Acceptance<br/>src/accept.ts]
        P[Comment Poster<br/>src/post.ts]
        F[Feature loop<br/>Verify-Feature.ps1]
    end

    subgraph RUN["Both UIs on the local CRM · Playwright + installed Chrome"]
        direction TB
        CPC[Component Parity Check<br/>component-parity-check/<br/>tab · section · action, read-only]
        FLC[Form Lifecycle Check<br/>form-lifecycle-check/<br/>add → edit → delete a marker row]
    end

    CLASSIC[Classic webshell<br/>https://localhost/MAIN]
    SKY[SKY UX dev mode<br/>ng serve + local BFF]
    TDF[Local Test Data Forge<br/>test-data-forge/]
    TPL[Evidence comment template<br/>readiness-evidence-poster/src/templates.ts]

    ADO --> R
    SPEC --> R
    R -->|kind: tab · section · other action| CPC
    R -->|kind: add · edit · delete with an Add| FLC
    R -.->|legacy condition → DEFERRED, exit 6| ADO
    CPC --> CLASSIC
    CPC --> SKY
    FLC --> CLASSIC
    FLC --> SKY
    CPC -->|results.json| V
    FLC -->|results.json| V
    V -->|VERIFIED| P
    V -->|REVIEW: same fields, other names| A
    V -.->|REVIEW: hidden for every local record| TDF
    TDF -.->|creates data through product procedures| DB
    TDF -.->|records.json story entry| R
    TPL --> P
    P -->|evidence comment| ADO
    F -->|one story at a time| R
```

1. **Story Resolver** reads the story from ADO, finds its component GUID in the Infinity spec index, and decides
   the kind, the page, tab, section, form or record operation, the sibling add / edit / delete stories, the test
   record and both URLs. A component whose Visible chain carries one of the team's legacy conditions (old page,
   outside the webshell, product flags) resolves DEFERRED without a run. Written to `runs\<id>\resolve.json`.
2. **The runner** for that kind opens the component in classic and in SKY UX against the same local database
   and records every check, service call, id, field, payload and screenshot. Component Parity Check is
   read-only (forms cancelled, prompts declined, writes blocked at the network layer). Form Lifecycle Check
   writes, but only a `CHKTEST` marker row that it edits and deletes again, with an integrity check. A broken
   environment (a service down, a dev-server overlay, a list stuck loading) ends as ENV, never as FAILED.
3. **Verdict Rules** judge `results.json`: PASS outcomes and no FAIL rows in either UI, the story's ids observed
   in both and equal to the spec, no vacuous PASS, every cross-UI difference blocks unless the team's policy
   allows it, local host and dev mode confirmed, both screenshots present. A component hidden in both UIs, an
   empty list, or a sub-tab neither UI renders is parked as REVIEW with the rule that caused it.
4. **Comment Poster** renders the evidence comment with the one shared template (summary, classic vs SKY UX
   snips, how to get there, test results, parity findings) and posts it once, with a footer token that
   prevents a second post. `-DryRun` writes `runs\<id>\comment.html` instead.
5. **Local Test Data Forge** is the answer to "hidden for every local record" and "empty list": given the
   component GUID it checks the local database and creates what is missing through the product's own
   procedures, transactional, audited, local only. The story is then pointed at that record with a `story:<id>`
   entry in `records.json`.

## The parts

| Folder | Name | What it does |
|---|---|---|
| [`readiness-verdict/`](readiness-verdict/README.md) | Readiness Verdict | Entry point: `Verify-Readiness.ps1`, `Verify-Feature.ps1`, `setup.ps1`, the resolver, the verdict rules, the poster, the skill, [`CONTRACT.md`](readiness-verdict/CONTRACT.md) with every rule and its date |
| [`component-parity-check/`](component-parity-check/README.md) | Component Parity Check | Read-only parity of tabs, sections and every non-lifecycle action, both UIs; generates its configs from the spec |
| [`form-lifecycle-check/`](form-lifecycle-check/README.md) | Form Lifecycle Check | Add → edit → delete lifecycle of a marker row, both UIs, keyboard and payload evidence; generates its configs from the spec |
| [`readiness-evidence-poster/`](readiness-evidence-poster/README.md) | Readiness Evidence Poster | The one evidence-comment template; the team's legacy conditions; the "Deferred" tag flow |
| [`test-data-forge/`](test-data-forge/README.md) | Local Test Data Forge | Finds or creates the local test data a component needs, through the product's procedures |

## Rules everyone follows

- Local CRM only; any other classic host is refused.
- Nothing that reaches ADO is typed by a person or an agent: resolve → run → verify → post, and the files are relayed.
- Posting needs a VERIFIED verdict and an explicit go. `-Accept` is the person's decision. Changing `verify-policy.json`
  or the legacy conditions is a team decision.
- Test data is created only through test-data-forge (the product's own procedures, audited, local only); never ad-hoc SQL.
- `results-*`, `verdict.*`, `resolve.json`, `comment.html` and generated configs are never edited to pass a story.
- Never commit `.auth/`, `node_modules/`, `results-*`, `test-results-*`, `runs/`, `local-crm.json`, `records.json`.

## Keeping it current

**Version and updates.** Versions are git tags on `main` (`v1.0.0` is the state after the epic proof run).
`setup.ps1` step 0 prints the version and, after a read-only fetch, says when `origin/main` is ahead. Pull when no
run is active and run setup again.

**Tool gap or product gap.** A blocker that names a difference between the UIs is the product's and goes to the
developer through the verdict. A run that could not read, drive or resolve what the spec and both UIs plainly show
is the tool's. For those, file a GitHub issue on this repository with the **Tool gap** template: the version line,
the story and kind, the exit code, the first blocker word for word, and the run folder without screenshots or auth.
Agents do this on the person's go; the rules are in `readiness-verdict/SKILL.md` section 7.

**Contributing a fix.** Branch `gap/<story id>` (or a topic branch), work inside the folder the gap names, add a
row to the current run report, `npx tsc --noEmit` in every package you touched, keep every `.ps1` UTF-8 with BOM,
open a pull request to `main`. Never leave a fix only in a local clone.
