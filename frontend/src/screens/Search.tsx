import { statusLabel, LABEL } from '../constants'
import { PAGE } from '../../../shared/constants'
import { NeedsReview } from './NeedsReview'
import { useState } from 'react'

import { key } from '../../../shared/model'
import { sort } from '../format'
import { useWorkspace } from '../workspace'
import { useTicketList } from '../components/TicketList'

export function Search() {
  const { page, tickets, today, inbox } = useWorkspace()
  const { section } = useTicketList()
  const [query, setQuery] = useState(''),
    [filter, setFilter] = useState<string>(LABEL.all)
  const results = tickets
    .filter(
      (ticket) =>
        (page === PAGE.inbox
          ? inbox.includes(ticket)
          : page === PAGE.history
            ? ticket.date <= today || ticket.version > 1
            : ticket.area === page) &&
        (page === PAGE.inbox || filter === LABEL.all || filter === ticket.status) &&
        [
          key(ticket.id),
          ticket.title,
          ticket.area,
          ticket.next,
          ticket.link,
          ticket.resume,
          JSON.stringify(ticket.history),
        ]
          .join(' ')
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort((left, right) =>
      page === PAGE.history
        ? right.history.at(-1)!.at.localeCompare(left.history.at(-1)!.at)
        : sort(left, right),
    )

  return (
    <>
      {page === PAGE.history && <NeedsReview />}
      <div className="tools">
        <input
          placeholder={page === PAGE.inbox ? 'Search captures…' : 'Search tickets or comments…'}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {page !== PAGE.inbox && (
          <select
            aria-label="Status"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
          >
            {[LABEL.all, ...new Set(tickets.map((ticket) => ticket.status))].map((value) => (
              <option key={value} value={value}>
                {statusLabel(value)}
              </option>
            ))}
          </select>
        )}
      </div>
      {page === PAGE.inbox
        ? section(
            'Captures',
            results,
            query ? 'No matching captures.' : 'Use Quick capture to save a thought for later.',
          )
        : section('Tickets', results, 'No tickets here yet.')}
    </>
  )
}
