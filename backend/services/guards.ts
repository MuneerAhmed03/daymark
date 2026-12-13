import type { Ticket, Change } from '../../shared/model.ts'
import { fail } from '../errors.ts'

export function validateChange(ticket: Ticket, input: Change) {
  const { action, note, evidence, reason, units, unit, skipReason, smallStep, smallStepNote } = input
  if (
    input.resolution !== undefined &&
    (ticket.status !== 'Blocked' || !['unblock', 'start'].includes(action))
  )
    fail('Resolution requires a blocked ticket.')
  if ((input.interruptedBy || input.switchReason) && action !== 'block')
    fail('Record interruptions when blocking.')
  if (input.reason && action !== 'block') fail('Block reason requires a block.')
  if (input.question && !['done', 'partial'].includes(action)) fail('Unexpected reflection question.')
  if (action !== 'skip' && (skipReason || smallStepNote)) fail('Skip details require a skip.')
  if (smallStep && !['skip', 'start', 'done', 'partial'].includes(action))
    fail('Unexpected small step answer.')
  if (action === 'block' && (!reason || !note || note.length < 8))
    fail('Choose a reason and explain what stopped you (8+ characters).')
  if (action === 'done' || action === 'partial') {
    if (
      !evidence ||
      evidence.length < 4 ||
      !note ||
      note.length < 8 ||
      note.toLowerCase() === evidence.toLowerCase()
    )
      fail('Provide evidence and a separate reflection (8+ characters).')
    if ((units != null) !== Boolean(unit)) fail('Enter both the amount and unit.')
  }
  if (action === 'skip') {
    if (!ticket.date) fail('Only scheduled tickets can be skipped.')
    if (!skipReason || !smallStep)
      fail('Choose what got in the way and answer the small step question.')
    if (skipReason === 'Other' && !note) fail('Describe what got in the way.')
    if (smallStep !== 'Yes' && smallStepNote) fail('Describe a small step only if you tried one.')
  }
  if (action === 'comment' && !note) fail('Write a comment first.')
  if (action === 'checkpoint' && !input.resume) fail('Write a next step first.')
}
