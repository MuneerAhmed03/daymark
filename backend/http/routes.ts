import { z } from 'zod'
import Papa from 'papaparse'
import { newTicket, areaName, change, date, routine } from '../../shared/model.ts'
import { summarize } from '../../shared/reports.ts'
import { fail } from '../errors.ts'
import type { Workspace } from '../services/workspace.ts'

export function route(
  workspace: Workspace,
  path: string,
  method: string,
  params: URLSearchParams,
  body: unknown,
) {
  const { tickets, routines, snapshot, zone, add, transition } = workspace
  if (method === 'GET') {
    if (path === '/state' || path === '/export') return snapshot()
    if (path === '/reports') {
      const from = date.parse(params.get('from')),
        to = date.parse(params.get('to'))
      if (from > to) fail('Invalid date range')
      return summarize(workspace.reportTickets(from, to), from, to, zone)
    }
    if (path === '/tickets') return workspace.filter(Object.fromEntries(params))
    if (path === '/areas') return workspace.areas()
    if (path === '/routines') return routines()
    if (path === '/schema')
      return {
        ticket: z.toJSONSchema(newTicket, { io: 'input' }),
        change: z.toJSONSchema(change, { io: 'input' }),
        routine: z.toJSONSchema(routine, { io: 'input' }),
      }
    if (path === '/csv')
      return Papa.unparse(
        tickets().map(({ history, ...ticket }) => ({ ...ticket, history: JSON.stringify(history) })),
        { escapeFormulae: true },
      )
    const match = path.match(/^\/tickets\/(\d+)$/)
    if (match) return workspace.find(Number(match[1])) ?? fail('Ticket not found', 404)
  }
  if (method === 'POST') {
    if (path === '/tickets') return add(newTicket.parse(body))
    if (path === '/areas') return workspace.addArea(z.strictObject({ name: areaName }).parse(body).name)
    if (path === '/bulk' || path === '/validate') {
      const inputs = z.array(newTicket).min(1).max(1000).parse(body)
      if (path === '/validate') {
        for (const input of inputs) workspace.checkArea(input.area)
        return inputs
      }
      return inputs.map((input) => add(input, undefined, true))
    }

    if (path === '/routines') return workspace.createRoutine(routine.parse(body))
    const stop = path.match(/^\/routines\/(\d+)\/stop$/)

    if (stop) return workspace.stopRoutine(Number(stop[1]))
    const match = path.match(/^\/tickets\/(\d+)\/actions$/)
    if (match)
      return transition(
        workspace.find(Number(match[1])) ?? fail('Ticket missing', 404),
        change.parse(body),
      )
  }
  fail('Route not found', 404)
}
