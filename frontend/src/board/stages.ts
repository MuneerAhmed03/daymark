import { nextStatus } from '../../../shared/lifecycle'
import type { Ticket } from '../../../shared/model'

export const stages = ['To do', 'In progress', 'Blocked', 'Done'] as const
export type Stage = (typeof stages)[number]

export function stageOf(ticket: Ticket) {
  return ticket.status === 'Planned' || ticket.status === 'Paused' ? 'To do' : ticket.status
}

export function allows(ticket: Ticket, target: Stage) {
  const source = stageOf(ticket)
  if (source === target) return false
  const action =
    target === 'In progress'
      ? 'start'
      : target === 'Blocked'
        ? 'block'
        : target === 'Done'
          ? 'done'
          : source === 'Blocked'
            ? 'unblock'
            : source === 'In progress'
              ? 'pause'
              : 'reopen'
  return Boolean(nextStatus(ticket.status, action, false))
}
