<#
.SYNOPSIS
  Classic ↔ SKY UX allowlist-compare orchestrator: story → temp run folder → (data via test-data-forge) → capture both UIs → post to ADO → clean up.

.DESCRIPTION
  Deterministic muscle behind readiness-evidence-poster/SKILL.md. NOTHING is stored in the repo:
  snips and the manifest live in %TEMP%\classic-skyux-allowlist\<run> and are deleted after posting.
  The ADO comment format differs per spec type (action / form / section / tab — see src/templates.ts).

  Three entry modes:

    # Phase 0 + 1 — tag gate, then resolve story → spec, create %TEMP% run folder + manifest.json
    .\Run-EvidencePoster.ps1 -Story 4042041
    .\Run-EvidencePoster.ps1 -Guid 970a952b-5838-46ca-a3a6-2385459947df -SpecType form -Name "Contact Information"

    # Phase 0 — story / parent feature carries a skip tag (SKIP= in the -Story output): comment and stop
    .\Run-EvidencePoster.ps1 -NotTested -RunFolder <run> -NotTestedStory 4042041   # add -DryRun to preview

    # Phase 1 (last step) — legacy-only visibility check; if legacy-only, tag 'Deferred' + comment and stop
    .\Run-EvidencePoster.ps1 -LegacyCheck -RunFolder <run> -PageFile <page spec> -ElementId <guid>
    .\Run-EvidencePoster.ps1 -Defer -RunFolder <run> -DeferStory 4042041   # add -DryRun to preview

    # Phase 3 — execute nav-plan.json against local classic + SKY UX (src/capture.ts), UI snips into the temp folder
    .\Run-EvidencePoster.ps1 -Capture -RunFolder $env:TEMP\classic-skyux-allowlist\4042041-contact-information

    # Phase 4 — run the matching spec-type checklist (tab/section/action/form) via form-lifecycle-check, both UIs
    .\Run-EvidencePoster.ps1 -Test -RunFolder $env:TEMP\classic-skyux-allowlist\4042041-contact-information   # add -Deep for the form lifecycle

    # Phase 5 — upload snips, post the spec-type-formatted comment WITH the test results, DELETE the temp folder
    .\Run-EvidencePoster.ps1 -Post -RunFolder $env:TEMP\classic-skyux-allowlist\4042041-contact-information -PostStory 4042041
    # add -DryRun to print the comment (full or BLOCKED) without posting

  Requirements: Node 20+, Google Chrome, ADO_PAT (Work Items: Read; Read & Write for -Post),
  form-lifecycle-check installed next to this folder (its spec-type tests run in -Test),
  config.json (copy config.template.json: classic baseUrl/database, SKY host, browser options),
  skyux-spa-infinity running via `ng serve` for the SKY side of -Capture,
  test-data-forge already configured (local DB confirmation done once).
