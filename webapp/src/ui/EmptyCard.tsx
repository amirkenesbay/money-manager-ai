import type { ReactNode } from 'react'
import { CAPTION, SECTION_TITLE } from './textStyles'

export function EmptyCard({ icon, title, body }: { icon: ReactNode; title: string; body: string }) {
  return (
    <section className="empty-card">
      <span className="empty-card-icon" aria-hidden="true">{icon}</span>
      <h2 className={SECTION_TITLE}>{title}</h2>
      <p className={CAPTION}>{body}</p>
    </section>
  )
}
