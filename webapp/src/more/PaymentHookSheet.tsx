import { useState } from 'react'
import { useAsync } from '../api/useAsync'
import { strings } from '../strings'
import { Button } from '../ui/Button'
import { cn } from '../ui/cn'
import { CopyIcon } from '../ui/icons'
import { LoadError } from '../ui/LoadError'
import { Sheet } from '../ui/Sheet'
import { SkeletonRows } from '../ui/Skeleton'
import { CAPTION, ERROR_TEXT, HINT, SHEET_TITLE } from '../ui/textStyles'
import type { Notify } from '../ui/useToast'
import { useSubmit } from '../ui/useSubmit'
import { fetchPaymentHook, issuePaymentHook, paymentHookUrl, revokePaymentHook } from './paymentHookApi'
import { notifyOutcome } from '../telegram/haptics'

const BEARER = 'Bearer '
const VALUE = 'min-w-0 grow truncate rounded-[0.875rem] bg-glass px-3.5 py-3 font-num text-xs text-muted shadow-glass-sm backdrop-glass'

function CopyRow({ label, value, notify }: { label: string; value: string; notify: Notify }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      notifyOutcome('success')
      notify({ title: strings.paymentHookCopied, detail: label })
    } catch {
      notifyOutcome('error')
      notify({ title: strings.copyFailed })
    }
  }
  return (
    <div className="flex flex-col gap-1.5">
      <span className={CAPTION}>{label}</span>
      <div className="flex items-center gap-2">
        <p className={cn(VALUE, 'm-0')}>{value}</p>
        <Button variant="secondary" size="small" aria-label={`${strings.copyLink}: ${label}`} onClick={() => void copy()}><CopyIcon /></Button>
      </div>
    </div>
  )
}

export function PaymentHookSheet({ notify, onClose }: { notify: Notify; onClose: () => void }) {
  const status = useAsync(fetchPaymentHook)
  const [token, setToken] = useState<string | null>(null)
  const submit = useSubmit()

  const issue = async () => {
    const result = await submit.run(issuePaymentHook, strings.saveFailed)
    if (result.ok) setToken(result.value.token)
  }

  const revoke = async () => {
    const result = await submit.run(revokePaymentHook, strings.saveFailed)
    if (!result.ok) return
    notify({ title: strings.paymentHookDisabledToast })
    onClose()
  }

  const enabled = token !== null || (status.state.status === 'ready' && status.state.data.enabled)
  return (
    <Sheet label={strings.paymentHookTitle} onClose={onClose}>
      <h2 className={SHEET_TITLE}>{strings.paymentHookTitle}</h2>
      <p className={HINT}>{strings.paymentHookHint}</p>
      {status.state.status === 'loading' && <SkeletonRows count={1} />}
      {status.state.status === 'error' && <LoadError message={status.state.message} onRetry={status.reload} />}
      {token && (
        <>
          <CopyRow label={strings.paymentHookAddress} value={paymentHookUrl()} notify={notify} />
          <CopyRow label={strings.paymentHookKey} value={`${BEARER}${token}`} notify={notify} />
          <p className={cn(CAPTION, 'text-warning')}>{strings.paymentHookKeyOnce}</p>
          <ol className="m-0 flex list-decimal flex-col gap-2 pl-5 text-md leading-[1.4]">
            {strings.paymentHookSteps.map((step) => <li key={step}>{step}</li>)}
          </ol>
          <p className={HINT}>{strings.paymentHookLearns}</p>
        </>
      )}
      {!token && enabled && <p className={cn(CAPTION, 'font-action text-accent')} role="status">{strings.paymentHookOn}</p>}
      {submit.error && <p className={ERROR_TEXT} role="alert">{submit.error.message}</p>}
      {status.state.status === 'ready' && !enabled && <Button disabled={submit.pending} onClick={() => void issue()}>{strings.paymentHookEnable}</Button>}
      {enabled && !token && <Button variant="secondary" disabled={submit.pending} onClick={() => void issue()}>{strings.paymentHookNewKey}</Button>}
      {enabled && <Button variant="secondary" className="text-negative" disabled={submit.pending} onClick={() => void revoke()}>{strings.paymentHookDisable}</Button>}
    </Sheet>
  )
}
