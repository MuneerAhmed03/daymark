import { DIALOG } from '../constants'
import { PAGE } from '../../../shared/constants'
import { Settings2, ChevronRight, Import } from 'lucide-react'

import { nav, appearance, Page } from '../navigation'
import { sample } from '../api'
import { useWorkspace } from '../workspace'

export function Sidebar() {
  const { page, go, inbox, open, state } = useWorkspace()
  function navigate(name: Page) {
    const area = state.areaConfigs.find((a) => a.name === name)
    const Icon = Object.hasOwn(nav, name) ? nav[name as keyof typeof nav] : appearance(area).Icon
    return (
      <button key={name} className={page === name ? 'selected' : ''} onClick={() => go(name)}>
        <Icon style={{ color: area?.color }} />
        {name}
        {name === PAGE.inbox && inbox.length > 0 && <span className="count">{inbox.length}</span>}
      </button>
    )
  }

  return (
    <>
      <aside>
        <div className="brand">
          <img src="/icon.svg" />
          Daymark
        </div>
        <nav>
          {(Object.keys(nav) as Page[]).map(navigate)}
          {!!state.areas.length && <div className="caption">Areas</div>}
          {state.areas.map(navigate)}
        </nav>
        <div className="bottom">
          <button onClick={() => open(DIALOG.import)}>
            <Import />
            Bulk import
          </button>
          <button onClick={() => open(DIALOG.settings)}>
            <Settings2 />
            {DIALOG.settings}
          </button>
          <button className="profile" onClick={() => open(DIALOG.settings)}>
            <span className="avatar">{sample ? 'S' : 'P'}</span>
            <span>
              {sample ? 'Sample workspace' : 'Personal workspace'}
              <small>
                <b /> Self-hosted
              </small>
            </span>
            <ChevronRight />
          </button>
        </div>
      </aside>
    </>
  )
}
