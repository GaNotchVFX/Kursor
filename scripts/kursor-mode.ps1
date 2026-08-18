# Kursor - VRAM/RAM profile switch
#
#   kursor-mode.ps1 eco     <- ClipSense / AV engines running: strict VRAM limits
#   kursor-mode.ps1 boost   <- nothing heavy running: relax limits for faster AI
#
# Applies persistent user env vars and restarts the Ollama tray app so they
# take effect immediately. Ollama is only restarted, never left stopped.

param(
  [Parameter(Mandatory = $true)]
  [ValidateSet('eco', 'boost')]
  [string]$Profile
)

switch ($Profile) {
  'eco' {
    $limits = @{
      OLLAMA_MAX_LOADED_MODELS = '2'   # only the two Qwen models resident
      OLLAMA_NUM_PARALLEL      = '1'   # no KV-cache multiplication
      OLLAMA_FLASH_ATTENTION   = '1'
    }
    $note = 'ECO: max 2 models, 1 parallel request. VRAM ceiling ~7 GB.'
  }
  'boost' {
    $limits = @{
      OLLAMA_MAX_LOADED_MODELS = '3'   # room for a third model (e.g. embeddings)
      OLLAMA_NUM_PARALLEL      = '2'   # two concurrent requests per model
      OLLAMA_FLASH_ATTENTION   = '1'
    }
    $note = 'BOOST: max 3 models, 2 parallel requests. Higher VRAM/RAM use.'
  }
}

foreach ($k in $limits.Keys) {
  [System.Environment]::SetEnvironmentVariable($k, $limits[$k], 'User')
  Write-Host "  $k = $($limits[$k])"
}

# Restart Ollama so the running server picks up the new limits.
$app = Get-Process 'ollama app' -ErrorAction SilentlyContinue
$server = Get-Process 'ollama' -ErrorAction SilentlyContinue
if ($app -or $server) {
  Write-Host 'Restarting Ollama...'
  $app    | Stop-Process -Force -ErrorAction SilentlyContinue
  $server | Stop-Process -Force -ErrorAction SilentlyContinue
  Start-Sleep -Seconds 2
}
Start-Process "$env:LOCALAPPDATA\Programs\Ollama\ollama app.exe"
Start-Sleep -Seconds 3

try {
  $v = Invoke-RestMethod 'http://localhost:11434/api/version' -TimeoutSec 5
  Write-Host "Ollama v$($v.version) is back up  |  $note" -ForegroundColor Cyan
} catch {
  Write-Host 'Ollama did not answer yet - check the tray icon.' -ForegroundColor Yellow
}
