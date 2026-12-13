import { z } from 'zod'
import { date } from './model.ts'

export const reviewRange = z.strictObject({
  from: date,
  to: date,
  includeDetails: z.boolean().default(false),
})

export const reviewConfirmation = reviewRange.extend({
  digest: z.string().regex(/^[a-f0-9]{64}$/),
})

const finding = z.strictObject({
  text: z.string().trim().min(1).max(600),
  ticketIds: z.array(z.number().int().positive()).max(5),
})

export const reviewResult = z.strictObject({
  headline: z.string().trim().min(1).max(150),
  progress: finding,
  friction: finding,
  experiment: finding,
})

export type ReviewResult = z.infer<typeof reviewResult>
export type ReviewRange = z.infer<typeof reviewRange>
export type ReviewConfig = { enabled: false } | { enabled: true; destination: string; model: string }
export type ReviewPreview = {
  destination: string
  model: string
  digest: string
  payload: string
}
