---
name: "readiness-evidence-poster"
description: "Compare a allowlisted component between classic CRM and SKY UX, run its spec-type checklist, and attach the report to ADO. Given an ADO user story (or a spec GUID) for the classic-CRM to SKY UX migration -- typically a story allowlisting a tab, section, action, or form in the access-resolver: resolves the story to its Infinity spec using ONLY the test-data-forge skill (its GUID index -- no MCP server); uses the test-data-forge skill to verify the required test data exists in the LOCAL database (creating it when missing); opens BOTH the classic webshell and the new SKY UX UI locally, navigates to the exact spec, snips the component in each UI for side-by-side comparison; runs the matching form-lifecycle-check spec-type test (tab / section / action / form lifecycle) in both UIs; and posts a spec-type-specific report comment on the ADO story: Part 1 per spec type (form checklist table, or a 2-line summary for section/tab/action), Part 2 classic and SKY UX snips side by side, Part 3 a generic navigation workflow for both UIs (plus data-setup steps when data was created), then the PASS/FAIL test results and (for forms only) a table of contents. NOTHING is stored locally -- snips live in a %TEMP% folder only long enough to be uploaded as ADO attachments, then the folder is deleted, so the repo stays publishable. Works from any agent surface -- VS Code Copilot, Claude Code, Claude Desktop, or plain CLI. Use whenever the user gives a story id / user story text / spec GUID and wants classic-vs-SKY-UX comparison evidence and test results for a allowlisted component attached to ADO."
---

# Classic ↔ SKY UX Allowlist Agent

Turn a user story into an ADO report: **spec found (test-data-forge)
→ data verified → both UIs opened → snips captured → spec-type
checklist executed → spec-type-formatted report comment posted → every local
trace deleted**.

The agent (you) is the brain; `Run-EvidencePoster.ps1` is the deterministic
muscle. Any surface that can read this file and run PowerShell can execute the
full flow.

**Storage rule: the repo never holds evidence.** All intermediates go to
`%TEMP%\classic-skyux-allowlist\<run>` and are deleted after the comment is posted. The
ADO comment IS the deliverable.

---

## Inputs

One of:

| Input | Example | How it is resolved |
|---|---|---|
| ADO story id | `4042041` | Fetched via ADO REST (`ADO_PAT`, Work Items: Read) — title + description give the component kind and spec GUID |
| User story text | pasted description | You extract the component kind (Action / Form / Section / Tab) and the spec GUID from the allowlist block |
| Spec GUID | `970a952b-…` | Resolved directly via test-data-forge (see Phase 1) |

## Phases (always in this order)

### Phase 0 — Tag gate (automatic, first thing `-Story` does)

Before anything is resolved, `-Story` reads the tags of the **user story and
its parent feature** and compares them (case-insensitive, whole tag) with
`config.json` → `skip.tags`: `NoEnterpriseProduct`, `Will Not Address`,
`Deferred`. If any matches, the story is **not tested**: the output shows
`SKIP=<tags>` (with which work item carried the tag) and the run ends there.
Post the reason and clean up:

```powershell
.\Run-EvidencePoster.ps1 -NotTested -RunFolder <RUN_FOLDER> -NotTestedStory <id>   # -DryRun to preview
```

