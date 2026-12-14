import { WORKSPACE } from '../../shared/constants.ts'
import type { IncomingHttpHeaders } from 'node:http'
import type { DatabaseSync } from 'node:sqlite'
import { transaction } from '../storage/database.ts'
import { executeRequest } from '../storage/requests.ts'
import { createStore } from '../storage/store.ts'
import { openWorkspace } from '../services/workspace.ts'
import { route } from './routes.ts'
import { reviewRoute } from './reviews.ts'

export function createApi(personal: DatabaseSync, sample: DatabaseSync, zone: string) {
  const formatter = new Intl.DateTimeFormat('sv-SE', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })

  return async (url: URL, method: string, headers: IncomingHttpHeaders, raw: string) => {
    const body: unknown = raw ? JSON.parse(raw) : {}
    const demo = headers['x-workspace'] === WORKSPACE.sample
    const db = demo ? sample : personal
    const today = formatter.format(new Date())
    const workspace = () => openWorkspace(createStore(db), today, zone, demo)
    const path = url.pathname.slice('/api/v1'.length)
    const key =
      method === 'POST' && headers['idempotency-key'] ? String(headers['idempotency-key']) : undefined
    if (path.startsWith('/reports/ai/')) {
      const snapshot = (from: string, to: string) =>
        transaction(db, () => {
          const w = workspace()
          return {
            today,
            tickets: w.scheduled(from, to),
            areaConfigs: w.configs(),
            settings: w.settings(),
          }
        })
      return JSON.stringify(await reviewRoute(path, method, body, key, snapshot))
    }
    return executeRequest(db, key, url.pathname + raw, () =>
      route(workspace(), path, method, url.searchParams, body),
    )
  }
}
