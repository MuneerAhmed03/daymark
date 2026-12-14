import { DIALOG } from '../constants'
import { STATUS, ACTION } from '../../../shared/constants'
import { useRef } from 'react'
import { GripVertical, Pin, Clock3, Repeat2 } from 'lucide-react'
import { key, type Ticket } from '../../../shared/model'
import { clock } from '../format'
import { appearance } from '../navigation'
import { useWorkspace } from '../workspace'
import { TicketMenu } from '../components/TicketMenu'
import { stageOf, type Stage } from './stages'

type CardProps = {
  ticket: Ticket
  historical: boolean
  moving: boolean
  move: (ticket: Ticket, target: Stage) => void
  begin: (ticket: Ticket, byTouch: boolean) => void
  hover: (stage?: Stage) => void
  clear: () => void
}

export function Card({ ticket, historical, moving, move, begin, hover, clear }: CardProps) {
  const { open, busy, state, pin } = useWorkspace()
  const origin = useRef({ x: 0, y: 0 })
  const { Icon, style } = appearance(state.areaConfigs.find((a) => a.name === ticket.area))
  const stage = stageOf(ticket)
  const block =
    ticket.status === STATUS.blocked
      ? ticket.history.findLast((entry) => entry.action === ACTION.block)
      : undefined
  const detail = block?.note || ticket.resume || ticket.next || ticket.goal
  function laneAt(left: number, top: number) {
    return document.elementFromPoint(left, top)?.closest<HTMLElement>('[data-stage]')?.dataset.stage as
      Stage | undefined
  }
  return (
    <article
      className={'boardCard' + (moving ? ' moving' : '')}
      draggable={!busy && !historical}
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('text/plain', key(ticket.id))
        begin(ticket, false)
      }}
      onDragEnd={clear}
    >
      <div className="cardMeta">
        {ticket.area && (
          <span className="areaTag" style={style}>
            <Icon />
            {ticket.area}
          </span>
        )}
        {ticket.routineId && <Repeat2 />}
        {pin === ticket && <Pin aria-label="Pinned" />}
        {!historical && (
          <span
            className="grip"
            aria-hidden="true"
            onPointerDown={(event) => {
              if (!event.isPrimary || event.pointerType === 'mouse' || busy) return
              origin.current = { x: event.clientX, y: event.clientY }
              event.currentTarget.setPointerCapture(event.pointerId)
            }}
            onPointerMove={(event) => {
              if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
              if (!moving) {
                const { x, y } = origin.current
                if (Math.hypot(event.clientX - x, event.clientY - y) < 6) return
                begin(ticket, true)
              }
              hover(laneAt(event.clientX, event.clientY))
            }}
            onPointerUp={(event) => {
              if (!moving || !event.currentTarget.hasPointerCapture(event.pointerId)) return
              const target = laneAt(event.clientX, event.clientY)
              if (target) move(ticket, target)
              else clear()
            }}
            onPointerCancel={clear}
          >
            <GripVertical />
          </span>
        )}
        <TicketMenu ticket={ticket} />
      </div>
      <button className="cardBody" onClick={() => open(DIALOG.ticket, ticket)}>
        <strong>{ticket.title}</strong>
        {block && <span className="reason">{block.reason}</span>}
        {detail && stage !== STATUS.done && <span className="detail">{detail}</span>}
      </button>
      <div className="cardFoot">
        <span>{key(ticket.id)}</span>
        {ticket.time && (
          <span>
            <Clock3 />
            {clock(ticket.time)}
          </span>
        )}
      </div>
    </article>
  )
}