It comments *"Not going to test this story because it is tagged …"* with a
table of tag · work item · title — every run ADDS its comment; existing
comments are never considered or deleted (person's instruction 2026-12-14,
same rule as the verdict pipeline's post step) — then deletes the run folder.
No Phases 1–5, no index check, no data, no browser.

### Phase 1 — Resolve the story → spec (test-data-forge only)

```powershell
cd readiness-evidence-poster
.\Run-EvidencePoster.ps1 -Story 4042041            # or -Guid <guid> -SpecType form -Name "Contact Information"
```

Fetches the story, parses the GUID and component kind, creates
`%TEMP%\classic-skyux-allowlist\<story>-<slug>\` with `manifest.json`, and prints
`RUN_FOLDER=<path>` for the later phases.

Phase 1 depends on **one thing only: the test-data-forge skill**. This
skill itself never calls an MCP server (bbcrm-mcp / skyux-mcp-server) — not
as a preference, not as a fallback. Whatever index tiers test-data-forge
uses internally (its own TSV, an external index it is configured to reuse,
live ripgrep) are its business; just follow that skill.

**Index check first.** Run test-data-forge **Phase 1 step 1**. If its
index exists, use it — **never ask about re-indexing** (no age limit, no
periodic prompt). Only when no index exists yet, ask **once** (interactive
question, same turn): *Build the index now* / *Live ripgrep for this run*.
Re-index only when the developer explicitly asks.

The index location comes from `config.json` → `index.dataForgeDir` (template
in `config.template.json`) — never hard-code it.

**Resolve** the GUID with test-data-forge **Phase 2** (cache → index →
live ripgrep) and read the owning XML for type, captions, `Visible=`
conditions and the backing data form / data list:

- spec GUID → owner = file whose root `ID` equals the GUID;
- page-element GUID (Tab / Section / Action / Tile) → owner = the
  `PageDefinitionSpec` containing that element; record parent tab, `Visible=`
  and backing `DataForm`/`DataList` ID;
- `ServiceRevisions` copies and plain referencers are never owners.

The **component kind** comes from the story's allowlist block
(`type: ComponentType.Section|Tab|Action|…`), not from words in the title —
`"Section - X (Tab: Y)"` is a section whose parent is tab Y.

Record `specType`, `name`, and the owning spec file path in the manifest.

**Legacy-only check — last step of Phase 1, always run.** Some components are
visible only in the legacy UI; they are not migrated to SKY UX and must not be
captured or tested:

```powershell
.\Run-EvidencePoster.ps1 -LegacyCheck -RunFolder <RUN_FOLDER> -PageFile <owning page spec> -ElementId <component GUID>
```

It reads the component's `Visible=` expression and every ancestor's (section,
tab, nested tab) and **evaluates each expression in the SKY UX context**
(2026-12-13, `src/legacy-check.ts`, shared with readiness-verdict's resolver)
against `config.json` → `legacy.conditions`:
`Page.Fields!ISOLDPAGE`, `Not Globals.IsWebShell`,
`Products.ProductIsInstalled(InstalledProducts.FriendsAskingFriends)`,
`Products.ProductIsInstalled(InstalledProducts.FriendsAskingFriendsNationalEvents)`,
`Page.Fields!ISFAFREGISTRANT`, `Page.Fields!ISGIFTTHROUGHFAFEVENT`,
`Page.Fields!ISPAYMENTTHROUGHFAFEVENT`, `Page.Fields!ISTEAMFUNDRAISINGEVENT`, `Not Page.Fields!ENTERPRISE_FLAG`,
`Page.Fields!LINKEDTORE7`, `Page.Fields!RE7WEBCONFIGURED`.
Each configured flag has a fixed SKY UX value (a positive flag is false; a
`Not X` flag fixes `X` to true); every other term is unknown. A component is
legacy-only **only when the whole expression can never be true in SKY UX** —
`Page.Fields!ISOLDPAGE Or <non-legacy condition>` is *not* deferred (the other
branch can still show it; a note says so), while
`Page.Fields!ISOLDPAGE OR (Not Globals.IsWebshell)` *is* (both branches are
legacy). A flag preceded by `Not` (e.g. `=Not Page.Fields!ISOLDPAGE andAlso
Globals.isWebshell`) means "new page only" and does **not** defer. An
expression the parser does not understand falls back to the old containment
rule. The result — including the *why it fails* reason per match — goes to
`manifest.legacy`.

- `LEGACY=none` → continue with Phase 2.
- `LEGACY=deferred` → **end the run here** — run this right away, no go needed
  (standing go 2026-12-02); the result is already recorded in `manifest.legacy`:
  ```powershell
  .\Run-EvidencePoster.ps1 -Defer -RunFolder <RUN_FOLDER> -DeferStory <id>   # -DryRun to preview
  ```
  adds the `legacy.tag` (`Deferred`) to the story, posts the comment *"We are not supporting this because of this condition and added the Deferred tag."* with a table of the matching condition(s) and the *why the condition fails in SKY UX* reason, and deletes the run
  folder. Phases 2–5 are skipped.

### Phase 2 — Ensure test data (test-data-forge)

Invoke the **test-data-forge** skill with the resolved GUID. It checks the
LOCAL database, creates missing data automatically (transactional, disclosed,
local-only), and returns record ids plus the exact UI navigation path for both
UIs. Write into the manifest: `record`, `navClassic`, `navSkyux`, plus the
spec-type extras the comment template needs:

- all types → `component` (`{ caption, page, tab, section }` — human captions,
  used for the Part 1 summary lines)
- form → `toc` (tabs → sections → fields from the spec XML) and
  `formChecklist` (Part 1 checklist rows — supplied per form)
- action → `actionBehaviour` (what invoking it does, one sentence)
- section / tab → `parentContext` (the page / tab it lives on)
- optional → `intro` (2 lines that replace the generated Part 1 summary)

**Navigation steps (`navClassic` / `navSkyux`) must be generic** — what a
person clicks, never ids: no GUIDs, URLs, query strings, page / record ids or
lookup ids. Describe the record by kind, not by name or number, e.g.
"Constituents › search for a group constituent › open the record › open the
Wealth and Ratings page › open the Group Member Ratings tab". Write the SKY UX
steps the same way (open the record › the page › the tab), not as a URL. (The
template strips any ids / URLs that slip through, but write them generically.)

**If Phase 2 created data**, also write `dataSetup`: generic UI steps that
create the same data by hand (from data-forge's manual creation steps — no
ids). They appear in Part 3 before the navigation steps.

Do not continue until data existence is confirmed. Then write **`nav-plan.json`**
into the run folder — the deterministic navigation script src/capture.ts follows it
exactly (no LLM in the loop). **Plan cache:** Phase 1 seeds the run folder from
`plans/<guid>.json` (repo-local but **gitignored** — never published) when a
previous run proved a path for this spec; reuse the cached steps but always
re-verify `recordId`, `data.records`, and `skyMigrated` against the fresh Phase 2
output before capturing — captions and migration state go stale. Phase 5 saves
the proven plan back to the cache automatically (run-specific keys —
`navResult`, `testResults`, `environment` — are stripped first; only the
navigation itself is cached).

`nav-plan.json` is also the **single source of truth for the report comment**:
Phase 3 writes `navResult` back into it, Phase 4 writes `testResults`, and Phase 5
renders the comment from this file alone (plus the manifest extras) — if a key is
missing or a `navResult.status` is `failed`, Phase 5 posts a **BLOCKED report**
on the story instead of the full evidence comment (see Error handling).

```json
{
  "storyId": 4042041, "guid": "…", "specType": "form", "specName": "…",
  "pageId": "<hosting page guid>", "recordId": "<record guid>", "skyMigrated": true,
  "steps": [
    { "kind": "page" },
    { "kind": "tab", "caption": "Contact" },
    { "kind": "section", "caption": "Contact information" },
    { "kind": "action", "caption": "Edit", "classic": { "tooltip": "…", "rowText": "…", "menuItem": "…" }, "sky": { "role": "button", "name": "…" } },
    { "kind": "form", "caption": "Edit contact information" }
  ],
  "target": { "kind": "form", "caption": "Edit contact information" },
  "data": {
    "status": "ok",
    "created": false,
    "records": [{ "label": "…", "id": "…" }],
    "error": null
  },
  "manualSteps": ["…from data-forge…"],

  "preconditions": [
    { "kind": "featureFlag", "name": "…", "expected": true },
    { "kind": "allowlisted", "componentId": "…" },
    { "kind": "role", "name": "…" }
  ],

  "navResult": {
    "classic": {
      "status": "ok",
      "failedStep": null,
      "error": null,
      "snip": "classic-ui.png",
      "durationMs": 0
    },
    "sky": {
      "status": "failed",
      "failedStep": { "index": 3, "kind": "action", "caption": "Edit" },
      "error": { "code": "element-not-found", "message": "…", "screenshot": "sky-failure.png" },
      "snip": null,
      "durationMs": 0
    }
  },

  "testResults": {
    "mode": "safe",
    "spec": "tests/form-lifecycle.spec.ts",
    "startedAt": "…", "finishedAt": "…",
    "checks": [
      { "name": "dialog a11y on open", "status": "PASS", "ui": "classic", "detail": null },
      { "name": "empty save rejected", "status": "FAIL", "ui": "new-ui", "detail": "…why…" },
      { "name": "keyboard-only fill", "status": "BLOCKED", "ui": "new-ui", "detail": "nav failed at step 3" }
    ],
    "summary": { "pass": 0, "fail": 0, "blocked": 0 }
  },

  "environment": {
    "classicBaseUrl": "…", "skyHost": "…", "database": "…", "capturedAt": "…"
  }
}
```

| Key | Written by | Used in the comment for |
|---|---|---|
| `steps`, `target`, `data`, `manualSteps` | Phase 2 (agent, from data-forge) | Navigation steps for both UIs |
| `preconditions` | Phase 2 (agent) | Explaining a nav failure caused by a condition (flag off, not allowlisted, missing role) |
| `navResult` | Phase 3 (`src/capture.ts`) | Snip availability; on `failed`, the error code + failed step are reported instead of a snip, and dependent checks are marked BLOCKED |
| `testResults` | Phase 4 (form-lifecycle-check, copied back) | PASS / FAIL / BLOCKED table + summary line |
| `environment` | Phase 3 (`src/capture.ts`) | Footer of the comment (where/when the evidence was captured) |

`navResult.<ui>.error.code` values: `element-not-found`, `timeout`,
`precondition-failed` (include which precondition), `sign-in-failed`,
`not-migrated` (sky side when `skyMigrated` is false), `unexpected-error`
(uncaught exception — message + failure screenshot recorded). A nav failure on
one UI never blocks the other — the comment reports the asymmetry, which is
often the actual finding.

### Error handling — what to do when a phase cannot deliver

`data.status` values: `ok`, `not-found` (record type exists but no usable row
and creation is not possible for this spec), `creation-failed` (data-forge
attempted creation and the DataFormSave failed — put the service error in
`data.error`), `db-not-local` (data-forge refused because the target database
could not be confirmed local). Anything other than `ok` **stops the pipeline
before Phase 3** — never capture or test against unverified data — and is
**posted to the story** as a BLOCKED report (see the table below).

**Every run ends with a comment on the story.** Whatever phase stops, fails
or is skipped (from Phase 2 on — Phase 1 needs a resolved story), finish with
`-Post` so the story shows either the full evidence or a BLOCKED report with
the reason. Never end a run silently with the reason only in the chat. Use
`-Post -DryRun` only when the user asks to preview first.

| Failure | Recorded where | What happens next |
|---|---|---|
| Phase 0: story or parent feature tagged `NoEnterpriseProduct` / `Will Not Address` / `Deferred` | `manifest.skip` | `-NotTested`: post "Not going to test this story because it is tagged …"; run ends |
| Phase 1: story has no GUID / spec not found by test-data-forge | agent output | Stop. Ask the user for the GUID or the correct story — nothing is created yet (no run folder, so nothing to post) |
| Phase 1: component visible only under a legacy condition | `manifest.legacy` | `-Defer`: tag the story `Deferred` + post the "not supporting this because of this condition" comment, without asking (standing go 2026-12-02); run ends |
| Phase 2: data missing and cannot be created | `data.status` + `data.error` | Skip Phases 3–4, but **always post the reason on the story**: write `data.status`, `data.error` (the real SQL/service error), `preconditions`, and data-forge's full `manualSteps` (create-by-hand steps **and** see-it steps) into `nav-plan.json`, then run `-Post` → BLOCKED report. Tell the user too; re-run from `-Capture` once data exists |
| Phase 3: nav fails on one UI | `navResult.<ui>` | Continue with the other UI; dependent checks become BLOCKED; the asymmetry goes in the report |
| Phase 3: nav fails on both UIs / uncaught exception | `navResult` (`unexpected-error`) | Skip `-Test`, run `-Post` → BLOCKED report (error code, failed step, failure screenshot). Then fix the plan (stale captions? wrong record?) and re-run `-Capture`; the run folder is kept |
| Phase 4: skipped (user asked, or no checklist spec for this spec type on the current branch) | `manifest.skippedPhases` | Record `{ "phase": 4, "reason": "…" }` in `manifest.skippedPhases`, then run `-Post` → BLOCKED report stating the skip and its reason (with the snips' evidence still in the run folder). Re-run `-Test` + `-Post` later for the full report |
| Phase 4: checklist crashes (vs. checks failing) | `testResults` absent | `-Post` posts a BLOCKED report; re-run `-Test` then `-Post` for the full report. Check FAILs are findings, not errors — they never stop the flow |
| Phase 5: attachment upload / comment POST fails | console error | Run folder is **not** deleted — re-run `-Post` after fixing the PAT/network; nothing was half-posted (snips upload before the comment) |

When blockers exist, `-Post` does **not** fail silently: it posts a **BLOCKED
report** comment on the story instead, so the reason is always visible in ADO:

- **Blocked because** — the root cause as a headline plus the root-cause list
  only (data failure with its status, nav failure with error code + failed
  step, missing evidence). Consequences are not listed as blockers: when data
  is missing, capture and the checklist appear once under "Not run as a result".
- For data failures, a plain-English explanation of the status
  (`creation-failed` / `not-found` / `db-not-local`) and the exact error.
- The failure screenshot, when navigation failed.
- **Visibility conditions** from `preconditions` (Visible= expressions,
  required products, allowlist entries).
- **Manual steps to create the data / unblock** from `manualSteps`.

The run folder is kept and the plan is NOT cached (it is unproven); fix the
blockers and re-run from the failed phase, then `-Post` for the full report.
Only the full evidence comment counts as done — the blocked comment just makes
the state visible on the story.

### Phase 3 — Execute the nav-plan in both UIs (src/capture.ts)

```powershell
.\Run-EvidencePoster.ps1 -Capture -RunFolder <RUN_FOLDER>
```

Prereqs: `config.json` (copy `config.template.json`: classic baseUrl + database
name, SKY host URL + `envId`/`svcId`, browser `channel` — `msedge` by default)
and `ng serve` running in skyux-spa-infinity for the SKY side. **SKY dev mode
is automatic**: before the first SKY step the agent checks that ng serve is
serving `sky.localUrl` (default `https://localhost:4200/infinity/`) and builds
the "SKY UX Host URL" itself (`…/infinity/?local=true&_cfgbr=…`, identical to
what ng serve prints — dev asset names are stable), so the host shows
"SKY UX Dev Mode: local" and serves your local bundle against your local CRM.
Nothing to copy after an ng serve restart; `sky.devModeUrl` is only an
optional override. If ng serve is not running, capture says so and the
deployed SPA is used (which fails through the cloud BFF proxy with 502 /
"The specified page could not be loaded."). The script (adopted from the parity
testing orchestrator) handles sign-in waits, the SKY environment picker, ExtJS
tab/section/action/form navigation, and logs service calls to `calls.json` for
debugging. It writes `navResult` (per UI: ok / failed step + error code) and
`environment` back into `nav-plan.json`, and produces in the temp folder:

| File | What |
|---|---|
| `classic-ui.png` / `sky-ui.png` | Component snip per UI (dialog-cropped for forms) |
| `calls.json` | Every captured service call, for debugging (auth headers never recorded) |
| `workflow.md` | Navigation workflow + test data used |
| `capture-summary.json` | What was produced / skipped and why |

**Read-only** — forms are opened and cancelled, never saved.

### Phase 4 — Run the spec-type checklist

```powershell
.\Run-EvidencePoster.ps1 -Test -RunFolder <RUN_FOLDER>        # add -Deep for the form Add→Edit→Delete lifecycle
```

Routes to the matching form-lifecycle-check test for the spec type —
`tests/tab.spec.ts`, `section.spec.ts`, `action.spec.ts`, or
`form-lifecycle.spec.ts` (deep) — and runs it in **both UIs** against the
**same environment as capture**: the orchestrator passes config.json's classic
URL/database, SKY host/envId/svcId, the SKY dev-mode URL (built automatically
by `src/sky-dev-url.ts`; stored with the runner's
sign-in state, so tests hit the local bundle) and browser channel as `CRM_*` /
`PW_CHANNEL` env vars, and selects the form-lifecycle-check feature config whose
tab / section / action carries the story id. If none exists, create it first:
action stories via `Run-FormLifecycle.ps1 -Stories … -Record …` (generator);
**tab / section-only stories by hand** in `form-lifecycle-check/src/config/features/`
(positive + negative record from Phase 2, captions/fields as rendered) and
register it in `registry.ts`. Afterwards, copy
the per-check PASS / FAIL / BLOCKED results into `manifest.testResults`
(`{ mode, checks: [{ name, status, ui, detail }] }`) from
`form-lifecycle-check/results-<mode>/results.json`. Failures do not stop the
flow — the comment is a report, and FAILs are findings worth posting.

**Parity findings:** compare the two snips yourself. Differences the checks
don't cover (missing actions, custom-HTML layout not replicated, raw internal
fields shown, …) go into `manifest.findings`
(`[{ area, classic, skyux, severity }]`); every template appends them as a
"Parity findings" table.

