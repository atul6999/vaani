import { join } from 'node:path'

export function getPreloadScriptPath(mainDir: string): string {
  return join(mainDir, '../preload/preload.cjs')
}
