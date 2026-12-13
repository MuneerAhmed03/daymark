import type { DatabaseSync } from 'node:sqlite'
import type { Ticket, Routine } from '../../shared/model.ts'

export type Store = ReturnType<typeof createStore>
export function createStore(db: DatabaseSync) {
  const tickets = () =>
    db
      .prepare('SELECT body FROM tickets ORDER BY id')
      .all()
      .map((row) => JSON.parse(String(row.body)) as Ticket)
  const routines = () =>
    db
      .prepare('SELECT body FROM routines')
      .all()
      .map((row) => JSON.parse(String(row.body)) as Routine)
  function save(ticket: Ticket) {
    db.prepare('UPDATE tickets SET body=? WHERE id=?').run(JSON.stringify(ticket), ticket.id)
    return ticket
  }

  function reserveTicket(occurrence: string | null) {
    return Number(
      db.prepare('INSERT INTO tickets(occurrence) VALUES(?)').run(occurrence).lastInsertRowid,
    )
  }
  function reserveRoutine() {
    return Number(db.prepare('INSERT INTO routines DEFAULT VALUES').run().lastInsertRowid)
  }
  function saveRoutine(rule: Routine) {
    db.prepare('UPDATE routines SET body=? WHERE id=?').run(JSON.stringify(rule), rule.id)
  }
  function lastGenerated(id: number) {
    return db.prepare('SELECT value FROM meta WHERE key=?').get(`rule${id}`)?.value as
      string | undefined
  }
  function markGenerated(id: number, day: string) {
    db.prepare('INSERT OR REPLACE INTO meta VALUES(?,?)').run(`rule${id}`, day)
  }
  function initializeSample() {
    if (db.prepare('SELECT id FROM tickets LIMIT 1').get()) return false
    db.exec('INSERT INTO tickets(id) VALUES(100);DELETE FROM tickets;')
    return true
  }
  return {
    tickets,
    routines,
    save,
    reserveTicket,
    reserveRoutine,
    saveRoutine,
    lastGenerated,
    markGenerated,
    initializeSample,
  }
}