### Phase 5 — Post the spec-type-formatted report and clean up

```powershell
.\Run-EvidencePoster.ps1 -Post -RunFolder <RUN_FOLDER> -PostStory 4042041
```

Uploads the two UI snips as ADO attachments, renders the comment with the
template for the spec type (see below), posts it on the story (`ADO_PAT` needs
Work Items: Read & Write), then **deletes the temp folder**. Add `-DryRun` to
print the rendered comment (full or BLOCKED) without uploading or posting —
the run folder is kept. Pass `--keep` to
`src/post-comment.ts` only when debugging. If the pack is incomplete (missing
snip, failed nav, no `testResults`, form without TOC), it posts a **BLOCKED
report** instead, keeps the run folder, and skips the plan cache.

## Comment format (`src/templates.ts`)

Every evidence comment has the same three parts, then the run results:

| Part | Form | Section | Tab | Action |
|---|---|---|---|---|
| **1** | **Checklist table** (`formChecklist` rows: Check · Classic · SKY UX — supplied per form) | 2 summary lines: where the section lives + what was verified | 2 summary lines: where the tab lives + what was verified | 2 summary lines: where the action lives + what invoking it does / what was verified |
| **2** | Classic and SKY UX snips side by side | ← same | ← same | ← same |
| **3** | Generic navigation workflow for classic and SKY UX (no ids / URLs); if Phase 2 created data, the generic data-setup steps first | ← same | ← same | ← same |
| then | Form table of contents · test results · parity findings | Test results · parity findings | Test results · parity findings | Test results · parity findings |

