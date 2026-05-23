import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const packageJsonPath = join(repoRoot, 'package.json')
const packageLockPath = join(repoRoot, 'package-lock.json')
const releaseDir = join(repoRoot, 'release')
const appSupportDir = join(homedir(), 'Library', 'Application Support')

const args = process.argv.slice(2)
const bump = argValue('--bump') ?? 'patch'
const shouldResetAppData = !args.includes('--keep-app-data')
const shouldCleanRelease = !args.includes('--keep-release')

const packageJson = readJson(packageJsonPath)
const nextVersion = bump === 'none' ? packageJson.version : bumpVersion(packageJson.version, bump)

if (nextVersion !== packageJson.version) {
  packageJson.version = nextVersion
  writeJson(packageJsonPath, packageJson)
  syncPackageLockVersion(nextVersion)
  console.log(`release version bumped to ${nextVersion}`)
} else {
  console.log(`release version kept at ${nextVersion}`)
}

if (shouldCleanRelease) {
  rmSync(releaseDir, { recursive: true, force: true })
  console.log('release output cleared')
}

if (shouldResetAppData) {
  for (const appDataName of appDataNames(packageJson)) {
    const userDataPath = safeAppSupportPath(appDataName)
    rmSync(userDataPath, { recursive: true, force: true })
    console.log(`app data cleared: ${userDataPath}`)
  }
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function writeJson(path, value) {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, 'utf8')
}

function syncPackageLockVersion(version) {
  if (!existsSync(packageLockPath)) return

  const packageLock = readJson(packageLockPath)
  packageLock.version = version
  if (packageLock.packages?.['']) {
    packageLock.packages[''].version = version
  }
  writeJson(packageLockPath, packageLock)
}

function appDataNames(packageJson) {
  return Array.from(
    new Set([packageJson.name, packageJson.build?.productName].filter(Boolean))
  )
}

function safeAppSupportPath(appDataName) {
  const userDataPath = resolve(appSupportDir, appDataName)
  const appSupportRoot = resolve(appSupportDir)
  if (!userDataPath.startsWith(`${appSupportRoot}${sep}`)) {
    throw new Error(`Refusing to clear path outside Application Support: ${userDataPath}`)
  }
  return userDataPath
}

function argValue(name) {
  const prefix = `${name}=`
  return args.find((arg) => arg.startsWith(prefix))?.slice(prefix.length)
}

function bumpVersion(version, bump) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version)
  if (!match) {
    throw new Error(`Expected package version to be x.y.z, got ${version}`)
  }

  const [, major, minor, patch] = match.map(Number)
  switch (bump) {
    case 'major':
      return `${major + 1}.0.0`
    case 'minor':
      return `${major}.${minor + 1}.0`
    case 'patch':
      return `${major}.${minor}.${patch + 1}`
    default:
      throw new Error(`Unsupported version bump: ${bump}`)
  }
}
