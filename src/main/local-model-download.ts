import { createHash } from 'node:crypto'
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { createWriteStream, rmSync, renameSync } from 'node:fs'
import { once } from 'node:events'
import { Readable } from 'node:stream'
import type { LocalModelState } from '../shared/localModels'
import type { ModelCatalogEntry, ModelDownloadArtifact } from '../shared/modelCatalog'
import { localModelFilePath, writeLocalModelState } from './local-model-store'

interface DownloadClock {
  now: () => string
}

interface ArtifactResponse {
  ok: boolean
  status: number
  statusText: string
  headers: Record<string, string>
  body: AsyncIterable<Uint8Array> | Iterable<Uint8Array> | null
}

type FetchArtifact = (artifact: ModelDownloadArtifact) => Promise<ArtifactResponse>

export interface DownloadLocalModelOptions {
  userDataPath: string
  model: ModelCatalogEntry
  now?: () => string
  fetchArtifact?: FetchArtifact
  onProgress?: (state: LocalModelState) => void
}

export async function downloadLocalModelArtifacts({
  userDataPath,
  model,
  now = () => new Date().toISOString(),
  fetchArtifact = fetchArtifactFromNetwork,
  onProgress
}: DownloadLocalModelOptions): Promise<LocalModelState> {
  const artifacts = model.artifacts ?? []
  if (artifacts.length === 0) {
    return markFailed(userDataPath, model.id, 'No download artifacts are configured for this model', now)
  }

  let bytesDownloaded = 0
  let bytesTotal = artifacts.reduce((total, artifact) => total + (artifact.bytes ?? 0), 0)
  let lastProgressWriteBytes = -1

  const updateProgress = (force = false): void => {
    if (!force && bytesDownloaded - lastProgressWriteBytes < 1024 * 1024) return
    lastProgressWriteBytes = bytesDownloaded
    const state: LocalModelState = {
      modelId: model.id,
      status: 'downloading',
      bytesDownloaded,
      bytesTotal,
      artifactCount: artifacts.length,
      updatedAt: now()
    }
    writeLocalModelState(userDataPath, state)
    onProgress?.(state)
  }

  updateProgress(true)

  try {
    for (const artifact of artifacts) {
      const finalPath = localModelFilePath(userDataPath, model.id, artifact.fileName)
      const tempPath = `${finalPath}.download`
      rmSync(tempPath, { force: true })

      const response = await fetchArtifact(artifact)
      if (!response.ok) {
        throw new Error(`Download failed with HTTP ${response.status} ${response.statusText}`.trim())
      }

      const contentLength = numericHeader(response.headers, 'content-length')
      if (!artifact.bytes && contentLength) {
        bytesTotal += contentLength
        updateProgress(true)
      }

      const digest = await writeArtifactBody(
        response.body,
        tempPath,
        (chunkLength) => {
          bytesDownloaded += chunkLength
          updateProgress()
        },
        artifact.checksum?.algorithm
      )
      updateProgress(true)

      if (artifact.checksum && digest !== artifact.checksum.value.toLowerCase()) {
        throw new Error(
          `${artifact.fileName} checksum mismatch: expected ${artifact.checksum.value.toLowerCase()}, got ${digest}`
        )
      }

      renameSync(tempPath, finalPath)
    }

    const readyState: LocalModelState = {
      modelId: model.id,
      status: 'ready',
      bytesDownloaded,
      bytesTotal,
      artifactCount: artifacts.length,
      artifactPath: artifacts[0] ? localModelFilePath(userDataPath, model.id, artifacts[0].fileName) : undefined,
      sourceUrl: artifacts[0]?.sourceUrl,
      updatedAt: now()
    }
    writeLocalModelState(userDataPath, readyState)
    return readyState
  } catch (error) {
    for (const artifact of artifacts) {
      const finalPath = localModelFilePath(userDataPath, model.id, artifact.fileName)
      rmSync(finalPath, { force: true })
      rmSync(`${finalPath}.download`, { force: true })
    }
    return markFailed(
      userDataPath,
      model.id,
      error instanceof Error ? error.message : String(error),
      now
    )
  }
}

async function fetchArtifactFromNetwork(artifact: ModelDownloadArtifact): Promise<ArtifactResponse> {
  try {
    const response = await fetch(artifact.sourceUrl)
    const headers: Record<string, string> = {}
    response.headers.forEach((value, key) => {
      headers[key.toLowerCase()] = value
    })

    return {
      ok: response.ok,
      status: response.status,
      statusText: response.statusText,
      headers,
      body: response.body ? Readable.fromWeb(response.body as never) : null
    }
  } catch (error) {
    return fetchArtifactWithCurl(artifact, error)
  }
}

function fetchArtifactWithCurl(
  artifact: ModelDownloadArtifact,
  fetchError: unknown
): ArtifactResponse {
  const child = spawn('curl', [
    '--fail',
    '--location',
    '--silent',
    '--show-error',
    artifact.sourceUrl
  ])
  const stderrChunks: Buffer[] = []
  child.stderr.on('data', (chunk) => {
    stderrChunks.push(Buffer.from(chunk))
  })

  return {
    ok: true,
    status: 200,
    statusText: 'OK',
    headers: {},
    body: curlBody(child, stderrChunks, fetchError)
  }
}

async function* curlBody(
  child: ChildProcessWithoutNullStreams,
  stderrChunks: Buffer[],
  fetchError: unknown
): AsyncIterable<Uint8Array> {
  let spawnError: Error | undefined
  const closePromise = new Promise<number | null>((resolve) => {
    child.once('error', (error) => {
      spawnError = error
    })
    child.once('close', (code) => resolve(code))
  })

  for await (const chunk of child.stdout) {
    yield Buffer.from(chunk)
  }

  const code = await closePromise
  if (spawnError) throw spawnError
  if (code !== 0) {
    const stderr = Buffer.concat(stderrChunks).toString('utf8').trim()
    const fallbackReason = fetchError instanceof Error ? fetchError.message : String(fetchError)
    throw new Error(stderr || fallbackReason || 'curl failed')
  }
}

async function writeArtifactBody(
  body: AsyncIterable<Uint8Array> | Iterable<Uint8Array> | null,
  filePath: string,
  onChunk: (byteLength: number) => void,
  checksumAlgorithm?: 'sha1' | 'sha256'
): Promise<string | undefined> {
  if (!body) {
    throw new Error('Download response did not include a body')
  }

  const stream = createWriteStream(filePath)
  const hash = checksumAlgorithm ? createHash(checksumAlgorithm) : undefined
  try {
    for await (const chunk of body) {
      const buffer = Buffer.from(chunk)
      if (!stream.write(buffer)) {
        await once(stream, 'drain')
      }
      hash?.update(buffer)
      onChunk(buffer.byteLength)
    }
  } finally {
    stream.end()
    await once(stream, 'finish')
  }
  return hash?.digest('hex')
}

function markFailed(
  userDataPath: string,
  modelId: string,
  error: string,
  now: DownloadClock['now']
): LocalModelState {
  const state: LocalModelState = {
    modelId,
    status: 'failed',
    error,
    updatedAt: now()
  }
  writeLocalModelState(userDataPath, state)
  return state
}

function numericHeader(headers: Record<string, string>, name: string): number | undefined {
  const raw = headers[name.toLowerCase()]
  if (!raw) return undefined

  const parsed = Number(raw)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined
}
