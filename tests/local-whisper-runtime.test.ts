import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  resolveLocalWhisperRuntimePaths,
  transcribeWithLocalWhisper
} from '../src/main/local-whisper-runtime'

const tempRoots: string[] = []

function tempRoot(): string {
  const root = mkdtempSync(join(tmpdir(), 'voice-poc-whisper-'))
  tempRoots.push(root)
  return root
}

afterEach(() => {
  for (const root of tempRoots.splice(0)) {
    rmSync(root, { recursive: true, force: true })
  }
})

describe('local Whisper runtime', () => {
  it('resolves the local model artifact and whisper.cpp binary path', () => {
    const userDataPath = tempRoot()

    expect(
      resolveLocalWhisperRuntimePaths({
        userDataPath,
        modelId: 'whisper-tiny-en-q5_1',
        artifacts: [{ fileName: 'ggml-tiny.en-q5_1.bin', sourceUrl: 'https://example.test/model' }],
        resourcesPath: join(userDataPath, 'resources'),
        env: { WHISPER_CPP_BINARY_PATH: join(userDataPath, 'whisper-cli') }
      })
    ).toEqual({
      binaryPath: join(userDataPath, 'whisper-cli'),
      modelPath: join(userDataPath, 'models', 'whisper-tiny-en-q5_1', 'ggml-tiny.en-q5_1.bin')
    })
  })

  it('falls back to an installed whisper.cpp binary candidate', () => {
    const userDataPath = tempRoot()
    const binaryPath = join(userDataPath, 'bin', 'whisper-cli')

    expect(
      resolveLocalWhisperRuntimePaths({
        userDataPath,
        modelId: 'whisper-tiny-en-q5_1',
        artifacts: [{ fileName: 'ggml-tiny.en-q5_1.bin', sourceUrl: 'https://example.test/model' }],
        resourcesPath: join(userDataPath, 'resources'),
        env: {},
        binaryCandidates: [binaryPath],
        exists: (path) => path === binaryPath
      }).binaryPath
    ).toBe(binaryPath)
  })

  it('invokes whisper.cpp with local audio and reads the text output', async () => {
    const root = tempRoot()
    const binaryPath = join(root, 'whisper-cli')
    const modelPath = join(root, 'ggml-model.bin')
    const workDir = join(root, 'work')
    writeFileSync(binaryPath, '#!/bin/sh\n')
    writeFileSync(modelPath, 'model')
    const audio = Buffer.from('audio-bytes')
    const calls: Array<{ file: string; args: string[] }> = []

    const result = await transcribeWithLocalWhisper(
      { audio: audio.buffer.slice(audio.byteOffset, audio.byteOffset + audio.byteLength), mimeType: 'audio/wav' },
      {
        binaryPath,
        modelPath,
        workDir,
        language: 'en',
        execFile: async (file, args) => {
          calls.push({ file, args })
          const audioPath = args[args.indexOf('-f') + 1]
          const outputBase = args[args.indexOf('-of') + 1]

          expect(readFileSync(audioPath)).toEqual(audio)
          writeFileSync(`${outputBase}.txt`, ' hello from local whisper \n')
          return { stdout: '', stderr: '' }
        }
      }
    )

    expect(result).toEqual({ transcript: 'hello from local whisper' })
    expect(calls).toHaveLength(1)
    expect(calls[0].file).toBe(binaryPath)
    expect(calls[0].args).toEqual([
      '-m',
      modelPath,
      '-f',
      expect.stringMatching(/dictation-.+\.wav$/),
      '-otxt',
      '-of',
      expect.stringMatching(/dictation-.+$/),
      '-ng',
      '-l',
      'en'
    ])
    expect(existsSync(calls[0].args[3])).toBe(false)
    expect(existsSync(`${calls[0].args[6]}.txt`)).toBe(false)
  })

  it('throws a setup error when the local binary or model is missing', async () => {
    const root = tempRoot()
    const modelPath = join(root, 'ggml-model.bin')
    writeFileSync(modelPath, 'model')

    await expect(
      transcribeWithLocalWhisper(
        { audio: new ArrayBuffer(4), mimeType: 'audio/webm' },
        {
          binaryPath: join(root, 'missing-whisper-cli'),
          modelPath,
          workDir: join(root, 'work')
        }
      )
    ).rejects.toThrow('Local Whisper binary not found')
  })
})
