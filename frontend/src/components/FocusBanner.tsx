import { ArrowRight, Pause } from 'lucide-react'
import { key, type Ticket } from '../../../shared/model'
import { clock, display } from '../format'
import { useWorkspace } from '../workspace'
import { Landscape } from './Landscape'

export function FocusBanner({ focus }: { focus: Ticket }) {
  const { active, today, open, start } = useWorkspace()
  return (
    <article className="hero">
      <Landscape />
      <div className="heroContent">
        <div className="meta">
          <span className="live">
            <b />
            {focus === active ? 'In progress' : focus.status === 'Paused' ? 'Paused' : 'Next up'}
          </span>
          {key(focus.id)} <i>·</i> {focus.area}
          {focus.date !== today && <span>· {display(focus.date)}</span>}
        </div>
        <h2>{focus.title}</h2>
        <p>
          {focus.resume ||
            focus.next ||
            focus.goal ||
            (focus.time ? clock(focus.time) : 'One step at a time.')}
        </p>
        <div className="actions">
          <button
            className="dark"
            onClick={() => (focus === active ? open('Now', focus) : start(focus))}
          >
            {focus === active
              ? 'Continue ticket'
              : focus.status === 'Paused'
                ? 'Resume ticket'
                : 'Start ticket'}{' '}
            <ArrowRight />
          </button>
          {focus === active ? (
            <button className="pause" onClick={() => open('Pause', focus)}>
              <Pause size={15} />
              Pause
            </button>
          ) : (
            <button className="pause" onClick={() => open('Ticket', focus)}>
              Details
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
