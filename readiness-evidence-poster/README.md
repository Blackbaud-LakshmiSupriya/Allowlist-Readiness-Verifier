# readiness-evidence-poster

User story → verified test data → the spec opened in **both** classic webshell
and SKY UX locally → snips + navigation workflow (+ table of contents for
forms) posted as a **spec-type-formatted ADO comment** on the story.

**No local storage.** Snips and the run manifest live in
`%TEMP%\classic-skyux-allowlist\<run>` only long enough to be uploaded to ADO, then the
folder is deleted — the repo stays clean and publishable. The ADO comment is
the deliverable.

Runnable from any agent surface — VS Code Copilot, Claude Code, Claude
Desktop, or a plain terminal — because the whole flow is [SKILL.md](SKILL.md)
(the agent contract) plus [Run-EvidencePoster.ps1](Run-EvidencePoster.ps1) (the
deterministic orchestrator).

## Flow at a glance

1. **Resolve** — `.\Run-EvidencePoster.ps1 -Story <id>`: fetch the story, parse
   the spec GUID + component kind (action / form / section / tab), create the
   temp run folder + `manifest.json`. GUID → spec lookup uses **only** the
   test-data-forge skill (its GUID index; indexing is asked about only
   once, when no index exists) — no MCP server.
2. **Data** — invoke the **test-data-forge** skill with the GUID: confirms
   test data exists in the local DB (creates it when missing) and returns the
   navigation path for both UIs; the agent records them in the manifest.
3. **Capture** — `.\Run-EvidencePoster.ps1 -Capture -RunFolder <temp>`: executes
   `nav-plan.json` (written in step 2) against local classic + SKY UX via
   [src/capture.ts](src/capture.ts) (ported from the parity testing
   orchestrator) — a UI snip per side plus workflow.md. Read-only / cancel-only.
4. **Test** — `.\Run-EvidencePoster.ps1 -Test -RunFolder <temp>` (add `-Deep`
   for the form lifecycle): runs the matching form-lifecycle-check spec-type test
   in both UIs; the PASS/FAIL results go into `manifest.testResults`.
5. **Post + clean up** — `.\Run-EvidencePoster.ps1 -Post -RunFolder <temp> -PostStory <id>`:
   uploads the snips as ADO attachments, renders the report with the
   spec-type template (Part 1 checklist / summary · Part 2 snips · Part 3
   generic navigation + data setup · results · TOC for forms),
   posts it, saves the proven nav-plan to the gitignored `plans/` cache, deletes
   the temp folder.

## Comment format

Templates live in [src/templates.ts](src/templates.ts). Every evidence comment
has three parts, then the run results:

| Part | Form | Section / Tab / Action |
|---|---|---|
| 1 | Checklist table (rows supplied per form) | 2 summary lines: where it lives + what was verified |
| 2 | Classic and SKY UX snips side by side | same |
| 3 | Generic navigation workflow for both UIs (no ids / URLs); data-setup steps first when Phase 2 created data | same |
| then | Form table of contents · test results · parity findings | Test results · parity findings |

Full design: [docs/architecture.md](docs/architecture.md)

The shared `renderComment` also accepts `snipsAtEnd` as its optional fourth argument. Readiness Verdict
uses the inline **Classic vs SKY UX** section for action snips and the shared `renderSnips` helper for an
**After click** pair at the end. Without action snips, it moves component snips after the findings.
The standalone poster retains the three-part order above.

## Layout

```
readiness-evidence-poster/
  SKILL.md                 agent contract (works in VS Code / Claude Code / Desktop / CLI)
  Run-EvidencePoster.ps1   orchestrator: -Story | -Capture | -Test | -Post   (temp folder in %TEMP%, never the repo)
  config.template.json      copy to config.json: classic baseUrl/database, SKY host + envId/svcId, browser options, index location (dataForgeDir)
  docs/architecture.md     end-to-end flow + mermaid diagram
  plans/                   nav-plan cache per spec GUID — gitignored, reused on re-runs (re-verify record ids)
  src/
    resolve.ts             story → GUID + spec kind → temp run folder + manifest.json
    capture.ts             nav-plan executor: both UIs, UI snips + workflow.md (ported from the parity orchestrator)
    templates.ts           ADO comment format (Part 1 per spec type · snips · generic workflow · results)
    post-comment.ts        upload snips → post report → delete temp folder
```

## Requirements

- Node 20+, Microsoft Edge (default; `browser.channel: "chrome"` also works),
  `form-lifecycle-check/` installed alongside (its spec-type tests run in the `-Test` phase).
- `config.json` (from [config.template.json](config.template.json)) with the local
  classic URL/database and SKY host/envId/svcId; `ng serve` running in
  skyux-spa-infinity. SKY dev mode (your local bundle against your local CRM)
  is switched on automatically from `sky.localUrl` — nothing to copy from the
  ng serve output.
- An ADO PAT — Work Items: Read for resolve, Read & Write for `-Post`.
  Resolution order: `ADO_PAT` env var → env var named by `ado.patEnv` in
  config.json → `ado.pat` value in config.json (gitignored; prefer the env var).
- test-data-forge configured once (repo index + local DB confirmation) —
  the only spec-resolution dependency.
