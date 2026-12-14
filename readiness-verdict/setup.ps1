<#
.SYNOPSIS
  One-shot bootstrap for readiness-verdict: checks (and, where it is safe, fixes) everything Verify-Readiness.ps1 needs.

.DESCRIPTION
  A new team member runs this once from readiness-verdict\ and follows the "Next" lines until every step is ✓.
  It is idempotent: re-running it on a ready machine changes nothing. One line per step:

    ✓ ready        ✗ missing / broken (blocks Verify-Readiness.ps1; exit code 1)        ! note (not blocking)

    .\setup.ps1            check everything and apply the safe fixes (npm ci, copying the two templates)
    .\setup.ps1 -Check     report only; changes nothing on the machine

  What it checks (the same prerequisites Verify-Readiness.ps1's preflight enforces, plus the ones it only warns about):
    1. Node 24 on PATH (nvm for Windows: tells you the `nvm use` line when a v24 is installed but not active).
    2. form-lifecycle-check\ and component-parity-check\ installed (`npm ci` when node_modules or playwright.cmd is missing);
       Google Chrome present — Playwright runs with channel "chrome", nothing is ever downloaded (the corporate
       network blocks Chromium downloads, so `npx playwright install` is never run).
    3. Gopi's Infinity MCP: its better-sqlite3 module (loaded by src\mcp-index.ts) and the spec index
       crm-config.db. A missing index gets the exact run-indexing command printed; it is NOT built here.
    4. ADO_PAT set, and accepted by dev.azure.com (the value is never printed).
    5. local-crm.json (created from local-crm.template.json), its fields, and three live probes: the local
       classic CRM, ng serve (SKY UX dev bundle) and the local BFF (inf-uxbff-svc).
    6. records.json (created from records.template.json) with at least one usable test record.
    7. featureFilter.bypass = true in the SKY UX SPA's skyuxconfig.serve.json (unreleased tabs / sections are
       hidden otherwise). The SPA checkout is sky.spaDir in local-crm.json, else C:\Projects\SkyUX\skyux-spa-infinity.
    8. The readiness-verdict sources and sibling scripts Verify-Readiness.ps1 calls.

  Fixes applied without -Check: `npm ci` in the two runners, copying the two templates. Nothing else is
  written: nvm, the MCP index, PATs, skyuxconfig.serve.json and the local services are described, not touched.

  Exit code: 0 when every step is ✓ or ! · 1 when any step is ✗.
  File rules (same as Verify-Readiness.ps1): UTF-8 with BOM, CRLF, Windows PowerShell 5.1 compatible, every
  npm / node call goes through Invoke-Native.
#>
[CmdletBinding()]
param(
  [switch]$Check
)

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
# Emit UTF-8 so the ✓ ✗ ! markers survive when stdout is redirected (Windows PowerShell defaults to the OEM code page).
try { [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false) } catch { }
try { [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12 } catch { }

$script:fixMode = -not $Check
$script:results = @()

# ── reporting ──────────────────────────────────────────────────────────────
# Every step ends in exactly one of these. $next is the command / edit the person has to make.
function Report([string]$status, [string]$step, [string]$message, [string]$next = '') {
  $mark = switch ($status) { 'ok' { '✓' } 'fail' { '✗' } default { '!' } }
  $color = switch ($status) { 'ok' { 'Green' } 'fail' { 'Red' } default { 'Yellow' } }
  Write-Host ("{0} {1,-16} {2}" -f $mark, $step, $message) -ForegroundColor $color
  if ($next) { Write-Host ("  {0,-16} → {1}" -f '', $next) -ForegroundColor DarkGray }
  $script:results += [pscustomobject]@{ Status = $status; Step = $step; Message = $message; Next = $next }
}
function Ok([string]$step, [string]$message) { Report 'ok' $step $message }
function Bad([string]$step, [string]$message, [string]$next = '') { Report 'fail' $step $message $next }
function Note([string]$step, [string]$message, [string]$next = '') { Report 'warn' $step $message $next }
function Section([string]$title) { Write-Host "`n▶ $title" -ForegroundColor Cyan }

# Runs a native command (node / npm) with stderr merged into the output stream as plain strings.
# Under $ErrorActionPreference = 'Stop', Windows PowerShell 5.1 turns every stderr line of a native
# command into a terminating ErrorRecord — the first npm warning would kill the script and hide the
# real message. Exit codes are still checked by the callers via $LASTEXITCODE.
function Invoke-Native {
  param([Parameter(Mandatory)][string]$Command, [string[]]$Arguments = @())
  $previous = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    & $Command @Arguments 2>&1 | ForEach-Object {
      if ($_ -is [System.Management.Automation.ErrorRecord]) { $_.Exception.Message } else { [string]$_ }
    }
  } finally {
    $ErrorActionPreference = $previous
  }
}

# GET $url; any HTTP status counts as an answer (the local services answer 401 / 302 / 404 before sign-in).
# Certificate errors are ignored (localhost uses self-signed certificates); a timeout is a failure.
function Probe-Url([string]$url, [int]$timeoutMs = 10000) {
  $r = @{ ok = $false; status = 0; error = '' }
  try {
    if ($PSVersionTable.PSVersion.Major -ge 6) {
      $sec = [int][math]::Ceiling($timeoutMs / 1000)
      try {
        $resp = Invoke-WebRequest -Uri $url -Method Get -SkipCertificateCheck -TimeoutSec $sec -UseBasicParsing -ErrorAction Stop
        $r.status = [int]$resp.StatusCode
      } catch {
        if ($_.Exception.Response) { $r.status = [int]$_.Exception.Response.StatusCode } else { throw }
      }
    } else {
      # Local services use self-signed certificates: accept them for this probe only, then put the caller's
      # validation back (this script runs inside the caller's PowerShell process).
      $previousCallback = [Net.ServicePointManager]::ServerCertificateValidationCallback
      [Net.ServicePointManager]::ServerCertificateValidationCallback = { $true }
      try {
        $req = [Net.HttpWebRequest]::Create($url)
        $req.Timeout = $timeoutMs
        $req.ReadWriteTimeout = $timeoutMs
        $req.Method = 'GET'
        try { $resp = $req.GetResponse(); $r.status = [int]$resp.StatusCode; $resp.Close() }
        catch [Net.WebException] { if ($_.Exception.Response) { $r.status = [int]$_.Exception.Response.StatusCode } else { throw } }
      } finally { [Net.ServicePointManager]::ServerCertificateValidationCallback = $previousCallback }
    }
    $r.ok = $true
  } catch { $r.error = $_.Exception.Message }
  return $r
}

