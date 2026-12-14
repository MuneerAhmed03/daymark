import { REASON_KIND, DEFAULT_LABEL, STEP } from '../../../shared/constants'
import { useState } from 'react'
import { useWorkspace } from '../workspace'
import { smallStepAnswers } from '../../../shared/model'

export function SkipFields() {
  const skipReasons = useWorkspace().labels(REASON_KIND.skip)
  const [reason, setReason] = useState('')
  const [smallStep, setSmallStep] = useState('')

  return (
    <>
      <label>
        What got in the way?
        <select
          name="skipReason"
          required
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        >
          <option value="" disabled>
            Choose a reason
          </option>
          {skipReasons.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </label>
      <label>
        Did you try a small first step?
        <select
          name="smallStep"
          required
          value={smallStep}
          onChange={(event) => setSmallStep(event.target.value)}
        >
          <option value="" disabled>
            Choose an answer
          </option>
          {smallStepAnswers.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </label>
      {smallStep === STEP.yes && (
        <label>
          What did you try? (optional)
          <input name="smallStepNote" maxLength={4000} />
        </label>
      )}
      <label>
        {reason === DEFAULT_LABEL.other ? 'What happened? (required)' : 'Anything else? (optional)'}
        <textarea name="note" required={reason === DEFAULT_LABEL.other} maxLength={4000} />
      </label>
    </>
  )
}
