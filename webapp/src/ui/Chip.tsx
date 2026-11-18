import type { ButtonHTMLAttributes } from 'react'
import { cn } from './cn'
import { CHIP } from './chipStyles'

export function Chip({ className, type = 'button', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type={type} className={cn(CHIP, 'pressable press-well', className)} {...props} />
}
