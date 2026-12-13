import { useEffect, useState } from 'react'
import { Sparkles } from 'lucide-react'
import type { ReviewConfig, ReviewPreview, ReviewRange, ReviewResult } from '../../../../shared/ai-review'
import { shift } from '../../../../shared/model'
import { request } from '../../api'
import { Dialog } from '../../components/Dialog'
import { useWorkspace } from '../../workspace'
import { ReviewConsent, ReviewData } from './ReviewConsent'
import { ReviewSummary } from './ReviewSummary'
import './weekly-review.css'

export function AiWeeklyReview({ from, to }: Pick<ReviewRange, 'from' | 'to'>) {
  const { today } = useWorkspace()
  const [config, setConfig] = useState<ReviewConfig>()
  const [configError, setConfigError] = useState(false)

  useEffect(() => {
    let mounted = true
    request('reports/ai/config').then(
      (value: ReviewConfig) => {
        if (mounted) setConfig(value)
      },
      () => {
        if (mounted) setConfigError(true)
      },
    )
    return () => {
      mounted = false
    }
  }, [])

  if (configError) return <p role="status">AI review settings could not be loaded.</p>
  if (!config?.enabled) return null
  const validRange = from && to && from <= to && to <= today && to <= shift(from, 6)
  return validRange ? (
    <ReviewPanel key={`${from}:${to}`} from={from} to={to} config={config} />
  ) : (
    <p>Choose up to seven days ending today or earlier to generate an AI review.</p>
  )
}

function ReviewPanel({
  from,
  to,
  config,
}: Pick<ReviewRange, 'from' | 'to'> & {
  config: Extract<ReviewConfig, { enabled: true }>
}) {
  const [showConsent, setShowConsent] = useState(false)
  const [showDataUsed, setShowDataUsed] = useState(false)
  const [review, setReview] = useState<{ result: ReviewResult; preview: ReviewPreview }>()

  return (
    <section className="aiReview" aria-label="AI weekly review">
      <div className="aiReviewBar">
        <h2>
          <Sparkles aria-hidden="true" /> AI weekly review
        </h2>
        <div className="actions">
          {review && (
            <button className="outline" onClick={() => setShowDataUsed(true)}>
              Review data used
            </button>
          )}
          <button className="outline" onClick={() => setShowConsent(true)}>
            {review ? 'Generate again' : 'Analyze this week'}
          </button>
        </div>
      </div>
      {review && <ReviewSummary review={review.result} />}
      {review && showDataUsed && (
        <Dialog title="Data used for this review" close={() => setShowDataUsed(false)}>
          <p>
            {new URL(review.preview.destination).host} · {review.preview.model}
          </p>
          <ReviewData preview={review.preview} />
        </Dialog>
      )}
      {showConsent && (
        <ReviewConsent
          from={from}
          to={to}
          config={config}
          close={() => setShowConsent(false)}
          complete={(result, preview) => {
            setReview({ result, preview })
            setShowConsent(false)
          }}
        />
      )}
    </section>
  )
}
