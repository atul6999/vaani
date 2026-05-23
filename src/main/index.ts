import { execFile } from 'node:child_process'
import { join } from 'node:path'
import { promisify } from 'node:util'
import {
  app,
  BrowserWindow,
  Menu,
  Tray,
  clipboard,
  globalShortcut,
  nativeImage,
  screen,
  shell,
  systemPreferences
} from 'electron'
import { uIOhook, UiohookKey } from 'uiohook-napi'
import { APP_NAME } from '../shared/brand'
import { DICTATION_EVENTS } from '../shared/ipcChannels'
import {
  activeModeShortcut,
  shortcutMainKey,
  type ShortcutConfig
} from '../shared/shortcut'
import { configureAppIdentity } from './app-identity'
import { logMain } from './app-log'
import { registerVoiceIpc } from './ipc'
import { getPreloadScriptPath } from './paths'
import { createRecordingStateMachine } from './recording-state'
import { getDictationModes } from './settings-store'

const execFileAsync = promisify(execFile)
const HOLD_THRESHOLD_MS = 300

let tray: Tray | null = null
let settingsWindow: BrowserWindow | null = null
let overlayWindow: BrowserWindow | null = null
let hookStarted = false
let shortcutsRegistered = false
let registeredShortcut: ShortcutConfig | null = null

configureAppIdentity(app)

const recordingState = createRecordingStateMachine({ holdThresholdMs: HOLD_THRESHOLD_MS })
const hasSingleInstanceLock = app.requestSingleInstanceLock()

function rendererUrl(view: 'settings' | 'overlay'): string {
  const devUrl = process.env.ELECTRON_RENDERER_URL
  if (devUrl) {
    return `${devUrl}?view=${view}`
  }
  return `file://${join(__dirname, '../renderer/index.html')}?view=${view}`
}

function createTrayIcon(): Electron.NativeImage {
  const icon = nativeImage.createFromDataURL(
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABIAAAASCAYAAABWzo5XAAAAAXNSR0IArs4c6QAAAJRJREFUOE9jZKAQMFKon2HUAAYGBob/DAwM/0n1//9/DqgYxv///2f4//8/AwPDf1J9GJ8ZGBiYPhOLYmBgYGBkYkGjGJ8ZGBi4gGwGJsb/AwMDI6mGyD8DAwMDA4vkP1AMoCqGmQwMDAyMTNwMcjAwMDAwMv4n1QAxMDAw/GdgYODkYpBqAADr2xikb98N6AAAAABJRU5ErkJggg=='
  )
  return icon.resize({ width: 18, height: 18 })
}

function logStartup(message: string): void {
  logMain('app.startup', { message })
}

function loadWindow(window: BrowserWindow, view: 'settings' | 'overlay'): void {
  const url = rendererUrl(view)
  logStartup(`loading ${view} window: ${url}`)
  void window.loadURL(url).catch((error) => {
    console.error(`[voice-poc] failed to load ${view} window`, error)
  })
}

