import { STATUS, reasonKinds, HISTORY } from '../../shared/constants.ts'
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
import { states, actions, origins, smallStepAnswers, type Plan } from '../../shared/model.ts'

function allowed(column: AnySQLiteColumn, values: readonly string[]) {
  const list = values.map((value) => `'${value.replaceAll("'", "''")}'`).join(',')
  return check(`${column.name}_allowed`, sql`${column} in (${sql.raw(list)})`)
}
export const areaTable = sqliteTable('areas', {
  id: text().primaryKey(),
  name: text().notNull().unique(),
  options: text({ mode: 'json' })
    .$type<Omit<import('../../shared/preferences.ts').AreaConfig, 'id' | 'name'>>()
    .notNull(),
})
export const questions = sqliteTable('questions', {
  id: integer().primaryKey({ autoIncrement: true }),
  text: text().notNull(),
  areaId: text().references(() => areaTable.id),
})
export const reasonTable = sqliteTable(
  'reasons',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    kind: text({ enum: reasonKinds }).notNull(),
    text: text().notNull(),
    archived: integer({ mode: 'boolean' }).notNull(),
  },
  (table) => [uniqueIndex('reason_label').on(table.kind, table.text)],
)
const id = () => integer().primaryKey({ autoIncrement: true })
const fields = () => ({
  title: text().notNull(),
  area: text()
    .notNull()
    .references(() => areaTable.id),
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
    uniqueIndex('occurrence').on(table.routineId, table.date),
    index('schedule').on(table.date, table.area),
    index('original_date').on(table.original),
  ],
)
// Old events keep their exact action and statuses after an upgrade.
const eventActions = [HISTORY.created, HISTORY.pause, ...actions] as const
const historicalStates = [
  STATUS.planned,
  STATUS.inProgress,
  HISTORY.paused,
  STATUS.blocked,
  STATUS.done,
  STATUS.partial,
  STATUS.skipped,
  STATUS.cancelled,
] as const
export const events = sqliteTable(
  'ticket_events',
  {
    id: id(),
    ticketId: integer()
      .notNull()
      .references(() => tickets.id),
    at: text().notNull(),
    action: text({ enum: eventActions }).notNull(),
    previousStatus: text({ enum: historicalStates }),
    newStatus: text({ enum: historicalStates }).notNull(),
    reason: text(),
    skipReason: text(),
    smallStep: text({ enum: smallStepAnswers }),
    switchReason: text(),
    interruptedBy: integer().references(() => tickets.id),
    resolution: text(),
    note: text(),
    evidence: text(),
    question: text(),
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
    allowed(table.previousStatus, historicalStates),
    allowed(table.newStatus, historicalStates),
    allowed(table.smallStep, smallStepAnswers),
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
