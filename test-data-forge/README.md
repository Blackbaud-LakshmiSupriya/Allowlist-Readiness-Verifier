# Local Test Data Forge (`test-data-forge/`)

Given an Infinity spec GUID (a page element, a form, a data list), answers three questions for the developer:

1. Does matching test data exist in my **local** database?
2. If not, create it for me, safely: through the product's own procedures and tables, inside a runner-owned
   transaction, writes only through the product's own procedures into the spec's allowlisted tables (adds, and the updates those procedures make to the record's summary rows; never deletes), audited, local database only.
3. Either way: how do I reach it in the UI, and how would I create it by hand?

It is a skill, not a program: `SKILL.md` is the complete procedure an agent follows with inline PowerShell and
ADO.NET. Nothing in it writes into this repository; its working files live under
`%USERPROFILE%\.infinity-data-forge\` (config, GUID index, check scripts, plans, audit log).

In the Whitelist Readiness Verifier it is the answer to a REVIEW verdict that says the component is hidden for
every local record: run the forge for the component's GUID (from `readiness-verdict\runs\<id>\resolve.json`),
then point the story at the record it created or found with a `story:<id>` entry in `readiness-verdict\records.json`
and re-run. `readiness-verdict\setup.ps1` reports whether the forge is configured on the machine.

Owner: Lakshmi Supriya.
