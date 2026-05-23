import { useState } from 'react'
import {
  localModelStateById,
  localModelStatusLabel,
  type LocalModelState
} from '../../shared/localModels'
import {
  transcriptionModelIdForCatalogModel,
  type ModelCatalogEntry
} from '../../shared/modelCatalog'
import { IconText } from '../ui/Icon'
import { RatingBars } from '../ui/RatingBars'

function modelStatusText(model: ModelCatalogEntry, localState?: LocalModelState): string {
  if (model.locality === 'cloud') return 'Ready with API key'
  if (model.downloadRequired) return localModelStatusLabel(localState)
  if (model.locality === 'experimental') return 'Preview'
  return 'Coming later'
}

function modelLocalityLabel(model: ModelCatalogEntry): string {
  if (model.locality === 'cloud') return 'Cloud'
  if (model.locality === 'local') return 'Local'
  return 'Preview'
}

function modelConsumerBadges(model: ModelCatalogEntry, localState?: LocalModelState): string[] {
  return [
    model.id === 'openai-gpt-4o-mini-transcribe' ? 'Recommended' : undefined,
    modelLocalityLabel(model),
    model.supportsRealtime ? 'Real-time' : undefined,
    model.locality !== 'cloud' ? 'Private' : undefined,
    model.locality !== 'cloud' && localState?.status === 'ready' ? 'Downloaded' : undefined,
    model.language
  ].filter((badge): badge is string => Boolean(badge))
}

type ModelFilter = 'all' | 'cloud' | 'local' | 'downloaded'

