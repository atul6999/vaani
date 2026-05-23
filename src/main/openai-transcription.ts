import type { OpenAIVoiceConfig } from '../shared/config'
import type {
  AudioTranscriptionRequest,
  AudioTranscriptionResult,
  OpenAITranscriptionUsage
} from '../shared/openai'

interface FetchResponseLike {
  ok: boolean
  status: number
  statusText: string
  text(): Promise<string>
}

type FetchLike = (
  input: string,
  init: {
    method: 'POST'
    headers: Record<string, string>
    body: FormData
  }
) => Promise<FetchResponseLike>

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, '')
}

function fileExtensionForMime(mimeType: string): string {
  if (mimeType.includes('wav')) return 'wav'
  if (mimeType.includes('mp4')) return 'mp4'
  if (mimeType.includes('mpeg')) return 'mp3'
  if (mimeType.includes('webm')) return 'webm'
  return 'webm'
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function numberValue(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function parseUsage(value: unknown): OpenAITranscriptionUsage | undefined {
  if (!isObject(value)) return undefined
  if (value.type === 'duration') {
    return {
      type: 'duration',
      seconds: numberValue(value.seconds)
    }
  }
  if (value.type !== 'tokens') return undefined

  const details = isObject(value.input_token_details) ? value.input_token_details : undefined
  return {
    type: 'tokens',
    input_tokens: numberValue(value.input_tokens),
    input_token_details: details
      ? {
          audio_tokens: numberValue(details.audio_tokens),
          text_tokens: numberValue(details.text_tokens)
        }
      : undefined,
    output_tokens: numberValue(value.output_tokens),
    total_tokens: numberValue(value.total_tokens)
  }
}

function parseTranscriptionResponse(text: string): AudioTranscriptionResult {
  const trimmed = text.trim()
  if (!trimmed) return { transcript: '' }

  try {
    const parsed = JSON.parse(trimmed) as unknown
    if (isObject(parsed) && typeof parsed.text === 'string') {
      return {
        transcript: parsed.text.trim(),
        usage: parseUsage(parsed.usage)
      }
    }
  } catch {
    // Some compatible endpoints may still return plain text.
  }

  return { transcript: trimmed }
}

export async function transcribeWithOpenAI(
  config: OpenAIVoiceConfig,
  request: AudioTranscriptionRequest,
  fetchImpl: FetchLike = fetch
): Promise<AudioTranscriptionResult> {
  const url = `${trimTrailingSlash(config.baseUrl)}/audio/transcriptions`
  const form = new FormData()
  const fileName = `dictation.${fileExtensionForMime(request.mimeType)}`

  form.append('file', new Blob([request.audio], { type: request.mimeType }), fileName)
  form.append('model', config.transcriptionModel)
  form.append('response_format', 'json')
  if (config.language) {
    form.append('language', config.language)
  }

  const response = await fetchImpl(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.key}`
    },
    body: form
  })
  const text = await response.text()

  if (!response.ok) {
    const details = text ? `: ${text.slice(0, 240)}` : ''
    throw new Error(`OpenAI transcription failed: ${response.status} ${response.statusText}${details}`)
  }

  return parseTranscriptionResponse(text)
}
