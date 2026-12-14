import { useState } from 'react'
import { ACTION, HISTORY, PAGE } from '../../../shared/constants'
import { closed, isPast, type Ticket, type Entry } from '../../../shared/model'
import { LABEL, statusLabel } from '../constants'
import { useWorkspace } from '../workspace'

function CommentForm({ ticket }: { ticket: Ticket }) {
  const { act, busy, today, draftKey } = useWorkspace()
  const canSetNext = ticket.date && !isPast(ticket, today) && !closed.includes(ticket.status)
  return (
    <form
      key={ticket.version}
      onSubmit={(event) => {
        event.preventDefault()
        const form = new FormData(event.currentTarget)
        const note = String(form.get('note'))
        act(
          ticket,
          form.has(ACTION.checkpoint)
            ? { action: ACTION.checkpoint, resume: note }
            : { action: ACTION.comment, note },
          true,
        )
      }}
    >
      <textarea
        name="note"
        aria-label="Comment"
        maxLength={4000}
        required
        defaultValue={localStorage.getItem(draftKey) || ''}
        onChange={(event) => localStorage.setItem(draftKey, event.target.value)}
        placeholder="Add a comment…"
      />
      <div className="line">
        {canSetNext && (
          <label className="inline">
            <input type="checkbox" name={ACTION.checkpoint} />
            Use as next step
          </label>
        )}
        <button className="outline" disabled={busy}>
          Add comment
        </button>
      </div>
    </form>
  )
}

function HistoryEntry({ entry, scheduled }: { entry: Entry; scheduled: boolean }) {
  return (
    <>
      <strong>
        {scheduled
          ? `${PAGE.inbox} → ${LABEL.todo}`
          : entry.action === HISTORY.created
            ? 'Created'
            : entry.action === ACTION.todo
              ? 'Returned to To do'
              : entry.action[0].toUpperCase() + entry.action.slice(1)}
        {(entry.reason || entry.skipReason) && ` · ${entry.reason || entry.skipReason}`}
      </strong>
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
      {!scheduled && entry.previousStatus && entry.previousStatus !== entry.newStatus && (
        <p>
          {statusLabel(entry.previousStatus)} → {statusLabel(entry.newStatus)}
        </p>
      )}
      {entry.switchReason && <p>Switch: {entry.switchReason}</p>}
      {entry.resolution && entry.resolution !== entry.note && <p>What helped: {entry.resolution}</p>}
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
    </>
  )
}

export function TicketActivity({ ticket }: { ticket: Ticket }) {
  const { state } = useWorkspace()
  const [comments, showComments] = useState(true)
  const scheduledIndex =
    ticket.history[0]?.plan?.date === '' ? ticket.history.findIndex((e) => e.plan?.date) : -1
  const entries = ticket.history
    .map((entry, index) => ({ entry, index }))
    .filter(({ entry, index }) =>
      comments
        ? entry.action === ACTION.comment || entry.action === ACTION.checkpoint
        : entry.action === HISTORY.created ||
          index === scheduledIndex ||
          (entry.previousStatus && entry.previousStatus !== entry.newStatus),
    )
    .reverse()
  return (
    <div className="ticketActivity">
      <div className="activityTabs" role="group" aria-label="Ticket activity">
        <button type="button" aria-pressed={comments} onClick={() => showComments(true)}>
          {LABEL.comments}
        </button>
        <button type="button" aria-pressed={!comments} onClick={() => showComments(false)}>
          {PAGE.history}
        </button>
      </div>
      <div hidden={!comments}>
        <CommentForm ticket={ticket} />
      </div>
      {comments && !entries.length && <small>No comments yet.</small>}
      {entries.map(({ entry, index }) => (
        <div className="event" key={index}>
          <small>{new Date(entry.at).toLocaleString('en-US', { timeZone: state.zone })}</small>
          {comments ? (
            <p>
              {entry.action === ACTION.checkpoint && <strong>Next step: </strong>}
              {entry.note || entry.resume}
            </p>
          ) : (
            <HistoryEntry entry={entry} scheduled={index === scheduledIndex} />
          )}
        </div>
      ))}
    </div>
  )
}