#>
[CmdletBinding(DefaultParameterSetName = 'Resolve')]
param(
  # ── Phase 1: resolve ──────────────────────────────────────────────────
  [Parameter(ParameterSetName = 'Resolve')][int]$Story,
  [Parameter(ParameterSetName = 'Resolve')][string]$Guid,
  [Parameter(ParameterSetName = 'Resolve')][ValidateSet('action', 'form', 'section', 'tab')][string]$SpecType,
  [Parameter(ParameterSetName = 'Resolve')][string]$Name,

  # ── Phase 3: capture ──────────────────────────────────────────────────
  [Parameter(ParameterSetName = 'Capture', Mandatory)][switch]$Capture,

  # ── Phase 4: run the spec-type checklist ───────────────────────────────
  [Parameter(ParameterSetName = 'Test', Mandatory)][switch]$Test,
  [Parameter(ParameterSetName = 'Test')][switch]$Deep,

  # ── Phase 5: post ─────────────────────────────────────────────────
  [Parameter(ParameterSetName = 'Post', Mandatory)][switch]$Post,
  [Parameter(ParameterSetName = 'Post', Mandatory)][int]$PostStory,
  # Print the rendered comment instead of uploading/posting it; the run folder is kept.
  [Parameter(ParameterSetName = 'Post')]
  [Parameter(ParameterSetName = 'Defer')]
  [Parameter(ParameterSetName = 'NotTested')][switch]$DryRun,

  # ── Phase 1 (after resolve): legacy-only visibility check ─────────────
  [Parameter(ParameterSetName = 'LegacyCheck', Mandatory)][switch]$LegacyCheck,
  [Parameter(ParameterSetName = 'LegacyCheck', Mandatory)][string]$PageFile,
  [Parameter(ParameterSetName = 'LegacyCheck', Mandatory)][string]$ElementId,

  # ── Legacy component: tag the story 'Deferred' + comment, end the run ──
  [Parameter(ParameterSetName = 'Defer', Mandatory)][switch]$Defer,
  [Parameter(ParameterSetName = 'Defer', Mandatory)][int]$DeferStory,

  # ── Tag gate: story / parent tagged with a skip tag → "not testing" comment, end the run ──
  [Parameter(ParameterSetName = 'NotTested', Mandatory)][switch]$NotTested,
  [Parameter(ParameterSetName = 'NotTested', Mandatory)][int]$NotTestedStory,

  [Parameter(ParameterSetName = 'Capture', Mandatory)]
  [Parameter(ParameterSetName = 'Test', Mandatory)]
  [Parameter(ParameterSetName = 'Post', Mandatory)]
  [Parameter(ParameterSetName = 'LegacyCheck', Mandatory)]
  [Parameter(ParameterSetName = 'Defer', Mandatory)]
  [Parameter(ParameterSetName = 'NotTested', Mandatory)]
  [string]$RunFolder
)

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

function Step($msg) { Write-Host "`n▶ $msg" -ForegroundColor Cyan }
function Fail($msg) { Write-Host "✗ $msg" -ForegroundColor Red; exit 1 }

# PAT resolution: ADO_PAT env var → env var named by config ado.patEnv → ado.pat value in config.json.
function Resolve-AdoPat {
  if ($env:ADO_PAT) { return $true }
  $cfg = Join-Path $PSScriptRoot 'config.json'
  if (Test-Path $cfg) {
    $ado = (Get-Content $cfg -Raw | ConvertFrom-Json).ado
    if ($ado.patEnv) {
      $v = [Environment]::GetEnvironmentVariable($ado.patEnv)
      if ($v) { $env:ADO_PAT = $v; return $true }
    }
    if ($ado.pat) { $env:ADO_PAT = $ado.pat; return $true }
  }
  return $false
}

# 0. Dependencies (shared with form-lifecycle-check) ─────────────────────────
$runner = Join-Path $PSScriptRoot '..\form-lifecycle-check'
if (-not (Test-Path (Join-Path $runner 'node_modules\.bin\playwright.cmd'))) {
  Step 'Installing form-lifecycle-check dependencies (first run)'
  Push-Location $runner; npm install | Out-Host; Pop-Location
  if ($LASTEXITCODE -ne 0) { Fail 'npm install failed' }
}
$tsx = Join-Path $runner 'node_modules\.bin\tsx.cmd'

