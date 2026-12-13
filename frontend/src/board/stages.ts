import { nextStatus } from '../../../shared/lifecycle'
import type { Ticket } from '../../../shared/model'
export const stages = ['To do', 'In progress', 'Blocked', 'Done'] as const
export type Stage = (typeof stages)[number]
export function stageOf(ticket: Ticket) {
  return ticket.status === 'Planned' ? 'To do' : ticket.status
}
export function stageAction(ticket: Ticket, target: Stage) {
  switch (target) {
    case 'Blocked':
      return 'block'
    case 'Done':
      return 'done'
    case 'In progress':
      return 'start'
    case 'To do':
      return ticket.status === 'Blocked'
        ? 'unblock'
        : ticket.status === 'In progress'
          ? 'todo'
          : 'reopen'
  }
}
export function allows(ticket: Ticket, target: Stage, past = false) {
  if (stageOf(ticket) === target) return false
  const action = stageAction(ticket, target)
  if (past && !['done', 'reopen'].includes(action)) return false
  return Boolean(nextStatus(ticket.status, action, past))
}
