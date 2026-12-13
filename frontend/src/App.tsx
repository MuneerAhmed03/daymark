import { LABEL } from './constants'
import { PAGE } from '../../shared/constants'
import { LockKeyhole } from 'lucide-react'

import { bindWorkspace, useController, Workspace } from './workspace'
import { Sidebar } from './components/Sidebar'
import { Header } from './components/Header'
import { Heading } from './components/Heading'
import { Day } from './screens/Day'
import { Routines } from './screens/Routines'
import { Search } from './screens/Search'
import { Reports } from './screens/Reports'
import { Modal } from './dialogs/Modal'

export function App() {
  const controller = useController()
  const { state, error, run, refresh, sidebar, setSidebar, page, modal, toast } = controller
  if (error === LABEL.signIn)
    return (
      <main>
        <form
          className="login"
          onSubmit={(event) => {
            event.preventDefault()
            sessionStorage.token = new FormData(event.currentTarget).get('token')
            run(refresh)
          }}
        >
          <LockKeyhole />
          <h2>Open Daymark</h2>
          <input name="token" type="password" required placeholder="Server token" />
          <button className="primary">{LABEL.signIn}</button>
        </form>
      </main>
    )
  if (!state) return <main>{error || 'Opening Daymark…'}</main>
  return (
    <Workspace.Provider value={bindWorkspace(controller, state)}>
      <div className={'shell ' + (sidebar ? 'shown' : '')}>
        <div className="veil" onClick={() => setSidebar(false)} />
        <Sidebar />
        <div className="body">
          <Header />
          <main className={page === PAGE.today ? 'todayPage' : ''}>
            {error && !modal && <p className="error">{error}</p>}
            <Heading />
            {page === PAGE.today || page === PAGE.planner ? (
              <Day key={page} />
            ) : page === PAGE.reports ? (
              <Reports />
            ) : page === PAGE.routines ? (
              <Routines />
            ) : (
              <Search key={page} />
            )}
          </main>
        </div>
      </div>
      <Modal />
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </Workspace.Provider>
  )
}
