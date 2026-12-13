import { DIALOG, LABEL, statusLabel } from '../constants'
import { STATUS, ACTION, PAGE } from '../../../shared/constants'
import { Play, Check } from 'lucide-react'
import { closed, isPast } from '../../../shared/model'
import { TicketPlan } from './TicketPlan'
import { request } from '../api'
import { useWorkspace } from '../workspace'

export function TicketDetails() {
  const { current, act, open, start, draftKey, busy, run, refresh, setToast, state } = useWorkspace()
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
      <form
        key={current.version}
        onSubmit={(event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          const note = String(form.get('note'))
          act(
            current,
            form.has(ACTION.checkpoint)
              ? { action: ACTION.checkpoint, resume: note }
              : { action: ACTION.comment, note },
            true,
          )
        }}
      >
        <textarea
          name="note"
          required
          defaultValue={localStorage.getItem(draftKey) || ''}
          onChange={(event) => localStorage.setItem(draftKey, event.target.value)}
          placeholder="Add progress or a thought…"
        />
        <div className="line">
          {!final && current.date && !past && (
            <label className="inline">
              <input type="checkbox" name={ACTION.checkpoint} />
              Use as next step
            </label>
          )}
          <button className="outline" disabled={busy}>
            Save note
          </button>
        </div>
      </form>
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
      <h3>Activity</h3>
      {[...current.history].reverse().map((entry, index) => (
        <div className="event" key={index}>
          <strong>
            {entry.action === ACTION.todo ? 'Returned to To do' : entry.action}{' '}
            {(entry.reason || entry.skipReason) && `· ${entry.reason || entry.skipReason}`}
          </strong>
          <small>{new Date(entry.at).toLocaleString('en-US', { timeZone: state.zone })}</small>
          {entry.plan && (
            <p>
              {entry.plan.title} · {entry.plan.date || PAGE.inbox} {entry.plan.time}
            </p>
          )}
          {entry.evidence && (
            <p>
              Evidence: {entry.evidence} {entry.units} {entry.unit}
            </p>
          )}
          {entry.previousStatus && entry.previousStatus !== entry.newStatus && (
            <p>
              {statusLabel(entry.previousStatus)} → {statusLabel(entry.newStatus)}
            </p>
          )}
          {entry.switchReason && <p>Switch: {entry.switchReason}</p>}
          {entry.resolution && entry.resolution !== entry.note && (
            <p>What helped: {entry.resolution}</p>
          )}
          {entry.question && <strong>{entry.question}</strong>}
          {entry.interruptedBy && <p>Interrupted by DM-{entry.interruptedBy}</p>}{' '}
          {entry.note && <p>{entry.note}</p>}
          {entry.smallStep && (
            <p>
              Tried a small first step: {entry.smallStep}
              {entry.smallStepNote && ` · ${entry.smallStepNote}`}
            </p>
          )}
          {entry.resume && <p>Next: {entry.resume}</p>}
        </div>
      ))}
    </>
  )
}
