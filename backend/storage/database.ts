import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'

export function openDatabase(dir: string, name: 'personal' | 'sample') {
  mkdirSync(dir, { recursive: true, mode: 0o700 })

  const db = new DatabaseSync(`${dir}/${name}.sqlite`)
  db.exec(
    `
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS tickets(id INTEGER PRIMARY KEY AUTOINCREMENT,body TEXT, occurrence TEXT UNIQUE);
    CREATE TABLE IF NOT EXISTS routines(id INTEGER PRIMARY KEY AUTOINCREMENT,body TEXT);
    CREATE TABLE IF NOT EXISTS requests(key TEXT PRIMARY KEY,hash TEXT,response TEXT);
    CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY,value TEXT);
  `,
  )
  return db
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
