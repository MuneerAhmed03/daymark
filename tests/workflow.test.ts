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
  await call('focus', { id: 1 })
  await assert.rejects(change(2, 1, 'start'), /Inbox capture/)
  await assert.rejects(
    change(2, 1, 'block', { reason: 'Missing resources', note: 'Missing tools' }),
    /Inbox capture/,
  )
  const scheduled = await change(2, 1, 'edit', { plan: { title: 'Repair the shelf', date } })
  assert.equal(scheduled.status, 'Planned')
  assert.equal(scheduled.original, date)
  assert.equal(scheduled.origin, 'inbox')
  assert.equal(scheduled.unplanned, true)
  assert.deepEqual(
    scheduled.history.map((e: { action: string }) => e.action),
    ['created', 'edit'],
  )
  assert.equal((await call('tickets')).length, 2)
  await assert.rejects(change(2, 1, 'edit', { plan: { title: 'Duplicate', date } }), { status: 409 })
  await change(2, 2, 'start')
  assert.equal((await call('state')).focusId, 1)
  assert.equal((await call('tickets?status=In%20progress')).length, 2)
  assert.equal((await call(`reports?from=${date}&to=${date}`)).patterns.switches.length, 0)
  await call('focus', { id: 2 })
  await assert.rejects(change(1, 2, 'pause'))
  await assert.rejects(change(1, 2, 'todo', { interruptedBy: 2 }))
  const returned = await change(1, 2, 'todo')
  assert.equal(returned.status, 'Planned')
  assert.equal(returned.history.at(-1).action, 'todo')
  assert.equal(returned.date, date)
  assert.equal((await call(`reports?from=${date}&to=${date}`)).patterns.switches.length, 0)
  await change(1, 3, 'start')
  await assert.rejects(change(2, 3, 'block'))
  await change(2, 3, 'block', {
    interruptedBy: 1,
    switchReason: 'Urgent interruption',
    reason: 'Missing resources',
    note: 'Needed a tool',
  })
  await change(2, 4, 'start', { resolution: 'Borrowed it' })
  await assert.rejects(change(2, 5, 'done'))
  await change(2, 5, 'done', { note: 'Repaired the shelf', evidence: 'Photo', smallStep: 'Yes' })
  assert.equal((await call('state')).focusId, null)
  await assert.rejects(change(2, 6, 'start'))
  await assert.rejects(change(1, 4, 'skip'))
  await change(1, 4, 'skip', { skipReason: 'Unplanned work came up', smallStep: 'No' })
  const report = await call(`reports?from=${date}&to=${date}`)
  assert.equal(report.blocks[0].resolution, 'Borrowed it')
  assert.equal(report.patterns.unplanned, 1)
  assert.equal(report.patterns.starts[0].planned, `${date} 08:00`)
  assert.equal(report.patterns.switches[0].reason, 'Urgent interruption')
  assert.equal(report.patterns.steps[0].done, 1)
  assert.ok(report.groups.some((group: { area: string }) => group.area === 'Piano'))
  await change(2, 6, 'reopen')
  const reopened = await call(`reports?from=${date}&to=${date}`)
  assert.equal(reopened.patterns.steps[0].count, 0)
  assert.equal((await call('state')).focusId, null)
  await assert.rejects(change(2, 6, 'comment', { note: 'stale' }), { status: 409 })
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

test('a failed start rolls back status and leaves other histories untouched', async (context) => {
  const { db, call } = setup()
  context.after(() => db.close())
  const { today: date } = await call('state')
  await call('bulk', [
    { title: 'Current', date },
    { title: 'Next', date },
  ])
  await call('tickets/1/actions', { version: 1, action: 'start' })
  const before = await call('tickets')
  db.exec(
    `CREATE TRIGGER fail_switch BEFORE INSERT ON ticket_events WHEN NEW.ticketId=2 BEGIN SELECT RAISE(ABORT,'write failed'); END;`,
  )
  await assert.rejects(
    call('tickets/2/actions', { action: 'start', version: 1 }),
    (error: Error) => error.cause instanceof Error && /write failed/.test(error.cause.message),
  )
  assert.deepEqual(await call('tickets'), before)
})

