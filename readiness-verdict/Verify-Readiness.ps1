<#
.SYNOPSIS
  One command per ADO story: resolve → run both UIs on the LOCAL CRM → verify → (post the ADO comment).

.DESCRIPTION
  readiness-verdict orchestrator (CONTRACT.md). Nothing here is typed by hand: every id, caption, URL and
  result that reaches ADO is produced by a script (src/resolve.ts → a runner → src/verify.ts → src/post.ts).

    .\Verify-Readiness.ps1 -Story 4017421            # resolve → run → preliminary verdict; no post until screenshots are reviewed
    .\Verify-Readiness.ps1 -Story 4017421 -ResolveOnly # stop after resolve: the legacy gate, the component GUID and the record — the
                                                       # pre-run data check (SKILL.md §2); seconds, no browser, ng serve / BFF not needed
    .\Verify-Readiness.ps1 -Story 4017421 -DryRun    # … render runs\4017421\comment.html only (uploads nothing)
    .\Verify-Readiness.ps1 -Story 4017421 -NoPost    # … skip posting even after manual review
    .\Verify-Readiness.ps1 -Story 4017421 -Accept    # NO new run: record the person's confirmation of a REVIEW verdict, verify again (then posts as usual)
    .\Verify-Readiness.ps1 -Story 4017421 -Post      # request posting; blocked until manual screenshot review is recorded

  Steps
    1. Preflight: local-crm.json present, classic host is localhost, ng serve is serving the SKY bundle
       (readiness-evidence-poster\src\sky-dev-url.ts), the local BFF answers, the Infinity MCP index
       exists, ADO_PAT is set, form-lifecycle-check is installed, no other run holds runs\.lock.
    2. src\resolve.ts --story <id>  →  runs\<id>\resolve.json  (a missing record is picked from the local
       database for constituent pages; exit 3 otherwise). -ResolveOnly stops HERE and prints the component
       GUID, so the test-data-forge skill can check / create the LOCAL data before any browser opens.
    3. add / edit / delete: form-lifecycle-check's lifecycle (Add → Edit → Delete a CHKTEST marker row) for the
       lifecycle that carries the story; the feature config is generated from the sibling stories when missing.
       any other action / section / tab: component-parity-check (read-only). Both UIs; every output lands in runs\<id>\ (results\, test-results\, playwright-report\).
       Every kind signs in through form-lifecycle-check (Run-FormLifecycle -AuthOnly); component-parity-check reuses the session.
    4. src\verify.ts  →  runs\<id>\verdict.json (its markdown field is printed). A fresh manual screenshot review
       in runs\<id>\findings.json is required; any graphical difference blocks readiness.
    5. A verdict with missing or invalid manual screenshot review is never posted. Review both screenshots, write
       runs\<id>\findings.json (use [] if there are no findings), re-run src\verify.ts, then post the final verdict
       through src\post.ts. -DryRun renders comment.html only; -NoPost skips posting; -Post cannot bypass the review.

  Exit codes: 0 verified · 5 review needed (then -Accept) · 1 failed / not verified / posting failed ·
              2 environment · 3 needs input (record, TODOs) · 4 unsupported story.

  local-crm.json (git-ignored; copy local-crm.template.json) is mapped onto the runners' environment:
    classic.baseUrl -> CRM_CLASSIC_URL · classic.databaseName -> CRM_CLASSIC_DB · sky.hostUrl -> CRM_NEWUI_URL ·
    sky.envId -> CRM_ENVID · sky.svcId -> CRM_SVCID · sky.localUrl / devModeUrl -> CRM_SKY_DEV_URL (sky-dev-url.ts) ·
    optional browser.channel -> PW_CHANNEL.

  Requirements: Node 24, Google Chrome, ADO_PAT (Work Items: Read; Read & Write for -Post), the Infinity MCP
  index, ng serve in skyux-spa-infinity, form-lifecycle-check (and component-parity-check for section / tab stories) installed.
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory)][int]$Story,
  [switch]$Post,
  [switch]$DryRun,
  [switch]$NoPost,
  [switch]$Accept,
  [switch]$ResolveOnly,
  [switch]$Headed,
  [switch]$SkipAuth
)

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
# Emit UTF-8 so the ▶ ✗ markers and verdict.md survive when stdout is redirected (Windows PowerShell defaults to the OEM code page).
try { [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false) } catch { }

function Step($msg) { Write-Host "`n▶ $msg" -ForegroundColor Cyan }
function Warn($msg) { Write-Host "! $msg" -ForegroundColor Yellow }
function Fail($msg, [int]$code = 1) { Write-Host "✗ $msg" -ForegroundColor Red; Release-RunLock; exit $code }
# One pipeline at a time: two browser runs against the same local CRM and user session disturb each other
# (a dialog left open by one run turns into a failure in the other).
$script:lockFile = Join-Path (Join-Path $PSScriptRoot 'runs') '.lock'
function Restore-CallerEnvironment {
  if (-not $script:callerEnv) { return }
  foreach ($n in $script:callerEnv.Keys) { [Environment]::SetEnvironmentVariable($n, $script:callerEnv[$n], 'Process') }
  $script:callerEnv = $null
}
function Release-RunLock {
  Restore-CallerEnvironment
  if (-not ($script:lockFile -and (Test-Path $script:lockFile))) { return }
  $owner = [string](Get-Content $script:lockFile -ErrorAction SilentlyContinue | Select-Object -First 1)
  if ($owner.Trim() -eq "$PID") { Remove-Item $script:lockFile -Force -ErrorAction SilentlyContinue }
}
function Acquire-RunLock {
  if (Test-Path $script:lockFile) {
    $other = [int](Get-Content $script:lockFile -ErrorAction SilentlyContinue | Select-Object -First 1)
    if ($other -and (Get-Process -Id $other -ErrorAction SilentlyContinue)) { Write-Host "✗ another Verify-Readiness is active (PID $other, $script:lockFile) — wait for it to finish" -ForegroundColor Red; exit 2 }
    elseif ($other) { Warn "replacing a stale run lock left by PID $other (no longer running)" }
  }
  New-Item -ItemType Directory -Force (Split-Path $script:lockFile) | Out-Null
  Set-Content $script:lockFile $PID
}

