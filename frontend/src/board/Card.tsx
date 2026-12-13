import { useRef } from 'react'
import { GripVertical, ChevronDown, Clock3, Repeat2 } from 'lucide-react'
import { key, type Ticket } from '../../../shared/model'
import { clock } from '../format'
import { appearance } from '../navigation'
import { useWorkspace } from '../workspace'
import { allows, stageOf, stages, type Stage } from './stages'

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
  const { open, busy, state, focus, toggleFocus } = useWorkspace()
  const origin = useRef({ x: 0, y: 0 })
  const { Icon, style } = appearance(state.areaConfigs.find((a) => a.name === ticket.area))
  const stage = stageOf(ticket)
  const block =
    ticket.status === 'Blocked'
      ? ticket.history.findLast((entry) => entry.action === 'block')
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
        <span className="areaTag" style={style}>
          <Icon />
          {ticket.area || 'Uncategorized'}
        </span>
        {ticket.routineId && <Repeat2 />}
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
      </div>
      <button className="cardBody" onClick={() => open('Ticket', ticket)}>
        <strong>{ticket.title}</strong>
        {block && <span className="reason">{block.reason}</span>}
        {detail && stage !== 'Done' && <span className="detail">{detail}</span>}
      </button>
      {!historical && stage !== 'Done' && (
        <div className="cardActions">
          <button
            disabled={busy}
            onClick={() => move(ticket, stage === 'In progress' ? 'To do' : 'In progress')}
          >
            {stage === 'In progress' ? 'Pause' : ticket.status === 'Planned' ? 'Start' : 'Resume'}
          </button>
          {stage === 'In progress' && <button onClick={() => move(ticket, 'Done')}>Done</button>}
          {stage === 'Blocked' && <button onClick={() => move(ticket, 'To do')}>Unblock</button>}
          {ticket.date === state.today && (
            <button aria-pressed={focus === ticket} onClick={() => toggleFocus(ticket)}>
              {focus === ticket ? 'Unfocus' : 'Focus'}
            </button>
          )}
        </div>
      )}
      <div className="cardFoot">
        {historical ? (
          <span>{key(ticket.id)}</span>
        ) : (
          <label className="moveMenu">
            {key(ticket.id)}
            <ChevronDown />
            <select
              disabled={busy}
              value=""
              aria-label={`Move ${ticket.title}`}
              onChange={(event) => move(ticket, event.target.value as Stage)}
            >
              <option value="" disabled>
                Move to…
              </option>
              {stages
                .filter((target) => allows(ticket, target))
                .map((target) => (
                  <option key={target}>{target}</option>
                ))}
            </select>
          </label>
        )}
        {ticket.status === 'Paused' ? (
          <span>Paused</span>
        ) : (
          ticket.time && (
            <span>
              <Clock3 />
              {clock(ticket.time)}
            </span>
          )
        )}
      </div>
    </article>
  )
}
