import { createServer } from 'node:http'
import { openDatabase } from './storage/database.ts'
import { createHandler } from './http/handler.ts'
import { createApi } from './http/api.ts'

const dir = process.env.DATA_DIR || 'data',
  zone = process.env.TZ || Intl.DateTimeFormat().resolvedOptions().timeZone

const token = process.env.DAYMARK_TOKEN,
  port = Number(process.env.PORT || 4317),
  host = process.env.HOST || '127.0.0.1'
if (host !== '127.0.0.1' && !token) throw Error('Set DAYMARK_TOKEN before enabling network access')

const api = createApi(openDatabase(dir, 'personal'), openDatabase(dir, 'sample'), zone)
createServer(createHandler(api, token)).listen(port, host, () =>
  console.log(`Daymark listening on http://${host}:${port}`),
)
