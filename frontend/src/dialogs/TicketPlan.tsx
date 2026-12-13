import { statusLabel, FIELD } from '../constants'
import { ACTION } from '../../../shared/constants'
import { useRef, useState } from 'react'
import { Check, X, Pencil } from 'lucide-react'
import { closed, plan, type Ticket } from '../../../shared/model'
import { useWorkspace } from '../workspace'
import { AreaField } from './AreaField'
import { display, clock } from '../format'
import './ticketPlan.css'

type Field = 'title' | 'next' | 'goal' | 'why' | 'resume'
export function TicketPlan({ ticket }: { ticket: Ticket }) {
  const { act, busy, setError } = useWorkspace()
  const [editing, edit] = useState<Field>()
  const editor = useRef<HTMLTextAreaElement>(null)
  const writable = !closed.includes(ticket.status)
  const save = (updates: Record<string, unknown>) => {
    const result = plan.strip().safeParse({ ...ticket, ...updates })
    if (!result.success) {
      setError(result.error.issues[0].message)
      return
    }
    act(
      ticket,
      {
        action: ACTION.edit,
        plan: result.data,
        ...('resume' in updates ? { resume: String(updates.resume) } : {}),
      },
      true,
    )
  }
  function field(name: Field) {
    const title = name === 'title',
      label = FIELD[name],
      value = ticket[name]
    if (!writable) return value || null
    if (editing !== name)
      return (
        <button
          type="button"
          className="editable"
          aria-label={`Edit ${label}`}
          onClick={() => {
            setError('')
            edit(name)
          }}
        >
          {value || (name === 'goal' ? 'Add a goal' : 'Add a first step')}
          <Pencil />
        </button>
      )
    const cancel = () => {
      setError('')
      edit(undefined)
    }
    return (
      <span
        className="inlineEdit"
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault()
            e.stopPropagation()
            cancel()
          }
        }}
      >
        <textarea
          rows={title ? 1 : 3}
          ref={editor}
          autoFocus
          aria-label={label}
          defaultValue={value}
          maxLength={title ? 180 : 4000}
          onFocus={(e) => e.target.select()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              save({ [name]: e.currentTarget.value })
            }
          }}
        />
        <button
          type="button"
          disabled={busy}
          aria-label={`Save ${label}`}
          onClick={() => {
            if (editor.current) save({ [name]: editor.current.value })
          }}
        >
          <Check />
        </button>
        <button type="button" aria-label="Discard edit" onClick={cancel}>
          <X />
        </button>
      </span>
    )
  }
  return (
    <div className="ticket">
      <span className="badge">{statusLabel(ticket.status)}</span> {display(ticket.date)}{' '}
      {clock(ticket.time)}
      <h2>{field('title')}</h2>
      {(ticket.resume || ticket.next || writable) && (
        <div className="callout">
          <strong>{ticket.resume ? FIELD.resume : FIELD.next}</strong>
          <p>{field(ticket.resume ? 'resume' : 'next')}</p>
        </div>
      )}
      {(ticket.goal || writable) && (
        <p className="planLine">
          <strong>{FIELD.goal}:</strong> {field('goal')}
        </p>
      )}
      {ticket.why && (
        <p className="planLine">
          <strong>Why:</strong> {field('why')}
        </p>
      )}
      {ticket.link && (
        <a href={ticket.link} target="_blank" rel="noreferrer">
          Open resource ↗
        </a>
      )}
      {writable && (
        <details className="scheduleEdit">
          <summary>{ticket.date ? 'Schedule & details' : 'Schedule ticket & details'}</summary>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              save(Object.fromEntries(new FormData(e.currentTarget)))
            }}
          >
            <div className="fields">
              <AreaField />
              {!ticket.date && (
                <label>
                  {FIELD.date}
                  <input name="date" type="date" />
                </label>
              )}
              <label>
                {FIELD.time}
                <input type="time" name="time" defaultValue={ticket.time} />
              </label>
            </div>
            {ticket.resume && (
              <label>
                {FIELD.next}
                <input name="next" defaultValue={ticket.next} maxLength={4000} />
              </label>
            )}
            {!ticket.why && (
              <label>
                {FIELD.why}
                <input name="why" maxLength={4000} />
              </label>
            )}
            <div className="fields">
              <label>
                {FIELD.link}
                <input type="url" name="link" defaultValue={ticket.link} />
              </label>
              <label>
                Order
                <input
                  type="number"
                  required
                  min={0}
                  max={9999}
                  name="order"
                  defaultValue={ticket.order}
                />
              </label>
            </div>
            <button className="outline" disabled={busy}>
              Save details
            </button>
          </form>
        </details>
      )}
    </div>
  )
}
