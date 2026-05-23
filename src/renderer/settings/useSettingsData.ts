import { useEffect, useMemo, useRef, useState } from 'react'
import type { AppPage } from '../../shared/appNavigation'
import {
  DEFAULT_DICTATION_PREFERENCES,
  type DictationPreferences,
  type OpenAISettings
} from '../../shared/config'
import {
  DEFAULT_DICTATION_MODE,
  type DictationMode
} from '../../shared/dictationModes'
import { createSnippetFromHistoryRecord } from '../../shared/historyVocabularyBridge'
import type { SetupStatus, VoicePocApi } from '../../shared/ipc'
import type { LocalModelState } from '../../shared/localModels'
import {
  modelCatalog,
  transcriptionModelIdForCatalogModel,
  type ModelCatalogEntry
} from '../../shared/modelCatalog'
import {
  normalizeOnboardingState,
  ONBOARDING_FLOW_VERSION,
  type OnboardingState
} from '../../shared/onboarding'
import type {
  DiagnosticTestResult,
  OpenAIModelListResult
} from '../../shared/openai'
import type { TranscriptHistoryRecord } from '../../shared/transcriptHistory'
import { transcriptionPricingForModel } from '../../shared/transcriptionCost'
import type { VocabularySettings } from '../../shared/vocabulary'

type SettingsDataApi = Pick<
  VoicePocApi,
  | 'deleteLocalModel'
  | 'deleteTranscriptHistory'
  | 'downloadLocalModel'
  | 'getDictationModes'
  | 'getDictationPreferences'
  | 'getLaunchAtLogin'
  | 'getOnboardingState'
  | 'getOpenAISettings'
  | 'getSetupStatus'
  | 'getVocabularySettings'
  | 'listLocalModelStates'
  | 'listOpenAIModels'
  | 'listTranscriptHistory'
  | 'readAppLogs'
  | 'runDiagnosticTests'
  | 'saveDefaultDictationMode'
  | 'saveDictationPreferences'
  | 'saveOnboardingState'
  | 'saveOpenAISettings'
  | 'saveVocabularySettings'
  | 'setLaunchAtLogin'
>

function rateInputValue(value: number): string {
  return Number.isFinite(value) ? String(value) : ''
}

function parseRateInput(value: string): number | undefined {
  const trimmed = value.trim()
  if (!trimmed) return undefined
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined
}

