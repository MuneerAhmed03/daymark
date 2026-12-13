import { AreaField } from './AreaField'
import { weekday } from '../../../shared/model'

import { weekdays } from '../format'
import { request } from '../api'

import { useWorkspace } from '../workspace'

export function PlanForm() {
  const { modal, page, day, run, refresh, open, setToast, busy } = useWorkspace()
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        const input = Object.fromEntries(form)
        delete input.days
        run(async () => {
          const routine = modal === 'New routine'
          await request(
            routine ? 'routines' : 'tickets',
            routine
              ? { ...input, days: form.getAll('days').map(Number) }
              : { ...input, unplanned: form.has('unplanned') },
          )
          await refresh()
          open()
          setToast(routine ? 'Routine created' : input.date ? 'Ticket created' : 'Saved to Inbox')
        })
      }}
    >
      <label>
        {modal === 'Quick capture' ? 'Save a thought for later' : 'Title'}
        <input
          autoFocus
          name="title"
          maxLength={180}
          required
          pattern=".*\S.*"
          placeholder={modal === 'Quick capture' ? 'Remember to…' : 'What do you want to do?'}
        />
      </label>
      {modal !== 'Quick capture' && (
        <>
          <div className="fields">
            <AreaField />
            <label>
              {modal === 'New routine' ? 'Start date' : 'Date'}
              <input
                name="date"
                required={modal === 'New routine'}
                type="date"
                defaultValue={page === 'Inbox' && modal !== 'New routine' ? '' : day}
              />
            </label>
          </div>
          {modal === 'New routine' && (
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
                Time
                <input name="time" type="time" />
              </label>
              {modal !== 'New routine' && (
                <label className="inline">
                  <input type="checkbox" name="unplanned" />
                  Unplanned work that came up
                </label>
              )}
              <label>
                First action
                <input name="next" maxLength={4000} placeholder="Start with one concrete step" />
              </label>
              <label>
                Done when
                <input name="goal" maxLength={4000} placeholder="What will you have accomplished?" />
              </label>
              <label>
                Why this matters
                <input name="why" maxLength={4000} />
              </label>
              <div className="fields">
                <label>
                  Resource link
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
        {modal === 'Quick capture'
          ? 'Save to Inbox'
          : modal === 'New routine'
            ? 'Create routine'
            : 'Create ticket'}
      </button>
    </form>
  )
}
