import { Questions } from './Questions'
import { Change, smallStepAnswers } from '../../../shared/model'
import { display } from '../format'
import { useWorkspace } from '../workspace'
import { SkipFields } from './SkipFields'
export function TransitionForm() {
  const { current, modal, state, labels, act, open, busy } = useWorkspace()
  if (!current) return null
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const fields = Object.fromEntries(new FormData(event.currentTarget))
        for (const name of ['smallStep', 'switchReason', 'interruptedBy', 'resolution'])
          if (!fields[name]) delete fields[name]
        const action = modal === 'Resume' ? 'start' : (modal.toLowerCase() as Change['action'])
        act(
          current,
          {
            action,
            ...fields,
            ...(fields.units ? { units: Number(fields.units) } : { units: undefined }),
            ...(fields.interruptedBy ? { interruptedBy: Number(fields.interruptedBy) } : {}),
          },
          action === 'start',
        )
      }}
    >
      <h3>{current.title}</h3>
      {current.date && ['Skip', 'Done', 'Partial'].includes(modal) && <p>{display(current.date)}</p>}
      {['Done', 'Partial'].includes(modal) && (
        <>
          <label>
            Evidence · required
            <textarea
              name="evidence"
              required
              minLength={4}
              placeholder={
                state.areaConfigs.find((a) => a.name === current.area)?.evidenceHint ||
                'Result, file path or link'
              }
            />
          </label>
          <Questions inline />
          <details>
            <summary>First step & output (optional)</summary>
            <div className="editor">
              <label>
                Did you try a small first step before starting?
                <select name="smallStep" defaultValue="">
                  <option value="">Optional</option>
                  {smallStepAnswers.map((answer) => (
                    <option key={answer}>{answer}</option>
                  ))}
                </select>
              </label>
              <div className="fields">
                <label>
                  Output (optional)
                  <input name="units" type="number" min="0" step="any" placeholder="2" />
                </label>
                <label>
                  Unit
                  <input name="unit" maxLength={32} placeholder="pages" />
                </label>
              </div>
            </div>
          </details>
        </>
      )}
      {modal === 'Block' && (
        <>
          <label>
            Reason
            <select name="reason" required defaultValue="">
              <option value="" disabled>
                Choose a blocker
              </option>
              {labels('block').map((reason) => (
                <option key={reason}>{reason}</option>
              ))}
            </select>
          </label>
          <label>
            What specifically stopped you?
            <textarea
              required
              name="note"
              minLength={8}
              placeholder="Describe what got in the way · required"
            />
          </label>
        </>
      )}
      {['Block', 'Pause'].includes(modal) && (
        <label>
          Where should you pick this up?
          <input name="resume" defaultValue={current.resume || current.next} />
        </label>
      )}
      {modal === 'Pause' && (
        <>
          <label>
            Interruption (optional)
            <select name="switchReason">
              <option value="">None</option>
              {labels('switch').map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          <label>
            Related ticket (optional)
            <select name="interruptedBy">
              <option value="">None</option>
              {state.tickets
                .filter((t) => t.id !== current.id && t.date === state.today)
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
            </select>
          </label>
        </>
      )}
      {(modal === 'Resume' || modal === 'Unblock') && (
        <>
          {current.status === 'Blocked' && (
            <>
              <p>{current.history.findLast((entry) => entry.action === 'block')?.note}</p>
              <label>
                What helped you get unstuck?
                <input name="resolution" placeholder="Optional" />
              </label>
            </>
          )}
        </>
      )}
      {modal === 'Skip' && <SkipFields />}
      {modal === 'Cancel' && (
        <label>
          This removes the ticket from planned totals.
          <textarea name="note" placeholder="Optional context" />
        </label>
      )}
      <div className="actions">
        <button className="primary" disabled={busy}>
          {modal === 'Done'
            ? 'Save & mark done'
            : modal === 'Skip'
              ? 'Save & mark skipped'
              : `Confirm ${modal.toLowerCase()}`}
        </button>
        <button type="button" onClick={() => open('Ticket', current)}>
          Back
        </button>
      </div>
    </form>
  )
}
