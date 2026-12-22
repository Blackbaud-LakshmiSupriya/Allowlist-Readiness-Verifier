# readiness-verdict — build contract (2026-10-30)

One entry point that takes an Azure DevOps (ADO) story id and produces a verified ADO comment, using the
tools that already exist in this repo. Nothing here is hand-authored by an AI at run time: every value
that reaches ADO is produced by a script from the story, the Infinity spec index, or a recorded run.

## Folder layout

```
readiness-verdict/
  SKILL.md                 agent contract (short): run Verify-Readiness.ps1, read the verdict (verdict.json, markdown field), say yes/no
  Verify-Readiness.ps1            orchestrator (UTF-8 WITH BOM, PowerShell 5.1-safe, npx via Invoke-Native)
  CONTRACT.md              this file
  records.template.json    page id -> local test record (copy to records.json, git-ignored)
  verify-policy.json       which cross-UI differences block posting
  src/
    ado.ts                 re-exports from ../../form-lifecycle-check/src/tools/ado.ts (GET only)
    mcp-index.ts           locate + read the Infinity MCP index database (better-sqlite3 from the MCP install)
    resolve.ts             story id -> resolve.json (ids, kind, urls)
    verify.ts              results.json (+ screenshots, environment) -> verdict.json (markdown field = the human verdict)
    post.ts                verdict + results -> ADO comment (table, 2 screenshots, network-call table)
  runs/<storyId>/          per-run working folder (git-ignored): resolve.json, verdict.json, posted.json, results\, run.log, a11y\
```

Tooling: no own `node_modules`. Scripts run with `..\form-lifecycle-check\node_modules\.bin\tsx.cmd` and
import types/helpers from `../../form-lifecycle-check/src/...` the way `readiness-evidence-poster` does
(see its `tsconfig.json`: `module: NodeNext`, `typeRoots` pointing at form-lifecycle-check). Node 24 is the
target runtime (the Infinity MCP requires it); nothing may depend on Node 20-only behaviour.

## Inputs the pipeline relies on

- `ADO_PAT` (Work Items: Read for resolve; Read & Write for post).
- The Infinity MCP index: `crm-config.db` in `INFINITY_INDEX_DIR`, else `%USERPROFILE%\.infinity-crm-index`,
  else `%USERPROFILE%\.skyux-crm-index`. `better-sqlite3` is loaded from the MCP install:
  `INFINITY_MCP_DIR`, else `%USERPROFILE%\.infinity-mcp-server`, else `%USERPROFILE%\.skyux-mcp-server`,
  else `C:\Projects\infinity-mcp-server` (all `/node_modules/better-sqlite3`). Open read-only.
  Tables used: `specs` (spec_id, form_id, file_path, spec_type, name, repo_id, last_indexed),
  `spec_nodes` (element_name, element_id, element_caption, page_id, page_caption, tab_id, tab_caption,
  section_id, section_caption, action_id, action_caption, attributes JSON, parent_chain JSON, spec_file,
  repo_id, depth), `action_configs` (action_id, action_caption, page_id, tab_id, section_id, target_type,
  target_primary_id, target_ids_json, action_attributes_json, descendants_json, spec_file, repo_id).
  When several repo_ids hold the same element prefer the row with the newest `last_indexed` in `specs`
  for that spec_file; otherwise the first row. Element ids are compared case-insensitively.
- Local CRM only: classic `https://localhost/MAIN` db `BBInfinity`; SKY UX = hosted shell in dev mode
  (`CRM_SKY_DEV_URL` built by `readiness-evidence-poster/src/sky-dev-url.ts`), `CRM_ENVID`
  `t--i078WBgtkqAVpbTaGFVng`, `CRM_SVCID ecrmsky`. These live in `readiness-verdict/local-crm.json`
  (git-ignored; template committed).

## resolve.json (written by src/resolve.ts)

