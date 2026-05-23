import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, sep, win32 } from 'node:path'
import type { LocalModelState, LocalModelStatus } from '../shared/localModels'
import type { ModelChecksumAlgorithm } from '../shared/modelCatalog'

export type { LocalModelState, LocalModelStatus }

interface LocalModelStoreClock {
  now: () => string
}

export function localModelsDir(userDataPath: string): string {
  return join(userDataPath, 'models')
}

export function localModelStatePath(userDataPath: string): string {
  return join(localModelsDir(userDataPath), 'model-state.json')
}

export function readLocalModelStates(userDataPath: string): LocalModelState[] {
  const statePath = localModelStatePath(userDataPath)
  if (!existsSync(statePath)) return []

  try {
    const parsed = JSON.parse(readFileSync(statePath, 'utf8')) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isLocalModelState)
  } catch {
    return []
  }
}

export function writeLocalModelState(
  userDataPath: string,
  state: LocalModelState
): LocalModelState[] {
  const modelDir = localModelsDir(userDataPath)
  mkdirSync(modelDir, { recursive: true })

  const states = readLocalModelStates(userDataPath)
  const existingIndex = states.findIndex((entry) => entry.modelId === state.modelId)
  if (existingIndex >= 0) {
    states[existingIndex] = state
  } else {
    states.push(state)
  }

  writeFileSync(localModelStatePath(userDataPath), `${JSON.stringify(states, null, 2)}\n`)
  return states
}

export function localModelFilePath(
  userDataPath: string,
  modelId: string,
  fileName: string
): string {
  assertSafePathSegment(modelId, 'model id')
  assertSafePathSegment(fileName, 'file name')

  const directory = join(localModelsDir(userDataPath), modelId)
  mkdirSync(directory, { recursive: true })
  return join(directory, fileName)
}

export function updateLocalModelDownloadProgress(
  userDataPath: string,
  modelId: string,
  bytesDownloaded: number,
  bytesTotal: number,
  clock: LocalModelStoreClock = { now: () => new Date().toISOString() }
): LocalModelState {
  const state: LocalModelState = {
    modelId,
    status: 'downloading',
    bytesDownloaded,
    bytesTotal,
    updatedAt: clock.now()
  }

  writeLocalModelState(userDataPath, state)
  return state
}

export function verifyLocalModelChecksum(
  filePath: string,
  expectedChecksum: string,
  algorithm: ModelChecksumAlgorithm = 'sha256'
): boolean {
  if (!existsSync(filePath)) return false

  const digest = createHash(algorithm).update(readFileSync(filePath)).digest('hex')
  return digest === expectedChecksum.toLowerCase()
}

export function removeLocalModel(
  userDataPath: string,
  modelId: string,
  clock: LocalModelStoreClock = { now: () => new Date().toISOString() }
): LocalModelState {
  assertSafePathSegment(modelId, 'model id')
  rmSync(join(localModelsDir(userDataPath), modelId), { recursive: true, force: true })

  const state: LocalModelState = {
    modelId,
    status: 'not_downloaded',
    updatedAt: clock.now()
  }
  writeLocalModelState(userDataPath, state)
  return state
}

function assertSafePathSegment(value: string, label: 'model id' | 'file name'): void {
  if (
    value.length === 0 ||
    value === '.' ||
    value === '..' ||
    value.includes('..') ||
    value.includes(sep) ||
    value.includes(win32.sep)
  ) {
    throw new Error(`${label} contains unsafe path characters`)
  }
}

function isLocalModelState(value: unknown): value is LocalModelState {
  if (!value || typeof value !== 'object') return false

  const candidate = value as Partial<LocalModelState>
  return (
    typeof candidate.modelId === 'string' &&
    isLocalModelStatus(candidate.status) &&
    typeof candidate.updatedAt === 'string'
  )
}

function isLocalModelStatus(value: unknown): value is LocalModelStatus {
  return (
    value === 'not_downloaded' ||
    value === 'downloading' ||
    value === 'ready' ||
    value === 'failed'
  )
}
