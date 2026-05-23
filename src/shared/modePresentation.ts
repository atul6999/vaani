import type { ModelCatalogEntry, ModelLocality } from './modelCatalog'
export { shortcutKeycaps } from './shortcut'

export interface ModeModelFact {
  label: string
  value: string
  rating?: number
}

export function modeModelBadges(model: ModelCatalogEntry | undefined): string[] {
  if (!model) {
    return []
  }

  return [
    localityLabel(model.locality),
    model.language ?? 'Language varies',
    model.locality === 'cloud' ? 'Online' : 'Offline'
  ].filter(Boolean)
}

export function modeModelFacts(model: ModelCatalogEntry | undefined): ModeModelFact[] {
  if (!model) {
    return [
      { label: 'Type', value: 'No model selected' },
      { label: 'Runtime', value: 'Unavailable' },
      { label: 'Best for', value: 'Choose a voice model' }
    ]
  }

  return [
    { label: 'Type', value: model.type === 'voice' ? 'Voice' : 'Language' },
    { label: 'Runtime', value: model.runtime },
    { label: 'Speed', value: `${model.speed} / 5`, rating: model.speed },
    { label: 'Accuracy', value: `${model.accuracy} / 5`, rating: model.accuracy },
    { label: 'Best for', value: model.bestFor },
    { label: 'Size', value: model.sizeMb ? `${model.sizeMb} MB` : localityLabel(model.locality) },
    { label: 'Language', value: model.language ?? 'Language varies' },
    { label: 'Powered by', value: model.poweredBy }
  ]
}

function localityLabel(locality: ModelLocality): string {
  switch (locality) {
    case 'cloud':
      return 'Cloud'
    case 'experimental':
      return 'Preview'
    case 'local':
      return 'Local'
  }
}
