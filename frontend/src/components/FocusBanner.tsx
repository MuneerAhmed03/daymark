import { ArrowRight, Pause } from 'lucide-react'
import { key, type Ticket } from '../../../shared/model'
import { clock, display } from '../format'
import { useWorkspace } from '../workspace'
import { Landscape } from './Landscape'

export function FocusBanner({ focus }: { focus: Ticket }) {
  const { act, toggleFocus, today, open, start } = useWorkspace()
  return (
    <article className="hero">
      <Landscape />
      <div className="heroContent">
        <div className="meta">
          <span className="live">
            <b />
            {focus.status}
          </span>
          {key(focus.id)} <i>·</i> {focus.area || 'Uncategorized'}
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
            onClick={() => (focus.status === 'In progress' ? open('Now', focus) : start(focus))}
          >
            {focus.status === 'In progress'
              ? 'Continue ticket'
              : focus.status !== 'Planned'
                ? 'Resume ticket'
                : 'Start ticket'}{' '}
            <ArrowRight />
          </button>
          <button onClick={() => toggleFocus(focus)}>Clear focus</button>
          {focus.status === 'In progress' ? (
            <button className="pause" onClick={() => act(focus, { action: 'pause' })}>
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
