import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { z } from 'zod'
import Papa from 'papaparse'
import { generateReview, prepareReview, reviewConfig } from './ai-provider.ts'
import { reviewConfirmation, reviewRange } from './ai-review.ts'
import {
  plan,
  routine,
  date,
  change,
  closed,
  isPast,
  shift,
  weekday,
  summarize,
  type Ticket,
  type Routine,
  type Change,
  type Plan,
  type Entry,
} from './model.ts'

const dir = process.env.DATA_DIR || 'data',
  zone = process.env.TZ || Intl.DateTimeFormat().resolvedOptions().timeZone
const formatter = new Intl.DateTimeFormat('sv-SE', {
  timeZone: zone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
const now = () => new Date().toISOString()
mkdirSync(dir, { recursive: true, mode: 0o700 })
function open(name: string) {
  const db = new DatabaseSync(`${dir}/${name}.sqlite`)
  db.exec(
    `PRAGMA journal_mode=WAL;CREATE TABLE IF NOT EXISTS tickets(id INTEGER PRIMARY KEY AUTOINCREMENT,body TEXT, occurrence TEXT UNIQUE);CREATE TABLE IF NOT EXISTS routines(id INTEGER PRIMARY KEY AUTOINCREMENT,body TEXT);CREATE TABLE IF NOT EXISTS requests(key TEXT PRIMARY KEY,hash TEXT,response TEXT);CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY,value TEXT)`,
  )
  return db
}
const personal = open('personal'),
  example = open('sample')
function fail(message: string, status = 400): never {
  throw Object.assign(new Error(message), { status })
}
function workspace(db: DatabaseSync, today: string) {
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
  function add(input: Plan, routineId?: number) {
    const id = Number(
      db
        .prepare('INSERT INTO tickets(occurrence) VALUES(?)')
        .run(routineId ? `${routineId}:${input.date}` : null).lastInsertRowid,
    )
    return save({
      ...input,
      id,
      routineId,
      original: input.date,
      status: 'Planned',
      version: 1,
      resume: '',
      history: [{ action: 'created', at: now(), plan: input }],
    })
  }
  function generate() {
    for (const rule of routines().filter((rule) => rule.enabled)) {
      const until = shift(today, 35),
        cursor = `rule${rule.id}`,
        last = db.prepare('SELECT value FROM meta WHERE key=?').get(cursor)?.value
      if (last && String(last) >= until) continue
      const { id, enabled, days, ...input } = rule
      for (let day = last ? shift(String(last), 1) : rule.date; day <= until; day = shift(day, 1))
        if (days.includes(weekday(day))) add({ ...input, date: day }, id)
      db.prepare('INSERT OR REPLACE INTO meta VALUES(?,?)').run(cursor, until)
    }
  }
  function record(ticket: Ticket, event: Entry) {
    ticket.history.push(event)
    ticket.version++
    return save(ticket)
  }
  function transition(ticket: Ticket, input: Change, actionDay = today) {
    const { version, action, note, evidence, reason, resume, activeId, switchNote, units, unit } = input
    if (ticket.version !== version) fail('Ticket changed. Reopen it and try again.', 409)
    const previous = ticket.status,
      final = closed.includes(previous)
    if (final && !['comment', 'reopen'].includes(action)) fail('Reopen this ticket first.')
    if (action === 'reopen' && !final) fail('Ticket is already open.')
    const { skipReason, smallStep, smallStepNote } = input
    if (action !== 'skip' && (skipReason || smallStep || smallStepNote))
      fail('Skip details only apply to the skip action.')
    if (action === 'start') {
      if (isPast(ticket, actionDay)) fail('This day has passed. Record the ticket’s outcome instead.')
      if (previous === 'In progress') fail('Already in progress.')
      const active = tickets().find((row) => row.status === 'In progress')
      if (active) {
        if (active.id !== activeId) fail('Another ticket is active. Confirm the switch.', 409)
        active.status = 'Paused'
        active.resume = switchNote || active.resume || active.next
        record(active, {
          at: now(),
          action: 'pause',
          resume: active.resume,
          note: `Switched to DM-${ticket.id}`,
        })
      }
      if (!ticket.date) {
        ticket.date = actionDay
        ticket.original ||= actionDay
      }
      ticket.status = 'In progress'
    } else if (action === 'unblock') {
      if (previous !== 'Blocked') fail('Only blocked tickets can be unblocked.')
      ticket.status = 'Planned'
    } else if (action === 'block') {
      if (previous === 'Blocked' || !reason || !note || note.length < 8)
        fail('Choose a reason and explain what stopped you (8+ characters).')
      ticket.status = 'Blocked'
    } else if (action === 'done' || action === 'partial') {
      if (previous !== 'In progress' && !isPast(ticket, actionDay))
        fail('Start or resume the ticket first.')
      if (
        !evidence ||
        evidence.length < 4 ||
        !note ||
        note.length < 8 ||
        note.toLowerCase() === evidence.toLowerCase()
      )
        fail('Provide evidence and a separate reflection (8+ characters).')
      if ((units != null) !== Boolean(unit)) fail('Enter both the amount and unit.')
      ticket.status = action === 'done' ? 'Done' : 'Partial'
    } else if (action === 'pause') {
      if (previous !== 'In progress') fail('Only active tickets can pause.')
      ticket.status = 'Paused'
    } else if (action === 'edit') {
      if (!input.plan) fail('Plan required.')
      if (ticket.date && input.plan.date !== ticket.date)
        fail('A scheduled ticket keeps its date. Create a separate ticket for another day.')
      Object.assign(ticket, input.plan)
      ticket.original ||= ticket.date
    } else if (action === 'skip') {
      if (!ticket.date) fail('Only scheduled tickets can be skipped.')
      if (!skipReason || !smallStep)
        fail('Choose what got in the way and answer the small step question.')
      if (skipReason === 'Other' && !note) fail('Describe what got in the way.')
      if (smallStep !== 'Yes' && smallStepNote) fail('Describe a small step only if you tried one.')
      ticket.status = 'Skipped'
    } else if (action === 'comment') {
      if (!note) fail('Write a comment first.')
    } else if (action === 'checkpoint') {
      if (!resume) fail('Write a next step first.')
    } else ticket.status = action === 'cancel' ? 'Cancelled' : 'Planned'
    if (resume !== undefined) ticket.resume = resume
    return record(ticket, { ...input, at: now() })
  }
  function seed() {
    if (db !== example || db.prepare('SELECT id FROM tickets LIMIT 1').get()) return
    db.exec('INSERT INTO tickets(id) VALUES(100);DELETE FROM tickets;')
    for (let offset = -6; offset < 0; offset++) {
      const task = add(
        plan.parse({
          title: offset % 2 ? 'Review graph traversal' : 'Upper body workout',
          area: offset % 2 ? 'DSA' : 'Gym',
          date: shift(today, offset),
        }),
      )
      transition(task, { action: 'start', version: 1 }, task.date)
      if (offset === -3) {
        transition(task, {
          action: 'block',
          version: 2,
          note: 'Needed a worked example of BFS.',
          reason: 'Unclear next step',
        })
        transition(
          task,
          { action: 'start', version: 3, note: 'Traced the example by hand.' },
          task.date,
        )
      }
      transition(task, {
        action: 'done',
        version: task.version,
        evidence: offset % 2 ? 'Traversal notes' : 'Workout log',
        note: offset % 2 ? 'Can now trace the queue by hand.' : 'Finished all planned sets.',
      })
      for (const event of task.history)
        event.at = new Date(Date.now() + offset * 86400000).toISOString()
      save(task)
    }
    const make = (
      area: Plan['area'],
      title: string,
      next: string,
      time: string,
      goal = '',
      link = '',
    ) => add(plan.parse({ title, area, date: today, next, time, goal, link }))
    const first = make('Food', 'Prep breakfast & lunch', 'Pack lunch for the day', '08:00')
    transition(first, { action: 'start', version: 1 })
    transition(first, {
      action: 'done',
      version: 2,
      evidence: 'Two meals prepared',
      note: 'Packed lunch before heading out.',
    })
    const active = make(
      'DSA',
      'Practice sliding window problems',
      'Trace the first example by hand.',
      '09:00',
      'Solve one problem and explain when to shrink the window.',
      'https://leetcode.com/problems/longest-substring-without-repeating-characters/',
    )
    transition(active, { action: 'start', version: 1 })
    make('Study', 'Read System Design · Chapter 4', 'Open the chapter on consistent hashing.', '11:00')
    make('Gym', 'Push day workout', 'Pack your gym bag and water bottle.', '17:30')
    make('Social', 'Dinner with friends', 'Confirm the reservation.', '20:00')
    make('Personal', 'Plan the week ahead', 'Pick one priority for each day.', '')
    for (const title of [
      'Look up a new recipe',
      'Renew library membership',
      'Check weekend hiking routes',
    ])
      add(plan.parse({ title }))
  }
  const snapshot = () => ({
    today,
    zone,
    demo: db === example,
    tickets: tickets(),
    routines: routines(),
  })
  function reviewSnapshot() {
    seed()
    generate()
    return snapshot()
  }
  function api(path: string, method: string, params: URLSearchParams, body: unknown) {
    seed()
    generate()
    if (method === 'GET') {
      if (path === '/state' || path === '/export') return snapshot()
      if (path === '/reports') {
        const from = date.parse(params.get('from')),
          to = date.parse(params.get('to'))
        if (from > to) fail('Invalid date range')
        return summarize(tickets(), from, to, zone)
      }
      if (path === '/tickets')
        return tickets().filter((ticket) =>
          ['area', 'status', 'date'].every(
            (field) => !params.has(field) || params.get(field) === ticket[field as keyof Plan],
          ),
        )
      if (path === '/routines') return routines()
      if (path === '/schema')
        return {
          ticket: z.toJSONSchema(plan, { io: 'input' }),
          change: z.toJSONSchema(change, { io: 'input' }),
          routine: z.toJSONSchema(routine, { io: 'input' }),
        }
      if (path === '/csv')
        return Papa.unparse(
          tickets().map(({ history, ...ticket }) => ({ ...ticket, history: JSON.stringify(history) })),
          { escapeFormulae: true },
        )
      const match = path.match(/^\/tickets\/(\d+)$/)
      if (match)
        return (
          tickets().find((ticket) => ticket.id === Number(match[1])) ?? fail('Ticket not found', 404)
        )
    }
    if (method === 'POST') {
      if (path === '/tickets') return add(plan.parse(body))
      if (path === '/bulk' || path === '/validate') {
        const inputs = z.array(plan).min(1).max(1000).parse(body)
        return path === '/validate' ? inputs : inputs.map((input) => add(input))
      }
      if (path === '/routines') {
        const input = routine.parse(body)
        if (input.date < shift(today, -365)) fail('Choose a start date within the last year.')
        const id = Number(db.prepare('INSERT INTO routines DEFAULT VALUES').run().lastInsertRowid)
        const rule = { ...input, id, enabled: true }
        db.prepare('UPDATE routines SET body=? WHERE id=?').run(JSON.stringify(rule), id)
        generate()
        return rule
      }
      const stop = path.match(/^\/routines\/(\d+)\/stop$/)
      if (stop) {
        const rule =
          routines().find((row) => row.id === Number(stop[1])) ?? fail('Routine missing', 404)
        rule.enabled = false
        db.prepare('UPDATE routines SET body=? WHERE id=?').run(JSON.stringify(rule), rule.id)
        for (const ticket of tickets())
          if (ticket.routineId === rule.id && ticket.version === 1 && ticket.date > today)
            transition(ticket, { version: 1, action: 'cancel', note: 'Routine stopped' })
        return rule
      }
      const match = path.match(/^\/tickets\/(\d+)\/actions$/)
      if (match)
        return transition(
          tickets().find((ticket) => ticket.id === Number(match[1])) ?? fail('Ticket missing', 404),
          change.parse(body),
        )
    }
    fail('Route not found', 404)
  }
  return { api, reviewSnapshot }
}
function transaction<T>(db: DatabaseSync, work: () => T): T {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = work()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
const token = process.env.DAYMARK_TOKEN,
  port = Number(process.env.PORT || 4317),
  host = process.env.HOST || '127.0.0.1'
if (host !== '127.0.0.1' && !token) throw Error('Set DAYMARK_TOKEN before enabling network access')
createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; font-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
  )
  try {
    const url = new URL(req.url || '/', 'http://localhost'),
      path = url.pathname
    if (!token && !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || ''))
      fail('Local access only', 403)
    if (!path.startsWith('/api/v1/')) {
      const file = path === '/' ? '/index.html' : path
      if (!/^\/(assets\/[-\w.]+|index\.html|hills\.svg|icon\.svg)$/.test(file))
        fail('Missing file', 404)
      const types: Record<string, string> = {
        html: 'text/html',
        css: 'text/css',
        js: 'text/javascript',
        woff2: 'font/woff2',
        svg: 'image/svg+xml',
      }
      res.setHeader('Content-Type', types[file.split('.').pop()!] || 'application/octet-stream')
      res.end(readFileSync(`dist${file}`))
      return
    }
    if (token && req.headers.authorization !== `Bearer ${token}`)
      fail('Sign in with your server token.', 401)
    if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)
      fail('Cross-origin request rejected', 403)
    let raw = ''
    req.setEncoding('utf8')
    for await (const part of req) {
      raw += part
      if (raw.length > 4_000_000) fail('Payload too large', 413)
    }
    if (req.method === 'POST' && req.headers['content-type']?.split(';')[0] !== 'application/json')
      fail('Use application/json', 415)
    const body = raw ? JSON.parse(raw) : {},
      db = req.headers['x-workspace'] === 'sample' ? example : personal
    const current = workspace(db, formatter.format(new Date()))
    if (path.startsWith('/api/v1/reports/ai/')) {
      res.setHeader('Content-Type', 'application/json')
      if (req.method === 'GET' && path.endsWith('/ai/config')) {
        res.end(JSON.stringify(reviewConfig()))
        return
      }
      const isPreview = path === '/api/v1/reports/ai/preview'
      const isGenerate = path === '/api/v1/reports/ai/generate'
      if (req.method !== 'POST' || (!isPreview && !isGenerate)) fail('Route not found', 404)
      if (req.headers['idempotency-key']) fail('AI review requests do not use an idempotency key.')
      const confirmation = isGenerate ? reviewConfirmation.parse(body) : undefined
      const range = confirmation ?? reviewRange.parse(body)
      if (!reviewConfig().enabled) fail('AI weekly review is not configured on this server.', 503)
      const snapshot = transaction(db, current.reviewSnapshot)
      const prepared = prepareReview(snapshot, range)
      const result = confirmation
        ? await generateReview(prepared, confirmation.digest)
        : prepared.preview
      res.end(JSON.stringify(result))
      return
    }
    const id = req.method === 'POST' ? req.headers['idempotency-key'] : null,
      hash = createHash('sha256')
        .update(path + raw)
        .digest('hex')
    const output = transaction(db, () => {
      const cached = id ? db.prepare('SELECT * FROM requests WHERE key=?').get(String(id)) : null
      if (cached && cached.hash !== hash) fail('Idempotency key already used', 409)
      const result = cached
        ? String(cached.response)
        : current.api(path.slice(7), req.method!, url.searchParams, body)
      const output = typeof result === 'string' ? result : JSON.stringify(result)
      if (id && !cached) db.prepare('INSERT INTO requests VALUES(?,?,?)').run(String(id), hash, output)
      return output
    })
    res.setHeader('Content-Type', path.endsWith('/csv') ? 'text/csv' : 'application/json')
    res.end(output)
  } catch (error: any) {
    const validation = error instanceof z.ZodError
    res.statusCode = validation || error instanceof SyntaxError ? 400 : error.status || 500
    res.setHeader('Content-Type', 'application/json')
    res.end(
      JSON.stringify({
        error: validation
          ? error.issues
              .slice(0, 6)
              .map((issue) => issue.path.join('.') + ': ' + issue.message)
              .join('; ')
          : res.statusCode === 500
            ? 'Server error'
            : error.message,
      }),
    )
    if (res.statusCode === 500) console.error(error)
  }
}).listen(port, host, () => console.log(`Daymark listening on http://${host}:${port}`))
