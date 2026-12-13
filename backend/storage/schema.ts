import { sql } from 'drizzle-orm'
import {
  sqliteTable,
  integer,
  text,
  real,
  check,
  index,
  uniqueIndex,
  type AnySQLiteColumn,
} from 'drizzle-orm/sqlite-core'
import {
  states,
  actions,
  origins,
  reasons,
  skipReasons,
  smallStepAnswers,
  switchReasons,
  type Plan,
} from '../../shared/model.ts'

function allowed(column: AnySQLiteColumn, values: readonly string[]) {
  const list = values.map((value) => `'${value.replaceAll("'", "''")}'`).join(',')
  return check(`${column.name}_allowed`, sql`${column} in (${sql.raw(list)})`)
}
export const areaTable = sqliteTable('areas', { name: text().primaryKey() })
const id = () => integer().primaryKey({ autoIncrement: true })
const fields = () => ({
  title: text().notNull(),
  area: text()
    .notNull()
    .references(() => areaTable.name),
  date: text().notNull(),
  time: text().notNull(),
  next: text().notNull(),
  goal: text().notNull(),
  why: text().notNull(),
  link: text().notNull(),
  order: integer().notNull(),
})
export const routines = sqliteTable('routines', {
  id: id(),
  ...fields(),
  days: text({ mode: 'json' }).$type<number[]>().notNull(),
  enabled: integer({ mode: 'boolean' }).notNull(),
})
export const tickets = sqliteTable(
  'tickets',
  {
    id: id(),
    ...fields(),
    routineId: integer().references(() => routines.id),
    original: text().notNull(),
    status: text({ enum: states }).notNull(),
    version: integer().notNull(),
    resume: text().notNull(),
    origin: text({ enum: origins }).notNull(),
    unplanned: integer({ mode: 'boolean' }),
  },
  (table) => [
    allowed(table.status, states),
    allowed(table.origin, origins),
    uniqueIndex('one_active')
      .on(table.status)
      .where(sql`${table.status} = 'In progress'`),
    uniqueIndex('occurrence').on(table.routineId, table.date),
    index('schedule').on(table.date, table.area),
    index('original_date').on(table.original),
  ],
)
const eventActions = ['created', ...actions] as const
export const events = sqliteTable(
  'ticket_events',
  {
    id: id(),
    ticketId: integer()
      .notNull()
      .references(() => tickets.id),
    at: text().notNull(),
    action: text({ enum: eventActions }).notNull(),
    previousStatus: text({ enum: states }),
    newStatus: text({ enum: states }).notNull(),
    reason: text({ enum: reasons }),
    skipReason: text({ enum: skipReasons }),
    smallStep: text({ enum: smallStepAnswers }),
    switchReason: text({ enum: switchReasons }),
    interruptedBy: integer().references(() => tickets.id),
    resolution: text(),
    note: text(),
    evidence: text(),
    unit: text(),
    units: real(),
    resume: text(),
    smallStepNote: text(),
    switchNote: text(),
    activeId: integer(),
    version: integer(),
    plan: text({ mode: 'json' }).$type<Plan>(),
  },
  (table) => [
    allowed(table.action, eventActions),
    allowed(table.previousStatus, states),
    allowed(table.newStatus, states),
    allowed(table.reason, reasons),
    allowed(table.skipReason, skipReasons),
    allowed(table.smallStep, smallStepAnswers),
    allowed(table.switchReason, switchReasons),
    index('timeline').on(table.ticketId, table.id),
    index('action_date').on(table.action, table.at),
  ],
)
export const requests = sqliteTable('requests', {
  key: text().primaryKey(),
  hash: text(),
  response: text(),
})
export const meta = sqliteTable('meta', { key: text().primaryKey(), value: text() })
