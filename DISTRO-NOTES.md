# Kursor - Tier 3 Distro Notes (research 2026-08-09)

Goal: Kursor as its own downloadable editor - a real VS Code fork/distro,
standalone name "Kursor" (no "inspired by Cursor" framing), shared free.

## Candidate bases (ranked for our build)

### 1. Void - github.com/voideditor/void  (Apache-2.0 / MIT)
THE reference for "fork VS Code + add AI". STATUS: archived 2026-06-02,
development paused, repo read-only. But the authors explicitly kept it up as
a forking reference, and it solves the hard 80% we would otherwise rediscover:
- VOID_CODEBASE_GUIDE and HOW_TO_CONTRIBUTE docs - the map of the vscode repo
- void-builder repo + GitHub Actions: packaging, code signing, auto-update
  (VS Code's own build pipeline is private - this is the hardest part, done)
- Technique for mounting React + Tailwind inside the VS Code workbench
  (build-pipeline changes to compile React and scope Tailwind)
- EditCodeService - streams AI edits as live diffs token by token
- VoidModelService - background file edits, syncs OS files with text buffers
- Their "Void Forks" list points to newer community continuations - check
  those for an actively maintained base before forking the archive itself

### 2. PearAI - github.com/trypear/pearai-app (+ trypear/pearai-submodule)  (Apache-2.0)
Architecture = OUR stack, productized: fork of VS Code + fork of Continue.dev
as a submodule. Actively maintained. Proof that "VS Code + Continue underneath"
is a legitimate distro architecture, not a hack. Worth studying for how they
wire the Continue fork into product.json and bundle it.

### 3. VSCodium - github.com/VSCodium/vscodium  (MIT)
Clean, telemetry-stripped Code-OSS binaries. The pragmatic Phase-1 base:
rebrand and bundle without maintaining a full source fork on day one.

### 4. Raw Code-OSS - github.com/microsoft/vscode  (MIT)
The true upstream. Maximum control, maximum work. Only if 1-3 fall short.

### Honorable mentions (idea sources, not bases)
- Melty - github.com/meltylabs/melty - "watches what you do", real-time
  understanding of your changes
- Zed - github.com/zed-industries/zed - Rust, not forkable for us, but its
  speed and minimal chrome are design references
- GitHub Copilot Chat extension went MIT (June 2025) - readable reference for
  how Microsoft does inline chat + agent mode inside VS Code

## Ideas to steal for Kursor (from the research)

1. **Checkpoints** (Void): snapshot before every AI edit, visual timeline,
   one-click rollback. Goose has no equivalent - biggest UX gap vs Cursor.
2. **Gather mode** (Void): read-only AI mode that can look but never touch.
   We have `chat` mode in the launcher - surface it as a first-class mode.
3. **Streaming diffs** (Void EditCodeService): edits appear live as the model
   generates, not all at once at the end.
4. **One-click "import from VS Code"** (Void + PearAI): settings, keybindings,
   extensions migrate in one click. Critical for adoption.
5. **Direct-to-provider, no backend** (Void's core philosophy): already ours.
   This is the marketing line: "no Kursor servers exist".
6. **Plain-English command layer**: our Ask box + plan-first checkbox is a
   differentiator nobody else ships - keep it central in the distro.
7. **VRAM guard / resource awareness**: also unique - no other editor knows
   how much GPU memory it is holding. Kursor's identity: the AI editor for
   machines that also do real work (AV, rendering, games).
8. **Auto-update + signing pipeline** (Void's GitHub Actions): copy early,
   not after launch.

## Legal / practical traps for a distro

- **Marketplace**: Microsoft's VS Marketplace ToS allows only official MS
  builds. A fork MUST use Open VSX (open-vsx.org) as its extension registry.
- **Pylance is not licensed for forks.** Our current stack uses Pylance - the
  distro must switch to basedpyright (MIT, on Open VSX). Continue and Ruff
  are both on Open VSX already.
- **Name/branding**: replace ALL vscode strings, icons, and product.json
  fields (nameShort, nameLong, applicationName, dataFolderName, etc.).
  "Kursor" standalone - do not use Cursor's name or logo anywhere.
- **Do not ship MS binaries**: build from source or from VSCodium (MIT).
- **Licenses to carry**: our code MIT (or Apache-2.0); keep Apache-2.0
  notices for Continue/Goose-derived parts; models pulled via ollama at
  install time (Qwen2.5-Coder is Apache-2.0, but let ollama fetch them).
- **Keys stay out of files** (already true - env vars only). Add .gitignore +
  a pre-share check so no config ever leaks a key.

## Roadmap (proposed)

- **Phase 1 - "Portable Kursor"** - DONE 2026-08-09.
  `installer/install-kursor.ps1` builds it: VSCodium portable at
  `C:\Users\sauce\Kursor-Editor` (self-contained via data/ folder), Kursor
  settings/keybindings, Continue + basedpyright + Ruff + Python from Open
  VSX, kursor-studio extension bundled, Kursor icon + Desktop shortcut,
  models pulled. Re-runnable and safe.
- **Phase 2 - Real fork** - COMPILES AND RUNS 2026-08-09.
  Void source cloned to `C:\Users\sauce\Documents\Kursor-distro\void`,
  void-builder pipeline beside it, `distro/rebrand-kursor.ps1` applied,
  full toolchain installed (VS Build Tools + Spectre libs, standalone Node
  20.18.2 in `Kursor-distro\tools\node20`), `npm ci` + React bundle + gulp
  compile all green. Launched via `scripts\code.bat` - process "Kursor",
  window "Kursor Dev". Working recipe + all pitfalls in `distro/BUILD.md`.
  Remaining: `npm run gulp vscode-win32-x64` to package a release zip,
  then the signing decision (unsigned vs SignPath free OSS cert).
- **Phase 3 - Kursor-only features** - PARTIALLY DONE 2026-08-09.
  Shipped in the kursor-studio extension (works in both VS Code and the
  Phase 1 portable editor): status-bar VRAM guard with color states,
  eco/boost toggle with guard dialog, PANIC unload, git checkpoints with
  restore picker + safety snapshot, plain-English Ask with plan-first
  option. Still native-fork-only: Void's streaming diffs (EditCodeService),
  checkpoint UI, and Gather mode - source is in
  `Kursor-distro\void\src\vs\workbench\contrib\void\browser\` ready to
  rebrand and reuse.

## Open questions
- Which Void community fork is most alive? (check their Void Forks list)
- Windows signing cert: free options (SignPath for OSS) or self-signed + note
- Keep Goose as the agent backend, or embed Continue's agent mode only?
