import { useMemo } from 'react'
import type { DictationPreferences, OpenAISettings } from '../../shared/config'
import type { DictationMode } from '../../shared/dictationModes'
import type { SetupStatus } from '../../shared/ipc'
import { macAccessRows, type MacAccessRowId } from '../../shared/macAccessPresentation'
import type { OpenAIModelListResult } from '../../shared/openai'
import { FieldLabel, Icon, IconText, InfoHint, type IconName } from '../ui/Icon'

interface SettingsPageProps {
  apiKey: string
  baseUrl: string
  defaultMode: DictationMode
  language: string
  launchAtLogin: boolean
  loading: boolean
  loadingModels: boolean
  models: OpenAIModelListResult | null
  overlayStylePreference: DictationPreferences['overlayStyle']
  saving: boolean
  settings: OpenAISettings | null
  shortcutMode: DictationPreferences['shortcutMode']
  silenceAutoStopSeconds: string
  status: SetupStatus | null
  transcriptionCostPerMinute: string
  transcriptionInputCostPerMillionTokens: string
  transcriptionModel: string
  transcriptionModelOptions: string[]
  transcriptionOutputCostPerMillionTokens: string
  onApiKeyChange: (value: string) => void
  onBaseUrlChange: (value: string) => void
  onClearKey: () => void
  onLanguageChange: (value: string) => void
  onLoadModels: () => void
  onOpenAccessibilitySettings: () => Promise<void>
  onOverlayStyleChange: (value: DictationPreferences['overlayStyle']) => void
  onRefresh: () => Promise<void>
  onRequestMicrophonePermission: () => Promise<void>
  onSavePreferences: () => void
  onSaveSettings: () => void
  onShortcutModeChange: (value: DictationPreferences['shortcutMode']) => void
  onSilenceAutoStopSecondsChange: (value: string) => void
  onToggleLaunchAtLogin: (enabled: boolean) => void
  onTranscriptionCostPerMinuteChange: (value: string) => void
  onTranscriptionInputCostPerMillionTokensChange: (value: string) => void
  onTranscriptionModelChange: (modelId: string) => void
  onTranscriptionOutputCostPerMillionTokensChange: (value: string) => void
  onUsePricingDefaults: () => void
}

function macAccessIcon(rowId: MacAccessRowId): IconName {
  if (rowId === 'microphone') return 'mic'
  if (rowId === 'paste-access') return 'paste'
  return 'power'
}

