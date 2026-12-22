# Story 4017050 - loaded navigation-target evidence

Setup step 0 before this fix:

> ✓ Version          a4f6f18 on main · nothing newer on origin/main

## Tool gap

The Classic navigation-target screenshot showed the loading overlay rather than the destination.
Both automated navigation checks had passed. This was an evidence-capture problem, not evidence that
the product's navigation failed. The feature batch was paused without posting its preliminary verdict.

The drivers returned after their loading deadline even when still busy. Classic also considered only
the first matching loading label, which could be a hidden copy left by another page. The capture caller
suppressed waiting and screenshot errors.

## Fix

- Both drivers require loading indicators to stay clear for 500 ms, within a 45-second total budget.
- Classic filters hidden loading labels before choosing a match. The final quiet interval is rechecked.
- SKY UX retains its network-idle probe; only its expected timeout falls back to the required indicator check.
- Target capture is a checklist check. A wait, screenshot or file-save failure is recorded explicitly;
  an unfinished target is not saved as successful navigation evidence.
- Action-offer and after-click comment ordering is unchanged.

## Validation

- Before the fix, four new regression cases failed: persistent Classic and SKY UX masks,
  a mask appearing during Classic's final paint interval, and a hidden Classic loading-label twin.
- After the fix, all **12** focused tests passed:
  `node --import tsx --test tests\summary-action.unit.ts tests\action-comment.unit.ts`.
- `npx tsc --noEmit` passed in `component-parity-check`.
- A fresh read-only local run passed in both UIs: **2 passed**, no failed checks.
- Both newly captured navigation targets were manually inspected and show the loaded destination,
  not the loading overlay. All six action-offer, action and target screenshots were reviewed.
- The readiness verdict is separate from the capture fix: four observed graphical differences were
  recorded through the permitted findings file, without changing policy or generated results.
  Final readiness is **FAILED** under the existing visual policy; the reviewed evidence comment
  was posted through the pipeline. Earlier comments were not edited or deleted.

## Reproduction and publication

Open an existing local Wealth and Ratings profile with a spouse relationship, follow its spouse link,
and compare the loaded target evidence in both UIs. No database rows were created or changed.

The owner explicitly approved publishing the generic fix and regression tests in a pull request
to the public repository, then resuming the feature. CRM screenshots, record data, authentication files
and machine-local configuration remain local and untracked.
