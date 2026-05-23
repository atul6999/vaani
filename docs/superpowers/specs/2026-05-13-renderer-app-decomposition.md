# Renderer App Decomposition Spec

## Context

`src/renderer/App.tsx` is the largest module in the app at 2,742 lines. It contains overlay
recording, mic metering, settings state, models, modes, vocabulary, history, onboarding, icons,
formatting helpers, and nearly all page rendering. The app is still testable because many pure
helpers already live in `src/shared`, but the renderer shell is now a shallow module: callers and
future maintainers must understand too much implementation detail to safely change one page.

This spec is intentionally about structure only. It should preserve user-visible behavior and avoid
visual redesign.

## Evidence

- `src/renderer/App.tsx:96` starts `OverlayApp`, which owns media stream setup, WAV chunking, mic
  metering, silence auto-stop, dictation event handling, and overlay presentation state.
- `src/renderer/App.tsx:1555` starts `SettingsApp`, which owns every page's fetch/save state plus
  page rendering.
- `src/renderer/App.tsx:1556-1609` declares a long cross-page state list, so unrelated page edits
  can easily disturb shared state.
- `src/renderer/App.tsx:1643-1892` mixes read/write commands for setup, models, diagnostics,
  history, local downloads, preferences, and launch-at-login in one module.
- `src/renderer/App.tsx:1916-1997` derives setup rows, mac access rows, diagnostics, filtered
  history, dashboard, onboarding, model catalog, and progress inside the shell.

## Goals

- Make each visible page a deeper module with a small interface.
- Move browser audio recording/mic metering behind a renderer-local module interface.
- Keep shared presentation helpers in `src/shared` when they are pure and testable.
- Reduce `App.tsx` to routing, top-level shell layout, and explicit orchestration.
- Improve locality: changing Models should not require understanding History, Vocabulary, or
  Overlay recording internals.

## Non-Goals

- No UI redesign.
- No change to IPC channel names.
- No change to transcription, paste, download, or storage behavior.
- No new state-management library.
- No speculative abstraction for pages that do not yet vary.

## Proposed Modules

### 1. Overlay Recording Module

Create `src/renderer/overlay/useOverlayDictation.ts` or a small non-hook module plus hook wrapper.

Interface:

```ts
interface OverlayDictationController {
  status: OverlayStatus
  message: string
  audioLevel: number
  isAudioDetected: boolean
  overlayStylePreference: DictationPreferences['overlayStyle']
}
```

Implementation hides:

- `MediaStream`, `AudioContext`, `AnalyserNode`, and `ScriptProcessorNode` lifetimes.
- Audio chunk accumulation and `encodeMonoPcm16Wav`.
- Silence auto-stop coordination.
- dictation start/stop/cancel subscriptions.

Depth and leverage:

- The interface gives `OverlayApp` everything needed to render without exposing browser audio
  details.
- Tests can exercise start/stop/cancel behavior by supplying a fake `VoicePocApi` and fake media
  adapters.

### 2. Settings Data Module

Create `src/renderer/settings/useSettingsData.ts`.

Interface:

```ts
interface SettingsData {
  loading: boolean
  status: SetupStatus | null
  settings: OpenAISettings | null
  mode: DictationMode
  vocabulary: VocabularySettings
  launchAtLogin: boolean
  actions: SettingsActions
}
```

Implementation hides:

- `refresh()`, `applySettings()`, `applyPreferences()`, and launch/login persistence.
- save state toggling for cloud settings, preferences, modes, vocabulary, onboarding.
- repeated `setStatus(await api.getSetupStatus())` calls.

This module should not know about JSX. It is a state and command adapter for the renderer shell.

### 3. Page Modules

Move existing page rendering into narrow modules:

- `src/renderer/pages/HomePage.tsx`
- `src/renderer/pages/ModesPage.tsx`
- `src/renderer/pages/ModelsPage.tsx`
- `src/renderer/pages/VocabularyPage.tsx`
- `src/renderer/pages/HistoryPage.tsx`
- `src/renderer/pages/SettingsPage.tsx`
- `src/renderer/pages/HealthPage.tsx`

Keep the current prop shape conservative. Do not invent a global page registry yet; one adapter per
page is enough.

### 4. Renderer Formatting Helpers

Move renderer-only helpers out of `App.tsx`:

- `formatUsd`, `formatKb`, `recordCostUsd`, `tokenSecondaryText` to
  `src/renderer/history/historyFormatting.ts`
- `pageTitle`, `pageSubtitle`, `navGlyph` to `src/renderer/navigationPresentation.ts`
- icon helpers to `src/renderer/ui/Icon.tsx`

The deletion test should guide each extraction. If deleting a helper would just move one line of
logic to one caller, leave it in place. Extract only helpers that concentrate repeated or page-local
knowledge.

## Implementation Order

1. Move pure renderer helpers first.
   - Verify: `npm test`, `npm run typecheck`.
2. Extract `ModelsPage`, `VocabularyPage`, and `ModesPage` without changing props.
   - Verify: existing page tests plus `npm run typecheck`.
3. Extract `HistoryPage`, `SettingsPage`, and `HealthPage`.
   - Verify: `npm test`, `npm run typecheck`.
4. Extract `useSettingsData`.
   - Verify: add tests around save/refresh behavior using a fake `VoicePocApi`.
5. Extract `useOverlayDictation`.
   - Verify: add focused tests for duplicate start/stop, empty audio, failed preflight, silence
     auto-stop, and cleanup.

## Design Rules

- Do not make a generic page framework.
- Keep page interfaces concrete and readable.
- Prefer props over context until prop passing becomes a real problem.
- Keep Electron IPC behind `VoicePocApi`; renderer modules should not import Electron.
- New tests should cross the same interface the app uses.

## Success Criteria

- `App.tsx` becomes a shell rather than a mixed implementation module.
- Each page module can be opened and understood without reading all other pages.
- Overlay recording resource cleanup has a focused test surface.
- Existing behavior passes `npm test`, `npm run typecheck`, and `npm run build`.
