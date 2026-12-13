import { Settings2, ChevronRight, Import } from 'lucide-react'
import { areas } from '../../../shared/model'
import { nav, icons, pages, Page } from '../navigation'
import { sample } from '../api'
import { useWorkspace } from '../workspace'

export function Sidebar() {
  const { page, go, inbox, open } = useWorkspace()
  function navigate(name: Page) {
    const Icon = pages[name]
    return (
      <button key={name} className={page === name ? 'selected' : ''} onClick={() => go(name)}>
        <Icon className={name in icons ? name : ''} />
        {name}
        {name === 'Inbox' && inbox.length > 0 && <span className="count">{inbox.length}</span>}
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
          <div className="caption">Areas</div>
          {areas.map(navigate)}
        </nav>
        <div className="bottom">
          <button onClick={() => open('Import')}>
            <Import />
            Bulk import
          </button>
          <button onClick={() => open('Settings')}>
            <Settings2 />
            Settings
          </button>
          <button className="profile" onClick={() => open('Settings')}>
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
