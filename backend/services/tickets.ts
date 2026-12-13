import type { Store } from '../storage/store.ts'
import { fail } from '../errors.ts'
import { isPast, type Ticket, type Plan, type Change, type Entry } from '../../shared/model.ts'
import { nextStatus } from '../../shared/lifecycle.ts'
import { validateChange } from './guards.ts'

export type Tickets = ReturnType<typeof ticketService>
export function ticketService(store: Store, today: string, now = () => new Date().toISOString()) {
  function add(
    { unplanned = false, ...input }: Plan & { unplanned?: boolean },
    routineId?: number,
    imported = false,
  ) {
    store.checkArea(input.area)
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
  function record(ticket: Ticket, event: Entry) {
    ticket.version++
    ticket.status = event.newStatus
    return store.save(ticket, event)
  }
  function start(ticket: Ticket, input: Change, actionDay: string) {
    const active = store.active()
    if (active) {
      if (active.id !== input.activeId) fail('Another ticket is active. Confirm the switch.', 409)
      active.resume = input.switchNote || active.resume || active.next
      record(active, {
        action: 'pause',
        previousStatus: active.status,
        newStatus: 'Paused',
        at: now(),
        resume: active.resume,
        interruptedBy: ticket.id,
        switchReason: input.switchReason,
        note: `Switched to DM-${ticket.id}`,
      })
    } else if (input.activeId !== undefined) fail('Active ticket changed. Refresh and try again.', 409)
    if (!ticket.date) {
      ticket.date = actionDay
      ticket.original ||= actionDay
    }
  }
  function transition(ticket: Ticket, input: Change, actionDay = today) {
    if (ticket.version !== input.version) fail('Ticket changed. Reopen it and try again.', 409)
    const previousStatus = ticket.status
    const newStatus = nextStatus(previousStatus, input.action, isPast(ticket, actionDay))
    if (!newStatus)
      fail(`Cannot ${input.action} this ${previousStatus.toLowerCase()} ticket on this day.`)
    validateChange(ticket, input)
    if (input.action === 'start') start(ticket, input, actionDay)
    if (input.action === 'edit') {
      if (!input.plan) fail('Plan required.')
      if (ticket.date && input.plan.date !== ticket.date)
        fail('A scheduled ticket keeps its date. Create a separate ticket for another day.')
      store.checkArea(input.plan.area)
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
