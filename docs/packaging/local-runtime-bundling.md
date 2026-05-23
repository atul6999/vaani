# Local Runtime Bundling Policy

Vaani ships cloud transcription as the default release path. Local model weights and native
runtime binaries are intentionally excluded from the DMG until a runtime is selected, licensed,
benchmarked, and signed.

## Current Decision

- Do not bundle local model weights in the app DMG.
- Do not bundle unverified native runtimes in the app DMG.
- Keep local model downloads in the user data folder after install.
- Keep OpenAI cloud transcription as the signed-distribution default.

This avoids shipping a very large app, avoids signing unknown binaries, and keeps the first macOS
release focused on the already-tested cloud dictation path.

## When To Revisit

Revisit bundling when one runtime has:

- A clear license for commercial redistribution.
- A reproducible download or build process.
- A signed universal or arm64 macOS binary.
- Benchmarks for first-token latency, memory use, and transcription quality.
- A model-update policy that does not require rebuilding the app for every model change.

## Candidate Shape

The release-friendly shape is a post-install model manager:

1. The DMG ships the desktop shell and cloud transcription.
2. The Models page lists local models as downloadable options.
3. Downloads go to Electron's user data directory.
4. Checksums verify downloaded artifacts before activation.
5. Native runtime binaries are signed separately before being enabled.

## Implemented Download Layer

- Experimental Parakeet archives download from the `sherpa-onnx` model release page.
- Download progress is persisted in `model-state.json`.
- Partial files use a `.download` suffix and are removed on failure.
- SHA checksums are enforced where the upstream model manifest publishes them.

The download layer only fetches artifacts. It does not make local transcription active unless a
runtime adapter can execute those artifacts.
