import type { Store } from '../storage/store.ts'
import { fail } from '../errors.ts'
import { closed, isPast, type Ticket, type Plan, type Change, type Entry } from '../../shared/model.ts'
import { nextStatus } from '../../shared/lifecycle.ts'
import { validateChange } from './guards.ts'

export type Tickets = ReturnType<typeof ticketService>
export function ticketService(store: Store, today: string, now = () => new Date().toISOString()) {
  function add(
    { unplanned = false, ...input }: Plan & { unplanned?: boolean },
    routineId?: number,
    imported = false,
  ) {
    if (!routineId) store.checkArea(input.area)
    return store.insert(
      {
        ...input,
        routineId,
        original: input.date,
        status: 'Planned',
        version: 1,
        resume: '',
        unplanned,
        origin: routineId ? 'routine' : imported ? 'import' : input.date ? 'manual' : 'inbox',
      },
      { action: 'created', at: now(), plan: input, newStatus: 'Planned' },
    )
  }
  function record(ticket: Ticket, event: Entry & { newStatus: Ticket['status'] }) {
    ticket.version++
    ticket.status = event.newStatus
    if (closed.includes(ticket.status) && store.focusId() === ticket.id) store.setFocus(null)
    return store.save(ticket, event)
  }
  function transition(ticket: Ticket, input: Change, actionDay = today) {
    if (ticket.version !== input.version) fail('Ticket changed. Reopen it and try again.', 409)
    const previousStatus = ticket.status
    const newStatus = nextStatus(previousStatus, input.action, isPast(ticket, actionDay))
    if (!newStatus)
      fail(`Cannot ${input.action} this ${previousStatus.toLowerCase()} ticket on this day.`)
    validateChange(ticket, input)
    if (input.action === 'start' && !ticket.date) {
      ticket.date = actionDay
      ticket.original ||= actionDay
    }
    if (input.interruptedBy && (input.interruptedBy === ticket.id || !store.find(input.interruptedBy)))
      fail('Choose another ticket.')
    for (const [kind, label] of [
      ['block', input.reason],
      ['skip', input.skipReason],
      ['switch', input.switchReason],
    ] as const) {
      if (label && !store.reasons().some((r) => r.kind === kind && r.text === label && !r.archived))
        fail('Choose an available reason.')
    }
    if (['done', 'partial'].includes(input.action))
      input = { ...input, question: input.question ?? 'Reflection' }
    if (input.action === 'edit') {
      if (!input.plan) fail('Plan required.')
      if (ticket.date && input.plan.date !== ticket.date)
        fail('A scheduled ticket keeps its date. Create a separate ticket for another day.')
      if (input.plan.area !== ticket.area) store.checkArea(input.plan.area)
      Object.assign(ticket, input.plan)
      ticket.original ||= ticket.date
    }
    if (input.resume !== undefined) ticket.resume = input.resume
    const resolution =
      previousStatus === 'Blocked' && ['start', 'unblock'].includes(input.action)
        ? input.resolution || input.note
        : undefined
    return record(ticket, { ...input, at: now(), previousStatus, newStatus, resolution })
  }
  return { add, transition }
}