# Runs a native command (tsx / node) with stderr merged into the output stream as plain strings.
# Under $ErrorActionPreference = 'Stop', Windows PowerShell 5.1 turns every stderr line of a native
# command into a terminating ErrorRecord — the first warning printed would kill the script and hide
# the real message. Exit codes are still checked by the callers via $LASTEXITCODE.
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

# Runs a sibling orchestrator (.ps1) from its own folder. `exit` inside it ends only that script and lands in
# $LASTEXITCODE; it also does Set-Location, so the location is restored afterwards.
function Invoke-Runner {
  param([Parameter(Mandatory)][string]$Script, [hashtable]$Params = @{})
  Push-Location (Split-Path $Script -Parent)
  try { & $Script @Params | Out-Host } finally { Pop-Location }
  return $LASTEXITCODE
}

# First *.ts under $dirs that references the story (storyId: <id>).
function Find-ConfigFile([string[]]$dirs, [string]$pattern) {
  Get-ChildItem $dirs -Filter *.ts -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -ne 'index.ts' -and (Select-String -Path $_.FullName -Pattern $pattern -Quiet) } |
    Select-Object -First 1
}

$runner = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\form-lifecycle-check'))
$parity = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\component-parity-check'))
$allowlist = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\readiness-evidence-poster'))
$tsx = Join-Path $runner 'node_modules\.bin\tsx.cmd'
$runDir = Join-Path $PSScriptRoot "runs\$Story"
$localCrmFile = Join-Path $PSScriptRoot 'local-crm.json'
$outSuffix = "story-$Story"

if ($ResolveOnly -and ($Post -or $DryRun -or $Accept)) { Write-Host '✗ -ResolveOnly stops before the run — it cannot be combined with -Post, -DryRun or -Accept' -ForegroundColor Red; exit 2 }
if ($NoPost -and ($Post -or $DryRun)) { Write-Host '✗ -NoPost skips the comment — it cannot be combined with -Post or -DryRun' -ForegroundColor Red; exit 2 }

# 1. Preflight ───────────────────────────────────────────────────────────
Step "Preflight for story $Story"
Acquire-RunLock
# A terminating error anywhere below must not leave the lock behind (trap re-throws after cleanup).
trap { Release-RunLock; break }
$script:stopwatch = [Diagnostics.Stopwatch]::StartNew()
if (-not (Test-Path $localCrmFile)) { Fail 'local-crm.json missing — copy local-crm.template.json and fill in the LOCAL classic URL / database and the SKY envId (shape in the header of this script)' 2 }
$crm = Get-Content $localCrmFile -Raw -Encoding UTF8 | ConvertFrom-Json
$classicUrl = ([string]$crm.classic.baseUrl).TrimEnd('/')
if (-not $classicUrl) { Fail 'local-crm.json: classic.baseUrl is empty' 2 }
try { $classicHost = ([Uri]$classicUrl).Host } catch { Fail "local-crm.json: classic.baseUrl '$classicUrl' is not a URL" 2 }
if ($classicHost -notin @('localhost', '127.0.0.1')) { Fail "local-crm.json: classic.baseUrl host is '$classicHost' — readiness-verdict runs against the LOCAL CRM only (localhost / 127.0.0.1)" 2 }
if (-not $crm.classic.databaseName) { Fail 'local-crm.json: classic.databaseName is empty (local CRM: BBInfinity)' 2 }
if (-not $crm.sky.hostUrl) { Fail 'local-crm.json: sky.hostUrl is empty (https://app.blackbaud.com/infinity/ecrm)' 2 }
if (-not $crm.sky.envId) { Fail 'local-crm.json: sky.envId is empty (copy envid= from a working SKY URL)' 2 }

