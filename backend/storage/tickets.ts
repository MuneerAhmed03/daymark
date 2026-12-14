import { ACTION } from '../../shared/constants.ts'
import { and, eq, gt, inArray, between, or, type SQL } from 'drizzle-orm'
import type { NodeSQLiteDatabase } from 'drizzle-orm/node-sqlite'
import { shift, type Entry, type Ticket } from '../../shared/model.ts'
import { areaTable, tickets, events } from './schema.ts'

export function ticketRepository(
  db: NodeSQLiteDatabase,
  areaId: (name: string, allowArchived?: boolean) => string,
) {
  function list(where?: SQL): Ticket[] {
    const rows = db.select().from(tickets).where(where).orderBy(tickets.id).all()
    if (!rows.length) return []
    const ids = db.select({ id: tickets.id }).from(tickets).where(where)
    const history = db
      .select()
      .from(events)
      .where(where ? inArray(events.ticketId, ids) : undefined)
      .orderBy(events.ticketId, events.id)
      .all()
    const grouped = new Map<number, Entry[]>()
    for (const { id, ticketId, ...event } of history) {
      const entries = grouped.get(ticketId) ?? []
      entries.push(
        Object.fromEntries(Object.entries(event).filter(([, value]) => value !== null)) as Entry,
      )
      grouped.set(ticketId, entries)
    }
    const names = new Map(
      db
        .select()
        .from(areaTable)
        .all()
        .map((a) => [a.id, a.name]),
    )
    return rows.map((row) => ({
      ...row,
      area: names.get(row.area)!,
      routineId: row.routineId ?? undefined,
      history: grouped.get(row.id) ?? [],
    }))
  }
  function insert(input: Omit<Ticket, 'id' | 'history'>, created: Entry): Ticket {
    const { id } = db
      .insert(tickets)
      .values({ ...input, area: areaId(input.area, true) })
      .returning({ id: tickets.id })
      .get()
    db.insert(events)
      .values({ ...created, ticketId: id })
      .run()
    return { ...input, id, history: [created] }
  }
  function save(ticket: Ticket, event: Entry) {
    const { history, id, ...fields } = ticket
    db.update(tickets)
      .set({ ...fields, area: areaId(fields.area, true) })
      .where(eq(tickets.id, id))
      .run()
    db.insert(events)
      .values({ ...event, ticketId: id })
      .run()
    history.push(event)
    return ticket
  }
  function filter(params: Partial<Record<'area' | 'status' | 'date', string>>) {
    const filters = (['area', 'status', 'date'] as const).flatMap((field) => {
      const value = params[field]
      return value === undefined
        ? []
        : [eq(tickets[field], field === 'area' ? areaId(value, true) : value)]
    })
    return list(and(...filters))
  }
  function reportTickets(from: string, to: string) {
    // Include completions near the local date boundaries; summarize applies the exact workspace timezone.
    const finished = db
      .select({ id: events.ticketId })
      .from(events)
      .where(
        and(
          inArray(events.action, [ACTION.done, ACTION.partial]),
          between(events.at, shift(from, -1), shift(to, 2)),
        ),
      )
    return list(or(between(tickets.original, from, to), inArray(tickets.id, finished)))
  }
  return {
    reportTickets,
    scheduled: (from: string, to: string) => list(between(tickets.original, from, to)),
    tickets: () => list(),
    filter,
    insert,
    save,
    find: (id: number) => list(eq(tickets.id, id))[0],
    future: (id: number, today: string) =>
      list(and(eq(tickets.routineId, id), eq(tickets.version, 1), gt(tickets.date, today))),
  }
}
