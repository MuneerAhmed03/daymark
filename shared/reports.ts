import { STATUS, ACTION, completionStates, completionActions, resumeActions } from './constants.ts'
import { patterns } from './patterns.ts'
import type { AreaConfig } from './preferences.ts'
import { type Ticket } from './model.ts'

export function summarize(
  tickets: Ticket[],
  from: string,
  to: string,
  zone: string,
  configs: AreaConfig[] = [],
) {
  const excluded = new Set(configs.filter((a) => !a.includeInReports).map((a) => a.name))
  const local = new Intl.DateTimeFormat('sv-SE', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const delivered = tickets.flatMap((ticket) => {
    if (!completionStates.includes(ticket.status) || excluded.has(ticket.area)) return []
    const outcome = ticket.history.findLast((event) => completionActions.includes(event.action))
    if (!outcome) return []
    const day = local.format(new Date(outcome.at))
    return day >= from && day <= to
      ? [
          {
            id: ticket.id,
            title: ticket.title,
            area: ticket.area,
            original: ticket.original,
            day,
            outcome,
          },
        ]
      : []
  })
  const selected = tickets.filter(
    (ticket) =>
      ticket.original >= from &&
      ticket.original <= to &&
      !excluded.has(ticket.area) &&
      ticket.status !== STATUS.cancelled,
  )
  const groups = [...new Set([...selected.map((ticket) => ticket.area)])]
    .map((area) => {
      const rows = selected.filter((ticket) => ticket.area === area)
      const count = (status: string) => rows.filter((ticket) => ticket.status === status).length
      const units: Record<string, number> = Object.create(null)
      for (const ticket of rows) {
        const last = ticket.history.findLast((event) => completionActions.includes(event.action))
        if (completionStates.includes(ticket.status) && last?.unit && last.units != null)
          units[last.unit] = (units[last.unit] ?? 0) + last.units
      }
      return {
        area,
        planned: rows.length,
        started: rows.filter(
          (ticket) =>
            completionStates.includes(ticket.status) ||
            ticket.history.some((event) => event.action === ACTION.start),
        ).length,
        done: count(STATUS.done),
        partial: count(STATUS.partial),
        skipped: count(STATUS.skipped),
        blocked: count(STATUS.blocked),
        moved: rows.filter((ticket) =>
          ticket.history.some(
            (event) => event.action === ACTION.edit && event.plan?.date !== ticket.original,
          ),
        ).length,
        units,
      }
    })
    .filter((group) => group.planned)
  const blocks = selected.flatMap((ticket) =>
    ticket.history.flatMap((event, index) => {
      if (event.action !== ACTION.block) return []
      const next = ticket.history
        .slice(index + 1)
        .find((item) =>
          [...resumeActions, ACTION.skip, ACTION.cancel, ...completionActions].includes(item.action),
        )
      return [
        {
          id: ticket.id,
          title: ticket.title,
          area: ticket.area,
          at: event.at,
          reason: event.reason,
          note: event.note,
          resumed: next?.action === ACTION.start,
          resolution: next?.resolution,
        },
      ]
    }),
  )
  const skips = selected.flatMap((ticket) => {
    if (ticket.status !== STATUS.skipped) return []
    const event = ticket.history.findLast((entry) => entry.action === ACTION.skip)
    return [
      {
        id: ticket.id,
        title: ticket.title,
        date: ticket.original,
        reason: event?.skipReason,
        note: event?.note,
        smallStep: event?.smallStep,
        smallStepNote: event?.smallStepNote,
      },
    ]
  })
  return {
    from,
    to,
    groups,
    patterns: patterns(selected, zone),
    blocks,
    skips,
    delivered,
    zone,
    planned: selected.length,
    done: selected.filter((ticket) => ticket.status === STATUS.done).length,
    ids: selected.map((ticket) => ticket.id),
  }
}
