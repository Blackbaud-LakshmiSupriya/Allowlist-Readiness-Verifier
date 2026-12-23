# Readiness Verdict (`readiness-verdict/`) — what ships, what it does, start to end

The entry point of the Allowlist Readiness Verifier. One command takes an Azure DevOps story id and answers,
with evidence, whether the converted SKY UX component behaves like the classic one on the developer's LOCAL CRM,
so the story is **ready to be allowlisted**. A fresh run does not post its preliminary verdict: both screenshots
must first be reviewed, then the final verdict is posted through the evidence pipeline. It never
allowlists anything. No step of the verdict is written by an AI: an agent (Claude Code, Copilot Chat, Copilot
CLI) or a person runs the script and relays its files.

## 1. What is in the box

| Path | Role |
|---|---|
| `readiness-verdict/Verify-Readiness.ps1` | The entry point. `-Story <id>` plus `-ResolveOnly` (the pre-run data check: legacy gate + component GUID + record, no browsers), `-DryRun` (preview only), `-NoPost` (never post during this invocation), `-Accept`, `-Post` (cannot bypass screenshot review), `-Headed`, `-SkipAuth`. |
| `readiness-verdict/setup.ps1` | New-machine bootstrap: checks every prerequisite, applies the safe fixes, prints the exact command for anything left. `-Check` reports only. |
| `readiness-verdict/Verify-Feature.ps1` | Every testing story of a feature (or epic), one after another, through `Verify-Readiness.ps1`; prints the table — every artefact stays story-wise under `runs\<story>\`. Stories are listed from ADO by `src/feature-stories.ts`. Fresh runs wait for manual screenshot review before final comments are posted; `-NoPost` also renders previews. `-ResolveOnly` runs the same pass as a pre-run check (legacy gate + data check per story, no browsers, logs to `runs\<story>\resolve.log`). |
| `readiness-verdict/SKILL.md` | The `allowlist-readiness` skill: how an agent drives the scripts and what each exit code means. The one skill file for every harness; `.github/` (Copilot), `.claude/skills/` (Claude Code) and `AGENTS.md` only point at it. |
| `.github/copilot-instructions.md`, `.github/prompts/allowlist-readiness.prompt.md` | The same instructions for GitHub Copilot in VS Code (Chat agent mode, the side panel) and Copilot CLI. |
| `readiness-verdict/src/resolve.ts` | Story → ids. Reads the story from ADO, finds its component GUID in Gopi's Infinity MCP index, decides the kind, picks the page, tab, section, form / record operation, the sibling add / edit / delete stories, the test record and both URLs. Writes `runs\<id>\resolve.json`. |
| `readiness-verdict/src/verify.ts` | Results → verdict. Applies the fixed rules (below) and `verify-policy.json`. Writes `runs\<id>\verdict.json` (its `markdown` field is the human verdict). |
| `readiness-verdict/src/accept.ts` | Records a person's confirmation of a REVIEW verdict in `verify-policy.json` (who, when, which story). |
| `readiness-verdict/src/post.ts` | Verdict → ADO comment. Builds the evidence-comment manifest from `results.json` + `resolve.json` and renders it with the ONE shared template (`readiness-evidence-poster/src/templates.ts`: summary, snips, how to get there, test results, parity findings). Uploads the component screenshots and any action-offer snips recorded by this run, adding a new comment without deleting earlier comments. `-DryRun` writes `runs\<id>\comment.html` instead. |
| `readiness-verdict/src/mcp-index.ts`, `ado.ts` | Read-only access to the MCP's SQLite index and to ADO (one place knows each REST shape). |
| `readiness-verdict/verify-policy.json` | The team's decisions on which cross-UI differences block. Versioned. |
| `readiness-verdict/local-crm.json`, `records.json` | Per-machine, git-ignored: the local URLs, and the test record per page. Templates ship next to them. |
| `readiness-verdict/CONTRACT.md` | The build contract and every rule added since, with dates. |
| `form-lifecycle-check/` | The add → edit → delete lifecycle engine (Akshat). Drives both UIs, records network, console, fields, payloads, screenshots. |
| `component-parity-check/` | Read-only parity for sections, tabs and every other action (Lakshmi Supriya). Writes are blocked at the network layer. |
| `readiness-evidence-poster/` | Builds the SKY UX dev-mode URL; its own allowlisting flow is separate. |

Evidence comments put the action snips under **Classic vs SKY UX**, after the summary. Navigation, test
results and one parity-findings table follow; the open-form / outcome snips are at the end under
**After click**. Without recorded action snips, the component snips remain at the end. Graphical blockers
detailed in the findings table are not repeated or counted in the verdict banner; other blockers remain
quoted in full.

When test-data-forge confirms that a required local record is missing and cannot safely create it, record
the check in `runs\<id>\data-blocked.json` as described in `SKILL.md`. Then
`tsx src\post.ts --story <id> --data-blocked` posts a separate **not tested** status explaining the
blocker. Use `--dry-run` to preview. This is not a verdict, and reviewed screenshot evidence is still
required for ordinary readiness comments.

## 2. Setup on a new machine

Prerequisites outside this repo: a local classic CRM site in IIS with its database, the SKY UX host SPA
(`skyux-spa-infinity`) with `ng serve`, and the local BFF `inf-uxbff-svc`. Then:

```powershell
git clone https://github.com/Blackbaud-LakshmiSupriya/Allowlist-Readiness-Verifier.git; cd Allowlist-Readiness-Verifier\readiness-verdict
.\setup.ps1            # applies the safe fixes, prints a ✗ with the exact command for anything it cannot do
.\setup.ps1 -Check     # until it says "Ready"
```

Steps it checks: the version and whether `origin/main` is ahead (step 0; the pull is yours, when no run is active) ·
Node 24 via nvm · `npm ci` in form-lifecycle-check and component-parity-check · Google Chrome (Chromium is
never downloaded) · the MCP's better-sqlite3 loads and its `crm-config.db` index exists (the first index build is
the slow part, 30–60 min) · `ADO_PAT` set and accepted · `local-crm.json` valid and the three local services
answering · `records.json` usable · `featureFilter.bypass` on in the SPA's `skyuxconfig.serve.json` · all sources
present. On a ready machine the check takes 5 seconds; a new person with the local stack is running stories in
about an hour.

Two things the setup cannot do for you: run the BFF without a debugger attached (a debugger break pauses every
proxied call), and the first Blackbaud ID sign-in, which opens one browser window and is then reused.

## 3. What happens on `Verify-Readiness.ps1 -Story <id>`

1. **Preflight** — classic URL is localhost, ng serve and the BFF answer, the MCP index and `ADO_PAT` exist, Node is
   24, no other run holds `runs\.lock`.
2. **Resolve** — the story's component GUID is looked up in the MCP index. The kind decides the route:

   | Kind | Route |
   |---|---|
   | add / edit / delete action | form-lifecycle-check lifecycle on a `CHKTEST` marker row; the story's own step is judged |
   | any other action (Confirm, Reject, Clear status, CLR, business process, navigation …) | component-parity-check action parity, read-only |
   | section / tab | component-parity-check section / tab parity, read-only |

   The page's test record comes from `records.json`, else the `type:<record type>` default, else it is picked from the
   local database (constituents) and written back with a note. A missing config is generated from the spec; generated
   values with TODOs stop the run (exit 3) for a person to review before anything is written.
3. **Sign in once** — saved cookies are injected; an expired session opens one window.
4. **Run both UIs** — classic first, then SKY UX in dev mode against the same local database. For a form story that
   is: page loads, section expands, baseline row count, open form, network ids, field inventory, screenshot, empty
   save refused, invalid save refused, cancel and reopen, fill and save (keyboard-only in SKY UX, pointer in classic),
   save call and per-field payloads, list refresh, row appears, then the edit and delete of the same row, integrity
   back to baseline, no new console errors.
5. **Compare** — field set, order, required markers, control types, validation, service calls and their ids, the
   open-form response, the save request and response, per-field payloads; MATCH / DIFF / INFO per aspect.
6. **Verdict** — rules 1–9: PASS outcomes and no FAIL rows for this story; the story's ids observed in both UIs and
   equal to the spec; keyboard-only save real in SKY UX; no vacuous PASS; every DIFF blocks unless the policy allows
   it; local host and dev mode; both screenshots present; manual screenshot review recorded. Any graphical
   difference blocks readiness, while minor non-graphical differences remain informational. A field set with
   the same count but different names is parked as REVIEW rather than failed.
7. **Post** — after manual screenshot review, whatever the final verdict (`-DryRun` previews, `-NoPost` skips,
   ENV_MISMATCH never posts): one comment with the scenario table per UI, the two form
   screenshots, the service-call table with matching ids, and a footer token that prevents a second post.

Exit codes: 0 VERIFIED · 5 REVIEW · 1 FAILED / NOT_VERIFIED · 2 environment · 3 needs input · 4 unsupported ·
6 LEGACY-ONLY (deferred: the component, or a tab / section above it, is visible only on the old page or outside
the webshell, per the evidence poster's legacy conditions).

## 4. Decisions baked into `verify-policy.json`

Do not block: field order, required markers, control types (SKY date pickers are text boxes), the set and
repetition of service calls, where and how validation runs. Do block: a different set of fields, different
payloads, different ids other than the parked `contextrecordid`. Accepted relabellings are listed with who accepted
them and when; `-Accept` adds to that list.

Every verdict also requires a manual review of the current classic and SKY UX screenshots. Record visual
observations in `runs\<id>\findings.json`; any graphical difference, including cosmetic ones, blocks readiness.
Minor non-graphical differences remain informational.

## 5. Measured on the local CRM (email runs 2026-10-30 and 11-02, the others 2026-11-03)

| Story set | Chain per story | Lifecycle classic | Lifecycle SKY UX |
|---|---|---|---|
| Email add / edit / delete | 3–5 min | 38–71 s | 73–151 s |
| Model scores add / edit / delete | 2.5–5 min | 37–62 s | 66–83 s |
| Philanthropic gifts (list builder) add / edit / delete | 3–4 min | 57–59 s | 125–145 s |

All nine verdicts on disk are VERIFIED after re-verifying their results under the current policy on 2026-11-05;
none has been posted (`runs\<id>\posted.json` does not exist for any of them).

## 6. Known limits

- Local CRM only; UAT is refused on purpose.
- Automatic record picking knows constituents, individuals and organizations; other context record types ask.
- Page-level actions (outside a tab section) and functional-area tasks are not resolved.
- The `contextrecordid` the SKY UX Edit action sends on the Constituent Spouse Update page differs from classic;
  parked in the policy, not accepted — raise it with the page owner.
- The BFF fix for client-cancelled requests lives in `inf-uxbff-svc` on this machine and is not merged upstream.
