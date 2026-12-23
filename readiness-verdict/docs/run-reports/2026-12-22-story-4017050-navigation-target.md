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

## Follow-up: widget loading and declared redirects

The resumed feature exposed two additional verifier gaps. Small Classic widgets can display a progress
bar without a Loading label, preceded by a transparent blocking overlay. Also, a target page can
explicitly declare a webshell PageRedirect; both UIs may finish on that declared page and nested tab.

- Classic now waits for the widget's loading mask and blocking overlay as well as the existing masks.
- Navigation finishes before reading the destination or recording its invocation calls.
- A different destination is accepted only when the catalog declares it, the route tab matches and
  that destination tab is visibly selected. Unknown visibility and ID-mapped redirects fail explicitly.
- Classic can verify an already-selected nested tab without activating a different tab.
- Both the component report and the canonical lifecycle comparator used by readiness pair navigation
  requests by page/tab. The source and redirect requests are not incorrectly compared to the first
  request in the other UI. Real page, tab and record-context differences remain failures.

The owner approved extending this pull request and resuming the feature; no policy was changed.
Four widget-loading regressions and the redirect-request pairing regression failed before their fixes.
Afterward, **23 focused tests passed**, including both report comparators, and `npx tsc --noEmit` passed
in both touched runner packages. The focused command is:

```powershell
node --import tsx --test tests\summary-action.unit.ts tests\navigation.unit.ts tests\action-comment.unit.ts
```

A fresh read-only run for story 4017091 passed both UI tests with no failed checks. All five unique fresh
screenshots were inspected: the offered action is identified and both destination screenshots show
the loaded Revenue Summary tab, without loading masks or widget progress bars. Manual graphical
findings remain separate from this tool fix and are recorded through the supported findings file.

## Follow-up: action scope and nested tab identity

- Classic page actions now reuse the declared explorer-group scope used for the alongside-action list.
  Prefix matching cannot select a global navigation link or another group's action. A missing group
  does not fall back globally; functional-area tasks retain their existing lookup.
- SKY UX verifies exactly one selected matching tab, ignoring a same-caption expanded group.
- A catalog redirect can route to its sole default child. Only unconditional visibility or an identical
  simple page-field condition inherited from the parent proves that path. The exact routed child still
  has to be selected; an ancestor is not accepted instead of an unrendered leaf.
- The owner chose to leave the remaining record-dependent default and unproved hidden-child cases
  tool-blocked, without changing policy or treating them as product failures.

The action-scope, same-caption and default-child regressions reproduce the prior failures. All **27**
focused tests and the component runner's `npx tsc --noEmit` passed.

Fresh read-only retries for 4017076, 4017084, 4017092 and 4017096 passed both UI tests
(eight passing UI tests in total). The Volunteer action is offered in the declared View as group,
Communications verifies the selected nested leaf despite its same-caption parent, and Corporate Info
accepts only the catalog-proven canonical child route with that routed tab selected.

Each retry produced six PNGs containing four unique images. All sixteen unique fresh images were
manually reviewed: the action-offer captures identify the intended action and the target captures show
the loaded destination. Graphical findings were recorded through the supported findings file, followed
by final verification, preview rendering and pipeline posting. All four final readiness verdicts remain
**FAILED** under the unchanged visual policy; passing the navigation tests does not establish visual parity.

The available feature subset now has twenty final reviewed comments. For every one, the posted results
hash matches the current results file, the final preview has at most one Parity findings section, and
Classic vs SKY UX precedes any After click evidence. The removed graphical-blocker-count banner is absent.
The two owner-held tool cases and thirteen missing-data scenarios remain blocked; they were not passed
or given substitute product-failure comments.
