import { DIALOG } from '../constants'
import { Plus, ChevronRight, Menu, PanelLeft, Feather } from 'lucide-react'
import { useWorkspace } from '../workspace'

export function Header() {
  const { page, setSidebar, open } = useWorkspace()
  return (
    <>
      <header>
        <button className="mobile" aria-label="Menu" onClick={() => setSidebar(true)}>
          <Menu />
        </button>
        <span className="crumb">
          <PanelLeft /> Workspace <ChevronRight size={14} />
        </span>
        <strong>{page}</strong>
        <div className="spacer" />
        <button className="outline" onClick={() => open(DIALOG.capture)}>
          <Feather />
          {DIALOG.capture}
        </button>
        <button className="primary" onClick={() => open(DIALOG.newTicket)}>
          <Plus />
          {DIALOG.newTicket}
        </button>
      </header>
    </>
  )
}
