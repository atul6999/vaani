export type LocalModelStatus = 'not_downloaded' | 'downloading' | 'ready' | 'failed'

export interface LocalModelState {
  modelId: string
  status: LocalModelStatus
  bytesDownloaded?: number
  bytesTotal?: number
  artifactCount?: number
  artifactPath?: string
  sourceUrl?: string
  error?: string
  updatedAt: string
}

export function localModelStateById(
  states: LocalModelState[],
  modelId: string
): LocalModelState | undefined {
  return states.find((state) => state.modelId === modelId)
}

export function localModelProgressPercent(state: LocalModelState): number | undefined {
  if (
    state.status !== 'downloading' ||
    typeof state.bytesDownloaded !== 'number' ||
    typeof state.bytesTotal !== 'number' ||
    state.bytesTotal <= 0
  ) {
    return undefined
  }

  return Math.max(0, Math.min(100, Math.round((state.bytesDownloaded / state.bytesTotal) * 100)))
}

export function localModelStatusLabel(state: LocalModelState | undefined): string {
  if (!state) return 'Not downloaded'
  if (state.status === 'not_downloaded') return 'Not downloaded'
  if (state.status === 'ready') return 'Ready'
  if (state.status === 'failed') return `Failed${state.error ? `: ${state.error}` : ''}`

  const progress = localModelProgressPercent(state)
  return typeof progress === 'number' ? `Downloading ${progress}%` : 'Downloading'
}
