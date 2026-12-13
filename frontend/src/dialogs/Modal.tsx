import { DIALOG } from '../constants'
import { DEFAULT_LABEL } from '../../../shared/constants'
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
  const details = modal === DIALOG.now || modal === DIALOG.ticket
  return (
    <Dialog
      key={modal === DIALOG.createTicket ? `${draftKey}:${current?.version}` : draftKey}
      actions={current && details ? <TicketMenu ticket={current} stay /> : null}
      title={current && details ? `${key(current.id)} · ${current.area || DEFAULT_LABEL.area}` : modal}
      close={() => open()}
    >
      {modal === DIALOG.settings ? (
        <Settings />
      ) : modal === DIALOG.import ? (
        <ImportTickets />
      ) : modal === DIALOG.createTicket ||
        modal === DIALOG.newTicket ||
        modal === DIALOG.newRoutine ||
        modal === DIALOG.capture ? (
        <PlanForm />
      ) : details ? (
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
