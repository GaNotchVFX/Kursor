# Free local AI coding setup (Ollama + Kursor + Cline/Roo/Continue)

Everything here is free and runs on your machine. No subscriptions, no API keys.

## Quick start (Windows)

```powershell
powershell -ExecutionPolicy Bypass -File scripts/setup-local-ai.ps1
```

The script installs Ollama, pulls the models, installs the Continue/Cline/Roo VS Code extensions, and
writes `~/.continue/config.yaml` pointed at your local Ollama server. On a machine with less VRAM:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/setup-local-ai.ps1 -SmallModels   # 14b + 7b instead of 32b
powershell -ExecutionPolicy Bypass -File scripts/setup-local-ai.ps1 -SkipExtensions
```

## Manual steps

### 1. Models

```powershell
ollama pull qwen2.5-coder:32b     # chat, agent, refactors (~20 GB)
ollama pull qwen2.5-coder:14b     # fast tab completion, FIM-capable (~9 GB)
ollama pull nomic-embed-text      # codebase indexing / @Codebase
```

Ollama serves them at `http://localhost:11434`.

### 2. Kursor itself (no extension needed)

Kursor's own agent panel is built into the editor, so chat, agent edits, and autocomplete all live in one UI:

| Shortcut | What it does |
| --- | --- |
| `Ctrl+L` | open the Kursor panel (chat / agent) |
| `Ctrl+Shift+L` | new chat thread |
| `Ctrl+K` | inline edit at the cursor |
| `Tab` | inline autocomplete |

Ollama models are auto-detected: with the server running, `qwen2.5-coder:32b` shows up in the model
dropdown for Chat/Apply/Ctrl+K and `qwen2.5-coder:14b` for Autocomplete (Autocomplete only lists
FIM-capable models). Nothing to configure — if you changed the endpoint, set it under the panel's
settings gear → Ollama → Endpoint.

### 3. Cline / Roo Code (autonomous agent in VS Code)

Both are configured in their own settings UI, not by a repo file:

- API Provider: **Ollama**
- Base URL: `http://localhost:11434`
- Model: `qwen2.5-coder:32b`

The repo ships shared instructions the two extensions pick up automatically:
`.clinerules/local-models.md` (Cline) and `.roo/rules/local-models.md` (Roo Code).

### 4. Continue.dev (Cursor-style chat + tab completion in VS Code)

Copy [`configs/local-ai/continue.config.yaml`](../configs/local-ai/continue.config.yaml) to
`~/.continue/config.yaml`. It wires `qwen2.5-coder:32b` to chat/edit/apply, `qwen2.5-coder:14b` to
autocomplete, and `nomic-embed-text` to `@Codebase` indexing.

### 5. omp (terminal agent)

Press `Ctrl+L` or type `/model`, pick provider `ollama`, then `qwen2.5-coder:32b`.

## Free cloud fallback for huge repos

When a repo exceeds local context/VRAM, add a free key instead of a subscription:

- Google AI Studio (`gemini-2.0-flash`, 1M context) — free tier at https://aistudio.google.com/apikey
- Groq (very fast, generous free tier) — https://console.groq.com/keys

In Kursor: panel settings gear → Gemini or Groq → paste the key. In Cline/Roo/Continue: same key,
their own provider dropdown. Keep the local model selected for day-to-day work and switch to the
cloud model only for the big-context tasks.

## Troubleshooting

- **No models in the dropdown**: check `curl http://localhost:11434/api/tags`; start the server with `ollama serve`.
- **Autocomplete list is empty**: only FIM-capable models qualify — pull a tagged `qwen2.5-coder:*` model.
- **Slow generations**: use `-SmallModels`, or keep `:32b` for chat and `:7b` for completions.