foreach ($s in @('resolve', 'verify', 'post')) {
  if (-not (Test-Path (Join-Path $PSScriptRoot "src\$s.ts"))) { Fail "src\$s.ts is missing — readiness-verdict is incomplete" 2 }
}
if (-not (Test-Path $tsx) -or -not (Test-Path (Join-Path $runner 'node_modules\.bin\playwright.cmd'))) { Fail "form-lifecycle-check is not installed ($runner\node_modules) — run npm ci there" 2 }
if (-not $env:ADO_PAT) { Fail 'ADO_PAT is not set — create a PAT (Work Items: Read; Read & Write to post final evidence) and $env:ADO_PAT = "<pat>"' 2 }
if ($Accept -and -not ($DryRun -or $NoPost)) {
  # -Accept may post a final verdict from an existing, manually reviewed run; prove its write scope without writing — a
  # JSON Patch "test" operation only compares the revision and changes nothing, but a Read-only PAT gets 403.
  $adoOrgP = if ($env:ADO_ORG) { $env:ADO_ORG } else { 'blackbaud' }
  $authP = 'Basic ' + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(':' + $env:ADO_PAT))
  $writeStatus = 0; $writeError = ''
  try {
    $item = Invoke-RestMethod -Uri "https://dev.azure.com/$adoOrgP/_apis/wit/workitems/${Story}?fields=System.Rev&api-version=7.1" -Headers @{ Authorization = $authP } -TimeoutSec 15 -ErrorAction Stop
    $patch = ConvertTo-Json -Depth 3 -InputObject @(@{ op = 'test'; path = '/rev'; value = [int]$item.rev })
    try {
      $resp = Invoke-WebRequest -Uri "https://dev.azure.com/$adoOrgP/_apis/wit/workitems/${Story}?api-version=7.1" -Method Patch -Headers @{ Authorization = $authP } -ContentType 'application/json-patch+json' -Body $patch -TimeoutSec 15 -UseBasicParsing -ErrorAction Stop
      $writeStatus = [int]$resp.StatusCode
    } catch { if ($_.Exception.Response) { try { $writeStatus = [int]$_.Exception.Response.StatusCode } catch { } }; $writeError = $_.Exception.Message }
  } catch { $writeError = $_.Exception.Message }
  if ($writeStatus -eq 200) { Write-Host "  ADO_PAT can write to story $Story (no-op revision test; nothing changed)" }
  elseif ($writeStatus -in @(401, 403)) { Fail "posting the final verdict needs a PAT with Work Items: Read & Write — this one is Read-only (HTTP $writeStatus on a no-op write test). Create one at https://dev.azure.com/$adoOrgP/_usersSettings/tokens, set ADO_PAT, re-run — or use -DryRun / -NoPost to verify without posting." 2 }
  else { Warn "could not probe the write scope on story $Story ($writeError) — a final post may fail" }
}

$indexDirs = @()
if ($env:INFINITY_INDEX_DIR) { $indexDirs += $env:INFINITY_INDEX_DIR }
$indexDirs += @((Join-Path $env:USERPROFILE '.infinity-crm-index'), (Join-Path $env:USERPROFILE '.skyux-crm-index'))
$indexDb = $indexDirs | ForEach-Object { Join-Path $_ 'crm-config.db' } | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $indexDb) { Fail "Infinity MCP index not found (crm-config.db in INFINITY_INDEX_DIR, $env:USERPROFILE\.infinity-crm-index or .skyux-crm-index) — index the Infinity checkout with the MCP first" 2 }

# Node 24 is the target runtime: the MCP's better-sqlite3 (loaded by src\mcp-index.ts) is built for its ABI.
# When another Node is active but nvm has a 24 installed, use that one for THIS process only (the caller's PATH
# is put back on exit by Restore-CallerEnvironment) — the same thing setup.ps1 does, so a shell on Node 20 works.
try { $nodeVersion = [string](Invoke-Native node @('--version') | Select-Object -Last 1) } catch { $nodeVersion = '' }
if ($nodeVersion -notmatch '^v(2[4-9]|[3-9]\d)\.') {
  $nvmHome = $env:NVM_HOME
  if (-not $nvmHome) { $nvmCmd = Get-Command nvm -ErrorAction SilentlyContinue; if ($nvmCmd) { $nvmHome = Split-Path $nvmCmd.Source -Parent } }
  if (-not $nvmHome -and (Test-Path 'C:\nvm\nvm.exe')) { $nvmHome = 'C:\nvm' }
  $nvm24 = $null
  if ($nvmHome -and (Test-Path $nvmHome)) {
    $nvm24 = Get-ChildItem $nvmHome -Directory -Filter 'v24.*' -ErrorAction SilentlyContinue |
      Where-Object { Test-Path (Join-Path $_.FullName 'node.exe') } |
      Sort-Object { [version]($_.Name.TrimStart('v')) } -Descending | Select-Object -First 1
  }
  if ($nvm24) {
    if (-not $script:callerEnv) { $script:callerEnv = @{} }
    if (-not $script:callerEnv.ContainsKey('PATH')) { $script:callerEnv['PATH'] = $env:PATH }
    $env:PATH = $nvm24.FullName + ';' + $env:PATH
    try { $nodeVersion = [string](Invoke-Native node @('--version') | Select-Object -Last 1) } catch { $nodeVersion = '' }
    Warn "node on PATH was not 24 — using $($nvm24.FullName) ($nodeVersion) for this run"
  } else {
    Fail "node '$nodeVersion' on PATH and no Node 24 in nvm — Node 24 is the target runtime (the Infinity MCP's better-sqlite3 is built for it): nvm install 24.19.0; nvm use 24.19.0" 2
  }
}

