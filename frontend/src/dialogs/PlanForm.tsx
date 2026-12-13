import { AreaField } from './AreaField'
import { plan, weekday } from '../../../shared/model'

import { weekdays } from '../format'
import { request } from '../api'

import { useWorkspace } from '../workspace'

export function PlanForm() {
  const { modal, current, page, day, act, setError, run, refresh, open, setToast, busy } =
    useWorkspace()
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        const input = Object.fromEntries(form)
        delete input.days
        if (current) {
          const validated = plan.safeParse(input)
          if (!validated.success) {
            setError(validated.error.issues[0].message)
            return
          }
          act(current, { action: 'edit', plan: validated.data }, true)
          return
        }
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
          defaultValue={current?.title}
          placeholder={modal === 'Quick capture' ? 'Remember to…' : 'What do you want to do?'}
        />
      </label>
      {modal !== 'Quick capture' && (
        <>
          <div className="fields">
            <AreaField />
            <label>
              {modal === 'New routine' ? 'Start date' : current?.date ? 'Ticket date' : 'Date'}
              <input
                name="date"
                readOnly={Boolean(current?.date)}
                required={modal === 'New routine'}
                type="date"
                defaultValue={current?.date ?? (page === 'Inbox' && modal !== 'New routine' ? '' : day)}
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
                <input name="time" type="time" defaultValue={current?.time} />
              </label>
              {!current && modal !== 'New routine' && (
                <label className="inline">
                  <input type="checkbox" name="unplanned" />
                  Unplanned work that came up
                </label>
              )}
              <label>
                First action
                <input
                  name="next"
                  maxLength={4000}
                  defaultValue={current?.next}
                  placeholder="Start with one concrete step"
                />
              </label>
              <label>
                Done when
                <input
                  name="goal"
                  maxLength={4000}
                  defaultValue={current?.goal}
                  placeholder="What will you have accomplished?"
                />
              </label>
              <label>
                Why this matters
                <input name="why" maxLength={4000} defaultValue={current?.why} />
              </label>
              <div className="fields">
                <label>
                  Resource link
                  <input
                    name="link"
                    type="url"
                    pattern="https?://.+"
                    placeholder="https://…"
                    defaultValue={current?.link}
                  />
                </label>
                <label>
                  Order · lower first
                  <input
                    name="order"
                    type="number"
                    min="0"
                    max="9999"
                    defaultValue={current?.order ?? 50}
                  />
                </label>
              </div>
            </div>
          </details>
        </>
      )}
      <button disabled={busy} className="primary">
        {modal === 'Quick capture'
          ? 'Save to Inbox'
          : modal === 'Edit'
            ? 'Save changes'
            : modal === 'New routine'
              ? 'Create routine'
              : 'Create ticket'}
      </button>
    </form>
  )
}
