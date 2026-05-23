import { useMemo } from 'react'
import { presentDiagnosticResults } from '../../shared/diagnosticPresentation'
import type { DiagnosticTestResult } from '../../shared/openai'
import { IconText } from '../ui/Icon'

interface HealthPageProps {
  diagnostics: DiagnosticTestResult[]
  appLogs: string[]
  loadingLogs: boolean
  runningDiagnostics: boolean
  onLoadLogs: () => void
  onRunDiagnostics: () => void
}

export function HealthPage({
  diagnostics,
  appLogs,
  loadingLogs,
  runningDiagnostics,
  onLoadLogs,
  onRunDiagnostics
}: HealthPageProps) {
  const successCount = diagnostics.filter((result) => result.status === 'success').length
  const failedCount = diagnostics.filter((result) => result.status === 'failed').length
  const presentedDiagnostics = useMemo(
    () => presentDiagnosticResults(diagnostics),
    [diagnostics]
  )

  return (
    <section className="tests-page">
      <div className="tests-header">
        <div>
          <p className="eyebrow">Health</p>
          <h2>Check Vaani</h2>
        </div>
        <button
          className="primary-button"
          type="button"
          disabled={runningDiagnostics}
          onClick={onRunDiagnostics}
        >
          <IconText icon="check">{runningDiagnostics ? 'Checking' : 'Check now'}</IconText>
        </button>
      </div>

      <div className="test-summary">
        <article>
          <strong>{successCount}</strong>
          <span>Passed</span>
        </article>
        <article>
          <strong>{failedCount}</strong>
          <span>Needs attention</span>
        </article>
      </div>

      <div className="test-list">
        {diagnostics.length === 0 ? (
          <p className="empty-state">Run a check to see what is ready.</p>
        ) : (
          presentedDiagnostics.map((result) => (
            <article className={`test-row ${result.status}`} key={result.id}>
              <span className={result.status === 'success' ? 'status-dot ready' : 'status-dot'} />
              <div>
                <h3>{result.label}</h3>
                <p>{result.detail}</p>
                {result.technicalDetail ? (
                  <details className="row-technical-detail">
                    <summary>Details</summary>
                    <small>{result.technicalDetail}</small>
                  </details>
                ) : null}
                {result.hint ? <small>{result.hint}</small> : null}
              </div>
            </article>
          ))
        )}
      </div>

      <details className="logs-panel">
        <summary>
          <div>
            <h2>Technical trace</h2>
            <p>Recent recording and transcription events for troubleshooting.</p>
          </div>
          <button
            type="button"
            disabled={loadingLogs}
            onClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
              onLoadLogs()
            }}
          >
            <IconText icon="refresh">{loadingLogs ? 'Loading' : 'Refresh trace'}</IconText>
          </button>
        </summary>
        {appLogs.length === 0 ? (
          <p className="empty-state">No recent events yet.</p>
        ) : (
          <pre className="log-view">{appLogs.join('\n')}</pre>
        )}
      </details>
    </section>
  )
}
