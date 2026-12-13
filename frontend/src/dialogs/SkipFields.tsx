import { useState } from 'react'
import { useWorkspace } from '../workspace'
import { smallStepAnswers } from '../../../shared/model'

export function SkipFields() {
  const skipReasons = useWorkspace().labels('skip')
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
      {smallStep === 'Yes' && (
        <label>
          What did you try? (optional)
          <input name="smallStepNote" maxLength={4000} />
        </label>
      )}
      <label>
        {reason === 'Other' ? 'What happened? (required)' : 'Anything else? (optional)'}
        <textarea name="note" required={reason === 'Other'} maxLength={4000} />
      </label>
    </>
  )
}
