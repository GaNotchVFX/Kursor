# OPUS48_PLAN.md — Kursor: ship the one-interface build
# Executor: Claude Opus 4.8 (architect/reviewer). Grind goes to Cursor CLI (`agent -p`) or local qwen via omp.
# Owner: Brandon. Machine: OATtheGOAT (Windows, GPU shared with ClipSense/TD shows).

## VISION (verbatim from Brandon)
"Chat and build like in Cursor. Don't care about the IDE part. One easy interface —
the Kursor Panel baked in. Free. Dummy proof."

## GROUND TRUTH (verified 2026-08-17)
- Product = Void fork at GitHub GaNotchVFX/Kursor. Built app in C:\Users\sauce\Documents\Kursor-distro (v1.0.0 zip).
- Panel work (kursor-panel.html, kursor-ui.html, Kursor Panel.bat, goose/, installer/, ACCEPTANCE_TEST.md)
  lives UNVERSIONED in C:\Users\sauce\Documents\Kursor. It was never integrated into the fork. That is the whole bug.
- main does NOT compile: missing src/vs/workbench/contrib/void/browser/react/out/* (run `npm run buildreact`)
  + pre-existing type error voidSelectionHelperWidget.ts:72.
- Devin PRs unmerged: #4 (+748 void unit tests), #5 (+334 Ollama wizard: qwen-coder-32k Modelfile,
  flash-attn env, eco/boost, Goose cfg). Devin quota dead — do not wait for it.
- kursor-demo = goose sandbox (has git). Kursor-distro = build scripts + logs (no git).

## SCOPE FENCE (hard rules)
- NO new harnesses. Goose, Cline, Roo, Continue are OUT. Void's own agent does that job.
- Stack is exactly: Ollama (engine) + Kursor fork (GUI) + omp (terminal, already set up — untouched).
- Opus 4.8 does: recon, decisions, workbench-contrib wiring, review. Cursor/local does: mechanical edits, test grind.
- Kimi = adversarial review on the welcome-screen contrib change before merge.

## PHASE 0 — STOP THE BLEEDING (30 min, do first, no exceptions)
0.1  git init C:\Users\sauce\Documents\Kursor; commit everything as-is ("panel work, pre-integration snapshot").
     Push to a new branch `panel-source` on GaNotchVFX/Kursor (orphan branch is fine). Unversioned = unacceptable.
0.2  Recon [DONE 2026-08-17]: FIVE open PRs, not two. Merge order matters:
     #1 command-injection fix in SCM git bridge + workflow perms — SECURITY, merge FIRST in Phase 1.
     #2 refactor void contrib into shared helpers — TOUCHES THE SAME FILES Phase 2 edits. Sequence hazard;
        decide before/after Phase 2 deliberately, do not merge ad hoc.
     #3 propagate swallowed errors — low risk, merge in Phase 1.
     #4 +748 void unit tests — Devin Review PASS, safe (Phase 1).
     #5 Ollama wizard — NO CI, untested; strip Goose + manual-verify before trust (Phase 1).
     Still TODO in 0.2: diff v1.0.0 zip manifest vs main to learn what the shipped build contains.
0.3  Read kursor-panel.html + Kursor Panel.bat. Produce BUTTON_INVENTORY.md: every button, what it invokes,
     whether it needs Goose or is just a command. STOP — Brandon approves which buttons ship. (5-min gate.)

## PHASE 1 — MAIN COMPILES (self-hosting milestone)
1.1  npm install --ignore-scripts --no-audit --no-fund
1.2  npm run buildreact  (regenerates contrib/void/browser/react/out)
1.3  Fix voidSelectionHelperWidget.ts:72 type error. Smallest correct fix; no drive-by refactors.
1.4  node test/unit/node/index.js --runGlob "**/void/test/**/*.test.js"  → green
1.5  Review + merge PR #4 (tests only, low risk). Then PR #5 WITH EDITS: keep Modelfile/env/eco-boost,
     STRIP the Goose configuration (scope fence). Verify wizard's VRAM detection runs on this GPU.