```json
{
  "storyId": 4017421,
  "title": "Unfinished: Action - Add (Tab: Model Scores > Section: Model scores and ratings)",
  "kind": "add",                       // add | edit | delete | section | tab | unsupported
  "kindReason": "ShowAddDataForm",     // execution element, or why unsupported
  "guid": "5faff0ee-25af-426d-9367-72872d7438ca",   // the story's ID (component GUID)
  "dataFormId": "77e2beb6-b3c9-4c24-a665-3b48a6e3a559",   // from the story's "Data Form ID:" when present
  "recordOperationId": null,
  "page": { "id": "a6c2fffb-...", "caption": "Wealth and Ratings Page", "specFile": "Blackbaud.AppFx.WealthPoint.Catalog\\WealthInformation.Page.xml" },
  "tab": { "id": "1d27a18e-...", "caption": "Model Scores" },
  "section": { "id": "72c19d9c-...", "caption": "Model scores and ratings", "kind": "data-list", "dataListId": "d7a0cadb-..." },
  "action": { "id": "5faff0ee-...", "caption": "Add", "execution": "ShowAddDataForm", "targetId": "77e2beb6-..." },
  "form": { "id": "77e2beb6-...", "specFile": "Blackbaud.AppFx.ProspectResearch.Catalog\\ModelingAndPropensity\\ModelingAndPropensityAttribute.Add.xml", "formHeader": "Add a model scores and ratings attribute" },
  "record": { "id": "<guid from records.json for this page id>", "label": "Jim Biong 8-10000000" },
  "urls": { "classic": "https://localhost/MAIN/webui/webshellpage.aspx?databaseName=BBInfinity#pageType=p&pageId=...&recordId=...&tabId=...", "sky": "https://app.blackbaud.com/infinity/ecrm/pages/<pageId>/records/<recordId>?envid=...&svcid=ecrmsky&<pageId>-active-tab=<tabId>" },
  "siblings": { "add": 4017421, "edit": 4017422, "delete": 4017423 },   // same section, from the parent feature's children; null when not found
  "index": { "dir": "...", "lastIndexed": "2026-10-30T...", "repoId": "main" },
  "warnings": []
}
```

Rules: the story's description gives `ID:` (the GUID), `Data Form ID:` / `Record Operation ID:` and the
`type: ComponentType.X` hint (see `readiness-evidence-poster/src/resolve.ts` and
`form-lifecycle-check/src/tools/ado.ts parseStory` for the existing parsers — reuse, do not rewrite).
Kind: Tab/Section from ComponentType or the title prefix; for actions the execution child in the page spec
decides: `ShowAddDataForm` -> add, `ShowDataForm`/`ShowFlyoutDataForm` -> edit, `ExecuteRecordOperation`
or `ExecuteCLRAction` with a prompt -> delete, anything else -> unsupported. If the GUID is on several
pages, prefer the page whose Tab/Section captions appear in the story title's "(Tab: X > Section: Y)";
record every candidate in `warnings`. A missing record for the page -> `record: null` and the script exits 3
with the message "add an entry for page <id> (<caption>) to records.json".

## results.json additions (written by form-lifecycle-check's reporter; implemented separately)

- `environment`: `{ classicBaseUrl, classicDatabase, newUiBaseUrl, envId, skyDevMode: boolean, runToken, generatedAt }`.
- Screenshots: `<run output>/results/screens/<storyId>-<ui>-form-open.png` (classic: the dialog; SKY UX: full page
  with the modal open) and `<storyId>-<ui>-row.png` after save when applicable.
- New per-phase INFO rows `"<phase>: field update payloads"` with `data.fields = { <fieldid>: <normalized json> }`
  and cross-UI rows `"<phase>: field update payloads"` MATCH/DIFF in compare.ts.

Until those land, verify.ts must treat their absence as "not verified" (blocking), never as PASS.

## verdict.json (written by src/verify.ts)

