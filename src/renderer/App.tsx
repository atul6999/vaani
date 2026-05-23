import { type CSSProperties } from 'react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createLevelBars } from '../shared/audioLevel'
import {
  APP_NAV_ITEMS,
  appPageLabel,
  defaultAppPage,
  type AppPage
} from '../shared/appNavigation'
import { APP_INITIAL, APP_NAME } from '../shared/brand'
import {
  createOnboardingFlow,
  type OnboardingStepId
} from '../shared/onboarding'
import { overlayPresentation } from '../shared/overlayPresentation'
import type { SetupStatus, VoicePocApi } from '../shared/ipc'
import { navGlyph, pageSubtitle, pageTitle } from './navigationPresentation'
import { useOverlayDictation } from './overlay/useOverlayDictation'
import { HealthPage } from './pages/HealthPage'
import { HistoryPage } from './pages/HistoryPage'
import { HomePage } from './pages/HomePage'
import { ModesPage } from './pages/ModesPage'
import { ModelsPage } from './pages/ModelsPage'
import { SettingsPage } from './pages/SettingsPage'
import { VocabularyPage } from './pages/VocabularyPage'
import { useSettingsData } from './settings/useSettingsData'

function useCurrentView(): 'settings' | 'overlay' {
  const view = new URLSearchParams(window.location.search).get('view')
  return view === 'overlay' ? 'overlay' : 'settings'
}

interface AppProps {
  api: VoicePocApi
}

type OnboardingActionsApi = Pick<
  VoicePocApi,
  'openAccessibilitySettings' | 'requestMicrophonePermission'
>

function OverlayApp({ api }: AppProps) {
  const { audioLevel, isAudioDetected, message, overlayStylePreference, status } =
    useOverlayDictation(api)
  const bars = createLevelBars(status === 'listening' ? audioLevel : 0)
  const overlayStyle = { '--audio-level': audioLevel } as CSSProperties
  const presentation = overlayPresentation(status, { isAudioDetected, appName: APP_NAME })

  return (
    <main
      className={`overlay overlay-${status} ${
        isAudioDetected ? 'overlay-audio-active' : 'overlay-audio-quiet'
      } overlay-style-${overlayStylePreference} overlay-tone-${presentation.tone}`}
      style={overlayStyle}
    >
      <div className="mic-visual" aria-hidden="true">
        <div className="mic-orb">
          <span className="mic-icon" />
        </div>
        <div className="level-bars">
          {bars.map((bar, index) => (
            <span key={`level-bar-${index}`} style={{ transform: `scaleY(${bar})` }} />
          ))}
        </div>
      </div>
      <div>
        <p className="overlay-title">{status === 'error' ? message : presentation.title}</p>
        <p className="overlay-subtitle">{presentation.subtitle}</p>
      </div>
    </main>
  )
}

function statusLabel(status: SetupStatus | null): string {
  if (!status) return 'Checking setup'
  if (!status.openAISettings.apiKeyConfigured) return 'Connect voice'
  if (status.microphoneStatus !== 'granted') return 'Needs microphone'
  if (!status.accessibilityTrusted) return 'Needs paste access'
  return 'Ready to dictate'
}

function statusIsReady(status: SetupStatus | null): boolean {
  return statusLabel(status) === 'Ready to dictate'
}

function OnboardingActions({
  activeStepId,
  api,
  onComplete,
  onDismiss,
  onOpenModels,
  onOpenSettings,
  onRefresh
}: {
  activeStepId: OnboardingStepId
  api: OnboardingActionsApi
  onComplete: () => Promise<void>
  onDismiss: () => Promise<void>
  onOpenModels: () => void
  onOpenSettings: () => void
  onRefresh: () => Promise<void>
}) {
  const skipButton = (
    <button type="button" className="ghost-button" onClick={() => void onDismiss()}>
      Skip setup guide
    </button>
  )

  if (activeStepId === 'permissions') {
    return (
      <div className="onboarding-actions">
        <button
          type="button"
          onClick={async () => {
            await api.requestMicrophonePermission()
            await onRefresh()
          }}
        >
          Enable microphone
        </button>
        <button
          type="button"
          onClick={async () => {
            await api.openAccessibilitySettings()
            await onRefresh()
          }}
        >
          Allow paste access
        </button>
        {skipButton}
      </div>
    )
  }

  if (activeStepId === 'openai') {
    return (
      <div className="onboarding-actions">
        <button type="button" onClick={onOpenSettings}>
          Open Settings
        </button>
        {skipButton}
      </div>
    )
  }

  if (activeStepId === 'model') {
    return (
      <div className="onboarding-actions">
        <button type="button" onClick={onOpenModels}>
          Open Models
        </button>
        {skipButton}
      </div>
    )
  }

  return (
    <div className="onboarding-actions">
      <button type="button" onClick={() => void onRefresh()}>
        Check again
      </button>
      <button type="button" className="primary-button" onClick={() => void onComplete()}>
        Finish setup
      </button>
      {skipButton}
    </div>
  )
}

