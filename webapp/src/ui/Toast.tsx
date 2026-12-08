import type { CSSProperties } from 'react'
import { Toaster } from 'sonner'
import { cn } from './cn'
import { GlassIcon, type GlassKind } from './GlassIcon'

export type ToastTone = 'pending' | 'error'
export type ToastChange = 'saved' | 'changed' | 'deleted' | 'repeating'

export interface ToastSubject {
  kind?: GlassKind
  emoji?: string | null
  label?: string
  money?: boolean
  positive?: boolean
  change: ToastChange
}

export interface ToastMessage {
  id?: string
  tone?: ToastTone
  title: string
  subject?: ToastSubject
  action?: { label: string; onClick: () => void }
}

export const TOAST_DURATION_MS = 5000
export const ERROR_TOAST_DURATION_MS = 10000
const WARNING_MARK = '!'
const RING_LENGTH = 100
const TOAST_GAP_PX = 8
const TOAST_OFFSET = { top: 'calc(var(--inset-top, 0px) + 3.75rem)' }
const SWIPE_AWAY: ('top' | 'left' | 'right')[] = ['top', 'left', 'right']

const SLOT = 'group/slot flex w-full justify-center data-[removed=true]:data-[swipe-out=false]:opacity-100! data-[removed=true]:data-[swipe-out=false]:[--y:translateY(0)]!'
const CHIP = 'relative mx-auto flex min-h-12 max-w-[min(100%,var(--column))] items-center gap-2.5 rounded-pill bg-(--dock-fill) py-1 pr-1 pl-1.5 text-text shadow-glass animate-[toast-drop_0.55s_cubic-bezier(0.3,1.45,0.45,1)] group-data-[removed=true]/slot:group-data-[swipe-out=false]/slot:animate-[toast-lift_0.2s_ease-in_forwards] motion-reduce:animate-none'
const TEXT_ONLY = 'pr-4'
const MARK = 'grid size-9 flex-none place-items-center rounded-full font-num text-md font-heading'
const ACCENT_SOFT = 'bg-accent-soft text-accent'
const NEGATIVE_SOFT = 'bg-[color-mix(in_srgb,var(--negative)_16%,transparent)] text-negative'
const SPINNER = 'size-4.5 animate-spin rounded-full border-2 border-accent/30 border-t-accent motion-reduce:animate-none'
const TITLE = 'text-sm font-label leading-tight'
const LABEL = 'min-w-0 overflow-hidden text-md font-label text-ellipsis whitespace-nowrap'
const AMOUNT = 'font-num font-heading tabular-nums'
const STRUCK = 'line-through decoration-2 opacity-60'
const BADGE = 'absolute -right-1 -bottom-1 grid size-4.5 place-items-center rounded-full text-white shadow-[0_0_0_2px_var(--dock-fill)] [&_svg]:size-2.5'
const BADGE_TONE: Record<ToastChange, string> = { saved: 'bg-accent', changed: 'bg-tone-slate', deleted: 'bg-negative', repeating: 'bg-tone-blue' }
const BUTTON = 'pressable relative grid size-10 flex-none place-items-center rounded-full border-0 [&>svg.glyph]:size-5'
const RING = 'pointer-events-none absolute inset-0 size-full -rotate-90 fill-none [stroke-width:2.5]'
const RING_LEFT = 'stroke-accent [stroke-linecap:round] [stroke-dasharray:100] animate-[toast-ring_var(--ring-ms)_linear_forwards] motion-reduce:animate-none'
const SR_ONLY = 'sr-only'

const BADGE_PATHS: Record<ToastChange, string> = {
  saved: 'M2.5 6.2l2.3 2.3 4.7-5',
  changed: 'M3 9l.4-1.8L8 2.6l1.4 1.4-4.6 4.6z',
  deleted: 'M3 3l6 6M9 3l-6 6',
  repeating: 'M9.5 5A4 4 0 0 0 2.6 4.2M2.5 2v2.3h2.3M2.5 7a4 4 0 0 0 6.9.8M9.5 10V7.7H7.2',
}
const UNDO_PATH = 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3'
const RETRY_PATH = 'M19 12a7 7 0 1 1-2.1-5M19 4v4h-4'
const CHECK_PATH = 'M6 12.5l4 4 8-9'

function Stroke({ path, className }: { path: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d={path} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function SubjectMark({ subject }: { subject: ToastSubject }) {
  return (
    <span className="relative flex-none">
      <GlassIcon kind={subject.kind} emoji={subject.emoji} size="sm" className="rounded-full" />
      <span className={cn(BADGE, BADGE_TONE[subject.change])} aria-hidden="true">
        <svg viewBox="0 0 12 12"><path d={BADGE_PATHS[subject.change]} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span>
    </span>
  )
}

function ToneMark({ tone }: { tone?: ToastTone }) {
  if (tone === 'pending') return <span className={cn(MARK, ACCENT_SOFT)} aria-hidden="true"><span className={SPINNER} /></span>
  if (tone === 'error') return <span className={cn(MARK, NEGATIVE_SOFT)} aria-hidden="true">{WARNING_MARK}</span>
  return <span className={cn(MARK, ACCENT_SOFT)} aria-hidden="true"><Stroke path={CHECK_PATH} className="size-5" /></span>
}

function ActionButton({ action, retry }: { action: NonNullable<ToastMessage['action']>; retry: boolean }) {
  return (
    <button type="button" className={cn(BUTTON, retry ? NEGATIVE_SOFT : ACCENT_SOFT)} aria-label={action.label} onClick={action.onClick}>
      {!retry && (
        <svg className={RING} viewBox="0 0 36 36" aria-hidden="true" style={{ '--ring-ms': `${TOAST_DURATION_MS}ms` } as CSSProperties}>
          <circle className="stroke-line" cx="18" cy="18" r="16" />
          <circle className={RING_LEFT} cx="18" cy="18" r="16" pathLength={RING_LENGTH} />
        </svg>
      )}
      <Stroke path={retry ? RETRY_PATH : UNDO_PATH} className="glyph" />
    </button>
  )
}

export function IslandToast({ toast }: { toast: ToastMessage }) {
  const { subject, action } = toast
  const label = subject?.label ?? toast.title
  return (
    <div className={cn(CHIP, !action && TEXT_ONLY)} role="status">
      {subject ? <SubjectMark subject={subject} /> : <ToneMark tone={toast.tone} />}
      {subject && label !== toast.title && <span className={SR_ONLY}>{toast.title}</span>}
      <span className={cn(subject ? LABEL : TITLE, subject?.money && AMOUNT, subject?.positive && subject.change !== 'deleted' && 'text-accent', subject?.change === 'deleted' && STRUCK)}>{label}</span>
      {action && <ActionButton action={action} retry={toast.tone === 'error'} />}
    </div>
  )
}

export function IslandToaster() {
  return <Toaster position="top-center" offset={TOAST_OFFSET} mobileOffset={TOAST_OFFSET} gap={TOAST_GAP_PX} visibleToasts={3} swipeDirections={SWIPE_AWAY} toastOptions={{ unstyled: true, className: SLOT }} />
}