export function ModelsPage({
  selectedModel,
  models,
  localModelStates,
  onSelectModel,
  onUseModel,
  onDownloadModel,
  onDeleteModel,
  onRefreshLocalModels,
  loadingLocalModels,
  saving
}: {
  selectedModel: ModelCatalogEntry
  models: ModelCatalogEntry[]
  localModelStates: LocalModelState[]
  onSelectModel: (modelId: string) => void
  onUseModel: (model: ModelCatalogEntry) => void
  onDownloadModel: (model: ModelCatalogEntry) => void
  onDeleteModel: (modelId: string) => void
  onRefreshLocalModels: () => void
  loadingLocalModels: boolean
  saving: boolean
}) {
  const [modelFilter, setModelFilter] = useState<ModelFilter>('all')
  const transcriptionModelId = transcriptionModelIdForCatalogModel(selectedModel)
  const selectedLocalState = localModelStateById(localModelStates, selectedModel.id)
  const selectedDownloadArtifacts = selectedModel.artifacts ?? []
  const isReadyLocalVoiceModel =
    selectedModel.type === 'voice' &&
    selectedModel.locality !== 'cloud' &&
    selectedModel.downloadRequired &&
    selectedLocalState?.status === 'ready'
  const canDownloadSelectedModel =
    selectedModel.downloadRequired &&
    selectedDownloadArtifacts.length > 0 &&
    selectedLocalState?.status !== 'ready'
  const isSelectedModelDownloading = selectedLocalState?.status === 'downloading'
  const primaryActionDisabled =
    saving ||
    isSelectedModelDownloading ||
    (!transcriptionModelId && !canDownloadSelectedModel && !isReadyLocalVoiceModel)
  const primaryActionLabel = transcriptionModelId
    ? saving
      ? 'Saving'
      : 'Use this model'
    : isReadyLocalVoiceModel
      ? saving
        ? 'Saving'
        : 'Use this model'
    : selectedModel.downloadRequired
      ? isSelectedModelDownloading
        ? 'Downloading'
        : selectedLocalState?.status === 'ready'
          ? 'Downloaded'
          : selectedDownloadArtifacts.length > 0
            ? selectedLocalState?.status === 'failed'
              ? 'Retry download'
              : 'Download model'
            : 'Unavailable right now'
      : 'Coming soon'
  const selectedBadges = modelConsumerBadges(selectedModel, selectedLocalState)
  const filteredModels = models.filter((model) => {
    const localState = localModelStateById(localModelStates, model.id)
    if (modelFilter === 'cloud') return model.locality === 'cloud'
    if (modelFilter === 'local') return model.locality !== 'cloud'
    if (modelFilter === 'downloaded') return localState?.status === 'ready'
    return true
  })
  const filterTabs: Array<{ id: ModelFilter; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'cloud', label: 'Cloud' },
    { id: 'local', label: 'Local' },
    { id: 'downloaded', label: 'Downloaded' }
  ]

  return (
    <section className="models-page">
      <div className="models-list-panel">
        <div className="panel-heading">
          <div>
            <h2>Voice Models</h2>
            <p>Use cloud models for speed, or download local models for private offline dictation.</p>
          </div>
          <button type="button" onClick={onRefreshLocalModels}>
            <IconText icon="refresh">{loadingLocalModels ? 'Refreshing' : 'Refresh'}</IconText>
          </button>
        </div>
        <div className="models-filter-row" role="tablist" aria-label="Model filters">
          {filterTabs.map((filter) => (
            <button
              className={modelFilter === filter.id ? 'active' : ''}
              key={filter.id}
              type="button"
              onClick={() => setModelFilter(filter.id)}
            >
              {filter.label}
            </button>
          ))}
        </div>
        <div className="catalog-list">
          {filteredModels.map((model) => {
            const localState = localModelStateById(localModelStates, model.id)
            const badges = modelConsumerBadges(model, localState)
            return (
              <button
                className={selectedModel.id === model.id ? 'catalog-row selected' : 'catalog-row'}
                key={model.id}
                type="button"
                onClick={() => onSelectModel(model.id)}
              >
                <span className="catalog-icon">{model.name.charAt(0)}</span>
                <span>
                  <strong>{model.name}</strong>
                  <small>
                    {model.provider} · {modelStatusText(model, localState)}
                  </small>
                </span>
                <em>{badges[0] ?? modelLocalityLabel(model)}</em>
              </button>
            )
          })}
          {filteredModels.length === 0 ? (
            <p className="empty-state">No models match this filter yet.</p>
          ) : null}
        </div>
      </div>

      <aside className="model-detail-panel">
        <div className="model-title-row">
          <span className="catalog-icon large">{selectedModel.name.charAt(0)}</span>
          <div>
            <h2>{selectedModel.name}</h2>
            <p>{selectedModel.description}</p>
          </div>
        </div>
        <div className="model-badge-row">
          {selectedBadges.map((badge) => (
            <span key={badge}>{badge}</span>
          ))}
        </div>

        <div className="model-detail-grid">
          <span>Type</span>
          <strong>{selectedModel.type === 'voice' ? 'Voice' : 'Language'}</strong>
          <span>Specs</span>
          <strong>{selectedModel.translation ? 'Translation' : selectedModel.supportsRealtime ? 'Realtime' : 'Standard'}</strong>
          <span>Speed</span>
          <RatingBars value={selectedModel.speed} />
          <span>Accuracy</span>
          <RatingBars value={selectedModel.accuracy} />
          <span>Best for</span>
          <strong>{selectedModel.bestFor}</strong>
          <span>Size</span>
          <strong>{selectedModel.sizeMb ? `${selectedModel.sizeMb.toLocaleString()} MB` : 'Cloud'}</strong>
          <span>Language</span>
          <strong>{selectedModel.language ?? 'Automatic'}</strong>
          <span>Powered by</span>
          <strong>{selectedModel.poweredBy}</strong>
          {selectedModel.downloadRequired ? (
            <>
              <span>Status</span>
              <strong>{localModelStatusLabel(selectedLocalState)}</strong>
            </>
          ) : null}
        </div>

        <div className="model-detail-actions">
          <button
            type="button"
            disabled={primaryActionDisabled}
            onClick={() => {
              if (transcriptionModelId) {
                onUseModel(selectedModel)
                return
              }
              if (isReadyLocalVoiceModel) {
                onUseModel(selectedModel)
                return
              }
              if (canDownloadSelectedModel) {
                onDownloadModel(selectedModel)
              }
            }}
          >
            <IconText icon={canDownloadSelectedModel ? 'download' : 'check'}>
              {primaryActionLabel}
            </IconText>
          </button>
          {selectedLocalState && selectedLocalState.status !== 'not_downloaded' ? (
            <button type="button" disabled={saving} onClick={() => onDeleteModel(selectedModel.id)}>
              <IconText icon="trash">Remove download</IconText>
            </button>
          ) : null}
        </div>
      </aside>
    </section>
  )
}
