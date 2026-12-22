# component-parity-check

Read-only Classic vs SKY UX parity tests for **page sections** (the four types SKY UX renders: data
list, list builder, data form, UI widget) and **page tabs**. It tests and reports; acting on the
result is up to the reader.

Separate from [`form-lifecycle-check`](../form-lifecycle-check/README.md) (form lifecycle testing) on purpose:
nothing here changes it. This runner only **reads** its feature configs (`src/config/registry.ts`
imports `form-lifecycle-check/src/config/registry.ts`), so a section story that already has a config
there needs nothing new. The drivers / evidence / reporter here started as a copy of form-lifecycle-check's
and are extended with section methods.

## Run

```powershell
.\Run-ComponentParity.ps1 -Story 4017420 -Open          # one section or tab story, both UIs
.\Run-ComponentParity.ps1 -Feature lockbox -Ui new-ui
```

First run installs packages and signs in (own `.auth/state.json`). Environment: `CRM_CLASSIC_URL`,
`CRM_CLASSIC_DB`, `CRM_NEWUI_URL`, `CRM_ENVID`, `CRM_SVCID` (defaults in `src/env.ts`); the allowlist
agent sets them from its `config.json`.

**SKY UX must run with the feature filter bypassed** (`featureFilter.bypass: true` in the local
`ng serve` config, or a user with the `crmbf` entitlement) so tabs and sections that are not yet
released are rendered.

## Adding a section

Generate the config from the page spec — all four section types:

```powershell
npx tsx src/tools/generate-section-config.ts --guid <section guid> --story <ADO story> --record <test record guid> --record-label "Robert Hernandez"
```

It finds the owning `*.Page.xml` under `CRM_SPEC_ROOT` (else `C:\Projects\Infinity\DEV\MAIN`, else
`C:\BBCRM\Infinity`), writes `src/config/sections/generated/<key>.ts` — a git-ignored folder, since the
config carries local test data (record ids) — and `index.ts` loads it automatically. Exit code 2
means the section is a type SKY UX does not render (Report, Calendar, Dashboard, …). When the spec
caption is an expression or empty (common for UI widgets) the config carries a TODO — set the caption as
rendered. The allowlist agent runs this automatically for a section story without a config.

By hand: `section.kind` is `data-list` | `list-builder` | `data-form` | `ui-widget` with its
`dataListId` / `queryViewId` / `viewFormId` / `uiWidgetId`. Optional: `expectedFields`,
`expectedFilterFields`, `sampleRows` (default 10).

## What is checked

Each UI against the **server response it loaded** (formats normalised: currency, dates, booleans,
truncation):

| Check | Section types |
|---|---|
| C1 caption renders; not the SKY UX "Under construction" placeholder | all |
| C2 data load call → 200; no load-error banner | all |
| L1 columns match the output definition (soft) · L2 hidden output fields stay hidden | data list |
| L3 rendered rows = server rows (or page 1 when paged) · caption count = server total | grid |
| L5 sampled rows found in the server response · C5 empty-state message | grid |
| L8 repeater view: each sampled server row shown | data list |
| F1 label → value pairs render (soft for UI widgets — charts have no text) | data form, UI widget |
| L11 `expectedFilterFields` present | grid |

Cross-UI comparison in `results-parity/summary.md` and `results-parity/ado/<story>.html`: caption ·
columns + order · server record count · rows rendered · row values on common columns · default row
order · group headers · row actions · toolbar actions · filter form fields · form field labels + values ·
section load calls. Each test attaches `section-<ui>.png`.

A DIFF is reported but does not change a UI's PASS / FAIL — that comes from the per-UI checks.

## Tabs

Generate the config from the page spec (the tab's caption, `Visible=`, its sections with their types
and `Visible=`, its sub-tabs, and its parent tab when it is a sub-tab):

```powershell
npx tsx src/tools/generate-tab-config.ts --guid <tab guid> --story <ADO story> --record <record where the tab shows> `
  [--negative <record where its Visible= is false> --negative-label "…"]
