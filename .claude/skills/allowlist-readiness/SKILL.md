---
name: allowlist-readiness
description: Decide whether an Azure DevOps story (a tab, section or action converted to SKY UX) is READY TO BE ALLOWLISTED, by running it in both the classic webshell and SKY UX on the developer's LOCAL CRM and judging the evidence with fixed rules. Takes a story id or a whole feature / epic id; sets itself up on a new machine; creates missing local test data through test-data-forge; renders the evidence comment and posts it only on an explicit go. It does NOT allowlist anything (that is the Infinity change + pull request).
---

This folder is only how Claude Code finds the skill. The skill itself is one file for every harness:

**Read `readiness-verdict/SKILL.md` in full and follow it.** It holds the setup, the commands, the exit codes, the
rules and what to do when the tool, not the product, is wrong.

Other harnesses reach the same file their own way: GitHub Copilot in VS Code and Copilot CLI through
`.github/copilot-instructions.md` and the `/allowlist-readiness` prompt in `.github/prompts/`; any agent that reads
`AGENTS.md` through the root of the repository. Nothing here is Claude-specific beyond this pointer.