# -ResolveOnly stops after src\resolve.ts: no browser opens, so ng serve, the BFF and the runners'
# environment are not needed — resolve.ts reads local-crm.json and records.json itself (ADO + index + sqlcmd).
if (-not $ResolveOnly) {

# SKY UX dev mode: ng serve must be serving the local bundle; sky-dev-url.ts prints the host URL (exit 2 otherwise).
$devLines = @(Invoke-Native $tsx @((Join-Path $allowlist 'src\sky-dev-url.ts'), '--config', $localCrmFile))
if ($LASTEXITCODE -ne 0 -or -not $devLines) { Fail "SKY UX dev mode is not available: $($devLines -join ' ') — start ng serve in skyux-spa-infinity (local-crm.json sky.localUrl)" 2 }
$skyDevUrl = ([string]($devLines | Select-Object -Last 1)).Trim()

# In dev mode the local bundle sends every CRM call to the BFF named in skyux-spa-infinity/skyuxconfig.serve.json
# (serviceClients.inf-uxbff). A hung or absent BFF shows up as "The specified page could not be loaded." in every
# new-UI test, so probe it here: any HTTP answer is fine, a timeout is not.
$bffUrl = if ($crm.sky.bffUrl) { [string]$crm.sky.bffUrl } else { 'https://localhost:5237/' }
function Test-BffAnswers {
  # Any HTTP answer within 10 s counts; a timeout means the BFF is down or hung (it hung twice on 2026-10-30).
  # The local BFF has a self-signed certificate: accept it for this probe only and restore the caller's
  # validation afterwards — this script runs inside the caller's PowerShell process.
  if ($PSVersionTable.PSVersion.Major -ge 6) {
    # PowerShell 7: HttpWebRequest ignores the ServicePointManager callback; Invoke-WebRequest -SkipCertificateCheck is the way.
    try {
      try { $resp = Invoke-WebRequest -Uri $bffUrl -Method Get -SkipCertificateCheck -TimeoutSec 10 -UseBasicParsing -ErrorAction Stop; $script:bffStatus = [int]$resp.StatusCode }
      catch { if ($_.Exception.Response) { $script:bffStatus = [int]$_.Exception.Response.StatusCode } else { throw } }
      return $true
    } catch { $script:bffError = $_.Exception.Message; return $false }
  }
  $previousCallback = [Net.ServicePointManager]::ServerCertificateValidationCallback
  try {
    [Net.ServicePointManager]::ServerCertificateValidationCallback = { $true }
    $req = [Net.HttpWebRequest]::Create($bffUrl); $req.Timeout = 10000; $req.Method = 'GET'
    try { $resp = $req.GetResponse(); $script:bffStatus = [int]$resp.StatusCode; $resp.Close() }
    catch [Net.WebException] { if ($_.Exception.Response) { $script:bffStatus = [int]$_.Exception.Response.StatusCode } else { throw } }
    return $true
  } catch { $script:bffError = $_.Exception.Message; return $false }
  finally { [Net.ServicePointManager]::ServerCertificateValidationCallback = $previousCallback }
}
$bffHint = "the SKY bundle sends its CRM calls there (skyux-spa-infinity/skyuxconfig.serve.json, serviceClients.inf-uxbff); start or restart inf-uxbff-svc, then re-run"
if (Test-BffAnswers) { Write-Host "  BFF $bffUrl answers (HTTP $script:bffStatus)" } else { Fail "the local BFF at $bffUrl is not answering ($script:bffError) — $bffHint" 2 }

# This script runs inside the caller's PowerShell process: remember their values so Release-RunLock can put
# them back on every exit path (a leaked AUTH_HEADED_TIMEOUT_MS would make a later manual run wait 30 min).
if (-not $script:callerEnv) { $script:callerEnv = @{} }   # may already hold the caller's PATH (Node 24 switch above)
foreach ($n in @('CRM_CLASSIC_URL', 'CRM_CLASSIC_DB', 'CRM_NEWUI_URL', 'CRM_ENVID', 'CRM_SVCID', 'CRM_SKY_DEV_URL', 'PW_CHANNEL', 'AUTH_HEADED_TIMEOUT_MS', 'OUT_DIR')) {
  $script:callerEnv[$n] = [Environment]::GetEnvironmentVariable($n, 'Process')
}
$env:CRM_CLASSIC_URL = $classicUrl
$env:CRM_CLASSIC_DB = [string]$crm.classic.databaseName
$env:CRM_NEWUI_URL = ([string]$crm.sky.hostUrl).TrimEnd('/')
$env:CRM_ENVID = [string]$crm.sky.envId
$env:CRM_SVCID = if ($crm.sky.svcId) { [string]$crm.sky.svcId } else { 'ecrmsky' }
$env:CRM_SKY_DEV_URL = $skyDevUrl
if ($crm.browser.channel) { $env:PW_CHANNEL = [string]$crm.browser.channel }
# A batch may start before the person is at the keyboard: give the headed SSO fallback 30 minutes.
$env:AUTH_HEADED_TIMEOUT_MS = '1800000'
Write-Host "  classic $env:CRM_CLASSIC_URL ($env:CRM_CLASSIC_DB) · SKY $env:CRM_NEWUI_URL envid=$env:CRM_ENVID svcid=$env:CRM_SVCID · dev mode: local"

}   # end of the probes and environment -ResolveOnly skips

Write-Host "  index $indexDb · $nodeVersion"

New-Item -ItemType Directory -Force $runDir | Out-Null
$resolveFile = Join-Path $runDir 'resolve.json'
$verdictFile = Join-Path $runDir 'verdict.json'

