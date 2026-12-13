import type { Change, TicketStatus } from './model.ts'

const open = ['Planned', 'In progress', 'Paused', 'Blocked'] as const
const final = ['Done', 'Partial', 'Skipped', 'Cancelled'] as const
const rules: Record<Change['action'], { from: readonly TicketStatus[]; to?: TicketStatus }> = {
  start: { from: ['Planned', 'Paused', 'Blocked'], to: 'In progress' },
  pause: { from: ['In progress'], to: 'Paused' },
  block: { from: ['Planned', 'Paused', 'In progress'], to: 'Blocked' },
  unblock: { from: ['Blocked'], to: 'Planned' },
  done: { from: open, to: 'Done' },
  partial: { from: open, to: 'Partial' },
  cancel: { from: open, to: 'Cancelled' },
  skip: { from: open, to: 'Skipped' },
  reopen: { from: final, to: 'Planned' },
  comment: { from: [...open, ...final] },
  checkpoint: { from: open },
  edit: { from: open },
}
export function nextStatus(status: TicketStatus, action: Change['action'], past: boolean) {
  const rule = rules[action]
  if (!rule?.from?.includes(status)) return
  if (action === 'start' && past) return
  if ((action === 'done' || action === 'partial') && !past && status !== 'In progress') return
  return rule.to ?? status
}
