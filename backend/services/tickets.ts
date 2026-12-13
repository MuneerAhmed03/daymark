import type { Store } from '../storage/store.ts'
import { fail } from '../errors.ts'
import { closed, isPast, type Ticket, type Plan, type Change, type Entry } from '../../shared/model.ts'

export type Tickets = ReturnType<typeof ticketService>
const now = () => new Date().toISOString()

export function ticketService(store: Store, today: string) {
  const { save, tickets } = store
  function add(input: Plan, routineId?: number) {
    const id = store.reserveTicket(routineId ? `${routineId}:${input.date}` : null)
    return save({
      ...input,
      id,
      routineId,
      original: input.date,
      status: 'Planned',
      version: 1,
      resume: '',
      history: [{ action: 'created', at: now(), plan: input }],
    })
  }

  function record(ticket: Ticket, event: Entry) {
    ticket.history.push(event)
    ticket.version++
    return save(ticket)
  }
  function transition(ticket: Ticket, input: Change, actionDay = today) {
    const { version, action, note, evidence, reason, resume, activeId, switchNote, units, unit } = input
    if (ticket.version !== version) fail('Ticket changed. Reopen it and try again.', 409)
    const previous = ticket.status,
      final = closed.includes(previous)
    if (final && !['comment', 'reopen'].includes(action)) fail('Reopen this ticket first.')
    if (action === 'reopen' && !final) fail('Ticket is already open.')
    const { skipReason, smallStep, smallStepNote } = input
    if (action !== 'skip' && (skipReason || smallStep || smallStepNote))
      fail('Skip details only apply to the skip action.')
    if (action === 'start') {
      if (isPast(ticket, actionDay)) fail('This day has passed. Record the ticket’s outcome instead.')
      if (previous === 'In progress') fail('Already in progress.')
      const active = tickets().find((row) => row.status === 'In progress')
      if (active) {
        if (active.id !== activeId) fail('Another ticket is active. Confirm the switch.', 409)
        active.status = 'Paused'
        active.resume = switchNote || active.resume || active.next
        record(active, {
          at: now(),
          action: 'pause',
          resume: active.resume,
          note: `Switched to DM-${ticket.id}`,
        })
      }
      if (!ticket.date) {
        ticket.date = actionDay
        ticket.original ||= actionDay
      }
      ticket.status = 'In progress'
    } else if (action === 'unblock') {
      if (previous !== 'Blocked') fail('Only blocked tickets can be unblocked.')
      ticket.status = 'Planned'
    } else if (action === 'block') {
      if (previous === 'Blocked' || !reason || !note || note.length < 8)
        fail('Choose a reason and explain what stopped you (8+ characters).')
      ticket.status = 'Blocked'
    } else if (action === 'done' || action === 'partial') {
      if (previous !== 'In progress' && !isPast(ticket, actionDay))
        fail('Start or resume the ticket first.')
      if (
        !evidence ||
        evidence.length < 4 ||
        !note ||
        note.length < 8 ||
        note.toLowerCase() === evidence.toLowerCase()
      )
        fail('Provide evidence and a separate reflection (8+ characters).')
      if ((units != null) !== Boolean(unit)) fail('Enter both the amount and unit.')
      ticket.status = action === 'done' ? 'Done' : 'Partial'
    } else if (action === 'pause') {
      if (previous !== 'In progress') fail('Only active tickets can pause.')
      ticket.status = 'Paused'
    } else if (action === 'edit') {
      if (!input.plan) fail('Plan required.')
      if (ticket.date && input.plan.date !== ticket.date)
        fail('A scheduled ticket keeps its date. Create a separate ticket for another day.')
      Object.assign(ticket, input.plan)
      ticket.original ||= ticket.date
    } else if (action === 'skip') {
      if (!ticket.date) fail('Only scheduled tickets can be skipped.')
      if (!skipReason || !smallStep)
        fail('Choose what got in the way and answer the small step question.')
      if (skipReason === 'Other' && !note) fail('Describe what got in the way.')
      if (smallStep !== 'Yes' && smallStepNote) fail('Describe a small step only if you tried one.')
      ticket.status = 'Skipped'
    } else if (action === 'comment') {
      if (!note) fail('Write a comment first.')
    } else if (action === 'checkpoint') {
      if (!resume) fail('Write a next step first.')
    } else ticket.status = action === 'cancel' ? 'Cancelled' : 'Planned'
    if (resume !== undefined) ticket.resume = resume
    return record(ticket, { ...input, at: now() })
  }

  return { add, transition }
}
