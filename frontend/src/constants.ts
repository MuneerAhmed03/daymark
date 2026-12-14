import { ACTION, STATUS } from '../../shared/constants'
export const FIELD = {
  title: 'Title',
  next: 'First action',
  goal: 'Done when',
  why: 'Why this matters',
  resume: 'Next step',
  link: 'Resource link',
  date: 'Date',
  time: 'Time',
} as const
export const LABEL = {
  signIn: 'Sign in',
  all: 'All',
  completed: 'Completed',
  comments: 'Comments',
  saveToInbox: 'Save to Inbox',
  archive: 'Archive',
  restore: 'Restore',
  cancel: 'Cancel',
  adhoc: 'Adhoc',
  todo: 'To do',
  noReason: 'Reason not recorded',
  interruption: 'Interruption',
  savedToInbox: 'Saved to Inbox',
} as const

export const DIALOG = {
  ticket: 'Ticket',
  now: 'Now',
  newTicket: 'New ticket',
  createTicket: 'Create ticket',
  newRoutine: 'New routine',
  capture: 'Quick capture',
  settings: 'Settings',
  import: 'Import',
  block: 'Block',
  skip: 'Skip',
  unblock: 'Unblock',
  cancel: LABEL.cancel,
  done: STATUS.done,
} as const

export const transitionActions = {
  [DIALOG.block]: ACTION.block,
  [DIALOG.done]: ACTION.done,
  [DIALOG.skip]: ACTION.skip,
  [DIALOG.unblock]: ACTION.unblock,
  [DIALOG.cancel]: ACTION.cancel,
} as const
export function statusLabel(status: string) {
  return status === STATUS.planned ? LABEL.todo : status
}
export function workPatternSummary(adhoc: number, switches: number) {
  return `${adhoc} marked ${LABEL.adhoc} · ${switches} recorded switches`
}
