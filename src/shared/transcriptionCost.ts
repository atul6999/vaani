import type { OpenAITranscriptionUsage } from './openai'

export interface TranscriptionPricing {
  inputCostPerMillionTokens: number
  outputCostPerMillionTokens: number
  costPerMinute: number
}

export const DEFAULT_TRANSCRIPTION_PRICING: TranscriptionPricing = {
  inputCostPerMillionTokens: 1.25,
  outputCostPerMillionTokens: 5,
  costPerMinute: 0.003
}

const BUILT_IN_TRANSCRIPTION_PRICING: Record<string, TranscriptionPricing> = {
  'gpt-4o-mini-transcribe': DEFAULT_TRANSCRIPTION_PRICING,
  'gpt-4o-mini-transcribe-2025-03-20': DEFAULT_TRANSCRIPTION_PRICING,
  'gpt-4o-mini-transcribe-2025-12-15': DEFAULT_TRANSCRIPTION_PRICING,
  'gpt-4o-transcribe': {
    inputCostPerMillionTokens: 2.5,
    outputCostPerMillionTokens: 10,
    costPerMinute: 0.006
  },
  'gpt-4o-transcribe-diarize': {
    inputCostPerMillionTokens: 2.5,
    outputCostPerMillionTokens: 10,
    costPerMinute: 0.006
  },
  'whisper-1': {
    inputCostPerMillionTokens: 0,
    outputCostPerMillionTokens: 0,
    costPerMinute: 0.006
  }
}

function finiteNonNegative(value: number | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback
}

export function transcriptionPricingForModel(model: string | undefined): TranscriptionPricing {
  const normalized = model?.trim().toLowerCase()
  if (!normalized) return DEFAULT_TRANSCRIPTION_PRICING
  return BUILT_IN_TRANSCRIPTION_PRICING[normalized] ?? DEFAULT_TRANSCRIPTION_PRICING
}

export function normalizeTranscriptionPricing(
  pricing: Partial<TranscriptionPricing>,
  fallback: TranscriptionPricing = DEFAULT_TRANSCRIPTION_PRICING
): TranscriptionPricing {
  return {
    inputCostPerMillionTokens: finiteNonNegative(
      pricing.inputCostPerMillionTokens,
      fallback.inputCostPerMillionTokens
    ),
    outputCostPerMillionTokens: finiteNonNegative(
      pricing.outputCostPerMillionTokens,
      fallback.outputCostPerMillionTokens
    ),
    costPerMinute: finiteNonNegative(pricing.costPerMinute, fallback.costPerMinute)
  }
}

export function totalTokensFromUsage(usage: OpenAITranscriptionUsage | undefined): number | undefined {
  if (usage?.type !== 'tokens') return undefined
  if (typeof usage.total_tokens === 'number') return usage.total_tokens
  const inputTokens = usage.input_tokens ?? 0
  const outputTokens = usage.output_tokens ?? 0
  const total = inputTokens + outputTokens
  return total > 0 ? total : undefined
}

export function inputTokensFromUsage(usage: OpenAITranscriptionUsage | undefined): number | undefined {
  if (usage?.type !== 'tokens') return undefined
  return typeof usage.input_tokens === 'number' ? usage.input_tokens : undefined
}

export function outputTokensFromUsage(usage: OpenAITranscriptionUsage | undefined): number | undefined {
  if (usage?.type !== 'tokens') return undefined
  return typeof usage.output_tokens === 'number' ? usage.output_tokens : undefined
}

export function durationSecondsFromUsage(usage: OpenAITranscriptionUsage | undefined): number | undefined {
  if (usage?.type !== 'duration') return undefined
  return typeof usage.seconds === 'number' ? usage.seconds : undefined
}

export function calculateTranscriptionCostUsd(
  usage: OpenAITranscriptionUsage | undefined,
  pricing: TranscriptionPricing
): number | undefined {
  if (!usage) return undefined

  if (usage.type === 'duration') {
    if (typeof usage.seconds !== 'number') return undefined
    return (usage.seconds / 60) * pricing.costPerMinute
  }

  const inputTokens = usage.input_tokens ?? usage.total_tokens ?? 0
  const outputTokens = usage.output_tokens ?? 0
  if (inputTokens === 0 && outputTokens === 0) return undefined

  return (
    (inputTokens / 1_000_000) * pricing.inputCostPerMillionTokens +
    (outputTokens / 1_000_000) * pricing.outputCostPerMillionTokens
  )
}