```json
{
  "storyId": 4017421, "kind": "add",
  "verdict": "VERIFIED" | "FAILED" | "NOT_VERIFIED" | "ENV_MISMATCH",
  "resultsFile": "...", "resultsSha256": "...",
  "perUi": { "classic": { "outcome": "PASS", "playwrightStatus": "passed", "fail": 0, "warn": 1 }, "new-ui": { ... } },
  "blockers": ["..."], "warnings": ["..."],
  "ids": { "actionId": {"expected": "...", "classic": "...", "new-ui": "...", "match": true }, "dataFormInstanceId": {...}, "recordOperationId": {...} },
  "diffs": [{ "aspect": "Field set", "status": "DIFF", "detail": "...", "blocking": true }],
  "screenshots": { "classic": "path|null", "new-ui": "path|null" },
  "environment": { "classicBaseUrl": "...", "local": true, "skyDevMode": true }
}
```

Rules (verify-policy.json holds the knobs; defaults below):
1. The story's results exist for both UIs; per-UI `outcome` is PASS AND Playwright `status` is `passed`.
2. Zero FAIL rows. WARN rows are listed as warnings.
3. The keyboard-only save row ("A11y — form completed and saved using only the keyboard") is PASS where present.
4. ids: the configured action id / dataFormInstanceId / recordOperationId rows are PASS in both UIs and the
   observed ids are identical across UIs.
5. Rows that PASS without exercising ("nothing was saved — empty save not submitted", "ids identical" with
   no ids) count as NOT_VERIFIED blockers, quoted by name.
6. Cross-UI rows: every DIFF blocks unless its aspect is listed in `verify-policy.json#allow` (empty by default);
   "field update payloads" rows must exist and MATCH for add/edit kinds, else NOT_VERIFIED.
7. `environment.classicBaseUrl` host must be localhost (or 127.0.0.1) and `skyDevMode` true, else ENV_MISMATCH.
8. Both form-open screenshots must exist, else NOT_VERIFIED.
9. A fresh manual screenshot comparison must be recorded in `runs\<id>\findings.json` (a JSON array; `[]`
   means reviewed with no findings), else NOT_VERIFIED. Any entry with `graphical: true` is a FAILED blocker,
   including cosmetic graphical differences. Minor non-graphical findings remain informational.
The verdict markdown (verdict.json `markdown`) is at most 60 lines: verdict, per-UI summary, blockers, warnings, diffs, ids table.

## The ADO comment (built by src/post.ts)

Plain HTML, nothing else:
1. One line: `Story <id> — <kind> "<action caption>" verified on local CRM (classic + SKY UX) on <date>`.
2. Table "Scenario | Classic | SKY UX": one row per non-INFO checklist row of this story, status as ✅ PASS /
   ❌ FAIL / ⚠️ WARN / N/A, detail text trimmed to 120 chars. Then a short list of cross-UI differences
   (DIFF rows) if any, each one line.
3. Two images side by side: the classic form-open screenshot and the SKY UX one (uploaded as attachments).
4. Table "Service call | Classic | SKY UX | Same id": the WebShellService section-action call (actionId),
   the UIModelingService createDataFormSession call (dataFormInstanceId), confirmFormSession status, and the
   record-operation call (recordOperationId) when present; ids shortened to 8 chars + ….
5. Footer: one line — `This comment was generated and posted by the allowlist-readiness verification agent.`
   (2026-11-16: replaces the `readiness-verdict run <runToken> · …` footer and the template's
   "Run by form-lifecycle-check…" trailer; the run identity now lives only in `runs\<id>\posted.json`).
6. Parity findings: automated cross-UI DIFFs from the verdict, preceded by the required manual
   screenshot-comparison findings in `runs\<id>\findings.json` (an array of
   `{ area, classic, skyux, severity?, graphical? }` recorded after inspecting both screenshots).
   Mark every graphical difference `graphical: true`; it blocks readiness under the 2026-12-22 policy.
