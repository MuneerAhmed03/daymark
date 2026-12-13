import { Repeat2, ArrowRight, Play, MoreHorizontal, CircleCheck, Clock3 } from 'lucide-react'
import { closed, isPast, key, Ticket } from '../../../shared/model'

import { display, clock } from '../format'
import { Area } from '../components/Area'
import { useWorkspace } from '../workspace'

export function useTicketList() {
  const { page, day, today, open, start, state, focus, toggleFocus } = useWorkspace()
  function row(ticket: Ticket) {
    const final = closed.includes(ticket.status),
      review = !final && isPast(ticket, today),
      main = ticket.status === 'Planned',
      Icon = final ? CircleCheck : review || ticket.status === 'In progress' ? ArrowRight : Play
    return (
      <div key={ticket.id} className={'row ' + (final ? 'final' : '')}>
        <button className="rowmain" onClick={() => open('Ticket', ticket)}>
          <Area area={ticket.area} />
          <span className="text">
            <strong>{ticket.title}</strong>
            <small>
              {key(ticket.id)} <i>·</i> {ticket.area || 'Uncategorized'}
              {ticket.routineId && <Repeat2 size={14} />}
            </small>
          </span>
        </button>
        {!main && <span className={'badge ' + ticket.status.split(' ')[0]}>{ticket.status}</span>}
        <span className="when">
          {page === 'History' || state.areas.includes(page) || ticket.date !== day ? (
            display(ticket.date)
          ) : ticket.time ? (
            <>
              <Clock3 size={14} />
              {clock(ticket.time)}
            </>
          ) : (
            'Anytime'
          )}
        </span>
        <button
          className="start"
          aria-label={(review ? 'Review ' : 'Open or start ') + ticket.title}
          onClick={() =>
            review || final || ticket.status === 'In progress' ? open('Ticket', ticket) : start(ticket)
          }
        >
          <Icon size={15} />
        </button>
        {!review && !final && ticket.date === today && (
          <button aria-pressed={focus === ticket} onClick={() => toggleFocus(ticket)}>
            {focus === ticket ? 'Unfocus' : 'Focus'}
          </button>
        )}
        <button aria-label={'Options for ' + ticket.title} onClick={() => open('Ticket', ticket)}>
          <MoreHorizontal />
        </button>
      </div>
    )
  }
  function section(label: string, list: Ticket[], empty = '') {
    return list.length || empty ? (
      <section>
        <div className="sectionTitle">
          <h2>{label}</h2>
          <span className="count">{list.length}</span>
        </div>
        {list.length ? <div className="list">{list.map(row)}</div> : <p className="empty">{empty}</p>}
      </section>
    ) : null
  }
  return { section, row }
}
