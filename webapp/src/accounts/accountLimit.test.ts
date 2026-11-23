import { describe, expect, it } from 'vitest'
import { account } from '../test/fixtures'
import { formatMoney } from '../format'
import { strings } from '../strings'
import { asRendered } from '../test/text'
import { limitLinesOf, limitOf, tightestLimit } from './accountLimit'

const limited = (id: string, monthlyLimit: string, monthSpent: string) => account({ id, monthlyLimit, monthSpent })

describe('limitOf', () => {
  it('is null without a limit', () => {
    expect(limitOf(account())).toBeNull()
  })

  it('computes remaining, share and tone', () => {
    expect(limitOf(limited('a', '100000', '40000'))).toEqual({ limit: 100000, spent: 40000, remaining: 60000, share: 0.4, tone: 'ok' })
    expect(limitOf(limited('a', '100000', '80000'))?.tone).toBe('near')
    expect(limitOf(limited('a', '100000', '100000'))?.tone).toBe('over')
  })

  it('keeps a negative remaining past the limit', () => {
    const over = limitOf(limited('a', '100000', '112000'))
    expect(over?.remaining).toBe(-12000)
    expect(over?.share).toBeGreaterThan(1)
  })
})

describe('tightestLimit', () => {
  it('picks the limited account with the highest share', () => {
    const tightest = tightestLimit([account({ id: 'free' }), limited('calm', '100000', '10000'), limited('tight', '50000', '45000')])
    expect(tightest?.account.id).toBe('tight')
  })

  it('is null when nothing is limited', () => {
    expect(tightestLimit([account(), account({ id: 'other' })])).toBeNull()
  })
})

describe('limitLinesOf', () => {
  const money = (value: string) => formatMoney(value, 'KZT', 'ru')

  it('says what is left of the monthly limit', () => {
    const [line] = limitLinesOf(limited('a', '100000', '82000'), 'KZT', 'ru')

    expect(asRendered(line.text)).toBe(asRendered(strings.limitLeftOf(money('18000'), money('100000'))))
    expect(line.tone).toBe('near')
  })

  it('says how far past the limit the account went', () => {
    const [line] = limitLinesOf(limited('a', '100000', '112000'), 'KZT', 'ru')

    expect(asRendered(line.text)).toBe(asRendered(strings.limitOver(money('12000'))))
    expect(line.tone).toBe('over')
  })

  it('adds the credit limit of a credit card', () => {
    const lines = limitLinesOf(account({ kind: 'CREDIT', creditLimit: '300000' }), 'KZT', 'ru')

    expect(lines.map((line) => asRendered(line.text))).toEqual([asRendered(strings.accountCreditLimitLine(money('300000')))])
  })

  it('has no lines for a plain account', () => {
    expect(limitLinesOf(account(), 'KZT', 'ru')).toEqual([])
  })
})
