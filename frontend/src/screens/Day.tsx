import { useState } from 'react'
import { Plus, Sunrise, Columns3, List } from 'lucide-react'
import { Board } from '../board/Board'
import { shift, weekday } from '../../../shared/model'
import { FocusBanner } from '../components/FocusBanner'
import { weekdays } from '../format'
import { Landscape } from '../components/Landscape'
import { useWorkspace } from '../workspace'
import { useTicketList } from '../components/TicketList'

export function Day() {
  const { day, today, rows, tickets, focus: pin, state, page, setDate, open } = useWorkspace()
  const { section } = useTicketList()
  const [board, setBoard] = useState(() => localStorage.dayView !== 'list')
  const showBoard = page === 'Today' && board
  const done = rows.filter((ticket) => ticket.status === 'Done'),
    focus = page === 'Today' && day === today && pin?.date === today ? pin : undefined
  const locale = new Intl.Locale(navigator.language) as Intl.Locale & {
    getWeekInfo?: () => { firstDay: number }
    weekInfo?: { firstDay: number }
  }
  const first = state.settings.weekStart ?? (locale.getWeekInfo?.() ?? locale.weekInfo)?.firstDay ?? 1
  return (
    <>
      {page === 'Planner' && (
        <div className="week">
          {Array.from({ length: 7 }, (_, index) => {
            const value = shift(day, index - ((weekday(day) + 7 - first) % 7))
            return (
              <button
                className={value === day ? 'selected' : ''}
                key={value}
                onClick={() => setDate(value)}
              >
                {weekdays[weekday(value)]}
                <strong>{Number(value.slice(-2))}</strong>
                <small>
                  {
                    tickets.filter((ticket) => ticket.date === value && ticket.status !== 'Cancelled')
                      .length
                  }{' '}
                  tasks
                </small>
              </button>
            )
          })}
        </div>
      )}
      {page === 'Today' && (
        <div className="boardBar">
          <div className="switcher" role="group" aria-label="Day view">
            <button
              aria-pressed={board}
              onClick={() => {
                setBoard(true)
                localStorage.dayView = 'board'
              }}
            >
              <Columns3 />
              Board
            </button>
            <button
              aria-pressed={!board}
              onClick={() => {
                setBoard(false)
                localStorage.dayView = 'list'
              }}
            >
              <List />
              List
            </button>
          </div>
          {board && day >= today && <small>Drag tickets between stages</small>}
        </div>
      )}

      {focus ? (
        <FocusBanner focus={focus} />
      ) : (
        !rows.some((row) => row.status !== 'Cancelled') && (
          <article className="hero">
            <Landscape />
            <div className="heroContent">
              <Sunrise />
              <h2>A clear day</h2>
              <p>Leave it open or plan one next step.</p>
              <button className="dark" onClick={() => open('New ticket')}>
                <Plus />
                Plan a ticket
              </button>
              {!tickets.length && !state.demo && (
                <button
                  className="pause"
                  onClick={() => {
                    localStorage.workspace = 'sample'
                    location.assign('/')
                  }}
                >
                  Explore sample
                </button>
              )}
            </div>
          </article>
        )
      )}
      {showBoard ? (
        <Board />
      ) : (
        <>
          {section(
            'Up next',
            rows.filter((ticket) => ['Planned', 'Paused', 'In progress'].includes(ticket.status)),
          )}
          {section(
            'Blocked',
            rows.filter((ticket) => ticket.status === 'Blocked'),
          )}
          {section('Completed', done)}
        </>
      )}
      {section(
        'Other outcomes',
        rows.filter((ticket) => ['Skipped', 'Partial'].includes(ticket.status)),
      )}
      {day > shift(today, state.horizon) && <p>Recurring tickets appear {state.horizon} days ahead.</p>}
    </>
  )
}
