# Kursor — local, VRAM-optimized Cursor-alike

A Cursor-style AI IDE built from VS Code + Continue.dev + Ollama + Goose.
Local inference by default; Claude and Kimi available as opt-in cloud alternates.

## What's here

```
Kursor/
├── Kursor Panel.bat              # double-click: the control panel UI (also on your Desktop)
├── setup-kursor.ps1              # one-shot installer (already run)
├── .vscode/
│   ├── settings.json             # uv venv pin + Cursor-feel editor chrome
│   ├── keybindings.json          # Cursor-style bindings (Ctrl+L / Ctrl+I / Ctrl+Alt+A)
│   └── tasks.json                # auto-starts a Goose terminal when a project opens
├── scripts/
│   ├── kursor-panel.ps1          # control panel UI (WPF) - ties everything together
│   ├── kursor-goose.ps1          # Goose launcher: -Mode + -Provider switches
│   └── kursor-mode.ps1           # VRAM profile switch: eco | boost
├── continue/
│   └── config.yaml               # deployed to %USERPROFILE%\.continue\config.yaml
└── goose/
    ├── config.yaml               # deployed to %USERPROFILE%\.config\goose\config.yaml
    └── custom_providers/
        └── kimi.json             # deployed to %USERPROFILE%\.config\goose\custom_providers\
```

## 0. Control Panel (start here)

Double-click **`Kursor Panel.bat`** (or the "Kursor Panel" Desktop shortcut).
One small window ties the whole stack together:

- **Live status** - Ollama up/down, active profile, which models are loaded
  and exactly how much VRAM each is holding (from `api/ps`)
- **GPU pressure line + VRAM guard** - a live "X GB free of 23.9 GB" readout
  that counts every app on the GPU (not just Ollama), with a green/yellow/red
  dot. Clicking Boost or launching the 14B without enough free VRAM pops a
  warning dialog before anything happens. Auto-refreshes every 5 seconds.
- **PANIC button** - one click unloads every model from VRAM (`ollama stop` per
  loaded model) for when ClipSense or another heavy app needs the GPU
  immediately. Non-destructive: models reload automatically on next use.
- **Eco / Boost buttons** - flip the VRAM profile; Ollama restarts itself
- **Codebase search button** - color-coded state for the nomic-embed-text
  helper: gray = off, green = on (shows minutes until it auto-unloads),
  orange = about to time out (click to keep it alive). Click toggles it.
- **Goose launch** - pick permission mode, provider, and local brain
  (7B eco / 14B boost), click, get a terminal
- **Ask in plain English** - type a normal sentence, Goose opens already
  working on it. The **Plan first** checkbox makes Goose write a step-by-step
  plan and wait for your OK before touching anything.
- **Preferences (API keys)** - paste keys for Gemini, Claude, and Kimi once;
  they are stored in your Windows user account (never in files) and Continue +
  Goose pick them up from there. Green dot = key saved.
- **Tools** - open a project in VS Code, open the Kursor folder

## 1. Goose at launch (auto-start)

`.vscode/tasks.json` opens a dedicated "Goose" terminal (local Qwen 7B,
smart_approve) every time you open a project folder. First time, VS Code asks
to allow automatic tasks: **Terminal → Configure Tasks → Allow Automatic Tasks**
(or click Allow when prompted). Manual variants live under
**Terminal → Run Task**: "Goose: Kursor session" and "Goose: autonomous session".

## 2. Permission mode — the approval switch

Like Cursor's ask/auto toggle or Claude Code's permission modes:

| Mode | Behavior | How to get it |
|---|---|---|
| `smart_approve` (default) | low-risk auto-approved, destructive asks | default everywhere |
| `approve` | every tool call asks | `kursor-goose.ps1 -Mode approve` |
| `auto` | no approvals at all | `kursor-goose.ps1 -Mode auto` |
| `chat` | chat only, no edits/commands | `kursor-goose.ps1 -Mode chat` |

