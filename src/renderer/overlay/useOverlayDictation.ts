import { useEffect, useRef, useState } from 'react'
import { calculateAudioLevel } from '../../shared/audioLevel'
import {
  DEFAULT_DICTATION_PREFERENCES,
  type DictationPreferences
} from '../../shared/config'
import { createDictationRunGuard } from '../../shared/dictationRunGuard'
import {
  DEFAULT_DICTATION_MODE,
  type DictationMode
} from '../../shared/dictationModes'
import type { VoicePocApi } from '../../shared/ipc'
import type { LogLevel, LogPayload } from '../../shared/logging'
import { LOG_EVENTS } from '../../shared/loggingEvents'
import { runtimeSelectionForMode } from '../../shared/modeRuntime'
import { shouldAutoStopForSilence } from '../../shared/silenceAutoStop'
import { hasUsableTranscript } from '../../shared/transcript'
import { encodeMonoPcm16Wav } from '../../shared/wav'

type OverlayDictationApi = Pick<
  VoicePocApi,
  | 'autoStopDictation'
  | 'getDictationModes'
  | 'getDictationPreferences'
  | 'hideOverlay'
  | 'log'
  | 'onDictationCancel'
  | 'onDictationStart'
  | 'onDictationStop'
  | 'pasteTranscript'
  | 'transcribeAudio'
>

export type OverlayStatus =
  | 'idle'
  | 'listening'
  | 'processing'
  | 'pasted'
  | 'empty'
  | 'error'
  | 'cancelled'

function logRenderer(
  api: Pick<VoicePocApi, 'log'>,
  event: string,
  details?: LogPayload,
  level: LogLevel = 'info'
): void {
  api.log({ level, event, details })
}

