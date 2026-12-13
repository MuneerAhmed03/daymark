import {
  STATUS,
  ACTION,
  DEFAULT_LABEL,
  STEP,
  completionActions,
  resumeActions,
  smallStepActions,
} from '../../shared/constants.ts'
import type { Ticket, Change } from '../../shared/model.ts'
import { fail } from '../errors.ts'

const inboxActions: readonly Change['action'][] = [
  ACTION.edit,
  ACTION.comment,
  ACTION.cancel,
  ACTION.reopen,
]
export function validateChange(ticket: Ticket, input: Change) {
  if (!ticket.date && !inboxActions.includes(input.action))
    fail('Create a dated ticket from this Inbox capture before starting work.')
  const { action, note, evidence, reason, units, unit, skipReason, smallStep, smallStepNote } = input
  if (
    input.resolution !== undefined &&
    (ticket.status !== STATUS.blocked || !resumeActions.includes(action))
  )
    fail('Resolution requires a blocked ticket.')
  if ((input.interruptedBy || input.switchReason) && action !== ACTION.block)
    fail('Record interruptions when blocking.')
  if (input.reason && action !== ACTION.block) fail('Block reason requires a block.')
  if (input.question && !completionActions.includes(action)) fail('Unexpected reflection question.')
  if (action !== ACTION.skip && (skipReason || smallStepNote)) fail('Skip details require a skip.')
  if (smallStep && !smallStepActions.includes(action)) fail('Unexpected small step answer.')
  if (action === ACTION.block && (!reason || !note || note.length < 8))
    fail('Choose a reason and explain what stopped you (8+ characters).')
  if (completionActions.includes(action)) {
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
  if (action === ACTION.skip) {
    if (!skipReason || !smallStep)
      fail('Choose what got in the way and answer the small step question.')
    if (skipReason === DEFAULT_LABEL.other && !note) fail('Describe what got in the way.')
    if (smallStep !== STEP.yes && smallStepNote) fail('Describe a small step only if you tried one.')
  }
  if (action === ACTION.comment && !note) fail('Write a comment first.')
  if (action === ACTION.checkpoint && !input.resume) fail('Write a next step first.')
}
