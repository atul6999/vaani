import { describe, expect, it } from 'vitest'
import { encodeMonoPcm16Wav } from '../src/shared/wav'

describe('WAV encoding', () => {
  it('encodes mono Float32 samples as 16-bit PCM WAV', () => {
    const wav = encodeMonoPcm16Wav([new Float32Array([-1, 0, 1])], 16000)
    const view = new DataView(wav)
    const ascii = (offset: number, length: number): string =>
      String.fromCharCode(...new Uint8Array(wav, offset, length))

    expect(ascii(0, 4)).toBe('RIFF')
    expect(ascii(8, 4)).toBe('WAVE')
    expect(ascii(12, 4)).toBe('fmt ')
    expect(ascii(36, 4)).toBe('data')
    expect(view.getUint16(20, true)).toBe(1)
    expect(view.getUint16(22, true)).toBe(1)
    expect(view.getUint32(24, true)).toBe(16000)
    expect(view.getUint16(34, true)).toBe(16)
    expect(view.getUint32(40, true)).toBe(6)
    expect(view.getInt16(44, true)).toBe(-32768)
    expect(view.getInt16(46, true)).toBe(0)
    expect(view.getInt16(48, true)).toBe(32767)
  })
})
