import type {
  OpenAIConnectionTestResult,
  OpenAIModelListResult,
  OpenAIModelSummary
} from '../shared/openai'
import type { OpenAIVoiceConfig } from '../shared/config'

interface FetchResponseLike {
  ok: boolean
  status: number
  statusText: string
  text(): Promise<string>
}

type FetchLike = (
  input: string,
  init: {
    method: 'GET'
    headers: Record<string, string>
  }
) => Promise<FetchResponseLike>

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '')
}

function openAIHint(status?: number): string | undefined {
  if (status === 401) {
    return 'Check the OpenAI API key saved in Settings. The key is missing, invalid, revoked, or not available to this project.'
  }
  if (status === 403) {
    return 'Check project permissions for the configured OpenAI model.'
  }
  if (status === 404) {
    return 'Check the transcription model in Settings. The configured model was not found for this key.'
  }
  return undefined
}

export async function testOpenAIConnection(
  config: OpenAIVoiceConfig,
  fetchImpl: FetchLike = fetch
): Promise<OpenAIConnectionTestResult> {
  const started = Date.now()
  const baseUrl = trimTrailingSlash(config.baseUrl)
  const modelUrl = `${baseUrl}/models/${encodeURIComponent(config.transcriptionModel)}`

  try {
    const response = await fetchImpl(modelUrl, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${config.key}`
      }
    })
    const body = await response.text()

    return {
      ok: response.ok,
      baseUrl,
      realtimeModel: config.realtimeModel,
      transcriptionModel: config.transcriptionModel,
      status: response.status,
      statusText: response.statusText,
      error: response.ok ? undefined : body.slice(0, 240),
      hint: openAIHint(response.status),
      elapsedMs: Date.now() - started
    }
  } catch (error) {
    return {
      ok: false,
      baseUrl,
      realtimeModel: config.realtimeModel,
      transcriptionModel: config.transcriptionModel,
      error: error instanceof Error ? error.message : String(error),
      elapsedMs: Date.now() - started
    }
  }
}

function isTranscriptionModel(id: string): boolean {
  const normalized = id.toLowerCase()
  return normalized.includes('transcribe') || normalized.includes('whisper')
}

function parseModels(body: string): OpenAIModelSummary[] {
  const parsed = JSON.parse(body) as {
    data?: Array<{ id?: string; created?: number; owned_by?: string }>
  }

  return (parsed.data ?? [])
    .filter((model): model is { id: string; created?: number; owned_by?: string } =>
      Boolean(model.id)
    )
    .map((model) => ({
      id: model.id,
      created: model.created,
      ownedBy: model.owned_by,
      isTranscription: isTranscriptionModel(model.id)
    }))
    .sort((a, b) => a.id.localeCompare(b.id))
}

export async function listOpenAIModels(
  config: OpenAIVoiceConfig,
  fetchImpl: FetchLike = fetch
): Promise<OpenAIModelListResult> {
  const started = Date.now()
  const baseUrl = trimTrailingSlash(config.baseUrl)

  try {
    const response = await fetchImpl(`${baseUrl}/models`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${config.key}`
      }
    })
    const body = await response.text()
    const models = response.ok ? parseModels(body) : []

    return {
      ok: response.ok,
      models,
      transcriptionModels: models.filter((model) => model.isTranscription),
      status: response.status,
      statusText: response.statusText,
      error: response.ok ? undefined : body.slice(0, 240),
      hint: openAIHint(response.status),
      elapsedMs: Date.now() - started
    }
  } catch (error) {
    return {
      ok: false,
      models: [],
      transcriptionModels: [],
      error: error instanceof Error ? error.message : String(error),
      elapsedMs: Date.now() - started
    }
  }
}
