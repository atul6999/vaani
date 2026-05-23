import { contextBridge, ipcRenderer } from 'electron'
import { DICTATION_EVENTS, IPC_CHANNELS } from '../shared/ipcChannels'
import type { VoicePocApi } from '../shared/ipc'

const api: VoicePocApi = {
  getSetupStatus: () => ipcRenderer.invoke(IPC_CHANNELS.getSetupStatus),
  getOpenAISettings: () => ipcRenderer.invoke(IPC_CHANNELS.getOpenAISettings),
  saveOpenAISettings: (update) => ipcRenderer.invoke(IPC_CHANNELS.saveOpenAISettings, update),
  getDictationPreferences: () => ipcRenderer.invoke(IPC_CHANNELS.getDictationPreferences),
  saveDictationPreferences: (update) =>
    ipcRenderer.invoke(IPC_CHANNELS.saveDictationPreferences, update),
  getDictationModes: () => ipcRenderer.invoke(IPC_CHANNELS.getDictationModes),
  saveDefaultDictationMode: (update) =>
    ipcRenderer.invoke(IPC_CHANNELS.saveDefaultDictationMode, update),
  getOnboardingState: () => ipcRenderer.invoke(IPC_CHANNELS.getOnboardingState),
  saveOnboardingState: (update) => ipcRenderer.invoke(IPC_CHANNELS.saveOnboardingState, update),
  getVocabularySettings: () => ipcRenderer.invoke(IPC_CHANNELS.getVocabularySettings),
  saveVocabularySettings: (update) => ipcRenderer.invoke(IPC_CHANNELS.saveVocabularySettings, update),
  testOpenAIConnection: () => ipcRenderer.invoke(IPC_CHANNELS.testOpenAIConnection),
  listOpenAIModels: () => ipcRenderer.invoke(IPC_CHANNELS.listOpenAIModels),
  runDiagnosticTests: () => ipcRenderer.invoke(IPC_CHANNELS.runDiagnosticTests),
  readAppLogs: (maxLines) => ipcRenderer.invoke(IPC_CHANNELS.readAppLogs, maxLines),
  listLocalModelStates: () => ipcRenderer.invoke(IPC_CHANNELS.listLocalModelStates),
  downloadLocalModel: (modelId) => ipcRenderer.invoke(IPC_CHANNELS.downloadLocalModel, modelId),
  deleteLocalModel: (modelId) => ipcRenderer.invoke(IPC_CHANNELS.deleteLocalModel, modelId),
  listTranscriptHistory: () => ipcRenderer.invoke(IPC_CHANNELS.listTranscriptHistory),
  deleteTranscriptHistory: (ids) => ipcRenderer.invoke(IPC_CHANNELS.deleteTranscriptHistory, ids),
  transcribeAudio: (request) => ipcRenderer.invoke(IPC_CHANNELS.transcribeAudio, request),
  autoStopDictation: (reason) => ipcRenderer.invoke(IPC_CHANNELS.autoStopDictation, reason),
  requestMicrophonePermission: () => ipcRenderer.invoke(IPC_CHANNELS.requestMicrophonePermission),
  openAccessibilitySettings: () => ipcRenderer.invoke(IPC_CHANNELS.openAccessibilitySettings),
  getLaunchAtLogin: () => ipcRenderer.invoke(IPC_CHANNELS.getLaunchAtLogin),
  setLaunchAtLogin: (enabled) => ipcRenderer.invoke(IPC_CHANNELS.setLaunchAtLogin, enabled),
  setShortcutCaptureActive: (active) =>
    ipcRenderer.invoke(IPC_CHANNELS.setShortcutCaptureActive, active),
  pasteTranscript: (text: string) => ipcRenderer.invoke(IPC_CHANNELS.pasteTranscript, text),
  hideOverlay: () => ipcRenderer.invoke(IPC_CHANNELS.hideOverlay),
  log: (event) => ipcRenderer.send(IPC_CHANNELS.log, event),
  onDictationStart: (callback: () => void) => {
    ipcRenderer.on(DICTATION_EVENTS.start, callback)
    return () => ipcRenderer.off(DICTATION_EVENTS.start, callback)
  },
  onDictationStop: (callback: () => void) => {
    ipcRenderer.on(DICTATION_EVENTS.stop, callback)
    return () => ipcRenderer.off(DICTATION_EVENTS.stop, callback)
  },
  onDictationCancel: (callback: () => void) => {
    ipcRenderer.on(DICTATION_EVENTS.cancel, callback)
    return () => ipcRenderer.off(DICTATION_EVENTS.cancel, callback)
  }
}

contextBridge.exposeInMainWorld('voicePoc', api)
