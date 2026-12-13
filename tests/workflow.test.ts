import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { migrate } from '../backend/storage/migrate.ts'
import { createApi } from '../backend/http/api.ts'

function setup() {
  const db = new DatabaseSync(':memory:')
  migrate(db)
  const api = createApi(db, db, 'Asia/Kolkata')
  async function call(path: string, body?: unknown, key?: string) {
    return JSON.parse(
      await api(
        new URL(`http://localhost/api/v1/${path}`),
        body ? 'POST' : 'GET',
        { 'idempotency-key': key },
        JSON.stringify(body) ?? '',
      ),
    )
  }
  return { call, db }
}

test('one-off and inbox tickets, switch links, guards, resolutions and report patterns', async (context) => {
  const { db, call } = setup()
  context.after(() => db.close())
  const date = (await call('state')).today
  await call('areas', { name: 'Piano' })
  const first = await call('tickets', { title: 'Practice', area: 'Piano', date, time: '08:00' })
  assert.equal(first.origin, 'manual')
  assert.equal(first.routineId, undefined)
  const second = await call('tickets', { title: 'Repair', unplanned: true })
  assert.equal(second.origin, 'inbox')
  const change = (id: number, version: number, action: string, fields = {}) =>
    call(`tickets/${id}/actions`, { version, action, ...fields })
  await assert.rejects(change(1, 1, 'done', { note: 'Worked today', evidence: 'Notes' }))
  await change(1, 1, 'start')
  await assert.rejects(change(2, 1, 'start'), { status: 409 })
  assert.throws(() => db.exec(`UPDATE tickets SET status='In progress' WHERE id=2`), /UNIQUE/)
  assert.throws(() => db.exec(`UPDATE tickets SET status='Invalid' WHERE id=2`), /CHECK/)
  await change(2, 1, 'start', { activeId: 1, switchReason: 'Urgent interruption' })
  const paused = await call('tickets/1')
  assert.equal(paused.status, 'Paused')
  assert.equal(paused.history.at(-1).interruptedBy, 2)
  await assert.rejects(change(2, 2, 'block'))
  await change(2, 2, 'block', { reason: 'Missing resources', note: 'Needed a tool' })
  await change(2, 3, 'start', { resolution: 'Borrowed it' })
  await assert.rejects(change(2, 4, 'done'))
  await change(2, 4, 'done', { note: 'Repaired the shelf', evidence: 'Photo', smallStep: 'Yes' })
  await assert.rejects(change(2, 5, 'start'))
  await assert.rejects(change(1, 3, 'skip'))
  await change(1, 3, 'skip', { skipReason: 'Unplanned work came up', smallStep: 'No' })
  const report = await call(`reports?from=${date}&to=${date}`)
  assert.equal(report.blocks[0].resolution, 'Borrowed it')
  assert.equal(report.patterns.unplanned, 1)
  assert.equal(report.patterns.starts[0].planned, `${date} 08:00`)
  assert.equal(report.patterns.switches[0].reason, 'Urgent interruption')
  assert.equal(report.patterns.steps[0].done, 1)
  assert.ok(report.groups.some((group: { area: string }) => group.area === 'Piano'))
  await change(2, 5, 'reopen')
  const reopened = await call(`reports?from=${date}&to=${date}`)
  assert.equal(reopened.patterns.steps[0].count, 0)
  await assert.rejects(change(2, 5, 'comment', { note: 'stale' }), { status: 409 })
})

test('imports roll back and replay atomically, stopping routines retains touched future tickets', async (context) => {
  const { db, call } = setup()
  context.after(() => db.close())
  const date = (await call('state')).today
  const inputs = [{ title: 'Meeting', date }]
  await assert.rejects(call('bulk', [...inputs, { title: 'Missing', area: 'Unknown' }]))
  assert.deepEqual(await call('tickets'), [])
  const batch = await call('bulk', inputs, 'batch')
  assert.equal(batch[0].origin, 'import')
  assert.deepEqual(await call('bulk', inputs, 'batch'), batch)
  await assert.rejects(call('bulk', [{ title: 'Different' }], 'batch'), { status: 409 })
  await call('routines', { title: 'Read', date, days: [0, 1, 2, 3, 4, 5, 6] })
  const tickets = await call('tickets')
  assert.equal(tickets.length, 37)
  assert.equal(tickets[2].origin, 'routine')
  await call('tickets/3/actions', { action: 'comment', version: 1, note: 'Booked' })
  await call('routines/1/stop', {})
  assert.equal((await call('tickets?status=Cancelled')).length, 34)
  assert.equal((await call('tickets/3')).status, 'Planned')
})

test('past outcomes use the completion day without changing the original plan', async (context) => {
  const { db, call } = setup()
  context.after(() => db.close())
  const today = (await call('state')).today
  await call('tickets', { title: 'Historical plan', date: '2020-01-01' })
  await assert.rejects(call('tickets/1/actions', { version: 1, action: 'start' }))
  await call('tickets/1/actions', {
    version: 1,
    action: 'partial',
    note: 'Read the first chapter',
    evidence: 'Notes',
  })
  const report = await call(`reports?from=${today}&to=${today}`)
  assert.equal(report.planned, 0)
  assert.equal(report.delivered[0].original, '2020-01-01')
  assert.equal(report.delivered[0].day, today)
})

test('a failed switch rolls back the pause and both histories', async (context) => {
  const { db, call } = setup()
  context.after(() => db.close())
  await call('bulk', [{ title: 'Current' }, { title: 'Next' }])
  await call('tickets/1/actions', { version: 1, action: 'start' })
  const before = await call('tickets')
  db.exec(
    `CREATE TRIGGER fail_switch BEFORE INSERT ON ticket_events WHEN NEW.ticketId=2 BEGIN SELECT RAISE(ABORT,'write failed'); END;`,
  )
  await assert.rejects(
    call('tickets/2/actions', { action: 'start', activeId: 1, version: 1 }),
    (error: Error) => error.cause instanceof Error && /write failed/.test(error.cause.message),
  )
  assert.deepEqual(await call('tickets'), before)
})
