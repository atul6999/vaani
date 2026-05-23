export const IPC_CHANNELS = {
  log: 'voice:log',
  getOpenAISettings: 'voice:get-openai-settings',
  saveOpenAISettings: 'voice:save-openai-settings',
  getDictationPreferences: 'voice:get-dictation-preferences',
  saveDictationPreferences: 'voice:save-dictation-preferences',
  getDictationModes: 'voice:get-dictation-modes',
  saveDefaultDictationMode: 'voice:save-default-dictation-mode',
  getOnboardingState: 'voice:get-onboarding-state',
  saveOnboardingState: 'voice:save-onboarding-state',
  getVocabularySettings: 'voice:get-vocabulary-settings',
  saveVocabularySettings: 'voice:save-vocabulary-settings',
  testOpenAIConnection: 'voice:test-openai-connection',
  listOpenAIModels: 'voice:list-openai-models',
  runDiagnosticTests: 'voice:run-diagnostic-tests',
  readAppLogs: 'voice:read-app-logs',
  listLocalModelStates: 'voice:list-local-model-states',
  downloadLocalModel: 'voice:download-local-model',
  deleteLocalModel: 'voice:delete-local-model',
  listTranscriptHistory: 'voice:list-transcript-history',
  deleteTranscriptHistory: 'voice:delete-transcript-history',
  transcribeAudio: 'voice:transcribe-audio',
  autoStopDictation: 'voice:auto-stop-dictation',
  requestMicrophonePermission: 'voice:request-microphone-permission',
  openAccessibilitySettings: 'voice:open-accessibility-settings',
  getLaunchAtLogin: 'voice:get-launch-at-login',
  setLaunchAtLogin: 'voice:set-launch-at-login',
  setShortcutCaptureActive: 'voice:set-shortcut-capture-active',
  pasteTranscript: 'voice:paste-transcript',
  getSetupStatus: 'voice:get-setup-status',
  hideOverlay: 'voice:hide-overlay'
} as const

export const DICTATION_EVENTS = {
  start: 'dictation:start',
  stop: 'dictation:stop',
  cancel: 'dictation:cancel'
} as const
