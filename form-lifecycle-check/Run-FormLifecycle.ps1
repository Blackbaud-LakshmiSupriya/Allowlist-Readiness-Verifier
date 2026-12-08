<#
.SYNOPSIS
  One-command CRM form checklist: (generate config from ADO stories) → sign-in → run both UIs → render → open.

.DESCRIPTION
  Wraps the form-lifecycle-check framework so a new batch of verification stories is a single command.

  Typical uses
    # Everything for a feature: generate the config(s) from ADO + spec XML, then run the deep lifecycle in both UIs
    .\Run-FormLifecycle.ps1 -FeatureId 4041987 -Record 970a952b-5838-46ca-a3a6-2385459947df -Key update-contact-info -Open

    # Specific stories only
    .\Run-FormLifecycle.ps1 -Stories 4042041,4042044,4042047 -Record <guid> -Key email-only

    # Re-run an existing feature config (no generation)
    .\Run-FormLifecycle.ps1 -Feature contact-information -Ui new-ui -Open

  What runs
    The deep lifecycle: Add → Edit → Delete a marked row per lifecycle, with full network / validation /
    keyboard comparison across classic and the new UI. Lifecycles run serially and are never retried.
    (The cancel-only "safe" mode is parked on branch `backlog/safe-mode`.)

  Requirements
    Node 20+, Google Chrome, ADO_PAT env var (Work Items: Read) for generation, Infinity checkout at
    C:\Projects\Infinity\DEV\MAIN (or CRM_SPEC_ROOT).
#>
[CmdletBinding()]
param(
  # ── generation (optional) ─────────────────────────────────────────────
  # string[] rather than int[]: "powershell -File … -Stories 1,2,3" delivers ONE string "1,2,3" (only an
  # interactive prompt splits it into an array), so the ids are normalised below.
  [string[]]$Stories,
  [int]$FeatureId,
  [string]$Record,
  [string]$RecordLabel,
  [string]$Negative,
  [string]$Key,
  [string]$Page,
  [switch]$Force,
  [switch]$GenerateOnly,
  # Sign in (headless, then a browser window) and save .auth\state.json, nothing else — readiness-verdict uses it
  # so every story kind signs in through this one path before component-parity-check reuses the session.
  [switch]$AuthOnly,

  # ── run selection ─────────────────────────────────────────────────────
  [string[]]$Feature,
  [string[]]$Story,
  [string[]]$Lifecycle,
  [ValidateSet('classic', 'new-ui', 'both')][string]$Ui = 'both',
  [string]$OutSuffix,
  # One output folder for everything (results\, test-results\, playwright-report\ inside it) —
  # readiness-verdict passes runs\<story>; when empty the OutSuffix sibling folders apply.
  [string]$OutDir = '',

  # ── behaviour ─────────────────────────────────────────────────────────
  [switch]$SkipAuth,
  [switch]$Open,
  [switch]$Headed
)

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
# Emit UTF-8 so the ▶ ✗ ❌ markers survive when stdout is redirected (Windows PowerShell defaults to the OEM code page).
try { [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false) } catch { }

# Normalise id lists: accept "1,2,3", "1, 2 3" or a real array, in any invocation style.
function Get-IdList([string[]]$values) {
  $ids = @($values | ForEach-Object { $_ -split '[,;\s]+' } | Where-Object { $_ })
  foreach ($id in $ids) { if ($id -notmatch '^\d+$') { throw "'$id' is not a work item id" } }
  return @($ids | ForEach-Object { [int]$_ })
}
$Stories = Get-IdList $Stories
$Story = Get-IdList $Story
$Feature = @($Feature | ForEach-Object { $_ -split '[,;\s]+' } | Where-Object { $_ })
$Lifecycle = @($Lifecycle | ForEach-Object { $_ -split '[,;\s]+' } | Where-Object { $_ })

function Step($msg) { Write-Host "`n▶ $msg" -ForegroundColor Cyan }
function Warn($msg) { Write-Host "! $msg" -ForegroundColor Yellow }
function Fail($msg) { Write-Host "✗ $msg" -ForegroundColor Red; exit 1 }

# Runs a native command (npx / npm) with stderr merged into the output stream as plain strings.
# Under $ErrorActionPreference = 'Stop', Windows PowerShell 5.1 turns every stderr line of a native
# command into a terminating ErrorRecord — the first warning node printed used to kill the script and
# hide the real message. Exit codes are still checked by the callers via $LASTEXITCODE.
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

