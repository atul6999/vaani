import { describe, expect, test } from 'vitest'
import { listOpenAIModels, testOpenAIConnection } from '../src/main/openai-connection'
import type { OpenAIVoiceConfig } from '../src/shared/config'

const config: OpenAIVoiceConfig = {
  key: 'openai-key',
  baseUrl: 'https://api.openai.com/v1',
  realtimeModel: 'gpt-4o-realtime-preview',
  realtimeVoice: 'alloy',
  transcriptionModel: 'gpt-4o-mini-transcribe',
  language: 'en'
}

describe('testOpenAIConnection', () => {
  test('checks the selected transcription model', async () => {
    let requestedUrl = ''
    const result = await testOpenAIConnection(config, async (url) => {
      requestedUrl = url
      return {
      ok: true,
      status: 200,
      statusText: 'OK',
      text: async () => '{}'
      }
    })

    expect(result).toMatchObject({
      ok: true,
      baseUrl: 'https://api.openai.com/v1',
      transcriptionModel: 'gpt-4o-mini-transcribe',
      status: 200
    })
    expect(requestedUrl).toBe('https://api.openai.com/v1/models/gpt-4o-mini-transcribe')
  })

  test('returns a useful hint when authentication fails', async () => {
    const result = await testOpenAIConnection(config, async () => ({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
      text: async () => 'Invalid API key'
    }))

    expect(result).toMatchObject({
      ok: false,
      status: 401
    })
    expect(result.hint).toContain('OpenAI API key')
  })
})

describe('listOpenAIModels', () => {
  test('marks transcription-capable model names', async () => {
    const result = await listOpenAIModels(config, async () => ({
      ok: true,
      status: 200,
      statusText: 'OK',
      text: async () =>
        JSON.stringify({
          data: [
            { id: 'gpt-4o-mini-transcribe', created: 1, owned_by: 'openai' },
            { id: 'gpt-4o-realtime-preview', created: 2, owned_by: 'openai' },
            { id: 'whisper-1', created: 3, owned_by: 'openai' }
          ]
        })
    }))

    expect(result.ok).toBe(true)
    expect(result.transcriptionModels.map((model) => model.id)).toEqual([
      'gpt-4o-mini-transcribe',
      'whisper-1'
    ])
  })
})
