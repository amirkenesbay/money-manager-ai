import type { CSSProperties } from 'react'
import type { Currency } from '../api/types'
import { formatMoney } from '../format'
import { strings } from '../strings'
import { selectionTick } from '../telegram/haptics'
import { FULL_PERCENT } from '../percent'
import { limitSteps, nearestStep, NO_LIMIT_STEP } from './limitSteps'

const SLIDER = 'm-0 h-touch w-full cursor-pointer appearance-none bg-transparent focus-visible:rounded-pill focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent [&::-webkit-slider-runnable-track]:h-2.5 [&::-webkit-slider-runnable-track]:rounded-pill [&::-webkit-slider-runnable-track]:bg-[linear-gradient(to_right,var(--accent)_var(--fill,0%),transparent_var(--fill,0%))] [&::-webkit-slider-runnable-track]:shadow-glass-well [&::-moz-range-track]:h-2.5 [&::-moz-range-track]:rounded-pill [&::-moz-range-track]:bg-[linear-gradient(to_right,var(--accent)_var(--fill,0%),transparent_var(--fill,0%))] [&::-moz-range-track]:shadow-glass-well [&::-webkit-slider-thumb]:-mt-[0.5625rem] [&::-webkit-slider-thumb]:size-7 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-glass [&::-webkit-slider-thumb]:shadow-glass-sm [&::-webkit-slider-thumb]:backdrop-glass [&::-moz-range-thumb]:size-7 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-glass [&::-moz-range-thumb]:shadow-glass-sm [&::-moz-range-thumb]:backdrop-glass'

export function LimitSlider({ label, value, currency, language, onChange }: {
  label: string
  value: number | null
  currency: Currency
  language: string
  onChange: (value: string) => void
}) {
  const steps = limitSteps(currency)
  const index = nearestStep(steps, value)
  return (
    <input
      className={SLIDER}
      type="range"
      min={0}
      max={steps.length - 1}
      step={1}
      value={index}
      aria-label={label}
      aria-valuetext={steps[index] === NO_LIMIT_STEP ? strings.budgetNoLimit : formatMoney(String(steps[index]), currency, language)}
      style={{ '--fill': `${(index / (steps.length - 1)) * FULL_PERCENT}%` } as CSSProperties}
      onChange={(event) => {
        const next = steps[Number(event.target.value)]
        selectionTick()
        onChange(next === NO_LIMIT_STEP ? '' : String(next))
      }}
    />
  )
}
