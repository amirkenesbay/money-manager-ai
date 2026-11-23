import { describe, expect, it } from 'vitest'
import { fillPercent, languageOf, startingCurrency } from './setupChoices'

describe('setup choices', () => {
  it('starts with tenge for Russian and Kazakh and dollars for English', () => {
    expect(startingCurrency('ru')).toBe('KZT')
    expect(startingCurrency('kk')).toBe('KZT')
    expect(startingCurrency('en')).toBe('USD')
  })

  it('falls back to Russian for an unknown language', () => {
    expect(languageOf('de')).toBe('ru')
    expect(languageOf('kk')).toBe('kk')
  })

  it('keeps the vessel empty at zero and never overflows it', () => {
    expect(fillPercent(0)).toBe(0)
    expect(fillPercent(-5)).toBe(0)
    expect(fillPercent(1)).toBeGreaterThan(0)
    expect(fillPercent(1000)).toBeGreaterThan(fillPercent(10))
    expect(fillPercent(1e15)).toBe(92)
  })
})
