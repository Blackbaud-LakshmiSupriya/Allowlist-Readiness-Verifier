# Evidence — every form-lifecycle-check run, Sep 7 → Oct 30 2026

Each folder holds the run's `summary.md` (checklist tables + cross-UI comparison), `results.json`
(machine-readable, with the structured data the comparison uses), `ado/<story>.html` (paste-ready
ADO comments) and, where it was small enough, the Playwright HTML report (`playwright-report.html`,
attachments embedded). Traces/screenshots were left on disk (`test-results-*`, up to 100+ MB).

| Folder | Mode | Stories | Outcome | Notes |
|---|---|---|---|---|
| `2026-09-07-safe-contact-information-and-lockbox` | safe | 13 | ✅ ×13 | first full safe run of the new framework (27 tests incl. both UIs) |
| `2026-09-07-lifecycle-contact-information-first-deep-run` | deep | 9 | ✅ ×8 ❌ ×1 | email/phone PASS, address FAIL = product findings (saves with no street; classic saves invalid End date) — 113 KB summary |
| `2026-09-17-safe-regression-3-features-46-of-46` | safe | 23 | ✅ ×23 | contact-information + spouse (generated) + lockbox, 5.0 min |
| `2026-09-20-sp44-manual-mcp-regression-not-framework` | manual | 4 TCs | 4 PASS | SP44 test plan 4085112 / suite 4085721 run by hand with Playwright MCP — kept for completeness; screenshots not copied |
| `2026-10-27-safe-4017421-model-scores-add-first-field-test` | safe | 1 | ✅ | the field test that found 8 framework issues (see `../run-reports/`) |
| `2026-10-27-safe-verify-direct-powershell-run` | safe | 1 | ✅ | proof the script runs from a plain PS 5.1 prompt |
| `2026-10-28-lifecycle-email-both-uis` | lifecycle | 3 | ✅ ×3 | first run after the lifecycle-only rework (`be6c38f`); 24 match / 18 differ |
| `2026-10-28-lifecycle-email-classic-only` | lifecycle | 3 | ✅ ×3 | polish validation, 0 warnings |
| `2026-10-28-lifecycle-email-both-uis-with-timing` | lifecycle | 3 | ✅ ×3 | first run with per-phase timing: classic 62.3 s vs new UI 115.2 s |
| `2026-10-30-lifecycle-model-scores-first-attempt-classic-failed` | lifecycle | 3 | ⚠️ partial | new UI PASS; classic FAIL (`settle()` had no grace window → typed Value lost to the Category re-render) |
| `2026-10-30-lifecycle-model-scores-classic-after-settle-fix` | lifecycle | 3 | ✅ ×3 | classic PASS by keyboard; 3 a11y WARNs |
| `2026-10-30-lifecycle-model-scores-raw-powershell-headless` | lifecycle | 3 | ✅ ×3 | run by Akshat's request in a plain Windows PowerShell window, 4:06 end to end |
| `2026-10-30-lifecycle-model-scores-headed-final` | lifecycle | 3 | ✅ ×3 | headed (visible Chrome) + `-Open`; classic 79.6 s, new UI 93.2 s |

Folder names deliberately do **not** start with `results-` — that pattern is git-ignored in `form-lifecycle-check/.gitignore`.
