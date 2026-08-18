# BUTTON_INVENTORY.md — Phase 0.3
# Source: kursor-panel.html, extensions/kursor-studio/extension.js, scripts/
# Status of source: PROTOTYPE, never worked. extension.js has a syntax error
# (unclosed cp.spawn( at line 22) and calls scripts/check_vram.ps1 which DOES NOT EXIST
# (scripts/ has only kursor-goose.ps1, kursor-mode.ps1, kursor-panel.ps1).
# => Phase 2 REBUILDS these as native Void commands. We port the INTENT, not this code.

## The 7 buttons + what each was meant to do

| # | Button            | Intent                                  | Backing today        | Ship? | Phase-2 form |
|---|-------------------|-----------------------------------------|----------------------|-------|--------------|
| 1 | Launch Kursor     | open the editor                         | launchKursor msg     | DROP  | redundant — the app IS Kursor once panel is baked in |
| 2 | Toggle Eco        | switch to 14b, free VRAM                | kursor-mode.ps1 ?    | SHIP  | status-bar toggle ECO state (plan 2.3) |
| 3 | Toggle Boost      | switch to 32k model                     | kursor-mode.ps1 ?    | SHIP  | status-bar toggle BOOST state (plan 2.3) |
| 4 | Panic             | kill GPU load NOW (show night)          | panic.ps1 (in ext)   | SHIP  | == SHOW state (plan 2.3). THE load-bearing one. |
| 5 | Make Checkpoint   | snapshot workspace                      | none wired           | ASK   | see decision below |
| 6 | Restore Checkpoint| roll back to snapshot                   | none wired           | ASK   | see decision below |
| 7 | Ask Kursor        | plain-English prompt to the agent       | askKursor msg        | SHIP  | this IS the chat box — the core of the whole thing |

## Recommendation (needs Brandon's yes/no)
SHIP 4: Ask (chat), Eco, Boost, Panic/SHOW. That is the entire stated vision — "chat and build,
one interface" + the throttle you asked for + GPU-free on show nights.

DROP Launch (self-referential once baked in).

DECIDE Checkpoint/Restore (5 + 6): never wired, but genuinely useful and NOT redundant with git —
they'd be one-click "save/restore my working state" for a non-terminal user. Two options:
  (a) drop for v1.1, revisit later — fastest path to shipping;
  (b) implement as thin wrappers over `git stash`/commit with friendly labels — ~half a day.
My lean: (a). Ship the 4 that ARE the vision; checkpoints are a v1.2 nicety, not blocking.

## GOOSE CHECK (scope fence)
NONE of the 4 ship-buttons need Goose. Eco/Boost/Panic = PowerShell + Ollama API. Ask = Void agent.
goose/ folder confirmed unused by the shipping set. Fence holds.
