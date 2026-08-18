# CURSOR_TASK_phase3_agents.md — Clippy/Rover/Genius character layer
# Executor: cursor-agent (--trust) once credits restored, OR direct edit. Branch: feat/onboarding-panel.
# NOT urgent. Phase 3 polish. Do the licensing decision (below) BEFORE any public build.

## VISION (Brandon, 2026-08-18)
Bring back the Microsoft Agent trio as Kursor's personality, each with a ROLE:
- CLIPPY — greets on first launch, is the tutorial/onboarding character (replaces current emoji-📎 coach).
- ROVER (the dog) — pops up occasionally for casual chats / idle tips during normal use.
- GENIUS (Einstein) — appears periodically WHILE BOOST is enabled (the "heavy brain is on" mascot).

## SOURCE OF SPRITES
- Spritesheets + frame timings: https://clippy.pi0.io  (Pooya Parsa's extraction) and the
  felixrieseberg/clippy base (Electron animation helpers). Animations incl. Wave, Think, GetAttention, etc.
- These are Microsoft Agent characters (Clippit, Rover, Genius). See LICENSING below.

## LICENSING — DECIDE BEFORE SHIPPING (do not skip)
- Character ARTWORK is Microsoft's, trademarked. MIT covers the extraction CODE, NOT the images.
- OK: Brandon's own local/personal build. NOT OK: bundling the sprites in a distributed/sold Kursor.
- Therefore BUILD THE CHARACTER LAYER SWAPPABLE:
  - a single `agentCharacter` module maps role -> spritesheet URL + frame map.
  - personal build points at the real MS sprites; public build points at ORIGINAL mascots (commission/redraw).
  - never hardcode the MS assets into shared component logic.

## IMPLEMENTATION SHAPE
- New: a small AgentSprite renderer (canvas or CSS-sprite div) that plays a named animation from a
  spritesheet + frame-timing map. Port the minimal frame player from felixrieseberg/clippy (MIT code).
- Onboarding (watermark, editorGroupWatermark.ts): replace the emoji bubble's 📎 with CLIPPY sprite,
  keep the existing tip cycle + "Got it" dismiss. Clippy plays Wave on first show, Think between tips.
- Idle/ambient (needs a host that persists during normal use, not just the empty-editor watermark):
  ROVER appears on a timer (e.g. every 20-40 min of active use) with a short tip, auto-dismiss.
  Decide host: a small always-available overlay contribution, NOT the watermark (which vanishes once a
  folder opens). This is the ONE part that needs a real mount point beyond the current file.
- BOOST tie-in: when BOOST is toggled on (the onBoost handler in editorGroupWatermark.ts / its service),
  set a "boostActive" flag; GENIUS appears periodically while that flag is true, disappears on ECO/SHOW.
- Respect a global "reduce mascots" setting (some users hate this — provide an off switch in settings).

## DONE =
Clippy greets + teaches on first launch (real animation), Rover ambient during use, Genius while BOOST on,
all behind a swappable character source and a user off-switch. buildreact+compile clean. Commit per character.

## SEQUENCING
Ships AFTER: (1) the 6 buttons are click-verified working, (2) the current build is confirmed good.
The ambient Rover/Genius hosting is the only architecturally new piece — scope that first.
