import { describe, expect, it } from 'vitest'
import type { Account } from '../api/types'
import { banksOf, creditAvailable, totalsOf } from './accountLook'

const account = (id: string, bank: string, kind: Account['kind'], balance: string, creditLimit: string | null = null): Account =>
  ({ id, name: id, bank, kind, color: 'RED', ownerId: null, initialBalance: balance, creditLimit, balance, monthlyLimit: null, monthSpent: '0', previousMonthSpent: '0' })

const accounts = [
  account('gold', 'Kaspi', 'CARD', '487600'),
  account('cushion', 'Kaspi', 'DEPOSIT', '1200000'),
  account('red', 'Kaspi', 'CREDIT', '-45000', '300000'),
  account('halyk', 'Halyk', 'CARD', '1560079'),
]

describe('accountLook', () => {
  it('groups accounts by bank and sums each bank', () => {
    expect(banksOf(accounts).map((bank) => [bank.name, bank.balance])).toEqual([['Kaspi', 1642600], ['Halyk', 1560079]])
  })

  it('splits money into available, deposits and debt', () => {
    expect(totalsOf(accounts)).toEqual({ available: 2047679, deposits: 1200000, debt: 45000 })
  })

  it('shows what is left on a credit card', () => {
    expect(creditAvailable(accounts[2])).toBe(255000)
    expect(creditAvailable(accounts[0])).toBeNull()
  })
})