# Body of a small text resource (a dev bundle file), '' when it cannot be fetched. Same certificate handling as Probe-Url.
function Get-UrlText([string]$url, [int]$timeoutMs = 20000) {
  try {
    if ($PSVersionTable.PSVersion.Major -ge 6) {
      return [string](Invoke-WebRequest -Uri $url -Method Get -SkipCertificateCheck -TimeoutSec ([int][math]::Ceiling($timeoutMs / 1000)) -UseBasicParsing -ErrorAction Stop).Content
    }
    $previousCallback = [Net.ServicePointManager]::ServerCertificateValidationCallback
    [Net.ServicePointManager]::ServerCertificateValidationCallback = { $true }
    try {
      $req = [Net.HttpWebRequest]::Create($url); $req.Timeout = $timeoutMs; $req.ReadWriteTimeout = $timeoutMs
      $resp = $req.GetResponse(); $sr = New-Object IO.StreamReader($resp.GetResponseStream()); $text = $sr.ReadToEnd(); $sr.Close(); $resp.Close(); return $text
    } finally { [Net.ServicePointManager]::ServerCertificateValidationCallback = $previousCallback }
  } catch { return '' }
}

function Get-NodeVersion {
  if (-not (Get-Command node -ErrorAction SilentlyContinue)) { return '' }
  try { return ([string](Invoke-Native node @('--version') | Select-Object -Last 1)).Trim() } catch { return '' }
}
function Format-Size([long]$bytes) {
  if ($bytes -ge 1GB) { return ('{0:N1} GB' -f ($bytes / 1GB)) }
  if ($bytes -ge 1MB) { return ('{0:N0} MB' -f ($bytes / 1MB)) }
  return ('{0:N0} KB' -f ($bytes / 1KB))
}
$guidPattern = '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'

$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$runner = Join-Path $root 'form-lifecycle-check'
$parity = Join-Path $root 'component-parity-check'
$allowlist = Join-Path $root 'readiness-evidence-poster'
$localCrmFile = Join-Path $PSScriptRoot 'local-crm.json'
$recordsFile = Join-Path $PSScriptRoot 'records.json'
$lockFile = Join-Path (Join-Path $PSScriptRoot 'runs') '.lock'

$modeText = if ($Check) { 'check only — nothing is changed' } else { 'check + safe fixes (npm ci, template copies)' }
Write-Host "readiness-verdict setup · $modeText · PowerShell $($PSVersionTable.PSVersion) · $PSScriptRoot" -ForegroundColor Cyan

# 0. Version ───────────────────────────────────────────────────────────────
# The version is the git tag (v1.0.0, or v1.0.0-3-g<sha> for commits after it). A tool-gap report quotes this line.
# The update check only fetches (read-only); the pull is the person's, because a run may be using the checkout.
Section '0. Version (quote this line when reporting a tool gap)'
$git = Get-Command git -ErrorAction SilentlyContinue
if (-not $git) { Note 'Version' 'git is not on PATH — the version and update check are skipped' }
elseif (-not (Test-Path (Join-Path $root '.git'))) { Note 'Version' "$root is not a git checkout — updates arrive only with a fresh clone" 'git clone <repo> and run setup there' }
else {
  $version = (& git -C $root describe --tags --always --dirty 2>$null | Select-Object -First 1)
  $branch = (& git -C $root rev-parse --abbrev-ref HEAD 2>$null | Select-Object -First 1)
  $fetchOk = $false
  try { & git -C $root -c credential.interactive=never fetch --quiet origin main 2>$null; $fetchOk = ($LASTEXITCODE -eq 0) } catch { }
  if (-not $fetchOk) { Note 'Version' "$version on $branch · could not reach origin to check for updates (offline, or sign in to git once)" }
  else {
    $behind = 0
    try { $behind = [int](& git -C $root rev-list --count "HEAD..origin/main" 2>$null | Select-Object -First 1) } catch { }
    if ($behind -gt 0) { Note 'Version' "$version on $branch · origin/main is $behind commit(s) ahead — a newer version is available" "cd $root; git pull   (when no run is active), then re-run setup" }
    else { Ok 'Version' "$version on $branch · nothing newer on origin/main" }
  }
}

# A running Verify-Readiness holds runs\.lock with its PID. Only informational here; the lock is never touched.
if (Test-Path $lockFile) {
  $owner = [string](Get-Content $lockFile -ErrorAction SilentlyContinue | Select-Object -First 1)
  $ownerPid = 0
  if ($owner -match '^\s*(\d+)\s*$') { $ownerPid = [int]$matches[1] }
  if ($ownerPid -and (Get-Process -Id $ownerPid -ErrorAction SilentlyContinue)) {
    Note 'Run lock' "a Verify-Readiness.ps1 is active right now (PID $ownerPid) — wait for it before starting another; setup does not touch runs\.lock"
  }
}

