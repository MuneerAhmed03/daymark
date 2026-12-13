import { useState } from 'react'
import { useWorkspace } from '../workspace'
export function AreaField() {
  const { state, page, current, configure, busy } = useWorkspace()
  const [value, set] = useState(
    current?.area ??
      (state.areas.includes(page)
        ? page
        : (state.areaConfigs.find((a) => a.id === state.settings.defaultAreaId)?.name ?? '')),
  )
  const match = state.areas.find((name) => name.toLowerCase() === value.trim().toLowerCase())
  return (
    <label>
      Area
      <input
        list="areaNames"
        placeholder="Uncategorized"
        maxLength={40}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
      <input type="hidden" name="area" value={match ?? value.trim()} />
      <datalist id="areaNames">
        {state.areas.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      {value.trim() && !match && value !== current?.area && (
        <button
          type="button"
          className="outline"
          disabled={busy}
          onClick={() => configure('areas', { name: value }, (a) => set(a.name))}
        >
          + Create area
        </button>
      )}
    </label>
  )
}