```

The allowlist agent runs this automatically for a tab story without a config. Tab stories already
configured in form-lifecycle-check (a feature whose `tab.storyId` is set) are picked up read-only too.

`tests/tab-parity.spec.ts`, per UI (read-only):

| Check | |
|---|---|
| T1 tab is shown for the test record (its `Visible=` holds) · absent for the `negative` record, when given | FAIL |
| T4 clicking the tab selects it · a direct link (URL tab id) opens it · URL reflects the tab (soft) | FAIL |
| T2 at least one section on the tab renders its content — the SKY UX "Under construction" placeholder does not count; sub-tabs are opened and counted | FAIL |
| Sections showing the placeholder | WARN |
| Spec sections of a type SKY UX does not render · spec sections not rendered for this record (their own `Visible=`) | INFO |
| No new console errors | WARN |

Cross-UI comparison: tab caption · position among the visible tabs · sections on the tab (set + order) ·
sections with content in SKY UX. Each test attaches a full-page `tab-<ui>.png`.

Legacy-only tabs (`Visible=` using `ISOLDPAGE`, FAF flags, …) are caught before testing by the
allowlist agent's `-LegacyCheck`.

## Actions

Read-only: the write blocker aborts every save / execute request, forms are cancelled, confirmations
declined. Action stories already configured in form-lifecycle-check (its form / delete actions) are picked
up read-only too. Generate a config from the page spec:

```powershell
npx tsx src/tools/generate-action-config.ts --guid <action guid> --story <ADO story> --record <record> [--page <page guid>] `
  [--negative <record where its Visible= is false>] [--scope <owning section guid>]
```

`--page` is needed when the GUID is declared on several pages (the generator lists them); the allowlist
agent passes the page id from the run's `nav-plan.json`. Placement (section toolbar / toolbar dropdown /
row / page action group / page summary) and the execution type with its ids are read from the spec.
Functional area tasks are not in page specs — write those configs by hand (`placement.kind:
'functional-area-task'`, `functionalArea`). `--scope` preserves the selected placement when an action ID is
reused in the same page's old summary and current explorer section. Summary / explorer actions use their
`LinkFieldID`, not the first matching action caption. Visible field links are used directly; classic's
hover-only controls are revealed before locating and capturing them. Ambiguous controls fail explicitly.

`tests/action-parity.spec.ts`, per UI:

| Check | |
|---|---|
| C1 shown where the spec places it · absent for the negative record / row, when configured | FAIL |
| C2 enabled (disabled without an `Enabled=` condition fails; with one it is reported) | FAIL / INFO |
| B invoking does what its type says — form · confirmation · navigation · new window · operation request (blocked) | FAIL |
| E1 form session / record operation request carries the expected form / operation id (new UI) | FAIL |
| D4 Cancel / No closes the dialog with no save or execute request | FAIL |
| D2 lands on the target page / report | FAIL / WARN |
| C5 DefaultAction: double-clicking the row does the same | WARN |
| `ExecuteCustomSectionMethod`, `InvokeSectionModelAction`, `ActionGroup` are not invoked (no read-only path) | N/A |

Cross-UI comparison: actions alongside + order · enabled state · what invoking does · form title · form
fields (set, order, required, types, tabs) · default values · confirmation text, buttons, default button
· service calls with their ids · classic custom JS vs SKY UX form module. Each test attaches `action-<ui>.png`.
The evidence files keep `<story>-<ui>-action-offer.png` (the outlined control before invocation) separately
from `<story>-<ui>-action.png` (the open form / prompt, or offered action for navigation).
Summary action-offer snips are cropped to the profile / header and include the revealed action, even when
classic renders its hover panel outside the profile's bounds.
Readiness comments include both; an opened form never overwrites the only copy of the action snip.
Navigation actions also save `<story>-<ui>-action-target.png` after loading indicators remain clear
for 500 ms (up to 45 seconds). A page that stays busy, an unreadable page, or a failed screenshot
fails the evidence check instead of silently publishing an unfinished target page.
Classic also waits for widget-only progress masks and transparent loading overlays.
Destination checks use the settled page. Either UI may land on the exact `PageRedirect` declared by
the target catalog tab, but its destination tab must also be selected. Unknown default-tab visibility,
unresolved destinations and ID-mapped redirects cannot silently authorize a different landing.
Classic page actions are scoped to their declared explorer group, so a prefix cannot select the global
navigation instead. SKY UX selected-tab checks distinguish an expanded group from its same-caption leaf.
A redirect may canonicalize its route to a sole catalog child only when that child's visibility is
unconditional or inherits the parent's identical simple page-field condition. Statically hidden and
non-webshell siblings are excluded; other conditional siblings prevent that proof. The routed tab must
still be visibly selected: an expanded or selected ancestor cannot substitute for a missing leaf.

Focused regression tests (installed Chrome, no CRM or sign-in required):

```powershell
node --import tsx --test tests\summary-action.unit.ts tests\navigation.unit.ts tests\action-comment.unit.ts
```
