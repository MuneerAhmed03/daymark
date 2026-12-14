import { DIALOG, LABEL, FIELD } from '../constants'
import { ACTION } from '../../../shared/constants'
import { AreaField } from './AreaField'
import { weekday, plan } from '../../../shared/model'

import { weekdays } from '../format'
import { request } from '../api'

import { useWorkspace } from '../workspace'

export function PlanForm() {
  const { modal, current, day, today, act, run, refresh, open, setToast, setError, busy } =
    useWorkspace()
  const source = modal === DIALOG.createTicket ? current : undefined
  if (modal === DIALOG.createTicket && (!source || source.date))
    return <p>This capture is no longer in Inbox.</p>
  const routine = modal === DIALOG.newRoutine
  const capture = modal === DIALOG.capture
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        const input = Object.fromEntries(form)
        delete input.days
        if (source) {
          const result = plan.safeParse(input)
          if (!result.success) return setError(result.error.issues[0].message)
          return act(source, { action: ACTION.edit, plan: result.data })
        }
        run(async () => {
          await request(
            routine ? 'routines' : 'tickets',
            routine
              ? { ...input, days: form.getAll('days').map(Number) }
              : { ...input, unplanned: form.has('unplanned') },
          )
          await refresh()
          open()
          setToast(routine ? 'Routine created' : input.date ? 'Ticket created' : LABEL.savedToInbox)
        })
      }}
    >
      <label>
        {capture ? 'Save a thought for later' : FIELD.title}
        <input
          defaultValue={source?.title}
          autoFocus
          name="title"
          maxLength={180}
          required
          pattern=".*\S.*"
          placeholder={capture ? 'Remember to…' : 'What do you want to do?'}
        />
      </label>
      {!capture && (
        <>
          <div className="fields">
            <AreaField />
            <label>
              {routine ? 'Start date' : FIELD.date}
              <input name="date" required type="date" defaultValue={source ? today : day} />
            </label>
          </div>
          {routine && (
            <div className="days">
              {weekdays.map((name, index) => (
                <label key={name}>
                  <input
                    type="checkbox"
                    name="days"
                    value={index}
                    defaultChecked={index === weekday(day)}
                  />
                  {name}
                </label>
              ))}
            </div>
          )}
          {source && <small>Creates a ticket in {LABEL.todo} for the selected date.</small>}
          <details>
            <summary>More details</summary>
            <div className="editor">
              <label>
                {FIELD.time}
                <input name="time" defaultValue={source?.time} type="time" />
              </label>
              {!routine && !source && (
                <label className="inline">
                  <input type="checkbox" name="unplanned" />
                  {LABEL.adhoc}
                </label>
              )}
              <label>
                {FIELD.next}
                <input
                  name="next"
                  defaultValue={source?.next}
                  maxLength={4000}
                  placeholder="Start with one concrete step"
                />
              </label>
              <label>
                {FIELD.goal}
                <input
                  name="goal"
                  defaultValue={source?.goal}
                  maxLength={4000}
                  placeholder="What will you have accomplished?"
                />
              </label>
              <label>
                {FIELD.why}
                <input name="why" defaultValue={source?.why} maxLength={4000} />
              </label>
              <label>
                {FIELD.link}
                <input
                  name="link"
                  defaultValue={source?.link}
                  type="url"
                  pattern="https?://.+"
                  placeholder="https://…"
                />
              </label>
            </div>
          </details>
        </>
      )}
      <button disabled={busy} className="primary">
        {capture ? LABEL.saveToInbox : routine ? 'Create routine' : DIALOG.createTicket}
      </button>
    </form>
  )
}
