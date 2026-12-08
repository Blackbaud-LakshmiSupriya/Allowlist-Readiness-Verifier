# readiness-evidence-poster — architecture

User story in → spec-type-formatted ADO evidence comment out, with the data
guaranteed to exist and the component snipped in **both** UIs. **Nothing is
stored locally** — all intermediates live in `%TEMP%\classic-skyux-allowlist\<run>` and
are deleted once the comment is posted, so the repo is always publishable.

## End-to-end flow

```mermaid
flowchart TD
    subgraph Surfaces["Any agent surface"]
        A1[VS Code Copilot]
        A2[Claude Code]
        A3[Claude Desktop]
        A4[Plain CLI]
    end

    A1 & A2 & A3 & A4 -->|reads SKILL.md| S[readiness-evidence-poster SKILL]

    S -->|Phase 1| R["Run-EvidencePoster.ps1 -Story <id>
    story → spec GUID + kind (action/form/section/tab)
    GUID → spec via test-data-forge index
    create %TEMP%\classic-skyux-allowlist\<run>\manifest.json"]

    R -->|Phase 2| F["test-data-forge skill
    data exists? → use it
    missing? → create (local, transactional, audited)
    returns record id + nav paths (classic & SKY UX)
    agent records them + template extras in manifest"]

    F -->|Phase 3| C["Run-EvidencePoster.ps1 -Capture
    src/capture.ts executes nav-plan.json (no LLM)
    classic webshell → navigate → classic-ui.png
    SKY UX (ng serve + local-DB picker) → sky-ui.png
    read-only / cancel-only"]

    C -->|Phase 4| T["Run-EvidencePoster.ps1 -Test
    route to the spec-type checklist in form-lifecycle-check:
    tab.spec.ts / section.spec.ts / action.spec.ts /
    form-lifecycle.spec.ts (-Deep)
    run in BOTH UIs → PASS/FAIL into manifest.testResults"]

    T -->|Phase 5| P["Run-EvidencePoster.ps1 -Post
    upload snips as ADO attachments
    render per-spec-type template (src/templates.ts)
    snips · nav · methodology · TEST RESULTS · TOC (forms)
    post report comment on the story
    DELETE the temp folder"]
```

## Spec-type routing → comment format

The component kind parsed from the story title / spec XML picks the comment
template in `src/templates.ts`:

| Spec type | Comment layout |
|---|---|
| **Form** | header · snips side by side · nav steps (both UIs) · **table of contents** (tab → section → field → field id) · testing methodology |
| **Action** | header · snips · nav steps · **behaviour on invoke** · testing methodology |
| **Section** | header · **parent page/tab** · snips · nav steps · testing methodology |
| **Tab** | header · **owning page** · snips · nav steps · testing methodology |

Posting refuses to run when a snip is missing, when a form manifest has no
`toc`, or when `testResults` is absent.

## Testing methodology per spec type

The methodology block appended to each comment mirrors the matching
form-lifecycle-check test, so the evidence and the automated verification always
describe the same checks:

| Spec type | Source test | What it verifies |
|---|---|---|
| Tab | `form-lifecycle-check/tests/tab.spec.ts` | visible → activates → URL has tab id → hosts section; negative record proves `Visible=`; console clean |
| Section | `form-lifecycle-check/tests/section.spec.ts` | caption + expected fields/columns render; new UI backing request issued; console clean |
| Action | `form-lifecycle-check/tests/action.spec.ts` | condition-aware visibility; invoke opens form/confirmation; cancel-only; asserts NO save / record-operation-perform call |
| Form | `form-lifecycle-check/tests/form-lifecycle.spec.ts` | DEEP Add→Edit→Delete lifecycle: field inventory + a11y, empty/invalid saves rejected, keyboard-only fill, delete confirmed, baseline guard, cross-UI comparison |

## Components

| Piece | Role | Reuses |
|---|---|---|
| `SKILL.md` | Agent-facing contract — makes the flow runnable from any surface | — |
| `Run-EvidencePoster.ps1` | Deterministic orchestrator: Resolve / Capture / Test / Post parameter sets | form-lifecycle-check `node_modules` |
| `src/resolve.ts` | ADO story fetch + spec-kind/GUID parse + temp folder + `manifest.json` | form-lifecycle-check `src/tools/ado.ts` |
| test-data-forge index | GUID → spec XML resolution (Phase 1) — the only resolver; no MCP server | `guid-index.tsv` (location from `config.json` → `index.dataForgeDir`) |
| test-data-forge | Data existence check / creation / nav-path answer (Phase 2) | its own index + local-DB gates |
| `src/capture.ts` | Executes `nav-plan.json` in both UIs: UI snips + workflow.md (`calls.json` kept for debugging) | ported from the parity testing orchestrator; Playwright from form-lifecycle-check `node_modules` |
| form-lifecycle-check tests | Spec-type checklist run in both UIs (Phase 4) | `tests/{tab,section,action,form-lifecycle}.spec.ts` |
| `src/templates.ts` | One ADO report format per spec type (incl. methodology + results) | — |
| `src/post-comment.ts` | Uploads snips, posts the rendered report, deletes the temp folder | form-lifecycle-check `src/tools/ado.ts` |

## manifest.json (the hand-off between phases, lives only in %TEMP%)

```json
{
  "story": 4042041,
  "specType": "form",
  "name": "Contact Information",
  "guid": "970a952b-5838-46ca-a3a6-2385459947df",
  "record": { "id": "<record-guid>", "label": "Eric Adamson" },
  "navClassic": ["Constituents", "Constituent search", "…", "Edit contact information"],
  "navSkyux": ["Constituents", "…", "Contact information tile", "Edit"],
  "toc": [{ "tab": "Phones", "section": "Phone numbers", "fields": [{ "caption": "Number", "fieldId": "PHONENUMBER" }] }],
  "testResults": {
    "mode": "safe",
    "checks": [{ "name": "Tab is visible in the tab strip", "status": "PASS", "ui": "classic", "detail": "tabs: …" }]
  }
}
```

Phase 1 writes `story…guid` (spec resolved via test-data-forge);
Phase 2 (agent, from data-forge output) fills `record`, the nav arrays, and the
template extras (`toc` / `actionBehaviour` / `parentContext`); Phase 3 adds the
snips next to it; Phase 4 fills `testResults`; Phase 5 consumes everything and
deletes the folder.

## Safety

- **No evidence in the repo** — temp folder only, removed after posting
  (`--keep` exists solely for debugging). The only repo-local persistence is the
  **gitignored** `plans/` nav-plan cache (navigation steps per spec GUID —
  seeded into each run, saved back after a successful post, never committed).
- All data writes are delegated to test-data-forge — its local-only,
  transactional, fully disclosed gates are the only creation path.
- UI capture is cancel-only; no save/delete clicks, ever.
- `-Post` refuses to run until the pack is complete (both snips + TOC for forms + test results).
