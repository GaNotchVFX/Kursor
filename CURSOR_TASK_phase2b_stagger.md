# CURSOR_TASK_phase2b_stagger.md — serialize model loading at startup
# Executor: cursor-agent (--trust). Branch: feat/onboarding-panel (stack on the panel work).
# DO NOT start until told — the panel click-test/merge happens first.

## PROBLEM (Brandon, 2026-08-17, observed on first dev-build launch)
Kursor auto-loads multiple Ollama models simultaneously at startup (chat model + tab-completion
model + any embedding warmup). On a 24 GB shared VJ GPU that's a launch-time VRAM slam.

## REQUIRED BEHAVIOR (Brandon's rule, verbatim intent)
- At startup, load AT MOST ONE model automatically.
- A second model may only begin loading after the first has been AVAILABLE (loaded, responding)
  for 30 seconds.
- Same rule for any subsequent model: 30s of availability before the next load starts.
- User-initiated actions (clicking BOOST/ECO, sending a chat) may jump the queue — an explicit
  click is consent. The gate is for AUTOMATIC warmup only.

## IMPLEMENTATION SHAPE (keep it this small)
- One gate in the existing LLM send/warmup path (sendLLMMessageService / the ollama impl added
  in c8305d4): a module-level load-queue with lastLoadAvailableAt timestamp.
- Warmup requests enqueue; dequeue condition = (now - lastLoadAvailableAt) > 30s.
- "Available" = the model answered a 1-token ping, not merely that the load POST returned.
- Tab-completion model becomes lazy: first completion request triggers its (queued) load.
- No new services, no settings UI. One constant (30s) near the gate with a comment.
- Log each deferred load to the existing output channel so behavior is visible.

## DONE =
Cold launch loads exactly one model; second model enters only after 30s of first being live;
clicking a button overrides immediately; buildreact+compile clean; commit
"llm: serialize startup model loads (30s gate)" on feat/onboarding-panel.
