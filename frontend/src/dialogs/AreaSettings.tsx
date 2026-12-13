import { LABEL } from '../constants'
import { PAGE } from '../../../shared/constants'
import { useState } from 'react'
import { colors, iconNames, type AreaConfig } from '../../../shared/preferences'
import { icons } from '../navigation'
import { useWorkspace } from '../workspace'
import { Area } from '../components/Area'
export function AreaSettings() {
  const { state, configure, busy } = useWorkspace()
  return (
    <details className="preferences">
      <summary>Areas</summary>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const form = e.currentTarget
          configure('areas', { name: new FormData(form).get('name') }, () => form.reset())
        }}
      >
        <label>
          New area
          <input required name="name" maxLength={40} placeholder="Give it a name" />
        </label>
        <button className="outline" disabled={busy}>
          Add area
        </button>
      </form>
      {state.areaConfigs.map((area) => (
        <AreaEditor key={area.id} area={area} />
      ))}
    </details>
  )
}
function AreaEditor({ area }: { area: AreaConfig }) {
  const { configure, busy, page, go, setToast } = useWorkspace()
  const [draft, set] = useState(area),
    [search, filter] = useState('')
  function save(next: AreaConfig) {
    configure('areas/update', next, (saved) => {
      set(saved)
      setToast('Area saved')
      if (page === area.name && (saved.archived || saved.name !== page))
        go(saved.archived ? PAGE.today : saved.name)
    })
  }
  return (
    <details className="preferences">
      <summary>
        <Area area={area.name} /> {area.name}
        {area.archived ? ' · Archived' : ''}
      </summary>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save(draft)
        }}
      >
        <div className="fields">
          <label>
            Name
            <input
              required
              maxLength={40}
              value={draft.name}
              onChange={(e) => set({ ...draft, name: e.target.value })}
            />
          </label>
          <label>
            Order
            <input
              type="number"
              min={0}
              max={9999}
              value={draft.sortOrder}
              onChange={(e) => set({ ...draft, sortOrder: Number(e.target.value) })}
            />
          </label>
        </div>
        <label>
          Description
          <input
            maxLength={500}
            value={draft.description}
            onChange={(e) => set({ ...draft, description: e.target.value })}
          />
        </label>
        <label>
          Evidence hint
          <input
            maxLength={200}
            value={draft.evidenceHint}
            onChange={(e) => set({ ...draft, evidenceHint: e.target.value })}
          />
        </label>
        <details>
          <summary>Icon & color</summary>
          <div className="choices">
            {colors.map((color) => (
              <button
                type="button"
                key={color}
                style={{ backgroundColor: color }}
                aria-label={color}
                aria-pressed={draft.color === color}
                onClick={() => set({ ...draft, color })}
              />
            ))}
          </div>
          <input
            placeholder="Find icon"
            aria-label="Find icon"
            value={search}
            onChange={(e) => filter(e.target.value)}
          />
          <div className="choices">
            {iconNames
              .filter((i) => i.toLowerCase().includes(search.toLowerCase()))
              .map((icon) => {
                const Icon = icons[icon]
                return (
                  <button
                    type="button"
                    key={icon}
                    aria-label={icon}
                    title={icon}
                    aria-pressed={draft.icon === icon}
                    onClick={() => set({ ...draft, icon })}
                  >
                    <Icon color={draft.color} />
                  </button>
                )
              })}
          </div>
        </details>
        {(
          [
            ['includeInProgress', 'Count in daily progress'],
            ['includeInReports', 'Include in reports and AI reviews'],
            ['shareNameWithAI', 'Share area name in AI reviews'],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="inline">
            <input
              type="checkbox"
              checked={draft[key]}
              onChange={(e) => set({ ...draft, [key]: e.target.checked })}
            />
            {label}
          </label>
        ))}
        <div className="actions">
          <button className="outline" disabled={busy}>
            Save area
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              save({ ...draft, archived: !area.archived })
            }}
          >
            {area.archived ? LABEL.restore : LABEL.archive}
          </button>
        </div>
        <small>Archiving hides this area for new tickets. Existing routines keep running.</small>
      </form>
    </details>
  )
}
