import { DIALOG, LABEL, FIELD } from '../constants'
import { PAGE } from '../../../shared/constants'
import { AreaField } from './AreaField'
import { weekday } from '../../../shared/model'

import { weekdays } from '../format'
import { request } from '../api'

import { useWorkspace } from '../workspace'

export function PlanForm() {
  const { modal, page, day, run, refresh, open, setToast, busy } = useWorkspace()
  const routine = modal === DIALOG.newRoutine
  const capture = modal === DIALOG.capture
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        const input = Object.fromEntries(form)
        delete input.days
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
              <input
                name="date"
                required={routine}
                type="date"
                defaultValue={page === PAGE.inbox && !routine ? '' : day}
              />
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
          <details>
            <summary>More details</summary>
            <div className="editor">
              <label>
                {FIELD.time}
                <input name="time" type="time" />
              </label>
              {!routine && (
                <label className="inline">
                  <input type="checkbox" name="unplanned" />
                  {LABEL.adhoc}
                </label>
              )}
              <label>
                {FIELD.next}
                <input name="next" maxLength={4000} placeholder="Start with one concrete step" />
              </label>
              <label>
                {FIELD.goal}
                <input name="goal" maxLength={4000} placeholder="What will you have accomplished?" />
              </label>
              <label>
                {FIELD.why}
                <input name="why" maxLength={4000} />
              </label>
              <div className="fields">
                <label>
                  {FIELD.link}
                  <input name="link" type="url" pattern="https?://.+" placeholder="https://…" />
                </label>
                <label>
                  Order · lower first
                  <input name="order" type="number" min="0" max="9999" defaultValue={50} />
                </label>
              </div>
            </div>
          </details>
        </>
      )}
      <button disabled={busy} className="primary">
        {capture ? LABEL.saveToInbox : routine ? 'Create routine' : 'Create ticket'}
      </button>
    </form>
  )
}
