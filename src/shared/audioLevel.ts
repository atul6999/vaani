const DEFAULT_NOISE_FLOOR = 0.02
const DEFAULT_GAIN = 3.4
const MIN_BAR_LEVEL = 0.12

function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value))
}

export function calculateAudioLevel(
  samples: Uint8Array,
  options: { noiseFloor?: number; gain?: number } = {}
): number {
  if (samples.length === 0) return 0

  let sumSquares = 0
  for (const sample of samples) {
    const centered = (sample - 128) / 128
    sumSquares += centered * centered
  }

  const rms = Math.sqrt(sumSquares / samples.length)
  const noiseFloor = options.noiseFloor ?? DEFAULT_NOISE_FLOOR
  const gain = options.gain ?? DEFAULT_GAIN

  return clamp((rms - noiseFloor) * gain)
}

export function createLevelBars(level: number, barCount = 5): number[] {
  const safeLevel = clamp(level)
  const center = (barCount - 1) / 2

  return Array.from({ length: barCount }, (_, index) => {
    const distance = Math.abs(index - center) / Math.max(center, 1)
    const weight = distance === 0 ? 1.4 : 0.6 + (1 - distance) * 0.986
    return Number(Math.max(MIN_BAR_LEVEL, clamp(safeLevel * weight)).toFixed(2))
  })
}