# 1. Node 24 ────────────────────────────────────────────────────────────────
Section '1. Node 24 (the Infinity MCP and its better-sqlite3 build need it)'
$nodeVersion = Get-NodeVersion
$nodeIs24 = $nodeVersion -match '^v(2[4-9]|[3-9]\d)\.'
$nvmHome = $env:NVM_HOME
if (-not $nvmHome) { $nvmCmd = Get-Command nvm -ErrorAction SilentlyContinue; if ($nvmCmd) { $nvmHome = Split-Path $nvmCmd.Source -Parent } }
if (-not $nvmHome -and (Test-Path 'C:\nvm\nvm.exe')) { $nvmHome = 'C:\nvm' }
$nvm24 = $null
if ($nvmHome -and (Test-Path $nvmHome)) {
  $nvm24 = Get-ChildItem $nvmHome -Directory -Filter 'v24.*' -ErrorAction SilentlyContinue |
    Where-Object { Test-Path (Join-Path $_.FullName 'node.exe') } |
    Sort-Object { [version]($_.Name.TrimStart('v')) } -Descending | Select-Object -First 1
}
if ($nodeIs24) {
  Ok 'Node' "$nodeVersion — $((Get-Command node).Source)"
} elseif ($nvm24) {
  $nvmVersion = $nvm24.Name.TrimStart('v')
  # The rest of this setup runs with the nvm Node 24 so the npm ci / better-sqlite3 checks are meaningful. This
  # script runs inside the caller's PowerShell process, so the original PATH is put back before every exit.
  # `nvm use` is deliberately not run here: it switches node machine-wide (every open shell, ng serve, a
  # Verify-Readiness that may be in progress) and asks for elevation on most machines.
  if (-not $script:callerPath) { $script:callerPath = $env:PATH }
  $env:PATH = $nvm24.FullName + ';' + $env:PATH
  $shown = if ($nodeVersion) { "node $nodeVersion is active on PATH" } else { 'no node on PATH' }
  # Not blocking: setup.ps1, Verify-Readiness.ps1 and Verify-Feature.ps1 all put this nvm Node 24 first on their own PATH.
  Note 'Node' "$shown — v$nvmVersion is installed in nvm ($nvmHome) and the scripts use it for their own process; make it the default when you want it in every shell" "nvm use $nvmVersion   (machine-wide; or for one shell:  `$env:PATH = '$($nvm24.FullName);' + `$env:PATH)"
} elseif ($nvmHome -and (Test-Path $nvmHome)) {
  $shown = if ($nodeVersion) { "node $nodeVersion is active" } else { 'no node on PATH' }
  Bad 'Node' "$shown and nvm ($nvmHome) has no Node 24 installed" 'nvm install 24.19.0; nvm use 24.19.0'
} else {
  $shown = if ($nodeVersion) { "node $nodeVersion is active" } else { 'no node on PATH' }
  Bad 'Node' "$shown and nvm for Windows is not installed — Node 24 is required" 'install nvm-windows (https://github.com/coreybutler/nvm-windows/releases, nvm-setup.exe), then: nvm install 24.19.0; nvm use 24.19.0'
}
$nodeVersion = Get-NodeVersion

# 2. Runners installed + Google Chrome ──────────────────────────────────────
Section '2. form-lifecycle-check / component-parity-check installed (npm ci) · Google Chrome for Playwright'
$npmCmd = Get-Command npm -ErrorAction SilentlyContinue
foreach ($dir in @($runner, $parity)) {
  $name = Split-Path $dir -Leaf
  $pw = Join-Path $dir 'node_modules\.bin\playwright.cmd'
  $installed = (Test-Path (Join-Path $dir 'node_modules')) -and (Test-Path $pw)
  if ($name -eq 'form-lifecycle-check') { $installed = $installed -and (Test-Path (Join-Path $dir 'node_modules\.bin\tsx.cmd')) }
  if ($installed) { Ok $name "installed ($dir\node_modules)"; continue }
  if (-not (Test-Path (Join-Path $dir 'package.json'))) { Bad $name "folder or package.json missing at $dir — is the repo checkout complete?"; continue }
  if ($Check) { Bad $name 'node_modules (playwright.cmd) missing' "cd $dir; npm ci   (or run setup.ps1 without -Check)"; continue }
  if (-not $npmCmd) { Bad $name 'node_modules missing and npm is not on PATH (fix the Node step first)' "cd $dir; npm ci"; continue }
  Write-Host "  installing $name (npm ci, no browser download — Playwright uses the installed Chrome) …"
  Push-Location $dir
  try { Invoke-Native npm @('ci', '--no-audit', '--no-fund') | ForEach-Object { "    $_" } | Out-Host; $ciExit = $LASTEXITCODE } finally { Pop-Location }
  if ($ciExit -eq 0 -and (Test-Path $pw)) { Ok $name "installed by npm ci ($dir\node_modules)" }
  else { Bad $name "npm ci failed (exit $ciExit) — see the lines above" "cd $dir; npm ci" }
}

$chrome = $null
foreach ($key in @('HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe', 'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe')) {
  try { $p = (Get-ItemProperty $key -ErrorAction Stop).'(default)'; if ($p -and (Test-Path $p)) { $chrome = $p; break } } catch { }
}
if (-not $chrome) {
  foreach ($p in @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe", "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe")) {
    if ($p -and (Test-Path $p)) { $chrome = $p; break }
  }
}
if ($chrome) { Ok 'Google Chrome' "$chrome (Playwright channel ""chrome""; Chromium is never downloaded)" }
else { Bad 'Google Chrome' 'not found — both runners launch Playwright with channel "chrome" (Chromium downloads are blocked on the corporate network)' 'install Google Chrome from the Software Center, or set PW_CHANNEL=msedge in the shell that runs Verify-Readiness.ps1' }

# 3. Infinity MCP: better-sqlite3 + the spec index ─────────────────────────
Section '3. Infinity MCP (@skyux-ai/bbcrm-mcp → infinity-mcp-server): better-sqlite3 + crm-config.db'
# Same lookup order as src\mcp-index.ts (mcpDirCandidates / indexDirCandidates).
$mcpDirs = @()
if ($env:INFINITY_MCP_DIR) { $mcpDirs += $env:INFINITY_MCP_DIR }
$mcpDirs += @((Join-Path $env:USERPROFILE '.infinity-mcp-server'), (Join-Path $env:USERPROFILE '.skyux-mcp-server'), 'C:\Projects\infinity-mcp-server')
$mcpDir = $mcpDirs | Where-Object { Test-Path (Join-Path $_ 'node_modules\better-sqlite3\package.json') } | Select-Object -First 1
$mcpSource = $null   # a source checkout (has scripts\run-indexing.ps1): needed only to build the index
foreach ($d in @($env:INFINITY_MCP_DIR, 'C:\Projects\infinity-mcp-server')) {
  if ($d -and (Test-Path (Join-Path $d 'scripts\run-indexing.ps1'))) { $mcpSource = $d; break }
}
$mcpInstallHint = 'git clone https://github.com/Blackbaud-VeeraVenkataGopiSure/infinity-mcp-server.git C:\Projects\infinity-mcp-server; cd C:\Projects\infinity-mcp-server; npm install; npm run build; pwsh -NoProfile -File .\scripts\install-mcp-server.ps1'
if ($mcpDir) {
  $moduleDir = Join-Path $mcpDir 'node_modules\better-sqlite3'
  if (Get-Command node -ErrorAction SilentlyContinue) {
    # The native module is built for one Node ABI; loading it is the only reliable check.
    $loadOut = @(Invoke-Native node @('-e', "require(process.argv[1]);console.log('loaded')", $moduleDir))
    if ($LASTEXITCODE -eq 0 -and ($loadOut -contains 'loaded')) { Ok 'better-sqlite3' "loads under node $nodeVersion — $moduleDir" }
    else {
      $why = ($loadOut | Where-Object { $_ -match 'NODE_MODULE_VERSION|Error|not found' } | Select-Object -First 1)
      Bad 'better-sqlite3' "found at $moduleDir but does not load under node $nodeVersion ($why)" "run with Node 24 (nvm use 24.19.0); if it still fails: cd $mcpDir; npm ci --omit=dev --ignore-scripts"
    }
  } else { Bad 'better-sqlite3' "found at $moduleDir but no node on PATH to test it (fix the Node step first)" }
} else {
  Bad 'better-sqlite3' "no node_modules\better-sqlite3 under INFINITY_MCP_DIR, %USERPROFILE%\.infinity-mcp-server, .skyux-mcp-server or C:\Projects\infinity-mcp-server — install the Infinity MCP (Node 24 + pwsh 7)" $mcpInstallHint
}

