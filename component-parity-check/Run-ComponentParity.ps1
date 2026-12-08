<#
.SYNOPSIS
  Read-only Classic vs SKY UX section / tab parity: sign-in → run both UIs → summary + ADO comment bodies.

.DESCRIPTION
  Runs tests/section-parity.spec.ts and tests/tab-parity.spec.ts for the selected feature / story.
  Nothing is written to the CRM (the write blocker aborts any save / execute call). Run SKY UX with the
  feature filter bypassed (featureFilter.bypass or a crmbf user) so unreleased tabs and sections render.

    .\Run-ComponentParity.ps1 -Story 4017420 -Open
    .\Run-ComponentParity.ps1 -Feature wealth-and-ratings-page-model-scores-and-ratings -Ui new-ui
#>
[CmdletBinding()]
param(
  [string[]]$Feature,
  [string[]]$Story,
  [ValidateSet('classic', 'new-ui', 'both')][string]$Ui = 'both',
  [string]$OutSuffix = 'parity',
  # One output folder for everything (results\, test-results\, playwright-report\ inside it) —
  # readiness-verdict passes runs\<story>; when empty the OutSuffix sibling folders apply.
  [string]$OutDir = '',
  [switch]$SkipAuth,
  [switch]$Open,
  [switch]$Headed
)

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
try { [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false) } catch { }

function Step($msg) { Write-Host "`n▶ $msg" -ForegroundColor Cyan }
function Fail($msg) { Write-Host "✗ $msg" -ForegroundColor Red; exit 1 }
function Warn($msg) { Write-Host "! $msg" -ForegroundColor Yellow }

# Runs a native command with stderr merged as plain strings (Windows PowerShell 5.1 would otherwise turn
# every stderr line into a terminating error under $ErrorActionPreference = 'Stop').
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

if (-not (Test-Path 'node_modules\.bin\playwright.cmd')) {
  Step 'Installing dependencies'
  Invoke-Native npm @('install') | Out-Host
}
# Feature configs are also read from the sibling form-lifecycle-check (read-only); its own packages are not needed.

if (-not $SkipAuth) {
  # A previous run in this PowerShell session leaves SKIP_AUTH=1, which drops the auth project from
  # playwright.config.ts — "--project=auth" would then fail at once and look like a sign-in failure.
  Remove-Item Env:SKIP_AUTH -ErrorAction SilentlyContinue
  Step 'Checking sign-in for classic + new UI'
  Invoke-Native npx @('playwright', 'test', '--project=auth') | Select-String -Pattern '^\[auth\]|passed|failed' | ForEach-Object { $_.Line.Trim() } | Out-Host
  if ($LASTEXITCODE -ne 0) {
    $headedMinutes = if ($env:AUTH_HEADED_TIMEOUT_MS) { [math]::Round([double]$env:AUTH_HEADED_TIMEOUT_MS / 60000) } else { 4 }
    Warn "headless sign-in failed — opening a browser window; complete the Blackbaud ID sign-in there (up to $headedMinutes min)"
    Invoke-Native npx @('playwright', 'test', '--project=auth', '--headed') | Select-String -Pattern '^\[auth\]|passed|failed' | ForEach-Object { $_.Line.Trim() } | Out-Host
    if ($LASTEXITCODE -ne 0) { Fail 'sign-in did not complete' }
  }
}

$env:SKIP_AUTH = '1'
$env:OUT_SUFFIX = $OutSuffix
if ($OutDir) { $env:OUT_DIR = [IO.Path]::GetFullPath($OutDir) } else { Remove-Item Env:OUT_DIR -ErrorAction SilentlyContinue }
$resultsDir = if ($OutDir) { Join-Path $env:OUT_DIR 'results' } else { "results-$OutSuffix" }
$testResultsDir = if ($OutDir) { Join-Path $env:OUT_DIR 'test-results' } else { "test-results-$OutSuffix" }
$reportDir = if ($OutDir) { Join-Path $env:OUT_DIR 'playwright-report' } else { "playwright-report-$OutSuffix" }
if ($Feature) { $env:FEATURE = (($Feature | ForEach-Object { $_ -split '[,;\s]+' }) -join ',') } else { Remove-Item Env:FEATURE -ErrorAction SilentlyContinue }
if ($Story) { $env:STORY = (($Story | ForEach-Object { $_ -split '[,;\s]+' }) -join ',') } else { Remove-Item Env:STORY -ErrorAction SilentlyContinue }

$projects = switch ($Ui) { 'classic' { @('--project=classic') } 'new-ui' { @('--project=new-ui') } default { @('--project=classic', '--project=new-ui') } }
$runArgs = @('playwright', 'test') + $projects
if ($Headed) { $runArgs += @('--headed') }

Step "Running section parity — feature: $(if ($Feature) { $env:FEATURE } else { 'all' }) · story: $(if ($Story) { $env:STORY } else { 'all' }) · UI: $Ui (read-only)"
foreach ($d in @($resultsDir, $testResultsDir, $reportDir)) { Remove-Item -Recurse -Force $d -ErrorAction SilentlyContinue }
Invoke-Native npx $runArgs | Select-String -Pattern '^\s+(ok|x|-)\s|passed|failed|skipped|\[results\]|No tests found' | ForEach-Object { $_.Line.Trim() } | Out-Host
$runExit = $LASTEXITCODE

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
Write-Host "`nChecks: $fails failed · $warns warnings · Cross-UI: $matches match · $diffs differ" -ForegroundColor $(if ($fails -or $diffs) { 'Yellow' } else { 'Green' })
Write-Host "Results : $(Resolve-Path $resultsJson)"
Write-Host "Comment : rendered by readiness-verdict (Verify-Readiness.ps1 -Story <id> -DryRun → runs\<id>\comment.html)"
if ($runExit -ne 0) { Write-Host "Report  : npx playwright show-report `"$reportDir`"" }

if ($Open) { Invoke-Item $resultsDir }
exit $runExit
