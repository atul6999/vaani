import { useMemo } from 'react'
import { APP_NAME } from '../../shared/brand'
import { createHomeDashboard } from '../../shared/homeDashboard'
import type { SetupStatus } from '../../shared/ipc'
import type { TranscriptHistoryRecord } from '../../shared/transcriptHistory'

interface HomePageProps {
  history: TranscriptHistoryRecord[]
  shortcut: string
  status: SetupStatus | null
  statusLabel: string
  onOpenSettings: () => void
  onOpenTests: () => void
}

export function HomePage({
  history,
  shortcut,
  status,
  statusLabel,
  onOpenSettings,
  onOpenTests
}: HomePageProps) {
  const setupRows = useMemo(() => {
    if (!status) return []
    return [
      {
        label: 'Voice model',
        value: status.openAISettings.apiKeyConfigured
          ? `${status.transcriptionModel ?? 'Voice'} · ${status.speechLanguage}`
          : status.speechError ?? 'Connect a voice model',
        ready: status.speechConfigured
      },
      {
        label: 'Microphone',
        value: status.microphoneStatus === 'granted' ? 'Ready' : 'Needs permission',
        ready: status.microphoneStatus === 'granted'
      },
      {
        label: 'Paste access',
        value: status.accessibilityTrusted ? 'Ready' : 'Needs permission',
        ready: status.accessibilityTrusted
      }
    ]
  }, [status])
  const homeDashboard = useMemo(
    () => createHomeDashboard({ status, history }),
    [status, history]
  )

  return (
    <>
      <section className="home-hero">
        <div>
          <p className="status-pill">{statusLabel}</p>
          <h2>Speak freely. Paste instantly.</h2>
          <p>
            Press your shortcut, talk naturally, and {APP_NAME} places clean text wherever you were
            typing.
          </p>
          <div className="shortcut-capsule" aria-label="Active dictation shortcut">
            <span>Shortcut</span>
            <strong>{shortcut}</strong>
          </div>
        </div>
        <div className="hero-side">
          <div className="hero-voice-card" aria-hidden="true">
            <span className="hero-voice-dot" />
            <div className="hero-voice-bars">
              {[0.36, 0.82, 0.55, 1, 0.64, 0.42].map((level, index) => (
                <span key={index} style={{ transform: `scaleY(${level})` }} />
              ))}
            </div>
            <div>
              <strong>Clean text</strong>
              <span>Ready in any app</span>
            </div>
          </div>
          <div className="home-actions">
            <button className="primary-button" type="button" onClick={onOpenSettings}>
              Open Settings
            </button>
            <button type="button" onClick={onOpenTests}>
              Check setup
            </button>
          </div>
        </div>
      </section>

      <section className="dashboard-stat-grid" aria-label="Usage summary">
        {homeDashboard.stats.map((stat) => (
          <article className="metric-card" key={stat.label}>
            <strong>{stat.value}</strong>
            <span>{stat.label}</span>
          </article>
        ))}
      </section>

      <section className="home-sections" aria-label="Home details">
        <article className="dashboard-panel">
          <div className="panel-heading">
            <h2>Your setup</h2>
            <p>These stay ready in the background.</p>
          </div>
          <div className="checklist">
            {homeDashboard.checklist.map((item) => (
              <div className={item.complete ? 'check-row complete' : 'check-row'} key={item.id}>
                <span aria-hidden="true">{item.complete ? 'Done' : 'Next'}</span>
                <div>
                  <h3>{item.label}</h3>
                  <p>{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="dashboard-panel">
          <div className="panel-heading">
            <h2>System status</h2>
            <p>A quick view of what {APP_NAME} can use right now.</p>
          </div>
          <div className="readiness-list">
            {setupRows.map((row) => (
              <div className="readiness-row" key={row.label}>
                <span className={row.ready ? 'status-dot ready' : 'status-dot'} />
                <div>
                  <h3>{row.label}</h3>
                  <p>{row.value}</p>
                </div>
              </div>
            ))}
          </div>
        </article>
      </section>
    </>
  )
}
