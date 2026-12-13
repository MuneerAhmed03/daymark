import { ArrowRight, Pin } from 'lucide-react'
import { key, type Ticket } from '../../../shared/model'
import { clock, display } from '../format'
import { useWorkspace } from '../workspace'
import { Landscape } from './Landscape'

export function PinnedBanner({ ticket }: { ticket: Ticket }) {
  const { today, open, start } = useWorkspace()
  return (
    <article className="hero">
      <Landscape />
      <div className="heroContent">
        <div className="meta">
          <span className="live">
            <Pin size={14} /> Pinned ·{ticket.status === 'Planned' ? 'To do' : ticket.status}
          </span>
          {key(ticket.id)} <i>·</i> {ticket.area || 'Uncategorized'}
          {ticket.date !== today && <span>· {display(ticket.date)}</span>}
        </div>
        <h2>{ticket.title}</h2>
        <p>
          {ticket.resume ||
            ticket.next ||
            ticket.goal ||
            (ticket.time ? clock(ticket.time) : 'One step at a time.')}
        </p>
        <div className="actions">
          <button
            className="dark"
            onClick={() => (ticket.status === 'In progress' ? open('Now', ticket) : start(ticket))}
          >
            {ticket.status === 'In progress'
              ? 'Continue ticket'
              : ticket.status !== 'Planned'
                ? 'Resume ticket'
                : 'Start ticket'}{' '}
            <ArrowRight />
          </button>
        </div>
      </div>
    </article>
  )
}
