import type { ReactNode } from 'react'
import { ChevronDownIcon } from './icons'
import { CHIP } from './chipStyles'
import { cn } from './cn'
import { selectionTick } from '../telegram/haptics'

export function ChipSelect({ label, value, options, icon, onChange }: {
  label: string
  value: string
  options: { value: string; label: string }[]
  icon?: ReactNode
  onChange: (value: string) => void
}) {
  const selected = options.find((option) => option.value === value)
  return (
    <span className={cn(CHIP, 'pressable [&_select]:absolute [&_select]:inset-0 [&_select]:w-full [&_select]:cursor-pointer [&_select]:opacity-0 [&_select]:text-input')}>
      {icon}
      <span aria-hidden="true">{selected?.label}</span>
      <ChevronDownIcon />
      <select aria-label={label} value={value} onChange={(event) => { selectionTick(); onChange(event.target.value) }}>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </span>
  )
}