$indexDirs = @()
if ($env:INFINITY_INDEX_DIR) { $indexDirs += $env:INFINITY_INDEX_DIR }
$indexDirs += @((Join-Path $env:USERPROFILE '.infinity-crm-index'), (Join-Path $env:USERPROFILE '.skyux-crm-index'))
$indexDb = $indexDirs | ForEach-Object { Join-Path $_ 'crm-config.db' } | Where-Object { Test-Path $_ } | Select-Object -First 1
$specRoot = if ($env:CRM_SPEC_ROOT) { ($env:CRM_SPEC_ROOT -split ';')[0].Trim() } else { 'C:\Projects\Infinity\DEV\MAIN' }
if ($indexDb) {
  $dbItem = Get-Item $indexDb
  Ok 'MCP index' "$indexDb ($(Format-Size $dbItem.Length), written $($dbItem.LastWriteTime.ToString('yyyy-MM-dd HH:mm')))"
  # Both spec repos must be indexed (person's requirement 2026-12-14): the Infinity checkout AND the Products
  # (platform catalog) checkout — stories whose specs live in Products (e.g. Attribute Categories) exit 4 otherwise.
  if ($mcpDir) {
    $repoListJs = Join-Path $env:TEMP 'setup-index-repos.js'
    @(
      "const Database = require(String.raw``$(Join-Path $mcpDir 'node_modules\better-sqlite3')``);"
      "const db = new Database(String.raw``$indexDb``, { readonly: true });"
      "try { console.log(JSON.stringify(db.prepare('SELECT repo_id, repo_path, last_indexed FROM repos').all())); } catch { console.log('[]'); }"
    ) | Set-Content $repoListJs -Encoding utf8
    $repoJson = Invoke-Native node @($repoListJs) 2>$null
    Remove-Item $repoListJs -Force -ErrorAction SilentlyContinue
    $repos = @()
    try { $repos = @("$repoJson" | ConvertFrom-Json) } catch { }
    foreach ($r in $repos) {
      if (Test-Path $r.repo_path) { Ok "  repo $($r.repo_id)" "$($r.repo_path) (last indexed $(([datetime]$r.last_indexed).ToString('yyyy-MM-dd')))" }
      else { Note "  repo $($r.repo_id)" "indexed from $($r.repo_path), but that path no longer exists — resolve.ts cannot read its spec files from disk" "restore the checkout at $($r.repo_path), or re-index it from its new location" }
    }
    foreach ($required in @('infinity', 'products')) {
      if (-not ($repos | Where-Object { $_.repo_id -ieq $required })) {
        Bad "  repo $required" "the index has no '$required' repo — stories whose specs live there resolve to exit 4 (GUID not in the index)" "index it once: ask the agent to run the infinity-mcp-server 'index_knowledge_base' tool with repoId '$required' and repoPath '<the $required checkout, e.g. C:\BBCRM\$(if ($required -eq 'infinity') { 'Infinity' } else { 'Products' })>' (background=true)"
      }
    }
  }
} else {
  $src = if ($mcpSource) { $mcpSource } else { 'C:\Projects\infinity-mcp-server' }
  $buildFirst = ''
  if (-not $mcpSource) { $buildFirst = "$mcpInstallHint; " }
  elseif (-not (Test-Path (Join-Path $mcpSource 'dist\cli.js'))) { $buildFirst = "cd $mcpSource; npm install; npm run build; " }
  $indexCmd = "${buildFirst}pwsh -NoProfile -File $src\scripts\run-indexing.ps1 -RepoPath '$specRoot' -Clean"
  Bad 'MCP index' "crm-config.db not found in INFINITY_INDEX_DIR, %USERPROFILE%\.infinity-crm-index or .skyux-crm-index — build it once from the Infinity checkout (the first full index of DEV\MAIN takes a long time — the database ends up around 1 GB; run it and get a coffee). It writes %USERPROFILE%\.infinity-crm-index\crm-config.db; run-indexing.ps1 needs PowerShell 7 (pwsh) and Node 24" $indexCmd
}
if (Test-Path $specRoot) { Ok 'Infinity specs' "$specRoot (resolve.ts prefers each indexed repo's own path and falls back to this; the generators walk every root of the ';'-separated CRM_SPEC_ROOT list)" }
else { Note 'Infinity specs' "no Infinity checkout at $specRoot — resolve.ts falls back to the index's repo paths, but generating a form-lifecycle-check config for a new story needs the spec XML" "get the Infinity DEV\MAIN checkout, or set CRM_SPEC_ROOT to where it is (';'-separated when several spec repos exist, e.g. Infinity;Products)" }
if (-not (Get-Command pwsh -ErrorAction SilentlyContinue)) { Note 'PowerShell 7' 'pwsh is not on PATH — only needed for the MCP scripts (run-indexing.ps1, install-mcp-server.ps1)' 'winget install Microsoft.PowerShell' }

