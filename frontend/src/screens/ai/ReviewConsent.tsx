import { LABEL } from '../../constants'
import { useEffect, useRef, useState } from 'react'
import type {
  ReviewConfig,
  ReviewPreview,
  ReviewRange,
  ReviewResult,
} from '../../../../shared/ai-review'
import { request } from '../../api'
import { Dialog } from '../../components/Dialog'

export function ReviewConsent({
  from,
  to,
  config,
  close,
  complete,
}: Pick<ReviewRange, 'from' | 'to'> & {
  config: Extract<ReviewConfig, { enabled: true }>
  close: () => void
  complete: (result: ReviewResult, preview: ReviewPreview) => void
}) {
  const [includeDetails, setIncludeDetails] = useState(false)
  const [preview, setPreview] = useState<ReviewPreview>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const mounted = useRef(false)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  async function submit() {
    if (busy) return
    const range = { from, to, includeDetails }
    setBusy(true)
    setError('')
    try {
      if (preview) {
        const result: ReviewResult = await request('reports/ai/generate', {
          ...range,
          digest: preview.digest,
        })
        if (mounted.current) complete(result, preview)
      } else {
        setPreview(await request('reports/ai/preview', range))
      }
    } catch (reason) {
      if (preview) setPreview(undefined)
      setError(reason instanceof Error ? reason.message : 'The review could not be prepared.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog title="Review data to share" close={close}>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        <p>
          Provider: <strong>{new URL(preview?.destination ?? config.destination).host}</strong> ·{' '}
          {preview?.model ?? config.model}
        </p>
        <p>
          {from} through {to}. The provider receives the previewed data when you choose Send &amp;
          generate.
        </p>
        <label className="inline aiConsentCheck">
          <input
            type="checkbox"
            checked={includeDetails}
            disabled={busy}
            onChange={(event) => {
              setIncludeDetails(event.target.checked)
              setPreview(undefined)
              setError('')
            }}
          />
          Include titles, custom reasons, evidence, reflections, blocker resolutions and notes
        </label>
        {preview && <ReviewData preview={preview} />}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <div className="actions">
          <button className="primary" disabled={busy}>
            {busy
              ? preview
                ? 'Generating…'
                : 'Preparing…'
              : preview
                ? 'Send & generate'
                : 'Preview data'}
          </button>
          <button type="button" onClick={close}>
            {busy && preview ? 'Close' : LABEL.cancel}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

export function ReviewData({ preview }: { preview: ReviewPreview }) {
  return (
    <details className="aiPayload" open>
      <summary>Exact ticket data</summary>
      <pre tabIndex={0}>{preview.payload}</pre>
    </details>
  )
}
