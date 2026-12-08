<#
Narrator-view of the browser: reads Windows UI Automation (UIA), the API Narrator itself
reads, for the Edge/Chrome window started by launch-browser.js.

  -Mode tree   : every element inside the scope, in UIA control-view order (Narrator scan order)
  -Mode focus  : the element that currently has keyboard focus (run after each Tab press)

Each row gets an "announcement" assembled from the same UIA properties Narrator speaks:
name, control type, value, states (required / read only / unavailable / expanded / checked)
and the full description. Wording and verbosity of real Narrator speech may differ slightly;
the underlying data is what Narrator receives.

Usage (Windows PowerShell 5.1 or pwsh):
  powershell -NoProfile -ExecutionPolicy Bypass -File uia-narrator.ps1 -Mode tree  -Scope "Edit tribute" -Out tree.json
  powershell -NoProfile -ExecutionPolicy Bypass -File uia-narrator.ps1 -Mode focus -Scope "Edit tribute"
#>
param(
  [ValidateSet('tree', 'focus')] [string]$Mode = 'tree',
  [int]$Port = 9222,
  [string]$Scope = '',          # Name of the dialog/region to scope to; empty = whole browser window
  [string]$Out = '',
  [int]$MaxDepth = 25,
  [int]$MaxNodes = 400          # cap for large grids/lists, where each node costs several UIA calls
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
$AE = [System.Windows.Automation.AutomationElement]

# Newer UIA properties are looked up by id; missing ones are skipped.
function Get-Prop([System.Windows.Automation.AutomationElement]$el, [int]$id) {
  try {
    $p = [System.Windows.Automation.AutomationProperty]::LookupById($id)
    if ($p) { $v = $el.GetCurrentPropertyValue($p, $true); if ($v -ne [System.Windows.Automation.AutomationElement]::NotSupported) { return $v } }
  } catch {}
  return $null
}

function Get-BrowserWindow {
  $conn = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
  if (-not $conn) { throw "Nothing is listening on port $Port. Start the browser with launch-browser.js first." }
  $procId = [int]$conn.OwningProcess
  $cond = New-Object System.Windows.Automation.PropertyCondition($AE::ProcessIdProperty, $procId)
  $wins = $AE::RootElement.FindAll([System.Windows.Automation.TreeScope]::Children, $cond)
  if ($wins.Count -eq 0) { throw "No top-level window found for browser process $procId." }
  # A DevTools window belongs to the same process; reading it gives "Console prompt" instead of the page.
  foreach ($w in $wins) { if ($w.Current.Name -notmatch '^DevTools') { return $w } }
  return $wins[0]
}

function Find-Scope($root) {
  if (-not $Scope) { return $root }
  $cond = New-Object System.Windows.Automation.PropertyCondition($AE::NameProperty, $Scope)
  $hits = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $cond)
  if ($hits.Count -eq 0) { throw "No UIA element named '$Scope' in the browser window." }
  # Prefer the dialog itself over its heading/region of the same name.
  foreach ($h in $hits) { if ($h.Current.LocalizedControlType -match 'dialog') { return $h } }
  return $hits[0]
}

