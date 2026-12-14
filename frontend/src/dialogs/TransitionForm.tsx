import { DIALOG, transitionActions } from '../constants'
import { ACTION, REASON_KIND } from '../../../shared/constants'
import { Questions } from './Questions'
import { smallStepAnswers } from '../../../shared/model'
import { display } from '../format'
import { useWorkspace } from '../workspace'
import { SkipFields } from './SkipFields'
export function TransitionForm() {
  const { current, modal, state, labels, act, open, busy } = useWorkspace()
  if (!current || !Object.hasOwn(transitionActions, modal)) return null
  const action = transitionActions[modal as keyof typeof transitionActions]
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const fields = Object.fromEntries(new FormData(event.currentTarget))
        for (const name of ['smallStep', 'switchReason', 'interruptedBy', 'resolution'])
          if (!fields[name]) delete fields[name]
        act(
          current,
          {
            action,
            ...fields,
            ...(fields.units ? { units: Number(fields.units) } : { units: undefined }),
            ...(fields.interruptedBy ? { interruptedBy: Number(fields.interruptedBy) } : {}),
          },
          false,
        )
      }}
    >
      <h3>{current.title}</h3>
      {current.date && (action === ACTION.skip || action === ACTION.done) && (
        <p>{display(current.date)}</p>
      )}
      {action === ACTION.done && (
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
      {action === ACTION.block && (
        <>
          <label>
            Reason
            <select name="reason" required defaultValue="">
              <option value="" disabled>
                Choose a blocker
              </option>
              {labels(REASON_KIND.block).map((reason) => (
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
      {action === ACTION.block && (
        <label>
          Where should you pick this up?
          <input name="resume" defaultValue={current.resume || current.next} />
        </label>
      )}
      {action === ACTION.block && (
        <details>
          <summary>Interruption details (optional)</summary>
          <label>
            Interruption (optional)
            <select name="switchReason">
              <option value="">None</option>
              {labels(REASON_KIND.switch).map((r) => (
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
        </details>
      )}
      {action === ACTION.unblock && (
        <>
          <p>{current.history.findLast((entry) => entry.action === ACTION.block)?.note}</p>
          <label>
            What helped you get unstuck?
            <input name="resolution" placeholder="Optional" />
          </label>
        </>
      )}
      {action === ACTION.skip && <SkipFields />}
      {action === ACTION.cancel && (
        <label>
          {current.date
            ? 'This removes the ticket from planned totals.'
            : 'Remove this capture from Inbox?'}
          <textarea name="note" placeholder="Optional context" />
        </label>
      )}
      <div className="actions">
        <button className="primary" disabled={busy}>
          {action === ACTION.done
            ? 'Save & mark done'
            : action === ACTION.skip
              ? 'Save & mark skipped'
              : `Confirm ${modal.toLowerCase()}`}
        </button>
        <button type="button" onClick={() => open(DIALOG.ticket, current)}>
          Back
        </button>
      </div>
    </form>
  )
}
