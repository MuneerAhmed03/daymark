import type { ReviewConfig } from '../../shared/ai-review.ts'

function readProvider() {
  const model = process.env.DAYMARK_AI_MODEL?.trim()
  if (!model) return
  const apiKey = process.env.DAYMARK_AI_API_KEY?.trim()
  const base = process.env.DAYMARK_AI_BASE_URL?.trim() || 'https://api.openai.com/v1'
  try {
    const url = new URL(base)
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      (url.hostname === 'api.openai.com' && (url.protocol !== 'https:' || !apiKey))
    )
      return
    url.pathname = url.pathname.replace(/\/+$/, '') + '/chat/completions'
    return { model, endpoint: url.href, apiKey }
  } catch {
    return
  }
}

export const provider = readProvider()

export function reviewConfig(): ReviewConfig {
  return provider
    ? { enabled: true, destination: provider.endpoint, model: provider.model }
    : { enabled: false }
}