# 4. ADO_PAT ───────────────────────────────────────────────────────────────
Section '4. ADO_PAT (Azure DevOps personal access token; the value is never printed)'
$adoOrg = if ($env:ADO_ORG) { $env:ADO_ORG } else { 'blackbaud' }
$patHint = "https://dev.azure.com/$adoOrg/_usersSettings/tokens → New Token → scope Work Items: Read (Read & Write when you will -Post) → then `$env:ADO_PAT = '<token>' in the shell that runs Verify-Readiness.ps1, or [Environment]::SetEnvironmentVariable('ADO_PAT', '<token>', 'User') to keep it"
if (-not $env:ADO_PAT) {
  Bad 'ADO_PAT' 'not set — resolve.ts reads the story from ADO with it; post.ts writes the comment with it' $patHint
} else {
  $auth = 'Basic ' + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(':' + $env:ADO_PAT))
  $adoStatus = 0; $adoError = ''
  try {
    $resp = Invoke-WebRequest -Uri "https://dev.azure.com/$adoOrg/_apis/projects?api-version=7.1&`$top=1" -Headers @{ Authorization = $auth; Accept = 'application/json' } -TimeoutSec 15 -UseBasicParsing -ErrorAction Stop
    $adoStatus = [int]$resp.StatusCode
  } catch {
    if ($_.Exception.Response) { try { $adoStatus = [int]$_.Exception.Response.StatusCode } catch { $adoStatus = 0 } }
    $adoError = $_.Exception.Message
  }
  if ($adoStatus -eq 200) {
    Ok 'ADO_PAT' "set and accepted by dev.azure.com/$adoOrg (Work Items: Read verified)"
    # Write scope (what -Post needs), probed WITHOUT writing: a JSON Patch "test" operation on the newest work item
    # of the project only compares its revision and changes nothing, yet needs vso.work_write — a Read-only PAT gets 403.
    $adoProject = if ($env:ADO_PROJECT) { $env:ADO_PROJECT } else { 'Products' }
    $writeStatus = 0; $writeError = ''
    try {
      $wiql = Invoke-RestMethod -Uri "https://dev.azure.com/$adoOrg/$adoProject/_apis/wit/wiql?api-version=7.1&`$top=1" -Method Post -Headers @{ Authorization = $auth } -ContentType 'application/json' -Body '{"query":"SELECT [System.Id] FROM WorkItems ORDER BY [System.ChangedDate] DESC"}' -TimeoutSec 15 -ErrorAction Stop
      $probeId = [int]$wiql.workItems[0].id
      $item = Invoke-RestMethod -Uri "https://dev.azure.com/$adoOrg/_apis/wit/workitems/${probeId}?fields=System.Rev&api-version=7.1" -Headers @{ Authorization = $auth } -TimeoutSec 15 -ErrorAction Stop
      $patch = ConvertTo-Json -Depth 3 -InputObject @(@{ op = 'test'; path = '/rev'; value = [int]$item.rev })
      try {
        $resp = Invoke-WebRequest -Uri "https://dev.azure.com/$adoOrg/_apis/wit/workitems/${probeId}?api-version=7.1" -Method Patch -Headers @{ Authorization = $auth } -ContentType 'application/json-patch+json' -Body $patch -TimeoutSec 15 -UseBasicParsing -ErrorAction Stop
        $writeStatus = [int]$resp.StatusCode
      } catch { if ($_.Exception.Response) { try { $writeStatus = [int]$_.Exception.Response.StatusCode } catch { } }; $writeError = $_.Exception.Message }
    } catch { $writeError = $_.Exception.Message }
    if ($writeStatus -eq 200) { Ok 'ADO_PAT write' "Work Items: Read & Write verified on work item $probeId (a no-op revision test; nothing was changed) — -Post will work" }
    elseif ($writeStatus -in @(401, 403)) { Note 'ADO_PAT write' "the PAT is Read-only (HTTP $writeStatus on a no-op write test) — verifying stories works, -Post will be refused" "create a PAT with scope Work Items: Read & Write at https://dev.azure.com/$adoOrg/_usersSettings/tokens and set ADO_PAT to it" }
    else { Note 'ADO_PAT write' "could not probe the write scope ($writeError)" 'Verify-Readiness.ps1 -Post checks it again on the story itself before running' }
  }
  elseif ($adoStatus -in @(401, 203)) { Bad 'ADO_PAT' "set but rejected by dev.azure.com/$adoOrg (HTTP $adoStatus — expired, revoked or wrong organization)" $patHint }
  else { Note 'ADO_PAT' "set, but could not be validated against dev.azure.com ($adoError)" 'check the network / proxy; Verify-Readiness.ps1 will tell you if ADO refuses the token' }
}