# 2a. -Accept: NO new run. The person confirmed the differences the last verdict parked for review; record
# that (accept.ts → verify-policy.json) and verify the SAME results again. Posting, if asked, follows as usual.
if ($Accept) {
  if (-not (Test-Path $verdictFile)) { Fail "-Accept: runs\$Story\verdict.json does not exist — run the story first" 1 }
  $prior = Get-Content $verdictFile -Raw -Encoding UTF8 | ConvertFrom-Json
  $priorOutcome = [string]$prior.verdict
  $resultsFile = [string]$prior.resultsFile
  if ($priorOutcome -eq 'VERIFIED') { Write-Host "  story $Story is already VERIFIED — nothing to accept"; Release-RunLock; exit 0 }
  if ($priorOutcome -ne 'REVIEW') { Fail "-Accept: the last verdict of story $Story is $priorOutcome, not REVIEW — nothing to accept; fix the blockers and run the story again" 1 }
  if (-not $resultsFile -or -not (Test-Path $resultsFile)) { Fail "-Accept: the results that verdict was computed from are gone ($resultsFile) — run the story again" 2 }
  Step "Recording your acceptance of the differences parked for review on story $Story (no new run)"
  Invoke-Native $tsx @((Join-Path $PSScriptRoot 'src\accept.ts'), '--story', "$Story", '--by', $env:USERNAME) | Out-Host
  if ($LASTEXITCODE -ne 0) { Fail "accept.ts failed (exit $LASTEXITCODE)" 2 }
} else {

# 2. Resolve ─────────────────────────────────────────────────────────────
Step "Resolving story $Story (ADO + Infinity MCP index) → runs\$Story\resolve.json"
Invoke-Native $tsx @((Join-Path $PSScriptRoot 'src\resolve.ts'), '--story', "$Story") | Out-Host
$resolveExit = $LASTEXITCODE
if ($resolveExit -eq 3) { Fail "story $Story needs a test record — add the entry printed above to records.json, then re-run" 3 }
if ($resolveExit -eq 4) {
  $why = ''
  if (Test-Path $resolveFile) { try { $why = [string](Get-Content $resolveFile -Raw -Encoding UTF8 | ConvertFrom-Json).kindReason } catch { } }
  if ($why) { Fail "story $Story is not a kind this verifier supports: $why" 4 } else { Fail "story $Story is not a kind this verifier supports (see above)" 4 }
}
if ($resolveExit -eq 6) {
  # Legacy-only: the component (or a section / tab above it) is visible only on the old page or outside the
  # webshell, so there is nothing to compare in SKY UX. The story is deferred, not verified; the evidence poster
  # owns the "Deferred" tag + comment (an ADO write — standing go 2026-12-02, no per-story go needed).
  $why = ''
  if (Test-Path $resolveFile) { try { $why = [string](Get-Content $resolveFile -Raw -Encoding UTF8 | ConvertFrom-Json).kindReason } catch { } }
  Fail "story $Story is LEGACY-ONLY — deferred, nothing to verify in SKY UX: $why. Tag it Deferred with the standard comment right away (standing go 2026-12-02): cd ..\readiness-evidence-poster; .\Run-EvidencePoster.ps1 -Story $Story then -LegacyCheck and -Defer as its SKILL.md describes" 6
}
if ($resolveExit -ne 0) { Fail "resolve failed (exit $resolveExit)" 2 }
if (-not (Test-Path $resolveFile)) { Fail "resolve.ts exited 0 but wrote no $resolveFile" 2 }
$resolved = Get-Content $resolveFile -Raw -Encoding UTF8 | ConvertFrom-Json
if ([int]$resolved.storyId -ne $Story) { Fail "resolve.json is for story $($resolved.storyId), not $Story" 2 }
$kind = [string]$resolved.kind
Write-Host "  $($resolved.title)"
Write-Host "  kind: $kind ($($resolved.kindReason)) · page: $($resolved.page.caption) · tab: $($resolved.tab.caption) · section: $($resolved.section.caption)"
foreach ($w in @($resolved.warnings)) { if ($w) { Warn $w } }
if ($kind -eq 'unsupported') { Fail "story $Story is unsupported: $($resolved.kindReason)" 4 }
if ($kind -notin @('add', 'edit', 'delete', 'action', 'section', 'tab')) { Fail "resolve.json has an unknown kind '$kind'" 4 }
if (-not $resolved.record) { Fail "add an entry for page $($resolved.page.id) ($($resolved.page.caption)) to records.json" 3 }
if (-not $resolved.record.id) { Write-Host "  record: none — the page opens without a record (no ContextRecordType)" } else { Write-Host "  record: $($resolved.record.label) ($($resolved.record.id))" }

# 2b. -ResolveOnly: the pre-run data check stops here (SKILL.md §2). Legacy-only already exited 6 above;
# what is left is the component GUID and the record the run would use. The caller (the agent) now checks the
# LOCAL data through the test-data-forge skill BEFORE any browser opens, so a story runs once instead of
# run → REVIEW → forge → re-run (that REVIEW path stays as the fallback).
if ($ResolveOnly) {
  Step "Resolve-only done for story $Story — no browser was opened"
  Write-Host "  component GUID: $($resolved.guid) · kind: $kind · details: runs\$Story\resolve.json"
  $storyEntry = $null
  try {
    $recs = Get-Content (Join-Path $PSScriptRoot 'records.json') -Raw -Encoding UTF8 | ConvertFrom-Json
    $storyEntry = $recs.PSObject.Properties["story:$Story"]
  } catch { }
  if ($storyEntry -and $storyEntry.Value.id -and ([string]$storyEntry.Value.id) -ne '00000000-0000-0000-0000-000000000000') {
    Write-Host "  records.json already has a story:$Story entry — the data check is done; run the story, review both screenshots, then post its final verdict"
  } else {
    Write-Host "  data check still to do: run the test-data-forge skill for component GUID $($resolved.guid) (existence check; it creates the data when missing — local-only, audited),"
    Write-Host "  add a story:$Story entry to records.json for the record it finds or creates, then run the story, review both screenshots, and post its final verdict"
  }
  Release-RunLock
  exit 0
}

# 3. Run ─────────────────────────────────────────────────────────────────
# Findings describe only the immediately preceding screenshots; never let a prior run's review affect this run.
$findingsFile = Join-Path $runDir 'findings.json'
if (Test-Path $findingsFile) {
  Remove-Item $findingsFile -Force
  Write-Host '  cleared the previous run''s manual parity findings; review the fresh screenshots before the final verdict'
}
$storyPattern = "storyId:\s*$Story\b"
$featuresDir = Join-Path $runner 'src\config\features'
$runParams = @{ Ui = 'both'; OutSuffix = $outSuffix; OutDir = $runDir }
if ($Headed) { $runParams.Headed = $true }
if ($SkipAuth) { $runParams.SkipAuth = $true }
$runStartedUtc = [DateTime]::UtcNow   # results older than this belong to an earlier run

if ($kind -in @('add', 'edit', 'delete')) {
  $featureFile = Find-ConfigFile @($featuresDir) $storyPattern
  if (-not $featureFile) {
    $ids = @($Story)
    foreach ($k in @('add', 'edit', 'delete')) { $v = $resolved.siblings.$k; if ($v -and ([int]$v -notin $ids)) { $ids += [int]$v } }
    # The section may already have a lifecycle config written for OTHER stories (a second Add in the same
    # section): the generator refuses to overwrite it. Unreviewed (still carrying TODOs) it is disposable, so it is
    # regenerated from the union of stories; reviewed by hand it is the person's, so stop and say what to run.
    $sectionFile = if ($resolved.section.id) { Find-ConfigFile @($featuresDir) ("section:\s*\{\s*id:\s*'" + [regex]::Escape([string]$resolved.section.id) + "'") } else { $null }
    $force = $false
    if ($sectionFile) {
      $others = @([regex]::Matches((Get-Content $sectionFile.FullName -Raw -Encoding UTF8), 'storyId:\s*(\d+)') | ForEach-Object { [int]$_.Groups[1].Value } | Sort-Object -Unique)
      $union = @(($ids + $others) | Sort-Object -Unique)
      if (Select-String -Path $sectionFile.FullName -Pattern "TODO[:'\-]" -Quiet) {
        Step "Config $($sectionFile.Name) covers stories $($others -join ', ') of this section and was never reviewed — regenerating it from stories $($union -join ', ')"
        $ids = $union; $force = $true
      } else {
        Fail "$($sectionFile.FullName) covers stories $($others -join ', ') of this section but not $Story, and it was reviewed by hand. To add this story, regenerate from all of them (hand edits are lost) in form-lifecycle-check: .\Run-FormLifecycle.ps1 -Stories $($union -join ',') -Record $($resolved.record.id) -Force -GenerateOnly, review the TODOs, then re-run" 3
      }
    }
    Step "No form-lifecycle-check config references story $Story — generating one from stories $($ids -join ', ') (record: $($resolved.record.label))"
    $genParams = @{ Stories = ($ids -join ','); Record = [string]$resolved.record.id; Page = [string]$resolved.page.id; GenerateOnly = $true }
    if ($force) { $genParams.Force = $true }
    if ($resolved.record.label) { $genParams.RecordLabel = [string]$resolved.record.label }
    $genExit = Invoke-Runner (Join-Path $runner 'Run-FormLifecycle.ps1') $genParams
    if ($genExit -ne 0) { Fail "config generation failed (exit $genExit)" 2 }
    $featureFile = Find-ConfigFile @($featuresDir) $storyPattern
    if (-not $featureFile) { Fail "the generator wrote no config whose action storyId is $Story (see above)" 2 }
    # The lifecycle WRITES the generated values; a freshly generated config is run only once a person has reviewed it.
    if (Select-String -Path $featureFile.FullName -Pattern "TODO[:'\-]" -Quiet) {
      Fail "$($featureFile.FullName) was generated with TODOs — review the values, markers and row type, then re-run" 3
    }
  }
  $content = Get-Content $featureFile.FullName -Raw -Encoding UTF8
  $featureKey = [regex]::Match($content, "key:\s*'([^']+)'").Groups[1].Value
  if (-not $featureKey) { Fail "$($featureFile.Name) has no key" 2 }
  # The lifecycle whose add / edit / delete step carries this story: the last `key:` before the story id inside `lifecycles:`.
  $lifecycleKey = $null
  $lcStart = $content.IndexOf('lifecycles:')
  if ($lcStart -ge 0) {
    $tail = $content.Substring($lcStart)
    $hit = [regex]::Match($tail, $storyPattern)
    if ($hit.Success) {
      $keys = [regex]::Matches($tail.Substring(0, $hit.Index), "key:\s*'([^']+)'")
      if ($keys.Count -gt 0) { $lifecycleKey = $keys[$keys.Count - 1].Groups[1].Value }
    }
  }
  if (-not $lifecycleKey) { Fail "$($featureFile.Name) has no lifecycle whose add / edit / delete step is story $Story — add one under lifecycles: [...], then re-run" 3 }

  Step "Running the $kind lifecycle (form-lifecycle-check, WRITES a CHKTEST marker row: add → edit → delete) · feature $featureKey · lifecycle $lifecycleKey · both UIs"
  $runParams.Feature = $featureKey
  $runParams.Lifecycle = $lifecycleKey
  $runExit = Invoke-Runner (Join-Path $runner 'Run-FormLifecycle.ps1') $runParams
  $resultsFile = Join-Path $runDir 'results\results.json'
} else {
  if (-not (Test-Path (Join-Path $parity 'node_modules\.bin\playwright.cmd'))) { Fail "component-parity-check is not installed ($parity\node_modules) — run npm ci there" 2 }
  # component-parity-check writes generated configs to a git-ignored generated\ subfolder (Supriya, 2026-11-04) and loads them itself.
  $parityDirs = @((Join-Path $parity "src\config\$($kind)s"), (Join-Path $parity "src\config\$($kind)s\generated"), $featuresDir)
  $configFile = Find-ConfigFile $parityDirs $storyPattern
  if ($kind -eq 'action' -and $configFile -and $configFile.FullName -like '*\generated\*' -and -not $resolved.tab -and $resolved.section.id) {
    $scopePattern = "scopeId:\s*'" + [regex]::Escape([string]$resolved.section.id) + "'"
    if (-not (Select-String -Path $configFile.FullName -Pattern $scopePattern -Quiet)) {
      Step "Generated action config does not preserve the resolved summary placement - regenerating it"
      Remove-Item $configFile.FullName -Force
      $configFile = $null
    }
  }
  if ($configFile -and $resolved.record.id) {
    # A generated config is disposable: when the story's record changed since it was written (a "story:<id>" entry
    # in records.json, or a new auto-pick), regenerate it rather than run against the old record. A hand-written
    # config keeps its own record — a person chose it — and only gets a warning.
    $recordPattern = "positive:\s*\{\s*id:\s*'" + [regex]::Escape([string]$resolved.record.id) + "'"
    $sameRecord = Select-String -Path $configFile.FullName -Pattern $recordPattern -Quiet
    if (-not $sameRecord -and $configFile.FullName -like '*\generated\*') {
      Step "Config $($configFile.Name) was generated for another record — regenerating it for $($resolved.record.label)"
      Remove-Item $configFile.FullName -Force
      $configFile = $null
    } elseif (-not $sameRecord) {
      Warn "config $($configFile.Name) names a different record than resolve.json ($($resolved.record.label)) — a person wrote it, so its record is used"
    }
  }
  # A generated config nobody has answered (its TODOs are still there) is disposable too: a newer generator may
  # fill them itself (row rules, expression captions), so regenerate it once instead of stopping on stale TODOs.
  if ($configFile -and $configFile.FullName -like '*\generated\*' -and (Select-String -Path $configFile.FullName -Pattern "TODO[:'\-]" -Quiet)) {
    Step "Config $($configFile.Name) still carries the TODOs it was generated with — regenerating it once with the current generator"
    Remove-Item $configFile.FullName -Force
    $configFile = $null
  }
  if (-not $configFile) {
    Step "No parity config references story $Story — generating the $kind config from the page spec (record: $($resolved.record.label))"
    $genArgs = @((Join-Path $parity "src\tools\generate-$kind-config.ts"), '--guid', [string]$resolved.guid, '--story', "$Story")
    if ($resolved.record.id) { $genArgs += @('--record', [string]$resolved.record.id) } else { $genArgs += '--recordless' }
    if ($resolved.record.label -and $resolved.record.id) { $genArgs += @('--record-label', [string]$resolved.record.label) }
    # The same GUID can live on several pages; resolve.json names the one the story is about.
    if ($resolved.page.id) { $genArgs += @('--page', [string]$resolved.page.id) }
    if ($kind -eq 'action' -and $resolved.section.id) { $genArgs += @('--scope', [string]$resolved.section.id) }
    Push-Location $parity
    try { Invoke-Native (Join-Path $parity 'node_modules\.bin\tsx.cmd') $genArgs | Out-Host; $genExit = $LASTEXITCODE } finally { Pop-Location }
    if ($genExit -eq 2) { Fail "SKY UX does not render this $kind type (only DataList, ListBuilder, DataForm, UIWidget) — nothing to verify" 4 }
    if ($genExit -ne 0) { Fail "$kind config generation failed (exit $genExit)" 2 }
    $configFile = Find-ConfigFile $parityDirs $storyPattern
    if (-not $configFile) { Fail "the generator wrote no config whose $kind storyId is $Story (see above)" 2 }
  }
  # A parity config can carry a TODO a person must answer (e.g. a row action whose Visible= needs a matching
  # row: rowMatch / negativeRowMatch by cellText) — stop here rather than run a check that cannot pass.
  if (Select-String -Path $configFile.FullName -Pattern "TODO[:'\-]" -Quiet) {
    Fail "$($configFile.FullName) carries TODOs — set the values it asks for (rowMatch / negativeRowMatch, captions), then re-run" 3
  }

  # One sign-in path for every story kind: form-lifecycle-check's (long headed wait, BFF-hang detection), then the
  # saved session is handed to component-parity-check, which runs with -SkipAuth.
  if (-not $SkipAuth) {
    $authExit = Invoke-Runner (Join-Path $runner 'Run-FormLifecycle.ps1') @{ AuthOnly = $true }
    if ($authExit -ne 0) { Fail "sign-in did not complete (form-lifecycle-check exit $authExit)" 2 }
    $runParams.SkipAuth = $true
  }
  # component-parity-check keeps its own storageState — reuse the session form-lifecycle-check just established.
  $srcState = Join-Path $runner '.auth\state.json'
  $dstState = Join-Path $parity '.auth\state.json'
  if ((Test-Path $srcState) -and ((-not (Test-Path $dstState)) -or ((Get-Item $srcState).LastWriteTime -gt (Get-Item $dstState).LastWriteTime))) {
    New-Item -ItemType Directory -Force (Split-Path $dstState) | Out-Null
    Copy-Item $srcState $dstState -Force
    Write-Host '  signed-in session copied to component-parity-check\.auth\state.json'
  }
  Step "Running $kind parity (component-parity-check, read-only$(if ($kind -eq 'action') { ': the action is invoked, its outcome recorded, writes blocked' })) · config $($configFile.Name) · both UIs"
  $runParams.Story = "$Story"
  $runExit = Invoke-Runner (Join-Path $parity 'Run-ComponentParity.ps1') $runParams
  $resultsFile = Join-Path $runDir 'results\results.json'
}

$fresh = (Test-Path $resultsFile) -and ((Get-Item $resultsFile).LastWriteTimeUtc -ge $runStartedUtc)
if (-not $fresh) {
  $why = if (Test-Path $resultsFile) { "the only results there are from $((Get-Item $resultsFile).LastWriteTime.ToString('yyyy-MM-dd HH:mm')), an earlier run, and were not used" } else { 'nothing was written' }
  if (-not (Test-BffAnswers)) { $why += "; the local BFF at $bffUrl is no longer answering — restart inf-uxbff-svc" }
  Fail "the run produced no new results ($resultsFile): $why — see the runner output above and $(Join-Path $runDir 'test-results')" 2
}
if ($runExit -ne 0) {
  Warn "the runner exited $runExit — failed checks are judged by verify.ts below"
  if (-not (Test-BffAnswers)) { Warn "the local BFF at $bffUrl stopped answering during the run — new-UI failures are probably caused by that; restart inf-uxbff-svc and re-run" }
}

} # end of the resolve + run steps (-Accept skips them)

