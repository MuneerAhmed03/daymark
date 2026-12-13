import { closed, isPast } from '../../../shared/model'
import { useTicketList } from '../components/TicketList'
import { useWorkspace } from '../workspace'

export function NeedsReview() {
  const { tickets, today } = useWorkspace()
  const { row } = useTicketList()
  const unresolved = tickets
    .filter((ticket) => isPast(ticket, today) && !closed.includes(ticket.status))
    .sort((left, right) => right.date.localeCompare(left.date))

  if (!unresolved.length) return null
  return (
    <details className="delivered">
      <summary>Needs review · {unresolved.length}</summary>
      <p>Record what happened on each ticket’s day.</p>
      {unresolved.map(row)}
    </details>
  )
}