export function useSettingsData(api: SettingsDataApi, page: AppPage) {
  const [status, setStatus] = useState<SetupStatus | null>(null)
  const [settings, setSettings] = useState<OpenAISettings | null>(null)
  const [defaultMode, setDefaultMode] = useState<DictationMode>(DEFAULT_DICTATION_MODE)
  const [onboardingState, setOnboardingState] = useState<OnboardingState>(
    normalizeOnboardingState({})
  )
  const [vocabulary, setVocabulary] = useState<VocabularySettings>({ rules: [], snippets: [] })
  const [vocabularyNotice, setVocabularyNotice] = useState<string | null>(null)
  const [highlightedSnippetId, setHighlightedSnippetId] = useState<string | null>(null)
  const [apiKey, setApiKey] = useState('')
  const [baseUrl, setBaseUrl] = useState('')
  const [transcriptionModel, setTranscriptionModel] = useState('')
  const [language, setLanguage] = useState('')
  const [
    transcriptionInputCostPerMillionTokens,
    setTranscriptionInputCostPerMillionTokens
  ] = useState('')
  const [
    transcriptionOutputCostPerMillionTokens,
    setTranscriptionOutputCostPerMillionTokens
  ] = useState('')
  const [transcriptionCostPerMinute, setTranscriptionCostPerMinute] = useState('')
  const [silenceAutoStopSeconds, setSilenceAutoStopSeconds] = useState(
    String(DEFAULT_DICTATION_PREFERENCES.silenceAutoStopMs / 1000)
  )
  const [shortcutMode, setShortcutMode] = useState(DEFAULT_DICTATION_PREFERENCES.shortcutMode)
  const [overlayStylePreference, setOverlayStylePreference] = useState(
    DEFAULT_DICTATION_PREFERENCES.overlayStyle
  )
  const [saving, setSaving] = useState(false)
  const [models, setModels] = useState<OpenAIModelListResult | null>(null)
  const [loadingModels, setLoadingModels] = useState(false)
  const [diagnostics, setDiagnostics] = useState<DiagnosticTestResult[]>([])
  const [runningDiagnostics, setRunningDiagnostics] = useState(false)
  const [appLogs, setAppLogs] = useState<string[]>([])
  const [loadingLogs, setLoadingLogs] = useState(false)
  const [history, setHistory] = useState<TranscriptHistoryRecord[]>([])
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [historyQuery, setHistoryQuery] = useState('')
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null)
  const [localModelStates, setLocalModelStates] = useState<LocalModelState[]>([])
  const [loadingLocalModels, setLoadingLocalModels] = useState(false)
  const [loading, setLoading] = useState(true)
  const [launchAtLogin, setLaunchAtLogin] = useState(false)
  const [selectedCatalogModelId, setSelectedCatalogModelId] = useState(
    'openai-gpt-4o-mini-transcribe'
  )
  const didAutoLoadModels = useRef(false)

  const applySettings = (next: OpenAISettings): void => {
    setSettings(next)
    setBaseUrl(next.baseUrl)
    setTranscriptionModel(next.transcriptionModel)
    setLanguage(next.language)
    setTranscriptionInputCostPerMillionTokens(
      rateInputValue(next.transcriptionInputCostPerMillionTokens)
    )
    setTranscriptionOutputCostPerMillionTokens(
      rateInputValue(next.transcriptionOutputCostPerMillionTokens)
    )
    setTranscriptionCostPerMinute(rateInputValue(next.transcriptionCostPerMinute))
  }

  const applyPreferences = (next: DictationPreferences): void => {
    setSilenceAutoStopSeconds(rateInputValue(next.silenceAutoStopMs / 1000))
    setShortcutMode(next.shortcutMode)
    setOverlayStylePreference(next.overlayStyle)
  }

  const applyPricingDefaults = (modelId = transcriptionModel): void => {
    const pricing = transcriptionPricingForModel(modelId)
    setTranscriptionInputCostPerMillionTokens(rateInputValue(pricing.inputCostPerMillionTokens))
    setTranscriptionOutputCostPerMillionTokens(rateInputValue(pricing.outputCostPerMillionTokens))
    setTranscriptionCostPerMinute(rateInputValue(pricing.costPerMinute))
  }

  const chooseTranscriptionModel = (modelId: string): void => {
    setTranscriptionModel(modelId)
    applyPricingDefaults(modelId)
  }

  const refresh = async (): Promise<void> => {
    setLoading(true)
    const [
      nextStatus,
      nextSettings,
      nextPreferences,
      nextModes,
      nextOnboardingState,
      nextVocabulary,
      nextLaunchAtLogin
    ] = await Promise.all([
      api.getSetupStatus(),
      api.getOpenAISettings(),
      api.getDictationPreferences(),
      api.getDictationModes(),
      api.getOnboardingState(),
      api.getVocabularySettings(),
      api.getLaunchAtLogin()
    ])
    setStatus(nextStatus)
    applySettings(nextSettings)
    applyPreferences(nextPreferences)
    setDefaultMode(nextModes[0] ?? DEFAULT_DICTATION_MODE)
    setOnboardingState(nextOnboardingState)
    setVocabulary(nextVocabulary)
    setLaunchAtLogin(nextLaunchAtLogin)
    setLoading(false)
  }

  const saveSettings = async (): Promise<void> => {
    setSaving(true)
    try {
      const next = await api.saveOpenAISettings({
        apiKey: apiKey.trim() || undefined,
        baseUrl,
        transcriptionModel,
        language,
        transcriptionInputCostPerMillionTokens: parseRateInput(
          transcriptionInputCostPerMillionTokens
        ),
        transcriptionOutputCostPerMillionTokens: parseRateInput(
          transcriptionOutputCostPerMillionTokens
        ),
        transcriptionCostPerMinute: parseRateInput(transcriptionCostPerMinute)
      })
      setApiKey('')
      applySettings(next)
      setStatus(await api.getSetupStatus())
    } finally {
      setSaving(false)
    }
  }

  const clearKey = async (): Promise<void> => {
    setSaving(true)
    try {
      const next = await api.saveOpenAISettings({ clearApiKey: true })
      setApiKey('')
      applySettings(next)
      setStatus(await api.getSetupStatus())
    } finally {
      setSaving(false)
    }
  }

  const savePreferences = async (): Promise<void> => {
    setSaving(true)
    try {
      const silenceSeconds = Number(silenceAutoStopSeconds)
      const next = await api.saveDictationPreferences({
        shortcutMode,
        overlayStyle: overlayStylePreference,
        silenceAutoStopMs: Number.isFinite(silenceSeconds) ? silenceSeconds * 1000 : undefined
      })
      applyPreferences(next)
    } finally {
      setSaving(false)
    }
  }

  const saveDefaultMode = async (mode = defaultMode): Promise<void> => {
    setSaving(true)
    try {
      setDefaultMode(await api.saveDefaultDictationMode(mode))
    } finally {
      setSaving(false)
    }
  }

  const finishOnboarding = async (dismissed = false): Promise<void> => {
    setOnboardingState(
      await api.saveOnboardingState({
        completed: true,
        dismissed,
        completedAt: new Date().toISOString(),
        version: ONBOARDING_FLOW_VERSION
      })
    )
  }

  const markOnboardingModelSelected = async (): Promise<void> => {
    setOnboardingState(
      await api.saveOnboardingState({
        modelSelected: true,
        version: ONBOARDING_FLOW_VERSION
      })
    )
  }

  const saveVocabulary = async (): Promise<void> => {
    setSaving(true)
    try {
      setVocabulary(await api.saveVocabularySettings(vocabulary))
    } finally {
      setSaving(false)
    }
  }

  const saveHistoryAsSnippet = async (record: TranscriptHistoryRecord): Promise<void> => {
    const next = createSnippetFromHistoryRecord({ record, vocabulary })
    setVocabulary(next.vocabulary)
    setHighlightedSnippetId(next.snippet.id)
    setVocabularyNotice(`${next.snippet.trigger} is ready to expand from Vocabulary.`)
    setSaving(true)
    try {
      setVocabulary(await api.saveVocabularySettings(next.vocabulary))
    } finally {
      setSaving(false)
    }
  }

  const toggleLaunchAtLogin = async (enabled: boolean): Promise<void> => {
    setLaunchAtLogin(await api.setLaunchAtLogin(enabled))
  }

  const useCatalogModel = async (model: ModelCatalogEntry): Promise<void> => {
    const modelId = transcriptionModelIdForCatalogModel(model)
    const pricing = transcriptionPricingForModel(modelId)
    setSaving(true)
    try {
      if (!modelId) {
        const nextMode = await api.saveDefaultDictationMode({
          ...defaultMode,
          voiceModelId: model.id
        })
        setDefaultMode(nextMode)
        setStatus(await api.getSetupStatus())
        await markOnboardingModelSelected()
        return
      }
      const next = await api.saveOpenAISettings({
        baseUrl,
        transcriptionModel: modelId,
        language,
        transcriptionInputCostPerMillionTokens: pricing.inputCostPerMillionTokens,
        transcriptionOutputCostPerMillionTokens: pricing.outputCostPerMillionTokens,
        transcriptionCostPerMinute: pricing.costPerMinute
      })
      applySettings(next)
      setStatus(await api.getSetupStatus())
      await markOnboardingModelSelected()
    } finally {
      setSaving(false)
    }
  }

  const loadModels = async (): Promise<void> => {
    setLoadingModels(true)
    try {
      setModels(await api.listOpenAIModels())
    } finally {
      setLoadingModels(false)
    }
  }

  const runTests = async (): Promise<void> => {
    setRunningDiagnostics(true)
    try {
      setDiagnostics(await api.runDiagnosticTests())
    } finally {
      setRunningDiagnostics(false)
    }
  }

  const loadLogs = async (): Promise<void> => {
    setLoadingLogs(true)
    try {
      setAppLogs(await api.readAppLogs(160))
    } finally {
      setLoadingLogs(false)
    }
  }

  const loadHistory = async (): Promise<void> => {
    setLoadingHistory(true)
    try {
      setHistory(await api.listTranscriptHistory())
    } finally {
      setLoadingHistory(false)
    }
  }

  const deleteHistoryRecords = async (ids: string[]): Promise<void> => {
    if (ids.length === 0) return
    setLoadingHistory(true)
    try {
      const nextHistory = await api.deleteTranscriptHistory(ids)
      setHistory(nextHistory)
      if (selectedHistoryId && ids.includes(selectedHistoryId)) {
        setSelectedHistoryId(null)
      }
    } finally {
      setLoadingHistory(false)
    }
  }

  const copyHistoryText = async (text: string): Promise<void> => {
    await navigator.clipboard.writeText(text)
  }

  const loadLocalModelStates = async (): Promise<void> => {
    setLoadingLocalModels(true)
    try {
      setLocalModelStates(await api.listLocalModelStates())
    } finally {
      setLoadingLocalModels(false)
    }
  }

  const downloadLocalModel = async (model: ModelCatalogEntry): Promise<void> => {
    const bytesTotal = (model.artifacts ?? []).reduce(
      (total, artifact) => total + (artifact.bytes ?? 0),
      0
    )
    setSaving(true)
    setLocalModelStates((states) => [
      ...states.filter((state) => state.modelId !== model.id),
      {
        modelId: model.id,
        status: 'downloading',
        bytesDownloaded: 0,
        bytesTotal,
        artifactCount: model.artifacts?.length ?? 0,
        updatedAt: new Date().toISOString()
      }
    ])
    const poll = window.setInterval(() => {
      void api.listLocalModelStates().then(setLocalModelStates)
    }, 1000)

    try {
      const nextState = await api.downloadLocalModel(model.id)
      setLocalModelStates((states) => [
        ...states.filter((state) => state.modelId !== model.id),
        nextState
      ])
    } finally {
      window.clearInterval(poll)
      setSaving(false)
    }
  }

  const deleteLocalModel = async (modelId: string): Promise<void> => {
    setSaving(true)
    try {
      const nextState = await api.deleteLocalModel(modelId)
      setLocalModelStates((states) => [
        ...states.filter((state) => state.modelId !== modelId),
        nextState
      ])
    } finally {
      setSaving(false)
    }
  }

  useEffect(() => {
    void refresh()
  }, [api])

  useEffect(() => {
    if (page === 'history' || page === 'home') {
      void loadHistory()
    }
  }, [page])

  useEffect(() => {
    if (page === 'tests') {
      void loadLogs()
    }
  }, [page])

  useEffect(() => {
    if (page === 'models') {
      void loadLocalModelStates()
    }
  }, [page])

  useEffect(() => {
    if (page !== 'settings' || !settings?.apiKeyConfigured || didAutoLoadModels.current) return
    didAutoLoadModels.current = true
    void loadModels()
  }, [page, settings?.apiKeyConfigured])

  const transcriptionModelOptions = useMemo(() => {
    const ids = new Set<string>()
    if (transcriptionModel.trim()) ids.add(transcriptionModel.trim())
    if (models?.ok) {
      models.transcriptionModels.forEach((model) => ids.add(model.id))
    }
    return Array.from(ids)
  }, [models, transcriptionModel])
  const catalogModels = useMemo(() => modelCatalog(), [])
  const selectedCatalogModel =
    catalogModels.find((model) => model.id === selectedCatalogModelId) ?? catalogModels[0]

  return {
    apiKey,
    appLogs,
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
    setHighlightedSnippetId,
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
    vocabularyNotice,
    applyPricingDefaults
  }
}
