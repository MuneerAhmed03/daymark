import { useState } from 'react'
import { Plus, Sunrise, Columns3, List } from 'lucide-react'
import { Board } from '../board/Board'
import { shift, weekday } from '../../../shared/model'
import { FocusBanner } from '../components/FocusBanner'
import { weekdays } from '../format'
import { Landscape } from '../components/Landscape'
import { useWorkspace } from '../workspace'
import { useTicketList } from '../components/TicketList'
import { NeedsReview } from './NeedsReview'

export function Day() {
  const { day, today, rows, tickets, active, page, setDate, open } = useWorkspace()
  const { section } = useTicketList()
  const [board, setBoard] = useState(() => localStorage.dayView !== 'list')
  const showBoard = page === 'Today' && board
  const done = rows.filter((ticket) => ticket.status === 'Done'),
    focus =
      page === 'Today' && day === today
        ? active?.date === today
          ? active
          : rows.find((ticket) => ['Planned', 'Paused'].includes(ticket.status))
        : undefined

  return (
    <>
      {page === 'Planner' && (
        <div className="week">
          {Array.from({ length: 7 }, (_, index) => {
            const value = shift(day, index - ((weekday(day) + 6) % 7))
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
      {page === 'Today' && day === today && <NeedsReview />}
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
            rows.filter(
              (ticket) =>
                ticket !== focus && ['Planned', 'Paused', 'In progress'].includes(ticket.status),
            ),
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
      {day > shift(today, 35) && <p>Recurring tickets appear 35 days ahead.</p>}
    </>
  )
}