Posting: refuse only ENV_MISMATCH and when `--story` differs from `verdict.storyId`; post on EVERY run
(2026-12-08, person's instruction): comments already on the story are never read, compared against or
deleted — the job is to check and add a comment; `runs\<id>\posted.json` records the latest post only and
never gates (2026-11-16: the footer-token comment search stays removed); `--dry-run` prints the HTML and uploads nothing; attachments
are uploaded first, then the comment. Reuse the REST calls in `readiness-evidence-poster/src/post-comment.ts`
(copy the two functions; they are not exported) and `ADO_ORG`/`ADO_PROJECT` from form-lifecycle-check's ado.ts.

## Verify-Readiness.ps1 (orchestrator)

`.\Verify-Readiness.ps1 -Story <id> [-ResolveOnly] [-Post] [-DryRun] [-Headed] [-SkipAuth]`
1. Preflight: local-crm.json present; classic URL host is localhost (refuse otherwise); ng serve serving
   (sky-dev-url.ts exit 0); MCP index present; ADO_PAT set; form-lifecycle-check node_modules present.
2. `resolve.ts --story <id>` -> runs/<id>/resolve.json; exit 3 -> print the records.json instruction and stop.
3. Kind add/edit/delete: ensure a form-lifecycle-check feature config exists whose action storyId = <id>
   (grep `storyId: <id>` under form-lifecycle-check/src/config/features; if missing, run form-lifecycle-check's generator
   with the sibling story ids from resolve.json and the record from records.json, `-GenerateOnly`); then run
   `Run-FormLifecycle.ps1 -Feature <key> -Lifecycle <lifecycle key containing the story> -Ui both -OutSuffix story-<id>`
   with CRM_* env from local-crm.json and AUTH_HEADED_TIMEOUT_MS=1800000.
   Kind action/section/tab: sign in through `Run-FormLifecycle.ps1 -AuthOnly`, copy the session, then run
   `component-parity-check\Run-ComponentParity.ps1 -Story <id> -Ui both -OutSuffix story-<id> -SkipAuth` with the same env.
   With -Accept: steps 2-3 are skipped; the last verdict must be REVIEW, `accept.ts` records the confirmation
   and the SAME results are verified again.
4. `verify.ts --story <id> --results runs/<id>/results/results.json` -> verdict. A REVIEW verdict also
   writes runs\<id>\comment.html (post.ts --dry-run --force-preview, banner, nothing uploaded).
5. Print the verdict markdown. With -Post (and verdict VERIFIED): `post.ts --story <id> [--dry-run]`.
Exit code: 0 verified, 5 review needed (a person confirms with -Accept), 1 failed / not verified / posting failed,
2 environment, 3 needs input (record, config TODOs), 4 unsupported story. The lock is released and the caller's
CRM_* / AUTH_HEADED_TIMEOUT_MS / PW_CHANNEL environment restored on every exit path.

## Rules added after the first local runs (2026-10-30 evening)

- **Placement** (resolve.ts `choosePlacement`): a reused section can sit on several pages. Score per placement:
  +100 when a feature config (form-lifecycle-check `features/*.ts` or component-parity-check `sections|tabs|actions/*.ts`)
  already names the story and its `page.id` matches; +5 when the story's quoted `Visible=` equals the action's;
  +2 each for the title's "(Tab: X > Section: Y)" captions; +1 per word (>3 letters) of the parent feature's
  title found in the page name; +1 for a caption match. Ties are reported as a warning: pin the story in a config.
- **Siblings** (`subjectOf`): add / edit / delete stories pair by subject — the text after "Action - " minus
  its verb ("Add > Email address", "Edit email address", "Delete email address" → "email address").
- **Screenshots per kind**: add / edit / delete → `<storyId>-<ui>-form-open.png` (delete photographs its
  confirmation prompt); section / tab / action parity → `<storyId>-<ui>-section|tab|action.png`, written by
  component-parity-check's `saveEvidenceScreenshot`. verify.ts rule 8 and post.ts labels follow the kind.
- **Environment record** exists in both runners' results.json (`environment` block + an `Environment` INFO row per
  UI); component-parity-check's reporter writes it too.
- **One pipeline at a time**: Verify-Readiness.ps1 holds `runs/.lock` (PID) — two browser runs on the same local CRM and
  user session disturb each other (a dialog left open by one run became a failure in the other).
