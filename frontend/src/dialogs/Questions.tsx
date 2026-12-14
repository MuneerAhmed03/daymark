import { LABEL } from '../constants'
import { DEFAULT_LABEL } from '../../../shared/constants'
import { useState } from 'react'
import type { Question } from '../../../shared/preferences'
import { useWorkspace } from '../workspace'

export function Questions({ inline = false }: { inline?: boolean }) {
  const { state, current, configure, busy } = useWorkspace()
  const area = state.areaConfigs.find((a) => a.name === current?.area)
  const list = inline
    ? [
        ...state.questions.filter((q) => q.areaId === area?.id),
        ...state.questions.filter((q) => q.areaId === null),
      ]
    : state.questions
  const [selected, select] = useState<number>(),
    [draft, setDraft] = useState<Omit<Question, 'id'> & { id?: number }>()
  const active = list.find((q) => q.id === selected) ?? list[0]
  const prompt = active?.text ?? DEFAULT_LABEL.reflection
  const edit = (q?: Question) =>
    setDraft(q ?? { text: '', areaId: inline && area && !area.archived ? area.id : null })
  return (
    <div className="questionEditor">
      {inline ? (
        <>
          <input type="hidden" name="question" value={prompt} />
          <strong>{prompt}</strong>
        </>
      ) : (
        <label>
          Question
          <select
            value={active?.id ?? ''}
            onChange={(e) => {
              select(Number(e.target.value))
              setDraft(undefined)
            }}
          >
            {list.map((q) => (
              <option key={q.id} value={q.id}>
                {state.areaConfigs.find((a) => a.id === q.areaId)?.name ?? LABEL.all} · {q.text}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="actions">
        {inline && list.length > 1 && (
          <button
            type="button"
            onClick={() => {
              select(list[(list.indexOf(active) + 1) % list.length].id)
              setDraft(undefined)
            }}
          >
            Another question
          </button>
        )}
        {active && (
          <>
            <button type="button" onClick={() => edit(active)}>
              Edit
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                configure('questions/delete', { id: active.id }, () => setDraft(undefined))
              }
            >
              Remove
            </button>
          </>
        )}
        <button type="button" onClick={() => edit()}>
          + Add question
        </button>
      </div>
      {draft && (
        <div className="editor">
          <label>
            Question text
            <input
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.preventDefault()
              }}
              value={draft.text}
              maxLength={240}
              onChange={(e) => setDraft({ ...draft, text: e.target.value })}
            />
          </label>
          <label>
            Ask for
            <select
              value={draft.areaId ?? ''}
              onChange={(e) => setDraft({ ...draft, areaId: e.target.value || null })}
            >
              <option value="">All areas</option>
              {state.areaConfigs
                .filter((a) => !a.archived || a.id === draft.areaId)
                .map((a) => (
                  <option value={a.id} key={a.id}>
                    {a.name}
                  </option>
                ))}
            </select>
          </label>
          <div className="actions">
            <button
              type="button"
              className="outline"
              disabled={busy || !draft.text.trim()}
              onClick={() =>
                configure('questions', draft, (q) => {
                  select(q.id)
                  setDraft(undefined)
                })
              }
            >
              Save question
            </button>
            <button type="button" onClick={() => setDraft(undefined)}>
              {LABEL.cancel}
            </button>
          </div>
        </div>
      )}
      {inline && (
        <textarea
          aria-label={prompt}
          name="note"
          required
          minLength={8}
          placeholder="One specific takeaway · required"
        />
      )}
    </div>
  )
}
