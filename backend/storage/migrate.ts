import { readFileSync } from 'node:fs'
import type { DatabaseSync } from 'node:sqlite'
import { drizzle } from 'drizzle-orm/node-sqlite'
import { defaults, preferenceStore } from './preferences.ts'
import { defaultQuestions, type AreaConfig } from '../../shared/preferences.ts'
import {
  reasons,
  skipReasons,
  switchReasons,
  type Ticket,
  type Routine,
  type Entry,
  type HistoricalStatus,
} from '../../shared/model.ts'
import { areaTable, events, routines, tickets } from './schema.ts'

// Replay the legacy format independently of future workflow rule changes.
const targets: Partial<Record<Entry['action'], HistoricalStatus>> = {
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
    const { history, ...ticket }: Omit<Ticket, 'status'> & { status: HistoricalStatus } = JSON.parse(
      String(row.body),
    )
    if (ticket.id !== row.id || history.length !== ticket.version || history[0]?.action !== 'created')
      throw Error(`Invalid history for ticket ${row.id}`)
    db.insert(tickets)
      .values({
        ...ticket,
        status: ticket.status === 'Paused' ? 'Planned' : ticket.status,
        origin: ticket.routineId ? 'routine' : history[0].plan?.date === '' ? 'inbox' : 'unknown',
        unplanned: ticket.routineId ? false : null,
      })
      .run()
    let status: HistoricalStatus | undefined
    for (const entry of history) {
      const previousStatus: HistoricalStatus | undefined = status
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
  if (version === 4) return
  if (version > 4) throw Error('Database was created by a newer Daymark version')
  const initialize = version < 2 ? upgradeWorkspace(client, version) : undefined
  if (version < 3) applyMigration(client, '20261213155900_return_to_todo')
  applyMigration(client, '20261213212700_remove_manual_order')
  // Replay legacy records only once the tables match the current Drizzle schema.
  initialize?.()
  if (client.prepare('PRAGMA foreign_key_check').get()) throw Error('Invalid database references')
  client.exec('PRAGMA user_version=4')
}
function applyMigration(client: DatabaseSync, folder: string) {
  client.exec(readFileSync(new URL(`./migrations/${folder}/migration.sql`, import.meta.url), 'utf8'))
}
function upgradeWorkspace(client: DatabaseSync, version: number) {
  const legacy = client.prepare("SELECT 1 FROM pragma_table_info('tickets') WHERE name='body'").get()
  if (legacy)
    client.exec(`ALTER TABLE tickets RENAME TO legacy_tickets;
 ALTER TABLE routines RENAME TO legacy_routines;
 ALTER TABLE requests RENAME TO legacy_requests;
 ALTER TABLE meta RENAME TO legacy_meta;`)
  const oldDefaults = ['DSA', 'Study', 'Gym', 'Food', 'Social', 'Personal', 'Rest']
  if (version === 0) {
    applyMigration(client, '20261213104132_relational_history')
    if (legacy)
      for (const name of oldDefaults) client.prepare('INSERT INTO areas(name) VALUES(?)').run(name)
  }
  applyMigration(client, '20261213152620_workspace_defaults')
  return () => {
    if (legacy) restoreLegacy(client)
    const db = drizzle({ client }),
      prefs = preferenceStore(db)
    for (const name of oldDefaults)
      client
        .prepare(
          'DELETE FROM areas WHERE name=? AND id NOT IN (SELECT area FROM tickets UNION SELECT area FROM routines)',
        )
        .run(name)
    const configured: AreaConfig[] = []
    for (const { id, name } of db.select().from(areaTable).all()) {
      const options = defaults(configured)
      if (name === 'Rest') options.includeInProgress = options.includeInReports = false
      client.prepare('UPDATE areas SET options=? WHERE id=?').run(JSON.stringify(options), id)
      configured.push({ id, name, ...options })
    }
    db.insert(areaTable)
      .values({ id: '', name: '', options: defaults([]) })
      .run()
    for (const text of defaultQuestions) prefs.saveQuestion({ text, areaId: null })
    for (const [kind, labels] of [
      ['block', reasons],
      ['skip', skipReasons],
      ['switch', switchReasons],
    ] as const)
      for (const text of labels) prefs.saveReason({ kind, text, archived: false })
  }
}
