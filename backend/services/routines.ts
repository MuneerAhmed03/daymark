import type { Store } from '../storage/store.ts'
import { fail } from '../errors.ts'
import { shift, weekday, type Routine } from '../../shared/model.ts'
import type { Tickets } from './tickets.ts'

export function routineService(store: Store, tickets: Tickets, today: string) {
  function generate() {
    const until = shift(today, 35)
    for (const rule of store.routines().filter((rule) => rule.enabled)) {
      const last = store.lastGenerated(rule.id)
      if (last && last >= until) continue
      const { id, enabled, days, ...input } = rule
      for (let day = last ? shift(last, 1) : rule.date; day <= until; day = shift(day, 1)) {
        if (days.includes(weekday(day))) tickets.add({ ...input, date: day }, id)
      }
      store.markGenerated(id, until)
    }
  }
  function create(input: Omit<Routine, 'id' | 'enabled'>) {
    if (input.date < shift(today, -365)) fail('Choose a start date within the last year.')
    const rule = { ...input, id: store.reserveRoutine(), enabled: true }
    store.saveRoutine(rule)
    generate()
    return rule
  }
  function stop(id: number) {
    const rule = store.routines().find((row) => row.id === id) ?? fail('Routine missing', 404)
    rule.enabled = false
    store.saveRoutine(rule)
    for (const ticket of store.tickets())
      if (ticket.routineId === id && ticket.version === 1 && ticket.date > today)
        tickets.transition(ticket, { version: 1, action: 'cancel', note: 'Routine stopped' })
    return rule
  }
  return { generate, create, stop }
}
