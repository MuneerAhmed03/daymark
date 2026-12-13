import { z } from 'zod'
import { reviewResult } from '../../shared/ai-review.ts'
import { provider } from './config.ts'
import { instructions, type prepareReview } from './prepare.ts'
import { fail, RequestError } from '../errors.ts'

const maxReplyBytes = 128 * 1024

let generating = false

const completion = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string() }) })).min(1),
})

async function readReply(response: Response) {
  if (!response.body) throw Error('Empty response')
  const decoder = new TextDecoder()
  let size = 0
  let reply = ''
  for await (const chunk of response.body) {
    size += chunk.byteLength
    if (size > maxReplyBytes) throw Error('Response too large')
    reply += decoder.decode(chunk, { stream: true })
  }
  return reply + decoder.decode()
}

export async function generateReview(prepared: ReturnType<typeof prepareReview>, digest: string) {
  if (!provider) fail('AI weekly review is not configured on this server.', 503)
  if (prepared.preview.digest !== digest)
    fail('The review data changed. Preview it again before sending.', 409)
  if (generating) fail('A weekly review is already being generated. Try again when it finishes.', 429)

  generating = true
  const signal = AbortSignal.timeout(60_000)
  try {
    const response = await fetch(provider.endpoint, {
      method: 'POST',
      redirect: 'error',
      signal,
      headers: {
        'Content-Type': 'application/json',
        ...(provider.apiKey ? { Authorization: `Bearer ${provider.apiKey}` } : {}),
      },
      body: JSON.stringify({
        model: provider.model,
        messages: [
          { role: 'system', content: instructions },
          { role: 'user', content: prepared.preview.payload },
        ],
      }),
    })
    if (!response.ok) {
      await response.body?.cancel()
      fail(
        `The AI provider returned HTTP ${response.status}. Check your server’s provider configuration.`,
        502,
      )
    }
    const { choices } = completion.parse(JSON.parse(await readReply(response)))
    const content = choices[0].message.content
      .trim()
      .replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/i, '$1')
    const review = reviewResult.parse(JSON.parse(content))
    for (const finding of [review.progress, review.friction, review.experiment]) {
      if (finding.ticketIds.some((id) => !prepared.ticketIds.has(id)))
        throw Error('Unknown ticket reference')
    }
    return review
  } catch (error) {
    if (signal.aborted) fail('The AI provider took too long to respond.', 504)
    if (error instanceof RequestError) throw error
    fail('The AI provider did not return a usable review. Try again or choose another model.', 502)
  } finally {
    generating = false
  }
}
