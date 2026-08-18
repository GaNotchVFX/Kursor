# Building Kursor from source (Phase 2)

STATUS: PACKAGED 2026-08-09 22:18. Full release build succeeded (32 min).
Unsigned portable build output:
  C:\Users\sauce\Documents\Kursor-distro\VSCode-win32-x64\Kursor.exe
(456 MB folder, product identity "Kursor", smoke-tested: launches and runs
with PostHog telemetry stripped - no network calls to us.i.posthog.com).
To zip for sharing, use the vscode-win32-x64-archive gulp task or just
zip the folder. This build is UNSIGNED: Windows SmartScreen will warn
until the SignPath certificate arrives (see SIGNPATH.md).

Dev-build status: PROVEN WORKING 2026-08-09. The fork compiles and launches as
"Kursor Dev" (process name Kursor, title bar Kursor). All prerequisites are
already installed on this machine.

What is here:

- `C:\Users\sauce\Documents\Kursor-distro\void` - full Void editor source,
  rebranded to Kursor (product.json identity, fresh AppIds, Open VSX
  gallery, Kursor icons)
- `C:\Users\sauce\Documents\Kursor-distro\void-builder` - Void's packaging
  pipeline (patches, icons, release scripts - the part VS Code keeps private)
- `C:\Users\sauce\Documents\Kursor-distro\tools\node20` - standalone Node
  20.18.2 (the version the repo pins in .nvmrc)
- `C:\Users\sauce\Documents\Kursor-distro\build-kursor.ps1` - npm ci + compile
- `C:\Users\sauce\Documents\Kursor-distro\compile-kursor.ps1` - compile only
- `distro/rebrand-kursor.ps1` - the rebrand script (idempotent)

## The working recipe (in order)

```powershell
# 1. Void's React/Tailwind bundle MUST be built before the main compile
#    (only needed once, or when the Void UI code changes):
cd C:\Users\sauce\Documents\Kursor-distro\void\src\vs\workbench\contrib\void\browser\react
C:\Users\sauce\Documents\Kursor-distro\tools\node20\node.exe build.js

# 2. Compile (scripts set all required env vars):
C:\Users\sauce\Documents\Kursor-distro\build-kursor.ps1    # first time: npm ci + compile
C:\Users\sauce\Documents\Kursor-distro\compile-kursor.ps1  # later: compile only

# 3. Launch the dev build:
cd C:\Users\sauce\Documents\Kursor-distro\void
.\scripts\code.bat

# 4. Package a release zip:
npm run gulp vscode-win32-x64
```

## Pitfalls hit and fixed (all baked into the scripts)

1. **MSB8040 Spectre** - the VCTools workload alone is not enough; you also
   need `Microsoft.VisualStudio.Component.VC.Runtimes.x86.x64.Spectre`.
   The VS Installer refuses `--passive` when not elevated (exit 5007), and
   `Start-Process -ArgumentList` silently strips quoting on paths with
   spaces - embed quotes inside the argument strings.
2. **UTF-8 BOM in product.json** - PowerShell `Set-Content -Encoding UTF8`
   adds a BOM; the gulp build's `JSON.parse` rejects it. The rebrand script
   writes with `UTF8Encoding($false)` instead.
3. **PS 5.1 ConvertTo-Json pads values** (`"nameShort":  "Kursor"` - two
   spaces) which breaks `scripts\code.bat`'s findstr parsing (it expects
   exactly one space). The rebrand script normalizes with a regex.
4. **Git Bash drops `ProgramFiles(x86)`** from the environment block, so
   `build/npm/preinstall.js` could not find Visual Studio. The build scripts
   set `vs2022_install` and `ProgramFiles(x86)` explicitly.
5. **Global npm prefix pollution** - a user-level npm prefix pointing at a
   nonexistent folder broke npx inside node-pty's postinstall. The build
   scripts pin `npm_config_prefix` to the standalone Node.
6. **React bundle first** - `Cannot find module './react/out/...'` errors
   mean step 1 was skipped.

## Release pipeline (when you are ready to share)

`void-builder` is the release pipeline Void used: it fetches upstream,
applies patches in `patches/`, swaps `product.json` and `icons/`, builds,
and publishes. Study `build.sh`, `prepare_vscode.sh`, and `version.sh`.
Their GitHub Actions (referenced from the main repo README) handle signing
and auto-update.

Signing: for a free community build, either ship unsigned (SmartScreen
warning users click through) or apply for a free OSS cert via SignPath.io.

## Before public release checklist

- [ ] Replace `resources/win32/code.ico` with a proper multi-size .ico
      (16/32/48/256). The current one is single-size.
- [x] Fresh `win32*AppId` GUIDs (done by rebrand)
- [ ] Replace `YOURUSER` in distro/rebrand-kursor.ps1 and re-run, or edit
      product.json URLs directly
- [x] Replace standalone "Void" UI strings (done 2026-08-09: 124 strings
      across 32 files, cube logo swapped for Kursor mark; note that
      `extensionTransferService.ts` intentionally keeps "Void" paths because
      they point at a real Void installation for settings import)
- [ ] Keep LICENSE.txt (MIT) + LICENSE-VS-Code.txt + ThirdPartyNotices.txt
- [ ] Decide the Void AI panel story: keep Void's built-in chat/agent UI
      (it is already in this source!) or strip it and keep Continue
- [ ] Auto-update endpoint: point at your own release feed or disable

## Phase 3 integration notes (the "snagged" features)

Already in YOUR hands from the clone:

- Streaming diffs: `src/vs/workbench/contrib/void/browser/editCodeService*`
  (Void's EditCodeService - edits appear live, token by token)
- Background file edit sync: VoidModelService in the same folder
- Checkpoints UI: `src/vs/workbench/contrib/void/browser/checkpointService*`
  (native version of the git-checkpoint feature in our kursor-studio extension)
- Gather mode (read-only AI): part of the same contrib folder

The kursor-studio extension already gives Phase 1 users: status-bar VRAM
guard, eco/boost toggle, PANIC, git checkpoints + restore, plain-English Ask.
The Void contrib folder is the native Phase 3 version of the same ideas.
