import type { ReactNode } from 'react'
import { useKeyboardOffset } from './useKeyboardOffset'
import { cn } from './cn'

export function BottomBar({ children, className }: { children: ReactNode; className?: string }) {
  const keyboardOffset = useKeyboardOffset()
  return <div className={cn('bottom-bar [&_[data-slot=button]]:flex-1', className)} style={{ bottom: keyboardOffset }}>{children}</div>
}
