import { useId } from 'react'
import { FIELD_INVALID, FIELD_LABEL, FIELD_MESSAGE, NAME_FIELD, NAME_INPUT, TEXT_FIELD } from './fieldStyles'
import { cn } from './cn'

export function NameField({ label, value, placeholder, maxLength, error, onChange }: {
  label: string
  value: string
  placeholder: string
  maxLength: number
  error: string | null
  onChange: (value: string) => void
}) {
  const id = useId()
  return (
    <div className={NAME_FIELD}>
      <label className={FIELD_LABEL} htmlFor={id}>{label}</label>
      <input
        id={id}
        className={cn(TEXT_FIELD, NAME_INPUT, error && FIELD_INVALID)}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        autoComplete="off"
        aria-invalid={error !== null}
        onChange={(event) => onChange(event.target.value)}
      />
      {error && <p className={cn('text-negative', FIELD_MESSAGE, 'mt-0')} role="alert">{error}</p>}
    </div>
  )
}
