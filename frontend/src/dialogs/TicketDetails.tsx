import { Play, Check } from 'lucide-react'
import { closed, isPast } from '../../../shared/model'
import { display, clock } from '../format'
import { request } from '../api'
import { useWorkspace } from '../workspace'

export function TicketDetails() {
  const {
    current,
    focus,
    toggleFocus,
    act,
    open,
    start,
    draftKey,
    busy,
    run,
    refresh,
    setToast,
    state,
  } = useWorkspace()
  if (!current) return null
  const past = isPast(current, state.today)
  const final = closed.includes(current.status)
  return (
    <>
      <div className="ticket">
        <span className="badge">{current.status}</span> {display(current.date)} {clock(current.time)}
        <h2>{current.title}</h2>
        <small>
          Source: {current.origin}
          {current.unplanned && ' · Unplanned work'}
        </small>
        {(current.resume || current.next) && (
          <div className="callout">
            <strong>{current.resume ? 'Resume here' : 'First action'}</strong>
            <p>{current.resume || current.next}</p>
          </div>
        )}
        {current.goal && (
          <p>
            <strong>Done when:</strong> {current.goal}
          </p>
        )}
        {current.why && (
          <p>
            <strong>Why:</strong> {current.why}
          </p>
        )}
        {current.link && (
          <a href={current.link} target="_blank" rel="noreferrer">
            Open resource ↗
          </a>
        )}
      </div>
      <div className="actions">
        {final ? (
          <button className="outline" onClick={() => act(current, { action: 'reopen' }, true)}>
            Reopen
          </button>
        ) : (
          <>
            {current.date === state.today && (
              <button onClick={() => toggleFocus(current)}>
                {focus === current ? 'Clear focus' : 'Focus'}
              </button>
            )}
            {current.status === 'Blocked' && !past && (
              <>
                <button onClick={() => act(current, { action: 'unblock' }, true)}>Unblock</button>
                <button onClick={() => open('Unblock', current)}>Unblock with note</button>
              </>
            )}
            {past || current.status === 'In progress' ? (
              <>
                <button className="primary" onClick={() => open('Done', current)}>
                  <Check />
                  Mark done
                </button>
                {!past && (
                  <button onClick={() => act(current, { action: 'pause' }, true)}>Pause</button>
                )}
                {!past && (
                  <button className="outline" onClick={() => open('Pause', current)}>
                    Pause with note
                  </button>
                )}
                <button className="outline" onClick={() => open('Partial', current)}>
                  Finish partial
                </button>
              </>
            ) : (
              <button className="dark" onClick={() => start(current, true)}>
                <Play />
                {current.status === 'Planned' ? 'Start' : 'Resume'}
              </button>
            )}
            {!past && current.status !== 'Blocked' && (
              <button className="outline" onClick={() => open('Block', current)}>
                Block
              </button>
            )}
            {current.date && (
              <button className="outline" onClick={() => open('Skip', current)}>
                Skip ticket
              </button>
            )}
            <button onClick={() => open('Edit', current)}>Edit</button>
          </>
        )}
      </div>
      <form
        key={current.version}
        onSubmit={(event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          const note = String(form.get('note'))
          act(
            current,
            form.has('checkpoint')
              ? { action: 'checkpoint', resume: note }
              : { action: 'comment', note },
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
          {!final && !past && (
            <label className="inline">
              <input type="checkbox" name="checkpoint" />
              Use as next step
            </label>
          )}
          <button className="outline" disabled={busy}>
            Save note
          </button>
        </div>
      </form>
      {!past && current.status === 'In progress' && (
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
                setToast('Saved to Inbox')
              })
            }}
          >
            <input required name="title" maxLength={180} placeholder="A thought for later…" />
            <button className="outline" disabled={busy}>
              Save to Inbox
            </button>
          </form>
        </details>
      )}
      <h3>Activity</h3>
      {[...current.history].reverse().map((entry, index) => (
        <div className="event" key={index}>
          <strong>
            {entry.action}{' '}
            {(entry.reason || entry.skipReason) && `· ${entry.reason || entry.skipReason}`}
          </strong>
          <small>{new Date(entry.at).toLocaleString('en-US', { timeZone: state.zone })}</small>
          {entry.plan && (
            <p>
              {entry.plan.title} · {entry.plan.date || 'Inbox'} {entry.plan.time}
            </p>
          )}
          {entry.evidence && (
            <p>
              Evidence: {entry.evidence} {entry.units} {entry.unit}
            </p>
          )}
          {entry.previousStatus && entry.previousStatus !== entry.newStatus && (
            <p>
              {entry.previousStatus} → {entry.newStatus}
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
      {!final && (
        <div className="actions">
          <button onClick={() => open('Cancel', current)}>Cancel ticket</button>
        </div>
      )}
    </>
  )
}
