import { eq } from 'drizzle-orm'
import type { NodeSQLiteDatabase } from 'drizzle-orm/node-sqlite'
import {
  colors,
  iconNames,
  type AreaConfig,
  type Question,
  type Reason,
  type Settings,
} from '../../shared/preferences.ts'
import { areaTable, questions, reasonTable, meta } from './schema.ts'
import { fail, NOT_FOUND } from '../errors.ts'

function pick<T>(choices: readonly T[], used: T[]) {
  const remaining = choices.filter((v) => !used.includes(v))
  const pool = remaining.length ? remaining : choices
  return pool[Math.floor(Math.random() * pool.length)]!
}
export function defaults(existing: AreaConfig[]) {
  return {
    icon: pick(
      iconNames,
      existing.map((a) => a.icon),
    ),
    color: pick(
      colors,
      existing.map((a) => a.color),
    ),
    description: '',
    evidenceHint: '',
    includeInProgress: true,
    includeInReports: true,
    shareNameWithAI: false,
    sortOrder: Math.min(9999, Math.max(0, ...existing.map((a) => a.sortOrder)) + 1),
    archived: false,
  }
}
export function preferenceStore(db: NodeSQLiteDatabase) {
  const read = (key: string) => db.select().from(meta).where(eq(meta.key, key)).get()?.value
  function write<T>(key: string, data: T) {
    const value = JSON.stringify(data)
    db.insert(meta)
      .values({ key, value })
      .onConflictDoUpdate({ target: meta.key, set: { value } })
      .run()
    return data
  }
  const settings = (): Settings =>
    JSON.parse(read('settings') ?? 'null') ?? {
      weekStart: null,
      defaultAreaId: null,
      aiInstructions: '',
    }
  const focusId = (): number | null => JSON.parse(read('focus') ?? 'null')
  const configs = () =>
    db
      .select()
      .from(areaTable)
      .all()
      .filter((a) => a.id)
      .map(({ id, name, options }) => ({ id, name, ...options }))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
  function areaId(name: string, allowArchived = false) {
    const row = db.select().from(areaTable).where(eq(areaTable.name, name)).get()
    if (!row || (!allowArchived && row.options.archived))
      fail(`Unknown or archived area: ${name}. Add or restore it in Settings.`)
    return row.id
  }
  function checkScope(id: string | null) {
    if (id !== null && !configs().some((a) => a.id === id && !a.archived))
      fail('Choose an available area.')
  }
  function putArea(
    name: string,
    id: string = crypto.randomUUID(),
    options = defaults(configs()),
    create = true,
  ) {
    const all = configs()
    if (all.some((a) => a.name.toLowerCase() === name.toLowerCase() && a.id !== id))
      fail('Area already exists', 409)
    if (create) db.insert(areaTable).values({ name, id, options }).run()
    else {
      if (!all.some((a) => a.id === id)) fail('Area missing', 404)
      db.update(areaTable).set({ name, options }).where(eq(areaTable.id, id)).run()
      if (options.archived && settings().defaultAreaId === id)
        write('settings', { ...settings(), defaultAreaId: null })
    }
    return { id, name, ...options }
  }
  const reasons = () => db.select().from(reasonTable).all()
  return {
    configs,
    areaId,
    settings,
    focusId,
    reasons,
    questions: () => db.select().from(questions).all(),
    areas: () =>
      configs()
        .filter((a) => !a.archived)
        .map((a) => a.name),
    checkArea: (name: string) => areaId(name),
    defaultArea: () => {
      const id = settings().defaultAreaId
      return id ? (configs().find((a) => a.id === id)?.name ?? '') : ''
    },
    addArea: (name: string) => putArea(name),
    updateArea: ({ id, name, ...options }: AreaConfig) => putArea(name, id, options, false),
    setFocus: (id: number | null) => write('focus', id),
    saveSettings: (data: Settings) => {
      checkScope(data.defaultAreaId)
      return write('settings', data)
    },
    saveQuestion: (data: Omit<Question, 'id'>, id?: number) => {
      checkScope(data.areaId)
      return id
        ? (db.update(questions).set(data).where(eq(questions.id, id)).returning().get() ??
            fail(NOT_FOUND.question, 404))
        : db.insert(questions).values(data).returning().get()
    },
    deleteQuestion: (id: number) =>
      db.delete(questions).where(eq(questions.id, id)).returning().get() ??
      fail(NOT_FOUND.question, 404),
    saveReason: (data: Omit<Reason, 'id'>, id?: number) => {
      const list = reasons().filter((r) => r.kind === data.kind)
      if (list.some((r) => r.id !== id && r.text === data.text)) fail('Reason already exists', 409)
      if (!id) return db.insert(reasonTable).values(data).returning().get()
      if (!list.some((r) => r.id === id)) fail('Reason missing', 404)
      if (data.archived && !list.some((r) => !r.archived && r.id !== id))
        fail('Keep at least one reason available.')
      return db.update(reasonTable).set(data).where(eq(reasonTable.id, id)).returning().get()
    },
  }
}