function createSettingsWindow(): BrowserWindow {
  logStartup(`creating settings window with preload ${getPreloadScriptPath(__dirname)}`)
  const win = new BrowserWindow({
    width: 980,
    height: 720,
    minWidth: 820,
    minHeight: 640,
    center: true,
    show: false,
    title: APP_NAME,
    webPreferences: {
      preload: getPreloadScriptPath(__dirname),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  loadWindow(win, 'settings')
  win.webContents.on('did-finish-load', () => {
    logStartup('settings window loaded')
  })
  win.webContents.on('did-fail-load', (_event, code, description) => {
    console.error(`[voice-poc] settings window failed to load: ${code} ${description}`)
  })
  win.on('closed', () => {
    settingsWindow = null
  })
  return win
}

function showSettingsWindow(): void {
  const win = ensureSettingsWindow()
  if (win.isMinimized()) {
    win.restore()
  }
  win.show()
  win.moveTop()
  win.focus()
  if (process.platform === 'darwin') {
    app.focus({ steal: true })
  }
}

function createOverlayWindow(): BrowserWindow {
  logStartup(`creating overlay window with preload ${getPreloadScriptPath(__dirname)}`)
  const display = screen.getPrimaryDisplay()
  const width = 420
  const height = 86
  const win = new BrowserWindow({
    width,
    height,
    x: Math.round(display.workArea.x + (display.workArea.width - width) / 2),
    y: display.workArea.y + 28,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    focusable: false,
    show: false,
    webPreferences: {
      preload: getPreloadScriptPath(__dirname),
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })
  win.setAlwaysOnTop(true, 'floating')
  loadWindow(win, 'overlay')
  win.webContents.on('did-finish-load', () => {
    logStartup('overlay window loaded')
  })
  win.webContents.on('did-fail-load', (_event, code, description) => {
    console.error(`[voice-poc] overlay window failed to load: ${code} ${description}`)
  })
  win.on('closed', () => {
    overlayWindow = null
  })
  return win
}

function ensureSettingsWindow(): BrowserWindow {
  settingsWindow ??= createSettingsWindow()
  return settingsWindow
}

function ensureOverlayWindow(): BrowserWindow {
  overlayWindow ??= createOverlayWindow()
  return overlayWindow
}

function sendOverlay(channel: (typeof DICTATION_EVENTS)[keyof typeof DICTATION_EVENTS]): void {
  const win = ensureOverlayWindow()
  if (!win.isVisible()) {
    win.showInactive()
  }
  logMain('overlay.message.sent', { channel })
  win.webContents.send(channel)
}

function startRecording(): void {
  logMain('dictation.start.requested')
  sendOverlay(DICTATION_EVENTS.start)
  globalShortcut.register('Escape', cancelRecording)
}

function stopRecording(): void {
  logMain('dictation.stop.requested')
  sendOverlay(DICTATION_EVENTS.stop)
  globalShortcut.unregister('Escape')
}

function cancelRecording(): void {
  const result = recordingState.cancel()
  if (result.action === 'cancel') {
    sendOverlay(DICTATION_EVENTS.cancel)
  }
  globalShortcut.unregister('Escape')
}

function handleRecordPress(): void {
  const result = recordingState.press()
  logMain('hotkey.press', { action: result.action, state: recordingState.snapshot() })
  if (result.action === 'start') {
    startRecording()
  }
  if (result.action === 'stop') {
    stopRecording()
  }
}

function handleRecordRelease(): void {
  const result = recordingState.release()
  logMain('hotkey.release', { action: result.action, state: recordingState.snapshot() })
  if (result.action === 'stop') {
    stopRecording()
  }
}

function createTray(): void {
  logStartup('creating tray')
  tray = new Tray(createTrayIcon())
  tray.setToolTip(APP_NAME)
  if (process.platform === 'darwin') {
    tray.setTitle(APP_NAME)
  }
  tray.setContextMenu(
    Menu.buildFromTemplate([
      {
        label: 'Open Settings',
        click: showSettingsWindow
      },
      {
        label: 'Start / Stop Dictation',
        click: handleRecordPress
      },
      { type: 'separator' },
      {
        label: 'Quit',
        click: () => app.quit()
      }
    ])
  )
  tray.on('click', showSettingsWindow)
}

function registerShortcuts(): void {
  if (shortcutsRegistered) {
    logMain('shortcut.register.skipped', { reason: 'already_registered' })
    return
  }

  const shortcut = activeModeShortcut(getDictationModes())
  const releaseKeycode = uiohookKeycodeForShortcut(shortcut.label)
  shortcutsRegistered = true
  registeredShortcut = shortcut
  logStartup(`registering ${shortcut.label} shortcut`)
  const registered = globalShortcut.register(shortcut.accelerator, handleRecordPress)
  logMain('shortcut.registered', {
    accelerator: shortcut.accelerator,
    label: shortcut.label,
    releaseKeycode,
    registered
  })

  if (process.platform !== 'darwin' || systemPreferences.isTrustedAccessibilityClient(false)) {
    try {
      uIOhook.removeAllListeners('keyup')
      uIOhook.on('keyup', (event) => {
        if (event.keycode === releaseKeycode) {
          handleRecordRelease()
        }
      })
      uIOhook.start()
      hookStarted = true
      logMain('keyup.hook.started')
    } catch {
      hookStarted = false
      logMain('keyup.hook.failed', undefined, 'warn')
    }
  } else {
    logMain('keyup.hook.skipped', { reason: 'accessibility_not_trusted' }, 'warn')
  }
}

function unregisterShortcuts(): void {
  const shortcut = registeredShortcut
  shortcutsRegistered = false
  registeredShortcut = null
  globalShortcut.unregisterAll()
  uIOhook.removeAllListeners('keyup')
  if (shortcut) {
    logMain('shortcut.unregistered', {
      accelerator: shortcut.accelerator,
      label: shortcut.label
    })
  }
  if (hookStarted) {
    try {
      uIOhook.stop()
    } catch {
      // The native hook can already be stopped during shutdown.
    }
    hookStarted = false
  }
}

function refreshShortcuts(): void {
  unregisterShortcuts()
  registerShortcuts()
}

function uiohookKeycodeForShortcut(shortcutLabel: string): number {
  const mainKey = shortcutMainKey(shortcutLabel)
  if (!mainKey) return UiohookKey.Space

  const uiohookKeyName = uiohookKeyNameForShortcutMainKey(mainKey)
  return (UiohookKey as Record<string, number>)[uiohookKeyName] ?? UiohookKey.Space
}

function uiohookKeyNameForShortcutMainKey(mainKey: string): string {
  if (mainKey === 'Left' || mainKey === 'Right' || mainKey === 'Up' || mainKey === 'Down') {
    return `Arrow${mainKey}`
  }
  return mainKey.length === 1 ? mainKey.toUpperCase() : mainKey
}

async function sendPasteKeystroke(): Promise<void> {
  if (process.platform !== 'darwin') {
    throw new Error('Direct paste is currently implemented for macOS only')
  }

  await execFileAsync('/usr/bin/osascript', [
    '-e',
    'tell application "System Events" to keystroke "v" using command down'
  ])
}

function currentMicrophoneStatus(): string {
  return process.platform === 'darwin'
    ? systemPreferences.getMediaAccessStatus('microphone')
    : 'unknown'
}

function currentAccessibilityTrusted(prompt = false): boolean {
  return process.platform === 'darwin'
    ? systemPreferences.isTrustedAccessibilityClient(prompt)
    : false
}

function requestMicrophonePermission(): Promise<boolean> {
  if (process.platform !== 'darwin') return Promise.resolve(false)
  return systemPreferences.askForMediaAccess('microphone')
}

async function openAccessibilitySettings(): Promise<void> {
    currentAccessibilityTrusted(true)
    await shell.openExternal(
      'x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility'
    )
}

function setLaunchAtLogin(enabled: boolean): boolean {
  app.setLoginItemSettings({ openAtLogin: enabled })
  return app.getLoginItemSettings().openAtLogin
}

function registerIpc(): void {
  registerVoiceIpc({
    clipboard,
    env: process.env,
    getLaunchAtLogin: () => app.getLoginItemSettings().openAtLogin,
    getResourcesPath: () => process.resourcesPath,
    getUserDataPath: () => app.getPath('userData'),
    hideOverlay: () => overlayWindow?.hide(),
    openAccessibilitySettings,
    recordingState,
    registerShortcuts,
    requestMicrophonePermission,
    sendPasteKeystroke,
    setLaunchAtLogin,
    stopRecording,
    accessibilityTrusted: currentAccessibilityTrusted,
    microphoneStatus: currentMicrophoneStatus,
    unregisterShortcuts,
    refreshShortcuts
  })
}

if (!hasSingleInstanceLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    logMain('app.second_instance.focused')
    showSettingsWindow()
  })

  app.whenReady().then(() => {
    logStartup('app ready')
    if (process.platform === 'darwin' && app.dock) {
      app.dock.show()
    }
    createTray()
    registerIpc()
    ensureOverlayWindow()
    showSettingsWindow()
    registerShortcuts()
    logStartup('startup complete')
  }).catch((error) => {
    console.error('[voice-poc] startup failed', error)
  })
}

app.on('will-quit', unregisterShortcuts)

app.on('window-all-closed', () => {
  // Keep the utility alive from the menu bar until the user explicitly quits.
})