# 5. local-crm.json + the three local services ────────────────────────────
Section '5. local-crm.json (LOCAL classic CRM, SKY UX dev mode, local BFF) + live probes'
$crm = $null
if (-not (Test-Path $localCrmFile)) {
  $template = Join-Path $PSScriptRoot 'local-crm.template.json'
  if ($Check) { Bad 'local-crm.json' 'missing' "Copy-Item $template $localCrmFile   (or run setup.ps1 without -Check); then review every value" }
  elseif (-not (Test-Path $template)) { Bad 'local-crm.json' 'missing, and local-crm.template.json is missing too — the checkout is incomplete' }
  else {
    Copy-Item $template $localCrmFile
    Note 'local-crm.json' "created from local-crm.template.json — review it: classic.baseUrl / databaseName must be YOUR local CRM, sky.envId the envid= of a working SKY URL" "notepad $localCrmFile"
  }
}
if (Test-Path $localCrmFile) {
  try { $crm = Get-Content $localCrmFile -Raw -Encoding UTF8 | ConvertFrom-Json } catch { Bad 'local-crm.json' "is not valid JSON: $($_.Exception.Message)" "fix $localCrmFile (compare with local-crm.template.json)" }
}
if ($crm) {
  $problems = @()
  $classicUrl = ([string]$crm.classic.baseUrl).TrimEnd('/')
  $classicHost = ''
  if (-not $classicUrl) { $problems += 'classic.baseUrl is empty' }
  else {
    try { $classicHost = ([Uri]$classicUrl).Host } catch { $problems += "classic.baseUrl '$classicUrl' is not a URL" }
    if ($classicHost -and ($classicHost -notin @('localhost', '127.0.0.1'))) { $problems += "classic.baseUrl host is '$classicHost' — Verify-Readiness.ps1 refuses anything but https://localhost/... (the lifecycle writes marker rows; local CRM only)" }
    if ($classicUrl -notmatch '^https://') { $problems += "classic.baseUrl must be https://localhost/... (is '$classicUrl')" }
  }
  if (-not $crm.classic.databaseName) { $problems += 'classic.databaseName is empty (local CRM: BBInfinity)' }
  if (-not $crm.sky.hostUrl) { $problems += 'sky.hostUrl is empty (https://app.blackbaud.com/infinity/ecrm)' }
  if (-not $crm.sky.envId) { $problems += 'sky.envId is empty (copy envid= from a working SKY URL)' }
  if (-not $crm.sky.localUrl -and -not $crm.sky.devModeUrl) { $problems += 'sky.localUrl is empty (ng serve, https://localhost:4200/infinity/)' }
  if (-not $crm.sky.bffUrl) { $problems += 'sky.bffUrl is empty (local inf-uxbff-svc, https://localhost:5237/)' }
  if ($problems.Count) { Bad 'local-crm.json' ($problems -join ' · ') "edit $localCrmFile" }
  else { Ok 'local-crm.json' "classic $classicUrl ($($crm.classic.databaseName)) · SKY $($crm.sky.hostUrl) envid=$($crm.sky.envId) · local $($crm.sky.localUrl) · BFF $($crm.sky.bffUrl)" }

  # Classic: IIS + the CRM app pool. A cold app pool can take a minute to answer; any status (401 before sign-in) is fine.
  if ($classicUrl -and $crm.classic.databaseName) {
    $classicPage = "$classicUrl/webui/webshellpage.aspx?databaseName=$($crm.classic.databaseName)"
    $p = Probe-Url $classicPage 60000
    if ($p.ok) { Ok 'Classic CRM' "$classicPage answers (HTTP $($p.status))" }
    else { Bad 'Classic CRM' "$classicPage does not answer ($($p.error))" 'start the local CRM site in IIS (the MAIN application and its app pool) and check the database name' }
  }
  # ng serve: sky-dev-url.ts needs polyfills.js / vendor.js / main.js / styles.css under localUrl (dev builds use un-hashed names).
  if ($crm.sky.devModeUrl) { Note 'ng serve' "sky.devModeUrl is set — used as-is, ng serve is not probed ($($crm.sky.devModeUrl))" }
  elseif ($crm.sky.localUrl) {
    $localUrl = [string]$crm.sky.localUrl
    if (-not $localUrl.EndsWith('/')) { $localUrl += '/' }
    $spaDirHint = if ($crm.sky.spaDir) { [string]$crm.sky.spaDir } else { 'C:\Projects\SkyUX\skyux-spa-infinity' }
    $p = Probe-Url $localUrl 10000
    if ($p.ok -and $p.status -eq 200) {
      $m = Probe-Url ($localUrl + 'main.js') 10000
      if ($m.ok -and $m.status -eq 200) {
        # A served bundle is not always a working one: after an npm install under a running ng serve the dev server
        # keeps answering but compiles with errors (the browser then shows "Compiled with problems" and every run
        # fails). Webpack then stubs the failed modules with "Module build failed" / "Module not found" text.
        # The app itself may live in main.js + vendor.js (classic layout) or in a lazy chunk main.ts imports
        # (module federation: main.ts only does import('./bootstrap'), vendor.js holds the dev-server client, and
        # the app with its ./src modules sits in src_bootstrap_ts.js) — so the chunk main.js points to is judged.
        $errorMarks = @('Module build failed', 'Module not found: Error', "Can't resolve", 'Compiled with problems')
        $mainText = Get-UrlText ($localUrl + 'main.js') 30000
        $srcCount = ([regex]::Matches($mainText, '!\*\*\* \./src/')).Count
        $lazy = @([regex]::Matches($mainText, '__webpack_require__\.e\("(src_[A-Za-z0-9_-]+)"\)') | ForEach-Object { $_.Groups[1].Value } | Select-Object -Unique)
        $judged = 'main.js'; $appText = $mainText
        if ($srcCount -le 2 -and $lazy.Count -gt 0) { $judged = "$($lazy[0]).js"; $appText = Get-UrlText ($localUrl + $judged) 30000; $srcCount = ([regex]::Matches($appText, '!\*\*\* \./src/')).Count }
        $broken = @($errorMarks | Where-Object { $mainText.Contains($_) -or $appText.Contains($_) } | Select-Object -First 1)
        $restart = "close that ng serve window and start it again: Start-Process powershell -ArgumentList '-NoExit','-Command','Set-Location ''$spaDirHint''; npx ng serve --port $(([Uri]$localUrl).Port)'"
        if ($mainText.Length -eq 0) { Note 'ng serve' "$localUrl serves main.js but its text could not be read — if runs show 'Compiled with problems', restart ng serve" }
        elseif ($broken.Count -gt 0) { Bad 'ng serve' "$localUrl serves a bundle that compiled with errors ('$($broken[0])' in $judged) — typical after an npm install in $spaDirHint while ng serve ran" $restart }
        elseif ($appText.Length -eq 0) { Bad 'ng serve' "$localUrl serves main.js, but the app chunk it loads ($judged) is not served — the dev server compiled with errors or is still compiling" "wait for 'Compiled successfully' and re-run setup.ps1 -Check; if it stays, $restart" }
        elseif ($srcCount -lt 5) { Bad 'ng serve' "$localUrl serves a stub bundle ($judged carries $srcCount ./src module(s), $($appText.Length) bytes) — the dev server compiled with errors" $restart }
        else { Ok 'ng serve' "$localUrl serves the SKY UX dev bundle (HTTP 200, $judged carries $srcCount ./src modules, $([int]($appText.Length / 1KB)) KB)" }
      }
      else { Note 'ng serve' "$localUrl answers but main.js is not served yet (HTTP $($m.status) $($m.error)) — ng serve is probably still compiling" 'wait for "Compiled successfully", then re-run setup.ps1 -Check' }
    } else {
      $detail = if ($p.ok) { "HTTP $($p.status)" } else { $p.error }
      # The template says 4200, but ng serve moves to the next free port when 4200 is taken (another SPA on the
      # machine). Look for a dev bundle on the neighbouring ports before declaring it down; in fix mode the found
      # URL is written back to local-crm.json so every later run and Verify-Readiness.ps1 use it.
      $found = $null
      try { $basePort = [int]([Uri]$localUrl).Port } catch { $basePort = 4200 }
      $pathPart = ([Uri]$localUrl).AbsolutePath
      foreach ($port in (($basePort + 1)..($basePort + 9) + @(4200))) {
        if ($port -eq $basePort) { continue }
        $candidate = "https://localhost:$port$pathPart"
        $m = Probe-Url ($candidate + 'main.js') 4000
        if ($m.ok -and $m.status -eq 200) { $found = $candidate; break }
      }
      if ($found -and -not $Check) {
        $crm.sky.localUrl = $found
        # No BOM: the TypeScript readers of this file (sky-dev-url.ts, resolve.ts) parse it as JSON.
        [IO.File]::WriteAllText($localCrmFile, (($crm | ConvertTo-Json -Depth 5) -replace "`r?`n", "`r`n") + "`r`n", [Text.UTF8Encoding]::new($false))
        Ok 'ng serve' "$localUrl does not answer, but the SKY UX dev bundle is served at $found — local-crm.json sky.localUrl updated to it"
      } elseif ($found) {
        Note 'ng serve' "$localUrl does not answer, but the SKY UX dev bundle is served at $found" "set sky.localUrl to $found in $localCrmFile (or run setup.ps1 without -Check)"
      } else {
        $port = $basePort
        Bad 'ng serve' "$localUrl does not answer with 200 ($detail) and no dev bundle on ports $basePort-$($basePort + 9)" "start it in its own window and leave it running:  Start-Process powershell -ArgumentList '-NoExit','-Command','cd $spaDirHint; npx ng serve --port $port'   (Node 24; first compile takes a few minutes, then re-run setup.ps1 -Check)"
      }
    }
  }
  # BFF: the dev-mode bundle sends every CRM call there; a hung BFF shows as "The specified page could not be loaded."
  if ($crm.sky.bffUrl) {
    $p = Probe-Url ([string]$crm.sky.bffUrl) 10000
    if ($p.ok) { Ok 'Local BFF' "$($crm.sky.bffUrl) answers (HTTP $($p.status))" }
    else {
      $bffDirHint = if ($crm.sky.bffDir) { [string]$crm.sky.bffDir } else { 'C:\Projects\SkyUX\inf-uxbff-svc' }
      Bad 'Local BFF' "$($crm.sky.bffUrl) does not answer within 10 s ($($p.error)) — the SKY bundle sends its CRM calls there" "start it in its own window, without a debugger, and leave it running:  Start-Process powershell -ArgumentList '-NoExit','-Command','cd $bffDirHint; dotnet run --project src\Blackbaud.Infinity.UX.BackendForFrontendService\Blackbaud.Infinity.UX.BackendForFrontendService.csproj --launch-profile Console'   (then re-run setup.ps1 -Check)"
    }
  }
}

