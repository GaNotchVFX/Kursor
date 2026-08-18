# Kursor - Phase 1 installer: "Portable Kursor" distro
# Downloads VSCodium (MIT-licensed VS Code build), makes it fully portable,
# applies Kursor branding/settings/extensions, deploys configs, pulls models.
# Re-runnable: skips work that is already done.
param(
  [string]$InstallDir = "$env:USERPROFILE\Kursor-Editor",
  [switch]$SkipModels,
  [switch]$SkipExtensions
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'   # big speedup for Invoke-WebRequest
$KursorRoot = Split-Path -Parent (Split-Path -Parent $PSCommandPath)
$OllamaExe = "$env:LOCALAPPDATA\Programs\Ollama\ollama.exe"

function Step($msg) { Write-Host ""; Write-Host "== $msg ==" -ForegroundColor Cyan }

# ---------- 1. VSCodium portable ----------
Step "1/8 VSCodium portable"
$exe = Join-Path $InstallDir 'VSCodium.exe'
if (Test-Path $exe) {
  Write-Host "Already installed at $InstallDir - skipping download"
} else {
  Write-Host "Finding latest VSCodium release..."
  $rel = Invoke-RestMethod 'https://api.github.com/repos/VSCodium/vscodium/releases/latest' -Headers @{ 'User-Agent' = 'kursor-installer' }
  $asset = $rel.assets | Where-Object { $_.name -match '^VSCodium-win32-x64-.*\.zip$' } | Select-Object -First 1
  if (-not $asset) { throw 'Could not find VSCodium win32-x64 zip in latest release' }
  Write-Host "Downloading $($asset.name) ($([math]::Round($asset.size/1MB)) MB)..."
  $zip = Join-Path $env:TEMP 'vscodium-portable.zip'
  Invoke-WebRequest $asset.browser_download_url -OutFile $zip
  Write-Host "Extracting to $InstallDir..."
  Expand-Archive $zip -DestinationPath $InstallDir -Force
  Remove-Item $zip -Force
  if (-not (Test-Path $exe)) { throw "VSCodium.exe not found after extract - check $InstallDir" }
}

# Portable mode: a data/ folder beside the exe makes it self-contained
$dataDir = Join-Path $InstallDir 'data'
$userDir = Join-Path $dataDir 'user-data\User'
New-Item -ItemType Directory -Force -Path $dataDir, $userDir | Out-Null

# ---------- 2. Kursor settings ----------
Step "2/8 Kursor settings + keybindings"
$settingsTarget = Join-Path $userDir 'settings.json'
Copy-Item (Join-Path $KursorRoot '.vscode\settings.json') $settingsTarget -Force
Write-Host "settings.json applied"
$kbSource = Join-Path $KursorRoot '.vscode\keybindings.json'
if (Test-Path $kbSource) {
  Copy-Item $kbSource (Join-Path $userDir 'keybindings.json') -Force
  Write-Host "keybindings.json applied"
}

# Import from the existing VS Code setup (kept as reference copies, never overwriting ours)
if (Test-Path "$env:APPDATA\Code\User\keybindings.json") {
  Copy-Item "$env:APPDATA\Code\User\keybindings.json" (Join-Path $userDir 'keybindings.imported-from-vscode.json') -Force
}
if (Test-Path "$env:APPDATA\Code\User\snippets") {
  Copy-Item "$env:APPDATA\Code\User\snippets" (Join-Path $userDir 'snippets') -Recurse -Force
  Write-Host "Imported your VS Code snippets"
}

# ---------- 3. Kursor Studio extension (built-in) ----------
Step "3/8 Kursor Studio extension"
$extTarget = Join-Path $dataDir 'extensions\kursor.kursor-studio-0.1.0'
if (Test-Path $extTarget) { Remove-Item $extTarget -Recurse -Force }
Copy-Item (Join-Path $KursorRoot 'extensions\kursor-studio') $extTarget -Recurse -Force
Write-Host "Bundled kursor-studio (VRAM guard, checkpoints, Ask)"

# ---------- 4. Marketplace extensions (Open VSX) ----------
Step "4/8 Extensions from Open VSX"
if ($SkipExtensions) {
  Write-Host "Skipped (-SkipExtensions)"
} else {
  $codium = Join-Path $InstallDir 'bin\codium.cmd'
  $wanted = @('Continue.continue', 'detachhead.basedpyright', 'charliermarsh.ruff', 'ms-python.python')
  foreach ($ext in $wanted) {
    Write-Host "Installing $ext ..."
    $prevEap = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'   # codium writes harmless warnings to stderr
    & $codium --install-extension $ext --force 2>&1 | Select-Object -Last 1
    $ErrorActionPreference = $prevEap
  }
}

# ---------- 5. Continue config ----------
Step "5/8 Continue config"
$continueDir = "$env:USERPROFILE\.continue"
New-Item -ItemType Directory -Force -Path $continueDir | Out-Null
$continueCfg = Join-Path $continueDir 'config.yaml'
if (Test-Path $continueCfg) { Copy-Item $continueCfg "$continueCfg.bak" -Force }
Copy-Item (Join-Path $KursorRoot 'continue\config.yaml') $continueCfg -Force
Write-Host "Continue config deployed (any previous config backed up to config.yaml.bak)"

# ---------- 6. Kursor icon + Desktop shortcut ----------
Step "6/8 Icon + shortcut"
$icoPath = Join-Path $InstallDir 'kursor.ico'
if (-not (Test-Path $icoPath)) {
  Add-Type -AssemblyName System.Drawing
  $bmp = New-Object System.Drawing.Bitmap 256, 256
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.Clear([System.Drawing.Color]::FromArgb(23, 24, 28))
  $accent = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(86, 156, 214))
  $g.FillEllipse($accent, 18, 18, 220, 220)
  $font = New-Object System.Drawing.Font('Segoe UI', 130, [System.Drawing.FontStyle]::Bold)
  $white = [System.Drawing.Brushes]::White
  $sf = New-Object System.Drawing.StringFormat
  $sf.Alignment = 'Center'; $sf.LineAlignment = 'Center'
  $g.DrawString('K', $font, $white, (New-Object System.Drawing.RectangleF(0, -10, 256, 256)), $sf)
  $g.Dispose()
  $icon = [System.Drawing.Icon]::FromHandle($bmp.GetHicon())
  $fs = [System.IO.File]::Create($icoPath)
  $icon.Save($fs); $fs.Close()
  Write-Host "kursor.ico generated"
}
$wsh = New-Object -ComObject WScript.Shell
$lnk = $wsh.CreateShortcut("$env:USERPROFILE\Desktop\Kursor.lnk")
$lnk.TargetPath = $exe
$lnk.WorkingDirectory = $InstallDir
$lnk.IconLocation = "$icoPath,0"
$lnk.Description = 'Kursor - local AI workbench'
$lnk.Save()
Write-Host "Desktop shortcut created: Kursor"

