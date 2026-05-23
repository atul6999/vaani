export type OverlayPresentationStatus =
  | 'idle'
  | 'listening'
  | 'processing'
  | 'pasted'
  | 'empty'
  | 'error'
  | 'cancelled'

export type OverlayTone = 'idle' | 'live' | 'working' | 'success' | 'warning' | 'error'

export interface OverlayPresentation {
  title: string
  subtitle: string
  tone: OverlayTone
}

export function overlayPresentation(
  status: OverlayPresentationStatus,
  options: { isAudioDetected: boolean; appName?: string }
): OverlayPresentation {
  if (status === 'listening') {
    return {
      title: 'Listening',
      subtitle: options.isAudioDetected ? 'Audio detected' : 'Speak now',
      tone: 'live'
    }
  }
  if (status === 'processing') {
    return { title: 'Processing', subtitle: 'Transcribing', tone: 'working' }
  }
  if (status === 'pasted') {
    return { title: 'Pasted', subtitle: 'Inserted into the focused app', tone: 'success' }
  }
  if (status === 'empty') {
    return { title: 'No speech detected', subtitle: 'Try again', tone: 'warning' }
  }
  if (status === 'error') {
    return { title: 'Unable to dictate', subtitle: 'Check setup', tone: 'error' }
  }
  if (status === 'cancelled') {
    return { title: 'Cancelled', subtitle: options.appName ?? 'Ready', tone: 'warning' }
  }
  return { title: 'Ready', subtitle: options.appName ?? 'Ready', tone: 'idle' }
}
