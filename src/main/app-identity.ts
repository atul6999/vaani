import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { APP_NAME } from '../shared/brand'

interface AppIdentity {
  getPath(name: 'appData'): string
  setName(name: string): void
  setPath(name: 'userData', path: string): void
}

interface FileSystem {
  mkdirSync(path: string, options: { recursive: true }): void
}

export function appUserDataPath(appDataPath: string): string {
  return join(appDataPath, APP_NAME)
}

export function configureAppIdentity(
  app: AppIdentity,
  fs: FileSystem = { mkdirSync }
): void {
  app.setName(APP_NAME)
  const userDataPath = appUserDataPath(app.getPath('appData'))
  fs.mkdirSync(userDataPath, { recursive: true })
  app.setPath('userData', userDataPath)
}
