# Voice Dictation Implementation Roadmap

> Long-running implementation tracker. Each PR slice should be independently testable and should leave the app in a runnable state.

**Goal:** Grow the current Mac-first dictation PoC into a polished local/cloud transcription app with a model library, onboarding, modes, history, diagnostics, and macOS packaging.

**Architecture:** Build foundation first: navigation shell, brand, dashboard, and settings cleanup. Then add model catalog and runtime abstractions before introducing local downloads and local inference.

**Tech Stack:** Electron, React, TypeScript, Vite, Vitest, OpenAI transcription, future local runtimes via `whisper.cpp` and possibly `sherpa-onnx`.

---

## PR Order

1. **Brand + App Shell**
   - Rename PoC-facing copy.
   - Add persistent sidebar navigation.
   - Establish dark macOS visual system.
   - Keep existing pages reachable.

2. **Home Dashboard**
   - Replace settings-first home with readiness cards, quick actions, usage stats, and a getting-started checklist.

3. **First-Run Onboarding**
   - Add guided permissions, mic test, OpenAI setup, model choice, and shortcut test.

4. **Settings Cleanup**
   - Move API key, permissions, pricing, silence timeout, overlay behavior, and shortcuts into compact settings groups.

5. **Models Catalog Foundation**
   - Add typed manifest for cloud voice, local voice, experimental voice, and language models.

6. **Models Page UI**
   - Add searchable model library with list, filters, detail panel, badges, and status states.

7. **Cloud Model Selection**
   - Wire OpenAI transcription models from Models page into active config.
   - Remove confusing realtime model setting from primary settings.

8. **Transcription Engine Abstraction**
   - Split transcription into engines: `openai-cloud`, `local-whisper`, and future `local-parakeet`.

9. **Local Model Storage + Download Manager**
   - Add local model directory, persisted model state, download progress, delete, and checksum support.

10. **Local Whisper Runtime**
    - Add `whisper.cpp` runtime for one local model first, then expand to Fast/Nano/Standard/Pro.

11. **Parakeet Feasibility Spike**
    - Validate non-Argmax Parakeet route, likely `sherpa-onnx`.
    - Keep catalog status experimental until runtime is proven.

12. **Modes v1**
    - Add Default mode with preset, language, selected voice model, auto-paste, auto-capitalize, and shortcut fields.

13. **Mode-Aware Dictation**
    - Make dictation use the active mode settings instead of one global transcription config.

14. **Vocabulary + Snippets**
    - Add replacement rules and snippets applied after transcription before paste.

15. **History Upgrade**
    - Add search, detail drawer, copy, delete, bulk delete, token/cost/KB totals.

16. **Diagnostics + Logs UI**
    - Add readable diagnostic/log view for microphone, permissions, OpenAI, model downloads, local runtime, and paste.

17. **Recording Overlay Polish**
    - Add Classic, Mini, and Hidden overlay styles with clearer waveform and error states.

18. **Packaging + macOS Polish**
    - Add app icons, launch at login, menu bar behavior, bundled local runtimes, and release packaging.

## Working Rules

- Prefer tests before production behavior changes.
- Keep each PR slice small enough to verify with `npm test`, `npm run typecheck`, and `npm run build`.
- Check `logs/voice-poc.log` when changing recording, transcription, paste, download, or diagnostics behavior.
- Do not add Argmax SDK as a dependency; Parakeet should use an open/local route if it proves viable.
- Keep OpenAI API keys only in the existing local settings storage path.
