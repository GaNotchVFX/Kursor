# Kursor Studio helper: unload every loaded Ollama model from VRAM.
$OllamaExe = "$env:LOCALAPPDATA\Programs\Ollama\ollama.exe"
try {
  $ps = Invoke-RestMethod 'http://localhost:11434/api/ps' -TimeoutSec 3
  if ($ps.models) {
    foreach ($m in $ps.models) {
      & $OllamaExe stop $m.name 2>&1 | Out-Null
    }
  }
} catch {}
