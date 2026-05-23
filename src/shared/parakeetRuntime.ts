export interface ParakeetSherpaOnnxRoute {
  status: 'experimental'
  runtime: 'sherpa-onnx'
  usesPaidSdk: false
  requiredArtifacts: string[]
  supportedModelIds: string[]
  audioInput: {
    container: 'wav'
    encoding: 'pcm_s16le'
    sampleRateHz: 16000
    channels: 1
  }
  notes: string[]
  sources: string[]
}

export interface ParakeetRuntimeReadinessInput {
  hasSherpaOnnxBinary?: boolean
  hasModelArtifacts?: boolean
  hasWavPcmConversion?: boolean
}

export interface ParakeetRuntimeReadiness {
  canAttemptRuntime: boolean
  blockers: string[]
}

export const PARAKEET_SHERPA_ONNX_ROUTE: ParakeetSherpaOnnxRoute = {
  status: 'experimental',
  runtime: 'sherpa-onnx',
  usesPaidSdk: false,
  requiredArtifacts: ['encoder.int8.onnx', 'decoder.int8.onnx', 'joiner.int8.onnx', 'tokens.txt'],
  supportedModelIds: ['parakeet-v2', 'parakeet-v3-multilingual'],
  audioInput: {
    container: 'wav',
    encoding: 'pcm_s16le',
    sampleRateHz: 16000,
    channels: 1
  },
  notes: [
    'Use sherpa-onnx binaries instead of the paid Argmax SDK.',
    'Keep Parakeet marked experimental until the app bundles binaries and verifies output quality.',
    'Convert recorder output to 16 kHz mono WAV/PCM before invoking the runtime.'
  ],
  sources: [
    'https://k2-fsa.github.io/sherpa/onnx/',
    'https://github.com/k2-fsa/sherpa-onnx',
    'https://huggingface.co/nvidia/parakeet-tdt-0.6b-v2'
  ]
}

export function parakeetRuntimeReadiness(
  input: ParakeetRuntimeReadinessInput
): ParakeetRuntimeReadiness {
  const blockers: string[] = []
  if (!input.hasSherpaOnnxBinary) blockers.push('sherpa-onnx binary is not bundled')
  if (!input.hasModelArtifacts) blockers.push('Parakeet ONNX artifacts are not downloaded')
  if (!input.hasWavPcmConversion) blockers.push('Recorder audio is not converted to WAV/PCM')

  return {
    canAttemptRuntime: blockers.length === 0,
    blockers
  }
}
