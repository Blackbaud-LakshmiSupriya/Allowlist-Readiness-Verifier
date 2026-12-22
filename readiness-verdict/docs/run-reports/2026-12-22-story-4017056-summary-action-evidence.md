# Story 4017056 - summary action evidence

Setup step 0, before the fix:

> ✓ Version          da9167b on gap/4017056 · nothing newer on origin/main

## Tool gaps and fixes

| Tool gap | Fix | Evidence |
|---|---|---|
| An action ID occurs in both a legacy summary and the current explorer profile. The first occurrence incorrectly deferred the current action. | Preserve the owning section through resolution, legacy checks and config generation. Prefer a non-legacy twin only within the same repository, page and spec file; do not alter the legacy-expression rules. | The local run selects the current explorer placement and observes the expected action and form IDs in both UIs. |
| Global first-caption matching can select another field's Edit action. Some controls are visible links; others appear only on hover. | Locate the linked field within its owning profile. Keep visible classic links direct; reveal hover-only controls and require a unique match. SKY UX uses field metadata or the description-list caption. | Focused tests cover duplicate captions, the ExtJS floating clone, direct links, dynamic SKY UX fields and ambiguity refusal. |
| Opening a form overwrote the only action snip, so the comment showed the form without the originating action. | Save the outlined action offer separately, crop summary offers to their profile/header and include any floating hover panel. Retain the form screenshot and include both pairs in the comment. | The final preview has exactly four distinct images; the posted receipt contains both form and both action-offer attachment URLs. Stale, unrecorded offers are ignored. |
| The comment placed the action-offer snips below the results and repeated manual graphical findings in both the verdict banner and the parity table. | Put action-offer snips under Classic vs SKY UX after the summary, and open-form snips at the end under After click. Show graphical blockers only in their detailed findings table, without a repeated count in the banner; keep all other blockers in full. | Rendering regressions check image order and headings, partial captures, one detailed occurrence per graphical finding, preservation of unmatched blockers, no empty blocker list, and unchanged default ordering for standalone poster templates. |

## Validation

- Focused regression tests: **6 passed**:
  `node --import tsx --test tests\summary-action.unit.ts tests\action-comment.unit.ts`
  from `component-parity-check`.
- TypeScript checks passed in `component-parity-check`, `readiness-verdict` and `form-lifecycle-check`.
- Final local CRM run: **2 passed**, both UIs, with zero failed or warning checks.
- Actual PNG dimensions: classic offer **176 x 195**, SKY UX offer **1548 x 266**;
  classic form **705 x 652**, SKY UX form **960 x 968**.
- The final comment was posted through `src/post.ts`; its receipt matches the verdict's results hash.
  Earlier ADO comments were not edited or deleted.
- `Verify-Readiness.ps1` retains its UTF-8 BOM. `verify-policy.json` is unchanged.

## Readiness result

The capture fix works; story readiness is a separate decision under the existing visual parity policy.
The reviewed verdict is **FAILED**, with five graphical findings. Its first blocker, quoted verbatim:

> graphical parity difference — Edit address form layout: classic: The Address and Details tabs run horizontally above a compact, two-column form with labels beside the controls. · SKY UX: The Address and Details tabs run vertically beside taller, stacked controls with labels inside the control area; spacing, typography and visual styling also di… (visual parity policy)

The remaining findings cover the initial form viewport, Country's required marker, address-option order
and the summary action's text-link/pencil presentation. These were recorded in the permitted
`runs\4017056\findings.json` before re-verification and posting. No generated result, verdict, resolution
or comment file was patched.

## Test data and manual reproduction

An approved, read-only test-data-forge existence check found existing local constituents with primary
addresses. A candidate whose address actually renders was used. No database rows were created or changed;
both Edit forms were cancelled and the parity runner blocked data mutations.

To create equivalent data manually in a local test CRM:

1. Open a test constituent, select **Contact**, then **Addresses**, then **Add**.
2. Select **Country** and supply the test **Address**, **City**, **State** and **ZIP**.
3. Select **Set as primary address**. Leave **Update matching address information for spouse** and
   **Copy address information to household members** unchecked, where offered. Save.
4. Open that constituent's **Wealth and Ratings** profile. In classic, hover the address and choose
   **Edit**; in SKY UX, choose the pencil beside **Primary address**.
5. Confirm **Edit address** opens, then **Cancel**. The comment includes the originating action and open
   form for each UI.

The Contact/Addresses/Add path and add-form field captions were checked against the indexed specs.
Contact details, record IDs, screenshots, authentication files and machine-local configs remain untracked.

## Publishing

Publishing was initially paused because GitHub reports this repository is public despite the project's
private/internal designation. The owner subsequently explicitly confirmed these changes are approved
for public release and requested publication followed by restoration of the branch rules.
The tested fix is merged into local `main`. Publication uses a normal fast-forward push; any temporary
admin-enforcement bypass must be restored immediately afterward and checked against the protection backup.
