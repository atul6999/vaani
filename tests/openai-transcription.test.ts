import { describe, expect, test } from 'vitest'
import { transcribeWithOpenAI } from '../src/main/openai-transcription'
import type { OpenAIVoiceConfig } from '../src/shared/config'

const config: OpenAIVoiceConfig = {
  key: 'openai-key',
  baseUrl: 'https://api.openai.com/v1',
  realtimeModel: 'gpt-4o-realtime-preview',
  realtimeVoice: 'alloy',
  transcriptionModel: 'gpt-4o-mini-transcribe',
  language: 'en'
}

describe('transcribeWithOpenAI', () => {
  test('returns plain text from the transcription endpoint', async () => {
    const result = await transcribeWithOpenAI(
      config,
      { audio: new ArrayBuffer(4), mimeType: 'audio/webm' },
      async () => ({
        ok: true,
        status: 200,
        statusText: 'OK',
        text: async () =>
          JSON.stringify({
            text: 'hello from audio',
            usage: {
              type: 'tokens',
              input_tokens: 12,
              output_tokens: 3,
              total_tokens: 15
            }
          })
      })
    )

    expect(result).toEqual({
      transcript: 'hello from audio',
      usage: {
        type: 'tokens',
        input_tokens: 12,
        output_tokens: 3,
        total_tokens: 15
      }
    })
  })

  test('throws a useful error when transcription fails', async () => {
    await expect(
      transcribeWithOpenAI(
        config,
        { audio: new ArrayBuffer(4), mimeType: 'audio/webm' },
        async () => ({
          ok: false,
          status: 401,
          statusText: 'Unauthorized',
          text: async () => 'Invalid API key'
        })
      )
    ).rejects.toThrow('OpenAI transcription failed: 401 Unauthorized')
  })
})
