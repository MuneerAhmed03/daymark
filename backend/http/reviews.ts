import { reviewConfirmation, reviewRange } from '../../shared/ai-review.ts'
import type { State } from '../../shared/model.ts'
import { generateReview } from '../ai/client.ts'
import { prepareReview } from '../ai/prepare.ts'
import { reviewConfig } from '../ai/config.ts'
import { fail, NOT_FOUND } from '../errors.ts'

export async function reviewRoute(
  path: string,
  method: string,
  body: unknown,
  key: string | undefined,
  snapshot: (from: string, to: string) => Pick<State, 'tickets' | 'today' | 'areaConfigs' | 'settings'>,
) {
  if (method === 'GET' && path === '/reports/ai/config') return reviewConfig()
  const isPreview = path === '/reports/ai/preview'
  const isGenerate = path === '/reports/ai/generate'
  if (method !== 'POST' || (!isPreview && !isGenerate)) fail(NOT_FOUND.route, 404)
  if (key) fail('AI review requests do not use an idempotency key.')
  const confirmation = isGenerate ? reviewConfirmation.parse(body) : undefined
  const range = confirmation ?? reviewRange.parse(body)
  if (!reviewConfig().enabled) fail('AI weekly review is not configured on this server.', 503)

  const prepared = prepareReview(snapshot(range.from, range.to), range)
  return confirmation ? generateReview(prepared, confirmation.digest) : prepared.preview
}
