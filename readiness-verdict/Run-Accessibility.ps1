<#
.SYNOPSIS
  Accessibility (WCAG 2.2 AA) audit of one story's component in SKY UX, through the WCAG Accessibility
  Agent (an external Claude Code skill folder with Playwright auditors; see its README).

.DESCRIPTION
  Bridges readiness-verdict to the agent: reads runs\<story>\resolve.json (so nothing is hand-typed),
  picks the auditor for the story's kind, and runs it against the story's SKY UX URL:

    tab                      -> audit-tabs.js
    section (list builder /
             data list)      -> audit-grid.js
    section (data form)      -> audit-view.js
    action that opens a form -> audit-form.js (open.json generated from the action's caption)

  Output: runs\<story>\a11y\report-draft.md + evidence (the agent's DRAFT findings — a person or agent
  verifies them; they do not change the readiness verdict). By default the audit is KEYBOARD-ONLY
  (fast pass, ~1.5-2 min); pass -Narrator for the full pass with a UI Automation (Narrator) reading
  per keyboard step. Run Verify-Readiness.ps1 -Story <id> first
  so resolve.json exists. The agent's browser opens via its launch-browser.js (CDP port 9222) with a
  throwaway profile — corporate SSO usually signs in alone; complete the sign-in if a window asks.

  The agent is BUNDLED with this repository (wcag-accessibility-agent\) — nothing to install separately.

.EXAMPLE
  .\Run-Accessibility.ps1 -Story 4017676
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory)][int]$Story,
  [int]$Port = 9222,
  [switch]$KeepBrowser,
  # Default is the faster keyboard-only pass (~35-40 s less per story). -Narrator adds the
  # UI Automation reading per keyboard step plus the Narrator tree dump.
  [switch]$Narrator
)
$ErrorActionPreference = 'Stop'

function Fail($msg, [int]$code = 1) { Write-Host "x $msg" -ForegroundColor Red; exit $code }

# ── locate the agent (bundled with this repository) ──────────────────────────
$agentDir = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\wcag-accessibility-agent'))
$skill = Join-Path $agentDir '.claude\skills\wcag-accessibility-audit'
$scripts = Join-Path $skill 'scripts'
if (-not (Test-Path (Join-Path $scripts 'audit-form.js'))) {
  Fail "the bundled WCAG Accessibility Agent is missing ($scripts) — restore wcag-accessibility-agent\ from git" 2
}
if (-not (Test-Path (Join-Path $scripts 'node_modules'))) {
  Write-Host "Installing the agent's script dependencies (npm install, once) ..."
  Push-Location $scripts; try { npm install | Out-Null } finally { Pop-Location }
}

# ── the story's resolved component (never hand-typed) ────────────────────────
$resolvePath = Join-Path $PSScriptRoot "runs\$Story\resolve.json"
if (-not (Test-Path $resolvePath)) { Fail "runs\$Story\resolve.json not found — run .\Verify-Readiness.ps1 -Story $Story first" 3 }
$r = Get-Content $resolvePath -Raw | ConvertFrom-Json
$skyUrl = [string]$r.urls.sky
if (-not $skyUrl) { Fail "resolve.json has no SKY URL for story $Story" 3 }
$storyArg = "${Story}: $($r.title)"
$out = Join-Path $PSScriptRoot "runs\$Story\a11y"
New-Item -ItemType Directory -Path $out -Force | Out-Null

# ── SKY "Dev Mode: local" (the same step as the parity runner's auth.setup) ──
# The deployed SPA routes CRM calls through the cloud BFF proxy, which cannot reach the LOCAL CRM
# (WebShellService.ashx answers 502 and every page shows "The specified page could not be loaded").
# Opening the dev-mode host URL once stores `skyux-rm-dev-local:*` in localStorage of the agent's
# browser profile, after which the audited pages load the local bundle against the local BFF.
$runner = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\form-lifecycle-check'))
$allowlist = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\readiness-evidence-poster'))
$tsx = Join-Path $runner 'node_modules\.bin\tsx.cmd'
$localCrm = Join-Path $PSScriptRoot 'local-crm.json'
if (-not (Test-Path $localCrm)) { Fail "local-crm.json not found - run .\setup.ps1 first" 2 }
$devLines = @(& $tsx (Join-Path $allowlist 'src\sky-dev-url.ts') '--config' $localCrm 2>&1 | ForEach-Object { [string]$_ })
if ($LASTEXITCODE -ne 0 -or -not $devLines) { Fail "SKY UX dev mode is not available: $($devLines -join ' ') - start ng serve in skyux-spa-infinity" 2 }
$devUrl = ([string]($devLines | Select-Object -Last 1)).Trim()
$crm = Get-Content $localCrm -Raw | ConvertFrom-Json
if ($crm.sky.envId -and $devUrl -notmatch 'envid=') { $devUrl += '&envid=' + $crm.sky.envId }

