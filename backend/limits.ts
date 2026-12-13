import { z } from 'zod'
function limit(key: string, fallback: number, max: number) {
  return z.coerce
    .number()
    .int()
    .min(1)
    .max(max)
    .parse(process.env[key] ?? fallback)
}
export const horizon = limit('DAYMARK_ROUTINE_HORIZON_DAYS', 35, 365)
export const backdate = limit('DAYMARK_ROUTINE_BACKDATE_DAYS', 365, 3650)
export const maxTickets = limit('DAYMARK_AI_MAX_TICKETS', 120, 1000)
export const maxChars = limit('DAYMARK_AI_MAX_FIELD_CHARS', 500, 4000)
