import { DIALOG, LABEL } from '../constants'
import { REASON_KIND } from '../../../shared/constants'
import { useState } from 'react'
import { useWorkspace } from '../workspace'
import type { Reason } from '../../../shared/preferences'
export function ReasonSettings() {
  const { state, configure, busy } = useWorkspace()
  const [kind, choose] = useState<Reason['kind']>(REASON_KIND.block)
  const list = state.reasons.filter((r) => r.kind === kind)
  return (
    <details className="preferences">
      <summary>Reasons</summary>
      <label>
        When I
        <select value={kind} onChange={(e) => choose(e.target.value as Reason['kind'])}>
          <option value={REASON_KIND.block}>{DIALOG.block}</option>
          <option value={REASON_KIND.skip}>{DIALOG.skip}</option>
          <option value={REASON_KIND.switch}>Record an interruption</option>
        </select>
      </label>
      {[...list, { text: '', archived: false, kind, id: undefined }].map((r) => (
        <form
          className="reasonRow"
          key={r.id ? `${r.id}:${r.text}` : kind}
          onSubmit={(e) => {
            e.preventDefault()
            const form = e.currentTarget
            configure('reasons', { ...r, text: new FormData(form).get('text') }, () => form.reset())
          }}
        >
          <input
            aria-label={r.text || 'New reason'}
            name="text"
            required
            maxLength={100}
            defaultValue={r.text}
            placeholder="New reason"
          />
          <button disabled={busy}>{r.id ? 'Save' : 'Add'}</button>
          {r.id && (
            <button
              type="button"
              disabled={busy}
              onClick={() => configure('reasons', { ...r, archived: !r.archived })}
            >
              {r.archived ? LABEL.restore : LABEL.archive}
            </button>
          )}
        </form>
      ))}
    </details>
  )
}
