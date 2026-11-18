import type { ReactNode } from 'react'
import { CAPTION, SECTION_TITLE } from './textStyles'

export function EmptyCard({ icon, title, body }: { icon: ReactNode; title: string; body: string }) {
  return (
    <section className="mt-6 flex flex-col items-center gap-3 rounded-card px-5.5 py-7 text-center shadow-glass-well">
      <span className="flex size-16 items-center justify-center rounded-full bg-glass text-accent shadow-glass-sm backdrop-glass" aria-hidden="true">{icon}</span>
      <h2 className={SECTION_TITLE}>{title}</h2>
      <p className={CAPTION}>{body}</p>
    </section>
  )
}
