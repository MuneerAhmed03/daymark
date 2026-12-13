import { TicketMenu } from '../components/TicketMenu'
import { key } from '../../../shared/model'
import { Dialog } from '../components/Dialog'
import { useWorkspace } from '../workspace'
import { Settings } from './Settings'
import { ImportTickets } from './ImportTickets'
import { PlanForm } from './PlanForm'
import { TicketDetails } from './TicketDetails'
import { TransitionForm } from './TransitionForm'

export function Modal() {
  const { current, modal, draftKey, open, error } = useWorkspace()
  if (!modal) return null
  return (
    <Dialog
      key={draftKey}
      actions={
        current && ['Now', 'Ticket'].includes(modal) ? <TicketMenu ticket={current} stay /> : null
      }
      title={
        current && ['Now', 'Ticket'].includes(modal)
          ? `${key(current.id)} · ${current.area || 'Uncategorized'}`
          : modal
      }
      close={() => open()}
    >
      {modal === 'Settings' ? (
        <Settings />
      ) : modal === 'Import' ? (
        <ImportTickets />
      ) : ['New ticket', 'New routine', 'Quick capture'].includes(modal) ? (
        <PlanForm />
      ) : ['Now', 'Ticket'].includes(modal) ? (
        <TicketDetails />
      ) : (
        <TransitionForm />
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </Dialog>
  )
}
