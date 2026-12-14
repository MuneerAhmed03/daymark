import { REASON_KIND } from '../../shared/constants.ts'
import { z } from 'zod'
import Papa from 'papaparse'
import { configure } from './preferences.ts'
import { newTicket, change, date, routine } from '../../shared/model.ts'
import { summarize } from '../../shared/reports.ts'
import { fail, NOT_FOUND } from '../errors.ts'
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
      return summarize(workspace.reportTickets(from, to), from, to, zone, workspace.configs())
    }
    if (path === '/tickets') return workspace.filter(Object.fromEntries(params))
    if (path === '/areas') return workspace.areas()
    if (path === '/routines') return routines()
    if (path === '/schema') {
      const reasons = workspace.reasons().filter((r) => !r.archived)
      const labels = (kind: (typeof reasons)[number]['kind']) =>
        z.enum(reasons.filter((r) => r.kind === kind).map((r) => r.text)).optional()
      const area = newTicket.shape.area.unwrap().default(workspace.defaultArea())
      return {
        ticket: z.toJSONSchema(newTicket.extend({ area }), { io: 'input' }),
        change: z.toJSONSchema(
          change.extend({
            reason: labels(REASON_KIND.block),
            skipReason: labels(REASON_KIND.skip),
            switchReason: labels(REASON_KIND.switch),
          }),
          { io: 'input' },
        ),
        routine: z.toJSONSchema(routine.extend({ area }), { io: 'input' }),
      }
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
    const area = newTicket.shape.area.unwrap().default(workspace.defaultArea())
    const create = newTicket.extend({ area })
    if (path === '/tickets') return add(create.parse(body))
    if (path === '/bulk' || path === '/validate') {
      const inputs = z.array(create).min(1).max(1000).parse(body)
      if (path === '/validate') {
        for (const input of inputs) workspace.checkArea(input.area)
        return inputs
      }
      return inputs.map((input) => add(input, undefined, true))
    }

    if (path === '/routines') return workspace.createRoutine(routine.extend({ area }).parse(body))
    const stop = path.match(/^\/routines\/(\d+)\/stop$/)

    if (stop) return workspace.stopRoutine(Number(stop[1]))
    const match = path.match(/^\/tickets\/(\d+)\/actions$/)
    if (match)
      return transition(
        workspace.find(Number(match[1])) ?? fail(NOT_FOUND.ticket, 404),
        change.parse(body),
      )
    return configure(workspace, path, body)
  }
  fail(NOT_FOUND.route, 404)
}
