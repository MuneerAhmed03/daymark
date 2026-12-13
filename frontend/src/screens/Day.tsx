import { DIALOG, LABEL } from '../constants'
import { STATUS, PAGE, WORKSPACE } from '../../../shared/constants'
import { useState } from 'react'
import { Plus, Sunrise, Columns3, List } from 'lucide-react'
import { Board } from '../board/Board'
import { shift, weekday } from '../../../shared/model'
import { PinnedBanner } from '../components/PinnedBanner'
import { weekdays } from '../format'
import { Landscape } from '../components/Landscape'
import { useWorkspace } from '../workspace'
import { useTicketList } from '../components/TicketList'

export function Day() {
  const { day, today, rows, tickets, pin, state, page, setDate, open } = useWorkspace()
  const { section } = useTicketList()
  const [board, setBoard] = useState(() => localStorage.dayView !== 'list')
  const showBoard = page === PAGE.today && board
  const done = rows.filter((ticket) => ticket.status === STATUS.done),
    pinned = page === PAGE.today && day === today && pin?.date === today ? pin : undefined
  const locale = new Intl.Locale(navigator.language) as Intl.Locale & {
    getWeekInfo?: () => { firstDay: number }
    weekInfo?: { firstDay: number }
  }
  const first = state.settings.weekStart ?? (locale.getWeekInfo?.() ?? locale.weekInfo)?.firstDay ?? 1
  return (
    <>
      {page === PAGE.planner && (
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
                    tickets.filter(
                      (ticket) => ticket.date === value && ticket.status !== STATUS.cancelled,
                    ).length
                  }{' '}
                  tasks
                </small>
              </button>
            )
          })}
        </div>
      )}
      {page === PAGE.today && (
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

      {pinned ? (
        <PinnedBanner ticket={pinned} />
      ) : (
        !rows.some((row) => row.status !== STATUS.cancelled) && (
          <article className="hero">
            <Landscape />
            <div className="heroContent">
              <Sunrise />
              <h2>A clear day</h2>
              <p>Leave it open or plan one next step.</p>
              <button className="dark" onClick={() => open(DIALOG.newTicket)}>
                <Plus />
                Plan a ticket
              </button>
              {!tickets.length && !state.demo && (
                <button
                  className="sampleLink"
                  onClick={() => {
                    localStorage.workspace = WORKSPACE.sample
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
            rows.filter(
              (ticket) => ticket.status === STATUS.planned || ticket.status === STATUS.inProgress,
            ),
          )}
          {section(
            STATUS.blocked,
            rows.filter((ticket) => ticket.status === STATUS.blocked),
          )}
          {section(LABEL.completed, done)}
        </>
      )}
      {section(
        'Other outcomes',
        rows.filter((ticket) => ticket.status === STATUS.skipped || ticket.status === STATUS.partial),
      )}
      {day > shift(today, state.horizon) && <p>Recurring tickets appear {state.horizon} days ahead.</p>}
    </>
  )
}
