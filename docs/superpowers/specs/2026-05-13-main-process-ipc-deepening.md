# Main Process And IPC Deepening Spec

## Context

`src/main/index.ts` is the second largest source module at 922 lines. It owns app startup, window
creation, tray setup, shortcut hooks, diagnostics, permissions, paste, model downloads, setup
status, transcription, history writing, vocabulary application, logging, and every IPC channel.

The module has useful extracted adapters already: OpenAI connection, transcription engines, local
runtime modules, model storage, transcript history, paste, settings, and recording state. The
friction is now the central registration module. It is shallow because the `registerIpc()`
interface exposes no meaningful module shape; all use cases live in one implementation block.

## Evidence

- `src/main/index.ts:477-890` registers all IPC handlers in one function.
- `src/main/index.ts:575-626` repeats the same request/log/try/catch pattern for OpenAI checks.
- `src/main/index.ts:650-683` handles model download/delete directly inside IPC registration.
- `src/main/index.ts:698-738` builds setup status inline from settings, OpenAI config, microphone
  status, and Accessibility status.
- `src/main/index.ts:787-864` handles the full transcription use case inline: runtime selection,
  engine adapter construction, vocabulary application, cost estimation, history write, logging, and
  return shaping.
- `src/shared/ipc.ts:43-77` defines a broad `VoicePocApi` interface, while
  `src/main/preload.ts:4-49` manually mirrors every channel.

## Goals

- Move use cases behind deeper main-process modules with small interfaces.
- Keep IPC channel names stable for backward compatibility.
- Keep Electron-specific objects at the main-process seam, not inside shared logic.
- Make individual use cases testable without starting Electron.
- Reduce repeated logging/error wrapper code.

## Non-Goals

- No change to preload bridge behavior.
- No move to a new IPC framework.
- No runtime behavior changes for shortcut, paste, transcription, or local downloads.
- No generic dependency-injection container.

## Proposed Modules

### 1. IPC Handler Registry

Create `src/main/ipc.ts`.

Interface:

```ts
interface MainIpcDeps {
  appPaths: MainAppPaths
  windows: WindowController
  shortcuts: ShortcutController
  permissions: PermissionAdapter
}

export function registerVoiceIpc(deps: MainIpcDeps): void
```

Implementation should only map stable channel names to use-case modules. It should not contain the
body of every use case.

Depth and locality:

- The IPC seam remains stable.
- Use-case behavior moves behind smaller interfaces, so tests can target use cases directly.

### 2. Setup Status Module

Create `src/main/setup-status.ts`.

Interface:

```ts
interface SetupStatusDeps {
  getOpenAISettings(): OpenAISettings
  loadOpenAIConfig(): OpenAIVoiceConfig
  microphoneStatus(): string
  accessibilityTrusted(): boolean
}

export function getSetupStatus(deps: SetupStatusDeps): SetupStatus
```

This concentrates the rules currently inside `voice:get-setup-status`. The module earns its keep
because Home, Settings, onboarding, and diagnostics all rely on the same readiness facts.

### 3. Transcription Session Module

Create `src/main/transcription-session.ts`.

Interface:

```ts
interface TranscriptionSessionDeps {
  userDataPath: string
  resourcesPath: string
  env: NodeJS.ProcessEnv
  getOpenAISettings(): OpenAISettings
  loadOpenAIConfig(): OpenAIVoiceConfig
  getDictationMode(): DictationMode
  getVocabularySettings(): VocabularySettings
  appendHistory(record: TranscriptHistoryInput): TranscriptHistoryRecord
  transcribeWithEngine(options: TranscribeWithEngineOptions): Promise<AudioTranscriptionResult>
}

export function transcribeCurrentDictation(
  request: AudioTranscriptionRequest,
  deps: TranscriptionSessionDeps
): Promise<AudioTranscriptionResult>
```

Implementation hides:

- runtime selection,
- local runtime path resolution,
- vocabulary application,
- history model/language selection,
- cost estimation,
- history persistence,
- transcription result logging payload shape.

This is the most valuable deepening candidate because it moves a full product use case behind one
interface. The caller should only know "transcribe this dictation request".

### 4. Model Download Module

Create `src/main/model-download-usecase.ts`.

Interface:

```ts
interface ModelDownloadDeps {
  userDataPath: string
  modelById(id: string): ModelCatalogEntry | undefined
  downloadArtifacts(input: DownloadLocalModelOptions): Promise<LocalModelState>
  removeModel(userDataPath: string, modelId: string): LocalModelState
}
```

This avoids keeping catalog lookup, progress logging, and error shaping inside IPC registration.

### 5. IPC Channel Map

Create a typed channel map in `src/shared/ipcChannels.ts`:

```ts
export const IPC_CHANNELS = {
  getSetupStatus: 'voice:get-setup-status',
  saveOpenAISettings: 'voice:save-openai-settings'
} as const
```

Then use it from both `src/main/ipc.ts` and `src/main/preload.ts`. This reduces string duplication
without adding a framework.

## Implementation Order

1. Add `IPC_CHANNELS` and update preload plus current `index.ts` handlers.
   - Verify: `npm test`, `npm run typecheck`.
2. Extract `setup-status.ts`.
   - Verify: add unit tests for configured and unconfigured OpenAI status plus macOS permission
     inputs.
3. Extract model download/delete use cases.
   - Verify: keep existing `local-model-download` and `local-model-store` tests passing; add one
     unknown-model test for the use case.
4. Extract `transcription-session.ts`.
   - Verify: add tests for cloud, local Whisper, vocabulary application, cost/history write, and
     adapter errors.
5. Move `registerIpc()` to `src/main/ipc.ts`.
   - Verify: `npm test`, `npm run typecheck`, `npm run build`.

## Design Rules

- One adapter is not enough reason for a new seam. Add seams only where they improve testability or
  concentrate real use-case knowledge.
- Keep Electron imports in main-process modules only.
- Prefer explicit dependency objects over globals for extracted use cases.
- Do not hide every function behind classes. Functions with typed dependency objects are enough.
- Preserve current log event names unless a behavior change explicitly requires new events.

## Success Criteria

- `src/main/index.ts` becomes app bootstrap plus windows/tray/shortcut startup.
- IPC registration reads as channel mapping, not business logic.
- The transcription session can be tested without Electron.
- Preload and main handlers share channel names from one source.
- Existing checks pass: `npm test`, `npm run typecheck`, `npm run build`.
