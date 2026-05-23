import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { promisify } from 'node:util'
import type { ModelDownloadArtifact } from '../shared/modelCatalog'
import type {
  AudioTranscriptionRequest,
  AudioTranscriptionResult
} from '../shared/openai'
import { localModelFilePath } from './local-model-store'

interface ExecFileResult {
  stdout: string
  stderr: string
}

type ExecFileLike = (file: string, args: string[]) => Promise<ExecFileResult>

interface LocalWhisperOptions {
  binaryPath: string
  modelPath: string
  workDir: string
  language?: string
  useGpu?: boolean
  execFile?: ExecFileLike
}

interface LocalWhisperRuntimePathOptions {
  userDataPath: string
  modelId: string
  artifacts: ModelDownloadArtifact[]
  resourcesPath?: string
  env?: Record<string, string | undefined>
  binaryCandidates?: string[]
  exists?: (path: string) => boolean
}

const execFileAsync = promisify(execFile) as ExecFileLike

export function resolveLocalWhisperRuntimePaths({
  userDataPath,
  modelId,
  artifacts,
  resourcesPath = process.resourcesPath,
  env = process.env,
  binaryCandidates,
  exists = existsSync
}: LocalWhisperRuntimePathOptions): { binaryPath: string; modelPath: string } {
  const modelArtifact = artifacts[0]
  if (!modelArtifact) {
    throw new Error('Local Whisper model artifact is not configured')
  }
  const envBinaryPath = env.WHISPER_CPP_BINARY_PATH?.trim()
  const candidates = binaryCandidates ?? localWhisperBinaryCandidates(resourcesPath)
  const binaryPath = envBinaryPath || candidates.find((candidate) => exists(candidate)) || candidates[0]

  return {
    binaryPath,
    modelPath: localModelFilePath(userDataPath, modelId, modelArtifact.fileName)
  }
}

function localWhisperBinaryCandidates(resourcesPath: string): string[] {
  const binaryName = process.platform === 'win32' ? 'whisper-cli.exe' : 'whisper-cli'
  return [
    join(resourcesPath, 'whisper.cpp', binaryName),
    '/opt/homebrew/bin/whisper-cli',
    '/usr/local/bin/whisper-cli',
    '/opt/homebrew/bin/whisper-cpp',
    '/usr/local/bin/whisper-cpp'
  ]
}

export async function transcribeWithLocalWhisper(
  request: AudioTranscriptionRequest,
  options: LocalWhisperOptions
): Promise<AudioTranscriptionResult> {
  if (!existsSync(options.binaryPath)) {
    throw new Error('Local Whisper binary not found')
  }
  if (!existsSync(options.modelPath)) {
    throw new Error('Local Whisper model not found')
  }

  mkdirSync(options.workDir, { recursive: true })
  const id = `dictation-${randomUUID()}`
  const audioPath = join(options.workDir, `${id}.${fileExtensionForMime(request.mimeType)}`)
  const outputBase = join(options.workDir, id)
  const outputTextPath = `${outputBase}.txt`
  const execFileImpl = options.execFile ?? execFileAsync

  try {
    writeFileSync(audioPath, Buffer.from(request.audio))
    const args = [
      '-m',
      options.modelPath,
      '-f',
      audioPath,
      '-otxt',
      '-of',
      outputBase,
      ...(options.useGpu ? [] : ['-ng']),
      '-l',
      options.language?.trim() || 'auto'
    ]
    const result = await execFileImpl(options.binaryPath, args)
    const transcript = existsSync(outputTextPath)
      ? readFileSync(outputTextPath, 'utf8').trim()
      : result.stdout.trim()

    if (!transcript) {
      throw new Error('Local Whisper produced no transcript')
    }

    return { transcript }
  } finally {
    rmSync(audioPath, { force: true })
    rmSync(outputTextPath, { force: true })
  }
}

function fileExtensionForMime(mimeType: string): string {
  if (mimeType.includes('wav')) return 'wav'
  if (mimeType.includes('mp4')) return 'mp4'
  if (mimeType.includes('mpeg')) return 'mp3'
  if (mimeType.includes('webm')) return 'webm'
  return 'webm'
}
