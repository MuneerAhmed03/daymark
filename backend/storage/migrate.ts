import { readFileSync } from 'node:fs'
import type { DatabaseSync } from 'node:sqlite'
import { drizzle } from 'drizzle-orm/node-sqlite'
import { areas, type Ticket, type Routine, type Entry, type TicketStatus } from '../../shared/model.ts'
import { areaTable, events, routines, tickets } from './schema.ts'

// Replay the legacy format independently of future workflow rule changes.
const targets: Partial<Record<Entry['action'], TicketStatus>> = {
  created: 'Planned',
  start: 'In progress',
  pause: 'Paused',
  block: 'Blocked',
  unblock: 'Planned',
  done: 'Done',
  partial: 'Partial',
  skip: 'Skipped',
  cancel: 'Cancelled',
  reopen: 'Planned',
}
function restoreLegacy(client: DatabaseSync) {
  const db = drizzle({ client })
  for (const row of client.prepare('SELECT id,body FROM legacy_routines').iterate()) {
    const routine: Routine = JSON.parse(String(row.body))
    if (routine.id !== row.id) throw Error('Invalid routine ID')
    db.insert(routines).values(routine).run()
  }
  for (const row of client.prepare('SELECT id,body FROM legacy_tickets ORDER BY id').iterate()) {
    const { history, ...ticket }: Ticket = JSON.parse(String(row.body))
    if (ticket.id !== row.id || history.length !== ticket.version || history[0]?.action !== 'created')
      throw Error(`Invalid history for ticket ${row.id}`)
    db.insert(tickets)
      .values({
        ...ticket,
        origin: ticket.routineId ? 'routine' : history[0].plan?.date === '' ? 'inbox' : 'unknown',
        unplanned: ticket.routineId ? false : null,
      })
      .run()
    let status: TicketStatus | undefined
    for (const entry of history) {
      const previousStatus: TicketStatus | undefined = status
      status = targets[entry.action] ?? status
      if (!status) throw Error('Missing creation event')
      const resolution =
        previousStatus === 'Blocked' && ['start', 'unblock'].includes(entry.action)
          ? entry.note
          : undefined
      db.insert(events)
        .values({ ...entry, ticketId: ticket.id, previousStatus, newStatus: status, resolution })
        .run()
    }
    if (status !== ticket.status) throw Error(`Inconsistent history for ticket ${row.id}`)
  }
  client.exec(`INSERT INTO requests SELECT * FROM legacy_requests;
 INSERT INTO meta SELECT * FROM legacy_meta;
 DROP TABLE legacy_tickets; DROP TABLE legacy_routines; DROP TABLE legacy_requests; DROP TABLE legacy_meta;`)
}

export function migrate(client: DatabaseSync) {
  const version = Number(client.prepare('PRAGMA user_version').get()?.user_version)
  if (version === 1) return
  if (version !== 0) throw Error('Database was created by a newer Daymark version')
  const legacy = client.prepare("SELECT 1 FROM pragma_table_info('tickets') WHERE name='body'").get()
  if (legacy)
    client.exec(`ALTER TABLE tickets RENAME TO legacy_tickets;
 ALTER TABLE routines RENAME TO legacy_routines;
 ALTER TABLE requests RENAME TO legacy_requests;
 ALTER TABLE meta RENAME TO legacy_meta;`)
  const migration = new URL(
    './migrations/20261213104132_relational_history/migration.sql',
    import.meta.url,
  )
  client.exec(readFileSync(migration, 'utf8'))
  drizzle({ client })
    .insert(areaTable)
    .values(areas.map((name) => ({ name })))
    .run()
  if (legacy) restoreLegacy(client)
  if (client.prepare('PRAGMA foreign_key_check').get()) throw Error('Invalid database references')
  client.exec('PRAGMA user_version=1')
}
