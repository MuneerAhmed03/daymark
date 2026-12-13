import { useState } from 'react'
import { CircleDashed, CircleCheck, LoaderCircle, Ban, Plus } from 'lucide-react'
import { type Ticket } from '../../../shared/model'
import { Card } from './Card'
import { useWorkspace } from '../workspace'
import { allows, stageOf, stages, type Stage } from './stages'

const symbols = [CircleDashed, LoaderCircle, Ban, CircleCheck]

export function Board() {
  const { rows, day, today, open, start, act, busy, setToast } = useWorkspace()
  const historical = day < today
  const [drag, setDrag] = useState<Ticket>()
  const [over, setOver] = useState<Stage>()
  const [touch, setTouch] = useState(false)
  function clear() {
    setTouch(false)
    setDrag(undefined)
    setOver(undefined)
  }
  function move(ticket: Ticket, target: Stage) {
    clear()
    if (historical || busy || stageOf(ticket) === target) return
    if (!allows(ticket, target)) {
      setToast(
        ticket.status === 'Done' ? 'Move to To do to reopen first' : 'Start or resume before finishing',
      )
      return
    }
    if (target === 'Blocked') open('Block', ticket)
    else if (target === 'Done') open('Done', ticket)
    else if (target === 'In progress') start(ticket, false)
    else if (ticket.status === 'In progress') act(ticket, { action: 'pause' })
    else if (ticket.status === 'Blocked') act(ticket, { action: 'unblock' })
    else act(ticket, { action: 'reopen' })
  }
  return (
    <>
      <div
        className="board"
        aria-label="Daily ticket board"
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(undefined)
        }}
      >
        {stages.map((stage, index) => {
          const Icon = symbols[index]
          const cards = rows.filter((ticket) => stageOf(ticket) === stage)
          const hovering = drag && stage === over
          return (
            <section
              key={stage}
              aria-label={stage}
              data-stage={stage}
              className={`lane lane${index} ${hovering ? (allows(drag, stage) ? 'target' : 'invalid') : ''}`}
              onDragOver={(event) => {
                if (!drag) return
                event.preventDefault()
                event.dataTransfer.dropEffect = 'move'
                setOver(stage)
              }}
              onDrop={(event) => {
                event.preventDefault()
                if (drag) move(drag, stage)
              }}
            >
              <div className="laneHeading">
                <Icon />
                <h2>{stage}</h2>
                <span>{cards.length}</span>
                {index === 0 && (
                  <button aria-label="Add to To do" onClick={() => open('New ticket')}>
                    <Plus />
                  </button>
                )}
              </div>
              {cards.map((ticket) => (
                <Card
                  key={ticket.id}
                  ticket={ticket}
                  historical={historical}
                  moving={drag === ticket}
                  move={move}
                  begin={(item, byTouch) => {
                    setDrag(item)
                    setTouch(byTouch)
                  }}
                  hover={setOver}
                  clear={clear}
                />
              ))}
              {!cards.length && (
                <div className="dropHint">
                  {drag && allows(drag, stage)
                    ? 'Drop here'
                    : ['No tasks queued', 'Start a ticket', 'No blockers', 'No completed tickets'][
                        index
                      ]}
                </div>
              )}
            </section>
          )
        })}
      </div>
      {touch && drag && (
        <div className="touchTargets" aria-hidden="true">
          {stages
            .filter((stage) => allows(drag, stage))
            .map((stage) => (
              <span key={stage} data-stage={stage} className={over === stage ? 'highlight' : ''}>
                {stage}
              </span>
            ))}
        </div>
      )}
    </>
  )
}
