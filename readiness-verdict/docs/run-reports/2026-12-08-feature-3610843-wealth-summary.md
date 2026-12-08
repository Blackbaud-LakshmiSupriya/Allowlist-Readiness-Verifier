# Feature 3610843 — Wealth and Ratings page, Wealth Summary tab (run of 2026-12-08)

Version: v1.0.1-15-ge4204fb on main · 25 testing stories · resolve-only pre-pass (new, 292 s) → forge → full run (~58 min) → re-runs.

## Outcome

| Verdict | Stories |
|---|---|
| VERIFIED (first pass) | 4017392, 4017393, 4017398, 4017400, 4017405, 4017410, 4017414, 4017401, 4017402, 4017406, 4017408, 4017411, 4017412, 4017413, 4017415, 4017416, 4017417 (17) |
| VERIFIED after test-data-forge + re-run | 4017403 (8 likelihood scores on a fresh M&P row), 4017407 (FLAGGEDPROSPECT row — FLAGGED is per app user) |
| VERIFIED after -Accept (person, 2026-12-08) | 4017394, 4017395, 4017396, 4017397 (Visible= needs WEALTHPOINTREGISTERED), 4017404 (needs a Household Mosaic rating from WealthPoint screening) |
| REVIEW (open) | 4017409 — "View prospect manager record" is a LinkFieldID=PROSPECTMANAGER action, but the current Research Details view form (SP + HTML) renders no such field in either UI; unreachable for any record. -Accept or a product question for the developer. |

Forged through test-data-forge (local, transactional, audited): MODELINGANDPROPENSITY rows for Dustin Walker (2 scores) and Benjamin Aertker (8 scores), one PROSPECTMANAGERHISTORY stint, Benjamin's PROSPECT row (PM + LASTRESEARCHEDBYID), one FLAGGEDPROSPECT row. 4 existence checks saved to the checks library.

## Tool gaps

| Story / where | What | Status |
|---|---|---|
| 4017398 (all sections) · component-parity-check tests/section-parity.spec.ts:182 | SKY section snip photographs the ARIA region, which keeps the heading OUTSIDE → no caption in the snip; cookie banner bleeds in | Issue #3 · fixed on gap/4017398: screenshot the enclosing sky-tile / app-page-section host; dismissConsentOverlay() |
| 4017401, 4017402, 4017411 (all actions) · tests/action-parity.spec.ts #captureEvidenceShot | Non-form outcomes got a full-page shot at outcome time: action nowhere in view, pages mid-load (4017411 classic snip is blank) | Issue #3 · fixed on gap/4017398: offer-time shot with the control hovered/focused and outlined; prompts / forms overwrite it with the open box |
| 4017409 (reported with the above) | Action under test never highlighted in the snip | Issue #3 (comment) · covered by the outline above |

Evidence refresh pending (person's pick): 4017398, 4017401, 4017402 (+4017411 reported later) after this fix merges — delete each story's ADO comment + runs\<id>\posted.json, re-run, repost.
