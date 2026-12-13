import { z } from 'zod'
import {
  areaName,
  questionText,
  reasonText,
  type Question,
  type Reason,
  type Settings,
  type AreaConfig,
} from './preferences.ts'
export const origins = ['manual', 'inbox', 'import', 'routine', 'unknown'] as const
export const switchReasons = [
  'Urgent interruption',
  'Changed priority',
  'Distraction',
  'Planned switch',
  'Other',
] as const
export const reasons = [
  'Unclear next step',
  'Too large',
  'Missing resources',
  'Waiting on someone',
  'Interrupted',
  'Low energy',
  'Schedule conflict',
  'Hard to start',
  'Other',
] as const
export const skipReasons = [
  'Unplanned work came up',
  'Earlier work ran over',
  'Low energy or unwell',
  'I chose a different priority',
  'I wasn’t sure how to start',
  'Something I needed was unavailable',
  'Other',
] as const
export const smallStepAnswers = ['Yes', 'No', 'I couldn’t'] as const
export const states = [
  'Planned',
  'In progress',
  'Blocked',
  'Done',
  'Partial',
  'Skipped',
  'Cancelled',
] as const
export const closed: readonly string[] = states.slice(3)
export const date = z
  .string()
  .regex(/^\d{4}-\d\d-\d\d$/)
  .refine((value) => {
    const day = new Date(value)
    return Number.isFinite(+day) && day.toISOString().startsWith(value)
  }, 'Invalid date')
export function shift(day: string, n: number) {
  return new Date(Date.parse(day) + 86400000 * n).toISOString().slice(0, 10)
}
export const weekday = (day: string) => new Date(day).getUTCDay()
const line = z.string().trim().max(4000)
export const plan = z.strictObject({
  title: line.min(1).max(180),
  area: areaName.or(z.literal('')).default(''),
  date: date.or(z.literal('')).default(''),
  time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .or(z.literal(''))
    .default(''),
  next: line.default(''),
  goal: line.default(''),
  why: line.default(''),
  link: z
    .url({ protocol: /^https?$/ })
    .or(z.literal(''))
    .default(''),
  order: z.coerce.number().int().min(0).max(9999).default(50),
})
export const newTicket = plan.extend({ unplanned: z.boolean().optional() })
export const routine = plan.extend({
  days: z.array(z.number().int().min(0).max(6)).min(1).max(7),
  date,
})
export const actions = [
  'unblock',
  'start',
  'todo',
  'block',
  'done',
  'partial',
  'skip',
  'cancel',
  'reopen',
  'comment',
  'edit',
  'checkpoint',
] as const
export const change = z.strictObject({
  action: z.enum(actions),
  version: z.number().int(),
  note: line.optional(),
  reason: reasonText.optional(),
  skipReason: reasonText.optional(),
  smallStep: z.enum(smallStepAnswers).optional(),
  smallStepNote: line.optional(),
  evidence: line.optional(),
  resume: line.optional(),
  plan: plan.optional(),
  switchReason: reasonText.optional(),
  resolution: line.optional(),

  interruptedBy: z.number().int().positive().optional(),
  question: questionText.optional(),
  units: z.number().nonnegative().optional(),
  unit: line.max(32).optional(),
})
export type Plan = z.infer<typeof plan>
export type Routine = z.infer<typeof routine> & { id: number; enabled: boolean }
export type Change = z.infer<typeof change>
export type Entry = Omit<Change, 'version' | 'action'> & {
  action: Change['action'] | 'created' | 'pause'
  at: string
  previousStatus?: HistoricalStatus
  newStatus: HistoricalStatus
  activeId?: number
  switchNote?: string
  version?: number
}
export type HistoricalStatus = TicketStatus | 'Paused'
export type TicketStatus = (typeof states)[number]
export type Ticket = Plan & {
  id: number
  original: string
  status: TicketStatus
  origin: (typeof origins)[number]
  unplanned: boolean | null
  version: number
  history: Entry[]
  routineId?: number
  resume: string
}
export type State = {
  areas: string[]
  areaConfigs: AreaConfig[]
  questions: Question[]
  reasons: Reason[]
  settings: Settings
  focusId: number | null
  horizon: number
  tickets: Ticket[]
  routines: Routine[]
  today: string
  zone: string
  demo: boolean
}
export const key = (id: number) => `DM-${String(id).padStart(3, '0')}`
export const isPast = (ticket: Ticket, today: string) => Boolean(ticket.date && ticket.date < today)
