import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { formatLogLine, type LogLevel, type LogPayload, type VoiceLogEvent } from '../shared/logging'

export const APP_LOG_PATH = resolve(process.cwd(), 'logs', 'voice-poc.log')

function writeToConsole(level: LogLevel, line: string): void {
  const message = `[voice-poc] ${line}`
  if (level === 'error') {
    console.error(message)
    return
  }
  if (level === 'warn') {
    console.warn(message)
    return
  }
  console.log(message)
}

export function writeAppLog(event: VoiceLogEvent): void {
  const eventWithTimestamp = {
    ...event,
    timestamp: event.timestamp ?? new Date().toISOString()
  }
  const line = formatLogLine(eventWithTimestamp)

  writeToConsole(eventWithTimestamp.level, line)

  try {
    mkdirSync(dirname(APP_LOG_PATH), { recursive: true })
    appendFileSync(APP_LOG_PATH, `${line}\n`, 'utf8')
  } catch (error) {
    console.error('[voice-poc] failed to write app log', error)
  }
}

export function logMain(event: string, details?: LogPayload, level: LogLevel = 'info'): void {
  writeAppLog({ level, source: 'main', event, details })
}

export function readAppLogTail(path = APP_LOG_PATH, maxLines = 120): string[] {
  if (!existsSync(path)) return []
  const lines = readFileSync(path, 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)

  return lines.slice(-Math.max(0, maxLines))
}
