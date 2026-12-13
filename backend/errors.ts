export const NOT_FOUND = {
  route: 'Route not found',
  ticket: 'Ticket missing',
  question: 'Question missing',
} as const

export class RequestError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export function fail(message: string, status = 400): never {
  throw new RequestError(message, status)
}
