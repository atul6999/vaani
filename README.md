# Vaani

Mac-first desktop proof of concept for direct voice dictation into any focused text field.

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the app:

   ```bash
   npm run dev
   ```

3. Open the Electron settings window and save your OpenAI API key in Settings.

The app does not read OpenAI secrets from `.env` or the renderer bundle. The key is stored in the
Electron user data folder, using Electron `safeStorage` when macOS makes encryption available.

## Product Screens

- Home shows overall readiness for OpenAI, microphone, and Accessibility.
- Settings lets you save or clear the OpenAI key, change model settings, request macOS permissions,
  list `/v1/models`, and choose a likely transcription model.
- Tests runs diagnostic checks and displays success or failed results with hints.
- History lists saved local transcriptions by timestamp, model, language, and text.

## macOS Permissions

The app needs:

- Microphone access for recording.
- Accessibility access for direct paste into other apps.

The settings window shows both statuses. In development, macOS may list the app as `Electron`, not
`Vaani`. If it does not appear automatically, use the `+` button in System Settings → Privacy
& Security → Accessibility and add:

```text
node_modules/electron/dist/Electron.app
```

Then enable it and restart the app if the shortcut hook does not pick up release events immediately.

## Usage

- Hold `Option + Space` to record, then release to transcribe and paste.
- Tap `Option + Space` to start longer dictation.
- Tap `Option + Space` again to stop, transcribe, and paste.
- Press `Esc` while recording to cancel without pasting.

The transcript is pasted through a temporary clipboard write and the previous clipboard text is restored after paste.

## Browser Preview

`http://localhost:5173/` is only a renderer preview when opened in a normal browser. The working
desktop controls need Electron's preload bridge, so use the separate `Vaani` macOS window
launched by `npm run dev` for microphone permission, Accessibility permission, global shortcuts,
direct paste, tests, settings, models, and history.

Logs are written to `logs/voice-poc.log`. The log keeps metadata such as audio byte counts, model
names, and HTTP status codes, while redacting API keys and dictated transcript text.

Transcript history is stored locally in the Electron user data folder as `transcripts.json`.

## Local Models

The Models page can download configured local voice model artifacts into the Electron user data
folder. Current downloadable voice entries focus on the experimental Parakeet archives. Downloads
are stored outside the app bundle, tracked in `model-state.json`, and can be removed from the
Models page.

Downloading a model prepares the artifact for the local runtime. Parakeet uses `sherpa-onnx-node`
in dev mode.

## macOS DMG

Build an unsigned local DMG:

```bash
npm run dist:mac
```

Build an unpacked `.app` folder for faster local checks:

```bash
npm run pack:mac
```

Unsigned builds are for local testing. Public distribution still needs an Apple Developer signing
identity and notarization credentials.

The app icon is generated before mac builds:

```bash
npm run icon:mac
```

Signed release scaffolding is in place:

```bash
NOTARIZE=true npm run dist:mac:signed
```

That command requires an Apple Developer ID certificate in Keychain and one notarization credential
strategy: `APPLE_KEYCHAIN_PROFILE`, App Store Connect API key variables, or Apple ID
app-specific password variables. Local model weights and unverified runtime binaries are excluded
from the DMG; see `docs/packaging/local-runtime-bundling.md`.

## Verification

```bash
npm test
npm run typecheck
npm run build
```

With an OpenAI key saved in Settings, manually verify direct paste in Notes, Chrome, Gmail, Cursor
or VS Code, and a chat input.
