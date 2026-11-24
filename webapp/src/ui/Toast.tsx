import { Toaster } from 'sonner'
import { tapImpact } from '../telegram/haptics'
import { Moment } from '../three/Moment'
import { CAPTION } from './textStyles'
import { cn } from './cn'
import { ICON_CIRCLE, ROW_TITLE } from './rowStyles'

export type ToastTone = 'pending' | 'error'

export interface ToastMessage {
  id?: string
  tone?: ToastTone
  title: string
  detail?: string
  celebrate?: boolean
  action?: { label: string; onClick: () => void }
}

export const TOAST_DURATION_MS = 5000
export const ERROR_TOAST_DURATION_MS = 10000
const WARNING_MARK = '!'
const SUCCESS_MARK = '✓'
const TOAST_GAP_PX = 8
const TOAST_OFFSET = { top: 'calc(var(--inset-top, 0px) + 10px)' }
const SWIPE_AWAY: ('top' | 'left' | 'right')[] = ['top', 'left', 'right']
const COIN_INPUT = { onLanded: tapImpact }

const SLOT = 'group/slot flex w-full justify-center data-[removed=true]:data-[swipe-out=false]:opacity-100! data-[removed=true]:data-[swipe-out=false]:[--y:translateY(0)]!'
const ISLAND = 'relative mx-auto flex min-h-13 w-[min(100%,var(--column))] items-center gap-3 overflow-hidden rounded-[1.75rem] bg-island py-1.5 pr-1.5 pl-3.5 text-on-island shadow-[0_10px_24px_rgba(0,0,0,0.28)] animate-[island-open_0.45s_cubic-bezier(0.2,0.9,0.25,1.15)] *:animate-[island-content_0.45s_ease_both] group-data-[removed=true]/slot:group-data-[swipe-out=false]/slot:animate-[island-close_0.2s_ease-in_forwards] group-data-[removed=true]/slot:group-data-[swipe-out=false]/slot:*:animate-[island-content-out_0.06s_linear_forwards] group-data-[removed=true]/slot:group-data-[swipe-out=false]/slot:*:whitespace-nowrap'
const CHECK = cn(ICON_CIRCLE, 'bg-transparent text-(--island-accent) shadow-none')
const SPINNER = 'size-4.5 animate-spin rounded-full border-2 border-(--island-accent)/30 border-t-(--island-accent) motion-reduce:animate-none'
const DETAIL = cn(CAPTION, 'overflow-hidden font-num text-ellipsis whitespace-nowrap text-[rgba(245,245,244,0.7)]')
const ACTION = 'pressable min-h-touch shrink-0 rounded-pill border-0 bg-[rgba(255,255,255,0.1)] px-3.5 text-sm font-action text-(--island-accent)'

function ToastMark({ tone }: { tone?: ToastTone }) {
  return (
    <span className={CHECK} aria-hidden="true">
      {tone === 'pending' ? <span className={SPINNER} /> : tone === 'error' ? WARNING_MARK : SUCCESS_MARK}
    </span>
  )
}

export function IslandToast({ toast }: { toast: ToastMessage }) {
  const check = <ToastMark tone={toast.tone} />
  return (
    <div className={ISLAND} role="status">
      {toast.celebrate ? <Moment kind="coin" input={COIN_INPUT} className="size-12 shrink-0" fallback={check} /> : check}
      <span className="flex min-w-0 grow flex-col">
        <span className={cn(ROW_TITLE, 'text-inherit')}>{toast.title}</span>
        {toast.detail && <span className={DETAIL}>{toast.detail}</span>}
      </span>
      {toast.action && (
        <button type="button" className={ACTION} onClick={toast.action.onClick}>{toast.action.label}</button>
      )}
    </div>
  )
}

export function IslandToaster() {
  return <Toaster position="top-center" offset={TOAST_OFFSET} mobileOffset={TOAST_OFFSET} gap={TOAST_GAP_PX} visibleToasts={3} swipeDirections={SWIPE_AWAY} toastOptions={{ unstyled: true, className: SLOT }} />
}
