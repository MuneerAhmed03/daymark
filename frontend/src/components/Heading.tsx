import { DIALOG, LABEL } from '../constants'
import { STATUS, PAGE } from '../../../shared/constants'
import { CalendarDays, Plus, ChevronRight, ChevronLeft, Check } from 'lucide-react'
import { shift } from '../../../shared/model'
import { display } from '../format'
import { useWorkspace } from '../workspace'

export function Heading() {
  const { page, day, today, setDate, rows, open, state } = useWorkspace()
  const heading = page === PAGE.today && day !== today ? display(day, { weekday: 'long' }) : page
  const showDay = page === PAGE.today || page === PAGE.planner,
    planned = rows.filter(
      (ticket) =>
        ticket.status !== STATUS.cancelled &&
        state.areaConfigs.find((a) => a.name === ticket.area)?.includeInProgress !== false,
    ),
    finished = planned.filter((ticket) => ticket.status === STATUS.done).length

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
            {day !== today && <button onClick={() => setDate('')}>{PAGE.today}</button>}
          </div>
        ) : (
          <p>
            {{
              Inbox: 'Thoughts to sort when you’re ready.',
              History: 'Search your tickets, comments and evidence.',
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
            <small>{LABEL.completed}</small>
          </div>
        </div>
      )}
      {page === PAGE.routines && (
        <button className="dark" onClick={() => open(DIALOG.newRoutine)}>
          <Plus />
          {DIALOG.newRoutine}
        </button>
      )}
    </div>
  )
}
