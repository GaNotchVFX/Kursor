# CURSOR_TASK_phase2c_move_row.md — put the Kursor row on the screen Brandon actually sees
# Executor: cursor-agent (--trust). Branch: feat/onboarding-panel (stack on existing commits).

## ROOT CAUSE (verified 2026-08-17)
Phase-2 buttons were added to VoidOnboarding.tsx "page 0" — the FIRST-RUN overlay. Brandon's profile
is already onboarded, so that overlay never renders for him. The screen he sees (Kursor logo +
Open Folder + Open SSH) is src/vs/workbench/browser/parts/editor/editorGroupWatermark.ts —
plain-DOM TypeScript, lines ~195-220 build the existing buttons.

## TASK
1. Add the 6-button Kursor row to editorGroupWatermark.ts, rendered UNDER the existing
   Open Folder / Open SSH buttons: ASK (visual primary), BOOST, ECO, SHOW, CHECKPOINT, RESTORE.
2. Reuse the EXACT services already wired in commit c8305d4 — the accessor pattern in this file
   already retrieves services (ICommandService etc. are available). Import the same service
   interfaces the onboarding buttons use (ISendLLMMessageService / SCM service). NO new services.
3. Match the watermark's existing styling: same button classes/creation helpers used for
   openFolderButton/openSSHButton (plain DOM, .monaco-button). ASK slightly wider/primary-styled.
4. If Ollama unreachable (reuse the same detection from the onboarding work), render ONE button:
   "Set up local AI" instead of the row.
5. LEAVE the onboarding version in place (harmless for fresh installs). This is an ADDITIONAL mount.
6. Dispose pattern: this file manages disposables (transientDisposables) — register listeners there
   like the existing buttons do. No leaks.

## VERIFY
npm run buildreact (only if react files touched — plain TS here likely needs only compile)
npm run compile  → 0 errors
Commit: "watermark: Kursor 6-button row on empty-editor screen"

## DO NOT
- Refactor the watermark file, touch shortcut hints, or restyle existing buttons.
- Add settings, config, or any new service. One file edit + imports.
