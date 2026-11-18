import type { ReactNode } from 'react'
import { cn } from './cn'
import { HINT } from './textStyles'

export function StateView({ icon, title, body, tone = 'status', children }: {
  icon: string
  title: string
  body?: string
  tone?: 'status' | 'alert'
  children?: ReactNode
}) {
  return (
    <section className="state" role={tone}>
      <span className="state-ring" aria-hidden="true"><span>{icon}</span></span>
      <h2 className="state-title">{title}</h2>
      {body && <p className={cn(HINT, 'leading-[1.6]')}>{body}</p>}
      {children && <div className="state-actions">{children}</div>}
    </section>
  )
}
