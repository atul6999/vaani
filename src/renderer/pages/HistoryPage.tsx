import { useMemo } from 'react'
import {
  filterTranscriptHistory,
  summarizeTranscriptHistory,
  type TranscriptHistoryRecord
} from '../../shared/transcriptHistory'
import { totalTokensFromUsage } from '../../shared/transcriptionCost'
import {
  formatKb,
  formatUsd,
  recordCostUsd,
  tokenSecondaryText
} from '../history/historyFormatting'
import { IconButton, IconText } from '../ui/Icon'

interface HistoryPageProps {
  history: TranscriptHistoryRecord[]
  historyQuery: string
  loadingHistory: boolean
  saving: boolean
  selectedHistoryId: string | null
  onCopyText: (text: string) => void
  onDeleteRecords: (ids: string[]) => void
  onLoadHistory: () => void
  onQueryChange: (query: string) => void
  onSaveAsSnippet: (record: TranscriptHistoryRecord) => void
  onSelectedHistoryIdChange: (id: string | null) => void
}

export function HistoryPage({
  history,
  historyQuery,
  loadingHistory,
  saving,
  selectedHistoryId,
  onCopyText,
  onDeleteRecords,
  onLoadHistory,
  onQueryChange,
  onSaveAsSnippet,
  onSelectedHistoryIdChange
}: HistoryPageProps) {
  const filteredHistory = useMemo(
    () => filterTranscriptHistory(history, historyQuery),
    [history, historyQuery]
  )
  const historyTotals = useMemo(() => {
    const summary = summarizeTranscriptHistory(filteredHistory)
    return {
      ...summary,
      costUsd: filteredHistory.reduce((total, record) => total + (recordCostUsd(record) ?? 0), 0)
    }
  }, [filteredHistory])
  const selectedHistory = useMemo(
    () => history.find((record) => record.id === selectedHistoryId),
    [history, selectedHistoryId]
  )

  return (
    <section className="history-page">
      <div className="tests-header">
        <div>
          <p className="eyebrow">Transcriptions</p>
          <h2>Prompt Library</h2>
        </div>
        <div className="history-actions">
          <button
            className="primary-button"
            type="button"
            disabled={loadingHistory}
            onClick={onLoadHistory}
          >
            <IconText icon="refresh">{loadingHistory ? 'Loading' : 'Refresh'}</IconText>
          </button>
          <button
            type="button"
            disabled={loadingHistory || filteredHistory.length === 0}
            onClick={() => onDeleteRecords(filteredHistory.map((record) => record.id))}
          >
            <IconText icon="trash">Delete visible</IconText>
          </button>
        </div>
      </div>

      {history.length === 0 ? (
        <p className="empty-state">No transcriptions saved yet.</p>
      ) : (
        <>
          <div className="history-search">
            <input
              placeholder="Search prompts, model, language, timestamp"
              value={historyQuery}
              onChange={(event) => onQueryChange(event.target.value)}
            />
          </div>
          <div className="history-summary">
            <article>
              <strong>{historyTotals.count.toLocaleString()}</strong>
              <span>Shown</span>
            </article>
            <article>
              <strong>{historyTotals.tokens.toLocaleString()}</strong>
              <span>Total tokens</span>
            </article>
            <article>
              <strong>{formatUsd(historyTotals.costUsd)}</strong>
              <span>Total cost</span>
            </article>
            <article>
              <strong>{formatKb(historyTotals.audioBytes)}</strong>
              <span>Total size</span>
            </article>
          </div>
          <div className="history-workspace">
            <div className="history-table-wrap">
              <table className="history-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Model</th>
                    <th>Tokens</th>
                    <th>Cost</th>
                    <th>Prompt</th>
                    <th>Size</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredHistory.map((record) => {
                    const tokens = totalTokensFromUsage(record.usage)
                    return (
                      <tr
                        className={selectedHistoryId === record.id ? 'selected' : ''}
                        key={record.id}
                        onClick={() => onSelectedHistoryIdChange(record.id)}
                      >
                        <td>
                          <time dateTime={record.createdAt}>
                            {new Date(record.createdAt).toLocaleString()}
                          </time>
                        </td>
                        <td>
                          <span className="history-model">{record.model}</span>
                          <small>{record.language}</small>
                        </td>
                        <td>
                          <span className="history-metric">
                            {typeof tokens === 'number' ? tokens.toLocaleString() : '--'}
                          </span>
                          <small>{tokenSecondaryText(record)}</small>
                        </td>
                        <td>
                          <span className="history-metric">
                            {formatUsd(recordCostUsd(record))}
                          </span>
                        </td>
                        <td>{record.transcript}</td>
                        <td>{formatKb(record.audioByteLength)}</td>
                        <td>
                          <div className="row-actions">
                            <IconButton
                              icon="copy"
                              label="Copy prompt"
                              onClick={(event) => {
                                event.stopPropagation()
                                onCopyText(record.transcript)
                              }}
                            />
                            <IconButton
                              icon="key"
                              disabled={saving}
                              label="Save as snippet"
                              onClick={(event) => {
                                event.stopPropagation()
                                onSaveAsSnippet(record)
                              }}
                            />
                            <IconButton
                              className="danger"
                              icon="trash"
                              label="Delete prompt"
                              onClick={(event) => {
                                event.stopPropagation()
                                onDeleteRecords([record.id])
                              }}
                            />
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {selectedHistory ? (
              <aside className="history-detail">
                <div>
                  <p className="eyebrow">Prompt Details</p>
                  <h3>{new Date(selectedHistory.createdAt).toLocaleString()}</h3>
                  <p>{selectedHistory.transcript}</p>
                </div>
                <div className="row-actions">
                  <button type="button" onClick={() => onCopyText(selectedHistory.transcript)}>
                    <IconText icon="copy">Copy text</IconText>
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => onSaveAsSnippet(selectedHistory)}
                  >
                    <IconText icon="key">{saving ? 'Saving' : 'Save as snippet'}</IconText>
                  </button>
                  <button type="button" onClick={() => onSelectedHistoryIdChange(null)}>
                    Close
                  </button>
                </div>
              </aside>
            ) : null}
          </div>
        </>
      )}
    </section>
  )
}
