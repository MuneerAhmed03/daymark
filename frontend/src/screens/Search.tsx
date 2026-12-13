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
    [filter, setFilter] = useState('All')
  const results = tickets
    .filter(
      (ticket) =>
        (page === 'Inbox'
          ? inbox.includes(ticket)
          : page === 'History'
            ? ticket.date <= today || ticket.version > 1
            : ticket.area === page) &&
        (filter === 'All' || filter === ticket.status) &&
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
      page === 'History'
        ? right.history.at(-1)!.at.localeCompare(left.history.at(-1)!.at)
        : sort(left, right),
    )

  return (
    <>
      {page === 'History' && <NeedsReview />}
      <div className="tools">
        <input
          placeholder="Search tickets or notes…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <select aria-label="Status" value={filter} onChange={(event) => setFilter(event.target.value)}>
          {['All', ...new Set(tickets.map((ticket) => ticket.status))].map((value) => (
            <option key={value} value={value}>
              {value === 'Planned' ? 'To do' : value}
            </option>
          ))}
        </select>
      </div>
      {section('Tickets', results, 'No tickets here yet.')}
    </>
  )
}
