export const STATUS = {
  planned: 'Planned',
  inProgress: 'In progress',
  blocked: 'Blocked',
  done: 'Done',
  partial: 'Partial',
  skipped: 'Skipped',
  cancelled: 'Cancelled',
} as const

export const ACTION = {
  unblock: 'unblock',
  start: 'start',
  todo: 'todo',
  block: 'block',
  done: 'done',
  partial: 'partial',
  skip: 'skip',
  cancel: 'cancel',
  reopen: 'reopen',
  comment: 'comment',
  edit: 'edit',
  checkpoint: 'checkpoint',
} as const

export const REASON_KIND = { block: 'block', skip: 'skip', switch: 'switch' } as const

export const PAGE = {
  today: 'Today',
  inbox: 'Inbox',
  planner: 'Planner',
  routines: 'Routines',
  history: 'History',
  reports: 'Reports',
} as const

export const DEFAULT_LABEL = {
  area: 'Uncategorized',
  reflection: 'Reflection',
  other: 'Other',
} as const

export const STEP = { yes: 'Yes', no: 'No', unable: 'I couldn’t' } as const

export const openStates = [STATUS.planned, STATUS.inProgress, STATUS.blocked] as const
export const finalStates = [STATUS.done, STATUS.partial, STATUS.skipped, STATUS.cancelled] as const
export const states = [...openStates, ...finalStates] as const
export const actions = Object.values(ACTION)
export const reasonKinds = [REASON_KIND.block, REASON_KIND.skip, REASON_KIND.switch] as const
export const smallStepAnswers = [STEP.yes, STEP.no, STEP.unable] as const
export const completionStates: readonly string[] = [STATUS.done, STATUS.partial]
export const completionActions: readonly string[] = [ACTION.done, ACTION.partial]
export const resumeActions: readonly string[] = [ACTION.start, ACTION.unblock]
export const smallStepActions: readonly string[] = [ACTION.start, ACTION.skip, ...completionActions]

export const WORKSPACE = { sample: 'sample', personal: 'personal' } as const
export const HISTORY = { created: 'created', pause: 'pause', paused: 'Paused' } as const
