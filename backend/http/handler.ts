import type { IncomingMessage, ServerResponse } from 'node:http'
import { readFileSync } from 'node:fs'
import { z } from 'zod'
import { fail, RequestError } from '../errors.ts'
import type { createApi } from './api.ts'

function serveStatic(path: string, res: ServerResponse) {
  const file = path === '/' ? '/index.html' : path
  if (!/^\/(assets\/[-\w.]+|index\.html|hills\.svg|icon\.svg)$/.test(file)) fail('Missing file', 404)
  const types: Record<string, string> = {
    html: 'text/html',
    css: 'text/css',
    js: 'text/javascript',
    woff2: 'font/woff2',
    svg: 'image/svg+xml',
  }
  res.setHeader('Content-Type', types[file.split('.').pop()!] || 'application/octet-stream')
  res.end(readFileSync(`dist${file}`))
}

async function readBody(req: IncomingMessage) {
  let raw = ''
  req.setEncoding('utf8')
  for await (const part of req) {
    raw += part
    if (raw.length > 4_000_000) fail('Payload too large', 413)
  }
  if (req.method === 'POST' && req.headers['content-type']?.split(';')[0] !== 'application/json')
    fail('Use application/json', 415)

  return raw
}

export function createHandler(api: ReturnType<typeof createApi>, token?: string) {
  return async (req: IncomingMessage, res: ServerResponse) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; font-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
    )
    try {
      const url = new URL(req.url || '/', 'http://localhost'),
        path = url.pathname
      if (!token && !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || ''))
        fail('Local access only', 403)

      if (!path.startsWith('/api/v1/')) return serveStatic(path, res)
      if (token && req.headers.authorization !== `Bearer ${token}`)
        fail('Sign in with your server token.', 401)
      if (req.headers.origin && new URL(req.headers.origin).host !== req.headers.host)
        fail('Cross-origin request rejected', 403)

      const raw = await readBody(req)
      const output = await api(url, req.method!, req.headers, raw)
      res.setHeader('Content-Type', path.endsWith('/csv') ? 'text/csv' : 'application/json')
      res.end(output)
    } catch (error) {
      const { status, message } = describeError(error)
      res.statusCode = status
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ error: message }))
    }
  }
}

function describeError(error: unknown) {
  if (error instanceof z.ZodError) {
    const message = error.issues
      .slice(0, 6)
      .map((issue) => issue.path.join('.') + ': ' + issue.message)
      .join('; ')
    return { status: 400, message }
  }
  if (error instanceof SyntaxError) return { status: 400, message: error.message }
  if (error instanceof RequestError) return error
  // Drizzle errors can include ticket text in bound parameters.
  console.error('Request failed:', error instanceof Error ? error.name : 'Unknown error')
  return { status: 500, message: 'Server error' }
}
