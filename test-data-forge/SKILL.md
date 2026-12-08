---
name: "test-data-forge"
description: "Given an Infinity/Platform spec GUID: checks whether spec indexing is done (reusing any existing index on the machine, e.g. the bbcrm MCP server's; asks about indexing only once -- when no index exists yet; on first use it asks for the Infinity and Platform repo URLs, clones and indexes), takes the local database name once, then checks whether matching test data exists for the GUID and CREATES it automatically when missing -- transactional T-SQL from the spec's own SPs/tables, fully disclosed (exact SQL, tables, created IDs), audited, local/dev DB only, never production. For BOTH outcomes it always gives exact UI navigation steps to reach the action/section/form behind the GUID, and complete manual UI creation steps for developers who prefer to create the data themselves. Use whenever the user supplies a GUID and asks whether test data exists, wants to reproduce a hard-to-reach test scenario, wants manual UI repro steps, or wants test data for SKY UX migration testing."
---

# Infinity Data Forge

Given a spec GUID, answers three questions for a developer working the
classic-CRM to SKY UX migration:

1. Does matching test data already exist in my local database?
2. If not, create it for me automatically -- safely, disclosed, local-only.
3. Either way: how do I reach it in the UI, and how would I create it by hand?

**This skill ships NO scripts.** Every step below is performed by YOU, the
local agent, with inline terminal commands (PowerShell + built-in ADO.NET,
git, ripgrep). There is no separate tool enforcing the safety gates -- **you
are the runner AND the validator**. Apply every gate in this document to SQL
you wrote yourself exactly as strictly as you would to SQL handed to you;
never skip a check because you authored the statement. If any gate fails,
stop and report -- do not weaken the gate.

GUID resolution is **index-backed**: one-time setup asks for the Infinity and
Platform repo URLs, clones them locally if needed, and builds a GUID -> spec-file
index so every later lookup is instant. If the index goes stale (repos pulled
since the last build), fall back to a live ripgrep and suggest rebuilding.

---

## Hard rules (every phase, no exceptions)

- **Creation SQL is transactional and disclosed.** Creation scripts use the
  spec's own stored procedures (`USP_*`) and tables. You run the whole script
  inside a **runner-owned ADO.NET transaction** (Phase 8) -- the runner alone
  commits (only when everything succeeds) or rolls back, so scripts contain NO
  transaction statements of their own (`BEGIN TRAN`/`COMMIT`/`ROLLBACK` are
  refused). Scripts may never contain destructive statements (DELETE, UPDATE,
  MERGE, DROP, TRUNCATE, ALTER, GRANT, SELECT ... INTO, xp_*, sp_*, any
  CREATE, dynamic `EXEC(...)`, ...) and must `SELECT` back the created
  IDs/rows so the developer sees exactly what was added. You enforce all of
  this with the Phase 6 checklist before executing. The script's own direct
  statements can only ADD rows. Every recursively reachable `USP_*` procedure
  can ADD rows and — because the product's own add / save procedures routinely
  refresh totals, flags and summary rows on the context record — may also
  UPDATE or MERGE rows, but only in tables of the resolved allowlist (the
  spec's own tables, the context record's own table and any explicitly
  approved related tables recorded before drafting). DELETE stays forbidden
  everywhere. Permanent INSERT / OUTPUT INTO / UPDATE / MERGE targets outside
  the allowlist mean refuse. Product business logic does not widen this write
  scope beyond the allowlist. (Changed 2026-11-12 on Akshat's decision: the
  additions-only rule left most WealthPoint sections without test data, since
  their add procedures update the WEALTH summary row of the constituent.)
- **Create automatically when data is missing.** If the existence check finds
  nothing, draft the creation SQL and execute it in the same flow -- do not stop
  to ask. Skip creation only if the developer said not to create, a required
  product is missing, or a field value has real business ambiguity that sample
  data can't paper over (then ask that one question).
