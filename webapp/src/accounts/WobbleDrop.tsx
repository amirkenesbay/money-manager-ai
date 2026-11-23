import type { ReactNode } from 'react'

const DROP = 'grid size-10 flex-none rounded-full animate-[acc-wobble_3.2s_ease-in-out_infinite] place-items-center bg-glass-accent text-on-glass-accent shadow-glass-accent motion-reduce:animate-none'

export function WobbleDrop({ children }: { children: ReactNode }) {
  return <span className={DROP} aria-hidden="true">{children}</span>
}
