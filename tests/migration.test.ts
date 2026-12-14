import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openDatabase } from '../backend/storage/database.ts'
import { createStore } from '../backend/storage/store.ts'
import { plan } from '../shared/model.ts'

function legacy(dir: string, broken = false) {
  const client = new DatabaseSync(join(dir, 'personal.sqlite'))
  client.exec(`CREATE TABLE tickets(id INTEGER PRIMARY KEY AUTOINCREMENT,body TEXT, occurrence TEXT UNIQUE);
 CREATE TABLE routines(id INTEGER PRIMARY KEY AUTOINCREMENT,body TEXT);
 CREATE TABLE requests(key TEXT PRIMARY KEY,hash TEXT,response TEXT);
 CREATE TABLE meta(key TEXT PRIMARY KEY,value TEXT);
 INSERT INTO requests VALUES('key','hash','response'); INSERT INTO meta VALUES('rule7','2026-12-31');`)
  const input = plan.parse({ title: 'Practice', date: '2026-12-01', area: 'DSA' })
  const at = '2026-12-01T10:00:00.000Z'
  const history = [
    { action: 'created', plan: input, at },
    { action: 'start', version: 1, at },
    { action: 'done', at, version: 2, evidence: 'Code', note: 'All tests passed' },
  ]
  client
    .prepare('INSERT INTO routines VALUES(7,?)')
    .run(JSON.stringify({ ...input, id: 7, days: [2], enabled: true }))
  client.prepare('INSERT INTO tickets VALUES(42,?,?)').run(
    JSON.stringify({
      ...input,
      id: 42,
      routineId: 7,
      original: input.date,
      status: broken ? 'Paused' : 'Done',
      version: 3,
      resume: '',
      history,
    }),
    '7:' + input.date,
  )
  client.close()
  return history
}

test('upgrades legacy SQLite once, retaining IDs, ordered events, routine cursor and replay cache', (context) => {
  const dir = mkdtempSync(join(tmpdir(), 'daymark-'))
  context.after(() => rmSync(dir, { recursive: true, force: true }))
  const history = legacy(dir)
  for (let attempt = 0; attempt < 2; attempt++) {
    const client = openDatabase(dir, 'personal')
    try {
      const store = createStore(client)
      const ticket = store.find(42)
      assert.equal(ticket.version, 3)
      assert.equal(ticket.origin, 'routine')
      assert.deepEqual(
        ticket.history.map(({ previousStatus, newStatus, ...rest }) => rest),
        history,
      )
      assert.deepEqual(
        ticket.history.map((event) => event.newStatus),
        ['Planned', 'In progress', 'Done'],
      )
      assert.equal(store.lastGenerated(7), '2026-12-31')
      assert.equal(client.prepare('SELECT response FROM requests').get()?.response, 'response')
      assert.equal(store.routines()[0].id, 7)
    } finally {
      client.close()
    }
  }
})

test('inconsistent history rolls back schema and data together', (context) => {
  const dir = mkdtempSync(join(tmpdir(), 'daymark-'))
  context.after(() => rmSync(dir, { recursive: true, force: true }))
  legacy(dir, true)
  assert.throws(() => openDatabase(dir, 'personal'), /Inconsistent history/)
  const client = new DatabaseSync(join(dir, 'personal.sqlite'))
  assert.equal(client.prepare('PRAGMA user_version').get()?.user_version, 0)
  assert.equal(
    JSON.parse(String(client.prepare('SELECT body FROM tickets').get()?.body)).status,
    'Paused',
  )
  client.close()
})

test('v1 preserves linked events, custom areas and prior reporting exclusions', (context) => {
  const dir = mkdtempSync(join(tmpdir(), 'daymark-'))
  context.after(() => rmSync(dir, { recursive: true, force: true }))
  const old = new DatabaseSync(join(dir, 'personal.sqlite'))
  old.exec(
    readFileSync(
      new URL(
        '../backend/storage/migrations/20261213104132_relational_history/migration.sql',
        import.meta.url,
      ),
      'utf8',
    ),
  )
  old.exec(`PRAGMA user_version=1;INSERT INTO areas VALUES('Rest'),('Gym'),('Custom');
 INSERT INTO routines VALUES(1,'Walk','Rest','2026-12-01','','','','','',50,'[2]',1);
 INSERT INTO tickets VALUES(1,'Walk','Rest','2026-12-01','','','','','',50,1,'2026-12-01','Paused',3,'','routine',0),(2,'Call','Custom','2026-12-01','','','','','',50,NULL,'2026-12-01','In progress',2,'','manual',1);
 INSERT INTO ticket_events(ticketId,at,action,newStatus,interruptedBy) VALUES (1,'2026-12-01','pause','Paused',2);`)
  old.close()
  const db = openDatabase(dir, 'personal')
  context.after(() => db.close())
  const store = createStore(db)
  assert.equal(store.find(1).status, 'Planned')
  assert.equal(store.find(1).history[0].newStatus, 'Paused')
  assert.equal(store.find(1).history[0].interruptedBy, 2)
  assert.throws(() => db.exec("UPDATE tickets SET status='Paused' WHERE id=1"), /CHECK/)
  assert.equal(store.routines()[0].area, 'Rest')
  assert.equal(store.configs().find((a) => a.name === 'Rest')?.includeInReports, false)
  assert.ok(!store.areas().includes('Gym'))
  db.exec("UPDATE tickets SET status='In progress' WHERE id=1")
  assert.equal(db.prepare('pragma foreign_key_check').get(), undefined)
})