- **Preflight probes the local BFF** (`sky.bffUrl`, default https://localhost:5237/): the dev-mode bundle sends every
  CRM call there; a hung BFF shows as "The specified page could not be loaded." on every new-UI page.
- **Sign-in step** (form-lifecycle-check auth.setup.ts) fails with that reason when the dev-mode page does not render
  within 120 s; `AUTH_HEADED_TIMEOUT_MS` (Verify-Readiness sets 30 min) lets a person finish Blackbaud ID when needed.
- **Local feature filter**: section / tab stories whose component is not yet released render "Under construction" or
  no tab at all in the local SKY bundle unless `featureFilter.bypass` is true in
  `skyux-spa-infinity/skyuxconfig.serve.json` (then restart ng serve) or a `crmbf` user is used.

### Rules added after the evening runs (2026-10-30)

- `Verify-Readiness.ps1` releases its run lock on any terminating error (`trap`) and only removes a lock it owns; a lock whose PID is gone is replaced with a warning.
- The results file must be newer than the run start; otherwise the chain fails with exit 2 instead of verifying a previous run's results (this happened once when the sign-in step failed).
- The local BFF is probed before the run and again when the run yields nothing or exits non-zero; `Run-FormLifecycle.ps1` fails fast, without a headed sign-in window, when the dev-mode page shows "The specified page could not be loaded".
- `Elapsed :` is printed as `N min S s` (the earlier `{0:mm:ss}` format threw after the verdict and skipped the lock release and the posting step).
- component-parity-check reuses form-lifecycle-check's `.auth\state.json` (the copy path had lost its backslash).
- Known finding kept for Akshat: on page d82c4e5c the SKY UX Edit action sends the relationship id as `contextrecordid` where classic, and SKY UX's own Add, send the constituent id; the verifier blocks it under rule 6 as intended.

### Decisions applied on 2026-11-03

- Verdict policy (`verify-policy.json`): field order, required markers, control types and the set of service calls no longer block; the SET of fields still does. `allowIdKeys: ["contextrecordid"]` parks the SKY UX Edit-action context-id difference without hiding it.
- Accessibility is assessed in SKY UX only. Classic fills forms with the pointer, records one INFO row saying the A11y checks were skipped, and the verifier's keyboard rule (rule 3) applies to the new UI only.
- Rule 1 is story-specific: the one Playwright test covers add → edit → delete, so a "failed" status with this story's own outcome PASS and no FAIL rows is a sibling's failure and only warns. A cut-short run (timedOut / interrupted) still blocks.
- Model scores prerequisites on the local machine: `featureFilter.bypass: true` in `skyux-spa-infinity/skyuxconfig.serve.json` (unreleased tabs are hidden otherwise) and a text attribute category `PlannedGivingLikelihood` of record type "Model Scores and Ratings", created through `USP_DATAFORMTEMPLATE_ADD_ATTRIBUTECATEGORY`.
- The local BFF (`inf-uxbff-svc`) treats any exception on a client-abandoned request as benign (499, logged at Information). Run it without a debugger during test runs; a debugger break pauses every proxied call.

### List-builder sections (added 2026-11-03 for feature 3614717, Wealth and Ratings › Giving)

- `SectionConfig.kind` gains `'list-builder'` with `queryViewId` (network evidence: `WebShellListBuilderService?queryViewId=…`) and `captionMatch: 'prefix'` because list-builder captions carry totals and counts. The generator resolves caption expressions through the page's `.resx` (`GetResourceString("Key")`).
- Classic: the section container is matched by caption prefix, expanded when the expand button is the visible one, and row actions come from the section toolbar after the row is selected (list-builder rows have no inline expander). SKY UX: the tile is expanded through its "Expand or collapse <heading>" toggle and the region is matched by its accessible name (the heading sits outside the region); rows and the row context menu are the same as for data lists.
- The lifecycle's reload check accepts the list-builder service; `isSectionAction` accepts `getPageListBuilderSectionAction`.
- Section-level calls (list reloads, evaluate*SectionActions) are paired by query view / section id in compare.ts: a save refreshes every section of the tab and the UIs do it in a different order.
- Only record operations captioned Delete / Remove are a lifecycle "delete"; Confirm / Reject / Clear status resolve as unsupported and are never taken as the delete sibling. `Run-FormLifecycle.ps1 -Page` / `generate-config --page` pin the resolver's page when a GUID sits on several pages.
- Result on 2026-11-03: 4017487 Add and 4017488 Edit pass in both UIs (held only by the "Amount range" vs "Amount low/high range" field-label difference, decision pending), 4017489 Delete VERIFIED.

### REVIEW verdict (added 2026-11-05)

- A fourth outcome sits between VERIFIED and NOT_VERIFIED: `REVIEW` — every hard rule passed and the only differences left are ones a person must look at. Today that is one case: a "Field set" DIFF with the same number of fields on both sides (same inputs, different names, or a swapped field). Exit code 5; `post.ts` refuses it like any non-VERIFIED verdict; the dry-run preview carries a banner.
- `Verify-Readiness.ps1 -Story <id> -Accept` records the confirmation: `src/accept.ts` appends the two name lists to `verify-policy.json` → `allowFieldLabelChanges` with who / when / which story, then the story is verified again from the same results (no re-run). The acceptance is explicit, reviewable in git, and applies only to exactly those two lists.
- A dry run of `post.ts` also writes `runs/<id>/comment.html` (screenshots linked from disk) so the comment can be opened in a browser before anything is posted.

### Packaging (branch readiness-verdict-package, 2026-11-05)

- Kind `action`: every action that is not an add / edit / delete lifecycle (record operations such as Confirm / Reject / Clear status, CLR scripts, business processes, navigation, reports) resolves to `action` and runs component-parity-check's read-only action parity through the same `Verify-Readiness.ps1` (config generated by `generate-action-config.ts` — named `new-action-config.ts` until 2026-12-14 — into its git-ignored `generated\` folder). The verifier requires no ids of its own for `action` (parity's C1 / E1 checks carry them); the screenshot is `<id>-<ui>-action.png`.
- `records.json`: page entry → `type:<context record type>` default → automatic pick from the local database (constituent / individual / organization via sqlcmd), written back with a note. Other record types still exit 3.
- Skill packaging: `readiness-verdict/SKILL.md` is canonical and copied verbatim to `.claude/skills/allowlist-readiness/SKILL.md` (Claude Code); `.github/copilot-instructions.md` and `.github/prompts/verify-story.prompt.md` carry the same instructions for GitHub Copilot in VS Code (Chat agent mode) and Copilot CLI. `readiness-verdict/README.md` is the shippable listing.
- component-parity-check's sign-in honours `AUTH_HEADED_TIMEOUT_MS` like form-lifecycle-check (Verify-Readiness sets 30 min).
- Supriya's commits of 2026-10-30 / 11-04 (generated parity configs, blocked-call outcomes, allowlist capture) are merged; Verify-Readiness searches `src\config\<kind>s\generated` too.

