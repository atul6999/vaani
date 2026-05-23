# Vaani

**Speak once. Paste anywhere.**

Vaani is a Mac-first voice dictation app built for people who write across many tools all day:
chat, email, docs, tickets, code editors, prompts, and CRM fields. Press one shortcut, speak
naturally, and Vaani places clean text directly into the field you were already using.

It is not another transcript box to copy from. Vaani is designed to feel like a faster input layer
for your Mac.

## Why Vaani Exists

Modern work has become text-heavy. The bottleneck is often not thinking, it is getting enough
context out of your head and into the right tool.

Vaani helps you move from thought to text without breaking flow:

- Dictate a detailed AI prompt without typing it line by line.
- Reply to Slack, email, or a support thread from the field already in focus.
- Capture meeting follow-ups, bug notes, PR feedback, and product ideas while they are fresh.
- Write longer, clearer context for agents and collaborators with less keyboard friction.

## The Core Experience

1. Focus any text field on your Mac.
2. Hold `Option + Space`, speak, then release.
3. Vaani transcribes the audio and pastes the result back into that same field.

For longer notes, tap `Option + Space` to start dictation and tap it again to stop. Press `Esc`
while recording to cancel without pasting.

Behind the scenes, Vaani uses a temporary clipboard write, pastes the transcript, and restores your
previous clipboard text after the paste.

## What Makes It Different

**Direct paste, not copy-paste cleanup**

Vaani is built around the active text field. The happy path is record, transcribe, paste, continue.

**Mac-first by design**

The app uses macOS microphone and Accessibility permissions, global shortcuts, a focused desktop
window, and packaging for a native DMG workflow.

**Private by default for credentials**

Your OpenAI key is saved locally in the Electron user data folder. Vaani uses Electron
`safeStorage` when macOS makes encryption available. API keys are not read from `.env`, not bundled
into the renderer, and not written to logs.

**Useful history without cloud lock-in**

Transcript history is stored locally as `transcripts.json`, with timestamps, model details,
language, and text so you can reuse or inspect past dictations.

**Cloud today, local-ready architecture**

OpenAI transcription is the primary working path today. The app also includes a model library,
download state, and experimental local runtime work for future offline voice models.

**Built for confidence**

The app surfaces readiness for OpenAI, microphone access, Accessibility access, models, logs, and
diagnostics so setup problems are visible instead of mysterious.

## Product Surfaces

- **Home** shows readiness, setup progress, usage stats, and quick actions.
- **Settings** handles API key storage, permissions, transcription settings, silence behavior,
  overlay behavior, and shortcut preferences.
- **Models** lists cloud and local voice model options, including experimental local downloads.
- **History** keeps past dictations local and searchable.
- **Health** runs diagnostic checks for setup, transcription, permissions, and paste behavior.
- **Overlay** gives lightweight recording feedback without turning dictation into a separate
  writing app.

## Current Status

Vaani is a working macOS product prototype.

Working today:

- Global `Option + Space` dictation flow.
- Direct paste into the focused app.
- OpenAI cloud transcription.
- Local API key storage.
- Local transcript history.
- Settings, models, health, and history screens.
- Unsigned macOS DMG packaging.

Still in progress:

- Signed and notarized public macOS distribution.
- Production-ready local/offline model runtime.
- Broader release hardening across clean Mac installs.

## Download

The latest uploaded DMG is available from the GitHub release:

[Download Vaani 0.1.3 for macOS arm64](https://github.com/atul6999/vaani/releases/tag/v0.1.3)

This build is currently unsigned. macOS Gatekeeper may warn when opening it outside the development
machine.

## Getting Started

1. Install the DMG or run the app from source.
2. Open Vaani and grant microphone access.
3. Grant Accessibility access so Vaani can paste into the focused app.
4. Save your OpenAI API key in Settings.
5. Focus any text field and press `Option + Space`.

In development, macOS may list the app as `Electron`, not `Vaani`. If it does not appear
automatically, use the `+` button in System Settings -> Privacy & Security -> Accessibility and add:

```text
node_modules/electron/dist/Electron.app
```

Then enable it and restart the app if the shortcut hook does not pick up release events
immediately.

## Privacy And Local Data

- OpenAI API keys are stored locally in the Electron user data folder.
- Logs redact API keys and dictated transcript text.
- Logs may include metadata such as audio byte counts, model names, and HTTP status codes.
- Transcript history is stored locally in the Electron user data folder as `transcripts.json`.
- Local model downloads are stored outside the app bundle and tracked in `model-state.json`.

## Developer Notes

Install dependencies:

```bash
npm install
```

Start the Electron app:

```bash
npm run dev
```

`http://localhost:5173/` is only a renderer preview in a normal browser. The working desktop
controls need Electron's preload bridge, so use the Vaani macOS window launched by `npm run dev`
for microphone permission, Accessibility permission, global shortcuts, direct paste, settings,
models, diagnostics, and history.

Build an unsigned local DMG:

```bash
npm run dist:mac
```

Build an unpacked `.app` folder for faster local checks:

```bash
npm run pack:mac
```

Regenerate the app icon:

```bash
npm run icon:mac
```

Signed release scaffolding is in place:

```bash
NOTARIZE=true npm run dist:mac:signed
```

That command requires an Apple Developer ID certificate in Keychain and one notarization credential
strategy: `APPLE_KEYCHAIN_PROFILE`, App Store Connect API key variables, or Apple ID app-specific
password variables. Local model weights and unverified runtime binaries are excluded from the DMG;
see `docs/packaging/local-runtime-bundling.md`.

## Verification

```bash
npm test
npm run typecheck
npm run build
```

With an OpenAI key saved in Settings, manually verify direct paste in Notes, Chrome, Gmail, Cursor
or VS Code, and a chat input.