# 4. Verify ──────────────────────────────────────────────────────────────
Step "Verifying $resultsFile → runs\$Story\verdict.json"
Invoke-Native $tsx @((Join-Path $PSScriptRoot 'src\verify.ts'), '--story', "$Story", '--results', $resultsFile) | Out-Host
$verifyExit = $LASTEXITCODE
if (-not (Test-Path $verdictFile)) { Fail "verify.ts wrote no verdict.json (exit $verifyExit)" 2 }
$verdict = Get-Content $verdictFile -Raw -Encoding UTF8 | ConvertFrom-Json
$outcome = [string]$verdict.verdict

Step "Verdict: $outcome"
# The human-readable verdict rides inside verdict.json (markdown field) — one file per story.
if ($verdict.markdown) { ([string]$verdict.markdown) -split "`r?`n" | Out-Host } else { Warn 'verdict.json carries no markdown' }
Write-Host "Verdict : $verdictFile"
Write-Host "Results : $resultsFile"
$elapsed = $script:stopwatch.Elapsed
Write-Host ('Elapsed : {0} min {1} s (resolve + sign-in + run + verify)' -f [int][math]::Floor($elapsed.TotalMinutes), $elapsed.Seconds)
$exitCode = switch ($outcome) { 'VERIFIED' { 0 } 'ENV_MISMATCH' { 2 } 'REVIEW' { 5 } default { 1 } }
if ($outcome -eq 'REVIEW') {
  # Say which kind of review it is: missing local test data is the agent's own next step (no go needed);
  # a field relabelling is the person's decision (-Accept).
  $aspects = @()
  try { $aspects = @((Get-Content $verdictFile -Raw -Encoding UTF8 | ConvertFrom-Json).reviews | ForEach-Object { [string]$_.aspect }) } catch { }
  if ($aspects -contains 'Test data' -or $aspects -contains 'Action visibility') {
    Warn "review needed: the component could not be exercised for the test record (empty list / hidden) — this is missing LOCAL test data: run the test-data-forge skill now for the component GUID in runs\$Story\resolve.json (no go needed: local-only, additions-only, audited), add a story:$Story entry to records.json for the record it finds or creates, and re-run. Only a rule that needs a product the local CRM lacks is a case for -Accept."
  } else {
    Warn "review needed: both UIs pass, but some fields carry different names — read runs\$Story\verdict.md, then re-run with -Accept to confirm they are the same inputs"
  }
}