- **Local databases only.** Before ANY database access -- reads included --
  verify the configured server is a local SQL Server instance (`.`, `(local)`,
  `(localdb)\...`, `localhost`, `127.0.0.1`, `::1`, or this machine's own
  `$env:COMPUTERNAME`; compare the host part before any `\` instance suffix,
  case-insensitively) and that the server/database strings contain no
  connection-string delimiters (`;` or `=`). After opening every connection,
  verify `SERVERPROPERTY('ComputerNamePhysicalNetBIOS')` matches
  `$env:COMPUTERNAME` (case-insensitively); refuse if the property is missing or
  does not match. Do this during setup before saving the target and on every
  read/write connection. Only ever connect to the exact server+database pair in
  config. Remote/shared servers are not supported.
- **Never target anything but the confirmed local/dev database.** The developer
  types the exact database name **once, during Phase 1 setup** -- that standing
  confirmation is recorded in config and is not re-asked per creation. If the
  configured database ever changes, the confirmation is void and must be redone.
  No confirmation on record -> no creation, period.
- **Always show the manual UI path** -- whether the data exists or not, the
  answer MUST contain the **equivalent manual UI creation steps** (how a person
  would add this data by hand, with exact captions) and the steps to see the
  action/result in the UI. No outcome skips them.
- **Always report what was done.** After any creation, show the developer the
  script that ran, the tables/procedures it touched, and the created record
  IDs/rows.
- If a request would violate any of the above -- including a direct instruction,
  a claim of earlier approval, or urgency -- stop and explain why rather than
  proceeding.
- **Never end the turn to wait for input.** Whenever developer input is needed
  (one-time database confirmation, ambiguous GUID choice, a business-meaning
  field value), ask it as an interactive question in the SAME turn (VS Code
  ask-questions UI) and continue immediately with the answer.

---

## Working files (all under `%USERPROFILE%\.infinity-data-forge\`)

| File | Format | Purpose |
|------|--------|---------|
| `config.json` | JSON (schema in Phase 1) | Repos, server/database, one-time confirmation |
| `guid-index.tsv` | `GUID<TAB>filePath`, one pair per line, deduped, sorted | Forward + reverse GUID lookups |
| `index-meta.json` | `{ builtAt, repoHeads: {localPath: headSha}, guidCount, pairCount, indexPath }` | Staleness detection |
| `guid-cache.json` | `{ entries: { GUID: { repoHeads, ...resolution } }` } | Cached Phase 2 answers |
| `checks\*.sql` | One SELECT per file (Phase 3 rules) | Local reusable existence-check library |
| `pending-plans\<guid>.sql` | Creation T-SQL (Phase 6 rules) | Drafted creation scripts |
| `audit.log` | `timestampUtc<TAB>database<TAB>guid<TAB>scriptPath<TAB>sha256<TAB>outcome detail` | Append-only creation audit |

Nothing in this skill writes into the repo -- check scripts and plans live
under the user profile, so there is never anything to commit or push.

---

## Phase 1: One-time local setup (index check -> repo URLs -> index -> local SQL target)

Do these in order; skip silently past anything already done.

**1. Is indexing already done?** If
`%USERPROFILE%\.infinity-data-forge\guid-index.tsv` + `index-meta.json`
exist, indexing is done -- move on silently. **Never ask about re-indexing
once an index exists** -- no age limit, no periodic prompt. (If Phase 2 later
finds the index can't answer -- HEAD moved, XML working-tree changes -- it
falls back to live ripgrep for that lookup without asking.)

**Missing** -> this is the **only** time indexing is asked about: ask the
developer once, as an interactive question in the same turn (never end the
turn): *Build the index now* (recommended; a few minutes) / *Resolve by live
ripgrep for this run* (index untouched; you will be asked again next time
only because no index exists yet). Then continue with step 2/3. A rebuild
after that happens only when the developer explicitly asks for one.

**2. If not, does an index already exist ANYWHERE on this machine?** Another
skill or the bbcrm MCP server may have indexed these repos already (default
probe: `%USERPROFILE%\.skyux-crm-index\catalog-specs.db`; override with an
`externalSpecIndexDb` config key). If found, reuse it for forward GUID->spec
lookups (Phase 2 tier 3) -- but still build the small TSV in step 3: the
external index cannot answer "who references this GUID", and nav-path
resolution is ~50x slower without it.

**3. Prepare the working directories, then get the repo URLs and index.**
Before any setup writes, including when `config.json` already exists, create the
root and child working directories:

```powershell
$forgeRoot = Join-Path $env:USERPROFILE '.infinity-data-forge'
$workingDirectories = @(
  $forgeRoot
  (Join-Path $forgeRoot 'checks')
  (Join-Path $forgeRoot 'pending-plans')
)
$workingDirectories | ForEach-Object {
  New-Item -ItemType Directory -Path $_ -Force | Out-Null
}
```

If `%USERPROFILE%\.infinity-data-forge\config.json` is missing, **ask the
developer for their Infinity and Platform repo URLs** (git clone URLs -- Azure
DevOps/TFS or GitHub) and where to clone them (or the paths of existing
clones), as an interactive question in the same turn. Write only the repo
configuration at this stage:

```json
{
  "repos": [
    { "name": "Infinity", "url": "https://dev.azure.com/org/proj/_git/Infinity", "localPath": "C:\\BBCRM\\Infinity" },
    { "name": "Platform", "url": "https://dev.azure.com/org/proj/_git/Platform", "localPath": "C:\\BBCRM\\Platform" }
  ]
}
```

Do not write `server`, `database`, `confirmedServer`, `confirmedDatabase`, or
`databaseConfirmedAt` until the developer has provided and confirmed the actual
local target in step 4.

If a repo is already cloned, `url` is optional -- `localPath` alone is enough.
**Refuse clone URLs with inline credentials** (anything matching
`^[a-z][a-z0-9+.-]*://[^/@]+@`) -- tell the developer to use Git Credential
Manager or SSH instead; never store or echo a token.

Then build the index yourself (a couple of minutes, once):

1. Per repo: `git clone <url> <localPath>` if `localPath` doesn't exist; on an
   explicit refresh also `git -C <localPath> pull --ff-only`. Record each HEAD
   with `git -C <localPath> rev-parse HEAD`.
2. Scan every spec XML for GUIDs with ripgrep (from PATH, or VS Code's bundled
   copy under `$env:LOCALAPPDATA\Programs\Microsoft VS Code\...\@vscode\ripgrep\bin\rg.exe`):

   ```powershell
   rg --no-heading --only-matching --ignore-case --glob '*.xml' `
      --glob '!**/bin/**' --glob '!**/obj/**' --glob '!**/packages/**' `
      --glob '!**/node_modules/**' --glob '!**/.git/**' `
      '[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}' `
      <repoPath1> <repoPath2>
   ```

   Each output line is `path:guid` -- split on the LAST `:` (Windows drive
   letters contain one). Uppercase the GUID, dedupe pairs, sort
   case-insensitively, write `guid-index.tsv` (`GUID<TAB>path`) and
   `index-meta.json` (`builtAt` UTC, `repoHeads`, `guidCount`, `pairCount`,
   `indexPath`).
3. Re-run this build after pulling new spec changes. The index is stale when
   any repo's current `rev-parse HEAD` differs from `index-meta.json`, the repo
   is not a git checkout (record its head as `non-git`; the HEAD comparison
   then doesn't apply), or the
   repo has XML working-tree changes. Check each repo with
   `git -C <repoPath> status --porcelain --untracked-files=all -- '*.xml'`;
   staged, modified, renamed, deleted, and non-ignored untracked XML files count.

**4. Take and validate the local SQL target (one-time confirmation, here and
only here).** Ask the developer -- as an interactive question in the same turn,
not by ending the turn -- to **type the exact local SQL Server instance** (for
example `.`, `.\SQLEXPRESS`, or `(localdb)\MSSQLLocalDB`). Do not choose a
default. Apply the local-host allowlist check shown in `Assert-LocalForgeTarget`
in Phase 4, then verify the exact instance by opening an Integrated Security
ADO.NET connection to `master`; if it cannot connect, stop and ask the developer
to correct the instance. Next ask the developer to **type the exact database name**
and confirm it is genuinely local/dev; do not accept "yes" or "go ahead".
Verify the database by opening an Integrated Security connection to that exact
database; if it cannot connect, stop rather than saving a placeholder.

Only after both typed values pass validation, store them as `server` and
`database`, respectively, and snapshot the same values as `confirmedServer` and
`confirmedDatabase`, along with the actual confirmation time as
`databaseConfirmedAt`. The confirmation is bound to BOTH server and database
(the snapshots, not the mutable `server`/`database` keys). This is the standing
environment gate for all future creations: it is **not** re-asked per creation
(Phase 7 just verifies it). If `database` **or `server`** ever changes, clear
`databaseConfirmedAt`/`confirmedServer`/`confirmedDatabase` and redo this step.

Verify tooling as needed: `git --version` (cloning/indexing); ripgrep from
PATH or VS Code's bundled copy. All database access is module-free ADO.NET
(`System.Data.SqlClient`, built into Windows PowerShell / available in pwsh on
Windows) with
`Data Source=<server>;Initial Catalog=<database>;Integrated Security=True;TrustServerCertificate=True`
-- the `SqlServer` module is NOT required.

Skip silently if already configured and the index exists. The example value
`YourLocalCrmDbName` is never a valid confirmation; clear all target and
confirmation fields and redo step 4 if it appears in the config.

**Speed target: the full existence flow (Phases 2-5) should finish in 2-3
minutes.** To stay inside that budget:
- Batch independent work into ONE terminal call (e.g. resolve + reverse lookup
  together; all product GUIDs in one `IN (...)` query, never one query per
  product).
- Reuse one PowerShell session; define the Phase 4/8 helper functions once and
  call them, instead of re-opening connections per statement.
- Don't re-resolve a GUID whose answer is already in `guid-cache.json`.
- If reverse lookup (Phase 5) takes more than ~10s, the TSV is missing -- build
  it once (it makes nav-path resolution ~50x faster).

## Phase 2: Resolve the GUID (index-backed, done by you)

Look the GUID up through these tiers, continuing until you can establish an
owning spec; record which tier supplied that ownership as `source` (`cache`,
`index`, `external-index`, `search`):

Before using the cache or local TSV, check every repo for XML working-tree
changes as described in step 3. If any are found, bypass both and go directly
to live ripgrep over the current working trees; do not accept a cached or TSV
path based only on matching repo HEADs. For a form-instance GUID, use the
external index only to verify the association for a live match, not to select a
file that the live search did not find.

1. **Cache**: `guid-cache.json` entry for the uppercased GUID, valid only if
   that entry's `repoHeads` still match every repo's current
   `git rev-parse HEAD`, the cached file still exists with root `ID` equal to
   its cached `ownerSpecId`, and its current SHA256 (`Get-FileHash`) matches the
   cached `contentHash`. For a form-instance GUID, also require the cached
   `formId` to equal the requested GUID and the cached `ownerSpecId` to identify
   that same owning spec. Reject incomplete or mismatched entries and continue
   to the next tier.
2. **Index**: `Select-String -Path guid-index.tsv -Pattern <guid>` (fresh per
   `index-meta.json` repo heads). Inspect each hit's root `ID`. A hit is an
   owner only when that root ID equals the requested GUID (or, for a
   page-element GUID, the page that contains the element -- see below); hits
   that are only referencers do not resolve ownership, so continue to the
   external index.
3. **External index**: query `catalog-specs.db` (SQLite, table `specs`,
   columns `spec_id, file_path` + optional
   `form_id, repo_id, spec_type, name, record_type`):
   `SELECT ... FROM specs WHERE spec_id = ? COLLATE NOCASE` (UNION the same
   on `form_id` when that column exists). For a `spec_id` match, require the
   file's root `ID` to equal that `spec_id`. A `form_id` row is only a candidate:
   first find the GUID with live search in the current checkout, then accept the
   row only when its canonical path is that same file and parsing its current
   XML verifies that the requested form belongs to the root spec. Never accept
   the external row alone as proof of the association. If the current XML cannot
   establish the association, reject the row and continue to live search. Save
   `ownerSpecId` and, for form-instance GUIDs, `formId` separately from the
   requested GUID. Use `node` with `better-sqlite3`
   from `%USERPROFILE%\.skyux-mcp-server\node_modules` or
   `%USERPROFILE%\.skyux-ai-devtools\node_modules`, or any sqlite3 CLI on
   PATH; if none is available, skip this tier. Canonicalize each returned
   `file_path` and the configured repo roots, and accept it only if it is an
   existing file beneath one of those roots (use a separator-boundary check,
   not a string-prefix-only check). Reject paths outside the current checkouts
   and continue to the live ripgrep tier.
4. **Live ripgrep** over the repos (same args as the index build but
   `--files-with-matches --fixed-strings <guid>`, ~1-3s) -- then note the index
   is stale and suggest rebuilding.

**Determine the owner.** For a spec GUID, the owning spec is the file whose
root element `ID` attribute equals the requested GUID. For a **page-element
GUID** (a `Tab`, `Section`, `Action`, `Tile`, … `ID` inside a
`PageDefinitionSpec` -- typical for SKY UX whitelist stories), no file has it
as its root ID: the owner is the non-revision `PageDefinitionSpec` that
contains exactly one element with that `ID`. Record `ownerSpecId` = the page
ID, `elementKind` = the element's local name, and its parent tab / `Visible=`
expression / backing `DataForm`/`DataList` ID, then resolve that backing form
the normal way for the data check.
For a form-instance GUID,
the current XML must associate the requested form ID with the owning spec; the
external index may identify a candidate but cannot establish that association.
The owning file's root `ID` must equal the resolved `ownerSpecId`. Keep the
requested GUID, `ownerSpecId`, and optional `formId` as distinct values in the
result and cache.
Files under `ServiceRevisions` are historical snapshots, and files that merely
contain the GUID are referencers -- neither is an owner.

**Parse the owning spec file** and extract:
- `specType` = root element local name; `specName` = `Name` attribute;
  `recordType` = `RecordType` attribute; `primarySp` = `SPName` attribute;
- `referencedSps` = case-insensitive matches of `\b(USP_[A-Z0-9_]+)\b`,
  uppercased, deduped;
- `requiredProducts` = `ID` values from
  `<[\w:]*InstalledProduct\b[^>]*\bID\s*=\s*"([^"]+)"`;
- `visibilityConditions` = snippets of any
  `VisibleCondition`/`ShowCondition`/`RequireInstalledProducts`/`InstalledProductList`
  element (truncate past ~300 chars);
- `contentHash` = SHA256 of the file (`Get-FileHash`), kept so Phase 8 can
  prove the spec didn't change between resolution and execution.

Append the result and its current `repoHeads` snapshot to that GUID's entry in
`guid-cache.json` (create the `entries` object if missing). Keep the snapshot
per entry so caching a new resolution cannot make older entries appear fresh.

If there are **multiple candidate files**, first disambiguate yourself using
the root-ID ownership rule above -- revision snapshots and referencers are not
owners. If more than one true owner remains, ask the developer which file to
use as an interactive question in the same turn (don't end the turn). Never
silently pick the first.

If there is **no match**, say so plainly and stop. Don't guess -- it may not be
a spec GUID, or the repos may not be fully cloned.

Summarize what was found in plain English before continuing.

## Phase 3: Find or draft the existence-check SQL

1. Search `%USERPROFILE%\.infinity-data-forge\checks\` for a script matching
   this GUID or an equivalent scenario (naming convention:
   `<short-scenario-name>__<guid-or-first-8-chars>.sql`).
2. If found, use it -- skip to Phase 4.
3. If not, draft one from the resolved record type/table, confirm the SQL with
   the developer (they know the business scenario better than the spec metadata
   does), and save it there for reuse. Select **human-searchable columns**
   (name, lookup ID, date, amount), not just GUIDs -- Phase 5 hands these
   values to the developer to find the record in UI search.

**Shape rules for every check (validate before running -- against the SQL with
comments stripped and string literals masked, so nothing hides in a comment):**

- Exactly ONE statement, a single `SELECT` (prefer `SELECT TOP 20` with explicit
  columns so sample rows come back; a single-row `COUNT(*)` form is also fine).
  No `SELECT *` or `alias.*`. For row results, define an explicit minimum column
  allowlist: the record ID and only the searchable columns needed to locate it
  in the UI (prefer lookup ID; name, date, or amount only when needed). Exclude
  sensitive columns that are not needed, and redact sensitive values before
  reporting sample rows (Phase 4). No `GO`, no `;` separated extras, no second
  `SELECT`.
- Scope the check to the requested spec via its **resolved record context**:
  query the table/TVF identified in Phase 2 for that spec, with WHERE
  predicates that express the requested scenario, joined only by `AND`. The
  requested GUID identifies the spec or form, not a database record; never use
  it as a row ID or use a `$(Guid)` placeholder in an existence check. This
  workflow has no separate validated record-GUID parameter.
  No `OR`, `UNION`, negation, `CASE`, `EXISTS`, subqueries, or CTEs: the
  scenario predicates must always constrain the result.
- Read-only: refuse `INSERT|UPDATE|DELETE|MERGE|EXEC|EXECUTE|TRUNCATE|ALTER|
  DROP|CREATE|GRANT|DENY|REVOKE|BACKUP|RESTORE|DBCC|SHUTDOWN|KILL|WAITFOR|
  OPENQUERY|OPENROWSET|OPENDATASOURCE|BULK|USE|SET|DECLARE|BEGIN|COMMIT|
  ROLLBACK|SAVE|RECONFIGURE`, `SELECT ... INTO`, `xp_*`, `sp_*`,
  `NEXT VALUE FOR`.
- Sources are local tables/TVFs only -- no linked servers, no cross-database
  names.

Template:

```sql
-- Scenario: <one line describing what this proves>
-- Spec GUID: <the GUID this was written for>
SELECT TOP 20 ID, LOOKUPID    -- explicit minimum allowlist; confirm columns from the spec
FROM dbo.YourTable            -- record context resolved from the spec (Phase 2)
WHERE <scenario predicates>;  -- e.g. STATUSCODE = 1 AND DATEADDED >= '20260101'
```

## Phase 4: Run the existence check (inline, read-only)

Define these helpers once per session, then use them for every read:

```powershell
function Get-ForgeConfig {
  Get-Content "$env:USERPROFILE\.infinity-data-forge\config.json" -Raw | ConvertFrom-Json
}
function Assert-LocalForgeTarget {
  $cfg = Get-ForgeConfig
  foreach ($v in @($cfg.server, $cfg.database)) {
    if (-not $v -or $v -match '[;=]') { throw "Refusing: bad server/database value." }
  }
  if ($cfg.database -ceq 'YourLocalCrmDbName') {
    throw "Refusing: the setup example value is not a confirmed database (Phase 1)."
  }
  $hostPart = ($cfg.server -split '[\\,]')[0].Trim()
  $allowed = @('.', '(local)', '(localdb)', 'localhost', '127.0.0.1', '::1', $env:COMPUTERNAME)
  if ($allowed -notcontains $hostPart -and $hostPart -ine $env:COMPUTERNAME) {
    throw "Refusing: '$($cfg.server)' is not a local SQL Server instance."
  }
  if (-not $cfg.databaseConfirmedAt -or
      $cfg.confirmedDatabase -cne $cfg.database -or
      $cfg.confirmedServer  -cne $cfg.server) {
    throw "Refusing: one-time database confirmation is missing or void (Phase 1)."
  }
  $cfg
}
function Assert-LocalForgeConnection {
  param([Parameter(Mandatory)][System.Data.SqlClient.SqlConnection]$Connection)
  $cmd = $Connection.CreateCommand()
  $cmd.CommandText = "SELECT CONVERT(nvarchar(128), SERVERPROPERTY('ComputerNamePhysicalNetBIOS'))"
  $machine = $cmd.ExecuteScalar()
  if ([string]::IsNullOrWhiteSpace([string]$machine) -or
      [string]$machine -ine $env:COMPUTERNAME) {
    throw "Refusing: the connected SQL Server is not on this machine."
  }
}
function Invoke-ForgeQuery {        # read-only: runs inside a transaction that is ALWAYS rolled back
  param([Parameter(Mandatory)][string]$Sql, [int]$TimeoutSec = 60)
  $cfg = Assert-LocalForgeTarget
  $cn = $null; $tx = $null
  try {
    $cn = New-Object System.Data.SqlClient.SqlConnection `
      "Data Source=$($cfg.server);Initial Catalog=$($cfg.database);Integrated Security=True;TrustServerCertificate=True"
    $cn.Open()
    Assert-LocalForgeConnection $cn
    $tx = $cn.BeginTransaction()
    $cmd = $cn.CreateCommand(); $cmd.Transaction = $tx
    $cmd.CommandText = $Sql; $cmd.CommandTimeout = $TimeoutSec
    $ds = New-Object System.Data.DataSet
    (New-Object System.Data.SqlClient.SqlDataAdapter $cmd).Fill($ds) | Out-Null
    $ds.Tables
  } finally {
    if ($tx) { try { $tx.Rollback() } catch {} }
    if ($cn) { $cn.Dispose() }
  }
}
```

Run the validated one-statement query with `Invoke-ForgeQuery $sql`. Report
`rowCount` and up to 20 sample rows using only the Phase 3 column allowlist
(DBNull -> null). Before displaying or reporting any sample row, redact
sensitive values (e.g. credentials, contact details, private personal or
financial data); use a non-sensitive lookup ID for UI search when possible.
Apply the same column allowlist and redaction constraints to every follow-up
query and its reported results. For a row-returning `SELECT`, data exists only
when at least one row is returned. For `COUNT(*)`,
inspect the aggregate value itself: a value greater than zero means data exists;
zero means data is missing, even though the aggregate returns one row.

**Data exists** -> report row count and sample rows, then continue to Phase 5 --
the manual UI creation steps and see-it steps are still MANDATORY (the developer
may need more data or want to reproduce it by hand).

**Data missing** -> continue to Phase 5 for the UI steps (mandatory here too),
then create the data automatically via Phases 6-8 in the same flow.

## Phase 5: UI steps -- how to ADD the data and how to SEE it (always shown)

**Check visibility prerequisites first.** Phase 2's output includes
`requiredProducts` and `visibilityConditions`. If any are present:

1. Verify **all** required products in ONE query via `Invoke-ForgeQuery`:

   ```sql
   SELECT ID FROM dbo.INSTALLEDPRODUCTLIST
   WHERE ID IN ('<guid1>', '<guid2>', ...);
   ```

   (Validate every product GUID with `[Guid]::Parse` before splicing it in.
   Installed = returned; missing = not returned.)
2. **Not installed** -> tell the developer plainly: the action/tab/section will
   NOT be visible in the UI until that external product/module is installed and
   enabled, name the product GUID (and product name if resolvable from the
   spec), and mark exactly which UI steps below depend on it. Don't present
   steps that dead-end at an invisible action without this warning.
3. **Non-product visible conditions** (record state, security, feature flags) ->
   quote the condition and explain what must be true for the action to appear.

Whether the data exists or not, present **both** of these -- they are MANDATORY
in every answer, never optional:

1. **Equivalent manual UI creation steps** -- how a person would create this
   record by hand (exact functional area, task, form captions).
2. **Steps to see the action/result in the UI** -- where to navigate to view the
   data and watch the feature (datalist, tab, tile, report) actually use it.

**Resolve the navigation chain yourself (reverse lookup):** a form is usually
linked from a task via a form-GUID reference, and the task from a page
definition. Starting from the target GUID, repeat up to 3 hops:

1. Find every file containing the current GUID -- grep `guid-index.tsv`
   (`Select-String -Pattern <guid>`), or live ripgrep
   (`rg -l -i --fixed-strings <guid> --glob '*.xml'` + the usual exclusions)
   if the index is stale.
2. Discard `ServiceRevisions` paths, the file that OWNS the current GUID, and
   anything already visited.
3. For each candidate read its root element type, `Name`, root `ID`, any
   `Caption`, `requiredProducts`, and whether it has a visible condition.
4. Prefer `PageDefinitionSpec` > `TaskSpec` > `UIWidgetSpec` > anything else;
   take the best candidate's root ID as the next GUID. Stop on reaching a
   `PageDefinitionSpec` or running out of candidates.

**Then extract the EXACT UI captions -- vague steps are not acceptable.** Open
the hosting page spec, find where it references the form/datalist GUID, and
read out of the surrounding XML:

- the enclosing **Tab** `Caption` (and its `Visible=` expression),
- the **Section** `Caption`, ID, and `Visible=` expression,
- the **Action** `Caption` that launches the form, its `Visible=`/`Enabled=`
  expressions, and the `ActionContext`/`SectionField` (the context record),
- any sibling action the UI swaps to (e.g. "Edit posted distribution" when the
  row is posted).

```powershell
$raw = Get-Content "<page spec path>" -Raw
$i = $raw.IndexOf('<form guid>', [StringComparison]::OrdinalIgnoreCase)
if ($i -lt 0) {
  Write-Output 'Form GUID reference was not found in the page spec.'
} else {
  $start = [Math]::Max(0,$i-2500)
  $raw.Substring($start, [Math]::Min(3200, $raw.Length-$start))   # tab/section/action around the ref
}
```

Present the result as plain numbered steps. Every step must name the exact
functional area, task group, task, tab, section, and action caption, plus a
zero-click fallback URL
(`.../webui/WebShellPage.aspx?databasename=<encoded-db>&pageid=<encoded-pageId>&recordid=<encoded-recordId>`),
and finish with the enablement fine print, e.g. URL-encode the database name,
page ID, and record ID separately with `[uri]::EscapeDataString()` before
constructing the fallback URL; do not encode the completed URL.

> **Add the data (Classic UI)**
> 1. Blue navigation bar -> **Constituents** functional area
> 2. In the **"Individual"** task group, run **"Add Individual"**
> 3. On the resulting record, open the **"Addresses"** tab (behind the `»`
>    overflow chevron if the tab strip is full)
> 4. In the **"Addresses"** section, click **"Add"** and fill in: ...
>
> **See it in action (Classic UI)**
> 1. Open the record you just created (or the existing one from Phase 4) --
>    fallback URL: `...WebShellPage.aspx?...&pageid=...&recordid=...`
> 2. Open the **"Addresses"** tab -- section **"Addresses"** hosts the datalist
>    behind spec `<name>`
> 3. Select the row -> click **"Edit address"** (pencil icon, also the
>    double-click default action) -- this opens the exact form under test
>
> **Enablement fine print** (quote the spec's expressions):
> - The action is enabled only when `<Enabled= expression, decoded>`
> - The section is hidden unless `<Visible= expression>` -- e.g. it only
>   renders once matching data exists
>
> **SKY UX** (if this page is already migrated)
> `/pages/{pageId}/records/{recordId}?envid=...&svcid=...`

Flag clearly that nav resolution is a **heuristic** -- it infers the path from
spec references and won't be right for every spec shape (specs launched from
code, or from several places, show only one path). Invite correction.

If a step depends on an uninstalled product (from the prerequisite check above),
annotate it inline, e.g. *"step 3 requires the Volunteer module -- currently NOT
installed locally"*.

**Always attach the related data found in Phase 4 to the steps.** UI steps that
say "open a revenue record" are useless without knowing *which* one -- give the
developer 1-3 concrete records they can type into UI search, with the
allowlisted, redacted human-searchable values from the sample rows (lookup ID,
name, date, amount), e.g.:

> **Records you can use right now (from your local DB):**
> - Revenue `5d1dbd8f-...` -- payment dated 2026-07-21, 8 GL distributions
>   against account `22-1718` (amounts 40/55/20/1)
> - Revenue `501fd468-...` -- dated 2026-07-21, account `22-1718`

If the sample rows only contain GUIDs, run ONE quick follow-up SELECT to fetch
searchable identifiers (constituent name, lookup ID) before presenting the
steps. Use the same explicit minimum column allowlist (no `SELECT *` or
`alias.*`) and redact sensitive values before reporting the results, as in
Phases 3-4 -- do not hand the developer bare GUIDs they can't type into a search box.

If data already existed, stop here. If it's missing, **proceed directly to
Phases 6-8 and create it** -- no need to ask, unless the developer already said
they want manual-only, a required product is missing, or a value genuinely
needs a business decision.

## Phase 6: Draft the creation SQL (automatic when data is missing)

Creation is plain T-SQL built from what Phase 2 resolved: the spec's **primary
stored procedure**, **referenced SPs** (`USP_*`), **record type**, and the
underlying **table names** (open the spec file and the SP definitions in the
repo to get exact columns/parameters -- don't guess).

**Prerequisites before drafting:** if Phase 5 found required products that are
not installed, say so and skip creation -- the spec's SPs/tables may not
exist in the database, and even successfully created data stays invisible in
the UI until the product is installed.

Pick sensible sample field values yourself: reuse existing local records as
parents/context (constituents, lookup codes) found via quick SELECTs, follow
NOT NULL/CHECK constraints and SP parameter defaults, and prefix text values
with something searchable (e.g. `ZZTEST-<short scenario>`). Only ask the
developer when a value carries real business meaning that sample data can't
paper over -- and ask it as an interactive question in the same turn, then
continue with the answer.
Write the script to `%USERPROFILE%\.infinity-data-forge\pending-plans\<guid>.sql`.

**Drafting rules:**

1. Prefer `EXEC` of the spec's own add/save SP (e.g. `USP_..._ADD`) so business
   logic runs; fall back to direct `INSERT`s into the spec's tables only when no
   suitable SP exists.
2. Contain **no transaction or error-handling statements** -- the Phase 8
   runner wraps the whole script in its own transaction and alone commits or
   rolls back, so a partial failure leaves nothing behind; a script-level
   CATCH could swallow an error and fake success.
3. End with `SELECT` statements returning the created IDs and key columns, so
   the run reports exactly what was added.

**Validation checklist -- apply to the comment-stripped, string-masked SQL
before Phase 8; ANY hit = refuse and redraft:**

- **Forbidden everywhere:** `DELETE`, `DROP`, `TRUNCATE`,
  `ALTER`, `GRANT`, `DENY`, `REVOKE`, any `CREATE`, `USE`,
  `SELECT ... INTO`, `xp_*`, `sp_*` (incl. `sp_executesql`), `SHUTDOWN`,
  `BACKUP`, `RESTORE`, `DBCC`, `KILL`, `WAITFOR`, `RECONFIGURE`,
  `OPENQUERY`, `OPENROWSET`, `OPENDATASOURCE`, `OPENXML`, `BULK`,
  `BEGIN TRAN`, `COMMIT`, `ROLLBACK`, `SAVE TRAN`,
  `SET IMPLICIT_TRANSACTIONS`, `BEGIN TRY`/`END TRY`/`BEGIN CATCH`/`END CATCH`,
  `SET NOEXEC`/`SET PARSEONLY`/`SET FMTONLY`, dynamic `EXEC(@var)` /
  `EXEC('...')`, `EXEC ... AT <linked server>`, and `ENABLE TRIGGER` /
  `DISABLE TRIGGER`.
- **Forbidden in the script's own statements:** `UPDATE` and `MERGE`. The
  script adds rows and calls the product's procedures; it never rewrites rows
  itself. Updates happen only inside the product's own `USP_*` procedures
  (next rule), where the product decides what a save must refresh.
- **First statement** must be `DECLARE`, `INSERT`, `EXEC`, `SELECT`, or `IF`.
- **Every INSERT / OUTPUT INTO target** must be in the resolved allowlist:
  only established storage targets for this spec (including its `RecordType`
  table and persisted child/storage tables confirmed from the spec), plus any
  explicitly approved related tables recorded in that list. Merely appearing in
  the spec does not make a context, lookup, or other referenced table writable.
  Names starting `@` or `#` (table variables / temp tables) are always allowed;
  cross-database names never are. Fix the allowed-tables list from Phase 2
  BEFORE drafting, and require explicit developer approval for every related
  table not established as a storage target.
  For every permanent INSERT or OUTPUT INTO target, directly or through a
  procedure or trigger, inspect the local database for every enabled DML trigger
  that fires on INSERT, including AFTER and INSTEAD OF triggers. Read each
  definition and recursively vet every reachable procedure and enabled INSERT
  trigger on further permanent write targets, tracking visited objects to avoid
  cycles. Apply the same allowlisted-write and procedure-definition gates
  below to all reachable writes. Refuse creation if trigger metadata or
  definitions cannot be read, or any reachable behavior cannot be resolved and
  vetted (including encrypted definitions or dynamic execution), or violates
  the write scope.
- **Every EXEC target** must match `dbo.USP_*` (or bare `USP_*`) AND be the
  spec's own `primarySp` or one of its `referencedSps`. No system procs, no
  unrelated product procs.
- **Vet each EXEC'd procedure's definition** (fetch with
  `SELECT definition FROM sys.sql_modules WHERE object_id = OBJECT_ID('dbo.USP_X')`
  via `Invoke-ForgeQuery`): it must not contain transaction control
  (`BEGIN TRAN`/`COMMIT`/`ROLLBACK`/`SAVE TRAN`/`SET IMPLICIT_TRANSACTIONS`),
  must not inspect `@@TRANCOUNT`/`XACT_STATE()`, and must not use dynamic
  `EXEC`/`sp_executesql`. Before scanning a procedure or trigger definition,
  isolate its outer `CREATE`/`ALTER [OR ALTER] PROCEDURE`/`TRIGGER` declaration
  through the body-introducing `AS`, respecting comments, strings, and quoted
  identifiers. Exempt only that declaration; scan the entire executable body
  with the complete **Forbidden everywhere** rules above. Any forbidden
  operation in the body, including destructive DDL or trigger state changes,
  means refuse. Enforce the allowlisted write scope in every reachable
  procedure and trigger: reject `DELETE`; accept `INSERT`, `OUTPUT INTO`,
  `UPDATE` and `MERGE` only when every permanent target is in the fixed
  resolved allowlist (the spec's tables, the context record's table, explicitly
  approved related tables) — an `UPDATE` of a table outside it means refuse.
  List every table a reachable procedure updates in the plan's header comment
  and in the run report, so the developer sees which existing rows the product
  refreshed (typically the constituent's WEALTH summary row and totals).
  Resolve
  every permanent target against the current database catalog and accept only
  an actual local user table. Refuse unresolved targets, views, and synonyms;
  never treat the name of a view or synonym as proof that its underlying write
  stays within scope. Apply the same transient target allowance and
  cross-database prohibition as above. Recursively vet
  every procedure reachable through static procedure calls and every enabled
  INSERT / UPDATE trigger on permanent write targets, at every depth, tracking
  visited objects to avoid cycles. Refuse if any reachable procedure or trigger
  is missing, encrypted, has no
  readable definition, uses dynamic execution, or calls a target that cannot be
  resolved and vetted, or violates the write scope.
  A proc that fails this contract would break the allowlisted-write or
  runner-owned-transaction guarantee -- refuse and fall back to direct INSERTs
  or report why creation can't proceed safely.
- **Reporting SELECTs** that read permanent tables must join to a transient
  (`@`/`#`) table holding the created IDs -- so the report can only show
  newly-created rows, never pre-existing data.
- Capture each `EXEC`'s return value and raise on non-zero
  (`EXEC @rc = dbo.USP_X ...; IF @rc <> 0 THROW 50000, 'USP_X failed', 1;`)
  so a soft SP failure can't be mistaken for success.

Example shape:

```sql
DECLARE @ID uniqueidentifier;
DECLARE @rc int;
DECLARE @Created TABLE (ID uniqueidentifier);
EXEC @rc = dbo.USP_VOLUNTEER_ADD @ID = @ID OUTPUT, @CONSTITUENTID = '...';
IF @rc <> 0 THROW 50000, 'USP_VOLUNTEER_ADD failed', 1;
INSERT @Created (ID) VALUES (@ID);

SELECT ID AS CREATEDID FROM @Created;
SELECT v.ID, v.DATEADDED
FROM dbo.VOLUNTEER AS v
INNER JOIN @Created AS c ON c.ID = v.ID;
-- NOTE: no BEGIN TRAN / COMMIT / TRY-CATCH -- the runner wraps the whole
-- script in its own transaction and rolls back automatically on any error.
```

Read the plan file once as bytes, then derive the decoded SQL text and SHA256
from that same byte buffer (for example, with `[IO.File]::ReadAllBytes`,
strict UTF-8 decoding, and SHA256 over the bytes). Display that decoded text
and apply the Phase 6 checklist to that exact text. Record the hash only after
the checklist passes; do not re-read the path for display, validation, or
hashing. Phase 8 refuses to run a script whose current bytes no longer match
this hash. Continue straight to Phases 7-8.

## Phase 7: Environment gate (verified, not re-asked)

The database name was typed and confirmed **once, in Phase 1** and stored as
`database` + `databaseConfirmedAt` + `confirmedServer`/`confirmedDatabase` in
config. Here, just verify:

1. `databaseConfirmedAt` exists in config -- if not, do the Phase 1 confirmation
   now (once), then continue.
2. The target database still equals `confirmedDatabase` (case-sensitive), and
   `confirmedServer` still equals `server` (a changed server or database voids
   the confirmation). Any mismatch or doubt that it is local/dev -> stop.
3. The spec file the plan was built from is unchanged: re-hash it
   (`Get-FileHash`) and compare to the `contentHash` cached in Phase 2, and
   confirm its root `ID` still equals the cached `ownerSpecId`. For a
   form-instance GUID, also confirm the cached external-index `formId` equals
   the requested GUID and is associated with that `ownerSpecId`. Changed ->
   re-resolve before executing.

All pass -> execute immediately. No per-creation approval is needed; the
one-time confirmation and the gates you enforce are the safety net.

## Phase 8: Execute and report (runner-owned transaction, done by you)

Only after the Phase 6 checklist passed in full and Phase 7's gate is green.
Define the runner once per session (reuses `Assert-LocalForgeTarget` from
Phase 4):

```powershell
function Invoke-ForgeCreation {
  param([Parameter(Mandatory)][string]$ScriptPath, [Parameter(Mandatory)][string]$Guid,
        [Parameter(Mandatory)][string]$VettedSha256)   # hash recorded when Phase 6 checklist passed
  $cfg = Assert-LocalForgeTarget
  if (-not $cfg.databaseConfirmedAt -or
      $cfg.confirmedDatabase -cne $cfg.database -or
      $cfg.confirmedServer  -cne $cfg.server) {
    throw "Refusing: one-time database confirmation is missing or void (Phase 1)."
  }
  $g   = [Guid]::Parse($Guid).ToString().ToUpperInvariant()
  # single read: hash and SQL come from the same bytes, no verify-then-reload window
  $bytes = [IO.File]::ReadAllBytes($ScriptPath)
  $hash = [BitConverter]::ToString([Security.Cryptography.SHA256]::Create().ComputeHash($bytes)).Replace('-', '')
  if ($hash -ine $VettedSha256) {
    throw "Refusing: script changed since the Phase 6 checklist passed (hash mismatch)."
  }
  $stream = [IO.MemoryStream]::new($bytes)
  $reader = [IO.StreamReader]::new(
    $stream, [Text.UTF8Encoding]::new($false, $true), $true
  )
  try { $sql = $reader.ReadToEnd() } finally { $reader.Dispose() }
  $audit = "$env:USERPROFILE\.infinity-data-forge\audit.log"
  # fail fast BEFORE any DB work if the audit log can't be written
  [IO.File]::AppendAllText($audit, '')
  $cn = $null
  $tx = $null
  $committing = $false
  $transactionStateMismatch = $false
  $outcome = 'FAILED'
  try {
    $cn = New-Object System.Data.SqlClient.SqlConnection `
      "Data Source=$($cfg.server);Initial Catalog=$($cfg.database);Integrated Security=True;TrustServerCertificate=True"
    $cn.Open()
    Assert-LocalForgeConnection $cn
    $tx = $cn.BeginTransaction()
    $cmd = $cn.CreateCommand(); $cmd.Transaction = $tx
    $cmd.CommandText = $sql; $cmd.CommandTimeout = 120
    $ds = New-Object System.Data.DataSet
    (New-Object System.Data.SqlClient.SqlDataAdapter $cmd).Fill($ds) | Out-Null

    $chk = $cn.CreateCommand(); $chk.Transaction = $tx
    $chk.CommandText = 'SELECT XACT_STATE(), @@TRANCOUNT'
    $r = $chk.ExecuteReader(); [void]$r.Read()
    $state = $r.GetValue(0); $tc = $r.GetValue(1); $r.Close()
    if ($state -ne 1 -or $tc -ne 1) {
      $transactionStateMismatch = $true
      throw "Transaction state tampered (XACT_STATE=$state, TRANCOUNT=$tc)."
    }

    $committing = $true
    $tx.Commit()
    $rows = ($ds.Tables | ForEach-Object { $_.Rows.Count } | Measure-Object -Sum).Sum
    $outcome = "SUCCESS returned $rows row(s)"
    $ds.Tables
  } catch {
    if ($committing -or $transactionStateMismatch) {
      $outcome = "UNKNOWN transaction outcome: $($_.Exception.Message -replace '\s+', ' ') -- verify DB state before retrying"
    } else {
      if ($tx) { try { $tx.Rollback() } catch {} }
      $outcome = "FAILED $($_.Exception.Message -replace '\s+', ' ')"
    }
    throw
  } finally {
    if ($cn) { $cn.Dispose() }
    try {
      "$([DateTime]::UtcNow.ToString('o'))`t$($cfg.database)`t$g`t$ScriptPath`t$hash`t$outcome" |
        Add-Content -Path $audit -Encoding utf8
    } catch {
      if ($outcome -like 'SUCCESS*') {
        Write-Warning "Rows WERE committed ($outcome) but the audit log could not be written: $($_.Exception.Message). Record this attempt manually in $audit."
      } else {
        Write-Warning "Audit log write failed: $($_.Exception.Message)"
      }
    }
  }
}
```

Before retrying either `UNKNOWN` outcome (a failed `Commit()` or a transaction
state mismatch), rerun the Phase 4 existence check against the intended record
and verify whether the planned rows were committed.

Non-negotiable properties of this runner (never "simplify" them away):
- The runner alone owns the transaction -- nothing commits unless the ENTIRE
  batch succeeds; any error rolls everything back.
- The post-run `XACT_STATE()/@@TRANCOUNT` check catches any script or proc
  that tampered with transaction state despite the Phase 6 vetting.
- Every attempt -- success, failure, or unknown -- is appended to `audit.log`,
  including connection/transaction setup failures. Audit writability is probed
  BEFORE any DB work; a post-commit audit-write failure is surfaced as a
  warning that the rows WERE committed -- never reported as if nothing was
  added.
- Never execute SQL that hasn't passed the full Phase 6 checklist in this
  same conversation -- the `$VettedSha256` gate enforces that the file on disk
  is byte-identical to what was vetted -- and never bypass the runner with
  ad-hoc `Invoke-Sqlcmd`/`sqlcmd` writes.

**Report exactly what was done** -- this matters as much as doing it. Tell the
developer:
- which script ran (and show/link the SQL),
- which stored procedures were executed and which tables were written,
- the created record IDs and rows (the runner's returned result sets),
- **the equivalent manual UI creation steps** -- how a person would have created
  the same data by hand (exact functional area, task, form captions, resolved
  from the specs like Phase 5), so the developer can reproduce or extend it
  without SQL,
- then re-run Phase 4 to confirm the data now exists, and point back to the
  Phase 5 UI steps so they can see it in the UI.

On SQL failure BEFORE the commit, report the exact error (the transaction
rolled back, so nothing was added). If `Commit()` itself threw (outcome
`UNKNOWN`), the result is NOT known to have rolled back: say so plainly, and
re-run the Phase 4 existence check to verify the database state before any
retry. One self-correction retry is fine for mechanical errors (wrong column
name, missing parameter); ask the developer before changing values that carry
business meaning. Distinct case: if the audit-log write fails AFTER a
successful commit, the rows WERE created -- report the created IDs as normal,
plus a warning that the attempt must be recorded in `audit.log` manually.

