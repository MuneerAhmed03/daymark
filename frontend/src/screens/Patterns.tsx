import { LABEL, workPatternSummary } from '../constants'
import type { patterns } from '../../../shared/patterns'
import { key } from '../../../shared/model'

export function Patterns({ data }: { data: ReturnType<typeof patterns> }) {
  const { steps, starts, switches, unplanned, unknownPlan, origins, routines } = data
  return (
    <section>
      <h2>Work patterns</h2>
      <p>
        {origins
          .filter((row) => row.count)
          .map((row) => `${row.count} ${row.origin}`)
          .join(' · ')}
      </p>
      <p>
        {workPatternSummary(unplanned, switches.length)}
        {unknownPlan > 0 && ` · ${unknownPlan} without planning data`}
      </p>
      {switches.length > 0 && (
        <details>
          <summary>Task switches</summary>
          {switches.map((item, index) => (
            <p key={index}>
              {key(item.from)} → {item.to ? key(item.to) : LABEL.interruption} ·{' '}
              {item.reason || LABEL.noReason}
            </p>
          ))}
        </details>
      )}
      {starts.length > 0 && (
        <details>
          <summary>
            First starts · {starts.filter((row) => row.actual > row.planned).length} of {starts.length}{' '}
            after scheduled time
          </summary>
          {starts.map((row) => (
            <p key={row.id}>
              {key(row.id)} · {row.planned} → {row.actual}
            </p>
          ))}
        </details>
      )}
      {steps.some((row) => row.count > 0) && (
        <details>
          <summary>Small first steps</summary>
          <p>Only tickets with an answer are included.</p>
          {steps
            .filter((row) => row.count)
            .map((row) => (
              <p key={row.answer}>
                {row.answer} · {row.done} of {row.count} completed
              </p>
            ))}
        </details>
      )}
      {routines.length > 0 && (
        <details>
          <summary>Routine outcomes</summary>
          {routines.map((row) => (
            <p key={row.id}>
              #{row.id} {row.title} · {row.done} of {row.count} completed
            </p>
          ))}
        </details>
      )}
    </section>
  )
}
