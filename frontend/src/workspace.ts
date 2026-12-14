import { DIALOG, statusLabel } from './constants'
import { ACTION, PAGE } from '../../shared/constants'
import { createContext, useContext, useEffect, useState } from 'react'
import { closed, key, State, Ticket, Change } from '../../shared/model'
import { stageAction, type Stage } from './board/stages'
import { Page } from './navigation'
import { sort } from './format'
import { sample, request } from './api'
export function useController() {
  const [state, setState] = useState<State>(),
    [page, setPage] = useState<Page>(PAGE.today),
    [date, setDate] = useState(''),
    [modal, setModal] = useState(''),
    [selected, select] = useState<number>(),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [sidebar, setSidebar] = useState(false),
    [toast, setToast] = useState('')
  const refresh = async () => {
    const result: State = await request('state')
    setState(result)
  }
  useEffect(() => {
    const load = () => {
      if (!document.querySelector('dialog')) refresh().catch((reason) => setError(reason.message))
    }
    load()
    window.addEventListener('focus', load)
    return () => window.removeEventListener('focus', load)
  }, [])
  useEffect(() => {
    if (!toast) return
    const timeout = setTimeout(() => setToast(''), 3200)
    return () => clearTimeout(timeout)
  }, [toast])
  function open(name = '', ticket?: Ticket) {
    select(ticket?.id)
    setModal(name)
    setError('')
    setSidebar(false)
  }
  function go(destination: Page) {
    setPage(destination)
    setDate('')
    open()
  }
  async function run(work: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await work()
    } catch (reason: any) {
      setError(reason.message)
    } finally {
      setBusy(false)
    }
  }

  return {
    state,
    page,
    date,
    setDate,
    modal,
    selected,
    error,
    setError,
    busy,
    sidebar,
    setSidebar,
    setToast,
    refresh,
    open,
    go,
    run,
    toast,
  }
}

type Controller = ReturnType<typeof useController>
export function bindWorkspace(controller: Controller, state: State) {
  const { date, modal, selected, setToast, refresh, open, run } = controller
  const { tickets, today, routines } = state,
    day = date || today,
    current = tickets.find((ticket) => ticket.id === selected),
    pin = tickets.find((ticket) => ticket.id === state.focusId),
    inbox = tickets.filter((ticket) => !ticket.date && !closed.includes(ticket.status)),
    rows = tickets.filter((ticket) => ticket.date === day).sort(sort)
  const draftKey = `${sample}:${selected}:${modal === DIALOG.now ? DIALOG.ticket : modal}`
  function act(ticket: Ticket, input: Omit<Change, 'version'>, stay = false) {
    run(async () => {
      const updated = await request(`tickets/${ticket.id}/actions`, {
        ...input,
        version: ticket.version,
      })
      if (input.action === ACTION.comment || input.action === ACTION.checkpoint)
        localStorage.removeItem(draftKey)
      await refresh()
      open(stay ? DIALOG.ticket : '', updated)
      setToast(
        input.action === ACTION.comment || input.action === ACTION.checkpoint
          ? 'Comment added'
          : `${key(updated.id)} · ${statusLabel(updated.status)}`,
      )
    })
  }
  function moveTo(ticket: Ticket, target: Stage, stay = false) {
    const action = stageAction(ticket, target)
    if (action === ACTION.block || action === ACTION.done)
      open(action === ACTION.block ? DIALOG.block : DIALOG.done, ticket)
    else act(ticket, { action }, stay)
  }
  function start(ticket: Ticket, stay = false) {
    act(ticket, { action: ACTION.start }, stay)
  }
  type Results = {
    areas: State['areaConfigs'][number]
    'areas/update': State['areaConfigs'][number]
    focus: { id: number | null }
    questions: State['questions'][number]
    'questions/delete': State['questions'][number]
    settings: State['settings']
    reasons: State['reasons'][number]
  }
  function configure<K extends keyof Results>(
    path: K,
    data: unknown,
    after?: (result: Results[K]) => void,
  ) {
    run(async () => {
      const result = await request(path, data)
      await refresh()
      after?.(result)
    })
  }
  function togglePin(ticket: Ticket) {
    configure('focus', { id: ticket === pin ? null : ticket.id })
  }
  const labels = (kind: State['reasons'][number]['kind']) =>
    state.reasons.filter((r) => r.kind === kind && !r.archived).map((r) => r.text)
  return {
    ...controller,
    state,
    tickets,
    today,
    routines,
    day,
    current,
    pin,
    togglePin,
    moveTo,
    configure,
    labels,
    inbox,
    rows,
    draftKey,
    act,
    start,
  }
}
export const Workspace = createContext<ReturnType<typeof bindWorkspace> | null>(null)
export function useWorkspace() {
  const workspace = useContext(Workspace)
  if (!workspace) throw Error('Workspace unavailable')
  return workspace
}
