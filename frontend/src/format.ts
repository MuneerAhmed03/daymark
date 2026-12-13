import { PAGE } from '../../shared/constants'
import { Ticket } from '../../shared/model'
export const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const display = (
  day: string,
  options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' },
) => (day ? new Date(day + 'T12:00:00').toLocaleDateString('en-US', options) : PAGE.inbox)
export const clock = (value: string) =>
  value
    ? `${Number(value.slice(0, 2)) % 12 || 12}:${value.slice(3)} ${Number(value.slice(0, 2)) >= 12 ? 'PM' : 'AM'}`
    : ''
export const sort = (left: Ticket, right: Ticket) =>
  left.date.localeCompare(right.date) ||
  left.order - right.order ||
  (left.time || 'z').localeCompare(right.time || 'z') ||
  left.id - right.id
