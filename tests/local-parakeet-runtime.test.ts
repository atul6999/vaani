import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { localModelFilePath } from '../src/main/local-model-store'
import { transcribeWithLocalParakeet } from '../src/main/local-parakeet-runtime'

describe('local Parakeet runtime', () => {
  it('extracts downloaded artifacts, builds a sherpa-onnx recognizer, and returns text', async () => {
    const userDataPath = mkdtempSync(join(tmpdir(), 'voice-poc-parakeet-'))
    const archivePath = localModelFilePath(
      userDataPath,
      'parakeet-v2',
      'sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8.tar.bz2'
    )
    writeFileSync(archivePath, 'archive')

    const tarCalls: string[][] = []
    const configs: unknown[] = []

    const result = await transcribeWithLocalParakeet(
      { audio: new ArrayBuffer(4), mimeType: 'audio/wav' },
      {
        userDataPath,
        modelId: 'parakeet-v2',
        workDir: mkdtempSync(join(tmpdir(), 'voice-poc-parakeet-work-')),
        execFile: async (_file, args) => {
          tarCalls.push(args)
          const extractedDir = join(
            userDataPath,
            'models',
            'parakeet-v2',
            'sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8'
          )
          mkdirSync(extractedDir, { recursive: true })
          for (const fileName of [
            'encoder.int8.onnx',
            'decoder.int8.onnx',
            'joiner.int8.onnx',
            'tokens.txt'
          ]) {
            writeFileSync(join(extractedDir, fileName), fileName)
          }
          return { stdout: '', stderr: '' }
        },
        loadSherpaOnnx: () => ({
          OfflineRecognizer: class {
            constructor(config: unknown) {
              configs.push(config)
            }

            createStream(): { acceptWaveform: () => void } {
              return { acceptWaveform: () => undefined }
            }

            decode(): void {
              return undefined
            }

            getResult(): { text: string } {
              return { text: ' hello from parakeet ' }
            }
          },
          readWave: (filename: string, enableExternalBuffer?: boolean) => {
            expect(existsSync(filename)).toBe(true)
            expect(enableExternalBuffer).toBe(false)
            return { sampleRate: 16000, samples: new Float32Array([0, 0.1]) }
          }
        })
      }
    )

    expect(result.transcript).toBe('hello from parakeet')
    expect(tarCalls[0]).toEqual(['-xjf', archivePath, '-C', join(userDataPath, 'models', 'parakeet-v2')])
    expect(configs[0]).toMatchObject({
      featConfig: { sampleRate: 16000, featureDim: 80 },
      modelConfig: {
        modelType: 'nemo_transducer',
        tokens: expect.stringContaining('tokens.txt'),
        transducer: {
          encoder: expect.stringContaining('encoder.int8.onnx'),
          decoder: expect.stringContaining('decoder.int8.onnx'),
          joiner: expect.stringContaining('joiner.int8.onnx')
        }
      }
    })
  })

  it('fails clearly when recorder audio is not WAV/PCM', async () => {
    await expect(
      transcribeWithLocalParakeet(
        { audio: new ArrayBuffer(4), mimeType: 'audio/webm' },
        {
          userDataPath: mkdtempSync(join(tmpdir(), 'voice-poc-parakeet-')),
          modelId: 'parakeet-v2',
          workDir: mkdtempSync(join(tmpdir(), 'voice-poc-parakeet-work-')),
          loadSherpaOnnx: () => {
            throw new Error('unused')
          }
        }
      )
    ).rejects.toThrow('Local Parakeet requires WAV audio')
  })
})