switch ($PSCmdlet.ParameterSetName) {

  'Resolve' {
    if (-not $Story -and -not $Guid) { Fail 'Provide -Story <id> or -Guid <spec-guid>.' }
    if ($Story -and -not (Resolve-AdoPat)) { Fail 'no ADO PAT (Work Items: Read) — set ADO_PAT, or ado.patEnv / ado.pat in config.json' }
    Step 'Resolving story → spec and creating the temp run folder (nothing stored in the repo)'
    $args = @()
    if ($Story) { $args += @('--story', $Story) }
    if ($Guid) { $args += @('--guid', $Guid) }
    if ($SpecType) { $args += @('--spec-type', $SpecType) }
    if ($Name) { $args += @('--name', $Name) }
    $resolveOut = & $tsx src/resolve.ts -- @args
    $resolveExit = $LASTEXITCODE
    $resolveOut | ForEach-Object { Write-Host $_ }
    if ($resolveExit -ne 0) { Fail 'resolution failed' }
    if ($resolveOut -match '^SKIP=') {
      Write-Host "`nNot testing: the story or its parent carries a skip tag. Post the reason with -NotTested (command above) — no Phases 1-5." -ForegroundColor Yellow
      return
    }
    Write-Host "`nNext: run the test-data-forge skill with the GUID in manifest.json," -ForegroundColor Green
    Write-Host 'record navClassic/navSkyux + record id in the manifest, then re-run with -Capture.' -ForegroundColor Green
  }

  'Capture' {
    if (-not (Test-Path (Join-Path $RunFolder 'nav-plan.json'))) { Fail "no nav-plan.json in $RunFolder — Phase 2 writes it from the data-forge navigation output" }
    $config = Join-Path $PSScriptRoot 'config.json'
    if (-not (Test-Path $config)) { Fail 'config.json missing — copy config.template.json and fill in the local classic/SKY URLs' }
    Step "Executing nav-plan.json against local classic + SKY UX (read-only; UI snips)"
    & $tsx src/capture.ts -- --run (Resolve-Path $RunFolder) --config $config
    if ($LASTEXITCODE -ne 0) { Fail 'capture failed' }
  }

  'Test' {
    $manifest = Get-Content (Join-Path $RunFolder 'manifest.json') | ConvertFrom-Json
    if (-not $manifest.story) { Fail 'manifest has no story id — the checklist run is selected by story' }
    if ($Deep -and $manifest.specType -ne 'form') { Fail '-Deep only applies to form specs' }

    # Point form-lifecycle-check at the SAME environment capture used (config.json), not its built-in UAT
    # defaults, and switch SKY into local dev mode so the local ng-serve bundle / local CRM is tested.
    $cfg = Get-Content (Join-Path $PSScriptRoot 'config.json') -Raw | ConvertFrom-Json
    $env:CRM_CLASSIC_URL = $cfg.classic.baseUrl.TrimEnd('/')
    $env:CRM_CLASSIC_DB = $cfg.classic.databaseName
    $env:CRM_NEWUI_URL = $cfg.sky.hostUrl.TrimEnd('/')
    $env:CRM_ENVID = $cfg.sky.envId
    $env:CRM_SVCID = if ($cfg.sky.svcId) { $cfg.sky.svcId } else { 'ecrmsky' }
    $prevEap = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
    $devUrl = & $tsx src/sky-dev-url.ts -- --config (Join-Path $PSScriptRoot 'config.json') 2>&1 | ForEach-Object { "$_" }
    $devExit = $LASTEXITCODE; $ErrorActionPreference = $prevEap
    if ($devExit -eq 0 -and $devUrl) { $env:CRM_SKY_DEV_URL = ([string]($devUrl | Select-Object -Last 1)).Trim() }
    else { Remove-Item Env:CRM_SKY_DEV_URL -ErrorAction SilentlyContinue; Write-Host "! SKY dev mode off: $devUrl" -ForegroundColor Yellow }
    if ($cfg.browser.channel) { $env:PW_CHANNEL = $cfg.browser.channel }

    # Section, tab and action stories run in ../component-parity-check (read-only: forms cancelled,
    # confirmations declined, writes blocked); never in form-lifecycle-check, whose STORY filter does not narrow
    # its data-WRITING lifecycles. Form stories keep running form-lifecycle-check's lifecycle. The parity runner
    # keeps its own configs in src\config\{sections,tabs,actions} (generated ones in their git-ignored generated\ folder) and also reads form-lifecycle-check's configs.
    $kind = $manifest.specType
    $isParity = $kind -in @('section', 'tab', 'action')
    $parityRunner = Join-Path $PSScriptRoot '..\component-parity-check'
    $configDirs = @(Join-Path $runner 'src\config\features')
    if ($isParity) { $configDirs = @((Join-Path $parityRunner "src\config\$($kind)s"), (Join-Path $parityRunner "src\config\$($kind)s\generated")) + $configDirs }
    $findFeatureFile = {
      Get-ChildItem $configDirs -Filter *.ts -ErrorAction SilentlyContinue |
        Where-Object { Select-String -Path $_.FullName -Pattern "storyId:\s*$($manifest.story)\b" -Quiet } | Select-Object -First 1
    }

    # The config whose tab / section / action carries this story id.
    $featureFile = & $findFeatureFile
    if (-not $featureFile -and $isParity) {
      # Generate it from the page spec: component GUID (Phase 1) + test record (Phase 2, test-data-forge).
      if (-not $manifest.guid) { Fail "manifest has no $kind guid — resolve the story first (Phase 1)" }
      if (-not $manifest.record.id) { Fail 'manifest has no test record — record the test-data-forge record (Phase 2) in manifest.record first' }
      if (-not (Test-Path (Join-Path $parityRunner 'node_modules\.bin\tsx.cmd'))) { Push-Location $parityRunner; npm install | Out-Host; Pop-Location }
      Step "Generating the $kind config for story $($manifest.story) from the page spec"
      $genArgs = @("src/tools/new-$kind-config.ts", '--guid', $manifest.guid, '--story', $manifest.story, '--record', $manifest.record.id, '--record-label', "$($manifest.record.label)")
      # The same GUID can live on several pages; the nav plan (Phase 2) knows which page this story is about.
      $navPlan = Join-Path $RunFolder 'nav-plan.json'
      if (Test-Path $navPlan) {
        $planPageId = (Get-Content $navPlan -Raw | ConvertFrom-Json).pageId
        if ($planPageId) { $genArgs += @('--page', $planPageId) }
      }
      Push-Location $parityRunner
      $prevEap = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
      & (Join-Path $parityRunner 'node_modules\.bin\tsx.cmd') @genArgs 2>&1 | ForEach-Object { "$_" } | Out-Host
      $genExit = $LASTEXITCODE; $ErrorActionPreference = $prevEap
      Pop-Location
      if ($genExit -eq 2) { Fail 'SKY UX cannot render this section type (only DataList, ListBuilder, DataForm, UIWidget) — nothing to test' }
      if ($genExit -ne 0 -and -not (Test-Path $navPlan)) { Write-Host '! if the GUID is on several pages, write nav-plan.json (Phase 2) so its pageId selects the page' -ForegroundColor Yellow }
      if ($genExit -ne 0) { Fail "$kind config generation failed (see above)" }
      $featureFile = & $findFeatureFile
    }
    if (-not $featureFile) { Fail "no feature config references story $($manifest.story) — action stories: Run-FormLifecycle.ps1 -Stories …" }
    $featureKey = ([regex]::Match((Get-Content $featureFile.FullName -Raw), "key:\s*'([^']+)'")).Groups[1].Value
    $env:FEATURE = $featureKey
    Step "Environment: classic $env:CRM_CLASSIC_URL ($env:CRM_CLASSIC_DB) · SKY $env:CRM_NEWUI_URL envid=$env:CRM_ENVID$(if ($env:CRM_SKY_DEV_URL) { ' · dev mode: local' }) · browser $env:PW_CHANNEL · config $featureKey"

    if ($isParity) {
      # Selected by story alone: tabs / actions read from form-lifecycle-check configs get derived keys there.
      Remove-Item Env:FEATURE -ErrorAction SilentlyContinue
      Step "Running $kind parity (component-parity-check, read-only), both UIs"
      & (Join-Path $parityRunner 'Run-ComponentParity.ps1') -Story $manifest.story -Ui both
    } else {
      # Run-FormLifecycle.ps1 takes no -Mode: main runs only the deep (data-writing) lifecycle; the
      # cancel-only safe mode is parked on form-lifecycle-check branch backlog/safe-mode.
      Step "Running the $($manifest.specType) checklist (tests/form-lifecycle.spec.ts — deep lifecycle, writes and removes marked rows), both UIs"
      & (Join-Path $runner 'Run-FormLifecycle.ps1') -Feature $featureKey -Story $manifest.story -Ui both
    }
    if ($LASTEXITCODE -ne 0) { Write-Host '! checklist reported failures — record them in testResults anyway; the comment is a report' -ForegroundColor Yellow }
    Write-Host "`nNext: copy the checklist results (PASS/FAIL per check, per UI) into manifest.testResults," -ForegroundColor Green
    Write-Host 'then re-run with -Post. The post step refuses to run without testResults.' -ForegroundColor Green
  }

  'Post' {
    # No evidence gate here — post-comment.ts posts the full report when the pack
    # is complete, or a BLOCKED report (reasons + failure screenshot) when it is not.
    if (-not (Resolve-AdoPat)) { Fail 'no ADO PAT (Work Items: Read & Write) — set ADO_PAT, or ado.patEnv / ado.pat in config.json' }
    Step "Posting the $((Get-Content (Join-Path $RunFolder 'manifest.json') | ConvertFrom-Json).specType)-formatted evidence comment to story $PostStory"
    & $tsx src/post-comment.ts -- --run-folder (Resolve-Path $RunFolder) --story $PostStory $(if ($DryRun) { '--dry-run' })
    if ($LASTEXITCODE -ne 0) { Fail 'ADO post failed' }
  }

  'LegacyCheck' {
    # Evaluate the component's own Visible= expression and every ancestor's (section, tab, nested tab)
    # in the SKY UX context (src/legacy-check.ts, shared with readiness-verdict's resolver): each flag of
    # config.json → legacy.conditions has a fixed SKY UX value (a positive flag such as Page.Fields!ISOLDPAGE
    # is false; a "Not X" flag such as "Not Globals.IsWebShell" fixes X to true) and every other term is
    # unknown. Only an expression that can NEVER be true in SKY UX is legacy-only — "ISOLDPAGE Or <non-legacy>"
    # is not deferred, because the other branch can still show the component. Each match carries the reason.
    if (-not (Test-Path (Join-Path $PSScriptRoot 'config.json'))) { Fail 'no config.json — copy config.template.json' }
    $manifestPath = Join-Path $RunFolder 'manifest.json'
    if (-not (Test-Path $manifestPath)) { Fail "no manifest.json in $RunFolder — run Phase 1 (-Story) first" }
    $prevEap = $ErrorActionPreference; $ErrorActionPreference = 'Continue'
    $out = & $tsx src/legacy-check.ts -- --page-file $PageFile --element-id $ElementId --config (Join-Path $PSScriptRoot 'config.json') 2>&1
    $checkExit = $LASTEXITCODE; $ErrorActionPreference = $prevEap
    if ($checkExit -ne 0) { Fail "legacy check failed: $($out -join "`n")" }
    $result = ($out | Where-Object { "$_" -like '{*' } | Select-Object -Last 1) | ConvertFrom-Json
    $scopes = @($result.visibleConditions)
    $legacyHits = @($result.matches)
    $legacy = [ordered]@{ checkedAt = (Get-Date).ToUniversalTime().ToString('o'); pageFile = $PageFile; elementId = $ElementId; legacyOnly = [bool]$result.legacyOnly; visibleConditions = $scopes; matches = $legacyHits; notes = @($result.notes) }
    $m = Get-Content $manifestPath -Raw | ConvertFrom-Json
    $m | Add-Member legacy $legacy -Force
    $m | ConvertTo-Json -Depth 8 | Set-Content $manifestPath -Encoding utf8
    Step "Legacy visibility check for $ElementId"
    if ($scopes) { $scopes | ForEach-Object { Write-Host "  Visible on $($_.scope): $($_.expression)" } } else { Write-Host '  no Visible= condition on the component or its ancestors' }
    $result.notes | ForEach-Object { Write-Host "  ! $_" -ForegroundColor DarkYellow }
    if ($legacyHits) {
      $legacyHits | ForEach-Object { Write-Host "  ✗ legacy: '$($_.condition)' in $($_.scope)" -ForegroundColor Yellow }
      ($legacyHits | ForEach-Object { $_.reason } | Where-Object { $_ } | Select-Object -Unique) | ForEach-Object { Write-Host "    why it fails: $_" -ForegroundColor Yellow }
      Write-Host "LEGACY=deferred — run: .\Run-EvidencePoster.ps1 -Defer -RunFolder <RUN_FOLDER> -DeferStory $($m.story)" -ForegroundColor Yellow
    } else {
      Write-Host 'LEGACY=none — continue with Phase 2' -ForegroundColor Green
    }
  }

  'Defer' {
    $manifest = Get-Content (Join-Path $RunFolder 'manifest.json') -Raw | ConvertFrom-Json
    if (-not $manifest.legacy.legacyOnly) { Fail 'manifest.legacy.legacyOnly is not true — run -LegacyCheck first; only legacy-only components are deferred' }
    if (-not (Resolve-AdoPat)) { Fail 'no ADO PAT (Work Items: Read & Write) — set ADO_PAT, or ado.patEnv / ado.pat in config.json' }
    $cfg = Get-Content (Join-Path $PSScriptRoot 'config.json') -Raw | ConvertFrom-Json
    $tag = if ($cfg.legacy.tag) { $cfg.legacy.tag } else { 'Deferred' }
    $h = @{ Authorization = 'Basic ' + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$env:ADO_PAT")) }
    $api = "$($cfg.ado.orgUrl.TrimEnd('/'))/$($cfg.ado.project)/_apis/wit/workitems/$DeferStory"
    $esc = { param($s) [System.Net.WebUtility]::HtmlEncode([string]$s) }
    $rows = ($manifest.legacy.matches | ForEach-Object { "<tr><td>$(& $esc $_.scope)</td><td><code>$(& $esc $_.expression)</code></td><td><code>$(& $esc $_.condition)</code></td></tr>" }) -join ''
    $reasons = @($manifest.legacy.matches | ForEach-Object { $_.reason } | Where-Object { $_ } | Select-Object -Unique)
    $why = if ($reasons) { ($reasons | ForEach-Object { "<p><b>Why the condition fails in SKY UX:</b> $(& $esc $_).</p>" }) -join '' } else { '' }
    $comment = "<p>We are not supporting this because of this condition and added the <b>$(& $esc $tag)</b> tag.</p>" +
      "<table><tr><th>Applies to</th><th>Visible condition</th><th>Legacy flag</th></tr>$rows</table>" +
      $why +
      "<p><i>Spec GUID: $($manifest.guid) · component is visible only in the legacy UI, so no classic ↔ SKY UX verification was run.</i></p>"

    $current = (Invoke-RestMethod -Headers $h "$($api)?fields=System.Tags&api-version=7.1").fields.'System.Tags'
    $tags = @(($current -split ';') | ForEach-Object { $_.Trim() } | Where-Object { $_ })
    $needsTag = -not ($tags | Where-Object { $_ -ieq $tag })
    Step "Deferring story $DeferStory (legacy-only visibility)"
    if ($DryRun) {
      Write-Host "--- DRY RUN (nothing changed) ---"
      Write-Host "tags: $($tags -join '; ')$(if ($needsTag) { " → + $tag" } else { " (already has $tag)" })"
      Write-Host "comment:`n$comment"
      return
    }
    if ($needsTag) {
      $patch = ConvertTo-Json -Depth 3 -InputObject @(@{ op = 'add'; path = '/fields/System.Tags'; value = (($tags + $tag) -join '; ') })
      $null = Invoke-RestMethod -Method Patch -Headers $h -ContentType 'application/json-patch+json' -Body $patch "$($api)?api-version=7.1"
      Write-Host "tag added: $tag"
    } else { Write-Host "tag already present: $tag" }
    $body = ConvertTo-Json -InputObject @{ text = $comment }
    $c = Invoke-RestMethod -Method Post -Headers $h -ContentType 'application/json' -Body ([Text.Encoding]::UTF8.GetBytes($body)) "$($api)/comments?api-version=7.1-preview.4"
    Write-Host "comment posted: $($c.url)"
    Remove-Item -Recurse -Force $RunFolder
    Write-Host 'temp run folder deleted — run ends here (no Phases 2–5 for legacy-only components)'
  }

  'NotTested' {
    $manifest = Get-Content (Join-Path $RunFolder 'manifest.json') -Raw | ConvertFrom-Json
    if (-not $manifest.skip.tags) { Fail 'manifest.skip is empty — only stories whose story / parent carries a skip tag are marked not tested (see -Story output)' }
    if (-not (Resolve-AdoPat)) { Fail 'no ADO PAT (Work Items: Read & Write) — set ADO_PAT, or ado.patEnv / ado.pat in config.json' }
    $cfg = Get-Content (Join-Path $PSScriptRoot 'config.json') -Raw | ConvertFrom-Json
    $h = @{ Authorization = 'Basic ' + [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$env:ADO_PAT")) }
    $api = "$($cfg.ado.orgUrl.TrimEnd('/'))/$($cfg.ado.project)/_apis/wit/workitems/$NotTestedStory"
    $esc = { param($s) [System.Net.WebUtility]::HtmlEncode([string]$s) }
    $tagList = ($manifest.skip.tags | ForEach-Object { "<b>$(& $esc $_)</b>" }) -join ', '
    $rows = ($manifest.skip.matches | ForEach-Object { "<tr><td>$(& $esc $_.tag)</td><td>$(& $esc $_.source) #$($_.id)</td><td>$(& $esc $_.title)</td></tr>" }) -join ''
    $comment = "<p>Not going to test this story because it is tagged $tagList.</p>" +
      "<table><tr><th>Tag</th><th>On</th><th>Title</th></tr>$rows</table>" +
      "<p><i>No classic ↔ SKY UX verification was run. Remove the tag and re-run the allowlist agent if this changes.</i></p>"

    Step "Marking story $NotTestedStory as not tested (skip tag: $($manifest.skip.tags -join ', '))"
    $existing = (Invoke-RestMethod -Headers $h "$($api)/comments?api-version=7.1-preview.4").comments | Where-Object { $_.text -like '*Not going to test this story because it is tagged*' -or $_.text -like '*We are not supporting this because of this condition*' }
    if ($DryRun) {
      Write-Host '--- DRY RUN (nothing posted) ---'
      if ($existing) { Write-Host "(a 'not going to test' comment already exists: $($existing[0].id) — a real run would skip posting)" }
      Write-Host "comment:`n$comment"
      return
    }
    if ($existing) { Write-Host "already commented ($($existing[0].id)) — not posting again" }
    else {
      $c = Invoke-RestMethod -Method Post -Headers $h -ContentType 'application/json' -Body ([Text.Encoding]::UTF8.GetBytes((ConvertTo-Json -InputObject @{ text = $comment }))) "$($api)/comments?api-version=7.1-preview.4"
      Write-Host "comment posted: $($c.url)"
    }
    Remove-Item -Recurse -Force $RunFolder
    Write-Host 'temp run folder deleted — run ends here (story not tested)'
  }
}
