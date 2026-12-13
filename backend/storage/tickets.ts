import { and, eq, gt, inArray, between, or, type SQL } from 'drizzle-orm'
import type { NodeSQLiteDatabase } from 'drizzle-orm/node-sqlite'
import { shift, type Entry, type Ticket } from '../../shared/model.ts'
import { tickets, events } from './schema.ts'

export function ticketRepository(db: NodeSQLiteDatabase) {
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
    return rows.map((row) => ({
      ...row,
      routineId: row.routineId ?? undefined,
      history: grouped.get(row.id) ?? [],
    }))
  }
  function insert(input: Omit<Ticket, 'id' | 'history'>, created: Entry): Ticket {
    const { id } = db.insert(tickets).values(input).returning({ id: tickets.id }).get()
    db.insert(events)
      .values({ ...created, ticketId: id })
      .run()
    return { ...input, id, history: [created] }
  }
  function save(ticket: Ticket, event: Entry) {
    const { history, id, ...fields } = ticket
    db.update(tickets).set(fields).where(eq(tickets.id, id)).run()
    db.insert(events)
      .values({ ...event, ticketId: id })
      .run()
    history.push(event)
    return ticket
  }
  function filter(params: Partial<Record<'area' | 'status' | 'date', string>>) {
    const filters = (['area', 'status', 'date'] as const).flatMap((field) => {
      const value = params[field]
      return value === undefined ? [] : [eq(tickets[field], value)]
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
          inArray(events.action, ['done', 'partial']),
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
    active: () => list(eq(tickets.status, 'In progress'))[0],
    future: (id: number, today: string) =>
      list(and(eq(tickets.routineId, id), eq(tickets.version, 1), gt(tickets.date, today))),
  }
}