export function SettingsPage({
  apiKey,
  baseUrl,
  defaultMode,
  language,
  launchAtLogin,
  loading,
  loadingModels,
  models,
  overlayStylePreference,
  saving,
  settings,
  shortcutMode,
  silenceAutoStopSeconds,
  status,
  transcriptionCostPerMinute,
  transcriptionInputCostPerMillionTokens,
  transcriptionModel,
  transcriptionModelOptions,
  transcriptionOutputCostPerMillionTokens,
  onApiKeyChange,
  onBaseUrlChange,
  onClearKey,
  onLanguageChange,
  onLoadModels,
  onOpenAccessibilitySettings,
  onOverlayStyleChange,
  onRefresh,
  onRequestMicrophonePermission,
  onSavePreferences,
  onSaveSettings,
  onShortcutModeChange,
  onSilenceAutoStopSecondsChange,
  onToggleLaunchAtLogin,
  onTranscriptionCostPerMinuteChange,
  onTranscriptionInputCostPerMillionTokensChange,
  onTranscriptionModelChange,
  onTranscriptionOutputCostPerMillionTokensChange,
  onUsePricingDefaults
}: SettingsPageProps) {
  const macAccessItems = useMemo(
    () =>
      macAccessRows({
        accessibilityTrusted: Boolean(status?.accessibilityTrusted),
        launchAtLogin,
        microphoneGranted: status?.microphoneStatus === 'granted'
      }),
    [launchAtLogin, status?.accessibilityTrusted, status?.microphoneStatus]
  )

  return (
    <section className="settings-grid">
      <article className="settings-panel">
        <div className="panel-heading">
          <h2>Cloud transcription</h2>
          <p>
            {settings?.apiKeyConfigured
              ? 'Your key is saved on this Mac.'
              : 'Add a key to use cloud voice models.'}
          </p>
        </div>
        <label>
          <FieldLabel hint="Stored on this Mac and used only for selected cloud transcription models.">
            API Key
          </FieldLabel>
          <input
            autoComplete="off"
            type="password"
            value={apiKey}
            placeholder={settings?.apiKeyConfigured ? 'Saved key retained' : 'Paste key'}
            onChange={(event) => onApiKeyChange(event.target.value)}
          />
        </label>
        <div className="two-column">
          <label>
            <FieldLabel hint="Choose the online transcription model used when a mode selects cloud voice.">
              Cloud model
            </FieldLabel>
            <div className="select-row">
              <select
                value={transcriptionModel}
                onChange={(event) => onTranscriptionModelChange(event.target.value)}
              >
                {transcriptionModelOptions.map((modelId) => (
                  <option key={modelId} value={modelId}>
                    {modelId}
                  </option>
                ))}
              </select>
              <button
                aria-label="Reload transcription models"
                className="icon-button"
                disabled={loadingModels || !settings?.apiKeyConfigured}
                title="Reload models"
                type="button"
                onClick={onLoadModels}
              >
                <Icon name="refresh" />
              </button>
            </div>
            {models ? (
              <small className={models.ok ? 'field-note' : 'field-note error'}>
                {models.ok
                  ? `${models.transcriptionModels.length} transcription models loaded.`
                  : models.error ?? 'Could not load models.'}
              </small>
            ) : null}
          </label>
          <label>
            <FieldLabel hint="Use a short language code such as en, or leave model defaults when supported.">
              Language
            </FieldLabel>
            <input value={language} onChange={(event) => onLanguageChange(event.target.value)} />
          </label>
        </div>
        <details className="advanced-settings">
          <summary>Advanced cloud settings</summary>
          <label>
            <FieldLabel hint="Advanced: change only when using a compatible API gateway.">
              Base URL
            </FieldLabel>
            <input value={baseUrl} onChange={(event) => onBaseUrlChange(event.target.value)} />
          </label>
          <div className="pricing-heading">
            <h3>Usage rates</h3>
            <button type="button" onClick={onUsePricingDefaults}>
              <IconText icon="refresh">Use model defaults</IconText>
            </button>
          </div>
          <div className="three-column">
            <label>
              <FieldLabel hint="Estimated input token rate used for cost summaries.">
                Input $ / 1M tokens
              </FieldLabel>
              <input
                inputMode="decimal"
                value={transcriptionInputCostPerMillionTokens}
                onChange={(event) =>
                  onTranscriptionInputCostPerMillionTokensChange(event.target.value)
                }
              />
            </label>
            <label>
              <FieldLabel hint="Estimated output token rate used when a model returns output tokens.">
                Output $ / 1M tokens
              </FieldLabel>
              <input
                inputMode="decimal"
                value={transcriptionOutputCostPerMillionTokens}
                onChange={(event) =>
                  onTranscriptionOutputCostPerMillionTokensChange(event.target.value)
                }
              />
            </label>
            <label>
              <FieldLabel hint="Estimated audio minute rate for transcription cost summaries.">
                $ / minute
              </FieldLabel>
              <input
                inputMode="decimal"
                value={transcriptionCostPerMinute}
                onChange={(event) => onTranscriptionCostPerMinuteChange(event.target.value)}
              />
            </label>
          </div>
        </details>
        <div className="actions compact">
          <button type="button" disabled={saving} onClick={onSaveSettings}>
            <IconText icon="check">{saving ? 'Saving' : 'Save cloud settings'}</IconText>
          </button>
          <button type="button" disabled={saving} onClick={onClearKey}>
            <IconText icon="trash">Remove key</IconText>
          </button>
        </div>
      </article>

      <article className="settings-panel">
        <div className="panel-heading">
          <h2>Listening preferences</h2>
          <p>Shortcut timing, silence detection, and the floating capture window.</p>
        </div>
        <div className="two-column">
          <label>
            <FieldLabel hint="Set the active mode shortcut from the Modes page.">
              Shortcut
            </FieldLabel>
            <input readOnly value={defaultMode.shortcut} />
          </label>
          <label>
            <FieldLabel hint="Toggle starts and stops dictation. Hold records only while pressed.">
              Shortcut Mode
            </FieldLabel>
            <select
              value={shortcutMode}
              onChange={(event) =>
                onShortcutModeChange(event.target.value === 'hold' ? 'hold' : 'toggle')
              }
            >
              <option value="toggle">Toggle</option>
              <option value="hold">Hold</option>
            </select>
          </label>
        </div>
        <div className="two-column">
          <label>
            <FieldLabel hint="Vaani stops after this many seconds without detected speech.">
              Pause before finishing
            </FieldLabel>
            <input
              inputMode="decimal"
              value={silenceAutoStopSeconds}
              onChange={(event) => onSilenceAutoStopSecondsChange(event.target.value)}
            />
          </label>
          <label>
            <FieldLabel hint="Choose how much feedback appears while Vaani is listening.">
              Listening overlay
            </FieldLabel>
            <select
              value={overlayStylePreference}
              onChange={(event) => {
                const next = event.target.value
                onOverlayStyleChange(next === 'mini' || next === 'hidden' ? next : 'classic')
              }}
            >
              <option value="classic">Classic</option>
              <option value="mini">Mini</option>
              <option value="hidden">Hidden</option>
            </select>
          </label>
        </div>
        <div className="actions compact">
          <button type="button" disabled={saving} onClick={onSavePreferences}>
            <IconText icon="check">{saving ? 'Saving' : 'Save preferences'}</IconText>
          </button>
        </div>
      </article>

      <article className="settings-panel">
        <div className="panel-heading">
          <h2>Mac permissions</h2>
          <p>Required for recording audio and placing finished text into other apps.</p>
        </div>
        <div className="mac-access-list">
          {macAccessItems.map((item) => (
            <div className="mac-access-row" key={item.id}>
              <span className="mac-access-icon" aria-hidden="true">
                <Icon name={macAccessIcon(item.id)} />
              </span>
              <div className="mac-access-copy">
                <h3>
                  {item.title}
                  <InfoHint label={item.hint} />
                </h3>
                <p>{item.detail}</p>
              </div>
              <div className="mac-access-control">
                <span className={item.complete ? 'access-status allowed' : 'access-status'}>
                  {item.statusLabel}
                </span>
                {item.id === 'microphone' && !item.complete ? (
                  <button
                    className="lean-button"
                    type="button"
                    onClick={async () => {
                      await onRequestMicrophonePermission()
                      await onRefresh()
                    }}
                  >
                    <IconText icon="mic">{item.actionLabel}</IconText>
                  </button>
                ) : null}
                {item.id === 'paste-access' && !item.complete ? (
                  <button
                    className="lean-button"
                    type="button"
                    onClick={async () => {
                      await onOpenAccessibilitySettings()
                      await onRefresh()
                    }}
                  >
                    <IconText icon="paste">{item.actionLabel}</IconText>
                  </button>
                ) : null}
                {item.id === 'launch-login' ? (
                  <label className="switch-control" aria-label="Launch at login">
                    <input
                      type="checkbox"
                      checked={launchAtLogin}
                      onChange={(event) => onToggleLaunchAtLogin(event.target.checked)}
                    />
                    <span />
                  </label>
                ) : null}
              </div>
            </div>
          ))}
        </div>
        <button
          className="subtle-wide-button"
          type="button"
          onClick={() => {
            void onRefresh()
          }}
        >
          <IconText icon="refresh">{loading ? 'Refreshing' : 'Check again'}</IconText>
        </button>
      </article>
    </section>
  )
}
