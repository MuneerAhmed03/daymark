import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { migrate } from '../backend/storage/migrate.ts'

test('AI preview hides custom labels and free text until enabled; stale confirmation stays local', async (context) => {
  process.env.DAYMARK_AI_BASE_URL = 'http://127.0.0.1:1/v1'
  process.env.DAYMARK_AI_MODEL = 'test'
  const { createApi } = await import('../backend/http/api.ts')
  const db = new DatabaseSync(':memory:')
  context.after(() => db.close())
  migrate(db)
  const api = createApi(db, db, 'UTC')
  const call = async (path: string, body?: unknown) =>
    JSON.parse(
      await api(
        new URL('http://localhost/api/v1/' + path),
        body ? 'POST' : 'GET',
        {},
        JSON.stringify(body) ?? '',
      ),
    )
  const date = (await call('state')).today
  const area = await call('areas', { name: 'Private area' })
  await call('reasons', { kind: 'block', text: 'Private reason' })
  await call('tickets', { title: 'Private title', area: 'Private area', date })
  await call('tickets/1/actions', {
    version: 1,
    action: 'block',
    reason: 'Private reason',
    note: 'Private blocker',
  })
  await call('tickets/1/actions', { version: 2, action: 'unblock', resolution: 'Private resolution' })
  const range = { from: date, to: date }
  const preview = await call('reports/ai/preview', range)
  assert.doesNotMatch(preview.payload, /Private/)
  const detailed = await call('reports/ai/preview', { ...range, includeDetails: true })
  assert.doesNotMatch(detailed.payload, /Private area/)
  assert.match(detailed.payload, /Private reason/)
  await call('areas/update', { ...area, shareNameWithAI: true })
  await call('settings', { ...(await call('state')).settings, aiInstructions: 'Emphasize progress' })
  const shared = await call('reports/ai/preview', range)
  assert.match(shared.payload, /Private area/)
  assert.match(shared.payload, /Emphasize progress/)
  assert.doesNotMatch(shared.payload, /Private title/)
  await assert.rejects(call('reports/ai/generate', { ...range, digest: preview.digest }), {
    status: 409,
  })
  assert.match(detailed.payload, /Private resolution/)
  await call('tickets/1/actions', { version: 3, action: 'start' })
  await assert.rejects(call('reports/ai/generate', { ...range, digest: shared.digest }), {
    status: 409,
  })
  await call('areas/update', { ...area, includeInReports: false })
  await assert.rejects(call('reports/ai/preview', range), { status: 400 })
})
