import { DIALOG, LABEL } from '../constants'
import { STATUS } from '../../../shared/constants'
import { Play, Check } from 'lucide-react'
import { closed, isPast } from '../../../shared/model'
import { TicketActivity } from './TicketActivity'
import { TicketPlan } from './TicketPlan'
import { request } from '../api'
import { useWorkspace } from '../workspace'

export function TicketDetails() {
  const { current, open, start, busy, run, refresh, setToast, state } = useWorkspace()
  if (!current) return null
  const past = isPast(current, state.today)
  const final = closed.includes(current.status)
  return (
    <>
      <TicketPlan key={`plan-${current.version}`} ticket={current} />
      {!final && !current.date && (
        <button className="primary" onClick={() => open(DIALOG.createTicket, current)}>
          {DIALOG.createTicket}
        </button>
      )}
      {!final && current.date && (
        <div className="actions">
          {past || current.status === STATUS.inProgress ? (
            <button className="primary" onClick={() => open(DIALOG.done, current)}>
              <Check />
              Mark done
            </button>
          ) : (
            <button className="dark" onClick={() => start(current, true)}>
              <Play />
              {current.status === STATUS.blocked ? 'Resume' : 'Start'}
            </button>
          )}
          {!past && current.status !== STATUS.blocked && (
            <button className="outline" onClick={() => open(DIALOG.block, current)}>
              {DIALOG.block}
            </button>
          )}
          {current.date && (
            <button className="outline" onClick={() => open(DIALOG.skip, current)}>
              {DIALOG.skip}
            </button>
          )}
        </div>
      )}

      {!past && current.status === STATUS.inProgress && (
        <details>
          <summary>Quick capture to Inbox</summary>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              const form = event.currentTarget
              const title = new FormData(form).get('title')
              run(async () => {
                await request('tickets', { title })
                form.reset()
                await refresh()
                form.closest('details')?.removeAttribute('open')
                setToast(LABEL.savedToInbox)
              })
            }}
          >
            <input required name="title" maxLength={180} placeholder="A thought for later…" />
            <button className="outline" disabled={busy}>
              {LABEL.saveToInbox}
            </button>
          </form>
        </details>
      )}
      <TicketActivity ticket={current} />
    </>
  )
}