# ── pick the auditor for the kind ────────────────────────────────────────────
$kind = [string]$r.kind
$sectionKind = [string]$r.section.kind
$auditor = $null; $extra = @()
if (-not $Narrator) { $extra += '--no-narrator' }
if ($kind -eq 'tab') { $auditor = 'audit-tabs.js' }
elseif ($kind -eq 'section' -and $sectionKind -eq 'data-form') { $auditor = 'audit-view.js' }
elseif ($kind -eq 'section') {
  $auditor = 'audit-grid.js'
  # SKY names a data grid "<section caption> data grid" (e.g. "Tributes data grid").
  if ($r.section.caption) { $extra += @('--grid', "$($r.section.caption) data grid") }
}
elseif ($r.form -and $r.form.id) {
  # An action that opens a form: generate the open steps from the resolved captions.
  $auditor = 'audit-form.js'
  $caption = [string]$r.action.caption
  $steps = if ($r.action.execution -match 'ShowAddDataForm') {
    @(@{ action = 'click'; role = 'button'; name = $caption; exact = $true })
  } else {
    # Row actions live in the row's context menu; the menu button is the focus-return trigger.
    @(
      @{ action = 'click'; role = 'button'; name = 'Context menu'; trigger = $true },
      @{ action = 'click'; role = 'menuitem'; name = $caption; exact = $true }
    )
  }
  $openPath = Join-Path $out 'open.json'
  # No BOM: the agent's Node scripts parse this file as JSON. ConvertTo-Json unwraps a single-element
  # array into a bare object (drive.js needs an array of steps), so re-wrap when that happens.
  $stepsJson = ConvertTo-Json -InputObject $steps -Depth 4
  if (-not $stepsJson.TrimStart().StartsWith('[')) { $stepsJson = "[$stepsJson]" }
  [IO.File]::WriteAllText($openPath, $stepsJson, [Text.UTF8Encoding]::new($false))
  $extra += @('--open', $openPath)
}
else { Fail "story $Story is a '$kind' without a form — audit the hosting section/tab instead (no read-only form to drive)" 4 }

# ── browser (agent-owned profile; SSO signs in, a person completes it if asked) ──
Write-Host "Launching the agent's browser (CDP port $Port) - sign in once if a window asks ..."
node (Join-Path $scripts 'launch-browser.js') --port $Port
try {
  # Turn on SKY dev mode (local) in that browser before the auditor navigates anywhere.
  $devScript = Join-Path $out 'enable-dev-mode.js'
  @'
const url = process.argv[2];
const port = process.argv[3] || '9222';
// Playwright lives in the agent's scripts folder (argv[4]); this file sits under runs\<story>\a11y.
const { chromium } = require(require.resolve('playwright', { paths: [process.argv[4] || __dirname] }));
(async () => {
  const b = await chromium.connectOverCDP('http://127.0.0.1:' + port);
  const ctx = b.contexts()[0];
  let p = ctx.pages()[0] || (await ctx.newPage());
  // A brand-new profile can swap its first tab right after start-up; retry on a fresh page.
  try { await p.goto(url, { waitUntil: 'domcontentloaded' }); }
  catch { p = await ctx.newPage(); await p.goto(url, { waitUntil: 'domcontentloaded' }); }
  // SSO may bounce through a sign-in page first; poll for the dev-mode key on the app origin.
  const deadline = Date.now() + 120000;
  let on = false;
  while (!on && Date.now() < deadline) {
    on = await p.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('skyux-rm-dev-local:'))).catch(() => false);
    if (!on) await p.waitForTimeout(1000);
  }
  if (!on) throw new Error('dev-mode key never appeared - complete sign-in in the window, or check ng serve');
  console.log('SKY dev mode (local) on');
  // Cold-start race: the dev-mode page keeps bootstrapping/redirecting after the key appears, which
  // aborts the auditor's first goto (net::ERR_ABORTED -> bounced to Home). Settle, then pre-load the
  // story page so the auditor's own goto is a quiet same-URL reload.
  try { await p.waitForLoadState('networkidle', { timeout: 30000 }); } catch {}
  if (process.argv[5]) {
    for (let i = 0; i < 2; i++) {
      try { await p.goto(process.argv[5], { waitUntil: 'domcontentloaded' }); break; }
      catch { await p.waitForTimeout(3000); }
    }
    try { await p.waitForLoadState('networkidle', { timeout: 45000 }); } catch {}
    console.log('story page pre-loaded: ' + (await p.title().catch(() => '?')));
  }
  await b.close();
})().catch((e) => { console.error('dev-mode: ' + String(e && e.message || e).split('\n')[0]); process.exit(1); });
'@ | Set-Content -Path $devScript -Encoding ascii
  Push-Location $scripts
  try { node $devScript $devUrl "$Port" "$scripts" "$skyUrl" } finally { Pop-Location }
  if ($LASTEXITCODE -ne 0) { Fail "could not turn on SKY dev mode (local) in the agent's browser - complete the sign-in in that window and re-run" 2 }

  Write-Host "Running $auditor for story $Story against $skyUrl ..."
  node (Join-Path $scripts $auditor) --out $out --page-url $skyUrl --story $storyArg --port $Port @extra
  $exit = $LASTEXITCODE
} finally {
  if (-not $KeepBrowser) { node (Join-Path $scripts 'launch-browser.js') --close --port $Port | Out-Null }
}
if ($exit -ne 0) { Fail "$auditor exited $exit - see $out" $exit }
Write-Host ""
Write-Host "Draft findings: $out\report-draft.md  (verify before sharing - the agent pre-classifies, a person decides)"
