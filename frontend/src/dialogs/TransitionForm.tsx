import { reasons, Change, switchReasons, smallStepAnswers } from '../../../shared/model'
import { display } from '../format'
import { useWorkspace } from '../workspace'
import { SkipFields } from './SkipFields'
const questions: Record<string, string> = {
  DSA: 'What pattern did you learn or get stuck on?',
  Study: 'What can you now explain in your own words?',
  Gym: 'What felt different, and what would you adjust?',
  Food: 'What worked for your meals today?',
  Social: 'What stood out or deserves a follow-up?',
  Personal: 'What changed as a result?',
  Rest: 'What helped you recharge?',
}
const hints: Record<string, string> = {
  DSA: 'Problem link, test results or solution notes',
  Study: 'Notes, pages covered or an example',
  Gym: 'Exercises, sets and reps completed',
  Food: 'Meals prepared or food log',
  Social: 'Event attended or plan confirmed',
  Personal: 'Result, file path or link',
  Rest: 'How you spent your break',
}

export function TransitionForm() {
  const { current, modal, active, act, open, busy } = useWorkspace()
  if (!current) return null
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const fields = Object.fromEntries(new FormData(event.currentTarget))
        for (const name of ['smallStep', 'switchReason', 'resolution'])
          if (!fields[name]) delete fields[name]
        const action = modal === 'Resume' ? 'start' : (modal.toLowerCase() as Change['action'])
        act(
          current,
          {
            action,
            ...fields,
            ...(fields.units ? { units: Number(fields.units) } : { units: undefined }),
            ...(action === 'start' && active ? { activeId: active.id } : {}),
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
              placeholder={hints[current.area] ?? hints.Personal}
            />
          </label>
          <label>
            {questions[current.area] ?? questions.Personal}
            <textarea
              name="note"
              required
              minLength={8}
              placeholder="One specific takeaway · required"
            />
          </label>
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
              <input name="unit" maxLength={32} placeholder="problems" />
            </label>
          </div>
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
              {reasons.map((reason) => (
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
      {(modal === 'Resume' || modal === 'Unblock') && (
        <>
          {active && modal === 'Resume' && (
            <label>
              Why switch tasks?
              <select name="switchReason" defaultValue="">
                <option value="">Optional</option>
                {switchReasons.map((reason) => (
                  <option key={reason}>{reason}</option>
                ))}
              </select>
            </label>
          )}
          {active && modal === 'Resume' && (
            <label>
              Pause “{active.title}” and switch?
              <input
                name="switchNote"
                defaultValue={active.resume || active.next}
                placeholder="Leave a next step for the previous task"
              />
            </label>
          )}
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
          {modal === 'Resume' && active
            ? 'Pause & switch'
            : modal === 'Done'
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
