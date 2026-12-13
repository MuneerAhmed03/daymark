import { CalendarDays, Plus, ChevronRight, ChevronLeft, Check } from 'lucide-react'
import { shift } from '../../../shared/model'
import { display } from '../format'
import { useWorkspace } from '../workspace'

export function Heading() {
  const { page, day, today, setDate, rows, open, state } = useWorkspace()
  const heading = page === 'Today' && day !== today ? display(day, { weekday: 'long' }) : page
  const showDay = page === 'Today' || page === 'Planner',
    planned = rows.filter(
      (ticket) =>
        ticket.status !== 'Cancelled' &&
        state.areaConfigs.find((a) => a.name === ticket.area)?.includeInProgress !== false,
    ),
    finished = planned.filter((ticket) => ticket.status === 'Done').length

  return (
    <div className="line heading">
      <div>
        <h1>{heading}</h1>
        {showDay ? (
          <div className="date">
            <label className="picker">
              <CalendarDays />
              {display(day, {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
              <input
                aria-label="Jump to date"
                type="date"
                value={day}
                onChange={(event) => setDate(event.target.value)}
              />
            </label>
            <button aria-label="Previous day" onClick={() => setDate(shift(day, -1))}>
              <ChevronLeft />
            </button>
            <button aria-label="Next day" onClick={() => setDate(shift(day, 1))}>
              <ChevronRight />
            </button>
            {day !== today && <button onClick={() => setDate('')}>Today</button>}
          </div>
        ) : (
          <p>
            {{
              Inbox: 'Thoughts to sort when you’re ready.',
              History: 'Search your tickets, notes and evidence.',
              Reports: 'Review outcomes by original planned date.',
              Routines: 'Turn weekly plans into individual tickets.',
            }[page as string] ||
              state.areaConfigs.find((a) => a.name === page)?.description ||
              'Tickets across your schedule.'}
          </p>
        )}
      </div>
      {showDay && (
        <div className="progress">
          <div
            className="ring"
            style={{
              background: `conic-gradient(#e9693d ${planned.length ? (finished / planned.length) * 360 : 0}deg,#eeeae3 0)`,
            }}
          >
            <Check />
          </div>
          <div>
            <strong>
              {finished} of {planned.length}
            </strong>
            <small>Completed</small>
          </div>
        </div>
      )}
      {page === 'Routines' && (
        <button className="dark" onClick={() => open('New routine')}>
          <Plus />
          New routine
        </button>
      )}
    </div>
  )
}
