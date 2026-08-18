# Kursor — one-shot setup (PowerShell)
# Installs uv, VS Code extensions, applies Ollama VRAM limits, pulls models.
# Safe to re-run. Requires VS Code and Ollama for Windows already installed.

$ErrorActionPreference = "Continue"
Write-Host "=== Kursor setup ===" -ForegroundColor Cyan

# 1. uv
if (-not (Get-Command uv -ErrorAction SilentlyContinue)) {
    Write-Host "Installing uv..."
    powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
    $env:Path = [System.Environment]::GetEnvironmentVariable("Path","User") + ";" + $env:Path
} else {
    Write-Host "uv already installed: $(uv --version)"
}

# 2. VS Code extensions
Write-Host "Installing VS Code extensions..."
code --install-extension ms-python.python
code --install-extension ms-python.vscode-pylance
code --install-extension Continue.continue
code --install-extension charliermarsh.ruff

# 3. Ollama VRAM constraints (persistent user env vars)
Write-Host "Applying Ollama VRAM limits..."
setx OLLAMA_MAX_LOADED_MODELS 2 | Out-Null
setx OLLAMA_NUM_PARALLEL 1 | Out-Null
setx OLLAMA_FLASH_ATTENTION 1 | Out-Null
Write-Host "  OLLAMA_MAX_LOADED_MODELS=2"
Write-Host "  OLLAMA_NUM_PARALLEL=1"
Write-Host "  OLLAMA_FLASH_ATTENTION=1"

# 4. Models (Qwen 1.5B q8_0 = FIM autocomplete, Qwen 7B q4_K_M = chat/tools)
Write-Host "Pulling models (~7 GB total)..."
ollama pull qwen2.5-coder:1.5b-base-q8_0
ollama pull qwen2.5-coder:7b-instruct-q4_K_M
ollama ls

Write-Host ""
Write-Host "=== Done. Next manual steps: ===" -ForegroundColor Cyan
Write-Host "  1. QUIT Ollama from the system tray and relaunch it (env vars only load at startup)."
Write-Host "  2. Copy continue\config.yaml  ->  %USERPROFILE%\.continue\config.yaml"
Write-Host "  3. Install Goose in Git Bash:"
Write-Host "     curl -fsSL https://github.com/block/goose/releases/download/stable/download_cli.sh | bash"
Write-Host "  4. Copy goose\config.yaml     ->  %USERPROFILE%\.config\goose\config.yaml"
Write-Host "  5. In each project: copy .vscode\ in, then 'uv venv && uv sync'."
