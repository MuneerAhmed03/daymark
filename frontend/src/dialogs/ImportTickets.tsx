import { PAGE, DEFAULT_LABEL } from '../../../shared/constants'
import { useState } from 'react'
import { Download } from 'lucide-react'
import { Plan } from '../../../shared/model'
import { request, download } from '../api'
import { useWorkspace } from '../workspace'
import Papa from 'papaparse'

export function ImportTickets() {
  const { run, refresh, open, setToast, busy, today } = useWorkspace()
  const [raw, setRaw] = useState(''),
    [preview, setPreview] = useState<Plan[]>([]),
    [batch, setBatch] = useState('')
  return (
    <>
      <p>
        Paste a JSON array or CSV with headers. Only title is required. Undated tickets go to Inbox.
      </p>
      <button
        className="outline"
        onClick={() =>
          download(
            'template.csv',
            `title,area,date,time,next,goal,why,link,unplanned\nReview notes,,${today},09:00,Open notes,Write summary,Prepare for meeting,,false`,
          )
        }
      >
        <Download />
        CSV template
      </button>
      <label>
        Choose CSV or JSON
        <input
          type="file"
          accept=".csv,.json"
          onChange={async (event) => {
            const file = event.target.files?.[0]
            if (file) {
              setRaw(await file.text())
              setPreview([])
            }
          }}
        />
      </label>
      <textarea
        rows={7}
        value={raw}
        onChange={(event) => {
          setRaw(event.target.value)
          setPreview([])
        }}
        placeholder={'title,area,date\nReview notes,,' + today}
      />
      {preview.length > 0 ? (
        <>
          <div className="preview">
            {preview.map((item, index) => (
              <p key={index}>
                {index + 1}. {item.title} · {item.area || DEFAULT_LABEL.area} ·{' '}
                {item.date || PAGE.inbox}
              </p>
            ))}
          </div>
          <button
            className="primary"
            disabled={busy}
            onClick={() =>
              run(async () => {
                await request('bulk', preview, batch)
                await refresh()
                open()
                setToast(`${preview.length} tickets imported`)
              })
            }
          >
            Import {preview.length} tickets
          </button>
        </>
      ) : (
        <button
          className="dark"
          disabled={!raw.trim() || busy}
          onClick={() =>
            run(async () => {
              let data
              if (raw.trim().startsWith('[')) data = JSON.parse(raw)
              else {
                const parsed = Papa.parse<Record<string, string>>(raw.trim(), {
                  header: true,
                  delimiter: ',',
                  skipEmptyLines: 'greedy',
                  transformHeader: (header) => header.trim(),
                  dynamicTyping: { unplanned: true },
                })
                if (parsed.errors.length) throw Error(parsed.errors[0].message)
                data = parsed.data.map((item) =>
                  Object.fromEntries(
                    Object.entries(item).filter(
                      ([field, value]) => field !== 'order' && value !== '' && value != null,
                    ),
                  ),
                )
              }
              setPreview(await request('validate', data))
              setBatch(crypto.randomUUID())
            })
          }
        >
          Validate & preview
        </button>
      )}
    </>
  )
}
