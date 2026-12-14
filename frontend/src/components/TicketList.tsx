import { DIALOG } from '../constants'
import { STATUS, PAGE } from '../../../shared/constants'
import { Repeat2, ArrowRight, Play, CircleCheck, Clock3 } from 'lucide-react'
import { closed, isPast, key, Ticket } from '../../../shared/model'

import { display, clock } from '../format'
import { TicketMenu } from './TicketMenu'
import { Area } from '../components/Area'
import { useWorkspace } from '../workspace'

export function useTicketList() {
  const { page, day, today, open, start, state } = useWorkspace()
  function row(ticket: Ticket) {
    const final = closed.includes(ticket.status),
      review = !final && isPast(ticket, today),
      main = ticket.status === STATUS.planned,
      Icon = final ? CircleCheck : review || ticket.status === STATUS.inProgress ? ArrowRight : Play
    return (
      <div key={ticket.id} className={'row ' + (final ? 'final' : '')}>
        <button className="rowmain" onClick={() => open(DIALOG.ticket, ticket)}>
          {ticket.area && <Area area={ticket.area} />}
          <span className="text">
            <strong>{ticket.title}</strong>
            <small>
              {key(ticket.id)}
              {ticket.area && (
                <>
                  {' '}
                  <i>·</i> {ticket.area}
                </>
              )}
              {ticket.routineId && <Repeat2 size={14} />}
            </small>
          </span>
        </button>
        {!ticket.date && !final ? (
          <button className="outline createTicket" onClick={() => open(DIALOG.createTicket, ticket)}>
            {DIALOG.createTicket}
          </button>
        ) : (
          <>
            {!main && <span className={'badge ' + ticket.status.split(' ')[0]}>{ticket.status}</span>}
            <span className="when">
              {page === PAGE.history || state.areas.includes(page) || ticket.date !== day ? (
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
                review || final || ticket.status === STATUS.inProgress
                  ? open(DIALOG.ticket, ticket)
                  : start(ticket)
              }
            >
              <Icon size={15} />
            </button>
          </>
        )}
        <TicketMenu ticket={ticket} />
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