# 0. Dependencies ────────────────────────────────────────────────────────
if (-not (Test-Path 'node_modules\.bin\playwright.cmd')) {
  Step 'Installing dependencies (first run)'
  Invoke-Native npm @('install') | Out-Host
  if ($LASTEXITCODE -ne 0) { Fail 'npm install failed' }
}

# 1. Generate config(s) from ADO + spec XML ──────────────────────────────
if ($Stories -or $FeatureId) {
  if (-not $env:ADO_PAT) { Fail 'ADO_PAT is not set — create a PAT (Work Items: Read) and `$env:ADO_PAT = "<pat>"' }
  Step 'Generating feature config from ADO stories + Infinity spec catalogs'
  $genArgs = @()
  if ($Stories) { $genArgs += @('--stories', ($Stories -join ',')) }
  if ($FeatureId) { $genArgs += @('--feature', $FeatureId) }
  if ($Record) { $genArgs += @('--record', $Record) }
  if ($RecordLabel) { $genArgs += @('--record-label', $RecordLabel) }
  if ($Negative) { $genArgs += @('--negative', $Negative) }
  if ($Key) { $genArgs += @('--key', $Key) }
  if ($Page) { $genArgs += @('--page', $Page) }
  if ($Force) { $genArgs += '--force' }
  $genLines = @(Invoke-Native npx (@('tsx', 'src/tools/generate-config.ts') + $genArgs))
  $genLines | Where-Object { $_ -notmatch '^KEY=' } | Out-Host
  if ($LASTEXITCODE -ne 0) { Fail 'config generation failed' }
  $keyLine = $genLines | Where-Object { $_ -match '^KEY=(.+)$' } | Select-Object -Last 1
  if (-not $keyLine) { Fail 'generator did not report a feature key' }
  $generatedKeys = ($keyLine -replace '^KEY=', '').Split(',')
  if (-not $Feature) { $Feature = $generatedKeys }
  if (-not $Record) { Warn 'no -Record given — fill records.positive.id in the generated config, then re-run with -Feature'; exit 0 }
  if ($genLines -match 'TODO') {
    Warn 'the generated config has TODOs — review them (values, markers, row type); the lifecycle writes data using those values.'
    Warn "then re-run with -Feature $Feature"
    if ($GenerateOnly) { exit 0 }
    # Fail closed: with a non-interactive stdin Read-Host returns $null, and `$null -notmatch` is an
    # empty (falsy) array — the old check let unattended runs fall straight into the data-writing run.
    $answer = [string](Read-Host 'Run the lifecycle with the unreviewed values anyway? (y/N)')
    if ($answer -notmatch '^[yY]') { Fail 'run declined — review the TODOs and re-run with -Feature' }
  }
  if ($GenerateOnly) { exit 0 }
}

# 2. Sign-in (remembered-account SSO; headed fallback) ───────────────────
if (-not $SkipAuth) {
  Step 'Checking sign-in for classic + new UI'
  $authOut = @(Invoke-Native npx @('playwright', 'test', '--project=auth'))
  $authExit = $LASTEXITCODE
  $authOut | Select-String -Pattern '^\[auth\]|passed|failed' | ForEach-Object { $_.Line.Trim() } | Out-Host
  if ($authExit -ne 0) {
    # The session is fine but the dev-mode page will not render: a backend (BFF) problem a sign-in window cannot fix.
    if (($authOut -join "`n") -match 'did not render|could not be loaded') {
      $authOut | Select-String -Pattern 'did not render|could not be loaded' | Select-Object -First 1 | ForEach-Object { $_.Line.Trim() } | Out-Host
      Fail 'the new UI is signed in but its page did not render against the local backend — restart the local BFF (inf-uxbff-svc, usually https://localhost:5237) and re-run; a sign-in window would not help'
    }
    $headedMinutes = if ($env:AUTH_HEADED_TIMEOUT_MS) { [math]::Round([double]$env:AUTH_HEADED_TIMEOUT_MS / 60000) } else { 4 }
    Warn "headless sign-in failed — opening a browser window; complete the Blackbaud ID sign-in there (up to $headedMinutes min)"
    Invoke-Native npx @('playwright', 'test', '--project=auth', '--headed') | Select-String -Pattern '^\[auth\]|passed|failed' | ForEach-Object { $_.Line.Trim() } | Out-Host
    if ($LASTEXITCODE -ne 0) { Fail 'sign-in did not complete' }
  }
}
if ($AuthOnly) { Write-Host '  signed in — .auth\state.json saved'; exit 0 }

