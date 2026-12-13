import { useId, useRef } from 'react'
import {
  Ellipsis,
  Pin,
  PinOff,
  CircleDashed,
  LoaderCircle,
  Ban,
  CircleCheck,
  SkipForward,
  MessageSquare,
  ListX,
} from 'lucide-react'
import { closed, isPast, type Ticket } from '../../../shared/model'
import { allows, stages } from '../board/stages'
import { useWorkspace } from '../workspace'
import './ticketMenu.css'

const symbols = { 'To do': CircleDashed, 'In progress': LoaderCircle, Blocked: Ban, Done: CircleCheck }
export function TicketMenu({ ticket, stay = false }: { ticket: Ticket; stay?: boolean }) {
  const { busy, open, moveTo, today, pin, togglePin } = useWorkspace()
  const trigger = useRef<HTMLButtonElement>(null)
  const id = useId()
  const past = isPast(ticket, today),
    final = closed.includes(ticket.status),
    pinned = ticket === pin
  const PinIcon = pinned ? PinOff : Pin
  return (
    <div className="ticketMenu">
      <button
        className="menuTrigger"
        type="button"
        ref={trigger}
        disabled={busy}
        aria-label={`Actions for ${ticket.title}`}
        popoverTarget={id}
      >
        <Ellipsis />
      </button>
      <div
        id={id}
        popover="auto"
        className="ticketOptions"
        onToggle={(event) => {
          if (event.newState !== 'open' || !trigger.current) return
          const box = trigger.current.getBoundingClientRect(),
            panel = event.currentTarget
          panel.style.left = `${Math.max(8, Math.min(innerWidth - 8, box.right) - panel.offsetWidth)}px`
          panel.style.top = `${box.bottom + panel.offsetHeight + 12 < innerHeight ? box.bottom + 4 : Math.max(8, box.top - panel.offsetHeight - 4)}px`
        }}
        onClick={(e) => {
          if ((e.target as Element).closest('button')) e.currentTarget.hidePopover()
        }}
      >
        <small>Move to</small>
        {stages
          .filter((stage) => allows(ticket, stage, past))
          .map((stage) => {
            const Icon = symbols[stage]
            return (
              <button type="button" key={stage} onClick={() => moveTo(ticket, stage, stay)}>
                <Icon />
                {stage === 'To do' && final ? 'Reopen in To do' : stage}
              </button>
            )
          })}
        {!final && (
          <>
            {ticket.status === 'Blocked' && !past && (
              <button type="button" onClick={() => open('Unblock', ticket)}>
                <MessageSquare />
                Unblock with note
              </button>
            )}
            <hr />
            {ticket.date === today && (
              <button type="button" onClick={() => togglePin(ticket)}>
                <PinIcon />
                {pinned ? 'Unpin' : 'Pin'}
              </button>
            )}
            {ticket.date && (
              <button type="button" onClick={() => open('Skip', ticket)}>
                <SkipForward />
                Skip
              </button>
            )}
            <button type="button" onClick={() => open('Cancel', ticket)}>
              <ListX />
              Cancel ticket
            </button>
          </>
        )}
      </div>
    </div>
  )
}