1.6  Tag `compiles-again`. From here Kursor's own panel on qwen does the grinding.

## PHASE 2 — THE MARRIAGE (panel into the fork)
2.1  Port approved buttons from kursor-panel.html into a Void workbench contrib that REPLACES the stock
     welcome screen (the Open Folder / Open SSH page). Buttons invoke Void agent + VS Code commands directly.
     No Goose process. No embedded HTML wrapper. Native contrib, same React pipeline as the rest of void/.
     APPROVED BUTTON SET (Brandon 2026-08-17, see BUTTON_INVENTORY.md): Ask (chat), Eco, Boost,
     Panic/SHOW, Make Checkpoint, Restore Checkpoint. Dropped: Launch Kursor.
     NOTE: panel prototype never ran (extension.js syntax error + missing check_vram.ps1) — REBUILD intent,
     do not port the dead JS. Checkpoint/Restore = friendly git stash/commit + restore wrappers.
2.2  Panel defaults (zero-config): provider Ollama http://localhost:11434, chat/agent = qwen-coder-32k,
     tab completion = qwen2.5-coder:14b. If Ollama missing → panel shows ONE button: "Set up local AI"
     → runs PR #5 wizard. That is the dummy-proof path.
2.3  Status-bar toggle, three states:
     BOOST  = qwen-coder-32k, keep_alive 30m        (heavy refactor sessions)
     ECO    = qwen2.5-coder:14b, keep_alive 0       (light work, VRAM mostly free)
     SHOW   = unload all models (ollama stop / keep_alive 0, verify VRAM freed)  ← ClipSense/TD nights
2.4  Kimi adversarial review of 2.1 diff. Fix findings. Merge.

## PHASE 3 — SHIP + CONVERGE (kill the copy sprawl this created)
3.1  build-kursor.ps1 → Kursor-v1.1.0-win32-x64.zip into Kursor-distro. Delete Kursor-win32-x64.v1.0.0-old.
3.2  Run ACCEPTANCE_TEST.md against the new build. Every failure is a punchlist item, not a shrug.
3.3  Converge to ONE source of truth: the GitHub fork. Documents\Kursor keeps only panel-source history
     (now on the `panel-source` branch); its goose/ and continue/ folders get a DEPRECATED.md, nothing more.
     kursor-demo stays as sandbox. Nothing new gets created outside the repo. Ever.
3.4  Update README: install = download zip, run installer, click "Set up local AI". Three steps. Done.

## DEFINITION OF DONE
Brandon double-clicks Kursor → his panel (not stock Void) → types a request → local qwen edits files
→ $0 spent → SHOW toggle frees the GPU on show nights. Everything in git. No orphan folders.

## BUDGET RULES FOR OPUS 4.8
- Plan/review in Opus; implementation prompts dispatched to Cursor CLI or Kursor-on-qwen. Never grind files in Opus.
- One phase per session. Commit + push before session end, always — no work stranded in a dead context window.
- If blocked > 20 min on anything, write the blocker into this file and stop; do not burn tokens thrashing.

## PHASE 2.5 — RELIABILITY GATE (decides if v1.2 exists)
After 2.2 works: run 10 real edit tasks through the panel (Void agent + qwen-coder-32k) on the Kursor
repo itself. Score: applied-clean / needed-retry / failed. 8+ clean → ship v1.1, done, no v1.2.
Under 8 → v1.2 is justified:

## V1.2 (ONLY IF THE GATE FAILS — do not build speculatively)
Swap the panel's backend from Void's agent to omp via pi RPC mode (JSONL over stdin/stdout;
protocol: pi-mono packages/coding-agent/docs/rpc.md; OpenClaw is the reference integration).
Panel spawns `omp --rpc` per workspace, streams events into the existing panel UI. Wins: hashline
edits + LSP = local models stop fumbling diffs; omp's role routing = eco/boost gets smarter free.
Cost: rebuild diff-review/apply UX the Void agent gives for free. That cost is why the gate exists.