# ---------- 7. Ollama models ----------
Step "7/8 Models"
if ($SkipModels) {
  Write-Host "Skipped (-SkipModels)"
} else {
  $need = @(
    'qwen2.5-coder:1.5b-base-q8_0',
    'qwen2.5-coder:7b-instruct-q4_K_M',
    'qwen2.5-coder:14b-instruct-q4_K_M',
    'nomic-embed-text:latest'
  )
  $have = (& $OllamaExe list 2>$null) -join "`n"
  foreach ($m in $need) {
    if ($have -match [regex]::Escape($m)) {
      Write-Host "Already have $m"
    } else {
      Write-Host "Pulling $m ..."
      & $OllamaExe pull $m
    }
  }
}

# ---------- 8. Verify ----------
Step "8/8 Verify"
$codium = Join-Path $InstallDir 'bin\codium.cmd'
$ver = (& $codium --version 2>$null | Select-Object -First 1)
Write-Host "VSCodium version: $ver"
Write-Host ""
Write-Host "DONE - Portable Kursor is at $InstallDir" -ForegroundColor Green
Write-Host "Launch it from the Desktop shortcut 'Kursor'."
Write-Host "The Kursor Control Panel (VRAM guard, Goose launcher, preferences)"
Write-Host "still lives in $KursorRoot - run 'Kursor Panel.bat' there anytime."