function Describe($el, [int]$depth) {
  $c = $el.Current
  $value = $null; $readOnly = $null; $expand = $null; $toggle = $null
  try { $vp = $el.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern); $value = $vp.Current.Value; $readOnly = $vp.Current.IsReadOnly } catch {}
  try { $ec = $el.GetCurrentPattern([System.Windows.Automation.ExpandCollapsePattern]::Pattern); $expand = "$($ec.Current.ExpandCollapseState)" } catch {}
  try { $tp = $el.GetCurrentPattern([System.Windows.Automation.TogglePattern]::Pattern); $toggle = "$($tp.Current.ToggleState)" } catch {}
  $selected = $null
  try { $sp = $el.GetCurrentPattern([System.Windows.Automation.SelectionItemPattern]::Pattern); $selected = $sp.Current.IsSelected } catch {}
  $posInSet = Get-Prop $el 30152   # UIA_PositionInSetPropertyId (tabs, list/menu items: "3 of 18")
  $sizeOfSet = Get-Prop $el 30153  # UIA_SizeOfSetPropertyId
  $fullDesc = Get-Prop $el 30159   # UIA_FullDescriptionPropertyId (aria-describedby)
  $ariaRole = Get-Prop $el 30101   # UIA_AriaRolePropertyId
  $live = Get-Prop $el 30135       # UIA_LiveSettingPropertyId

  $parts = @()
  if ($c.Name) { $parts += $c.Name }
  if ($c.LocalizedControlType) { $parts += $c.LocalizedControlType }
  if ($value -and $value -ne $c.Name) { $parts += $value }
  if ($c.IsRequiredForForm) { $parts += 'required' }
  if ($c.IsDataValidForForm -eq $false) { $parts += 'invalid entry' }   # aria-invalid="true"
  if ($readOnly -eq $true -and $c.LocalizedControlType -match 'edit') { $parts += 'read only' }
  if (-not $c.IsEnabled) { $parts += 'unavailable' }
  if ($expand -and $expand -ne 'LeafNode') { $parts += $expand.ToLower() }
  if ($toggle) { $parts += @{ On = 'checked'; Off = 'not checked'; Indeterminate = 'partially checked' }[$toggle] }
  if ($selected -eq $true) { $parts += 'selected' }
  if ($posInSet -and $sizeOfSet -and [int]$sizeOfSet -gt 0) { $parts += "$posInSet of $sizeOfSet" }
  if ($fullDesc) { $parts += $fullDesc } elseif ($c.HelpText) { $parts += $c.HelpText }

  [ordered]@{
    depth = $depth
    announcement = ($parts -join ', ')
    name = $c.Name
    controlType = $c.LocalizedControlType
    ariaRole = $ariaRole
    automationId = $c.AutomationId
    value = $value
    required = $c.IsRequiredForForm
    invalid = ($c.IsDataValidForForm -eq $false)
    enabled = $c.IsEnabled
    focusable = $c.IsKeyboardFocusable
    hasFocus = $c.HasKeyboardFocus
    offscreen = $c.IsOffscreen
    helpText = $c.HelpText
    fullDescription = $fullDesc
    itemStatus = $c.ItemStatus
    expandCollapse = $expand
    toggle = $toggle
    selected = $selected
    positionInSet = $posInSet
    sizeOfSet = $sizeOfSet
    liveSetting = $live
  }
}

function Walk($el, [int]$depth, $list) {
  if ($depth -gt $MaxDepth -or $list.Count -ge $MaxNodes) { return }
  $list.Add((Describe $el $depth)) | Out-Null
  $walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker
  $child = $walker.GetFirstChild($el)
  while ($child) { Walk $child ($depth + 1) $list; $child = $walker.GetNextSibling($child) }
}

$window = Get-BrowserWindow
$scopeEl = Find-Scope $window

if ($Mode -eq 'tree') {
  $rows = New-Object System.Collections.ArrayList
  Walk $scopeEl 0 $rows
  $result = $rows
} else {
  $cond = New-Object System.Windows.Automation.PropertyCondition($AE::HasKeyboardFocusProperty, $true)
  # Search inside the web page (the Document element), not the whole window: a window-wide search can return
  # browser chrome such as the toolbar's "Back" button, which is not what Narrator reads for the page.
  $docCond = New-Object System.Windows.Automation.PropertyCondition($AE::ControlTypeProperty, [System.Windows.Automation.ControlType]::Document)
  # Docked DevTools is a second Document in the same window; take the page's.
  $doc = $null
  foreach ($d in $window.FindAll([System.Windows.Automation.TreeScope]::Descendants, $docCond)) { if ($d.Current.Name -notmatch '^DevTools') { $doc = $d; break } }
  $searchRoot = if ($Scope) { $scopeEl } elseif ($doc) { $doc } else { $window }
  $focused = $searchRoot.FindFirst([System.Windows.Automation.TreeScope]::Subtree, $cond)
  if (-not $focused -and $Scope -and $doc) { $focused = $doc.FindFirst([System.Windows.Automation.TreeScope]::Subtree, $cond) }
  # Nothing focused inside the page: Narrator reads the page (document) itself.
  if (-not $focused -and $doc) { $focused = $doc }
  $result = if ($focused) { Describe $focused 0 } else { [ordered]@{ announcement = '(no element reports keyboard focus)' } }
}

$json = $result | ConvertTo-Json -Depth 5
if ($Out) { [System.IO.File]::WriteAllText($Out, $json, (New-Object System.Text.UTF8Encoding($false))) }
if ($Mode -eq 'tree') { $result | ForEach-Object { ('  ' * $_.depth) + $_.announcement } } else { $result.announcement }
