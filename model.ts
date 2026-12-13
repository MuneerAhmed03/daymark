import { z } from 'zod'
export const areas = ['DSA', 'Study', 'Gym', 'Food', 'Social', 'Personal', 'Rest'] as const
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
  'Paused',
  'Blocked',
  'Done',
  'Partial',
  'Skipped',
  'Cancelled',
] as const
export const closed: readonly string[] = states.slice(4)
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
  area: z.enum(areas).default('Personal'),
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
export const routine = plan.extend({
  days: z.array(z.number().int().min(0).max(6)).min(1).max(7),
  date,
})
export const actions = [
  'unblock',
  'start',
  'pause',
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
  reason: z.enum(reasons).optional(),
  skipReason: z.enum(skipReasons).optional(),
  smallStep: z.enum(smallStepAnswers).optional(),
  smallStepNote: line.optional(),
  evidence: line.optional(),
  resume: line.optional(),
  plan: plan.optional(),
  switchNote: line.optional(),
  activeId: z.number().optional(),
  units: z.number().nonnegative().optional(),
  unit: line.max(32).optional(),
})
export type Plan = z.infer<typeof plan>
export type Routine = z.infer<typeof routine> & { id: number; enabled: boolean }
export type Change = z.infer<typeof change>
export type Entry = Omit<Change, 'version' | 'action'> & { action: string; at: string }
export type Ticket = Plan & {
  id: number
  original: string
  status: (typeof states)[number]
  version: number
  history: Entry[]
  routineId?: number
  resume: string
}
export type State = {
  tickets: Ticket[]
  routines: Routine[]
  today: string
  zone: string
  demo: boolean
}
export const key = (id: number) => `DM-${String(id).padStart(3, '0')}`
export const isPast = (ticket: Ticket, today: string) => Boolean(ticket.date && ticket.date < today)

export function summarize(tickets: Ticket[], from: string, to: string, zone: string) {
  const local = new Intl.DateTimeFormat('sv-SE', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  const delivered = tickets.flatMap((ticket) => {
    if (!['Done', 'Partial'].includes(ticket.status) || ticket.area === 'Rest') return []
    const outcome = ticket.history.findLast(
      (event) => event.action === 'done' || event.action === 'partial',
    )
    if (!outcome) return []
    const day = local.format(new Date(outcome.at))
    return day >= from && day <= to
      ? [
          {
            id: ticket.id,
            title: ticket.title,
            area: ticket.area,
            original: ticket.original,
            day,
            outcome,
          },
        ]
      : []
  })
  const selected = tickets.filter(
    (ticket) =>
      ticket.original >= from &&
      ticket.original <= to &&
      ticket.area !== 'Rest' &&
      ticket.status !== 'Cancelled',
  )
  const groups = areas
    .map((area) => {
      const rows = selected.filter((ticket) => ticket.area === area)
      const count = (status: string) => rows.filter((ticket) => ticket.status === status).length
      const units: Record<string, number> = Object.create(null)
      for (const ticket of rows) {
        const last = ticket.history.findLast((event) => ['done', 'partial'].includes(event.action))
        if (['Done', 'Partial'].includes(ticket.status) && last?.unit && last.units != null)
          units[last.unit] = (units[last.unit] ?? 0) + last.units
      }
      return {
        area,
        planned: rows.length,
        started: rows.filter(
          (ticket) =>
            ['Done', 'Partial'].includes(ticket.status) ||
            ticket.history.some((event) => event.action === 'start'),
        ).length,
        done: count('Done'),
        partial: count('Partial'),
        skipped: count('Skipped'),
        blocked: count('Blocked'),
        moved: rows.filter((ticket) =>
          ticket.history.some(
            (event) => event.action === 'edit' && event.plan?.date !== ticket.original,
          ),
        ).length,
        units,
      }
    })
    .filter((group) => group.planned)
  const blocks = selected.flatMap((ticket) =>
    ticket.history.flatMap((event, index) => {
      if (event.action !== 'block') return []
      const next = ticket.history
        .slice(index + 1)
        .find((item) => ['start', 'unblock', 'skip', 'cancel', 'partial', 'done'].includes(item.action))
      return [
        {
          id: ticket.id,
          title: ticket.title,
          area: ticket.area,
          at: event.at,
          reason: event.reason,
          note: event.note,
          resumed: next?.action === 'start',
          resolution: next?.action !== 'skip' ? next?.note : undefined,
        },
      ]
    }),
  )
  const skips = selected.flatMap((ticket) => {
    if (ticket.status !== 'Skipped') return []
    const event = ticket.history.findLast((entry) => entry.action === 'skip')
    return [
      {
        id: ticket.id,
        title: ticket.title,
        date: ticket.original,
        reason: event?.skipReason,
        note: event?.note,
        smallStep: event?.smallStep,
        smallStepNote: event?.smallStepNote,
      },
    ]
  })
  return {
    from,
    to,
    groups,
    blocks,
    skips,
    delivered,
    zone,
    planned: selected.length,
    done: selected.filter((ticket) => ticket.status === 'Done').length,
    ids: selected.map((ticket) => ticket.id),
  }
}