export function useOverlayDictation(api: OverlayDictationApi) {
  const [status, setStatus] = useState<OverlayStatus>('idle')
  const [message, setMessage] = useState('Ready')
  const [audioLevel, setAudioLevel] = useState(0)
  const [isAudioDetected, setIsAudioDetected] = useState(false)
  const [overlayStylePreference, setOverlayStylePreference] = useState(
    DEFAULT_DICTATION_PREFERENCES.overlayStyle
  )
  const stream = useRef<MediaStream | null>(null)
  const audioChunks = useRef<Float32Array[]>([])
  const audioContext = useRef<AudioContext | null>(null)
  const analyser = useRef<AnalyserNode | null>(null)
  const recordingContext = useRef<AudioContext | null>(null)
  const recordingProcessor = useRef<ScriptProcessorNode | null>(null)
  const recordingSource = useRef<MediaStreamAudioSourceNode | null>(null)
  const recordingSink = useRef<GainNode | null>(null)
  const recordingSampleRate = useRef(16000)
  const animationFrame = useRef<number | null>(null)
  const lastAudioDetected = useRef(false)
  const lastVoiceAtMs = useRef(0)
  const autoStopRequested = useRef(false)
  const hideTimer = useRef<number | null>(null)
  const runGuard = useRef(createDictationRunGuard())
  const preferences = useRef<DictationPreferences>(DEFAULT_DICTATION_PREFERENCES)
  const activeMode = useRef<DictationMode>(DEFAULT_DICTATION_MODE)

  const startAudioRecording = (nextStream: MediaStream): void => {
    audioChunks.current = []
    const context = new AudioContext()
    const source = context.createMediaStreamSource(nextStream)
    const processor = context.createScriptProcessor(4096, 1, 1)
    const silentSink = context.createGain()
    silentSink.gain.value = 0

    processor.onaudioprocess = (event) => {
      audioChunks.current.push(new Float32Array(event.inputBuffer.getChannelData(0)))
    }

    source.connect(processor)
    processor.connect(silentSink)
    silentSink.connect(context.destination)

    recordingContext.current = context
    recordingProcessor.current = processor
    recordingSource.current = source
    recordingSink.current = silentSink
    recordingSampleRate.current = context.sampleRate
    logRenderer(api, LOG_EVENTS.audioRecordingStarted, {
      mimeType: 'audio/wav',
      sampleRate: context.sampleRate
    })
  }

  const stopAudioRecording = async (): Promise<{
    audio: ArrayBuffer
    mimeType: string
    audioDurationSeconds?: number
  }> => {
    if (!recordingContext.current) {
      return { audio: new ArrayBuffer(0), mimeType: 'audio/wav' }
    }

    recordingSource.current?.disconnect()
    recordingProcessor.current?.disconnect()
    recordingSink.current?.disconnect()
    await recordingContext.current.close()

    const totalSamples = audioChunks.current.reduce((total, chunk) => total + chunk.length, 0)
    const audioDurationSeconds =
      recordingSampleRate.current > 0 ? totalSamples / recordingSampleRate.current : undefined
    const audio = encodeMonoPcm16Wav(audioChunks.current, recordingSampleRate.current)
    logRenderer(api, LOG_EVENTS.audioRecordingStopped, {
      mimeType: 'audio/wav',
      byteLength: audio.byteLength,
      chunks: audioChunks.current.length,
      sampleRate: recordingSampleRate.current,
      durationSeconds:
        typeof audioDurationSeconds === 'number' ? Number(audioDurationSeconds.toFixed(3)) : undefined
    })

    recordingContext.current = null
    recordingProcessor.current = null
    recordingSource.current = null
    recordingSink.current = null
    audioChunks.current = []
    return { audio, mimeType: 'audio/wav', audioDurationSeconds }
  }

  const cancelAudioRecording = (): void => {
    const hadRecorder = Boolean(recordingContext.current)
    recordingSource.current?.disconnect()
    recordingProcessor.current?.disconnect()
    recordingSink.current?.disconnect()
    void recordingContext.current?.close()
    recordingContext.current = null
    recordingProcessor.current = null
    recordingSource.current = null
    recordingSink.current = null
    audioChunks.current = []
    if (hadRecorder) {
      logRenderer(api, LOG_EVENTS.audioRecordingCancelled)
    }
  }

  const stopMicMeter = (): void => {
    const hadStream = Boolean(stream.current)
    if (animationFrame.current) {
      window.cancelAnimationFrame(animationFrame.current)
      animationFrame.current = null
    }
    audioContext.current?.close()
    audioContext.current = null
    analyser.current = null
    stream.current?.getTracks().forEach((track) => track.stop())
    stream.current = null
    setAudioLevel(0)
    setIsAudioDetected(false)
    lastAudioDetected.current = false
    lastVoiceAtMs.current = 0
    if (hadStream) {
      logRenderer(api, 'mic.stream.stopped')
    }
  }

  const startMicMeter = async (): Promise<MediaStream> => {
    stopMicMeter()
    logRenderer(api, 'mic.stream.requested')

    const nextStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true
      }
    })
    const trackSettings = nextStream.getAudioTracks()[0]?.getSettings()
    logRenderer(api, 'mic.stream.granted', {
      active: nextStream.active,
      audioTracks: nextStream.getAudioTracks().length,
      channelCount: trackSettings?.channelCount,
      sampleRate: trackSettings?.sampleRate,
      echoCancellation: trackSettings?.echoCancellation,
      noiseSuppression: trackSettings?.noiseSuppression
    })
    const context = new AudioContext()
    const source = context.createMediaStreamSource(nextStream)
    const nextAnalyser = context.createAnalyser()
    nextAnalyser.fftSize = 1024
    nextAnalyser.smoothingTimeConstant = 0.55
    source.connect(nextAnalyser)

    const samples = new Uint8Array(nextAnalyser.fftSize)
    lastVoiceAtMs.current = performance.now()
    const tick = (): void => {
      nextAnalyser.getByteTimeDomainData(samples)
      const nextLevel = calculateAudioLevel(samples)
      const nextDetected = nextLevel >= 0.08
      const nowMs = performance.now()
      setAudioLevel(nextLevel)
      setIsAudioDetected(nextDetected)
      if (nextDetected) {
        lastVoiceAtMs.current = nowMs
      } else if (
        !autoStopRequested.current &&
        shouldAutoStopForSilence({
          isRecording: runGuard.current.snapshot().isRecording,
          isAudioDetected: nextDetected,
          lastVoiceAtMs: lastVoiceAtMs.current,
          nowMs,
          silenceMs: preferences.current.silenceAutoStopMs
        })
      ) {
        autoStopRequested.current = true
        logRenderer(api, 'dictation.silence.auto_stop.requested', {
          silenceMs: preferences.current.silenceAutoStopMs
        })
        void api.autoStopDictation('silence').catch((error) => {
          logRenderer(
            api,
            'dictation.silence.auto_stop.failed',
            { message: error instanceof Error ? error.message : String(error) },
            'error'
          )
        })
      }
      if (nextDetected !== lastAudioDetected.current) {
        logRenderer(api, nextDetected ? 'mic.audio.detected' : 'mic.audio.quiet', {
          level: Number(nextLevel.toFixed(3))
        })
        lastAudioDetected.current = nextDetected
      }
      animationFrame.current = window.requestAnimationFrame(tick)
    }

    stream.current = nextStream
    audioContext.current = context
    analyser.current = nextAnalyser
    tick()

    return nextStream
  }

  const hideSoon = (delayMs = 900): void => {
    if (hideTimer.current) window.clearTimeout(hideTimer.current)
    hideTimer.current = window.setTimeout(() => {
      setStatus('idle')
      void api.hideOverlay()
    }, delayMs)
  }

  useEffect(() => {
    const unsubscribeStart = api.onDictationStart(async () => {
      if (!runGuard.current.beginStart()) {
        logRenderer(api, 'dictation.start.ignored', runGuard.current.snapshot(), 'warn')
        return
      }
      if (hideTimer.current) window.clearTimeout(hideTimer.current)
      autoStopRequested.current = false
      lastVoiceAtMs.current = performance.now()
      setStatus('listening')
      setMessage('Listening')
      logRenderer(api, 'dictation.start.received')

      try {
        const preferencesRequest = api.getDictationPreferences()
        const modesRequest = api.getDictationModes()
        const nextStream = await startMicMeter()
        startAudioRecording(nextStream)
        runGuard.current.markRecording()

        preferences.current = await preferencesRequest
        activeMode.current = (await modesRequest)[0] ?? DEFAULT_DICTATION_MODE
        setOverlayStylePreference(preferences.current.overlayStyle)
        const runtime = runtimeSelectionForMode(activeMode.current)
        logRenderer(api, 'dictation.preferences.loaded', {
          shortcutMode: preferences.current.shortcutMode,
          silenceAutoStopMs: preferences.current.silenceAutoStopMs,
          overlayStyle: preferences.current.overlayStyle,
          modeId: activeMode.current.id,
          voiceModelId: activeMode.current.voiceModelId,
          engineId: runtime.engineId
        })

        if (runtime.engineId === 'openai-cloud') {
          logRenderer(api, LOG_EVENTS.cloudPreflightSkipped, {
            engineId: runtime.engineId
          })
        } else {
          logRenderer(api, LOG_EVENTS.localPreflightSkipped, {
            engineId: runtime.engineId
          })
        }
      } catch (error) {
        runGuard.current.cancel()
        cancelAudioRecording()
        stopMicMeter()
        logRenderer(
          api,
          'dictation.start.failed',
          { message: error instanceof Error ? error.message : String(error) },
          'error'
        )
        setStatus('error')
        setMessage(error instanceof Error ? error.message : 'Unable to start dictation')
        hideSoon(1800)
      }
    })

    const unsubscribeStop = api.onDictationStop(async () => {
      if (!runGuard.current.beginStop()) {
        logRenderer(api, 'dictation.stop.ignored', runGuard.current.snapshot(), 'warn')
        return
      }
      setStatus('processing')
      setMessage('Processing')
      logRenderer(api, 'dictation.stop.received')

      try {
        let audio: ArrayBuffer
        let mimeType: string
        let audioDurationSeconds: number | undefined
        try {
          ;({ audio, mimeType, audioDurationSeconds } = await stopAudioRecording())
        } finally {
          stopMicMeter()
        }
        if (audio.byteLength === 0) {
          logRenderer(api, 'dictation.audio.empty')
          setStatus('empty')
          setMessage('No speech detected')
          hideSoon()
          return
        }
        const { transcript } = await api.transcribeAudio({ audio, mimeType, audioDurationSeconds })
        if (!hasUsableTranscript(transcript)) {
          logRenderer(api, 'dictation.transcript.empty')
          setStatus('empty')
          setMessage('No speech detected')
          hideSoon()
          return
        }

        logRenderer(api, 'dictation.transcript.usable', { transcriptLength: transcript.length })
        const result = await api.pasteTranscript(transcript)
        logRenderer(api, 'paste.result.received', result)
        if (result.status === 'empty') {
          setStatus('empty')
          setMessage('No speech detected')
        } else {
          setStatus('pasted')
          setMessage('Pasted')
        }
        hideSoon()
      } catch (error) {
        logRenderer(
          api,
          'dictation.stop.failed',
          { message: error instanceof Error ? error.message : String(error) },
          'error'
        )
        setStatus('error')
        setMessage(error instanceof Error ? error.message : 'Unable to paste transcript')
        hideSoon(2200)
      } finally {
        runGuard.current.finishStop()
        autoStopRequested.current = false
      }
    })

    const unsubscribeCancel = api.onDictationCancel(() => {
      runGuard.current.cancel()
      autoStopRequested.current = false
      cancelAudioRecording()
      stopMicMeter()
      logRenderer(api, 'dictation.cancel.received')
      setStatus('cancelled')
      setMessage('Cancelled')
      hideSoon(650)
    })

    return () => {
      unsubscribeStart()
      unsubscribeStop()
      unsubscribeCancel()
      if (hideTimer.current) window.clearTimeout(hideTimer.current)
      cancelAudioRecording()
      stopMicMeter()
    }
  }, [api])

  return {
    audioLevel,
    isAudioDetected,
    message,
    overlayStylePreference,
    status
  }
}
