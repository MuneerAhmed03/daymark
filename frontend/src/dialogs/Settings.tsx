import { ArrowRight, Download } from 'lucide-react'

import { sample, request, download } from '../api'
import { useWorkspace } from '../workspace'

export function Settings() {
  const { state, run } = useWorkspace()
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
          localStorage.workspace = sample ? 'personal' : 'sample'
          location.assign('/')
        }}
      >
        Switch to {sample ? 'personal' : 'sample'} workspace <ArrowRight />
      </button>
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
