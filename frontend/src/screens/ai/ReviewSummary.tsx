import { DIALOG } from '../../constants'
import type { ReviewResult } from '../../../../shared/ai-review'
import { key } from '../../../../shared/model'
import { useWorkspace } from '../../workspace'

export function ReviewSummary({ review }: { review: ReviewResult }) {
  const { tickets, open } = useWorkspace()

  function citations(ticketIds: number[]) {
    const sources = [...new Set(ticketIds)].flatMap((id) => {
      const ticket = tickets.find((entry) => entry.id === id)
      return ticket ? [ticket] : []
    })
    if (!sources.length) return null
    return (
      <div className="aiSources">
        {sources.map((ticket) => (
          <button
            key={ticket.id}
            className="outline"
            onClick={() => open(DIALOG.ticket, ticket)}
            aria-label={`Open ${key(ticket.id)}: ${ticket.title}`}
          >
            {key(ticket.id)}
          </button>
        ))}
      </div>
    )
  }

  return (
    <div className="aiSummary" aria-live="polite">
      <h3 className="aiHeadline">{review.headline}</h3>
      <div className="aiFindings">
        <article>
          <h3>What moved forward</h3>
          <p>{review.progress.text}</p>
          {citations(review.progress.ticketIds)}
        </article>
        <article>
          <h3>What got in the way</h3>
          <p>{review.friction.text}</p>
          {citations(review.friction.ticketIds)}
        </article>
      </div>
      <article className="aiExperiment">
        <h3>Try next week</h3>
        <p>{review.experiment.text}</p>
        {citations(review.experiment.ticketIds)}
      </article>
    </div>
  )
}
