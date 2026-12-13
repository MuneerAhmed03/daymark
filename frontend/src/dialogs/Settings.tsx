import { DEFAULT_LABEL, WORKSPACE } from '../../../shared/constants'
import { AreaSettings } from './AreaSettings'
import { ReasonSettings } from './ReasonSettings'
import { Questions } from './Questions'
import { weekdays } from '../format'
import { ArrowRight, Download } from 'lucide-react'

import { sample, request, download } from '../api'
import { useWorkspace } from '../workspace'

export function Settings() {
  const { state, run, configure, busy, setToast } = useWorkspace()
  return (
    <>
      <p>
        {state.zone} ·{' '}
        {sample
          ? 'Sample data is separate from personal tickets.'
          : 'Your personal database is on this server.'}
      </p>
      <button
        className="dark"
        onClick={() => {
          localStorage.workspace = sample ? WORKSPACE.personal : WORKSPACE.sample
          location.assign('/')
        }}
      >
        Switch to {sample ? WORKSPACE.personal : WORKSPACE.sample} workspace <ArrowRight />
      </button>
      <AreaSettings />
      <details className="preferences">
        <summary>Reflection questions</summary>
        <Questions />
      </details>
      <ReasonSettings />
      <details className="preferences">
        <summary>Workspace defaults</summary>
        <form
          key={JSON.stringify(state.settings)}
          onSubmit={(e) => {
            e.preventDefault()
            const f = new FormData(e.currentTarget)
            configure(
              'settings',
              {
                defaultAreaId: f.get('area') || null,
                weekStart: f.get('week') === '' ? null : Number(f.get('week')),
                aiInstructions: f.get('instructions'),
              },
              () => setToast('Preferences saved'),
            )
          }}
        >
          <label>
            Default area
            <select name="area" defaultValue={state.settings.defaultAreaId ?? ''}>
              <option value="">{DEFAULT_LABEL.area}</option>
              {state.areaConfigs
                .filter((a) => !a.archived)
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Planner week starts
            <select name="week" defaultValue={state.settings.weekStart ?? ''}>
              <option value="">Browser locale</option>
              {weekdays.map((day, i) => (
                <option key={day} value={i}>
                  {day}
                </option>
              ))}
            </select>
          </label>
          <label>
            AI review guidance (included in previews)
            <textarea
              name="instructions"
              maxLength={1000}
              placeholder="Optional emphasis or tone"
              defaultValue={state.settings.aiInstructions}
            />
          </label>
          <button className="outline" disabled={busy}>
            Save preferences
          </button>
        </form>
      </details>
      <section>
        <h3>Export this workspace</h3>
        <div className="actions">
          {['csv', 'export'].map((format) => (
            <button
              key={format}
              className="outline"
              onClick={() =>
                run(async () => {
                  const result = await request(format)
                  download(
                    'daymark.' + (format === 'csv' ? 'csv' : 'json'),
                    format === 'csv' ? result : JSON.stringify(result, null, 2),
                  )
                })
              }
            >
              <Download />
              {format === 'csv' ? 'Tickets CSV' : 'Full JSON'}
            </button>
          ))}
        </div>
      </section>
      {sessionStorage.token && (
        <button
          onClick={() => {
            sessionStorage.removeItem('token')
            location.reload()
          }}
        >
          Sign out
        </button>
      )}
    </>
  )
}
