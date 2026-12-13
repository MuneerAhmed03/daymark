import { useRef, useEffect } from 'react'
import { X } from 'lucide-react'

export function Dialog({
  title,
  actions,
  close,
  children,
}: {
  title: string
  actions?: React.ReactNode
  close: () => void
  children: React.ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(event) => {
        if (event.target === ref.current) close()
      }}
    >
      <div className="inside">
        <div className="line">
          <h2>{title}</h2>
          {actions}
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
