import { horizon } from '../limits.ts'
import { fail, NOT_FOUND } from '../errors.ts'
import { closed, type State } from '../../shared/model.ts'
import type { Store } from '../storage/store.ts'
import { ticketService } from './tickets.ts'
import { routineService } from './routines.ts'
import { seedSample } from './sample.ts'

export type Workspace = ReturnType<typeof openWorkspace>
export function openWorkspace(store: Store, today: string, zone: string, demo: boolean) {
  const tickets = ticketService(store, today)
  const routines = routineService(store, tickets, today)
  if (demo) seedSample(store, tickets, today)
  routines.generate()
  const snapshot = (): State => {
    const tickets = store.tickets(),
      focusId = store.focusId()
    return {
      today,
      zone,
      demo,
      horizon,
      areaConfigs: store.configs(),
      settings: store.settings(),
      questions: store.questions(),
      reasons: store.reasons(),
      focusId: tickets.some((t) => t.id === focusId && t.date === today && !closed.includes(t.status))
        ? focusId
        : null,
      areas: store.areas(),
      tickets,
      routines: store.routines(),
    }
  }
  return {
    snapshot,
    configs: store.configs,
    defaultArea: store.defaultArea,
    settings: store.settings,
    reasons: store.reasons,
    updateArea: store.updateArea,
    saveSettings: store.saveSettings,
    saveQuestion: store.saveQuestion,
    deleteQuestion: store.deleteQuestion,
    saveReason: store.saveReason,
    setFocus(id: number | null) {
      if (id !== null) {
        const ticket = store.find(id) ?? fail(NOT_FOUND.ticket, 404)
        if (ticket.date !== today || closed.includes(ticket.status))
          fail('Choose an open ticket for today.')
      }
      return store.setFocus(id)
    },
    scheduled: store.scheduled,
    reportTickets: store.reportTickets,
    find: store.find,
    filter: store.filter,
    areas: store.areas,
    addArea: store.addArea,
    checkArea: store.checkArea,
    zone,
    tickets: store.tickets,
    routines: store.routines,
    ...tickets,
    createRoutine: routines.create,
    stopRoutine: routines.stop,
  }
}
