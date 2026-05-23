import { describe, expect, it } from 'vitest'
import {
  PARAKEET_SHERPA_ONNX_ROUTE,
  parakeetRuntimeReadiness
} from '../src/shared/parakeetRuntime'

describe('Parakeet runtime feasibility', () => {
  it('keeps the Parakeet route experimental and off the paid Argmax SDK', () => {
    expect(PARAKEET_SHERPA_ONNX_ROUTE).toMatchObject({
      status: 'experimental',
      runtime: 'sherpa-onnx',
      usesPaidSdk: false
    })
  })

  it('documents the required sherpa-onnx model artifacts', () => {
    expect(PARAKEET_SHERPA_ONNX_ROUTE.requiredArtifacts).toEqual([
      'encoder.int8.onnx',
      'decoder.int8.onnx',
      'joiner.int8.onnx',
      'tokens.txt'
    ])
  })

  it('blocks activation until binary, model artifacts, and wav conversion are ready', () => {
    expect(parakeetRuntimeReadiness({}).canAttemptRuntime).toBe(false)
    expect(
      parakeetRuntimeReadiness({
        hasSherpaOnnxBinary: true,
        hasModelArtifacts: true,
        hasWavPcmConversion: true
      })
    ).toEqual({ canAttemptRuntime: true, blockers: [] })
  })
})
