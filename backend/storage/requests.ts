import type { DatabaseSync } from 'node:sqlite'
import { createHash } from 'node:crypto'
import { fail } from '../errors.ts'
import { transaction } from './database.ts'

export function executeRequest(
  db: DatabaseSync,
  key: string | undefined,
  request: string,
  run: () => unknown,
) {
  return transaction(db, () => {
    const hash = key ? createHash('sha256').update(request).digest('hex') : null
    if (key) {
      const cached = db.prepare('SELECT hash,response FROM requests WHERE key=?').get(key)
      if (cached) {
        if (cached.hash !== hash) fail('Idempotency key already used', 409)
        return String(cached.response)
      }
    }
    const result = run()
    const output = typeof result === 'string' ? result : JSON.stringify(result)
    if (key) db.prepare('INSERT INTO requests VALUES(?,?,?)').run(key, hash, output)
    return output
  })
}
