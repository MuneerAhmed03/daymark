import { weekdays, display, clock } from '../format'
import { request } from '../api'
import { Area } from '../components/Area'
import { useWorkspace } from '../workspace'

export function Routines() {
  const { routines, run, refresh } = useWorkspace()
  return (
    <>
      {!routines.length && (
        <p className="empty">
          Choose weekdays for a recurring activity. Each date gets its own ticket.
        </p>
      )}
      {routines.map((rule) => (
        <div className="row" key={rule.id}>
          <Area area={rule.area} />
          <div className="spacer">
            <strong>{rule.title}</strong>
            <small>
              {rule.days.map((index) => weekdays[index]).join(' · ')} {clock(rule.time)} · From{' '}
              {display(rule.date)}
            </small>
          </div>
          <button
            onClick={() => {
              if (confirm('Stop this routine and cancel untouched future tickets?'))
                run(async () => {
                  await request(`routines/${rule.id}/stop`, {})
                  await refresh()
                })
            }}
            disabled={!rule.enabled}
          >
            {rule.enabled ? 'Stop routine' : 'Stopped'}
          </button>
        </div>
      ))}
    </>
  )
}
