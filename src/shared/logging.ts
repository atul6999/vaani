export type LogLevel = 'debug' | 'info' | 'warn' | 'error'
export type LogSource = 'main' | 'renderer'
export type LogPayload = Record<string, unknown>

export interface VoiceLogEvent {
  timestamp?: string
  level: LogLevel
  source: LogSource
  event: string
  details?: LogPayload
}

const REDACTED = '[redacted]'
const SENSITIVE_KEYS = new Set(['key', 'speechkey', 'secret', 'token', 'password', 'text'])

function isSensitiveKey(key: string): boolean {
  const normalized = key.toLowerCase()
  if (SENSITIVE_KEYS.has(normalized)) return true
  if (normalized === 'rawtext') return true
  return normalized === 'transcript' || normalized === 'transcripttext'
}

function isPlainObject(value: unknown): value is LogPayload {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function sanitizeValue(key: string, value: unknown): unknown {
  if (isSensitiveKey(key)) {
    return REDACTED
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue('', item))
  }

  if (isPlainObject(value)) {
    return sanitizeLogPayload(value)
  }

  return value
}

export function sanitizeLogPayload(payload: LogPayload): LogPayload {
  return Object.fromEntries(
    Object.entries(payload).map(([key, value]) => [key, sanitizeValue(key, value)])
  )
}

export function formatLogLine(event: VoiceLogEvent): string {
  const timestamp = event.timestamp ?? new Date().toISOString()
  const details = JSON.stringify(sanitizeLogPayload(event.details ?? {}))
  return `${timestamp} ${event.level.toUpperCase()} ${event.source} ${event.event} ${details}`
}
