import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent
} from 'react'
import type {
  DictationMode,
  DictationPreset
} from '../../shared/dictationModes'
import type { ModelCatalogEntry } from '../../shared/modelCatalog'
import { modeModelBadges, modeModelFacts, shortcutKeycaps } from '../../shared/modePresentation'
import { shortcutFromKeyboardEvent } from '../../shared/shortcut'
import { RatingBars } from '../ui/RatingBars'

export function ModesPage({
  mode,
  models,
  onChange,
  onSave,
  onShortcutCaptureChange,
  saving
}: {
  mode: DictationMode
  models: ModelCatalogEntry[]
  onChange: (mode: DictationMode) => void
  onSave: (nextMode: DictationMode) => void | Promise<void>
  onShortcutCaptureChange: (active: boolean) => void | Promise<void>
  saving: boolean
}) {
  const shortcutInputRef = useRef<HTMLInputElement | null>(null)
  const shortcutCaptureActive = useRef(false)
  const [isCapturingShortcut, setIsCapturingShortcut] = useState(false)
  const voiceModels = models.filter((model) => model.type === 'voice')
  const selectedVoiceModel = voiceModels.find((model) => model.id === mode.voiceModelId)
  const modelBadges = modeModelBadges(selectedVoiceModel)
  const modelFacts = modeModelFacts(selectedVoiceModel)
  const isPreviewModel = selectedVoiceModel?.locality === 'experimental'
  const keycaps = shortcutKeycaps(mode.shortcut)
  const update = (patch: Partial<DictationMode>): void => onChange({ ...mode, ...patch })
  const beginShortcutCapture = (): void => {
    if (!shortcutCaptureActive.current) {
      shortcutCaptureActive.current = true
      void onShortcutCaptureChange(true)
    }
    setIsCapturingShortcut(true)
    window.setTimeout(() => shortcutInputRef.current?.focus(), 0)
  }
  const endShortcutCapture = (blurInput = false): void => {
    if (shortcutCaptureActive.current) {
      shortcutCaptureActive.current = false
      void onShortcutCaptureChange(false)
    }
    setIsCapturingShortcut(false)
    if (blurInput) {
      shortcutInputRef.current?.blur()
    }
  }

  useEffect(
    () => () => {
      if (shortcutCaptureActive.current) {
        shortcutCaptureActive.current = false
        void onShortcutCaptureChange(false)
      }
    },
    []
  )

  const captureShortcut = (event: ReactKeyboardEvent<HTMLInputElement>): void => {
    event.preventDefault()
    event.stopPropagation()

    if (event.key === 'Escape') {
      endShortcutCapture(true)
      return
    }

    const shortcut = shortcutFromKeyboardEvent(event)
    if (!shortcut) {
      return
    }

    const nextMode = { ...mode, shortcut }
    onChange(nextMode)
    endShortcutCapture(true)
    void onSave(nextMode)
  }

  return (
    <section className="modes-page">
      <aside className="mode-profile-panel">
        <div className="mode-panel-kicker">Profiles</div>
        <h2>Writing modes</h2>
        <p>Create profiles for emails, notes, messages, and any writing style you use often.</p>

        <div className="mode-profile-list">
          <div className="mode-profile-card active">
            <span className="mode-profile-icon">{mode.name.charAt(0).toUpperCase() || 'D'}</span>
            <span>
              <strong>{mode.name}</strong>
              <small>{selectedVoiceModel?.name ?? 'No model selected'}</small>
            </span>
            <em>{presetLabel(mode.preset)}</em>
            <div className="mode-profile-shortcut">
              <span className="mode-profile-keycaps">
                {keycaps.map((key, index) => (
                  <Fragment key={`${key}-${index}`}>
                    {index > 0 ? <span>+</span> : null}
                    <kbd>{key}</kbd>
                  </Fragment>
                ))}
              </span>
              <button type="button" onClick={beginShortcutCapture}>
                {isCapturingShortcut ? 'Press keys' : 'Change'}
              </button>
            </div>
          </div>
        </div>
      </aside>

      <article className="settings-panel mode-editor-panel mode-editor-redesign">
        <div className="panel-heading mode-editor-heading">
          <div>
            <h2>{mode.name}</h2>
            <p>Your everyday voice profile.</p>
          </div>
          <button type="button" disabled={saving} onClick={() => void onSave(mode)}>
            {saving ? 'Saving' : 'Save mode'}
          </button>
        </div>

        <div className="mode-editor-section">
          <div className="mode-section-heading">
            <h3>Mode details</h3>
            <p>Name the profile and choose the writing style it should follow.</p>
          </div>
          <div className="two-column">
            <label>
              Name
              <input value={mode.name} onChange={(event) => update({ name: event.target.value })} />
            </label>
            <label>
              Preset
              <select
                value={mode.preset}
                onChange={(event) => update({ preset: event.target.value as DictationPreset })}
              >
                <option value="general">General</option>
                <option value="email">Email</option>
                <option value="message">Message</option>
                <option value="notes">Notes</option>
              </select>
            </label>
          </div>
        </div>

        <div className="mode-editor-section mode-model-section">
          <div className="mode-section-heading">
            <h3>Voice model</h3>
            <p>Pick the recognition style this mode should use.</p>
          </div>
          <div className="two-column">
            <label>
              Language
              <input
                value={mode.language}
                onChange={(event) => update({ language: event.target.value })}
              />
            </label>
            <label>
              Model
              <select
                value={mode.voiceModelId}
                onChange={(event) => update({ voiceModelId: event.target.value })}
              >
                {voiceModels.map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mode-model-summary">
            <div className="model-title-row">
              <span className="catalog-icon large">
                {selectedVoiceModel?.name.charAt(0).toUpperCase() ?? 'V'}
              </span>
              <div>
                <h2>{selectedVoiceModel?.name ?? 'Choose a voice model'}</h2>
                <p>{selectedVoiceModel?.description ?? 'Select a model for this mode.'}</p>
              </div>
            </div>
            {modelBadges.length > 0 ? (
              <div className="mode-model-badges">
                {modelBadges.map((badge) => (
                  <span key={badge}>{badge}</span>
                ))}
              </div>
            ) : null}
            {isPreviewModel ? (
              <div className="mode-warning">
                <strong>Preview model</strong>
                <span>Use a cloud or downloaded Whisper model for reliable everyday dictation.</span>
              </div>
            ) : null}
            <details className="model-details-disclosure">
              <summary>Model details</summary>
              <div className="model-detail-grid mode-model-facts">
                {modelFacts.map((fact) => (
                  <Fragment key={fact.label}>
                    <span>{fact.label}</span>
                    {fact.rating ? <RatingBars value={fact.rating} /> : <strong>{fact.value}</strong>}
                  </Fragment>
                ))}
              </div>
            </details>
          </div>
        </div>

        <div className="mode-editor-section">
          <div className="mode-section-heading">
            <h3>Output</h3>
            <p>Choose what happens after Vaani finishes listening.</p>
          </div>
          <div className="mode-toggle-list">
            <label className="mode-switch-row">
              <input
                type="checkbox"
                checked={mode.autoPaste}
                onChange={(event) => update({ autoPaste: event.target.checked })}
              />
              <span className="switch-track" aria-hidden="true" />
              <span>
                <strong>Auto-paste</strong>
                <small>Place finished text into the app you were using.</small>
              </span>
            </label>
            <label className="mode-switch-row">
              <input
                type="checkbox"
                checked={mode.autoCapitalize}
                onChange={(event) => update({ autoCapitalize: event.target.checked })}
              />
              <span className="switch-track" aria-hidden="true" />
              <span>
                <strong>Auto-capitalize</strong>
                <small>Start pasted text cleanly when the transcript needs it.</small>
              </span>
            </label>
          </div>
        </div>

        <div className="mode-editor-section">
          <div className="mode-section-heading">
            <h3>Shortcut</h3>
            <p>Change the keys that start this mode.</p>
          </div>
          <div className={isCapturingShortcut ? 'shortcut-editor capturing' : 'shortcut-editor'}>
            <span className="shortcut-keycaps" aria-hidden="true">
              {keycaps.length > 0 ? (
                keycaps.map((key, index) => (
                  <Fragment key={`${key}-${index}`}>
                    {index > 0 ? <span className="shortcut-plus">+</span> : null}
                    <span className="keycap">{key}</span>
                  </Fragment>
                ))
              ) : (
                <span className="keycap">Unset</span>
              )}
            </span>
            <label className="shortcut-field">
              <span className="shortcut-input-label">
                {isCapturingShortcut ? 'Press keys now' : 'Shortcut'}
              </span>
              <input
                ref={shortcutInputRef}
                readOnly
                value={isCapturingShortcut ? 'Press a modifier + key' : mode.shortcut}
                onBlur={() => endShortcutCapture()}
                onClick={beginShortcutCapture}
                onFocus={beginShortcutCapture}
                onKeyDown={captureShortcut}
              />
            </label>
            <button type="button" className="shortcut-record-button" onClick={beginShortcutCapture}>
              {isCapturingShortcut ? 'Listening' : 'Record'}
            </button>
          </div>
        </div>
      </article>
    </section>
  )
}

function presetLabel(preset: DictationPreset): string {
  switch (preset) {
    case 'email':
      return 'Email'
    case 'general':
      return 'General'
    case 'message':
      return 'Message'
    case 'notes':
      return 'Notes'
  }
}
