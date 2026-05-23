import type { LocalModelState } from '../shared/localModels'
import type { ModelCatalogEntry } from '../shared/modelCatalog'
import type { DownloadLocalModelOptions } from './local-model-download'

interface DownloadLocalModelDeps {
  userDataPath: string
  modelById(modelId: string): ModelCatalogEntry | undefined
  downloadArtifacts(options: DownloadLocalModelOptions): Promise<LocalModelState>
  onProgress?: (state: LocalModelState) => void
}

interface DeleteLocalModelDeps {
  userDataPath: string
  removeModel(userDataPath: string, modelId: string): LocalModelState
}

export async function downloadLocalModel(
  modelId: string,
  { userDataPath, modelById, downloadArtifacts, onProgress }: DownloadLocalModelDeps
): Promise<LocalModelState> {
  const model = modelById(modelId)
  if (!model) {
    throw new Error(`Unknown local model: ${modelId}`)
  }

  return downloadArtifacts({
    userDataPath,
    model,
    onProgress
  })
}

export function deleteLocalModel(
  modelId: string,
  { userDataPath, removeModel }: DeleteLocalModelDeps
): LocalModelState {
  return removeModel(userDataPath, modelId)
}