# 6. records.json ──────────────────────────────────────────────────────────
Section '6. records.json (one LOCAL test record per page id)'
if (-not (Test-Path $recordsFile)) {
  $template = Join-Path $PSScriptRoot 'records.template.json'
  if ($Check) { Bad 'records.json' 'missing' "Copy-Item $template $recordsFile   (or run setup.ps1 without -Check)" }
  elseif (-not (Test-Path $template)) { Bad 'records.json' 'missing, and records.template.json is missing too — the checkout is incomplete' }
  else { Copy-Item $template $recordsFile; Write-Host "  created records.json from records.template.json" }
}
if (Test-Path $recordsFile) {
  try {
    $records = Get-Content $recordsFile -Raw -Encoding UTF8 | ConvertFrom-Json
    $usable = @()
    foreach ($prop in $records.PSObject.Properties) {
      if ($prop.Name -notmatch $guidPattern) { continue }
      $id = [string]$prop.Value.id
      if ($id -match $guidPattern -and $id -ne '00000000-0000-0000-0000-000000000000') { $usable += $prop.Name }
    }
    if ($usable.Count -gt 0) { Ok 'records.json' "$($usable.Count) usable test record(s) (page ids: $($usable -join ', '))" }
    else { Note 'records.json' 'holds no usable record yet (only the all-zero placeholder). Every page a story lives on needs one entry: key = the page id, value = { id: a record on the LOCAL database that page opens for, label }. Verify-Readiness.ps1 exits 3 and prints the exact page id to add when a story needs one' "run .\Verify-Readiness.ps1 -Story <id> once; it prints 'add an entry for page <id> (<caption>) to records.json'" }
  } catch { Bad 'records.json' "is not valid JSON: $($_.Exception.Message)" "fix $recordsFile (compare with records.template.json)" }
}

# 7. SKY UX feature filter ─────────────────────────────────────────────────
Section '7. SKY UX SPA: featureFilter.bypass (unreleased tabs / sections stay hidden without it)'
$spaDir = if ($crm -and $crm.sky.spaDir) { [string]$crm.sky.spaDir } else { 'C:\Projects\SkyUX\skyux-spa-infinity' }
$serveCfg = Join-Path $spaDir 'skyuxconfig.serve.json'
$bypassLine = '"featureFilter": { "bypass": true }   (under "appSettings"), then restart ng serve'
if (-not (Test-Path $spaDir)) {
  Note 'featureFilter' "no SKY UX SPA checkout at $spaDir (ng serve runs from it)" 'clone skyux-spa-infinity there, or add "spaDir": "<path>" to the sky block of local-crm.json'
} elseif (-not (Test-Path $serveCfg)) {
  Note 'featureFilter' "$serveCfg is missing — ng serve has no local settings" "Copy-Item $spaDir\skyuxconfig.serve.template.json $serveCfg and set $bypassLine"
} else {
  try {
    $serve = Get-Content $serveCfg -Raw -Encoding UTF8 | ConvertFrom-Json
    $bypass = $null
    if ($serve.appSettings -and $serve.appSettings.featureFilter) { $bypass = $serve.appSettings.featureFilter.bypass }
    if ($bypass -eq $true) { Ok 'featureFilter' "bypass = true in $serveCfg" }
    else { Note 'featureFilter' "appSettings.featureFilter.bypass is not true in $serveCfg — section / tab stories whose component is not released yet render 'Under construction' or no tab at all" "edit ${serveCfg}: $bypassLine" }
    $bffCfg = $null
    if ($serve.appSettings -and $serve.appSettings.serviceClients -and $serve.appSettings.serviceClients.'inf-uxbff') { $bffCfg = [string]$serve.appSettings.serviceClients.'inf-uxbff'.audienceBaseUrl }
    if ($crm -and $crm.sky.bffUrl -and $bffCfg -and ($bffCfg.TrimEnd('/') -ne ([string]$crm.sky.bffUrl).TrimEnd('/'))) {
      Note 'featureFilter' "the SPA sends CRM calls to $bffCfg (serviceClients.inf-uxbff) but local-crm.json probes sky.bffUrl $($crm.sky.bffUrl)" 'make the two match'
    }
  } catch { Note 'featureFilter' "$serveCfg is not valid JSON ($($_.Exception.Message))" "fix it and make sure it has $bypassLine" }
}

