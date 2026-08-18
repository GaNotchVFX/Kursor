# Local model setup for this repo

This repo is meant to be worked on with 100% local models. Configure the extension as:

- API Provider: **Ollama**
- Base URL: `http://localhost:11434`
- Model: `qwen2.5-coder:32b` (or `qwen2.5-coder:14b` on less VRAM)

Pull them with `ollama pull qwen2.5-coder:32b` and `ollama pull qwen2.5-coder:14b`, or run
`scripts/setup-local-ai.ps1`. Full guide: `docs/local-ai-setup.md`.

## Working agreements

- Kursor is a VS Code fork: Kursor-specific code lives in `src/vs/workbench/contrib/void/`.
- Build/typecheck with `npm run compile`; lint with `npm run eslint`.
- Run node unit tests with `node test/unit/node/index.js --runGlob "**/void/test/**/*.test.js"`.
- Keep edits scoped; don't reformat untouched files.
