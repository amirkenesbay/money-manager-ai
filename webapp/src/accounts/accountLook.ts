import type { Account, AccountColor, AccountKind, Currency } from '../api/types'
import { formatMoney } from '../format'
import { strings } from '../strings'

export const ACCOUNT_COLORS: Record<AccountColor, string> = {
  RED: '#e2483a',
  ORANGE: '#ef9a2c',
  YELLOW: '#e9c12f',
  GREEN: '#22b46a',
  TEAL: '#14b8a6',
  BLUE: '#3b94ee',
  VIOLET: '#6a5ae8',
  PINK: '#f06fb0',
}

export const cardLayoutId = (bank: string) => `acc-card-${bank}`

export const PALETTE = Object.keys(ACCOUNT_COLORS) as AccountColor[]

export const ACCOUNT_KINDS: AccountKind[] = ['CARD', 'DEPOSIT', 'CREDIT']

export type AccountShape = 'card' | 'safe' | 'credit' | 'cash' | 'wallet'

const KIND_SHAPES: Record<AccountKind, AccountShape> = { CARD: 'card', DEPOSIT: 'safe', CREDIT: 'credit' }

const CASH_BANKS = new Set(['наличные', 'cash', 'қолма-қол'])

export interface PresetBank {
  bank: string
  color: AccountColor
}

export const isCashBank = (bank: string): boolean => CASH_BANKS.has(bank.trim().toLowerCase())

export const shapeOf = (account: Account): AccountShape => (isCashBank(account.bank) ? 'cash' : KIND_SHAPES[account.kind])

export const kindShape = (kind: AccountKind): AccountShape => KIND_SHAPES[kind]

export const tintOf = (color: AccountColor): string => ACCOUNT_COLORS[color]

export interface Bank {
  name: string
  color: AccountColor
  accounts: Account[]
  balance: number
}

export function banksOf(accounts: Account[]): Bank[] {
  const banks = new Map<string, Account[]>()
  accounts.forEach((account) => banks.set(account.bank, [...(banks.get(account.bank) ?? []), account]))
  return [...banks.entries()].map(([name, members]) => ({
    name,
    color: members[0].color,
    accounts: members,
    balance: members.reduce((sum, account) => sum + Number(account.balance), 0),
  }))
}

export function positiveShares<T>(items: T[], valueOf: (item: T) => number): { item: T; share: number }[] {
  const positive = items.filter((item) => valueOf(item) > 0)
  const sum = positive.reduce((total, item) => total + valueOf(item), 0)
  return positive.map((item) => ({ item, share: valueOf(item) / sum }))
}

export const bankShape = (bankName: string): AccountShape => (isCashBank(bankName) ? 'cash' : 'card')

export interface AccountTotals {
  available: number
  deposits: number
  debt: number
}

export function totalsOf(accounts: Account[]): AccountTotals {
  const sum = (kind: AccountKind) => accounts.filter((account) => account.kind === kind).reduce((total, account) => total + Number(account.balance), 0)
  return { available: sum('CARD'), deposits: sum('DEPOSIT'), debt: Math.max(0, -sum('CREDIT')) }
}

export const creditAvailable = (account: Account): number | null =>
  account.creditLimit === null ? null : Number(account.creditLimit) + Number(account.balance)

export const bankIds = (bank: Bank): string[] => bank.accounts.map((account) => account.id)

export const primaryAccountOf = (bank: Bank): Account => bank.accounts.find((account) => account.kind === 'CARD') ?? bank.accounts[0]

export function bankCaption(bank: Bank): string {
  if (bank.accounts.length > 1) return strings.accountsCount(bank.accounts.length)
  return isCashBank(bank.name) ? strings.accountCashNote : strings.accountKind(bank.accounts[0].kind)
}

export function accountNote(account: Account, currency: Currency, language: string): string {
  const available = creditAvailable(account)
  if (available !== null) return strings.accountCreditAvailable(formatMoney(String(available), currency, language))
  return isCashBank(account.bank) ? strings.accountCashNote : strings.accountKind(account.kind)
}