Part 1 summary lines are generated from `component` (+ `actionBehaviour` for
actions); set `intro` to override them.

If a snip is missing, a form has no TOC, or there are no test results, the
**BLOCKED report** format is posted instead: header · blocker list · failure
screenshot (when captured) · manual unblock steps.

## Testing methodology per spec type

What the form-lifecycle-check tests verify for each spec type (reference — no
longer printed in the comment; Part 1 carries the form checklist or the
2-line summary instead):

| Spec type | Methodology (automated by form-lifecycle-check) |
|---|---|
| **Tab** | Positive record: visible in the tab strip → activates on click → URL reflects the tab id → hosts its section. Negative record: tab absent (proves `Visible=`). Console clean. (`tests/tab.spec.ts`) |
| **Section** | Renders under its tab with the expected caption → expected fields/columns render → new UI: backing view form / data list request actually issued → console clean. (`tests/section.spec.ts`) |
| **Action** | Visible + enabled per condition → invoke opens the expected form/confirmation → SAFE: cancel-only, confirmations declined → network evidence captured, NO save / record-operation-perform call issued. (`tests/action.spec.ts`) |
| **Form** | SAFE: open → inspect → cancel. DEEP lifecycle: Add → Edit → Delete on a self-created row — field inventory + dialog a11y on open, empty/invalid saves rejected, keyboard-only fill + Enter save, edit round-trip, delete confirmed, baseline guard; all evidence compared across both UIs. (`tests/form-lifecycle.spec.ts`) |

## Hard rules

- **Never store evidence in the repo** — temp folder only, deleted after post.
- Spec resolution uses test-data-forge **only** (read-only index/ripgrep
  lookups) — no MCP server; data **creation** also goes through
  test-data-forge only,
  with all of its gates (local DB only, transactional, disclosed, audited).
- Capture is **read-only** in both UIs: never save, never delete (deep form
  lifecycles run only inside form-lifecycle-check, which owns its own cleanup).
- The full evidence comment is posted only when the pack is complete (both
  snips, TOC for forms, test results for every spec type); incomplete runs post
  a clearly-marked BLOCKED report instead — never half-evidence presented as done.