Mid-session, type `/mode auto` (or any mode) inside Goose — instant switch.
Permanent default: edit `GOOSE_MODE` in `%USERPROFILE%\.config\goose\config.yaml`.

## 3. Provider switch — local / Gemini / Claude / Kimi

Continue (sidebar): the model dropdown now lists **Qwen Chat 7B (local)**,
**Qwen Chat 14B (boost only)**, **Gemini Pro**, **Claude Sonnet**, and
**Kimi K2.5**. Autocomplete always stays local 1.5B.

Goose (terminal):
```powershell
kursor-goose.ps1 -Provider ollama -LocalModel 7b     # local (default)
kursor-goose.ps1 -Provider ollama -LocalModel 14b    # local boost brain
kursor-goose.ps1 -Provider gemini    # needs GEMINI_API_KEY (you have Gemini Pro)
kursor-goose.ps1 -Provider claude    # needs ANTHROPIC_API_KEY
kursor-goose.ps1 -Provider kimi      # needs MOONSHOT_API_KEY
```

Key setup: use the **Preferences** card in the panel (paste once, saved to
your Windows user account, never to files). Manual alternative:
```powershell
setx GEMINI_API_KEY    "AIza..."
setx ANTHROPIC_API_KEY "sk-ant-..."
setx MOONSHOT_API_KEY  "sk-..."
```
Open a new window/terminal after `setx`. If your Kimi plan uses a different
model id, edit the model field in `continue/config.yaml` and
`goose/custom_providers/kimi.json`.

**The 14B is boost-only:** qwen2.5-coder 14B q4_K_M wants ~9 GB of VRAM.
Use it when ClipSense and other heavy apps are closed and the profile is
Boost. In Eco, stick to the 7B.

**About "regular Cursor":** Cursor is a closed, separate product — no tool can
integrate with it programmatically. But nothing here conflicts with it; you can
open the same project in Cursor and Kursor side by side, and this stack mirrors
its UI and shortcuts.

## 4. VRAM/RAM profile switch

```powershell
kursor-mode.ps1 eco     # ClipSense / AV engines running: 2 models, 1 parallel (~7 GB ceiling)
kursor-mode.ps1 boost   # machine is free: 3 models, 2 parallel requests
```

Both scripts set the persistent env vars **and** restart the Ollama tray app so
the new limits apply immediately (Ollama is restarted, never left stopped).
Ollama has no literal "RAM cap" knob — these three variables are the real
levers over how much VRAM/RAM the inference server may claim.

## Status

Installed and verified: VS Code extensions (Python, Pylance, Continue 2.0,
Ruff), Ollama v0.32.6 with VRAM limits active, qwen2.5-coder 1.5B q8_0 + 7B
q4_K_M + 14B q4_K_M, nomic-embed-text for codebase search, Goose 1.45.0,
system Node.js for the codebase-memory MCP.

## The Kursor distro (it is its own editor now)

- **Phase 1 - Portable Kursor** (done): `installer/install-kursor.ps1`
  built `C:\Users\sauce\Kursor-Editor` - a self-contained VSCodium portable
  install with Kursor settings, the bundled **kursor-studio** extension
  (status-bar VRAM guard, eco/boost toggle, PANIC, git checkpoints with
  restore, plain-English Ask), Continue + basedpyright + Ruff from Open VSX,
  a Kursor icon, and a Desktop shortcut named "Kursor".
- **Phase 2 - Source fork** (scaffold done): Void editor source + its
  void-builder packaging pipeline cloned to `Documents\Kursor-distro\`,
  rebranded to Kursor by `distro/rebrand-kursor.ps1` (identity, fresh
  AppIds, Open VSX gallery, icons). Build steps + the one prerequisite
  (VS Build Tools, Node 20.18.2) are in `distro/BUILD.md`.
- **Sharing**: LICENSE (MIT) and .gitignore included; read
  `DISTRO-NOTES.md` for the legal notes (Open VSX, no Pylance in the fork,
  no Cursor branding, keys never in files).
