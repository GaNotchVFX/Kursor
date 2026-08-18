# Kursor

**A free, local-first AI code editor.** Kursor is a fork of
[Void](https://github.com/voideditor/void) (itself a fork of VS Code),
rebranded and rebuilt for people who want Cursor-style AI assistance
without a subscription - and without sending their code anywhere they
didn't choose.

## What makes it Kursor

- **Zero telemetry.** Void's PostHog metrics pipeline is stripped out.
  The editor makes no analytics calls home.
- **Local-first AI.** Designed to run against [Ollama](https://ollama.com)
  with local Qwen models - code never leaves your machine.
- **Any provider you want.** Works with OpenAI-compatible endpoints:
  Kimi/Moonshot, Claude (via router), Gemini, TokenRouter's free tier,
  or plain local Ollama.
- **VRAM-aware tooling.** Companion panel with a live VRAM guard,
  eco/boost model switching, and a panic button - built for machines
  where the GPU is shared with heavy apps.
- **Cursor-style workflow, free.** Inline autocomplete (FIM), chat,
  multi-file agent edits via Goose, checkpoints and restore.

## Getting a free local setup

`docs/local-ai-setup.md` walks through Ollama + `qwen2.5-coder` (chat, agent,
tab completion) inside Kursor, and the same models in Cline / Roo Code /
Continue if you also use stock VS Code. On Windows the whole thing is one
command:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/setup-local-ai.ps1
```

## Status

Unsigned preview builds. Windows SmartScreen will warn until our free
SignPath OSS certificate is approved. Build from source with
`npm run gulp vscode-win32-x64` (see build docs).

## License

Apache-2.0 - see `LICENSE.txt`, inherited from Void.

Kursor is based on Void (Apache-2.0) and VS Code (MIT, see
`LICENSE-VS-Code.txt`). Copyright, license and third-party notices from both
are retained in the tree, including `ThirdPartyNotices.txt`.
