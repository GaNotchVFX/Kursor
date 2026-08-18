# The "free Cursor" acceptance test — ~20 minutes

One real task through the full workflow. Not a feature checklist — the question
is *"could I have done this in Cursor, and did it cost zero?"* Every step names
its Cursor equivalent and a hard pass/fail.

**Setup:** open the **Kursor App** (cardboard icon) on the folder
`C:\Users\sauce\Documents\kursor-demo`. Status bar should read
`GPU x/23.9 GB  Boost` within a few seconds. If it doesn't, stop — that's a
finding, report it before anything else.

**The honest yardstick first:** local Qwen 7B/14B will not match Claude-in-
Cursor on *hard* problems. The fair test is: routine daily work feels fluent,
and the hard stuff has a working cloud lane you opt into. Judge against that,
not against magic.

---

## 1 · Tab — Cursor's autocomplete (2 min)

New file `quicksort.py`. Type `def quicksort(arr):` and pause.

- **PASS:** ghost-text suggestion within ~2 s; Tab accepts it; the code is sane.
- **FAIL:** nothing appears, or it takes >5 s every time.

This is the 1.5B model. It should feel instant.

## 2 · Ctrl+L — chat that knows your code (3 min)

`Ctrl+L`, ask: *"What files are in this project and what do they do?"*
Then a follow-up about the quicksort file specifically.

- **PASS:** grounded answer citing real files. No API-key prompt, ever.
- **FAIL:** generic answer that ignores the workspace, or any paywall/key nag.

## 3 · Ctrl+I — inline edit (3 min)

Select the quicksort function. `Ctrl+I`: *"add type hints and a docstring."*

- **PASS:** a diff appears in place; accepting applies it cleanly.
- **FAIL:** no diff, mangled code, or it rewrites things you didn't select.

## 4 · Checkpoint, then the agent — Cursor's Composer (8 min)

First click **Checkpoint** in the status bar (this is your undo for step 4).

Then click **Ask Kursor**: *"Write pytest tests for quicksort.py covering empty
list, duplicates, and already-sorted input. Run them and fix whatever fails."*
Pick **Plan first**, read the plan, approve.

- **PASS:** a Goose terminal opens already working; a test file exists at the
  end; the tests actually ran; you never typed a shell command yourself.
- **FAIL:** terminal opens and nothing happens (report immediately — that is
  the silent tool-call failure we fixed, and it would mean the fix regressed);
  or it loops without converging; or it claims success with no files on disk.

This step is the whole ballgame — multi-step agent work on local models. It is
also the first live test of the dispatch gate, so a failure here is
information, not just disappointment.

## 5 · Restore — Cursor's checkpoint rollback (2 min)

`Ctrl+Shift+P` → *Kursor: Restore a checkpoint* → pick the one from step 4.

- **PASS:** the test files vanish; a safety snapshot of the newer state was
  saved first (the dialog says so). Restore forward again if you want the tests
  back.
- **FAIL:** files remain, or anything is lost outright.

## 6 · The free proof — do it offline (2 min)

Turn **Wi-Fi off**. Repeat steps 1 and 2.

- **PASS:** identical behaviour. Cursor is a brick offline; this isn't. That
  single moment is the "it's actually free and actually local" proof.
- **FAIL:** anything stops working without the network.

## 7 · The thing Cursor can't do (1 min)

Wi-Fi back on. Click **PANIC** in the status bar.

- **PASS:** VRAM drops in the status bar within seconds, mode flips to Eco —
  your GPU is instantly clear for ClipSense/TD.
- **FAIL:** numbers don't move (check `ollama ps` in a terminal to see who's
  lying).

---

## Scoring

- **7/7** — it is a free Cursor, plus a VRAM guard Cursor doesn't have. Delete
  the old JS extension (`Documents\Kursor\extensions\kursor-studio`) and call
  the App done.
- **Steps 1–3 pass, 4 fails** — the *editor* replacement works; the *agent*
  lane needs either the 14B (`.\tools\kursor.ps1 local 14b`) or OpenRouter
  credits for the cloud lane. Still a usable daily driver.
- **Steps 1–3 shaky** — report exactly which, with what you saw; those are
  Continue config issues, all fixable.

Report failures by step number with what happened — "4: terminal opened,
nothing ran" tells me more than "the AI doesn't work."
