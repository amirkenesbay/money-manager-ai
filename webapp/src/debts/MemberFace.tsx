import { cn } from '../ui/cn'

const FACE = 'inline-grid size-[1.375rem] place-items-center rounded-full bg-accent text-xs font-action text-on-accent shadow-[0_0_0_2px_var(--bg)] [&+&]:-ml-[0.4rem]'
const LARGE = 'size-13 text-[1.125rem] shadow-none'

export function MemberFace({ name, size = 'small', className }: { name: string; size?: 'small' | 'large'; className?: string }) {
  return <span className={cn(FACE, size === 'large' && LARGE, className)} aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
}
