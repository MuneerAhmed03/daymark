import type { DatabaseSync } from 'node:sqlite'
import { drizzle } from 'drizzle-orm/node-sqlite'
import { eq } from 'drizzle-orm'
import { areaTable, meta, routines, tickets } from './schema.ts'
import { ticketRepository } from './tickets.ts'
import type { Routine } from '../../shared/model.ts'
import { fail } from '../errors.ts'

export type Store = ReturnType<typeof createStore>
export function createStore(client: DatabaseSync) {
  const db = drizzle({ client })
  function initializeSample() {
    if (db.select({ id: tickets.id }).from(tickets).get()) return false
    client.exec(
      "INSERT INTO sqlite_sequence(name,seq) SELECT 'tickets',100 WHERE NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name='tickets')",
    )
    return true
  }
  function addArea(name: string) {
    if (!db.insert(areaTable).values({ name }).onConflictDoNothing().returning().get())
      fail('Area already exists', 409)
    return { name }
  }
  function checkArea(name: string) {
    if (!db.select().from(areaTable).where(eq(areaTable.name, name)).get())
      fail(`Unknown area: ${name}. Add it in Settings first.`)
  }
  function insertRoutine(input: Omit<Routine, 'id' | 'enabled'>) {
    checkArea(input.area)
    return db
      .insert(routines)
      .values({ ...input, enabled: true })
      .returning()
      .get()
  }
  return {
    ...ticketRepository(db),
    initializeSample,
    addArea,
    checkArea,
    insertRoutine,
    areas: () =>
      db
        .select()
        .from(areaTable)
        .all()
        .map((row) => row.name),
    routines: () => db.select().from(routines).orderBy(routines.id).all(),
    saveRoutine: (rule: Routine) =>
      db.update(routines).set({ enabled: rule.enabled }).where(eq(routines.id, rule.id)).run(),
    lastGenerated: (id: number) =>
      db
        .select()
        .from(meta)
        .where(eq(meta.key, `rule${id}`))
        .get()?.value,
    markGenerated: (id: number, value: string) =>
      db
        .insert(meta)
        .values({ key: `rule${id}`, value })
        .onConflictDoUpdate({ target: meta.key, set: { value } })
        .run(),
  }
}
