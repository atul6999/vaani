# Domain Module Depth And Deletion Spec

## Context

The app already has many focused shared modules: navigation, home dashboard, onboarding,
diagnostic presentation, logging, model catalog, transcript history, vocabulary, WAV encoding,
silence auto-stop, shortcut parsing, local model presentation, and mode runtime selection. That is
good. The next improvement is not "extract more files"; it is making sure each module has depth.

Some modules are already deep: `src/shared/wav.ts` hides WAV binary layout behind
`encodeMonoPcm16Wav`, and `src/main/local-model-store.ts` hides path safety, state persistence,
progress, checksum verification, and deletion behind a small interface. Other areas are at risk of
becoming shallow because they mirror UI fields or duplicate catalog/runtime/config decisions.

## Evidence

- `src/shared/wav.ts` is a deep module: one function hides byte-level WAV implementation details
  and has a focused test in `tests/wav.test.ts`.
- `src/shared/dictationRunGuard.ts` is a useful small module, but the overlay still owns the
  browser resource lifecycle and most run orchestration in `src/renderer/App.tsx:306-458`.
- `src/main/transcription-engine.ts` dispatches engines, but `src/main/index.ts:787-864` still owns
  the higher-level dictation session use case.
- `src/shared/modelCatalog.ts` centralizes model data, but renderer model selection and main
  runtime setup still contain separate decisions about model ids, pricing, artifacts, and runtime.
- `src/shared/ipc.ts:43-77` is a single broad interface. It is convenient, but not deep: callers
  still need to know many separate methods and ordering rules.

## Goals

- Apply the deletion test before every extraction.
- Prefer deeper modules that hide real behavior behind small interfaces.
- Delete pass-through helpers and avoid single-use abstractions.
- Keep tests aligned with module interfaces.
- Make local/cloud transcription concepts easier for future agents to navigate.

## Non-Goals

- No broad rename of domain terms.
- No move to classes for SOLID theater.
- No generic repository/service/controller layering.
- No new package dependencies.

## Deepening Candidates

### 1. Dictation Session As Product Module

Today, dictation behavior is spread across renderer recording, main transcription, vocabulary,
paste, history, cost, and overlay status. Do not create one giant module for all of that. Instead,
make two deep modules:

- Renderer recording module: "capture audio for one dictation run."
- Main transcription session module: "turn one audio request into a processed transcript record."

The seam is valuable because tests can verify each half independently and the IPC interface stays
small: `transcribeAudio(request)`.

### 2. Model Catalog As Runtime Source Of Truth

Move runtime-specific derived facts closer to `src/shared/modelCatalog.ts` or a new
`src/shared/modelRuntimeCatalog.ts`:

- cloud transcription model id,
- runtime engine id,
- required local artifacts,
- pricing defaults,
- whether the model can be selected without a download.

This should replace scattered caller logic only if it reduces code. The target interface is not a
new class; it can be a small function:

```ts
export function runtimePlanForModel(modelId: string): ModelRuntimePlan
```

Deletion test:

- If deleting `runtimePlanForModel` would force renderer and main process to duplicate the same
  model/runtime decisions, keep it.
- If it just wraps `modelById()` without hiding rules, delete it.

### 3. Settings Store Facade

`src/main/settings-store.ts` is doing useful work, but it exposes many per-field getters/savers.
That broad surface leaks storage shape into the rest of main process code.

Add a narrow facade only around grouped reads:

```ts
export interface VoiceSettingsSnapshot {
  openAI: OpenAISettings
  preferences: DictationPreferences
  mode: DictationMode
  vocabulary: VocabularySettings
  onboarding: OnboardingState
}

export function getVoiceSettingsSnapshot(): VoiceSettingsSnapshot
```

Use this only where a caller already needs several settings together. Do not replace simple
single-setting calls if that makes call sites less clear.

### 4. IPC Interface Segmentation

Keep `VoicePocApi` for `window.voicePoc`, but create smaller TypeScript aliases for renderer
modules:

```ts
type SettingsApi = Pick<VoicePocApi, 'getSetupStatus' | 'getOpenAISettings' | 'saveOpenAISettings'>
type HistoryApi = Pick<VoicePocApi, 'listTranscriptHistory' | 'deleteTranscriptHistory'>
type OverlayApi = Pick<VoicePocApi, 'onDictationStart' | 'onDictationStop' | 'transcribeAudio'>
```

This is the Interface Segregation Principle without changing runtime behavior. Page modules should
depend only on the methods they use.

### 5. Delete Or Inline Shallow Helpers During Extraction

When splitting modules, remove helpers that fail the deletion test. Candidate examples to check:

- one-line wrappers around formatting that are used once,
- page label functions that duplicate `APP_NAV_ITEMS`,
- icon-name indirection if it only hides static JSX and makes call sites harder to read.

Do not delete unrelated existing code. Only delete helpers proven unnecessary during the extraction
PR.

## Implementation Order

1. During renderer extraction, introduce `Pick<VoicePocApi, ...>` aliases per page or hook.
   - Verify: `npm run typecheck`.
2. Add `runtimePlanForModel()` only if model/runtime decisions remain duplicated after main-process
   extraction begins.
   - Verify: model catalog and mode runtime tests.
3. Add `getVoiceSettingsSnapshot()` only for call sites that need at least three settings groups.
   - Verify: settings-store tests.
4. Delete or inline shallow helpers discovered while moving renderer code.
   - Verify: no behavior change in tests.

## Design Rules

- SOLID means smaller dependency surfaces and better locality, not more classes.
- Use interfaces where something varies or where tests need a stable seam.
- Prefer explicit functions and typed data over inheritance.
- Do not add a seam for one adapter unless it removes meaningful caller knowledge.
- Every new module should have a reason stronger than "the file was long."

## Success Criteria

- Extracted modules hide behavior, not just filenames.
- Renderer page modules depend on small API slices.
- Model/runtime decisions have one source of truth where that reduces duplication.
- The total code size does not increase materially after extraction.
- Relevant tests pass after each PR slice.
