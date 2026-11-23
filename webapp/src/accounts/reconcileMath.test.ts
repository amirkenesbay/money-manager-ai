import { describe, expect, it } from 'vitest'
import { strings } from '../strings'
import { account } from '../test/fixtures'
import { diffKindOf, diffTextOf, shownBalance, tubeWidths } from './reconcileMath'

const money = (value: number) => String(value)
const credit = account({ kind: 'CREDIT' })

describe('reconcileMath', () => {
  it('shows a credit card balance as debt', () => {
    expect(shownBalance(credit, -45000)).toBe(45000)
    expect(shownBalance(account(), 100)).toBe(100)
  })

  it('names the kind of difference', () => {
    expect([diffKindOf(0), diffKindOf(-5), diffKindOf(5)]).toEqual(['same', 'minus', 'plus'])
  })

  it('says what will be recorded for a card', () => {
    expect(diffTextOf(account(), -300, money)).toBe(strings.accountDiffLess('300'))
    expect(diffTextOf(account(), 300, money)).toBe(strings.accountDiffMore('300'))
    expect(diffTextOf(account(), 0, money)).toBe(strings.accountMatches)
  })

  it('talks about debt for a credit card', () => {
    expect(diffTextOf(credit, -300, money)).toBe(strings.accountDebtMore('300'))
    expect(diffTextOf(credit, 300, money)).toBe(strings.accountDebtLess('300'))
  })

  it('scales the tube to the larger side', () => {
    expect(tubeWidths(200, 100)).toEqual({ recorded: 1, actual: 0.5 })
    expect(tubeWidths(0, 0)).toEqual({ recorded: 0, actual: 0 })
  })
})
