import { STATUS, ACTION, smallStepActions, HISTORY } from './constants.ts'
import { origins, smallStepAnswers, type Ticket } from './model.ts'

export function patterns(selected: Ticket[], zone: string) {
  const formatted = new Intl.DateTimeFormat('sv-SE', {
    timeZone: zone,
    dateStyle: 'short',
    timeStyle: 'short',
    hourCycle: 'h23',
  })
  const starts = selected.flatMap((ticket) => {
    const first = ticket.history.findIndex((event) => event.action === ACTION.start)
    if (first < 0) return []
    const planned = ticket.history
      .slice(0, first)
      .findLast((event) => event.action === HISTORY.created || event.action === ACTION.edit)?.plan
    if (!planned?.date || !planned.time) return []
    const actual = formatted.format(new Date(ticket.history[first].at))
    return [{ id: ticket.id, planned: `${planned.date} ${planned.time}`, actual }]
  })
  const switches = selected.flatMap((ticket) =>
    ticket.history.flatMap((event) =>
      event.interruptedBy || event.switchReason
        ? [{ from: ticket.id, to: event.interruptedBy, at: event.at, reason: event.switchReason }]
        : [],
    ),
  )
  const answers = selected.map((ticket) => ({
    status: ticket.status,
    answer: smallStepFor(ticket),
  }))
  const steps = smallStepAnswers.map((answer) => {
    const rows = answers.filter((row) => row.answer === answer)
    return { answer, count: rows.length, done: rows.filter((row) => row.status === STATUS.done).length }
  })
  const routines = [
    ...new Set(selected.flatMap((ticket) => (ticket.routineId ? [ticket.routineId] : []))),
  ].map((id) => {
    const rows = selected.filter((ticket) => ticket.routineId === id)
    return {
      id,
      title: rows[0].title,
      count: rows.length,
      done: rows.filter((ticket) => ticket.status === STATUS.done).length,
    }
  })
  return {
    starts,
    switches,
    steps,
    routines,
    unplanned: selected.filter((ticket) => ticket.unplanned).length,
    unknownPlan: selected.filter((ticket) => ticket.unplanned === null).length,
    origins: origins.map((origin) => ({
      origin,
      count: selected.filter((ticket) => ticket.origin === origin).length,
    })),
  }
}

export function smallStepFor(ticket: Ticket) {
  for (let index = ticket.history.length - 1; index >= 0; index--) {
    const event = ticket.history[index]
    if (event.action === ACTION.reopen) return
    if (smallStepActions.includes(event.action) && event.smallStep) return event.smallStep
  }
}
