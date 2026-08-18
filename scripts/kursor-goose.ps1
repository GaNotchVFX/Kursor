# Kursor - Goose launcher
# Starts a Goose session with a chosen permission mode, provider, and local brain.
#
# Examples:
#   kursor-goose.ps1                                  # local Qwen 7B, smart approval
#   kursor-goose.ps1 -LocalModel 14b                  # bigger local brain (boost mode)
#   kursor-goose.ps1 -Mode auto                       # full autonomy (no approvals)
#   kursor-goose.ps1 -Provider gemini                 # Gemini Pro (GEMINI_API_KEY)
#   kursor-goose.ps1 -Provider claude                 # Claude (ANTHROPIC_API_KEY)
#   kursor-goose.ps1 -Provider kimi                   # Kimi (MOONSHOT_API_KEY)
#   kursor-goose.ps1 -Provider tokenrouter            # free Kimi K3 (TOKENROUTER_API_KEY)
#   kursor-goose.ps1 -Prompt "find the bug in main.py"
#
# Mid-session switches inside Goose:  /mode auto|approve|smart_approve|chat
# Plan-first from the terminal:       /plan <your request>

param(
  [ValidateSet('smart_approve', 'approve', 'auto', 'chat')]
  [string]$Mode = 'smart_approve',

  [ValidateSet('ollama', 'kimi', 'claude', 'gemini', 'tokenrouter')]
  [string]$Provider = 'ollama',

  [ValidateSet('7b', '14b')]
  [string]$LocalModel = '7b',

  # Optional: a plain-English sentence to start the session with.
  [string]$Prompt = ''
)

$env:GOOSE_MODE = $Mode

switch ($Provider) {
  'ollama' {
    $env:GOOSE_PROVIDER = 'ollama'
    $env:OLLAMA_HOST    = 'http://localhost:11434'
    # TOOLSHIM is required, not optional, for these models. Measured 2026-08-11:
    # qwen2.5-coder ships no tool template in Ollama, so the tool definitions
    # Goose sends are ignored and the model NARRATES the call as plain text -
    #     {"name":"read_image","arguments":{"source":"_kursor_task.md"}}
    # - then exits 0 having done nothing. It fails silently and looks like a
    # success. 7B and 14B both do it, so it is not a size problem.
    # With the shim, an interpreter model converts that text into real tool
    # calls; the same prompt then actually runs `tree` and reports DONE.
    $env:GOOSE_TOOLSHIM = '1'
    $env:GOOSE_TOOLSHIM_OLLAMA_MODEL = 'qwen2.5-coder:7b-instruct-q4_K_M'
    if ($LocalModel -eq '14b') {
      $env:GOOSE_MODEL = 'qwen2.5-coder:14b-instruct-q4_K_M'
      $label = 'local Ollama (Qwen 14B - boost brain)'
    } else {
      $env:GOOSE_MODEL = 'qwen2.5-coder:7b-instruct-q4_K_M'
      $label = 'local Ollama (Qwen 7B)'
    }
  }
  'kimi' {
    if (-not $env:MOONSHOT_API_KEY) {
      Write-Host "MOONSHOT_API_KEY is not set." -ForegroundColor Yellow
      Write-Host 'Save it in the Kursor Panel Preferences card, then open a new window.'
      return
    }
    $env:GOOSE_PROVIDER = 'kimi'          # custom provider: custom_providers/kimi.json
    $env:GOOSE_MODEL    = 'kimi-k2.5'     # change if your plan exposes a different id
    $label = 'Kimi (Moonshot cloud)'
  }
  'claude' {
    if (-not $env:ANTHROPIC_API_KEY) {
      Write-Host "ANTHROPIC_API_KEY is not set." -ForegroundColor Yellow
      Write-Host 'Save it in the Kursor Panel Preferences card, then open a new window.'
      return
    }
    $env:GOOSE_PROVIDER = 'anthropic'
    $env:GOOSE_MODEL    = 'claude-sonnet-4-6'
    $label = 'Claude (Anthropic cloud)'
  }
  'gemini' {
    $key = $env:GEMINI_API_KEY
    if (-not $key) { $key = $env:GOOGLE_API_KEY }
    if (-not $key) {
      Write-Host "GEMINI_API_KEY is not set." -ForegroundColor Yellow
      Write-Host 'Save it in the Kursor Panel Preferences card, then open a new window.'
      return
    }
    $env:GEMINI_API_KEY = $key
    $env:GOOGLE_API_KEY = $key            # Goose Gemini provider reads either
    # 'google', not 'gemini'. Goose 1.45 rejects 'gemini' with
    #   error: Unknown provider: gemini. Please check your system keychain...
    # which reads like a credential problem and sends you to the keyring docs,
    # so -Provider gemini has never worked. Verified 2026-08-11: with 'google'
    # and the same key, `goose run --text "say OK"` replies OK.
    $env:GOOSE_PROVIDER = 'google'
    $env:GOOSE_MODEL    = 'gemini-2.5-pro'
    $label = 'Gemini Pro (Google cloud)'
  }
  'tokenrouter' {
    if (-not $env:TOKENROUTER_API_KEY) {
      Write-Host "TOKENROUTER_API_KEY is not set." -ForegroundColor Yellow
      Write-Host 'Get a free key at tokenrouter.com, save it in the Kursor Panel'
      Write-Host 'Preferences card, then open a new window.'
      return
    }
    $env:GOOSE_PROVIDER = 'tokenrouter'   # custom provider: custom_providers/tokenrouter.json
    $env:GOOSE_MODEL    = 'moonshotai/kimi-k3-free'
    $label = 'TokenRouter (free Kimi K3 - limited capacity)'
  }
}

Write-Host "Goose session  |  provider: $label  |  mode: $Mode" -ForegroundColor Cyan
Write-Host "Mid-session switch: /mode auto|approve|smart_approve|chat  |  plan first: /plan <request>" -ForegroundColor DarkGray

if ($Prompt -ne '') {
  Write-Host "Starting with your request: $Prompt" -ForegroundColor DarkGray
  & "$env:USERPROFILE\goose\goose.exe" run --interactive --text $Prompt
} else {
  & "$env:USERPROFILE\goose\goose.exe" session
}
