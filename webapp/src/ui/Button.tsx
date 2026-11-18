import type { ButtonHTMLAttributes } from 'react'
import { cn } from './cn'

type ButtonVariant = 'main' | 'secondary'
type ButtonSize = 'large' | 'small'

const BASE = 'pressable press-well inline-flex items-center justify-center gap-1.5 rounded-pill border-0 text-center font-action disabled:cursor-not-allowed disabled:shadow-glass-well disabled:text-muted'

const VARIANTS: Record<ButtonVariant, string> = {
  main: 'bg-glass-accent bg-[linear-gradient(180deg,var(--glass-rim-soft),transparent_55%)] backdrop-glass text-on-glass-accent shadow-glass-accent disabled:bg-glass disabled:bg-none',
  secondary: 'border border-line bg-glass backdrop-glass text-text shadow-glass',
}

const SIZES: Record<ButtonSize, string> = {
  large: 'min-h-button px-5 text-lg',
  small: 'min-h-touch px-4.5 text-sm',
}

export function Button({ variant = 'main', size = 'large', className, type = 'button', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
}) {
  return <button type={type} data-slot="button" className={cn(BASE, VARIANTS[variant], SIZES[size], className)} {...props} />
}
