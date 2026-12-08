# Allowlist Readiness Verifier — instructions for GitHub Copilot (VS Code Copilot Chat agent mode and Copilot CLI)

This repository decides whether a Blackbaud CRM story (a tab, section or action converted to SKY UX) is
**ready to be allowlisted**: the component is run in the classic webshell and in SKY UX on the developer's
LOCAL CRM and the evidence is judged by fixed rules. It never allowlists anything; allowlisting is the
Infinity change plus pull request. The whole verification is a shell command; your job is to run it, read
the files it writes, relay what they say, and ask the person for the decisions the script asks for. Do not
reason about CRM behaviour yourself and never type ids, captions, URLs, SQL or results into ADO, configs or chat.

## Verify an Azure DevOps story or feature

Follow `readiness-verdict/SKILL.md` exactly (the `/allowlist-readiness` prompt in `.github/prompts/` is the short form). From the repository root:

```powershell
cd readiness-verdict
.\setup.ps1                                   # first time on a machine: prerequisites, safe fixes, the fix command under each ✗
.\Verify-Readiness.ps1 -Story <id> -DryRun    # one story: resolve → run both UIs on the local CRM → verify → runs\<id>\comment.html
.\Verify-Feature.ps1 -Feature <id>            # every testing story of a feature → table printed; then post each story's comment, tag DEFERRED stories, post the feature status comment (standing gos — no asking)
.\Verify-Readiness.ps1 -Story <id> -Accept    # only after the person confirmed a REVIEW verdict
.\Verify-Readiness.ps1 -Story <id> -Post      # on VERIFIED: post right away — no per-story go needed (standing instruction 2026-11-17)
```

Exit codes: 0 VERIFIED (ready to be allowlisted) · 5 REVIEW (a person decides: same fields with other names →
`-Accept` on their yes; hidden in both UIs for the record → run the `test-data-forge` skill for the component
GUID, point the story at the record with a `story:<id>` entry in `records.json`, re-run) · 1 FAILED /
NOT_VERIFIED (quote the blockers from the verdict (`runs\<id>\verdict.json`, `markdown` field)) · 2 environment (relay the message) · 3 needs
input (a record or a config TODO — ask) · 4 unsupported kind (relay `kindReason` from `runs\<id>\resolve.json`) ·
6 LEGACY-ONLY / deferred (the component is visible only on the old page or outside the webshell — report it as
"deferred" with the condition from `resolve.json`; then tag it through the evidence poster's `-LegacyCheck` /
`-Defer` right away — standing go 2026-12-02, no per-story go needed).

Read and quote, never rewrite: `runs\<id>\verdict.json` (its `markdown` field is the human verdict), `runs\<id>\resolve.json`, `runs\<id>\comment.html`.

## When the tool is wrong, not the product

A blocker that names a difference between the UIs is a product gap: it goes to the developer through the verdict.
A run that could not read, drive or resolve what the spec and both UIs plainly show (exit 4 for a visible
component, a "(unlabelled)" field, a wrong cell, a generated config with the wrong placement) is a tool gap:
never patch results or configs to get through; say so in one line; on the person's go file a GitHub issue on this
repository with the "Tool gap" template (quote the `Version` line of `setup.ps1` step 0, the story, exit code and
first blocker word for word). A fix is welcome on a branch `gap/<story id>` with a pull request to `main`; never
leave it only in a local clone. `setup.ps1` step 0 says when `origin/main` is ahead: `git pull` when no run is
active. Details: `readiness-verdict/SKILL.md` section 7.

## Boundaries

- `readiness-verdict/` (the entry point), `form-lifecycle-check/` (add / edit / delete lifecycle),
  `component-parity-check/` (sections, tabs, other actions, read-only), `readiness-evidence-poster/` (the comment
  template and its own capture flow) and `test-data-forge/` (local test data) are separate tools with separate
  owners; work inside the one the task names.
- Keep every `.ps1` UTF-8 with BOM (Windows PowerShell 5.1 mis-parses them otherwise).
- Never commit `.auth/`, `node_modules/`, `results-*`, `runs/`, `local-crm.json` or `records.json`.
- Accepting a REVIEW and changing `readiness-verdict/verify-policy.json` are the person's decisions, not yours. Posting a VERIFIED story's evidence comment has the person's standing go (2026-11-17) — post without asking; tagging a LEGACY-ONLY story `Deferred` with the standard comment also has their standing go (2026-12-02), always after the run recorded the result; other ADO writes (`-Accept`) still need their go.
- Test data is created only through `test-data-forge/SKILL.md`, never with ad-hoc SQL.
