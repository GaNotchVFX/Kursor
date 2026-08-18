# CURSOR_TASK_phase2.md — bake the Kursor panel into the onboarding screen
# EXECUTOR: Claude Opus 4.8, DIRECTLY. (Rule change 2026-08-17: Opus executes. This is no longer a
#   prompt for cursor-agent / local qwen. Filename kept so existing docs still resolve.)
# Repo: C:\Users\sauce\Documents\Kursor-distro\void  (origin GaNotchVFX/Kursor, branch main, COMPILES CLEAN)
# All architecture decisions below are MADE — implement, don't redesign.

## KEY FINDING (why this is straightforward)
- The fork ALREADY COMPILES. `tsc -p src/tsconfig.json --noEmit` exits 0. node_modules + react/out present.
- The welcome screen = the Void ONBOARDING React component, already mounted. We edit IT.
  Do NOT build a new workbench contrib. Reuse the existing mount.

## EXACT FILES
- Mount (do not touch): browser/voidOnboardingService.ts — mounts mountVoidOnboarding on .monaco-workbench, AfterRestored.
- Component TO EDIT: browser/react/src/void-onboarding/VoidOnboarding.tsx
- Entry (do not touch): browser/react/src/void-onboarding/index.tsx -> exports mountVoidOnboarding
- Rebuild after edits: `npm run buildreact` (regenerates react/out), then `npm run compile`, then launch.

## SETUP (do first)
```
cd C:\Users\sauce\Documents\Kursor-distro\void
git add CURSOR_TASK_phase2.md && git commit -m "spec: Phase 2 onboarding panel (Opus executes)" && git push
git checkout -b feat/onboarding-panel
```
Leave `resources/win32/code.ico` / `code.ico.k-original` alone (icon-swap leftovers, not yours).
Before writing any button, read VoidOnboarding.tsx end-to-end and locate the existing services it
imports (useIsDark(), useSettingsState() are already there) — match that style, reuse those hooks.

## THE 6 BUTTONS (approved 2026-08-17, from BUTTON_INVENTORY.md — DROP "Launch Kursor")
Add a Kursor control row to VoidOnboarding.tsx. Each button wires to an EXISTING Void service; NO Goose, NO shell HTML.
Build them in this order — Ask first (the centerpiece), SHOW early (the load-bearing one).

1. ASK      — the chat box. Focus/open the Void sidebar chat (sidebarPane.ts / chatThreadService.ts).
              This is the primary control; make it the visual centerpiece.
2. SHOW     — unload ALL models: POST keep_alive:0 for every loaded model (Ollama /api/generate or /api/chat
              per model from `ollama ps` / GET /api/ps), then VERIFY VRAM freed via nvidia-smi.
              This is the show-night GPU-release button. MUST actually free VRAM, not just switch a pref.
              Status label: SHOW.
3. BOOST    — POST to Ollama http://localhost:11434 to load qwen-coder-32k, set the model pref in
              voidSettings; keep_alive 30m. Status: BOOST.
4. ECO      — repoint model pref to qwen2.5-coder:14b; keep_alive 0. Status: ECO.
5. CHECKPOINT — friendly wrapper: `git -C <workspaceFolder> add -A && git commit -m "checkpoint <ts>"`
                (or stash push). Surface success as a toast. No terminal shown to user.
6. RESTORE    — list recent checkpoints (git log/stash list), let user pick, restore. Confirm before hard ops.

## MODEL/PROVIDER DEFAULTS (plan 2.2)
Provider Ollama http://localhost:11434; chat/agent = qwen-coder-32k; tab completion = qwen2.5-coder:14b.
If Ollama not reachable on load -> the panel shows ONE button "Set up local AI" that runs the PR #5 wizard.

## CONSTRAINTS
- Match the existing onboarding React/Tailwind style.
- One button = one existing service call. If a wiring needs a service that doesn't exist, STOP and write the
  gap into this file under "## BLOCKERS" — do not invent a new subsystem.
- After EACH button works: `npm run buildreact && npm run compile`, launch, verify by clicking. Then
  `git commit` (one commit per button, message "onboarding: <BUTTON> button"). Six commits total.
- Push the branch after each commit (`git push -u origin feat/onboarding-panel`) so nothing strands.

## REVIEW (Opus does this too, before merge)
- Re-read the full diff: every button -> an EXISTING service. SHOW specifically must free VRAM (check with
  nvidia-smi before/after clicking it).
- `kimi -p` adversarial pass on the diff. Fix findings.
- Final `npm run buildreact && npm run compile` clean, launch, click all 6.
- Open the PR on GaNotchVFX/Kursor; merge when green.

## DONE =
Launch Kursor -> onboarding screen shows the 6-button Kursor row -> each verified by click ->
buildreact+compile clean -> merged on GaNotchVFX/Kursor.

## BLOCKERS
(none yet — write here if a button needs a service that doesn't exist; do not build a new subsystem)
