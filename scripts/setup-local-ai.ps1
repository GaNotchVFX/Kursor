# Sets up a 100% free, local coding-agent stack on Windows:
#   - Ollama + qwen2.5-coder models (32b for chat/agent, 14b for tab completion, nomic-embed-text for indexing)
#   - Optional VS Code extensions: Continue, Cline, Roo Code
#   - Continue config pointed at the local Ollama server
#
# Usage:
#   powershell -ExecutionPolicy Bypass -File scripts/setup-local-ai.ps1
#   powershell -ExecutionPolicy Bypass -File scripts/setup-local-ai.ps1 -SmallModels   # 14b + 7b instead of 32b
#   powershell -ExecutionPolicy Bypass -File scripts/setup-local-ai.ps1 -SkipExtensions

[CmdletBinding()]
param(
	[switch] $SmallModels,
	[switch] $SkipExtensions,
	[string] $OllamaEndpoint = 'http://localhost:11434'
)

$ErrorActionPreference = 'Stop'

function Write-Step($message) { Write-Host "`n==> $message" -ForegroundColor Cyan }
function Write-Warn($message) { Write-Host "!!  $message" -ForegroundColor Yellow }

function Test-Command($name) {
	return [bool] (Get-Command $name -ErrorAction SilentlyContinue)
}

function Install-Ollama {
	if (Test-Command 'ollama') {
		Write-Step "Ollama already installed ($(ollama --version))"
		return
	}

	Write-Step 'Installing Ollama'
	if (Test-Command 'winget') {
		winget install --id Ollama.Ollama --accept-source-agreements --accept-package-agreements
	} else {
		$installer = Join-Path $env:TEMP 'OllamaSetup.exe'
		Write-Warn 'winget not found, downloading the installer directly'
		Invoke-WebRequest -Uri 'https://ollama.com/download/OllamaSetup.exe' -OutFile $installer
		Start-Process -FilePath $installer -Wait
	}

	# the installer puts ollama on PATH for new shells only
	$env:PATH = "$env:PATH;$env:LOCALAPPDATA\Programs\Ollama"
	if (-not (Test-Command 'ollama')) {
		throw 'Ollama was installed but is not on PATH — open a new terminal and re-run this script.'
	}
}

function Wait-ForOllama {
	Write-Step "Waiting for the Ollama server at $OllamaEndpoint"
	for ($i = 0; $i -lt 30; $i++) {
		try {
			Invoke-RestMethod -Uri "$OllamaEndpoint/api/tags" -TimeoutSec 2 | Out-Null
			Write-Host 'Ollama is up.'
			return
		} catch {
			if ($i -eq 0) { Start-Process -FilePath 'ollama' -ArgumentList 'serve' -WindowStyle Hidden -ErrorAction SilentlyContinue }
			Start-Sleep -Seconds 2
		}
	}
	throw "Could not reach the Ollama server at $OllamaEndpoint. Start it with 'ollama serve' and re-run."
}

function Get-Models {
	if ($SmallModels) {
		return @('qwen2.5-coder:14b', 'qwen2.5-coder:7b', 'nomic-embed-text')
	}
	return @('qwen2.5-coder:32b', 'qwen2.5-coder:14b', 'nomic-embed-text')
}

function Install-Models {
	$installed = (ollama list) -join "`n"
	foreach ($model in Get-Models) {
		if ($installed -match [regex]::Escape($model)) {
			Write-Step "$model already pulled"
			continue
		}
		Write-Step "Pulling $model (this downloads several GB)"
		ollama pull $model
	}
}

function Install-Extensions {
	if ($SkipExtensions) { return }

	$cli = @('code', 'code-insiders', 'codium') | Where-Object { Test-Command $_ } | Select-Object -First 1
	if (-not $cli) {
		Write-Warn "No 'code' CLI found — install the extensions from the VS Code Marketplace UI instead: Continue.continue, saoudrizwan.claude-dev (Cline), RooVeterinaryInc.roo-cline (Roo Code)"
		return
	}

	foreach ($extension in @('Continue.continue', 'saoudrizwan.claude-dev', 'RooVeterinaryInc.roo-cline')) {
		Write-Step "Installing $extension"
		& $cli --install-extension $extension --force
	}
}

function Install-ContinueConfig {
	$source = Join-Path $PSScriptRoot '..\configs\local-ai\continue.config.yaml'
	if (-not (Test-Path $source)) {
		Write-Warn "Continue config template not found at $source"
		return
	}

	$destinationDir = Join-Path $HOME '.continue'
	$destination = Join-Path $destinationDir 'config.yaml'
	New-Item -ItemType Directory -Force -Path $destinationDir | Out-Null

	if (Test-Path $destination) {
		$backup = "$destination.bak"
		Write-Step "Backing up the existing Continue config to $backup"
		Copy-Item $destination $backup -Force
	}

	Write-Step "Writing $destination"
	$config = Get-Content $source -Raw
	if ($SmallModels) { $config = $config -replace 'qwen2\.5-coder:32b', 'qwen2.5-coder:14b' }
	Set-Content -Path $destination -Value $config -Encoding UTF8
}

Install-Ollama
Wait-ForOllama
Install-Models
Install-Extensions
Install-ContinueConfig

$chatModel = (Get-Models)[0]
Write-Host @"

Done. Everything below runs locally, with no API keys.

Kursor (this editor)
  Ctrl+L        chat / agent panel (models are auto-detected from Ollama)
  Ctrl+K        inline edit
  Tab           autocomplete (qwen2.5-coder:14b, FIM-capable)

Cline / Roo Code (VS Code)
  API provider: Ollama
  Base URL:     $OllamaEndpoint
  Model:        $chatModel

omp (terminal agent)
  /model -> provider 'ollama' -> $chatModel

See docs/local-ai-setup.md for the free cloud fallback (Gemini / Groq) when a repo exceeds your local context.
"@ -ForegroundColor Green
