import { describe, expect, it } from 'vitest'
import { initialBalanceOf, isCustomLimit, limitPresetsOf, stepsOf } from './newAccountPlan'

describe('stepsOf', () => {
  it('asks for the bank first when none is given', () => {
    expect(stepsOf('CARD', true)).toEqual(['bank', 'kind', 'balance', 'limit'])
  })

  it('skips the bank step inside a bank', () => {
    expect(stepsOf('CARD', false)).toEqual(['kind', 'balance', 'limit'])
  })

  it('offers no monthly limit for a deposit', () => {
    expect(stepsOf('DEPOSIT', false)).toEqual(['kind', 'balance'])
  })

  it('asks for the credit limit before the monthly limit on a credit card', () => {
    expect(stepsOf('CREDIT', false)).toEqual(['kind', 'balance', 'creditLimit', 'limit'])
  })
})

describe('limit presets', () => {
  it('scale with the currency unit', () => {
    expect(limitPresetsOf('KZT')).toEqual([50_000, 100_000, 200_000])
    expect(limitPresetsOf('USD')).toEqual([100, 200, 400])
  })

  it('treats a value outside the presets as custom', () => {
    const presets = limitPresetsOf('KZT')

    expect(isCustomLimit(75_000, presets)).toBe(true)
    expect(isCustomLimit(100_000, presets)).toBe(false)
    expect(isCustomLimit(null, presets)).toBe(false)
  })
})

describe('initialBalanceOf', () => {
  it('stores a credit card amount as debt', () => {
    expect(initialBalanceOf('CREDIT', '45000')).toBe('-45000')
    expect(initialBalanceOf('CREDIT', '0')).toBe('0')
    expect(initialBalanceOf('CARD', '45000')).toBe('45000')
  })
})