# 8. Sources ───────────────────────────────────────────────────────────────
Section '8. readiness-verdict sources and the sibling scripts Verify-Readiness.ps1 calls'
$required = @(
  (Join-Path $PSScriptRoot 'Verify-Readiness.ps1'),
  (Join-Path $PSScriptRoot 'verify-policy.json'),
  (Join-Path $PSScriptRoot 'src\resolve.ts'),
  (Join-Path $PSScriptRoot 'src\verify.ts'),
  (Join-Path $PSScriptRoot 'src\post.ts'),
  (Join-Path $PSScriptRoot 'src\ado.ts'),
  (Join-Path $PSScriptRoot 'src\mcp-index.ts'),
  (Join-Path $allowlist 'src\sky-dev-url.ts'),
  (Join-Path $runner 'Run-FormLifecycle.ps1'),
  (Join-Path $runner 'src\tools\ado.ts'),
  (Join-Path $runner 'src\tools\spec-index.ts'),
  (Join-Path $parity 'Run-ComponentParity.ps1')
)
$missingSources = @($required | Where-Object { -not (Test-Path $_) } | ForEach-Object { $_.Substring($root.Length).TrimStart('\') })
if ($missingSources.Count -eq 0) { Ok 'Sources' "all $($required.Count) files present (readiness-verdict\src, sky-dev-url.ts, Run-FormLifecycle.ps1, Run-ComponentParity.ps1)" }
else { Bad 'Sources' "missing under ${root}: $($missingSources -join ', ')" 'git status / git pull — the checkout is incomplete' }

# 9. test-data-forge (creates missing LOCAL test data when a story is REVIEW for "hidden for every record") ──
Section '9. test-data-forge: one-time config under %USERPROFILE%\.infinity-data-forge (not blocking)'
$forgeCfgFile = Join-Path $env:USERPROFILE '.infinity-data-forge\config.json'
$forgeSkill = Join-Path $root 'test-data-forge\SKILL.md'
if (-not (Test-Path $forgeSkill)) { Note 'data forge' "test-data-forge\SKILL.md is missing — the checkout is incomplete" 'git pull' }
elseif (-not (Test-Path $forgeCfgFile)) {
  Note 'data forge' 'not set up on this machine yet — needed only when a story is REVIEW because its section / action is hidden for every local record (the agent then runs the test-data-forge skill, which asks once for the local SQL instance and database)' "follow test-data-forge\SKILL.md Phase 1 (repos: Infinity + Platform checkouts; SQL target: your local instance and database)"
} else {
  try {
    $fc = Get-Content $forgeCfgFile -Raw -Encoding UTF8 | ConvertFrom-Json
    $forgeIndex = Join-Path $env:USERPROFILE '.infinity-data-forge\guid-index.tsv'
    if ($fc.databaseConfirmedAt -and $fc.confirmedDatabase -ceq $fc.database -and $fc.confirmedServer -ceq $fc.server) {
      $idx = if (Test-Path $forgeIndex) { "index $(Format-Size (Get-Item $forgeIndex).Length)" } else { 'no GUID index yet (built on first use)' }
      Ok 'data forge' "$($fc.server) / $($fc.database) confirmed $(([datetime]$fc.databaseConfirmedAt).ToString('yyyy-MM-dd')) · $idx"
    } else { Note 'data forge' "$forgeCfgFile exists but the local database is not confirmed yet" 'run the test-data-forge skill once; it confirms the local SQL instance and database' }
  } catch { Note 'data forge' "$forgeCfgFile is not valid JSON ($($_.Exception.Message))" 'delete it and run the test-data-forge skill once' }
}

# Summary ──────────────────────────────────────────────────────────────────
$fails = @($script:results | Where-Object { $_.Status -eq 'fail' })
$notes = @($script:results | Where-Object { $_.Status -eq 'warn' })
$oks = @($script:results | Where-Object { $_.Status -eq 'ok' })
Write-Host ''
Write-Host ("Summary: {0} ✓ · {1} ! · {2} ✗" -f $oks.Count, $notes.Count, $fails.Count) -ForegroundColor Cyan
if ($fails.Count -gt 0) {
  Write-Host 'Still missing (each blocks Verify-Readiness.ps1):' -ForegroundColor Red
  foreach ($f in $fails) {
    Write-Host ("  ✗ {0}: {1}" -f $f.Step, $f.Message) -ForegroundColor Red
    if ($f.Next) { Write-Host ("      → {0}" -f $f.Next) -ForegroundColor Gray }
  }
}
if ($notes.Count -gt 0) {
  Write-Host 'Notes (not blocking):' -ForegroundColor Yellow
  foreach ($n in $notes) {
    Write-Host ("  ! {0}: {1}" -f $n.Step, $n.Message) -ForegroundColor Yellow
    if ($n.Next) { Write-Host ("      → {0}" -f $n.Next) -ForegroundColor Gray }
  }
}
Write-Host ''
if ($script:callerPath) { $env:PATH = $script:callerPath }   # the Node 24 prefix was for this script's own checks only
if ($fails.Count -gt 0) {
  $first = $fails | Where-Object { $_.Next } | Select-Object -First 1
  if ($first) { Write-Host "Next: $($first.Next)" -ForegroundColor White }
  Write-Host "      then re-run:  cd $PSScriptRoot; .\setup.ps1" -ForegroundColor White
  exit 1
}
Write-Host "Ready. Next:  cd $PSScriptRoot; .\Verify-Readiness.ps1 -Story <ado story id>      (-DryRun previews the ADO comment, -Post posts it)" -ForegroundColor Green
exit 0
