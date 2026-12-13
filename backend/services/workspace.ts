import type { State } from '../../shared/model.ts'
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
  const snapshot = (): State => ({
    today,
    zone,
    demo,
    tickets: store.tickets(),
    routines: store.routines(),
  })
  return {
    snapshot,
    zone,
    tickets: store.tickets,
    routines: store.routines,
    ...tickets,
    createRoutine: routines.create,
    stopRoutine: routines.stop,
  }
}