function SettingsApp({ api }: AppProps) {
  const [page, setPage] = useState<AppPage>(defaultAppPage())
  const {
    apiKey,
    appLogs,
    applyPricingDefaults,
    baseUrl,
    catalogModels,
    chooseTranscriptionModel,
    clearKey,
    copyHistoryText,
    defaultMode,
    deleteHistoryRecords,
    deleteLocalModel,
    diagnostics,
    downloadLocalModel,
    finishOnboarding,
    highlightedSnippetId,
    history,
    historyQuery,
    language,
    launchAtLogin,
    loadHistory,
    loadLocalModelStates,
    loadLogs,
    loadModels,
    loading,
    loadingHistory,
    loadingLocalModels,
    loadingLogs,
    loadingModels,
    localModelStates,
    models,
    onboardingState,
    overlayStylePreference,
    refresh,
    runTests,
    runningDiagnostics,
    saveDefaultMode,
    saveHistoryAsSnippet,
    savePreferences,
    saveSettings,
    saveVocabulary,
    saving,
    selectedCatalogModel,
    selectedHistoryId,
    setApiKey,
    setBaseUrl,
    setDefaultMode,
    setHistoryQuery,
    setLanguage,
    setOverlayStylePreference,
    setSelectedCatalogModelId,
    setSelectedHistoryId,
    setShortcutMode,
    setSilenceAutoStopSeconds,
    setTranscriptionCostPerMinute,
    setTranscriptionInputCostPerMillionTokens,
    setTranscriptionOutputCostPerMillionTokens,
    setVocabulary,
    setVocabularyNotice,
    settings,
    shortcutMode,
    silenceAutoStopSeconds,
    status,
    toggleLaunchAtLogin,
    transcriptionCostPerMinute,
    transcriptionInputCostPerMillionTokens,
    transcriptionModel,
    transcriptionModelOptions,
    transcriptionOutputCostPerMillionTokens,
    useCatalogModel,
    vocabulary,
    vocabularyNotice
  } = useSettingsData(api, page)
  const setShortcutCaptureActive = useCallback(
    (active: boolean): void => {
      void api.setShortcutCaptureActive(active)
    },
    [api]
  )
  const didAutoCompleteOnboarding = useRef(false)
  const [hiddenOnboardingStepId, setHiddenOnboardingStepId] =
    useState<OnboardingStepId | null>(null)

  const onboardingFlow = useMemo(
    () => createOnboardingFlow({ status, history, state: onboardingState }),
    [status, history, onboardingState]
  )
  const onboardingCompletedStepCount = onboardingFlow.steps.filter((step) => step.complete).length
  const onboardingProgressPercent = onboardingFlow.steps.length
    ? (onboardingCompletedStepCount / onboardingFlow.steps.length) * 100
    : 0
  const shouldShowOnboarding =
    onboardingFlow.shouldShow &&
    onboardingFlow.activeStep &&
    hiddenOnboardingStepId !== onboardingFlow.activeStep.id

  useEffect(() => {
    const activeStepId = onboardingFlow.activeStep?.id
    if (hiddenOnboardingStepId && hiddenOnboardingStepId !== activeStepId) {
      setHiddenOnboardingStepId(null)
    }
  }, [hiddenOnboardingStepId, onboardingFlow.activeStep?.id])

  useEffect(() => {
    if (
      didAutoCompleteOnboarding.current ||
      onboardingState.completed ||
      onboardingState.dismissed ||
      !onboardingFlow.steps.length ||
      !onboardingFlow.steps.every((step) => step.complete)
    ) {
      return
    }

    didAutoCompleteOnboarding.current = true
    void finishOnboarding()
  }, [onboardingState.completed, onboardingState.dismissed, onboardingFlow.steps])

  return (
    <main className="settings-shell">
      <aside className="app-sidebar">
        <div className="brand-lockup">
          <span className="brand-mark" aria-hidden="true">
            {APP_INITIAL}
          </span>
          <div>
            <h1>{APP_NAME}</h1>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="App pages">
          {APP_NAV_ITEMS.map((item) => (
            <button
              className={page === item.id ? 'sidebar-link active' : 'sidebar-link'}
              key={item.id}
              type="button"
              title={item.description}
              onClick={() => setPage(item.id)}
            >
              <span className="nav-glyph" aria-hidden="true">
                {navGlyph(item.id)}
              </span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-status">
          <span className={statusIsReady(status) ? 'status-dot ready' : 'status-dot'} />
          <div>
            <strong>{statusLabel(status)}</strong>
            <span>{defaultMode.shortcut} to dictate</span>
          </div>
        </div>
      </aside>

      <section className="app-content">
        <header className="app-topbar">
          <div>
            <p className="eyebrow">{appPageLabel(page)}</p>
            <h1>{pageTitle(page)}</h1>
            <p>{pageSubtitle(page)}</p>
          </div>
        </header>

        {shouldShowOnboarding && onboardingFlow.activeStep ? (
          <div className="onboarding-backdrop" role="presentation">
            <section className="onboarding-card onboarding-modal" aria-label="First-run onboarding">
              <div className="onboarding-progress" aria-hidden="true">
                <span style={{ width: `${onboardingProgressPercent}%` }} />
              </div>
              <div>
                <p className="eyebrow">First-Run Setup</p>
                <h2>{onboardingFlow.activeStep.title}</h2>
                <p>{onboardingFlow.activeStep.detail}</p>
              </div>
              <ol className="onboarding-steps">
                {onboardingFlow.steps.map((step) => (
                  <li className={step.complete ? 'complete' : ''} key={step.id}>
                    <span>{step.complete ? 'Done' : 'Next'}</span>
                    {step.title}
                  </li>
                ))}
              </ol>
              {onboardingFlow.activeStep.id === 'shortcut' ? (
                <label className="onboarding-test-field">
                  <span>Try dictation here</span>
                  <textarea
                    placeholder={`Press ${defaultMode.shortcut}, speak once, and confirm text appears here.`}
                  />
                </label>
              ) : null}
              <OnboardingActions
                activeStepId={onboardingFlow.activeStep.id}
                api={api}
                onComplete={() => finishOnboarding(false)}
                onDismiss={() => finishOnboarding(true)}
                onOpenSettings={() => {
                  setPage('settings')
                  setHiddenOnboardingStepId(onboardingFlow.activeStep?.id ?? null)
                }}
                onOpenModels={() => {
                  setPage('models')
                  setHiddenOnboardingStepId(onboardingFlow.activeStep?.id ?? null)
                }}
                onRefresh={refresh}
              />
            </section>
          </div>
        ) : null}

        {page === 'home' ? (
          <HomePage
            history={history}
            shortcut={defaultMode.shortcut}
            status={status}
            statusLabel={statusLabel(status)}
            onOpenSettings={() => setPage('settings')}
            onOpenTests={() => setPage('tests')}
          />
        ) : null}

        {page === 'modes' ? (
          <ModesPage
            mode={defaultMode}
            models={catalogModels}
            onChange={setDefaultMode}
            onSave={(nextMode) => void saveDefaultMode(nextMode)}
            onShortcutCaptureChange={setShortcutCaptureActive}
            saving={saving}
          />
        ) : null}

        {page === 'vocabulary' ? (
          <VocabularyPage
            vocabulary={vocabulary}
            notice={vocabularyNotice}
            highlightedSnippetId={highlightedSnippetId}
            onChange={setVocabulary}
            onDismissNotice={() => setVocabularyNotice(null)}
            onSave={() => void saveVocabulary()}
            saving={saving}
          />
        ) : null}

        {page === 'models' ? (
          <ModelsPage
            models={catalogModels}
            localModelStates={localModelStates}
            selectedModel={selectedCatalogModel}
            onSelectModel={setSelectedCatalogModelId}
            onUseModel={(model) => void useCatalogModel(model)}
            onDownloadModel={(model) => void downloadLocalModel(model)}
            onDeleteModel={(modelId) => void deleteLocalModel(modelId)}
            onRefreshLocalModels={() => void loadLocalModelStates()}
            loadingLocalModels={loadingLocalModels}
            saving={saving}
          />
        ) : null}

        {page === 'settings' ? (
          <SettingsPage
            apiKey={apiKey}
            baseUrl={baseUrl}
            defaultMode={defaultMode}
            language={language}
            launchAtLogin={launchAtLogin}
            loading={loading}
            loadingModels={loadingModels}
            models={models}
            overlayStylePreference={overlayStylePreference}
            saving={saving}
            settings={settings}
            shortcutMode={shortcutMode}
            silenceAutoStopSeconds={silenceAutoStopSeconds}
            status={status}
            transcriptionCostPerMinute={transcriptionCostPerMinute}
            transcriptionInputCostPerMillionTokens={transcriptionInputCostPerMillionTokens}
            transcriptionModel={transcriptionModel}
            transcriptionModelOptions={transcriptionModelOptions}
            transcriptionOutputCostPerMillionTokens={transcriptionOutputCostPerMillionTokens}
            onApiKeyChange={setApiKey}
            onBaseUrlChange={setBaseUrl}
            onClearKey={() => void clearKey()}
            onLanguageChange={setLanguage}
            onLoadModels={() => void loadModels()}
            onOpenAccessibilitySettings={async () => {
              await api.openAccessibilitySettings()
            }}
            onOverlayStyleChange={setOverlayStylePreference}
            onRefresh={refresh}
            onRequestMicrophonePermission={async () => {
              await api.requestMicrophonePermission()
            }}
            onSavePreferences={() => void savePreferences()}
            onSaveSettings={() => void saveSettings()}
            onShortcutModeChange={setShortcutMode}
            onSilenceAutoStopSecondsChange={setSilenceAutoStopSeconds}
            onToggleLaunchAtLogin={(enabled) => void toggleLaunchAtLogin(enabled)}
            onTranscriptionCostPerMinuteChange={setTranscriptionCostPerMinute}
            onTranscriptionInputCostPerMillionTokensChange={
              setTranscriptionInputCostPerMillionTokens
            }
            onTranscriptionModelChange={chooseTranscriptionModel}
            onTranscriptionOutputCostPerMillionTokensChange={
              setTranscriptionOutputCostPerMillionTokens
            }
            onUsePricingDefaults={() => applyPricingDefaults()}
          />
        ) : null}

        {page === 'tests' ? (
          <HealthPage
            diagnostics={diagnostics}
            appLogs={appLogs}
            loadingLogs={loadingLogs}
            runningDiagnostics={runningDiagnostics}
            onLoadLogs={() => void loadLogs()}
            onRunDiagnostics={() => void runTests()}
          />
        ) : null}

        {page === 'history' ? (
          <HistoryPage
            history={history}
            historyQuery={historyQuery}
            loadingHistory={loadingHistory}
            saving={saving}
            selectedHistoryId={selectedHistoryId}
            onCopyText={(text) => void copyHistoryText(text)}
            onDeleteRecords={(ids) => void deleteHistoryRecords(ids)}
            onLoadHistory={() => void loadHistory()}
            onQueryChange={setHistoryQuery}
            onSaveAsSnippet={(record) => {
              setPage('vocabulary')
              void saveHistoryAsSnippet(record)
            }}
            onSelectedHistoryIdChange={setSelectedHistoryId}
          />
        ) : null}
      </section>
    </main>
  )
}

function BrowserOnlyApp() {
  return (
    <main className="settings-shell">
      <section className="settings-hero">
        <div>
          <p className="eyebrow">{APP_NAME}</p>
          <h1>Use the desktop app to start dictation.</h1>
          <p className="hero-copy">
            Voice capture, paste access, and shortcuts work from the macOS app window, not this
            browser preview.
          </p>
        </div>
      </section>

      <section className="notes">
        <p>
          Look for {APP_NAME} in the separate desktop window or menu bar, then focus any text field
          and press <code>Option + Space</code>.
        </p>
      </section>
    </main>
  )
}

export function App() {
  const api = window.voicePoc
  if (!api) return <BrowserOnlyApp />

  return useCurrentView() === 'overlay' ? <OverlayApp api={api} /> : <SettingsApp api={api} />
}
