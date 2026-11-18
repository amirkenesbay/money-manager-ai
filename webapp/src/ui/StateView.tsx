import type { ReactNode } from 'react'
import { cn } from './cn'
import { HINT, STATE_TITLE } from './textStyles'

const STATE = 'flex grow flex-col items-center justify-center gap-4 px-2 py-6 text-center'
const STATE_RING = 'flex size-42 items-center justify-center rounded-full shadow-glass'
const STATE_ICON = 'flex size-29 items-center justify-center rounded-full text-[2.75rem] shadow-glass-well'

export function StateView({ icon, title, body, tone = 'status', children }: {
  icon: string
  title: string
  body?: string
  tone?: 'status' | 'alert'
  children?: ReactNode
}) {
  return (
    <section className={STATE} role={tone}>
      <span className={STATE_RING} aria-hidden="true"><span className={STATE_ICON}>{icon}</span></span>
      <h2 className={STATE_TITLE}>{title}</h2>
      {body && <p className={cn(HINT, 'leading-[1.6]')}>{body}</p>}
      {children && <div className="flex w-full flex-col gap-3">{children}</div>}
    </section>
  )
}
