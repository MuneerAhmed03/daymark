import { LABEL, statusLabel } from '../constants'
import { STATUS, ACTION } from '../../../shared/constants'
import { CircleDashed, LoaderCircle, Ban, CircleCheck } from 'lucide-react'
import { nextStatus } from '../../../shared/lifecycle'
import type { Ticket } from '../../../shared/model'
export const stages = [LABEL.todo, STATUS.inProgress, STATUS.blocked, STATUS.done] as const
export const symbols = {
  [LABEL.todo]: CircleDashed,
  [STATUS.inProgress]: LoaderCircle,
  [STATUS.blocked]: Ban,
  [STATUS.done]: CircleCheck,
}
export type Stage = (typeof stages)[number]
export function stageOf(ticket: Ticket) {
  return statusLabel(ticket.status)
}
export function stageAction(ticket: Ticket, target: Stage) {
  switch (target) {
    case STATUS.blocked:
      return ACTION.block
    case STATUS.done:
      return ACTION.done
    case STATUS.inProgress:
      return ACTION.start
    case LABEL.todo:
      return ticket.status === STATUS.blocked
        ? ACTION.unblock
        : ticket.status === STATUS.inProgress
          ? ACTION.todo
          : ACTION.reopen
  }
}
export function allows(ticket: Ticket, target: Stage, past = false) {
  if (!ticket.date) return target === LABEL.todo && ticket.status === STATUS.cancelled
  if (stageOf(ticket) === target) return false
  const action = stageAction(ticket, target)
  if (past && action !== ACTION.done && action !== ACTION.reopen) return false
  return Boolean(nextStatus(ticket.status, action, past))
}
