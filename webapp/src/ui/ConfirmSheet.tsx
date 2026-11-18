import type { ReactNode } from 'react'
import { strings } from '../strings'
import { Button } from './Button'
import { Sheet } from './Sheet'
import { SlideToConfirm } from './SlideToConfirm'
import { useSubmit } from './useSubmit'
import { ERROR_TEXT, SHEET_TITLE } from './textStyles'

export function ConfirmSheet({ title, children, confirmLabel, onConfirm, onDone, onClose }: {
  title: string
  children: ReactNode
  confirmLabel: string
  onConfirm: () => Promise<void>
  onDone: () => void
  onClose: () => void
}) {
  const submit = useSubmit()

  const confirm = async () => {
    const result = await submit.run(onConfirm, strings.deleteFailed)
    if (result.ok) onDone()
  }

  return (
    <Sheet label={title} onClose={onClose}>
      <h2 className={SHEET_TITLE}>{title}</h2>
      {children}
      {submit.error && <p className={ERROR_TEXT} role="alert">{submit.error.message}</p>}
      <SlideToConfirm label={confirmLabel} disabled={submit.pending} onConfirm={confirm} />
      <Button variant="secondary" onClick={onClose}>{strings.keep}</Button>
    </Sheet>
  )
}
