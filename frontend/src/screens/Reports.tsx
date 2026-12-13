import { DIALOG, LABEL, workPatternSummary } from '../constants'
import { STATUS, ACTION, DEFAULT_LABEL } from '../../../shared/constants'
import { Patterns } from './Patterns'
import { summarize } from '../../../shared/reports'
import { useState } from 'react'
import { Download } from 'lucide-react'
import { closed, shift, key } from '../../../shared/model'
import { display } from '../format'
import { download } from '../api'

import { useWorkspace } from '../workspace'
import { useTicketList } from '../components/TicketList'
import { SkipReport } from './SkipReport'
import { AiWeeklyReview } from './ai/AiWeeklyReview'

function reviewText(report: ReturnType<typeof summarize>) {
  return [
    `# Daymark review · ${report.from} to ${report.to}`,
    '',
    `${report.done} of ${report.planned} original commitments complete. Totals omit cancelled plans and areas hidden from reports.`,
    '',
    '## Work patterns',
    workPatternSummary(report.patterns.unplanned, report.patterns.switches.length),
    ...report.patterns.switches.map(
      (item) =>
        `- ${key(item.from)} → ${item.to ? key(item.to) : LABEL.interruption}: ${item.reason || LABEL.noReason}`,
    ),
    ...report.patterns.steps
      .filter((row) => row.count)
      .map((row) => `- Tried a small first step: ${row.answer} · ${row.done}/${row.count} completed`),
    '',
    '## Original plans',
    ...report.groups.map(
      (group) =>
        `- ${group.area || DEFAULT_LABEL.area}: ${group.started}/${group.planned} started, ${group.done} done, ${group.partial} partial, ${group.blocked} blocked, ${group.skipped} skipped, ${group.moved} moved.`,
    ),
    '',
    '## Results finished in this period',
    ...report.delivered.map(
      ({ id, title, day, outcome }) =>
        `- ${day} · ${key(id)} ${title} (${outcome.action}) ${outcome.units ?? ''} ${outcome.unit ?? ''}\n  Evidence: ${outcome.evidence}\n  ${outcome.question ?? DEFAULT_LABEL.reflection}: ${outcome.note}`,
    ),
    '',
    '## Skipped tickets on original plans',
    ...report.skips.map(
      (item) =>
        `- ${item.date} · ${key(item.id)} ${item.title}: ${item.reason ?? LABEL.noReason}${item.smallStep ? ` · Tried a small first step: ${item.smallStep}` : ''}${item.smallStepNote ? ` · ${item.smallStepNote}` : ''}${item.note ? ` · ${item.note}` : ''}`,
    ),
    '',
    '## Blockers on original plans',
    ...report.blocks.map(
      (block) =>
        `- ${key(block.id)} ${block.reason}: ${block.note}${block.resumed ? ' · Resumed' : ''}${block.resolution ? ` · ${block.resolution}` : ''}`,
    ),
  ].join('\n')
}

export function Reports() {
  const { state, tickets, today, open } = useWorkspace()
  const { section } = useTicketList()
  const [from, setFrom] = useState(shift(today, -6)),
    [to, setTo] = useState(today)
  const report = summarize(tickets, from, to, state.zone, state.areaConfigs)
  const progress = tickets.filter((ticket) => report.ids.includes(ticket.id))

  return (
    <>
      <div className="tools">
        <label>
          From
          <input type="date" value={from} max={to} onChange={(event) => setFrom(event.target.value)} />
        </label>
        <label>
          Through
          <input type="date" value={to} min={from} onChange={(event) => setTo(event.target.value)} />
        </label>
        <button
          className="outline"
          onClick={() => download('review.json', JSON.stringify(report, null, 2))}
          disabled={!from || !to || from > to}
        >
          <Download />
          JSON
        </button>
        <button
          className="outline"
          disabled={!from || !to || from > to}
          onClick={() => download(`review-${from}-${to}.md`, reviewText(report))}
        >
          <Download />
          Summary
        </button>
      </div>
      {!from || !to || from > to ? (
        <p>Choose a valid date range.</p>
      ) : (
        <>
          <div className="stats">
            {[
              [report.planned, STATUS.planned],
              [report.done, LABEL.completed],
              [report.blocks.length, 'Blocks'],
              [report.blocks.filter((block) => block.resumed).length, 'Resumed after block'],
            ].map(([value, name]) => (
              <div key={name}>
                <h2>{value}</h2>
                <small>{name}</small>
              </div>
            ))}
          </div>
          <AiWeeklyReview from={from} to={to} />
          <details className="delivered">
            <summary>Finished during this period · {report.delivered.length} results</summary>
            <p>
              Includes partial results and earlier plans finished in this period. Open a result to see
              evidence.
            </p>
            {report.delivered.map((item) => (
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
                {display(item.day)} · {item.title} · {item.outcome.action} {item.outcome.units}{' '}
                {item.outcome.unit}
              </button>
            ))}
          </details>
          <h2>Outcomes by area</h2>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {[
                    'Area',
                    STATUS.planned,
                    'Started',
                    STATUS.done,
                    STATUS.partial,
                    STATUS.skipped,
                    'Moved',
                    'Output',
                  ].map((label) => (
                    <th key={label}>{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {report.groups.map((group) => (
                  <tr key={group.area || DEFAULT_LABEL.area}>
                    <td>{group.area || DEFAULT_LABEL.area}</td>
                    <td>{group.planned}</td>
                    <td>{group.started}</td>
                    <td>{group.done}</td>
                    <td>{group.partial}</td>
                    <td>{group.skipped}</td>
                    <td>{group.moved}</td>
                    <td>
                      {Object.entries(group.units)
                        .map(([unit, value]) => `${value} ${unit}`)
                        .join(', ') || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            Totals omit cancelled plans and areas hidden from reports. Each block counts separately,
            even if the ticket was later completed.
          </p>
          <Patterns data={report.patterns} />
          <SkipReport skips={report.skips} />
          <section>
            <h2>What got in the way?</h2>
            {[...new Set(report.blocks.map((b) => b.reason))].map((reason) => {
              const blocks = report.blocks.filter((block) => block.reason === reason)
              return blocks.length ? (
                <details key={reason}>
                  <summary>
                    {reason} · {blocks.length} blocks · {blocks.filter((block) => block.resumed).length}{' '}
                    resumed
                  </summary>
                  {blocks.map((block, index) => (
                    <button
                      key={index}
                      className="note"
                      onClick={() =>
                        open(
                          DIALOG.ticket,
                          tickets.find((ticket) => ticket.id === block.id),
                        )
                      }
                    >
                      {key(block.id)} · {block.note}
                      {block.resolution && ` → ${block.resolution}`}
                    </button>
                  ))}
                </details>
              ) : null
            })}
            {!report.blocks.length && <p>No recorded blockers.</p>}
          </section>
          {section(
            'Open and not started',
            progress.filter(
              (ticket) =>
                !closed.includes(ticket.status) &&
                !ticket.history.some((entry) => entry.action === ACTION.start),
            ),
          )}
          {section(
            'Started but still open',
            progress.filter(
              (ticket) =>
                !closed.includes(ticket.status) &&
                ticket.history.some((entry) => entry.action === ACTION.start),
            ),
          )}
        </>
      )}
    </>
  )
}
