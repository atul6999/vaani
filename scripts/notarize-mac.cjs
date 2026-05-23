const path = require('node:path')

function credentialsFromEnv() {
  const keychainProfile = process.env.APPLE_NOTARIZE_KEYCHAIN_PROFILE || process.env.APPLE_KEYCHAIN_PROFILE
  const keychain = process.env.APPLE_NOTARIZE_KEYCHAIN || process.env.APPLE_KEYCHAIN

  if (keychainProfile) {
    return {
      keychainProfile,
      ...(keychain ? { keychain } : {})
    }
  }

  if (process.env.APPLE_API_KEY && process.env.APPLE_API_KEY_ID && process.env.APPLE_API_ISSUER) {
    return {
      appleApiKey: process.env.APPLE_API_KEY,
      appleApiKeyId: process.env.APPLE_API_KEY_ID,
      appleApiIssuer: process.env.APPLE_API_ISSUER
    }
  }

  if (process.env.APPLE_ID && process.env.APPLE_APP_SPECIFIC_PASSWORD && process.env.APPLE_TEAM_ID) {
    return {
      appleId: process.env.APPLE_ID,
      appleIdPassword: process.env.APPLE_APP_SPECIFIC_PASSWORD,
      teamId: process.env.APPLE_TEAM_ID
    }
  }

  return null
}

async function notarizeApp(appPath) {
  if (process.platform !== 'darwin') {
    console.log('[notarize] skipped: notarization only runs on macOS')
    return
  }

  if (process.env.NOTARIZE !== 'true') {
    console.log('[notarize] skipped: set NOTARIZE=true for signed release notarization')
    return
  }

  const credentials = credentialsFromEnv()
  if (!credentials) {
    console.log(
      '[notarize] skipped: provide Apple notarization credentials via keychain profile, API key, or Apple ID env vars'
    )
    return
  }

  const { notarize } = await import('@electron/notarize')

  console.log(`[notarize] submitting ${appPath}`)
  await notarize({
    appPath,
    ...credentials
  })
  console.log('[notarize] completed')
}

module.exports = async function notarizeAfterSign(context) {
  if (context.electronPlatformName !== 'darwin') return

  const appName = context.packager.appInfo.productFilename
  const appPath = path.join(context.appOutDir, `${appName}.app`)
  await notarizeApp(appPath)
}

if (require.main === module) {
  const appPath = process.argv[2]
  if (!appPath) {
    console.error('Usage: node scripts/notarize-mac.cjs <path-to-app>')
    process.exit(1)
  }

  notarizeApp(path.resolve(appPath)).catch((error) => {
    console.error(error)
    process.exit(1)
  })
}
