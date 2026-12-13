import { WORKSPACE } from '../../shared/constants.ts'
import { migrate } from './migrate.ts'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'

export function openDatabase(dir: string, name: (typeof WORKSPACE)[keyof typeof WORKSPACE]) {
  mkdirSync(dir, { recursive: true, mode: 0o700 })

  const db = new DatabaseSync(`${dir}/${name}.sqlite`)
  try {
    db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON')
    transaction(db, () => migrate(db))
    return db
  } catch (error) {
    db.close()
    throw error
  }
}

export function transaction<T>(db: DatabaseSync, work: () => T): T {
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
