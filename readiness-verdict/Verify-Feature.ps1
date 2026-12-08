<#
.SYNOPSIS
  Verify the allowlist readiness of every testing story of an ADO feature (or epic), one after another, and
  write one table: story, kind, verdict, seconds, verdict file.

.DESCRIPTION
  Wraps Verify-Readiness.ps1. Stories are listed from ADO by src\feature-stories.ts (Tab / Section / Action /
  Action Group / Action Group Item / Summary Section titles; Removed stories skipped, Closed ones with
  -IncludeClosed). Each story runs in the same order it has in ADO; a failure never stops the loop. Sections
  run before actions so a hidden section is known before its actions are tried.

    .\Verify-Feature.ps1 -Feature 3610843              # every open testing story of the feature — each story's comment is
                                                        # POSTED by its own run (default since 2026-12-08; only ENV_MISMATCH never posts)
    .\Verify-Feature.ps1 -Feature 3610843 -NoPost       # old behavior: render runs\<story>\comment.html per story, post later
    .\Verify-Feature.ps1 -Feature 3610843 -ResolveOnly  # FIRST: the pre-run pass — legacy gate + component GUID + record per
                                                        # story, no browsers (seconds per story); DEFERRED rows are tagged and the
                                                        # rest forge-checked BEFORE the full run (SKILL.md §3)
    .\Verify-Feature.ps1 -Feature 3610843 -Only 4017400,4017401   # a subset (re-runs after a fix)
    .\Verify-Feature.ps1 -Epic 4080261                  # every feature of the epic
    .\Verify-Feature.ps1 -Feature 3610843 -IncludeClosed

  Story-wise data is the only thing stored: each story keeps everything under runs\<story>\ (resolve,
  results, verdict, comment preview, and this script's run.log). NOTHING is stored per feature
  (person's decision, 2026-11-18): the summary table is printed at the end, and the feature status
  comment is derived live from runs\<story>\verdict.json by src\post-feature-status.ts. Each story's ADO
  comment is POSTED as part of its own run (posting is Verify-Readiness.ps1's default since 2026-12-08,
  standing gos 2026-11-17/18/19; every run adds its comment — existing comments are never considered or
  deleted, person's instruction 2026-12-08). With -NoPost the old behavior is back:
  -DryRun is passed per story, runs\<story>\comment.html is rendered and nothing is uploaded — posting
  then stays per story, Verify-Readiness.ps1 -Story <id> -Post.

  Verdict words: VERIFIED = ready to be allowlisted · REVIEW = both UIs agree but a person must decide
  (hidden for every local record → run test-data-forge, or accept) · FAILED / NOT_VERIFIED = not ready ·
  NEEDS-INPUT = the run stopped for a person (config TODO, missing record) · ENV = environment problem.

  File rules (same as Verify-Readiness.ps1): UTF-8 with BOM, CRLF, Windows PowerShell 5.1 compatible, every
  npm / node call goes through Invoke-Native.
#>
[CmdletBinding()]
param(
  [int]$Feature,
  [int]$Epic,
  [int[]]$Only,
  [switch]$IncludeClosed,
  [switch]$ResolveOnly,
  [switch]$NoPost,
  [switch]$Headed,
  [switch]$SkipAuth
)

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
try { [Console]::OutputEncoding = [Text.UTF8Encoding]::new($false) } catch { }

function Step($msg) { Write-Host "`n▶ $msg" -ForegroundColor Cyan }
function Warn($msg) { Write-Host "! $msg" -ForegroundColor Yellow }
function Fail($msg, [int]$code = 1) { Write-Host "✗ $msg" -ForegroundColor Red; exit $code }
function Invoke-Native {
  param([Parameter(Mandatory)][string]$Command, [string[]]$Arguments = @())
  $previous = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  try {
    & $Command @Arguments 2>&1 | ForEach-Object { if ($_ -is [System.Management.Automation.ErrorRecord]) { $_.Exception.Message } else { [string]$_ } }
  } finally { $ErrorActionPreference = $previous }
}

if (-not $Feature -and -not $Epic) { Fail 'pass -Feature <ado feature id> or -Epic <ado epic id>' 2 }
$runner = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\form-lifecycle-check'))
$tsx = Join-Path $runner 'node_modules\.bin\tsx.cmd'
if (-not (Test-Path $tsx)) { Fail "form-lifecycle-check is not installed ($tsx) — run .\setup.ps1" 2 }
if (-not $env:ADO_PAT) { Fail 'ADO_PAT is not set (Work Items: Read) — the stories are listed from ADO' 2 }

$setName = if ($Feature) { "feature-$Feature" } else { "epic-$Epic" }
# Nothing is stored per feature: the story list goes to a temp file (deleted below), each story's log to
# its own runs\<story>\run.log, and the summary table to the console. Watch progress through the verdicts:
# runs\<story>\verdict.json appears as each story finishes; the run is over when this process exits.
$listFile = [IO.Path]::GetTempFileName()
Write-Host "Progress: runs\<story>\verdict.json appears per finished story · finished when this window closes" -ForegroundColor DarkGray

# 1. The stories, from ADO (never typed by hand)
Step "Listing the testing stories of $setName from ADO → $listFile"
$listArgs = @((Join-Path $PSScriptRoot 'src\feature-stories.ts'))
if ($Feature) { $listArgs += @('--feature', "$Feature") } else { $listArgs += @('--epic', "$Epic") }
if ($IncludeClosed) { $listArgs += '--include-closed' }
$listArgs += @('--out', $listFile)
Invoke-Native $tsx $listArgs | Out-Host
if ($LASTEXITCODE -ne 0) { Fail "listing the stories failed (exit $LASTEXITCODE)" 2 }
$rows = @()
foreach ($line in (Get-Content $listFile -Encoding UTF8 | Where-Object { $_.Trim() })) {
  $p = $line -split "`t"
  if ($p.Count -lt 5) { continue }
  $rows += [pscustomobject]@{ Feature = [int]$p[0]; Story = [int]$p[1]; State = $p[2]; Kind = $p[3]; Title = $p[4] }
}
Remove-Item $listFile -Force -ErrorAction SilentlyContinue
if ($Only) { $rows = @($rows | Where-Object { $Only -contains $_.Story }) }
if (-not $rows.Count) { Fail 'no testing story to run (check the feature id, -Only, -IncludeClosed)' 3 }
# Sections before actions: a section hidden for the record explains its actions' verdicts.
$order = @{ 'tab' = 0; 'section' = 1; 'summary section' = 1; 'action' = 2; 'action group' = 3; 'action group item' = 4 }
$rows = @($rows | Sort-Object @{ Expression = { $_.Feature } }, @{ Expression = { $order[$_.Kind] } }, @{ Expression = { $_.Story } })
Write-Host ("{0} stor{1} to verify: {2}" -f $rows.Count, $(if ($rows.Count -eq 1) { 'y' } else { 'ies' }), (($rows | ForEach-Object { $_.Story }) -join ' '))

# 2. One story at a time through Verify-Readiness.ps1
$verify = Join-Path $PSScriptRoot 'Verify-Readiness.ps1'
$t0 = Get-Date
$results = @()
foreach ($r in $rows) {
  $id = $r.Story
  Step "Story $id ($($r.Kind)) — $($r.Title)"
  $t = Get-Date
  $args = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', $verify, '-Story', "$id")
  # Default: nothing extra — Verify-Readiness posts the comment itself (2026-12-08). -NoPost keeps the old
  # per-story -DryRun (comment.html rendered, nothing uploaded); -ResolveOnly is the pre-run pass.
  if ($ResolveOnly) { $args += '-ResolveOnly' } elseif ($NoPost) { $args += '-DryRun' }
  if ($Headed) { $args += '-Headed' }
  if ($SkipAuth) { $args += '-SkipAuth' }
  # The story's own folder keeps this run's console log too (story-wise data only, nothing per feature).
  # A resolve-only pass logs to resolve.log so it never overwrites a full run's run.log.
  $storyDir = Join-Path (Join-Path $PSScriptRoot 'runs') "$id"
  New-Item -ItemType Directory -Path $storyDir -Force | Out-Null
  $log = Join-Path $storyDir $(if ($ResolveOnly) { 'resolve.log' } else { 'run.log' })
  & powershell @args 2>&1 | Tee-Object -FilePath $log | Out-Host
  $code = $LASTEXITCODE
  $secs = [int]((Get-Date) - $t).TotalSeconds
  $verdictFile = Join-Path $storyDir 'verdict.json'
  $verdict = switch ($code) { 3 { 'NEEDS-INPUT' } 2 { 'ENV' } 4 { 'UNSUPPORTED' } 6 { 'DEFERRED' } default { '' } }
  # Resolve-only writes no verdict.json: exit 0 means the story resolved (legacy gate passed, record + GUID known).
  if ($ResolveOnly -and -not $verdict) { $verdict = if ($code -eq 0) { 'RESOLVED' } else { 'RESOLVE-FAILED' } }
  $note = ''
  if (-not $verdict -and (Test-Path $verdictFile) -and (Get-Item $verdictFile).LastWriteTime -ge $t) {
    try { $v = Get-Content $verdictFile -Raw -Encoding UTF8 | ConvertFrom-Json; $verdict = [string]$v.verdict; $note = [string]($v.blockers | Select-Object -First 1); if (-not $note -and $v.reviews) { $note = [string]($v.reviews | Select-Object -First 1).text } } catch { $verdict = "(verdict.json unreadable)" }
  } elseif (-not $verdict) { $verdict = '(no verdict)' }
  if (-not $note -and $ResolveOnly -and $verdict -eq 'RESOLVED') {
    # The pre-pass table says per story whether the forge data check is still to do (line printed by -ResolveOnly).
    $note = [string](Select-String -Path $log -Pattern 'data check still to do|already has a story' | Select-Object -First 1 | ForEach-Object { $_.Line.Trim() })
  }
  if (-not $note) { $note = [string](Select-String -Path $log -Pattern '^✗' | Select-Object -First 1 | ForEach-Object { $_.Line }) }
  $note = ($note -replace '\s+', ' ')
  if ($note.Length -gt 140) { $note = $note.Substring(0, 139) + '…' }
  Write-Host ("  → {0} · exit {1} · {2}s" -f $verdict, $code, $secs) -ForegroundColor $(if ($verdict -eq 'VERIFIED') { 'Green' } elseif ($verdict -eq 'REVIEW') { 'Yellow' } else { 'Red' })
  $results += [pscustomobject]@{ Story = $id; Kind = $r.Kind; Title = $r.Title; Verdict = $verdict; Secs = $secs; Note = $note }
}

# 3. The table — printed, not stored (per-story data lives in runs\<story>\; the feature status comment
# is derived live from those verdicts by src\post-feature-status.ts).
$modeSuffix = if ($ResolveOnly) { ' (resolve-only pre-check: legacy gate + data check, no UI run)' } else { '' }
$fileName = if ($ResolveOnly) { 'resolve.json' } else { 'verdict.json' }
$md = @("# $setName — allowlist readiness$modeSuffix", '', "Run on $(Get-Date -Format 'yyyy-MM-dd HH:mm') · VERIFIED means ready to be allowlisted; nothing is allowlisted by this tool.", '',
  '| Story | Kind | Title | Verdict | Secs | File | Note |', '|---|---|---|---|---:|---|---|')
$counts = @{}
foreach ($p in $results) {
  $counts[$p.Verdict] = 1 + [int]$counts[$p.Verdict]
  $md += ('| {0} | {1} | {2} | {3} | {4} | runs\{0}\{6} | {5} |' -f $p.Story, $p.Kind, ($p.Title -replace '^Unfinished:\s*', '' -replace '\|', '\|'), $p.Verdict, $p.Secs, ($p.Note -replace '\|', '\|'), $fileName)
}
$md += ''
$md += ('Counts: ' + (($counts.GetEnumerator() | Sort-Object Name | ForEach-Object { "$($_.Name) $($_.Value)" }) -join ' · ') + " · this run $([int]((Get-Date) - $t0).TotalSeconds) s")
Write-Host ''
$md | Out-Host
Write-Host "Per story: runs\<story>\ (verdict.json, run.log, results\, comment.html) · feature status comment: npx tsx src\post-feature-status.ts -- --feature <id>" -ForegroundColor Green
exit 0
