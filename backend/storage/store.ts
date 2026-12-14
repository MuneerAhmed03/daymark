import type { DatabaseSync } from 'node:sqlite'
import { drizzle } from 'drizzle-orm/node-sqlite'
import { eq } from 'drizzle-orm'
import { areaTable, meta, routines, tickets } from './schema.ts'
import { ticketRepository } from './tickets.ts'
import type { Routine } from '../../shared/model.ts'
import { preferenceStore } from './preferences.ts'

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
  const prefs = preferenceStore(db)
  function insertRoutine(input: Omit<Routine, 'id' | 'enabled'>) {
    const row = db
      .insert(routines)
      .values({ ...input, area: prefs.areaId(input.area), enabled: true })
      .returning()
      .get()
    return { ...row, area: input.area }
  }
  return {
    ...prefs,
    ...ticketRepository(db, prefs.areaId),
    initializeSample,
    insertRoutine,
    routines: () =>
      db
        .select()
        .from(routines)
        .innerJoin(areaTable, eq(areaTable.id, routines.area))
        .orderBy(routines.id)
        .all()
        .map((row) => ({ ...row.routines, area: row.areas.name })),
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
