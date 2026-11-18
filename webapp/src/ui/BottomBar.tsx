import type { ReactNode } from 'react'
import { useKeyboardOffset } from './useKeyboardOffset'
import { cn } from './cn'

const BAR = 'pointer-events-none sticky bottom-0 -mx-gutter -mb-gutter mt-auto flex gap-3.5 bg-[linear-gradient(to_top,var(--bg)_50%,transparent)] px-gutter pt-7 pb-[max(var(--gutter),var(--inset-bottom))] *:pointer-events-auto [&_[data-slot=button]]:flex-1'

export function BottomBar({ children, className }: { children: ReactNode; className?: string }) {
  const keyboardOffset = useKeyboardOffset()
  return <div className={cn(BAR, className)} style={{ bottom: keyboardOffset }}>{children}</div>
}
