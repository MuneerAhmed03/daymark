import { DIALOG, LABEL } from '../constants'
import { STEP } from '../../../shared/constants'
import { type summarize } from '../../../shared/reports'
import { key } from '../../../shared/model'
import { display } from '../format'
import { useWorkspace } from '../workspace'

type Skips = ReturnType<typeof summarize>['skips']

export function SkipReport({ skips }: { skips: Skips }) {
  const { open, tickets } = useWorkspace()
  return (
    <section>
      <h2>Why tickets were skipped</h2>
      {!skips.length && <p>No skipped tickets in these plans.</p>}
      {[...new Set(skips.map((s) => s.reason))].map((reason) => {
        const items = skips.filter((item) => item.reason === reason)
        if (!items.length) return null
        return (
          <details key={reason ?? 'legacy'}>
            <summary>
              {reason ?? LABEL.noReason} · {items.length} ·{' '}
              {items.filter((item) => item.smallStep === STEP.yes).length} tried a first step
            </summary>
            {items.map((item) => (
              <button
                key={item.id}
                className="note"
                onClick={() =>
                  open(
                    DIALOG.ticket,
                    tickets.find((ticket) => ticket.id === item.id),
                  )
                }
              >
                {display(item.date)} · {key(item.id)} · {item.title}
                {item.smallStep && ` · Tried a small first step: ${item.smallStep}`}
              </button>
            ))}
          </details>
        )
      })}
    </section>
  )
}