# 5. Post ────────────────────────────────────────────────────────────────
$postScript = Join-Path $PSScriptRoot 'src\post.ts'
if ($outcome -eq 'REVIEW') {
  # Always leave the person the preview to judge from (banner, nothing uploaded): the screenshots of both forms.
  Invoke-Native $tsx @($postScript, '--story', "$Story", '--verdict', $verdictFile, '--results', $resultsFile, '--dry-run', '--force-preview') | Out-Null
  if (Test-Path (Join-Path $runDir 'comment.html')) { Write-Host "Preview : $(Join-Path $runDir 'comment.html')  (PREVIEW banner — would not be posted)" }
}
# A preliminary verdict cannot be posted until the screenshot review is valid. Every final post ADDS a comment;
# existing comments are never considered or deleted; runs\<id>\posted.json records the latest post only.
$manualReviewBlockers = @($verdict.blockers | Where-Object { [string]$_ -like 'manual screenshot parity review *' })
$manualReviewReady = $manualReviewBlockers.Count -eq 0
if ($NoPost) {
  Write-Host '  -NoPost: the comment was not posted'
} elseif (-not $manualReviewReady -and -not $DryRun) {
  Warn "not posting preliminary verdict: inspect both screenshots, write runs\$Story\findings.json (use [] if there are no findings), re-run src\verify.ts, then post the final verdict with src\post.ts"
} else {
  if ($outcome -notin @('VERIFIED', 'FAILED', 'NOT_VERIFIED', 'REVIEW')) {
    Warn "not posting: the verdict is $outcome (only ENV_MISMATCH never posts — its results prove nothing about the story)"
  } else {
    $what = switch ($outcome) { 'VERIFIED' { 'ADO comment' } 'REVIEW' { 'ADO comment (REVIEW, with the review banner)' } default { "ADO comment ($outcome, with the blockers banner)" } }
    Step $(if ($DryRun) { "Dry run: rendering the $what for story $Story (nothing uploaded)" } else { "Posting the $what to story $Story" })
    $postArgs = @($postScript, '--story', "$Story", '--verdict', $verdictFile, '--results', $resultsFile)
    if ($DryRun) { $postArgs += '--dry-run' }
    Invoke-Native $tsx $postArgs | Out-Host
    if ($LASTEXITCODE -ne 0) { Fail "posting failed (post.ts exit $LASTEXITCODE) — the verdict stands; nothing may have been posted" 1 }
  }
}
Release-RunLock
exit $exitCode
