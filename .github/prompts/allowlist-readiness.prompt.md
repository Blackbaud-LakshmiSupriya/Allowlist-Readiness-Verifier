---
mode: agent
description: Decide whether an Azure DevOps story (or a whole feature) is ready to be allowlisted for SKY UX, by running it in both UIs on the local CRM with the Allowlist Readiness Verifier, then relay the verdict. Never allowlists anything.
---

Check the allowlist readiness of Azure DevOps story ${input:storyId:ADO story id (or a feature id with "feature:" in front)} with this repository's Readiness Verdict scripts.

Follow `readiness-verdict/SKILL.md` exactly; the scripts do the work, you relay their output. In short, in a terminal from the repository root:

1. `cd readiness-verdict` then `.\setup.ps1 -Check`. If it exits non-zero, show the ✗ lines with their "→" fix commands, run the safe fixes (`.\setup.ps1`), and stop on anything it cannot fix.
2. One story: `.\Verify-Readiness.ps1 -Story <id> -DryRun`, in the foreground, after one line saying it takes about 3 minutes. A feature: start `.\Verify-Feature.ps1 -Feature <id>` in its own visible PowerShell window (`$p = Start-Process powershell -ArgumentList '-ExecutionPolicy','Bypass','-File','.\Verify-Feature.ps1','-Feature','<id>' -PassThru`), tell the person the story count, the time and where to watch, poll `runs\<story>\verdict.json` (one appears per finished story) and report each story as it lands; the run is over when the process exits. Then finish the feature's ADO writes without asking: post each settled story's comment (`-Post`), tag each DEFERRED story (evidence poster `-LegacyCheck` / `-Defer`), and post the feature status comment (`npx tsx src\post-feature-status.ts -- --feature <id>`) — all covered by standing gos (2026-11-17/18/19, 2026-12-02).
3. Read the verdict (`runs\<id>\verdict.json`, `markdown` field) and report it word for word.
   - Exit 0 (VERIFIED): say "ready to be allowlisted", give the path of `runs\<id>\comment.html`, and post right away with `.\Verify-Readiness.ps1 -Story <id> -Post` (standing go 2026-11-17).
   - Exit 5 (REVIEW): post the comment with `-Post` (standing go 2026-11-19: it carries a review banner), then show the "Review needed" lines. Same fields with different names → ask the person, `-Accept` only on a clear yes. Hidden in both UIs for the test record → run the `test-data-forge` skill for the component GUID in `runs\<id>\resolve.json`, add a `story:<id>` entry to `records.json` for the record it created, re-run; if the rule needs a product the local CRM does not have, say so and offer `-Accept`.
   - Exit 1: say the story is not ready, list the blockers, and post the evidence with `-Post` (standing go 2026-11-18: FAILED posts with a blockers banner). Do not retry blindly.
   - Exit 6 (LEGACY-ONLY): report the story as "deferred" with the condition from `runs\<id>\resolve.json`; nothing to verify in SKY UX. Then tag it `Deferred` with the standard comment right away through the evidence poster (`Run-EvidencePoster.ps1 -LegacyCheck` then `-Defer`, standing go 2026-12-02).
   - Exit 2, 3 or 4: stop and relay the script's message; ask for what it asks for. If the tool could not read or resolve something the spec and both UIs plainly show, say it is a tool gap and offer to file it (SKILL.md section 7); never patch results or configs.

Never type ids, captions, URLs, SQL or results yourself, never edit the files under `runs\` or `results-*`, never create data outside test-data-forge. Post a VERIFIED or FAILED story's comment right away (standing go 2026-11-17/18) and tag a LEGACY-ONLY story `Deferred` right away (standing go 2026-12-02); every other ADO write still needs the person's go. Say "ready to be allowlisted", never "allowlisted".
