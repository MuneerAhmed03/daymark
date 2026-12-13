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
        <button className="outline" onClick={() => open('Quick capture')}>
          <Feather />
          Quick capture
        </button>
        <button className="primary" onClick={() => open('New ticket')}>
          <Plus />
          New ticket
        </button>
      </header>
    </>
  )
}
