import { z } from 'zod'
import { areaName, areaOptions, preferences, question, reason } from '../../shared/preferences.ts'

import type { Workspace } from '../services/workspace.ts'
import { fail, NOT_FOUND } from '../errors.ts'
const id = z.number().int().positive()
export function configure(workspace: Workspace, path: string, body: unknown) {
  switch (path) {
    case '/areas':
      return workspace.addArea(z.strictObject({ name: areaName }).parse(body).name)
    case '/areas/update':
      return workspace.updateArea(areaOptions.extend({ id: z.string().min(1) }).parse(body))
    case '/settings':
      return workspace.saveSettings(preferences.parse(body))
    case '/focus': {
      const value = z.strictObject({ id: id.nullable() }).parse(body).id
      return { id: workspace.setFocus(value) }
    }
    case '/questions': {
      const { id: key, ...data } = question.extend({ id: id.optional() }).parse(body)
      return workspace.saveQuestion(data, key)
    }
    case '/questions/delete':
      return workspace.deleteQuestion(z.strictObject({ id }).parse(body).id)
    case '/reasons': {
      const { id: key, ...data } = reason.extend({ id: id.optional() }).parse(body)
      return workspace.saveReason(data, key)
    }
    default:
      fail(NOT_FOUND.route, 404)
  }
}