test('area defaults, history snapshots and reports survive edits and archival', async (context) => {
  const { db, call } = setup()
  context.after(() => db.close())
  const { today: date, areas, questions, settings } = await call('state')
  assert.deepEqual(areas, [])
  assert.equal(questions.length, 7)
  assert.equal((await call('tickets', { title: 'Capture' })).area, '')
  const area = await call('areas', { name: 'Writing' })
  const another = await call('areas', { name: 'Design' })
  assert.notEqual(area.color, another.color)
  assert.notEqual(area.icon, another.icon)
  await call('settings', { ...settings, defaultAreaId: area.id, weekStart: 0 })
  const batch = await call('bulk', [
    { title: 'Article', date },
    { title: 'Idea', area: '' },
  ])
  assert.deepEqual(
    batch.map((t: { area: string }) => t.area),
    ['Writing', ''],
  )
  const q = await call('questions', { text: 'What did the reader learn?', areaId: area.id })
  const path = 'tickets/2/actions'
  await call(path, { action: 'start', version: 1 })
  await call(path, {
    action: 'done',
    version: 2,
    evidence: 'Draft',
    question: q.text,
    note: 'How to make tea.',
  })
  await call('questions', { ...q, text: 'What changed?' })
  await call('questions/delete', { id: q.id })
  const renamed = await call('areas/update', {
    ...area,
    name: 'Editorial',
    includeInReports: false,
    archived: true,
  })
  const state = await call('export')
  assert.equal(state.settings.defaultAreaId, null)
  assert.equal(state.tickets[1].area, 'Editorial')
  assert.equal(state.tickets[1].history[0].plan.area, 'Writing')
  assert.equal(state.tickets[1].history.at(-1).question, q.text)
  await assert.rejects(call('tickets', { title: 'Draft', area: 'Editorial' }))
  const report = await call(`reports?from=${date}&to=${date}`)
  assert.equal(report.planned, 0)
  assert.deepEqual(report.delivered, [])
  await call('areas/update', { ...renamed, archived: false })
  assert.equal((await call('tickets?area=Editorial')).length, 1)
})

test('custom reason labels are validated on entry and preserved after retirement', async (context) => {
  const { db, call } = setup()
  context.after(() => db.close())
  const date = (await call('state')).today
  const reason = await call('reasons', { kind: 'block', text: 'No access' })
  await call('tickets', { title: 'Print', date })
  const action = { action: 'block', reason: reason.text, note: 'Missing key', version: 1 }
  await call('tickets/1/actions', action)
  await call('reasons', { ...reason, archived: true })
  await call('tickets/1/actions', { action: 'unblock', version: 2 })
  await assert.rejects(call('tickets/1/actions', { ...action, version: 3 }))
  assert.equal((await call(`reports?from=${date}&to=${date}`)).blocks[0].reason, reason.text)
})

test('reviewing a capture preserves notes and schedules it only on the chosen date', async (context) => {
  const { db, call } = setup()
  context.after(() => db.close())
  const { today } = await call('state')
  const date = new Date(Date.parse(today) + 86400000).toISOString().slice(0, 10)
  const capture = await call('tickets', { title: 'Idea' })
  const path = `tickets/${capture.id}/actions`
  await call(path, { version: 1, action: 'comment', note: 'Remember the example' })
  await assert.rejects(call(path, { version: 2, action: 'edit', plan: { title: '', date } }))
  assert.equal((await call('tickets/1')).date, '')
  const plan = { title: 'Write a draft', date, next: 'Open notes' }
  const ticket = await call(path, { version: 2, action: 'edit', plan })
  assert.equal(ticket.id, capture.id)
  assert.equal(ticket.history[1].note, 'Remember the example')
  assert.equal(ticket.status, 'Planned')
  assert.equal(ticket.next, plan.next)
  assert.equal((await call(`reports?from=${today}&to=${today}`)).planned, 0)
  assert.equal((await call(`reports?from=${date}&to=${date}`)).planned, 1)
  await assert.rejects(call(path, { version: 3, action: 'edit', plan: { ...plan, date: today } }))
})