### Shipping (2026-11-12, after the epic 4080261 proof run)

- The repository on GitHub (`Blackbaud-LakshmiSupriya/Allowlist-Readiness-Verifier`, branch `main`) is the home; versions are git tags (`v1.0.0` is the state after the twenty fixes of the proof run). `setup.ps1` step 0 prints `git describe` and, after a read-only fetch, says when `origin/main` is ahead; the pull is the person's, when no run is active.
- Tool gap vs product gap (`SKILL.md` section 7): a difference between the UIs is the product's and goes through the verdict; a run that could not read, drive or resolve what the spec and both UIs plainly show is the tool's. Tool gaps are reported as GitHub issues with the "Tool gap" template (version line, story, kind, exit code, first blocker word for word, run folder without screenshots or auth), on the person's go. A fix is an ordinary change on a branch `gap/<story>` with a pull request; results, verdicts, generated configs, `verify-policy.json`, the legacy conditions and the rules in `verify.ts` are never patched to pass a story.
- Nothing in the rules names a product: the Visible / tab / list-column / link-field logic is spec-driven; WealthPoint appears only in comments as the example that taught the rule.
- 2026-11-13: the skill is one file, `readiness-verdict/SKILL.md`. The Claude Code entry (`.claude/skills/allowlist-readiness/SKILL.md`) became a pointer like the Copilot entry (`.github/`) and `AGENTS.md`; nothing harness-specific carries rules, and the "keep the copies identical" rule is gone.

