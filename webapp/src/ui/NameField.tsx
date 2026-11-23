import { type ReactNode, type Ref, useId } from 'react'
import { FIELD_INVALID, FIELD_LABEL, FIELD_MESSAGE, NAME_FIELD, NAME_INPUT, TEXT_FIELD } from './fieldStyles'
import { cn } from './cn'

export function NameField({ label, value, placeholder, maxLength, error, icon, inputRef, onChange }: {
  label: string
  value: string
  placeholder: string
  maxLength: number
  error: string | null
  icon?: ReactNode
  inputRef?: Ref<HTMLInputElement>
  onChange: (value: string) => void
}) {
  const id = useId()
  return (
    <div className={NAME_FIELD}>
      <label className={FIELD_LABEL} htmlFor={id}>{label}</label>
      <div className="relative">
        {icon && <span className="pointer-events-none absolute top-1/2 left-2.5 z-1 -translate-y-1/2">{icon}</span>}
        <input
          id={id}
          ref={inputRef}
          className={cn(TEXT_FIELD, NAME_INPUT, 'w-full', icon && 'pl-15', error && FIELD_INVALID)}
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          autoComplete="off"
          aria-invalid={error !== null}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
      {error && <p className={cn('text-negative', FIELD_MESSAGE, 'mt-0')} role="alert">{error}</p>}
    </div>
  )
}
