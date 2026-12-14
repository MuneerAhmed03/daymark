import {
  STATUS,
  ACTION,
  completionActions,
  openStates as open,
  finalStates as final,
  states,
} from './constants.ts'
import type { Change, TicketStatus } from './model.ts'

const rules: Record<Change['action'], { from: readonly TicketStatus[]; to?: TicketStatus }> = {
  [ACTION.start]: { from: [STATUS.planned, STATUS.blocked], to: STATUS.inProgress },
  [ACTION.todo]: { from: [STATUS.inProgress], to: STATUS.planned },
  [ACTION.block]: { from: [STATUS.planned, STATUS.inProgress], to: STATUS.blocked },
  [ACTION.unblock]: { from: [STATUS.blocked], to: STATUS.planned },
  [ACTION.done]: { from: open, to: STATUS.done },
  [ACTION.partial]: { from: open, to: STATUS.partial },
  [ACTION.cancel]: { from: open, to: STATUS.cancelled },
  [ACTION.skip]: { from: open, to: STATUS.skipped },
  [ACTION.reopen]: { from: final, to: STATUS.planned },
  [ACTION.comment]: { from: states },
  [ACTION.checkpoint]: { from: open },
  [ACTION.edit]: { from: open },
}
export function nextStatus(status: TicketStatus, action: Change['action'], past: boolean) {
  const rule = rules[action]
  if (!rule?.from?.includes(status)) return
  if (action === ACTION.start && past) return
  if (completionActions.includes(action) && !past && status !== STATUS.inProgress) return
  return rule.to ?? status
}
