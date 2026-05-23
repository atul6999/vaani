import type { SnippetRule, VocabularyRule, VocabularySettings } from '../../shared/vocabulary'
import { IconButton } from '../ui/Icon'

interface VocabularyPageProps {
  vocabulary: VocabularySettings
  notice?: string | null
  highlightedSnippetId?: string | null
  onChange: (settings: VocabularySettings) => void
  onDismissNotice?: () => void
  onSave: () => void
  saving: boolean
}

export function VocabularyPage({
  vocabulary,
  notice,
  highlightedSnippetId,
  onChange,
  onDismissNotice,
  onSave,
  saving
}: VocabularyPageProps) {
  const updateRule = (id: string, patch: Partial<VocabularyRule>): void => {
    onChange({
      ...vocabulary,
      rules: vocabulary.rules.map((rule) => (rule.id === id ? { ...rule, ...patch } : rule))
    })
  }
  const updateSnippet = (id: string, patch: Partial<SnippetRule>): void => {
    onChange({
      ...vocabulary,
      snippets: vocabulary.snippets.map((snippet) =>
        snippet.id === id ? { ...snippet, ...patch } : snippet
      )
    })
  }

  return (
    <section className="vocabulary-page">
      {notice ? (
        <div className="vocabulary-notice" role="status">
          <div>
            <strong>Snippet saved</strong>
            <p>{notice}</p>
          </div>
          <button type="button" onClick={onDismissNotice}>
            Dismiss
          </button>
        </div>
      ) : null}

      <article className="settings-panel">
        <div className="panel-heading">
          <div>
            <h2>Vocabulary</h2>
            <p>Auto-correct names, products, acronyms, and repeated mishearings before paste.</p>
          </div>
          <button type="button" disabled={saving} onClick={onSave}>
            {saving ? 'Saving' : 'Save'}
          </button>
        </div>
        <div className="vocabulary-list">
          {vocabulary.rules.length === 0 ? (
            <button
              type="button"
              className="empty-action"
              onClick={() =>
                onChange({
                  ...vocabulary,
                  rules: [
                    {
                      id: `rule-${Date.now()}`,
                      phrase: '',
                      replacement: '',
                      enabled: true
                    }
                  ]
                })
              }
            >
              Add names, product terms, or spellings you want Vaani to remember.
            </button>
          ) : (
            vocabulary.rules.map((rule) => (
              <div className="vocabulary-row" key={rule.id}>
                <input
                  aria-label="Phrase"
                  placeholder="Heard phrase"
                  value={rule.phrase}
                  onChange={(event) => updateRule(rule.id, { phrase: event.target.value })}
                />
                <input
                  aria-label="Replacement"
                  placeholder="Correct spelling or phrase"
                  value={rule.replacement}
                  onChange={(event) => updateRule(rule.id, { replacement: event.target.value })}
                />
                <label className="toggle-row compact-toggle">
                  <input
                    type="checkbox"
                    checked={rule.enabled}
                    onChange={(event) => updateRule(rule.id, { enabled: event.target.checked })}
                  />
                  <span>On</span>
                </label>
                <IconButton
                  className="danger"
                  icon="trash"
                  label="Remove replacement"
                  onClick={() =>
                    onChange({
                      ...vocabulary,
                      rules: vocabulary.rules.filter((nextRule) => nextRule.id !== rule.id)
                    })
                  }
                />
              </div>
            ))
          )}
        </div>
        <button
          type="button"
          className="secondary-button"
          onClick={() =>
            onChange({
              ...vocabulary,
              rules: [
                ...vocabulary.rules,
                {
                  id: `rule-${Date.now()}`,
                  phrase: '',
                  replacement: '',
                  enabled: true
                }
              ]
            })
          }
        >
          Add Replacement
        </button>
      </article>

      <article className="settings-panel">
        <div className="panel-heading">
          <div>
            <h2>Snippets</h2>
            <p>Expand reusable text when you say triggers like slash sig or snippet sig.</p>
          </div>
          <button type="button" disabled={saving} onClick={onSave}>
            {saving ? 'Saving' : 'Save'}
          </button>
        </div>
        <div className="vocabulary-list">
          {vocabulary.snippets.length === 0 ? (
            <button
              type="button"
              className="empty-action"
              onClick={() =>
                onChange({
                  ...vocabulary,
                  snippets: [
                    {
                      id: `snippet-${Date.now()}`,
                      trigger: '',
                      text: '',
                      enabled: true
                    }
                  ]
                })
              }
            >
              Create reusable blocks for signatures, links, or common replies.
            </button>
          ) : (
            vocabulary.snippets.map((snippet) => (
              <div
                className={
                  highlightedSnippetId === snippet.id
                    ? 'vocabulary-row highlighted'
                    : 'vocabulary-row'
                }
                key={snippet.id}
              >
                <input
                  aria-label="Trigger"
                  placeholder="/sig"
                  value={snippet.trigger}
                  onChange={(event) => updateSnippet(snippet.id, { trigger: event.target.value })}
                />
                <input
                  aria-label="Text"
                  placeholder="Reusable text"
                  value={snippet.text}
                  onChange={(event) => updateSnippet(snippet.id, { text: event.target.value })}
                />
                <label className="toggle-row compact-toggle">
                  <input
                    type="checkbox"
                    checked={snippet.enabled}
                    onChange={(event) => updateSnippet(snippet.id, { enabled: event.target.checked })}
                  />
                  <span>On</span>
                </label>
                <IconButton
                  className="danger"
                  icon="trash"
                  label="Remove snippet"
                  onClick={() =>
                    onChange({
                      ...vocabulary,
                      snippets: vocabulary.snippets.filter(
                        (nextSnippet) => nextSnippet.id !== snippet.id
                      )
                    })
                  }
                />
              </div>
            ))
          )}
        </div>
        <button
          type="button"
          className="secondary-button"
          onClick={() =>
            onChange({
              ...vocabulary,
              snippets: [
                ...vocabulary.snippets,
                {
                  id: `snippet-${Date.now()}`,
                  trigger: '',
                  text: '',
                  enabled: true
                }
              ]
            })
          }
        >
          Add Snippet
        </button>
      </article>
    </section>
  )
}
