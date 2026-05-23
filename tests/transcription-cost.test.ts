import { describe, expect, test } from 'vitest'
import {
  calculateTranscriptionCostUsd,
  transcriptionPricingForModel
} from '../src/shared/transcriptionCost'

describe('transcriptionPricingForModel', () => {
  test('returns built-in OpenAI transcription pricing for known models', () => {
    expect(transcriptionPricingForModel('gpt-4o-mini-transcribe')).toMatchObject({
      inputCostPerMillionTokens: 1.25,
      outputCostPerMillionTokens: 5,
      costPerMinute: 0.003
    })
  })
})

describe('calculateTranscriptionCostUsd', () => {
  test('calculates token priced transcription costs', () => {
    expect(
      calculateTranscriptionCostUsd(
        {
          type: 'tokens',
          input_tokens: 1000,
          output_tokens: 500,
          total_tokens: 1500
        },
        {
          inputCostPerMillionTokens: 2.5,
          outputCostPerMillionTokens: 10,
          costPerMinute: 0
        }
      )
    ).toBeCloseTo(0.0075, 6)
  })

  test('calculates duration priced transcription costs', () => {
    expect(
      calculateTranscriptionCostUsd(
        {
          type: 'duration',
          seconds: 90
        },
        {
          inputCostPerMillionTokens: 0,
          outputCostPerMillionTokens: 0,
          costPerMinute: 0.006
        }
      )
    ).toBeCloseTo(0.009, 6)
  })
})