### Accessibility evidence (2026-11-17/18, feature 3618008)

- `Run-Accessibility.ps1` bridges readiness-verdict to the WCAG Accessibility Agent (bundled in
  `wcag-accessibility-agent\` since 2026-11-19, the only location): auditor
  picked from `resolve.json` kind (tab / grid / view / form), SKY dev mode turned on in the agent's
  browser (dev URL visit, then the story page pre-loaded — a cold goto is otherwise aborted by the SPA
  bootstrap), grid names matched as `"<caption> data grid"`, form open steps generated as a JSON array
  (ConvertTo-Json's single-element unwrap re-wrapped). Keyboard-only by default; `-Narrator` opts in.
- Output `runs\<id>\a11y\report-draft.md` is DRAFT evidence: it feeds one WARN checklist row and never
  changes the verdict.
- `-Post` splits the draft's findings. Findings in shared SKY UX building blocks (modal shell,
  lookup/autocomplete, grid row menu — `APP_LEVEL` patterns in `src/post.ts`) are APPLICATION-level:
  confirmed 2026-11-18 by auditing two different form specs (identical findings), they go into a
  human-friendly attachment `accessibility-findings-application-level-<id>.html` linked from the
  comment. Everything else is SPEC-level and lands word-for-word in the Accessibility checklist row.

### One output folder per run (2026-11-18)

- Both runners honour `OUT_DIR` (absolute): `results\`, `test-results\` (Playwright's working dir, wiped
  per run) and `playwright-report\` live INSIDE it. `Verify-Readiness.ps1` passes `-OutDir runs\<story>`,
  so a story's entire record — resolve, verdict, comment, posted, a11y, raw results, snips, traces,
  HTML report — is ONE folder: `readiness-verdict\runs\<story>\`. Without `OUT_DIR` the classic
  `results-<OUT_SUFFIX>` sibling folders still apply (standalone and parallel runs).
- Story-wise data only: NOTHING is stored per feature (person's decision, 2026-11-18). `Verify-Feature.ps1`
  prints its table, logs each story to `runs\<story>\run.log` and leaves no `runs\feature-<id>\` folder;
  `post-feature-status.ts` derives the feature comment live from ADO's story list plus each
  `runs\<story>\verdict.json`, hash-gated in the single `runs\feature-status-posted.json`. A feature run
  ends when its process exits (the `DONE` marker is gone).

### Posting covers every verdict (2026-11-18/19)

- The person's standing go extends to every verdict except ENV_MISMATCH: VERIFIED posts as evidence,
  FAILED / NOT_VERIFIED post with a red blockers banner (quoting the verdict word for word), REVIEW posts
  with a yellow review banner ("a person must decide", quoting each review item's aspect and detail).
  ENV_MISMATCH never posts — its results come from the wrong environment and prove nothing about the
  story. The REVIEW decision flow (test-data-forge, `-Accept`) is unchanged; the comment records state.

### Deferred tagging has a standing go (2026-12-02)

- A LEGACY-ONLY story (exit 6) is tagged `Deferred` with the standard comment without a per-story go:
  the person's standing go of 2026-12-02 covers the evidence poster's `-LegacyCheck` / `-Defer` ADO write.
  The order is fixed: the run records the result first (`resolve.json` / `manifest.legacy`), the tag and
  comment follow — never the other way round. `-Accept` and `verify-policy.json` changes remain the
  person's decisions.
- Close-out is part of the run (person's decision, 2026-12-02): a story run ends with the story's comment
  posted (`-Post`, or the defer comment + `Deferred` tag for exit 6); a feature run ends with every story's
  comment posted, every DEFERRED story tagged, and the feature status comment posted
  (`post-feature-status.ts`). No ADO write in this sequence waits for a go; only ENV_MISMATCH and
  exits 2 / 3 / 4 post nothing.

### Proactive data check — -ResolveOnly (2026-12-08)

- `Verify-Readiness.ps1 -Story <id> -ResolveOnly` stops after `src/resolve.ts`: the legacy gate (exit 6)
  and the record / component-GUID resolution run, no browser opens, and ng serve / the BFF are not probed
  (resolve.ts reads local-crm.json and records.json itself). It prints the component GUID and whether
  records.json already carries a usable `story:<id>` entry (the all-zero placeholder counts as missing).
  It cannot be combined with `-Post`, `-DryRun` or `-Accept`.
- The agent flow (SKILL.md section 2): `-ResolveOnly` -> test-data-forge existence check for the GUID
  (create when missing) -> `story:<id>` entry in records.json -> the full run. A story runs its browsers
  once instead of run -> REVIEW -> forge -> re-run; that REVIEW path stays as the fallback for data the
  pre-check cannot see (the data exists but a rule still hides the component).
- `Verify-Feature.ps1 -Feature <id> -ResolveOnly` runs the same pass per story before the full feature run.
  It logs to `runs\<story>\resolve.log` (never overwriting run.log) and its table says RESOLVED (with the
  data-check line in the Note), DEFERRED, NEEDS-INPUT, UNSUPPORTED, ENV or RESOLVE-FAILED.

### Manual screenshot review gates posting (2026-12-22)

- Every fresh run clears prior `findings.json` before the UI run. Missing or invalid manual review makes the
  verdict NOT_VERIFIED and blocks posting; inspect both screenshots, record findings (`[]` when none), run
  `src\verify.ts` again, then post the final verdict through `src\post.ts`.
- Any finding marked `graphical: true` fails readiness. Minor non-graphical findings remain informational.
  The standing go for final evidence comments is unchanged; it does not authorize posting a preliminary
  verdict or bypassing the review gate.
- `-DryRun` renders a preview; `-NoPost` skips posting; `-Post` cannot bypass missing or invalid review.
  `Verify-Feature.ps1` follows the same per-story gate. Deferred tags and the feature status comment remain
  separate close-out steps.

### The legacy gate evaluates the Visible= expression (2026-12-13)

- A legacy flag in a `Visible=` no longer defers on mere containment. The expression (the component's own
  and every ancestor's) is parsed (VB syntax: `And`/`AndAlso`, `Or`/`OrElse`, `Not`, parentheses,
  comparisons) and evaluated in the SKY UX context: each configured legacy flag has a fixed value there
  (a positive flag such as `Page.Fields!ISOLDPAGE` is false; a `Not X` flag such as
  `Not Globals.IsWebShell` fixes `X` to true) and every other term is unknown (it depends on the record).
  Only a scope whose expression can NEVER be true in SKY UX makes the story legacy-only (exit 6).
- Consequences: `Page.Fields!ISOLDPAGE Or <non-legacy condition>` is NOT deferred — the other branch can
  still show the component, so the story is verified normally (a resolve warning notes the legacy flag);
  `Page.Fields!ISOLDPAGE OR (Not Globals.IsWebshell)` IS deferred — both branches are legacy (the rule was
  decided on story 4017053). An expression the parser does not understand falls back to the containment
  rule, saying so in the reason.
- Every legacy hit carries a `reason` — why the condition fails in SKY UX — which lands in resolve.json's
  `kindReason`, in `manifest.legacy.matches`, and in the defer comment ("Why the condition fails in
  SKY UX: …"). The implementation is shared: `evaluateVisibleInSkyUx` / `legacyVisibility` in
  form-lifecycle-check's spec-index.ts, used by resolve.ts and by the evidence poster's `-LegacyCheck`
  (src/legacy-check.ts).