# 3. Run ─────────────────────────────────────────────────────────────────
if (-not $OutSuffix) { $OutSuffix = 'deep' }
$env:SKIP_AUTH = '1'
$env:OUT_SUFFIX = $OutSuffix
if ($OutDir) { $env:OUT_DIR = [IO.Path]::GetFullPath($OutDir) } else { Remove-Item Env:OUT_DIR -ErrorAction SilentlyContinue }
$resultsDir = if ($OutDir) { Join-Path $env:OUT_DIR 'results' } else { "results-$OutSuffix" }
$testResultsDir = if ($OutDir) { Join-Path $env:OUT_DIR 'test-results' } else { "test-results-$OutSuffix" }
$reportDir = if ($OutDir) { Join-Path $env:OUT_DIR 'playwright-report' } else { "playwright-report-$OutSuffix" }
$env:DEEP = '1'
if ($Feature) { $env:FEATURE = ($Feature -join ',') } else { Remove-Item Env:FEATURE -ErrorAction SilentlyContinue }
if ($Story) { $env:STORY = ($Story -join ',') } else { Remove-Item Env:STORY -ErrorAction SilentlyContinue }
if ($Lifecycle) { $env:LIFECYCLE = ($Lifecycle -join ',') } else { Remove-Item Env:LIFECYCLE -ErrorAction SilentlyContinue }

$projects = switch ($Ui) { 'classic' { @('--project=classic') } 'new-ui' { @('--project=new-ui') } default { @('--project=classic', '--project=new-ui') } }
$runArgs = @('playwright', 'test') + $projects
if ($Headed) { $runArgs += @('--headed', '--workers=1') }

Step "Running the lifecycle checklist — feature: $(if ($Feature) { $Feature -join ',' } else { 'all' }) · UI: $Ui · output: $resultsDir"
Warn "this WRITES marked rows to the target record (created → edited → deleted) on $(if ($env:CRM_CLASSIC_URL) { $env:CRM_CLASSIC_URL } else { 'the default local CRM' }); lifecycles run serially"
foreach ($d in @($resultsDir, $testResultsDir, $reportDir)) { Remove-Item -Recurse -Force $d -ErrorAction SilentlyContinue }
Invoke-Native npx $runArgs | Select-String -Pattern '^\s+(ok|x|-)\s|passed|failed|skipped|flaky|\[results\]' | ForEach-Object { $_.Line.Trim() } | Out-Host
$runExit = $LASTEXITCODE

# 4. Render + summarise ──────────────────────────────────────────────────
$resultsJson = Join-Path $resultsDir 'results.json'
if (-not (Test-Path $resultsJson)) { Fail "no results written ($resultsDir) — see $testResultsDir for errors" }
# A clean run keeps no HTML report (consolidation, 2026-11-18): results.json carries everything; a
# failed run keeps the report for debugging.
if ($runExit -eq 0) { Remove-Item -Recurse -Force $reportDir -ErrorAction SilentlyContinue }

Step 'Results'
# summary.md is not stored: render it from results.json for the console.
$lines = @(Invoke-Native npx @('tsx', 'src/report/rerender.ts', "$resultsDir"))
$lines | Select-Object -First 3 | Out-Host
$lines | Where-Object { $_ -match '^\| \d{6,} \|' } | Out-Host
$fails = ($lines | Select-String -Pattern '❌ FAIL <sub>').Count
$warns = ($lines | Select-String -Pattern '⚠️ WARN <sub>').Count
$diffs = ($lines | Select-String -Pattern '🟠 DIFF').Count
$matches = ($lines | Select-String -Pattern '🟢 MATCH').Count
Write-Host "`nChecks: $fails failed · $warns warnings · Cross-UI: $matches match · $diffs differ" -ForegroundColor $(if ($fails) { 'Yellow' } else { 'Green' })
Write-Host "Results : $(Resolve-Path $resultsJson)"
Write-Host "Comment : rendered by readiness-verdict (Verify-Readiness.ps1 -Story <id> -DryRun → runs\<id>\comment.html)"
if ($runExit -ne 0) { Write-Host "Report  : npx playwright show-report `"$reportDir`"" }

if ($Open) {
  if ($runExit -ne 0) { Start-Process powershell -ArgumentList '-NoExit', '-Command', "Set-Location '$PSScriptRoot'; npx playwright show-report '$reportDir'" | Out-Null }
  Invoke-Item $resultsDir
}
exit $runExit
